import { createClient } from "jsr:@supabase/supabase-js@2";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const accessToken = Deno.env.get("WHATSAPP_ACCESS_TOKEN") ?? Deno.env.get("META_ACCESS_TOKEN");
const phoneNumberId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") ?? Deno.env.get("META_PHONE_NUMBER_ID");
const graphVersion = Deno.env.get("WHATSAPP_GRAPH_VERSION") ?? Deno.env.get("META_API_VERSION") ?? "v26.0";
const templateName = Deno.env.get("WHATSAPP_TENANT_DETAILS_TEMPLATE_NAME");
const language = Deno.env.get("WHATSAPP_TENANT_DETAILS_TEMPLATE_LANGUAGE") ?? "en";
const json = (body: unknown, status = 200) => Response.json(body, { status });
function normalizePhone(value: unknown) {
  let v = String(value ?? "").replace(/\D/g, "");
  if (v.startsWith("00")) v = v.slice(2);
  if (v.startsWith("263")) v = v.slice(3);
  else if (v.startsWith("0")) v = v.slice(1);
  return /^7\d{8}$/.test(v) ? "263" + v : "";
}
Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const secret = Deno.env.get("PROVIDER_WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-jeff-provider-secret") !== secret) return json({ error: "unauthorized" }, 401);
  if (!accessToken || !phoneNumberId || !templateName) {
    return json({ error: "Missing WhatsApp credentials or WHATSAPP_TENANT_DETAILS_TEMPLATE_NAME." }, 500);
  }
  try {
    const cutoff = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString();
    const q = await db.from("provider_tenants")
      .select("id,tenant_name,check_in_date,rental_payment_schedule,created_at,providers(phone_number),properties(name)")
      .eq("status", "pending_confirmation").is("reminder_sent_at", null).lte("created_at", cutoff)
      .order("created_at", { ascending: true }).limit(100);
    if (q.error) throw q.error;
    let sent = 0, failed = 0;
    for (const tenant of q.data ?? []) {
      const to = normalizePhone((tenant as any).providers?.phone_number);
      if (!to) { failed++; continue; }
      const payload = {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to,
        type: "template",
        template: {
          name: templateName,
          language: { code: language },
          components: [
            { type: "body", parameters: [
              { type: "text", text: String(tenant.tenant_name ?? "Student").slice(0, 200) },
              { type: "text", text: String(tenant.check_in_date ?? "").slice(0, 40) },
              { type: "text", text: String(tenant.rental_payment_schedule ?? "Not supplied").slice(0, 200) },
              { type: "text", text: String((tenant as any).properties?.name ?? "Property").slice(0, 200) }
            ] },
            { type: "button", sub_type: "quick_reply", index: "0", parameters: [{ type: "payload", payload: "tenant_confirm_" + tenant.id }] },
            { type: "button", sub_type: "quick_reply", index: "1", parameters: [{ type: "payload", payload: "tenant_edit_" + tenant.id }] },
            { type: "button", sub_type: "quick_reply", index: "2", parameters: [{ type: "payload", payload: "tenant_submit_" + tenant.id }] }
          ]
        }
      };
      const response = await fetch("https://graph.facebook.com/" + graphVersion + "/" + phoneNumberId + "/messages", {
        method: "POST",
        headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        failed++;
        console.error("Tenant reminder send failed", tenant.id, result?.error?.message ?? response.status);
        continue;
      }
      const update = await db.from("provider_tenants").update({ reminder_sent_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", tenant.id).is("reminder_sent_at", null);
      if (update.error) { failed++; console.error("Tenant reminder ledger update failed", tenant.id, update.error.message); }
      else sent++;
    }
    return json({ ok: true, eligible: q.data?.length ?? 0, sent, failed });
  } catch (error) {
    console.error("provider-tenant-reminders failed", error);
    return json({ error: error instanceof Error ? error.message : "Reminder processing failed" }, 500);
  }
});
