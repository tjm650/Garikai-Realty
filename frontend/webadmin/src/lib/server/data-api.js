import { getSupabaseConfig, requireAdmin } from "@/lib/server/admin-auth";

const ENTITY_CONFIG = {
  Provider: {
    table: "providers", module: "Provider Management",
    fields: ["id","user_id","business_name","phone_number","contact_name","email","is_active","verified","rating","total_reviews","first_name","surname","gender","created_at","updated_at"],
    writable: ["business_name","phone_number","contact_name","email","is_active","verified","first_name","surname","gender"],
  },
  Property: {
    table: "properties", module: "Property Management",
    fields: ["id","provider_id","name","description","address","city","latitude","longitude","property_type","bedrooms","bathrooms","price","currency","is_available","metadata","created_at","updated_at","property_no","total_rooms","available_rooms","available_1h_rooms","available_2h_rooms","available_3h_rooms","available_4h_rooms","amenities","price_per_semester","price_per_month","price_per_week","price_per_day","distance_from_campus","campus_name","gender_preference","rating","total_reviews","availability_updated_at","density_category","suburb_name","street","house_number","total_1h_rooms","total_2h_rooms","total_3h_rooms","total_4h_rooms","location","verified","verified_at","verified_by_admin_id"],
    writable: ["provider_id","name","description","address","city","latitude","longitude","property_type","bedrooms","bathrooms","price","currency","is_available","metadata","property_no","total_rooms","available_rooms","available_1h_rooms","available_2h_rooms","available_3h_rooms","available_4h_rooms","amenities","price_per_semester","price_per_month","price_per_week","price_per_day","distance_from_campus","campus_name","gender_preference","density_category","suburb_name","street","house_number","total_1h_rooms","total_2h_rooms","total_3h_rooms","total_4h_rooms","location","verified","verified_at","verified_by_admin_id"],
  },
  MembershipPackage: {
    table: "provider_membership_packages", module: "Membership",
    fields: ["id","membership_type","package_name","package_description","discount_reason","what_you_are_paying_for","is_active","created_at","updated_at","package_price_zwg","package_price_usd","vat_zwg","vat_usd","discount_zwg","discount_usd"],
    writable: ["membership_type","package_name","package_description","discount_reason","what_you_are_paying_for","is_active","package_price_zwg","package_price_usd","vat_zwg","vat_usd","discount_zwg","discount_usd"],
  },
  MembershipRecord: {
    table: "provider_memberships", module: "Membership",
    fields: ["id","provider_id","package_id","status","package_period","currency_type","package_price","vat","discount","discount_reason","total_price","what_you_are_paying_for","starts_at","expires_at","payment_request_id","created_at","updated_at"],
    writable: ["provider_id","package_id","status","package_period","currency_type","package_price","vat","discount","discount_reason","total_price","what_you_are_paying_for","starts_at","expires_at","payment_request_id"],
  },
  MembershipRequest: {
    table: "provider_membership_requests", module: "Membership",
    fields: ["id","provider_id","package_id","request_type","details","status","created_at","updated_at"],
    writable: ["provider_id","package_id","request_type","details","status"],
  },
  MarketingRequest: {
    table: "provider_service_requests", module: "Marketing",
    fields: ["id","provider_id","property_id","request_type","provider_email","details","status","created_at","updated_at"],
    writable: ["provider_id","property_id","request_type","provider_email","details","status"],
  },
  MarketingPackage: {
    table: "property_marketing_packages", module: "Marketing",
    fields: ["id","package_name","package_description","deliverables","period","package_price_zwg","package_price_usd","vat_zwg","vat_usd","discount_zwg","discount_usd","discount_reason","is_active","created_at","updated_at"],
    writable: ["package_name","package_description","deliverables","period","package_price_zwg","package_price_usd","vat_zwg","vat_usd","discount_zwg","discount_usd","discount_reason","is_active"],
  },
  MarketingCampaign: {
    table: "property_marketing_campaigns", module: "Marketing",
    fields: ["id","source_request_id","provider_id","property_id","package_id","campaign_name","campaign_description","status","channels","objectives","starts_at","ends_at","budget_amount","currency_type","created_by_admin_id","created_at","updated_at"],
    writable: ["source_request_id","provider_id","property_id","package_id","campaign_name","campaign_description","status","channels","objectives","starts_at","ends_at","budget_amount","currency_type","created_by_admin_id"],
  },
  CampaignHistory: {
    table: "property_marketing_campaign_history", module: "Marketing",
    fields: ["id","campaign_id","previous_status","new_status","changed_by_admin_id","change_notes","changed_at"],
    writable: ["campaign_id","previous_status","new_status","changed_by_admin_id","change_notes"],
  },
  PropertyPerformance: {
    table: "property_marketing_performance", module: "Marketing",
    fields: ["id","campaign_id","property_id","metric_date","source","impressions","reach","views","clicks","inquiries","whatsapp_clicks","shares","saves","leads","conversions","notes","metadata","recorded_by_admin_id","created_at","updated_at"],
    writable: ["campaign_id","property_id","metric_date","source","impressions","reach","views","clicks","inquiries","whatsapp_clicks","shares","saves","leads","conversions","notes","metadata","recorded_by_admin_id"],
  },
  Transaction: {
    table: "transactions", module: "Transactions",
    fields: ["id","booking_id","user_id","amount","currency","provider_reference","status","metadata","created_at","updated_at","transaction_number","payment_method","pop_path","pop_verified","verified_at","paid_at","failure_reason","service_type","service_record_id"],
    writable: [],
  },
  AdminAccount: {
    table: "admin_profiles", module: "Administration",
    fields: ["id","auth_user_id","admin_id","first_name","surname","email","phone_number","role","is_active","last_login_at","created_by","created_at","updated_at"],
    writable: ["admin_id","first_name","surname","email","phone_number","role","is_active"],
  },
  AuditLog: {
    table: "admin_audit_logs", module: "Administration",
    fields: ["id","admin_profile_id","admin_id","admin_name","admin_email","action","module","record_id","details","created_at"],
    writable: [],
  },
  Partnership: {
    table: "partnerships", module: "Business Partnerships",
    fields: ["id","partnership_name","organisation","partnership_type","description","objectives","status","contact_name","contact_email","contact_phone","start_date","end_date","notes","created_by_admin_id","created_at","updated_at"],
    writable: ["partnership_name","organisation","partnership_type","description","objectives","status","contact_name","contact_email","contact_phone","start_date","end_date","notes","created_by_admin_id"],
  },
  PartnershipParticipant: {
    table: "partnership_participants", module: "Business Partnerships",
    fields: ["id","partnership_id","full_name","email","phone","participant_role","programme","status","joined_date","notes","created_at","updated_at"],
    writable: ["partnership_id","full_name","email","phone","participant_role","programme","status","joined_date","notes"],
  },
};

