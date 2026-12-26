import { authCookieHeaders, getSupabaseConfig, safeAdminProfile } from "@/lib/server/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const body = await request.json();
    const adminId = String(body?.adminId || "").trim();
    const password = String(body?.password || "");

    if (!adminId || !password) {
      return Response.json({ error: "Enter your Admin ID and password." }, { status: 400 });
    }

    const { url, anonKey, serviceKey } = getSupabaseConfig();
    const profileQuery = new URLSearchParams({
      select: "id,auth_user_id,admin_id,first_name,surname,email,phone_number,role,is_active",
      admin_id: `eq.${adminId}`,
      is_active: "eq.true",
      limit: "1",
    });
    const profileResponse = await fetch(`${url}/rest/v1/admin_profiles?${profileQuery}`, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      cache: "no-store",
    });
    if (!profileResponse.ok) {
      return Response.json({ error: "Unable to verify administrator credentials." }, { status: 503 });
    }

    const profiles = await profileResponse.json();
    const profile = profiles[0];
    if (!profile?.email || !profile?.auth_user_id) {
      return Response.json({ error: "Invalid Admin ID or password." }, { status: 401 });
    }

    const authResponse = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ email: profile.email, password }),
      cache: "no-store",
    });
    const session = await authResponse.json();
    if (!authResponse.ok || !session.access_token || session.user?.id !== profile.auth_user_id) {
      return Response.json({ error: "Invalid Admin ID or password." }, { status: 401 });
    }

    const loginTimestamp = new Date().toISOString();
    const lastLoginResponse = await fetch(`${url}/rest/v1/admin_profiles?id=eq.${profile.id}&select=id,last_login_at`, {
      method: "PATCH",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({ last_login_at: loginTimestamp }),
      cache: "no-store",
    });
    const updatedProfiles = lastLoginResponse.ok ? await lastLoginResponse.json() : null;
    if (!lastLoginResponse.ok || !updatedProfiles?.length) {
      const updateError = lastLoginResponse.ok ? "No administrator profile row was updated." : await lastLoginResponse.text();
      console.error("Admin last-login timestamp update failed:", updateError);
    }

    const response = Response.json({ admin: safeAdminProfile(profile) });
    for (const cookie of authCookieHeaders(session)) response.headers.append("Set-Cookie", cookie);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    console.error("Admin sign-in failed:", error);
    return Response.json({ error: "Sign-in is temporarily unavailable." }, { status: 500 });
  }
}
