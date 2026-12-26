import { createClient } from "jsr:@supabase/supabase-js@2";
const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!); 
const verifyToken = Deno.env.get("WHATSAPP_VERIFY_TOKEN") ?? "";
const appSecret = Deno.env.get("WHATSAPP_APP_SECRET") ?? Deno.env.get("META_APP_SECRET") ?? "";
const accessToken = Deno.env.get("WHATSAPP_ACCESS_TOKEN") ?? Deno.env.get("META_ACCESS_TOKEN");
const phoneNumberId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") ?? Deno.env.get("META_PHONE_NUMBER_ID");
const graphVersion = Deno.env.get("WHATSAPP_GRAPH_VERSION") ?? Deno.env.get("META_API_VERSION") ?? "v26.0";
const conversationFunction = `${Deno.env.get("SUPABASE_URL")}/functions/v1/student-conversation`;
function normalizePhoneInternational(v: unknown): string {
  let value = String(v ?? "").trim().replace(/\D/g, "");
  if (!value) return "";
  if (value.startsWith("00")) value = value.slice(2);
  if (value.startsWith("263")) value = value.slice(3);
  else if (value.startsWith("0")) value = value.slice(1);
  // Zimbabwe mobile numbers are 9 digits after country code 263.
  if (!/^7\d{8}$/.test(value)) return "";
  return "+263" + value;
}
function normalizePhone(value: string | undefined): string { return normalizePhoneInternational(value); }
async function trackWhatsAppActivity(phone: string, messageId: string | undefined, workflow: "student" | "provider", timestamp?: string) {
  if (!phone || !messageId) return;
  const testNumbers = (Deno.env.get("WHATSAPP_TEST_PHONE_NUMBERS") ?? "").split(",").map((v) => normalizePhone(v.trim())).filter(Boolean);
  if (testNumbers.includes(phone)) return;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(phone));
  const phoneHash = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
  const seconds = Number(timestamp);
  const occurredAt = Number.isFinite(seconds) && seconds > 0 ? new Date(seconds * 1000).toISOString() : new Date().toISOString();
  const { error } = await supabase.rpc("record_whatsapp_activity", {
    p_phone_hash: phoneHash,
    p_meta_message_id: messageId,
    p_workflow: workflow,
    p_occurred_at: occurredAt,
  });
  if (error) throw error;
}

