import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const SUPA = Deno.env.get("SUPABASE_URL")!;
const SECRET = Deno.env.get("PROVIDER_WEBHOOK_SECRET")!;
const json = (body: unknown, status = 200) => Response.json(body, { status });
const digits = (v: unknown) => String(v ?? "").replace(/\D/g, "");
const list = (body: string, section: string, rows: any[]) => ({
  type: "list", header: "Garikai Realty • Membership", body, button: "Choose option",
  sections: [{ title: section, rows: rows.slice(0, 10) }]
});
const money = (value: number, currency: string) => currency + " " + value.toFixed(2);
async function getProvider(phone: string) {
  const q = await db.from("providers").select("id,email,business_name,phone_number")
    .eq("is_active", true).eq("verified", true);
  if (q.error) throw q.error;
  return (q.data ?? []).find((p: any) => digits(p.phone_number) === digits(phone)) ?? null;
}
async function createRequest(providerId: string, type: string, details: Record<string, unknown>, packageId: string | null = null) {
  const q = await db.from("provider_membership_requests")
    .insert({ provider_id: providerId, package_id: packageId, request_type: type, details })
    .select("id").single();
  if (q.error) throw q.error;
  return q.data.id as string;
}
async function membershipMenu() {
  return list("Choose Free or Premium Membership.", "Membership", [
    { id: "mem_free_menu", title: "Free Membership", description: "Free provider requests and information" },
    { id: "mem_premium", title: "Premium Membership", description: "Subscription packages and premium services" },
    { id: "main_menu", title: "Main Menu" }
  ]);
}
async function freeMenu() {
  const q = await db.from("provider_membership_packages")
    .select("id,package_name,package_description")
    .eq("membership_type", "free").eq("is_active", true).order("package_name");
  if (q.error) throw q.error;
  const rows = (q.data ?? []).map((p: any) => ({
    id: "mem_free_" + p.id,
    title: String(p.package_name).slice(0, 24),
    description: String(p.package_description || "Free membership service").slice(0, 72)
  }));
  rows.push({ id: "mem_menu", title: "Back to Membership" });
  return list("Choose a Free Membership service. All listed packages are free.", "Free Membership", rows);
}
async function premiumMenu() {
  const q = await db.from("provider_membership_packages")
    .select("id,package_name,package_description")
    .eq("membership_type", "premium").eq("is_active", true)
    .order("package_name").order("package_duration").order("currency_type");
  if (q.error) throw q.error;
  const unique = new Map<string, any>();
  for (const p of q.data ?? []) if (!unique.has(p.package_name)) unique.set(p.package_name, p);
  const rows = Array.from(unique.values()).map((p: any) => {
    const name = String(p.package_name);
    const shortName = name.startsWith("Boost Your Property Market") ? "Boost Property Market"
      : name.startsWith("QR Code Marketing") ? "QR Code Marketing"
      : name.startsWith("Business Partnerships") ? "Business Partnerships"
      : name.startsWith("Property Market Intelligence") ? "Property Intelligence"
      : name.startsWith("Subscribe to all") ? "Subscribe to All" : name.slice(0, 24);
    return {
      id: "mem_package_" + p.id,
      title: shortName,
      description: (name + " — " + String(p.package_description || "Premium package")).slice(0, 72)
    };
  });
  rows.push({ id: "mem_menu", title: "Back to Membership" });
  return list("Select a Premium Membership package.", "Premium Membership", rows);
}
async function invokeLegacy(phone: string, command: string) {
  const response = await fetch(SUPA + "/functions/v1/provider-business-services", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-jeff-provider-secret": SECRET },
    body: JSON.stringify({ phone_number: phone, message: command })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result?.error ?? "Unable to open the selected service.");
  return result;
}
async function deliverSubscribedPackage(providerId: string, phone: string, packageId: string, packageName: string, subscriptionId: string) {
  if (packageName.startsWith("Boost Your Property Market")) return await invokeLegacy(phone, "biz_boost");
  if (packageName.startsWith("QR Code Marketing")) return await invokeLegacy(phone, "biz_qr");
  const services = packageName.startsWith("Subscribe to all")
    ? ["Boost Your Property Market", "QR Code Marketing", "Property Market Intelligence"]
    : [packageName];
  for (const service of services) {
    await createRequest(providerId, "premium_service_request", {
      package_name: packageName, active_subscription_id: subscriptionId, service, source: "provider_whatsapp"
    }, packageId);
  }
  return { handled: true, reply: "Your active subscription for " + packageName + " has been verified. Your service request has been sent to the Garikai administration system.", interactive: { type: "button", buttons: [{ id: "mem_premium", title: "Premium Packages" }, { id: "mem_menu", title: "Membership" }] } };
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!SECRET || req.headers.get("x-jeff-provider-secret") !== SECRET) return json({ error: "unauthorized" }, 401);
  try {
    const body = await req.json();
    const phone = String(body?.phone_number ?? "");
    const message = String(body?.message ?? "").trim();
    if (!phone || !message) return json({ error: "phone_number and message are required" }, 400);
    const provider = await getProvider(phone);
    if (!provider) return json({ error: "Verified provider not found" }, 404);
    const cmd = message.toLowerCase();

    if (["menu_membership", "membership", "mem_menu"].includes(cmd)) {
      return json({ handled: true, interactive: await membershipMenu() });
    }
    if (cmd === "mem_free_menu") return json({ handled: true, interactive: await freeMenu() });
    if (cmd === "mem_premium") return json({ handled: true, interactive: await premiumMenu() });
    if (cmd === "mem_menu") return json({ handled: true, interactive: await membershipMenu() });

    const free = cmd.match(/^mem_free_([0-9a-f-]{36})$/i);
    if (free) {
      const p = await db.from("provider_membership_packages")
        .select("id,membership_type,package_name,package_description,package_price")
        .eq("id", free[1]).eq("membership_type", "free").eq("is_active", true).maybeSingle();
      if (p.error) throw p.error;
      if (!p.data) return json({ handled: true, reply: "That free membership option is no longer available. Please reopen Membership." });
      const type = p.data.package_name === "Tenant Management" ? "free_tenant_management"
        : p.data.package_name === "Membership Record" ? "free_membership_record" : "free_property_analytics";
      const requestId = await createRequest(provider.id, type, {
        package_name: p.data.package_name,
        package_description: p.data.package_description,
        price: 0,
        source: "provider_whatsapp"
      }, p.data.id);
      return json({ handled: true, reply: "Your Free Membership request for " + p.data.package_name + " has been submitted successfully. Garikai staff will review it through the administration system. Request reference: " + requestId.slice(0, 8).toUpperCase() + ". This package is free (0.00).", interactive: { type: "button", buttons: [{ id: "mem_menu", title: "Membership" }, { id: "main_menu", title: "Main Menu" }] } });
    }

    const selectedPackage = cmd.match(/^mem_package_([0-9a-f-]{36})$/i);
    if (selectedPackage) {
      const p = await db.from("provider_membership_packages").select("id,package_name,package_description")
        .eq("id", selectedPackage[1]).eq("membership_type", "premium").eq("is_active", true).maybeSingle();
      if (p.error) throw p.error;
      if (!p.data) return json({ handled: true, reply: "That Premium package is unavailable. Please reopen Premium Membership." });
      const active = await db.from("provider_memberships")
        .select("id,expires_at,provider_membership_packages!inner(package_name)")
        .eq("provider_id", provider.id).eq("status", "active")
        .eq("provider_membership_packages.package_name", p.data.package_name)
        .gt("expires_at", new Date().toISOString()).order("expires_at", { ascending: false }).limit(1);
      if (active.error) throw active.error;
      if (active.data?.length) {
        const result = await deliverSubscribedPackage(provider.id, phone, p.data.id, p.data.package_name, active.data[0].id);
        return json({ ...result, handled: true });
      }
      return json({ handled: true, reply: "You have not subscribed to this package. Select Proceed to subscribe.\n\n" + p.data.package_name, interactive: { type: "button", buttons: [
        { id: "mem_proceed_" + p.data.id, title: "Proceed to Subscribe" },
        { id: "mem_premium", title: "Back to Packages" }
      ] } });
    }

    const proceed = cmd.match(/^mem_proceed_([0-9a-f-]{36})$/i);
    if (proceed) {
      const p = await db.from("provider_membership_packages").select("id,package_name")
        .eq("id", proceed[1]).eq("membership_type", "premium").eq("is_active", true).maybeSingle();
      if (p.error) throw p.error;
      if (!p.data) return json({ handled: true, reply: "Package not found. Please reopen Premium Membership." });
      return json({ handled: true, reply: "Package: " + p.data.package_name + "\nChoose your package duration.", interactive: list("Choose package duration.", "Package Duration", [
        { id: "mem_duration_" + p.data.id + "_monthly", title: "Monthly" },
        { id: "mem_duration_" + p.data.id + "_yearly", title: "Yearly" },
        { id: "mem_premium", title: "Back to Premium Packages" }
      ]) });
    }

    const duration = cmd.match(/^mem_duration_([0-9a-f-]{36})_(monthly|yearly)$/i);
    if (duration) {
      const p = await db.from("provider_membership_packages").select("id,package_name")
        .eq("id", duration[1]).eq("membership_type", "premium").eq("is_active", true).maybeSingle();
      if (p.error) throw p.error;
      if (!p.data) return json({ handled: true, reply: "Package not found. Please reopen Premium Membership." });
      return json({ handled: true, reply: "Package: " + p.data.package_name + "\nDuration: " + duration[2] + "\n\nChoose the currency for your payment requisition.", interactive: list("Select currency type.", "Currency Type", [
        { id: "mem_currency_" + p.data.id + "_" + duration[2] + "_ZWG", title: "ZWG" },
        { id: "mem_currency_" + p.data.id + "_" + duration[2] + "_USD", title: "USD" }
      ]) });
    }

    const currency = cmd.match(/^mem_currency_([0-9a-f-]{36})_(monthly|yearly)_(zwg|usd)$/i);
    if (currency) {
      const packageId = currency[1], packageDuration = currency[2], currencyType = currency[3].toUpperCase();
      const p = await db.from("provider_membership_packages")
        .select("id,package_name,package_description,package_duration,currency_type,package_price,vat,discount,discount_reason,what_you_are_paying_for")
        .eq("package_name", (await db.from("provider_membership_packages").select("package_name").eq("id", packageId).eq("membership_type", "premium").maybeSingle()).data?.package_name ?? "")
        .eq("membership_type", "premium").eq("package_duration", packageDuration)
        .eq("currency_type", currencyType).eq("is_active", true).maybeSingle();
      if (p.error) throw p.error;
      if (!p.data) return json({ handled: true, reply: "The selected package is not configured for " + packageDuration + " in " + currencyType + ". Please contact Garikai staff." });
      if (p.data.package_price === null || p.data.package_price === undefined) {
        return json({ handled: true, reply: "You have not subscribed to " + p.data.package_name + ". The package price for " + packageDuration + " (" + currencyType + ") has not yet been configured. Please contact Garikai staff to complete the subscription requisition.", interactive: { type: "button", buttons: [{ id: "mem_premium", title: "Premium Packages" }, { id: "mem_menu", title: "Membership" }] } });
      }
      const base = Number(p.data.package_price);
      const discountAmount = Number(p.data.discount ?? 0);
      const vatAmount = Number(p.data.vat ?? 0);
      const total = Math.max(0, base - discountAmount + vatAmount);
      const details = {
        package_name: p.data.package_name, package_description: p.data.package_description,
        package_duration: packageDuration, currency_type: currencyType,
        package_price: base, discount: discountAmount, discount_reason: p.data.discount_reason,
        vat: vatAmount, total_price: total,
        what_you_are_paying_for: p.data.what_you_are_paying_for,
        calculation: "package price - discount + VAT", source: "provider_whatsapp"
      };
      const requestId = await createRequest(provider.id, "membership_payment_requisition", details, p.data.id);
      const expiry = new Date();
      if (packageDuration === "monthly") expiry.setMonth(expiry.getMonth() + 1);
      else expiry.setFullYear(expiry.getFullYear() + 1);
      const subscription = await db.from("provider_memberships").insert({
        provider_id: provider.id, package_id: p.data.id, status: "pending_payment",
        package_duration: packageDuration, currency_type: currencyType, package_price: base,
        vat: vatAmount, discount: discountAmount, discount_reason: p.data.discount_reason,
        total_price: total, what_you_are_paying_for: p.data.what_you_are_paying_for,
        payment_request_id: requestId, expires_at: expiry.toISOString()
      }).select("id").single();
      if (subscription.error) throw subscription.error;
      const receipt = [
        "*PAYMENT REQUISITION*",
        "Item: " + p.data.package_name,
        "Price/" + packageDuration + ": " + money(base, currencyType),
        "Discount: " + money(discountAmount, currencyType) + (p.data.discount_reason ? " (" + p.data.discount_reason + ")" : ""),
        "VAT: " + money(vatAmount, currencyType),
        "Total Price/" + packageDuration + ": " + money(total, currencyType),
        "",
        "What you are paying for:",
        p.data.what_you_are_paying_for || "Package description to be provided by Garikai."
      ].join("\n");
      return json({ handled: true, reply: "You have not subscribed to this package. Your payment requisition has been created and is awaiting payment processing.\n\n" + receipt + "\n\nRequisition reference: " + requestId.slice(0, 8).toUpperCase(), interactive: { type: "button", buttons: [{ id: "mem_premium", title: "Premium Packages" }, { id: "mem_menu", title: "Membership" }] }, membership_requisition_id: requestId, subscription_id: subscription.data.id });
    }

    if (cmd === "biz_tenant_management") {
      return json({ handled: true, interactive: list("Tenant Management is available through your Membership services.", "Tenant Management", [
        { id: "tenant_manage", title: "Manage Tenants" },
        { id: "mem_menu", title: "Membership" }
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
      rows.push({ id: "mem_premium", title: "Back to Premium Membership" });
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
      return json({ handled: true, reply: message, notify_student: tenantInfo.data.tenant_phone ? { status: "successful_placement", phone_number: tenantInfo.data.tenant_phone, text: "Your move-in has been confirmed. You are now recorded as a tenant at " + (tenantInfo.data.properties?.name ?? "the property") + " with " + (provider.business_name ?? "your accommodation provider") + ". Welcome!" } : null, interactive: { type: "button", buttons: [{ id: "tenant_manage", title: "Manage Tenants" }, { id: "mem_menu", title: "Membership" }] } });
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
      return json({ handled: true, reply: "Tenant details have been submitted and saved successfully.", interactive: { type: "button", buttons: [{ id: "tenant_manage", title: "Manage Tenants" }, { id: "mem_premium", title: "Premium Membership" }] } });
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

    return json({ handled: true, reply: "Please select an option from Membership.", interactive: await membershipMenu() });
  } catch (error) {
    console.error("provider-membership failed", error);
    return json({ error: error instanceof Error ? error.message : "Unable to process Membership." }, 500);
  }
});