const READ_ROLES = {
  "Provider Management": ["executive","customer_service","operational","finance","marketing"],
  "Property Management": ["executive","customer_service","operational","finance","marketing"],
  Membership: ["executive","customer_service","operational","finance","marketing"],
  Marketing: ["executive","customer_service","operational","finance","marketing"],
  Transactions: ["executive","customer_service","operational","finance","marketing"],
  "Business Partnerships": ["executive","customer_service","operational"],
  Administration: ["executive"],
};
const WRITE_ROLES = {
  "Provider Management": ["executive","customer_service","operational"],
  "Property Management": ["executive","operational","marketing"],
  Membership: ["executive","operational"],
  Marketing: ["executive","marketing"],
  Transactions: ["executive","finance"],
  "Business Partnerships": ["executive","customer_service","operational"],
  Administration: ["executive"],
};

const ALIASES = {
  created_date: "created_at",
  updated_date: "updated_at",
  request_id: "source_request_id",
  changed_by: "changed_by_admin_id",
  verified_by: "verified_by_admin_id",
  student_name: "full_name",
  student_email: "email",
  student_phone: "phone",
  participation_role: "participant_role",
  price_usd: "package_price_usd",
  price_zwg: "package_price_zwg",
  benefits: "deliverables",
  record_ref: "record_id",
};

