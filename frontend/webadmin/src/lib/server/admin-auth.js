const ACCESS_COOKIE = "gr_admin_access";
const REFRESH_COOKIE = "gr_admin_refresh";

export function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !anonKey || !serviceKey) {
    throw new Error("Supabase server environment is not fully configured.");
  }

  return { url: url.replace(/\/$/, ""), anonKey, serviceKey };
}

export function readAuthCookies(request) {
  const cookieHeader = request.headers.get("cookie") || "";
  const cookies = Object.fromEntries(
    cookieHeader.split(";").map((part) => {
      const index = part.indexOf("=");
      if (index < 0) return [part.trim(), ""];
      const rawValue = part.slice(index + 1).trim();
      let value = rawValue;
      try {
        value = decodeURIComponent(rawValue);
      } catch {
        value = "";
      }
      return [part.slice(0, index).trim(), value];
    }),
  );
  return {
    accessToken: cookies[ACCESS_COOKIE] || "",
    refreshToken: cookies[REFRESH_COOKIE] || "",
  };
}

export function authCookieHeaders(session, clear = false) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  const common = `Path=/; HttpOnly; SameSite=Lax${secure}`;
  if (clear) {
    return [
      `${ACCESS_COOKIE}=; ${common}; Max-Age=0`,
      `${REFRESH_COOKIE}=; ${common}; Max-Age=0`,
    ];
  }
  return [
    `${ACCESS_COOKIE}=${encodeURIComponent(session.access_token)}; ${common}; Max-Age=${Math.max(60, Number(session.expires_in) || 3600)}`,
    `${REFRESH_COOKIE}=${encodeURIComponent(session.refresh_token)}; ${common}; Max-Age=2592000`,
  ];
}

async function getAuthUser(accessToken) {
  const { url, anonKey } = getSupabaseConfig();
  const response = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) return null;
  return response.json();
}

export async function getActiveAdmin(accessToken) {
  if (!accessToken) return null;
  const user = await getAuthUser(accessToken);
  if (!user?.id) return null;

  const { url, serviceKey } = getSupabaseConfig();
  const query = new URLSearchParams({
    select: "id,auth_user_id,admin_id,first_name,surname,email,phone_number,role,is_active",
    auth_user_id: `eq.${user.id}`,
    is_active: "eq.true",
    limit: "1",
  });
  const response = await fetch(`${url}/rest/v1/admin_profiles?${query}`, {
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Unable to verify administrator profile.");
  const rows = await response.json();
  const profile = rows[0];
  if (!profile || profile.auth_user_id !== user.id) return null;
  if (!["super_administrator", "executive", "customer_service", "operational", "finance", "marketing"].includes(profile.role)) return null;
  return { ...profile, auth_user_id: user.id };
}

export async function requireAdmin(request, allowedRoles = null) {
  const { accessToken } = readAuthCookies(request);
  const admin = await getActiveAdmin(accessToken);
  if (!admin) {
    return { error: Response.json({ error: "Authentication required." }, { status: 401 }) };
  }
  if (allowedRoles && admin.role !== "super_administrator" && !allowedRoles.includes(admin.role)) {
    return { error: Response.json({ error: "You do not have permission to perform this action." }, { status: 403 }) };
  }
  return { admin, accessToken };
}

export function safeAdminProfile(profile) {
  return {
    id: profile.id,
    adminId: profile.admin_id,
    firstName: profile.first_name,
    surname: profile.surname,
    displayName: [profile.first_name, profile.surname].filter(Boolean).join(" "),
    email: profile.email,
    phoneNumber: profile.phone_number,
    role: profile.role,
    isActive: profile.is_active,
  };
}
