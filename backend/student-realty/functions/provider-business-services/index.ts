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
    if (cmd === "biz_tenant_management") {
      return json({ handled: true, interactive: list("Manage tenants registered under your properties. This feature is included with Premium Membership.", "Tenant Management", [
        { id: "tenant_manage", title: "Manage Tenants" },
        { id: "biz_premium", title: "Premium Membership" }
      ]) });
    }
    if (cmd === "tenant_manage") {
      const q = await db.from("provider_tenants").select("id,tenant_name,check_in_date,expected_checkout_date,status,properties(name)").eq("provider_id", provider.id).order("created_at", { ascending: false }).limit(10);
      if (q.error) throw q.error;
      const rows = (q.data ?? []).map((t: any) => ({
        id: "tenant_open_" + t.id,
        title: String(t.tenant_name ?? "Tenant").slice(0, 24),
        description: String((t.properties?.name ?? "Property") + " • " + t.status).slice(0, 72)
      }));
      rows.push({ id: "biz_premium", title: "Back to Premium Membership" });
      return json({ handled: true, reply: rows.length > 1 ? "Your registered tenants:" : "No tenant records are available yet.", interactive: list("Select a tenant record.", "Tenants", rows) });
    }
    if (cmd.startsWith("tenant_open_")) {
      const id = cmd.slice("tenant_open_".length);
      const q = await db.from("provider_tenants").select("id,tenant_name,tenant_phone,check_in_date,rental_payment_schedule,expected_checkout_date,status,properties(name)").eq("id", id).eq("provider_id", provider.id).maybeSingle();
      if (q.error) throw q.error;
      if (!q.data) return json({ handled: true, reply: "Tenant record not found." });
      const t = q.data;
      return json({ handled: true, reply: "TENANT DETAILS\n\nTenant: " + t.tenant_name + "\nProperty: " + (t.properties?.name ?? "Not set") + "\nCheck-in: " + t.check_in_date + "\nRental payment schedule: " + (t.rental_payment_schedule ?? "Not set") + "\nExpected checkout: " + (t.expected_checkout_date ?? "Not provided") + "\nStatus: " + t.status + "\n\nConfirm whether this student actually moved in. A booking acceptance alone is not a successful placement.", interactive: list("Choose the appropriate tenant action.", "Tenant Actions", [{ id: "tenant_confirm_" + t.id, title: "Confirm Tenant Details" }, { id: "tenant_edit_" + t.id, title: "Edit Tenant Details" }, { id: "tenant_submit_" + t.id, title: "Submit Tenant Details" }, { id: "tenant_moved_in_" + t.id, title: "Confirm Move-in" }, { id: "tenant_not_moved_in_" + t.id, title: "Student Not Moved In" }]) });
    }
    if (cmd.startsWith("tenant_confirm_") || cmd.startsWith("tenant_edit_")) {
      const id = cmd.slice(cmd.indexOf("_", 7) + 1);
      const q = await db.from("provider_tenants").select("id,tenant_name,expected_checkout_date").eq("id", id).eq("provider_id", provider.id).maybeSingle();
      if (q.error) throw q.error;
      if (!q.data) return json({ handled: true, reply: "Tenant record not found." });
      if (cmd.startsWith("tenant_confirm_") && q.data.expected_checkout_date) {
        return json({ handled: true, reply: "Please review the expected checkout date (" + q.data.expected_checkout_date + ") and submit the tenant details when correct.", interactive: { type: "button", buttons: [{ id: "tenant_submit_" + id, title: "Submit Tenant Details" }, { id: "tenant_edit_" + id, title: "Edit Tenant Details" }] } });
      }
      const up = await db.from("provider_tenant_edit_sessions").upsert({ phone_digits: digits(phone), provider_id: provider.id, tenant_id: id, field_name: "expected_checkout_date", updated_at: new Date().toISOString() }, { onConflict: "phone_digits" });
      if (up.error) throw up.error;
      return json({ handled: true, reply: "Please enter the expected checkout date for " + q.data.tenant_name + " in YYYY-MM-DD format." });
    }
    const movedIn = cmd.match(/^tenant_moved_in_([0-9a-f-]{36})$/i);
    if (movedIn) {
      const tenantId = movedIn[1];
      const tenantInfo = await db.from("provider_tenants").select("id,tenant_name,tenant_phone,property_id,properties(name)").eq("id", tenantId).eq("provider_id", provider.id).maybeSingle();
      if (tenantInfo.error) throw tenantInfo.error;
      if (!tenantInfo.data) return json({ handled: true, reply: "Tenant record not found under your provider account." });
      const result = await db.rpc("confirm_successful_tenant_placement", { p_tenant_id: tenantId, p_provider_id: provider.id });
      if (result.error) throw result.error;
      const outcome = Array.isArray(result.data) ? result.data[0] : result.data;
      if (!outcome?.success) return json({ handled: true, reply: "This tenant record could not be confirmed. Please refresh Manage Tenants." });
      const count = Number(outcome.successful_placements ?? 0);
      const due = Number(outcome.payable_placements ?? 0);
      const message = count >= 5
        ? "Successful move-in recorded. Your provider account has " + count + " successful tenant placements. All " + due + " accrued placement fees are now marked payable. Garikai staff will reconcile the fee amounts and send the payment details to your saved email."
        : "Successful move-in recorded. Your provider account has " + count + " of the 5 successful tenant placements required before accrued placement fees become payable. Only confirmed move-ins count.";
      return json({ handled: true, reply: message, notify_student: tenantInfo.data.tenant_phone ? { status: "successful_placement", phone_number: tenantInfo.data.tenant_phone, text: "Your move-in has been confirmed. You are now recorded as a tenant at " + (tenantInfo.data.properties?.name ?? "the property") + " with " + (provider.business_name ?? "your accommodation provider") + ". Welcome!" } : null, interactive: { type: "button", buttons: [{ id: "tenant_manage", title: "Manage Tenants" }, { id: "biz_services_back", title: "Business Services" }] } });
    }
    const notMovedIn = cmd.match(/^tenant_not_moved_in_([0-9a-f-]{36})$/i);
    if (notMovedIn) {
      const updated = await db.from("provider_tenants").update({ status: "not_moved_in", updated_at: new Date().toISOString() }).eq("id", notMovedIn[1]).eq("provider_id", provider.id).select("id").maybeSingle();
      if (updated.error) throw updated.error;
      if (!updated.data) return json({ handled: true, reply: "Tenant record not found under your provider account." });
      return json({ handled: true, reply: "Recorded: the student has not moved in. No successful placement or placement fee has been recorded.", interactive: { type: "button", buttons: [{ id: "tenant_manage", title: "Manage Tenants" }] } });
    }

    if (cmd.startsWith("tenant_submit_")) {
      const id = cmd.slice("tenant_submit_".length);
      const q = await db.from("provider_tenants").update({ status: "active", details_confirmed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", id).eq("provider_id", provider.id).not("expected_checkout_date", "is", null).select("id").maybeSingle();
      if (q.error) throw q.error;
      if (!q.data) return json({ handled: true, reply: "Please provide an expected checkout date before submitting tenant details.", interactive: { type: "button", buttons: [{ id: "tenant_edit_" + id, title: "Edit Tenant Details" }] } });
      const cleared = await db.from("provider_tenant_edit_sessions").delete().eq("phone_digits", digits(phone));
      if (cleared.error) throw cleared.error;
      return json({ handled: true, reply: "Tenant details have been submitted and saved successfully.", interactive: { type: "button", buttons: [{ id: "tenant_manage", title: "Manage Tenants" }, { id: "biz_premium", title: "Premium Membership" }] } });
    }

    const session = await db.from("provider_tenant_edit_sessions").select("tenant_id,provider_id").eq("phone_digits", digits(phone)).maybeSingle();
    if (session.error) throw session.error;
    if (session.data?.provider_id === provider.id) {
      const date = message.trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
        return json({ handled: true, reply: "Please enter a valid expected checkout date in YYYY-MM-DD format." });
      }
      const saved = await db.from("provider_tenants").update({ expected_checkout_date: date, updated_at: new Date().toISOString() }).eq("id", session.data.tenant_id).eq("provider_id", provider.id).select("id").maybeSingle();
      if (saved.error) throw saved.error;
      if (!saved.data) return json({ handled: true, reply: "Tenant record not found. Please open Manage Tenants again." });
      await db.from("provider_tenant_edit_sessions").delete().eq("phone_digits", digits(phone));
      return json({ handled: true, reply: "Expected checkout date saved as " + date + ". Submit the tenant details to complete registration.", interactive: { type: "button", buttons: [{ id: "tenant_submit_" + session.data.tenant_id, title: "Submit Tenant Details" }, { id: "tenant_manage", title: "Manage Tenants" }] } });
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