function mapField(key) { return ALIASES[key] || key; }

function mapInput(entity, input, config, admin) {
  const output = {};
  for (const [key, value] of Object.entries(input || {})) {
    const target = mapField(key);
    if (!config.writable.includes(target)) continue;
    output[target] = value;
  }
  if (entity === "Property" && Object.prototype.hasOwnProperty.call(output, "city") && output.city !== "Bulawayo") {
    throw new Error("Properties can only be registered in Bulawayo at this stage.");
  }
  if (entity === "Property" && Object.prototype.hasOwnProperty.call(output, "verified")) {
    output.verified_at = output.verified ? new Date().toISOString() : null;
    output.verified_by_admin_id = output.verified ? admin.id : null;
  }
  if (entity === "MarketingCampaign" && !output.created_by_admin_id) output.created_by_admin_id = admin.id;
  if (entity === "CampaignHistory") output.changed_by_admin_id = admin.id;
  if (entity === "PropertyPerformance") output.recorded_by_admin_id = admin.id;
  if (entity === "Partnership") output.created_by_admin_id = admin.id;
  return output;
}

function normalize(entity, row) {
  const value = { ...row };
  if (value.created_at) value.created_date = value.created_at;
  if (value.updated_at) value.updated_date = value.updated_at;
  if (entity === "Property" && value.verified_by_admin_id) value.verified_by = value.verified_by_admin_id;
  if (entity === "MarketingCampaign") value.request_id = value.source_request_id || null;
  if (entity === "CampaignHistory") value.changed_by = value.changed_by_admin_id || null;
  if (entity === "PartnershipParticipant") {
    value.student_name = value.full_name;
    value.student_email = value.email;
    value.student_phone = value.phone;
    value.participation_role = value.participant_role;
  }
  if (entity === "MarketingPackage") {
    value.price_usd = value.package_price_usd;
    value.price_zwg = value.package_price_zwg;
    value.benefits = value.deliverables;
  }
  if (entity === "AuditLog") {
    value.record_ref = value.record_id;
    value.details = typeof value.details === "string" ? value.details : JSON.stringify(value.details || {});
    value.created_date = value.created_at;
    value.admin_email = value.admin_email || "";
  }
  if (entity === "CampaignHistory") value.created_date = value.changed_at;
  return value;
}

function filterAllowed(config, query) {
  const pairs = [];
  for (const [key, value] of Object.entries(query || {})) {
    const target = mapField(key);
    if (!config.fields.includes(target)) continue;
    pairs.push([target, value === null ? "is.null" : `eq.${String(value)}`]);
  }
  return pairs;
}

async function supabaseRequest(path, options = {}) {
  const { url, serviceKey } = getSupabaseConfig();
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    cache: "no-store",
  });
  const body = await response.text();
  let payload = null;
  try { payload = body ? JSON.parse(body) : null; } catch { payload = body; }
  if (!response.ok) {
    const message = payload?.message || payload?.hint || "The database request failed.";
    throw new Error(message);
  }
  return payload;
}

async function writeAudit(admin, action, module, recordId, details = {}) {
  await supabaseRequest("admin_audit_logs", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      admin_profile_id: admin.id,
      admin_id: admin.admin_id,
      admin_name: [admin.first_name, admin.surname].filter(Boolean).join(" "),
      admin_email: admin.email,
      action,
      module,
      record_id: recordId ? String(recordId) : null,
      details,
    }),
  });
}

