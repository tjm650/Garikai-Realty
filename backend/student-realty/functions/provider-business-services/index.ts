import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const json = (body: unknown, status = 200) => Response.json(body, { status });
const digits = (v: unknown) => String(v ?? "").replace(/\D/g, "");
const list = (body: string, title: string, rows: any[]) => ({
  type: "list", header: "Garikai Realty • Business Services", body, button: "Choose option",
  sections: [{ title, rows: rows.slice(0, 10) }]
});
const mainMenu = () => list("Choose a business service.", "Business Services", [
  { id: "biz_premium", title: "Premium Membership", description: "Subscription and tenant management" },
  { id: "biz_boost", title: "Boost Your Property Market", description: "Request property promotion" },
  { id: "biz_qr", title: "QR Code Marketing", description: "Request property or campaign QR codes" },
  { id: "biz_payments", title: "Payments", description: "Request payment information by email" },
  { id: "main_menu", title: "Main Menu" }
]);
async function getProvider(phone: string) {
  const q = await db.from("providers").select("id,email,business_name,phone_number").eq("is_active", true).eq("verified", true);
  if (q.error) throw q.error;
  return (q.data ?? []).find((p: any) => digits(p.phone_number) === digits(phone)) ?? null;
}
async function properties(providerId: string) {
  const q = await db.from("properties").select("id,name,property_no,is_available,available_rooms").eq("provider_id", providerId).order("name").limit(50);
  if (q.error) throw q.error;
  return q.data ?? [];
}
async function createRequest(provider: any, requestType: string, propertyId: string | null, details: Record<string, unknown>) {
  const email = String(provider.email ?? "").trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "There is no valid email address saved on your provider account. Please contact Garikai staff to update your account email before submitting this request." };
  }
  const q = await db.from("provider_service_requests").insert({
    provider_id: provider.id, property_id: propertyId, request_type: requestType,
    provider_email: email, details
  }).select("id").single();
  if (q.error) throw q.error;
  return { id: q.data.id, email };
}
Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const secret = Deno.env.get("PROVIDER_WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-jeff-provider-secret") !== secret) return json({ error: "unauthorized" }, 401);
  try {
    const body = await req.json();
    const phone = String(body?.phone_number ?? "");
    const message = String(body?.message ?? "").trim();
    if (!phone || !message) return json({ error: "phone_number and message are required" }, 400);
    const provider = await getProvider(phone);
    if (!provider) return json({ error: "Verified provider not found" }, 404);
    const cmd = message.toLowerCase();

    if (["menu_business_services", "business_services", "business services"].includes(cmd)) {
      return json({ handled: true, interactive: mainMenu() });
    }
    if (cmd === "biz_premium") {
      return json({ handled: true, interactive: list(
        "Premium Membership includes Tenant Management, tenant records, and automated tenant and rental-payment reminders.",
        "Premium Membership", [
          { id: "biz_premium_view", title: "View Premium Membership" },
          { id: "biz_subscribe_monthly", title: "Subscribe Monthly" },
          { id: "biz_subscribe_annual", title: "Subscribe Annually" },
          { id: "biz_subscription_request", title: "Request My Subscriptions" },
          { id: "biz_tenant_management", title: "Tenant Management" },
          { id: "biz_services_back", title: "Business Services" }
        ]) });
    }
    if (cmd === "biz_premium_view") {
      return json({ handled: true, reply: "Premium Membership includes Tenant Management, tenant records, tenant reminders, rental-payment reminders and checkout reminders. Choose a monthly or annual subscription, or request your subscription details by email.", interactive: { type: "button", buttons: [{ id: "biz_premium", title: "Premium Membership" }, { id: "biz_services_back", title: "Business Services" }] } });
    }
    if (cmd === "biz_subscribe_monthly" || cmd === "biz_subscribe_annual" || cmd === "biz_subscription_request") {
      const kind = cmd === "biz_subscribe_monthly" ? "premium_subscription_monthly" : cmd === "biz_subscribe_annual" ? "premium_subscription_annual" : "subscription_information";
      const result = await createRequest(provider, kind, null, { source: "provider_whatsapp" });
      if (result.error) return json({ handled: true, reply: result.error, interactive: { type: "button", buttons: [{ id: "biz_premium", title: "Back" }] } });
      const label = kind === "subscription_information" ? "subscription information" : kind === "premium_subscription_monthly" ? "monthly Premium Membership" : "annual Premium Membership";
      return json({ handled: true, reply: "Your request for " + label + " has been recorded. Garikai staff will prepare the relevant details and contact you at " + result.email + ". No payment has been taken through WhatsApp.", interactive: { type: "button", buttons: [{ id: "biz_premium", title: "Premium Membership" }, { id: "biz_services_back", title: "Business Services" }] } });
    }
    if (cmd === "biz_boost") {
      const ps = await properties(provider.id);
      if (!ps.length) return json({ handled: true, reply: "You do not have any registered properties to promote." });
      return json({ handled: true, interactive: list("Select the property you want Garikai staff to promote.", "Your Properties", ps.map((p: any) => ({ id: "biz_boost_property_" + p.id, title: String(p.name ?? p.property_no ?? "Property").slice(0, 24), description: p.is_available ? "Available" : "Currently unavailable" }))) });
    }
    if (cmd.startsWith("biz_boost_property_")) {
      const id = cmd.slice("biz_boost_property_".length);
      const q = await db.from("properties").select("id,name").eq("id", id).eq("provider_id", provider.id).maybeSingle();
      if (q.error) throw q.error;
      if (!q.data) return json({ handled: true, reply: "Property not found under your provider account." });
      return json({ handled: true, interactive: list("What would you like to promote at " + q.data.name + "?", "Promotion Type", [
        { id: "biz_boost_submit_" + id + "_vacant_rooms", title: "Promote Vacant Rooms" },
        { id: "biz_boost_submit_" + id + "_entire_property", title: "Promote Entire Property" },
        { id: "biz_boost_submit_" + id + "_newly_available", title: "Promote Newly Available Accommodation" },
        { id: "biz_services_back", title: "Cancel" }
      ]) });
    }
    if (cmd.startsWith("biz_boost_submit_")) {
      const match = cmd.match(/^biz_boost_submit_([0-9a-f-]{36})_(vacant_rooms|entire_property|newly_available)$/i);
      if (!match) return json({ handled: true, reply: "Invalid property promotion request." });
      const p = await db.from("properties").select("id,name").eq("id", match[1]).eq("provider_id", provider.id).maybeSingle();
      if (p.error) throw p.error;
      if (!p.data) return json({ handled: true, reply: "Property not found under your provider account." });
      const result = await createRequest(provider, "property_promotion", p.data.id, { promotion_type: match[2], property_name: p.data.name });
      if (result.error) return json({ handled: true, reply: result.error });
      return json({ handled: true, reply: "Your property promotion request has been submitted. Garikai staff will review and manage the promotion, then contact you at " + result.email + " if further information is required.", interactive: { type: "button", buttons: [{ id: "biz_boost", title: "Another Promotion" }, { id: "biz_services_back", title: "Business Services" }] } });
    }

    if (cmd === "biz_qr") {
      const ps = await properties(provider.id);
      if (!ps.length) return json({ handled: true, reply: "You do not have any registered properties for QR Code Marketing." });
      return json({ handled: true, interactive: list("Select the property for the QR code request.", "Your Properties", ps.map((p: any) => ({ id: "biz_qr_property_" + p.id, title: String(p.name ?? p.property_no ?? "Property").slice(0, 24) }))) });
    }
    if (cmd.startsWith("biz_qr_property_")) {
      const id = cmd.slice("biz_qr_property_".length);
      const q = await db.from("properties").select("id,name").eq("id", id).eq("provider_id", provider.id).maybeSingle();
      if (q.error) throw q.error;
      if (!q.data) return json({ handled: true, reply: "Property not found under your provider account." });
      return json({ handled: true, interactive: list("Choose the QR code request type. Garikai staff generate and provide all QR codes.", "QR Code Request", [
        { id: "biz_qr_submit_" + id + "_property", title: "Request Property QR Code" },
        { id: "biz_qr_submit_" + id + "_campaign", title: "Request Campaign QR Code" },
        { id: "biz_services_back", title: "Cancel" }
      ]) });
    }
    if (cmd.startsWith("biz_qr_submit_")) {
      const match = cmd.match(/^biz_qr_submit_([0-9a-f-]{36})_(property|campaign)$/i);
      if (!match) return json({ handled: true, reply: "Invalid QR code request." });
      const p = await db.from("properties").select("id,name").eq("id", match[1]).eq("provider_id", provider.id).maybeSingle();
      if (p.error) throw p.error;
      if (!p.data) return json({ handled: true, reply: "Property not found under your provider account." });
      const result = await createRequest(provider, match[2] === "property" ? "qr_property" : "qr_campaign", p.data.id, { qr_type: match[2], property_name: p.data.name, generated_by: "garikai_staff" });
      if (result.error) return json({ handled: true, reply: result.error });
      return json({ handled: true, reply: "Your QR Code Marketing request has been submitted. Garikai staff will generate the QR code and contact you at " + result.email + ".", interactive: { type: "button", buttons: [{ id: "biz_qr", title: "Another QR Request" }, { id: "biz_services_back", title: "Business Services" }] } });
    }

    if (cmd === "biz_payments") {
      const result = await createRequest(provider, "payment_information", null, { source: "provider_whatsapp", requested_sections: ["transactions", "premium_membership", "boost_campaigns", "qr_marketing", "tenant_placement_commissions"] });
      if (result.error) return json({ handled: true, reply: result.error, interactive: { type: "button", buttons: [{ id: "biz_services_back", title: "Business Services" }] } });
      return json({ handled: true, reply: "Your payment information request has been recorded. Garikai staff will prepare the relevant payment details and send them to " + result.email + ". Payment information is currently provided by email.", interactive: { type: "button", buttons: [{ id: "biz_services_back", title: "Business Services" }, { id: "main_menu", title: "Main Menu" }] } });
    }
    if (cmd === "biz_services_back") return json({ handled: true, interactive: mainMenu() });
    return json({ handled: true, reply: "Please choose an option from Business Services.", interactive: mainMenu() });
  } catch (error) {
    console.error("provider-business-services failed", error);
    return json({ error: error instanceof Error ? error.message : "Unable to process Business Services." }, 500);
  }
});