function hexToBytes(hex: string): Uint8Array { if (!/^[0-9a-f]{64}$/i.test(hex)) return new Uint8Array(); const bytes = new Uint8Array(hex.length / 2); for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16); return bytes; }
async function verifySignature(rawBody: string, header: string): Promise<boolean> { if (!appSecret || !header.startsWith("sha256=")) return false; const signature = hexToBytes(header.slice(7)); if (!signature.length) return false; const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(appSecret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]); return crypto.subtle.verify("HMAC", key, signature, new TextEncoder().encode(rawBody)); }
async function recordEvent(eventKey: string, eventType: string, payload: unknown, messageId?: string) { const { data, error } = await supabase.from("whatsapp_events").insert({ event_key: eventKey, event_type: eventType, meta_message_id: messageId ?? null, payload, processing_status: "received" }).select("id").maybeSingle(); if (error?.code === "23505") { const existing = await supabase.from("whatsapp_events").select("id,processing_status").eq("event_key", eventKey).maybeSingle(); if (existing.error) throw existing.error; return { duplicate: true, id: existing.data?.id ?? null, processing_status: existing.data?.processing_status ?? null }; } if (error) throw error; return { duplicate: false, id: data?.id ?? null, processing_status: "received" }; }
async function recordInbound(message: any, displayPhoneNumber: string) { const body = message?.text?.body ?? message?.interactive?.button_reply?.title ?? message?.interactive?.list_reply?.title ?? message?.button?.text ?? null; const { error } = await supabase.from("whatsapp_messages").insert({ meta_message_id: message.id ?? null, direction: "inbound", phone_number: normalizePhone(message.from), message_type: message.type ?? "unknown", body, status: "received", metadata: { display_phone_number: displayPhoneNumber || null, interactive: message.interactive ?? null } }); if (error && error.code !== "23505") throw error; }
async function sendMeta(to: string, payload: any, messageType: string, bodyForLog: string | null, conversationId?: string) {
  if (!to) { console.error("WhatsApp send skipped: recipient phone number is empty.", { messageType, conversationId: conversationId ?? null }); return false; }
  if (!accessToken || !phoneNumberId) { console.error("WhatsApp send unavailable: access token or phone number ID is missing."); return false; }
  const sendPayload = async (nextPayload: any) => {
    const response = await fetch(`https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`, {
      method: "POST", headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, ...nextPayload })
    });
    const result = await response.json().catch(() => ({}));
    return { response, result, payload: nextPayload };
  };
  let attempt = await sendPayload(payload);
  if (!attempt.response.ok && String(attempt.result?.error?.code ?? "") === "132001" && payload?.type === "template" && payload?.template?.name) {
    const configured = (Deno.env.get("WHATSAPP_TEMPLATE_FALLBACK_LANGUAGES") ?? "en,en_US,en_GB,en_ZW").split(",").map((v) => v.trim()).filter(Boolean);
    const tried = new Set([String(payload.template.language?.code ?? "")]);
    for (const language of configured) {
      if (!language || tried.has(language)) continue;
      tried.add(language);
      const candidate = { ...payload, template: { ...payload.template, language: { ...(payload.template.language ?? {}), code: language } } };
      attempt = await sendPayload(candidate);
      if (attempt.response.ok || String(attempt.result?.error?.code ?? "") !== "132001") break;
    }
  }
  if (!attempt.response.ok) {
    await supabase.from("whatsapp_messages").insert({
      direction: "outbound", phone_number: to, message_type: messageType, body: bodyForLog, status: "failed",
      conversation_id: conversationId ?? null, error_code: String(attempt.result?.error?.code ?? ""),
      error_message: attempt.result?.error?.message ?? "Meta send failed",
      metadata: { payload: attempt.payload, initial_payload: payload }
    });
    return false;
  }
  const metaMessageId = attempt.result?.messages?.[0]?.id ?? null;
  await supabase.from("whatsapp_messages").insert({
    direction: "outbound", meta_message_id: metaMessageId, phone_number: to, message_type: messageType, body: bodyForLog,
    status: "sent", conversation_id: conversationId ?? null, sent_at: new Date().toISOString(), metadata: { payload: attempt.payload }
  });
  return true;
}
async function sendWhatsApp(to: string, text: string, conversationId?: string) { return sendMeta(to, { type: "text", text: { body: text } }, "text", text, conversationId); }
function toMetaInteractive(input: any) { if (!input) return null; const header = input.header ? { type: "text", text: String(input.header).slice(0, 60) } : undefined; const body = { text: String(input.body?.text ?? input.body ?? "").slice(0, 1024) }; const footer = input.footer ? { text: String(input.footer).slice(0, 60) } : undefined; if (input.type === "list") return { type: "list", ...(header ? { header } : {}), body, ...(footer ? { footer } : {}), action: { button: String(input.button ?? "Open menu").slice(0, 20), sections: (input.sections ?? []).map((section: any) => ({ title: String(section.title ?? "Options").slice(0, 24), rows: (section.rows ?? []).map((row: any) => ({ id: String(row.id).slice(0, 200), title: String(row.title).slice(0, 24), ...(row.description ? { description: String(row.description).slice(0, 72) } : {}) })) })) } }; if (input.type === "button") return { type: "button", ...(header ? { header } : {}), body, ...(footer ? { footer } : {}), action: { buttons: (input.buttons ?? []).slice(0, 3).map((button: any) => ({ type: "reply", reply: { id: String(button.id).slice(0, 256), title: String(button.title).slice(0, 20) } })) } }; return input; }
async function sendInteractive(to: string, interactive: any, conversationId?: string) { const payload = toMetaInteractive(interactive); if (!payload) return false; return sendMeta(to, { type: "interactive", interactive: payload }, "interactive", payload?.body?.text ?? null, conversationId); }
async function processStatus(status: any) { const messageId = status?.id; if (!messageId) return; const patch: Record<string, unknown> = { status: status.status ?? "unknown", metadata: { status_event: status } }; const now = new Date().toISOString(); if (status.status === "sent") patch.sent_at = now; if (status.status === "delivered") patch.delivered_at = now; if (status.status === "read") patch.read_at = now; if (status.status === "failed") { patch.failed_at = now; patch.error_code = String(status.errors?.[0]?.code ?? ""); patch.error_message = status.errors?.[0]?.title ?? status.errors?.[0]?.message ?? "Meta delivery failed"; } await supabase.from("whatsapp_messages").update(patch).eq("meta_message_id", messageId); }
function interactiveCommand(message: any): string { return message?.interactive?.button_reply?.id ?? message?.interactive?.list_reply?.id ?? message?.button?.payload ?? message?.text?.body ?? ""; }
Deno.serve(async (req: Request) => { if (req.method === "GET") { const url = new URL(req.url); if (url.searchParams.get("hub.mode") === "subscribe" && url.searchParams.get("hub.verify_token") === verifyToken) return new Response(url.searchParams.get("hub.challenge") ?? "", { status: 200 }); return new Response("Forbidden", { status: 403 }); } if (req.method !== "POST") return new Response("Method not allowed", { status: 405 }); const rawBody = await req.text(); if (!(await verifySignature(rawBody, req.headers.get("x-hub-signature-256") ?? ""))) return new Response("Invalid signature", { status: 403 }); let body: any; try { body = JSON.parse(rawBody); } catch { return new Response("Bad request", { status: 400 }); } const events: Array<{ type: "message" | "status"; key: string; message?: any; status?: any; metadata?: any }> = []; for (const entry of body?.entry ?? []) for (const change of entry?.changes ?? []) { const value = change?.value ?? {}; const metadata = value?.metadata ?? {}; for (const message of value?.messages ?? []) events.push({ type: "message", key: `message:${message.id}`, message, metadata }); for (const status of value?.statuses ?? []) events.push({ type: "status", key: `status:${status.id}:${status.status}:${status.timestamp ?? ""}`, status, metadata }); } for (const event of events) { const recorded = await recordEvent(event.key, event.type, event.type === "message" ? event.message : event.status, event.type === "message" ? event.message?.id : event.status?.id); if (recorded.duplicate && recorded.processing_status !== "failed") continue; if (event.type === "status") { await processStatus(event.status); await supabase.from("whatsapp_events").update({ processing_status: "processed", processed_at: new Date().toISOString() }).eq("id", recorded.id); continue; } const message = event.message; const phone = normalizePhone(message?.from); const command = interactiveCommand(message).trim(); await recordInbound(message, event.metadata?.display_phone_number ?? ""); if (!phone || !command) { await supabase.from("whatsapp_events").update({ processing_status: "processed", processed_at: new Date().toISOString() }).eq("id", recorded.id); continue; } try { const providerLookup = await supabase.from("providers").select("id,phone_number,is_active,verified");
if (providerLookup.error) throw new Error("Provider verification lookup failed");
const normalizedIncomingPhone = normalizePhoneInternational(phone);
const matchingProviders = normalizedIncomingPhone ? (providerLookup.data ?? []).filter((provider: any) => normalizePhoneInternational(provider.phone_number) === normalizedIncomingPhone) : [];
const matchedProvider = matchingProviders.find((provider: any) => provider.is_active === true && provider.verified === true);
if (matchedProvider) {
  await trackWhatsAppActivity(phone, message?.id, "provider", message?.timestamp);
  const providerResponse = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/provider-conversation`, { method: "POST", headers: { "Content-Type": "application/json", "x-jeff-provider-secret": Deno.env.get("PROVIDER_WEBHOOK_SECRET") ?? "" }, body: JSON.stringify({ phone_number: phone, message: command, account_type: "provider" }) });
  const providerResult = await providerResponse.json().catch(() => ({}));
  if (!providerResponse.ok) throw new Error(providerResult?.error ?? `Provider engine returned ${providerResponse.status}`);
  let providerReplySent = true;
  const isAboutUsRequest = ["menu_about_us", "about_us", "about us"].includes(String(command).trim().toLowerCase());
  if (isAboutUsRequest) {
    providerReplySent = await sendMeta(phone, {
      type: "template",
      template: { name: "about_us", language: { code: Deno.env.get("WHATSAPP_ABOUT_US_TEMPLATE_LANGUAGE") ?? "en" } }
    }, "template", "about_us");
    if (!providerReplySent) throw new Error("Provider About Us Meta template failed to send. Check whatsapp_messages for the Meta API error.");
  } else if (providerResult.interactive) {
    const interactive = { ...providerResult.interactive };
    if (providerResult.reply) {
      const actionIntro = String(interactive.body?.text ?? interactive.body ?? "");
      const details = String(providerResult.reply);
      const separator = actionIntro ? "\n\n" : "";
      // Keep property details and its action list in one interactive message.
      // Use a conservative Unicode code-point limit below WhatsApp's 1,024-character body limit.
      const maxDetailsLength = Math.max(0, 900 - Array.from(actionIntro).length - Array.from(separator).length);
      const detailChars = Array.from(details);
      const clippedDetails = detailChars.length > maxDetailsLength
        ? detailChars.slice(0, Math.max(0, maxDetailsLength - 1)).join("").trimEnd() + "…"
        : details;
      interactive.body = clippedDetails + separator + actionIntro;
    }
    providerReplySent = await sendInteractive(phone, interactive);
  } else if (providerResult.reply) {
    providerReplySent = await sendWhatsApp(phone, providerResult.reply);
  }
  if (!providerReplySent) throw new Error("WhatsApp provider response failed to send; check whatsapp_messages for the Meta API error.");
  if (providerResult.followup_interactive) {
    const followupSent = await sendInteractive(phone, providerResult.followup_interactive);
    if (!followupSent) throw new Error("WhatsApp provider follow-up response failed to send; check whatsapp_messages for the Meta API error.");
  }
  if (providerResult.notify_student?.phone_number && providerResult.notify_student?.text) {
    const notice=providerResult.notify_student;
    const studentPhone=normalizePhone(notice.phone_number);
    if (notice.status === "successful_placement") {
      const notificationSent = await sendWhatsApp(studentPhone, String(notice.text));
      if (!notificationSent) console.error("Provider response sent, but successful-placement student notification failed.");
    } else {
      const templateName=notice.status==="accepted"?"provider_booking_accept":"provider_booking_rejection";const templateParams=notice.status==="accepted"?[notice.property_name,notice.booking_reference,notice.property_name,notice.provider_title,notice.provider_first_initial,notice.provider_surname,notice.provider_phone_number,notice.student_name]:[notice.property_name];const components:any[]=[{type:"body",parameters:templateParams.map((value:string)=>({type:"text",text:String(value??"Not set").slice(0,200)}))},{type:"button",sub_type:"quick_reply",index:"0",parameters:[{type:"payload",payload:"menu_main"}]}];const notificationSent=await sendMeta(studentPhone,{type:"template",template:{name:templateName,language:{code:"en"},components}}, "template", notice.text??("Booking "+notice.status));
      if (!notificationSent) console.error("Provider response sent, but student notification failed.");
    }
  }
  await supabase.from("whatsapp_events").update({ processing_status: "processed", processed_at: new Date().toISOString() }).eq("id", recorded.id);
  continue;
} await trackWhatsAppActivity(phone, message?.id, "student", message?.timestamp); const response = await fetch(conversationFunction, { method: "POST", headers: { "Content-Type": "application/json", "x-jeff-provider-secret": Deno.env.get("PROVIDER_WEBHOOK_SECRET") ?? "" }, body: JSON.stringify({ phone_number: phone, message: command }) }); const result = await response.json().catch(() => ({})); if (!response.ok) throw new Error(result?.error ?? `Conversation engine returned ${response.status}`); if (result.provider_notification?.phone_number) { const notification = result.provider_notification; const templateName = "provider_booking_request"; const templateLanguage = "en"; if (/^[0-9a-f-]{36}$/i.test(String(notification.booking_id ?? ""))) { const params = [notification.provider_title ?? "Provider", notification.provider_surname ?? "Provider", notification.property_name ?? "Property", notification.booking_reference ?? "N/A", notification.student_name ?? "Student", notification.student_number ?? "Not provided", notification.room_category ?? "N/A", notification.rental_period ?? "month"].map((value: string) => ({ type: "text", text: String(value).slice(0, 200) })); const providerNotificationSent = await sendMeta(normalizePhone(notification.phone_number), { type: "template", template: { name: templateName, language: { code: templateLanguage }, components: [{ type: "body", parameters: params }, { type: "button", sub_type: "quick_reply", index: "0", parameters: [{ type: "payload", payload: "provider_accept_" + String(notification.booking_id ?? "") }] }, { type: "button", sub_type: "quick_reply", index: "1", parameters: [{ type: "payload", payload: "provider_decline_" + String(notification.booking_id ?? "") }] }] } }, "template", "New booking request " + String(notification.booking_reference ?? "")); if (!providerNotificationSent) throw new Error("Provider booking notification failed to send; check whatsapp_messages for the Meta API error."); } else { console.error("Provider booking template not sent: invalid booking ID; no plain-text fallback is permitted."); } } const isAboutUsRequest = ["menu_about_us", "about_us", "about us"].includes(String(command).trim().toLowerCase());
if (isAboutUsRequest) {
  const templateSent = await sendMeta(phone, {
    type: "template",
    template: { name: "about_us", language: { code: Deno.env.get("WHATSAPP_ABOUT_US_TEMPLATE_LANGUAGE") ?? "en" } }
  }, "template", "about_us", result.conversation_id);
  if (!templateSent) throw new Error("About Us Meta template failed to send. Check whatsapp_messages for the Meta API error.");
} else if (Array.isArray(result.interactives) && result.interactives.length) {
  if (result.reply) {
    const first = result.interactives[0];
    result.interactives[0] = { ...first, body: String(result.reply) + "\n\n" + String(first.body?.text ?? first.body ?? "") };
  }
  for (const interactive of result.interactives) await sendInteractive(phone, interactive, result.conversation_id);
} else if (result.interactive) {
  const mergedInteractive = result.reply
    ? { ...result.interactive, body: String(result.reply) + "\n\n" + String(result.interactive.body?.text ?? result.interactive.body ?? "") }
    : result.interactive;
  await sendInteractive(phone, mergedInteractive, result.conversation_id);
} else if (result.reply) await sendWhatsApp(phone, result.reply, result.conversation_id); await supabase.from("whatsapp_events").update({ processing_status: "processed", processed_at: new Date().toISOString() }).eq("id", recorded.id); } catch (error) { await supabase.from("whatsapp_events").update({ processing_status: "failed", processing_error: error instanceof Error ? error.message : String(error) }).eq("id", recorded.id); console.error("WhatsApp processing failed", error); } } return Response.json({ received: true, events: events.length }); });