async function createAdminAccount(body, admin) {
  const { url, serviceKey } = getSupabaseConfig();
  const adminId = String(body.admin_id || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!/^[A-Za-z0-9_-]{3,40}$/.test(adminId)) throw new Error("Admin ID must be 3–40 characters using letters, numbers, dashes or underscores.");
  if (!email || !password) throw new Error("Email and initial password are required.");
  if (password.length < 10) throw new Error("Use an initial password of at least 10 characters.");
  if (!["executive","customer_service","operational","finance","marketing"].includes(body.role)) throw new Error("Select a valid administrator role.");

  const userResponse = await fetch(`${url}/auth/v1/admin/users`, {
    method: "POST",
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, email_confirm: true }),
    cache: "no-store",
  });
  const userPayload = await userResponse.json();
  if (!userResponse.ok || !userPayload.id) {
    throw new Error(userPayload.msg || userPayload.message || "Supabase Auth could not create the administrator login.");
  }

  let profile;
  try {
    profile = await supabaseRequest("admin_profiles", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        auth_user_id: userPayload.id,
        admin_id: adminId,
        first_name: body.first_name,
        surname: body.surname,
        email,
        phone_number: body.phone_number || null,
        role: body.role,
        is_active: body.is_active !== false,
        created_by: admin.auth_user_id,
      }),
    });
  } catch (error) {
    await fetch(`${url}/auth/v1/admin/users/${userPayload.id}`, {
      method: "DELETE",
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      cache: "no-store",
    });
    throw error;
  }
  await writeAudit(admin, "Created administrator account", "Administration", profile?.[0]?.id, { admin_id: adminId, role: body.role });
  return normalize("AdminAccount", profile[0]);
}

export async function handleEntityRequest(request, entity) {
  const config = ENTITY_CONFIG[entity];
  if (!config) return Response.json({ error: "Unknown data resource." }, { status: 404 });

  const permission = await requireAdmin(request, READ_ROLES[config.module]);
  if (permission.error) return permission.error;
  const { admin } = permission;
  const method = request.method.toUpperCase();

  if (method !== "GET") {
    const origin = request.headers.get("origin");
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
    if (origin && host) {
      try {
        if (new URL(origin).host !== host) {
          return Response.json({ error: "Cross-origin request rejected." }, { status: 403 });
        }
      } catch {
        return Response.json({ error: "Invalid request origin." }, { status: 403 });
      }
    }
  }

  const premiumPackageManager = entity === "MembershipPackage" && admin.role === "marketing";
  if (method !== "GET" && admin.role !== "super_administrator" && !WRITE_ROLES[config.module]?.includes(admin.role) && !premiumPackageManager) {
    return Response.json({ error: "You do not have permission to change this resource." }, { status: 403 });
  }
  if (method === "GET") {
    const params = new URL(request.url).searchParams;
    const query = params.get("filter") ? JSON.parse(params.get("filter")) : {};
    const effectiveQuery = { ...query };
    let providerBookingIds = null;
    if (entity === "Transaction" && effectiveQuery.provider_id) {
      const bookings = await supabaseRequest(`bookings?select=id&provider_id=eq.${encodeURIComponent(effectiveQuery.provider_id)}&limit=1000`);
      providerBookingIds = (bookings || []).map((booking) => booking.id);
      delete effectiveQuery.provider_id;
      if (!providerBookingIds.length) {
        return Response.json([], { headers: { "Cache-Control": "no-store" } });
      }
    }
    const pairs = filterAllowed(config, effectiveQuery);
    const sortInput = params.get("sort") || "-created_date";
    const descending = sortInput.startsWith("-");
    const sortField = mapField(descending ? sortInput.slice(1) : sortInput);
    const defaultSort = entity === "CampaignHistory" ? "changed_at" : "created_at";
    const order = config.fields.includes(sortField) ? `${sortField}.${descending ? "desc" : "asc"}` : `${defaultSort}.desc`;
    const limit = Math.min(1000, Math.max(1, Number(params.get("limit")) || 500));
    const search = new URLSearchParams({ select: config.fields.join(","), order, limit: String(limit) });
    for (const [key, value] of pairs) search.append(key, value);
    if (providerBookingIds) search.append("booking_id", `in.(${providerBookingIds.join(",")})`);
    const rows = await supabaseRequest(`${config.table}?${search}`);
    return Response.json((rows || []).map((row) => normalize(entity, row)), { headers: { "Cache-Control": "no-store" } });
  }

  const params = new URL(request.url).searchParams;
  const id = params.get("id");
  if (method !== "POST" && !id) return Response.json({ error: "A record ID is required." }, { status: 400 });

  try {
    if (entity === "AdminAccount") {
      if (method === "POST") {
        const created = await createAdminAccount(await request.json(), admin);
        return Response.json(created, { status: 201 });
      }
      if (method === "PATCH") {
        const body = await request.json();
        const update = mapInput(entity, body, config, admin);
        const existingRows = await supabaseRequest(`admin_profiles?id=eq.${encodeURIComponent(id)}&select=id,auth_user_id,email,role`);
        const existing = existingRows?.[0];
        if (!existing) return Response.json({ error: "Administrator not found." }, { status: 404 });
        if (existing.role === "executive" && admin.role === "executive" && existing.auth_user_id !== admin.auth_user_id) {
          return Response.json({ error: "Executive Admins cannot edit another Executive Admin account. A Super Administrator must make this change." }, { status: 403 });
        }
        if (existing.role === "super_administrator") {
          // The Super Administrator role is provisioned directly in Supabase and cannot be changed in the website.
          delete update.role;
        }
        if (update.role === "super_administrator") {
          return Response.json({ error: "The Super Administrator role can only be assigned directly in Supabase." }, { status: 403 });
        }

        const nextEmail = typeof update.email === "string" ? update.email.trim().toLowerCase() : existing.email;
        if (nextEmail && nextEmail !== existing.email) {
          const duplicates = await supabaseRequest(`admin_profiles?email=eq.${encodeURIComponent(nextEmail)}&id=neq.${encodeURIComponent(id)}&select=id`);
          if (duplicates?.length) throw new Error("That email address is already assigned to another administrator.");
          const authResponse = await fetch(`${getSupabaseConfig().url}/auth/v1/admin/users/${existing.auth_user_id}`, {
            method: "PUT",
            headers: {
              apikey: getSupabaseConfig().serviceKey,
              Authorization: `Bearer ${getSupabaseConfig().serviceKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ email: nextEmail, email_confirm: true }),
            cache: "no-store",
          });
          if (!authResponse.ok) {
            const authError = await authResponse.json().catch(() => ({}));
            throw new Error(authError.msg || authError.message || "Supabase Auth could not update the administrator email.");
          }
          update.email = nextEmail;
        }

        const rows = await supabaseRequest(`admin_profiles?id=eq.${encodeURIComponent(id)}&select=${config.fields.join(",")}`, {
          method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(update),
        });
        if (!rows?.length) return Response.json({ error: "Administrator not found." }, { status: 404 });
        await writeAudit(admin, "Updated administrator account", "Administration", id, { changed_fields: Object.keys(update) });
        return Response.json(normalize(entity, rows[0]));
      }
      return Response.json({ error: "Unsupported operation." }, { status: 405 });
    }

    if (entity === "Transaction" || entity === "AuditLog") {
      return Response.json({ error: "This resource is read-only." }, { status: 405 });
    }

    if (method === "POST") {
      const body = await request.json();
      const insert = mapInput(entity, body, config, admin);
      if (premiumPackageManager && insert.membership_type !== "premium") {
        return Response.json({ error: "Marketing administrators can create Premium membership packages only." }, { status: 403 });
      }
      const rows = await supabaseRequest(`${config.table}?select=${config.fields.join(",")}`, {
        method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(insert),
      });
      const row = rows?.[0];
      await writeAudit(admin, `Created ${entity}`, config.module, row?.id, { fields: Object.keys(insert) });
      return Response.json(normalize(entity, row), { status: 201 });
    }

    if (method === "PATCH") {
      const body = await request.json();
      const update = mapInput(entity, body, config, admin);
      if (premiumPackageManager) {
        const existing = await supabaseRequest(`provider_membership_packages?id=eq.${encodeURIComponent(id)}&select=id,membership_type`);
        if (!existing?.length) return Response.json({ error: "Package not found." }, { status: 404 });
        if (existing[0].membership_type !== "premium" || (update.membership_type && update.membership_type !== "premium")) {
          return Response.json({ error: "Marketing administrators can manage Premium membership packages only." }, { status: 403 });
        }
        update.membership_type = "premium";
      }
      const rows = await supabaseRequest(`${config.table}?id=eq.${encodeURIComponent(id)}&select=${config.fields.join(",")}`, {
        method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(update),
      });
      if (!rows?.length) return Response.json({ error: "Record not found." }, { status: 404 });
      await writeAudit(admin, `Updated ${entity}`, config.module, id, { fields: Object.keys(update) });
      return Response.json(normalize(entity, rows[0]));
    }

    if (method === "DELETE") {
      if (premiumPackageManager) {
        const existing = await supabaseRequest(`provider_membership_packages?id=eq.${encodeURIComponent(id)}&select=id,membership_type`);
        if (!existing?.length) return Response.json({ error: "Package not found." }, { status: 404 });
        if (existing[0].membership_type !== "premium") {
          return Response.json({ error: "Marketing administrators can delete Premium membership packages only." }, { status: 403 });
        }
      }
      if (entity === "Provider") {
        const [bookings, campaigns, tenants, placements] = await Promise.all([
          supabaseRequest(`bookings?provider_id=eq.${encodeURIComponent(id)}&select=id&limit=1`),
          supabaseRequest(`property_marketing_campaigns?provider_id=eq.${encodeURIComponent(id)}&select=id&limit=1`),
          supabaseRequest(`provider_tenants?provider_id=eq.${encodeURIComponent(id)}&select=id&limit=1`),
          supabaseRequest(`provider_tenant_placements?provider_id=eq.${encodeURIComponent(id)}&select=id&limit=1`),
        ]);
        if (bookings?.length || campaigns?.length || tenants?.length || placements?.length) {
          const dependencies = [
            bookings?.length && "bookings",
            campaigns?.length && "marketing campaigns",
            tenants?.length && "tenant records",
            placements?.length && "tenant placements",
          ].filter(Boolean).join(", ");
          return Response.json({ error: `This provider cannot be deleted while linked ${dependencies} exist. Resolve or remove those records first.` }, { status: 409 });
        }
      }
      if (entity === "Property") {
        const [bookings, campaigns, tenants, placements] = await Promise.all([
          supabaseRequest(`bookings?property_id=eq.${encodeURIComponent(id)}&select=id&limit=1`),
          supabaseRequest(`property_marketing_campaigns?property_id=eq.${encodeURIComponent(id)}&select=id&limit=1`),
          supabaseRequest(`provider_tenants?property_id=eq.${encodeURIComponent(id)}&select=id&limit=1`),
          supabaseRequest(`provider_tenant_placements?property_id=eq.${encodeURIComponent(id)}&select=id&limit=1`),
        ]);
        if (bookings?.length || campaigns?.length || tenants?.length || placements?.length) {
          const dependencies = [
            bookings?.length && "bookings",
            campaigns?.length && "marketing campaigns",
            tenants?.length && "tenant records",
            placements?.length && "tenant placements",
          ].filter(Boolean).join(", ");
          return Response.json({ error: `This property cannot be deleted while linked ${dependencies} exist. Resolve or remove those records first.` }, { status: 409 });
        }
      }
      if (entity === "MembershipPackage") {
        const memberships = await supabaseRequest(`provider_memberships?package_id=eq.${encodeURIComponent(id)}&select=id&limit=1`);
        if (memberships?.length) {
          return Response.json({
            error: "This package is assigned to one or more membership records and cannot be deleted. Deactivate it instead.",
          }, { status: 409 });
        }
      }
      const rows = await supabaseRequest(`${config.table}?id=eq.${encodeURIComponent(id)}&select=id`, {
        method: "DELETE", headers: { Prefer: "return=representation" },
      });
      if (!rows?.length) return Response.json({ error: "Record not found." }, { status: 404 });
      await writeAudit(admin, `Deleted ${entity}`, config.module, id);
      return Response.json({ success: true });
    }

    return Response.json({ error: "Method not allowed." }, { status: 405 });
  } catch (error) {
    console.error(`Admin data request failed for ${entity}:`, error);
    return Response.json({ error: error.message || "The request could not be completed." }, { status: 400 });
  }
}
