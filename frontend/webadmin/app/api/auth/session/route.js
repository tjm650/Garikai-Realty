import {
  authCookieHeaders,
  getActiveAdmin,
  getSupabaseConfig,
  readAuthCookies,
  safeAdminProfile,
} from "@/lib/server/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const { accessToken, refreshToken } = readAuthCookies(request);
    if (!accessToken) return Response.json({ admin: null }, { status: 200, headers: { "Cache-Control": "no-store" } });

    let currentAccessToken = accessToken;
    let refreshedSession = null;
    let admin = await getActiveAdmin(currentAccessToken);

    if (!admin && refreshToken) {
      const { url, anonKey } = getSupabaseConfig();
      const refreshResponse = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST",
        headers: { apikey: anonKey, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
        cache: "no-store",
      });
      if (refreshResponse.ok) {
        refreshedSession = await refreshResponse.json();
        currentAccessToken = refreshedSession.access_token;
        admin = await getActiveAdmin(currentAccessToken);
      }
    }

    if (!admin) {
      const response = Response.json({ admin: null }, { headers: { "Cache-Control": "no-store" } });
      for (const cookie of authCookieHeaders(null, true)) response.headers.append("Set-Cookie", cookie);
      return response;
    }

    const response = Response.json({ admin: safeAdminProfile(admin) }, { headers: { "Cache-Control": "no-store" } });
    if (refreshedSession) {
      for (const cookie of authCookieHeaders(refreshedSession)) response.headers.append("Set-Cookie", cookie);
    }
    return response;
  } catch (error) {
    console.error("Admin session check failed:", error);
    return Response.json({ error: "Unable to verify administrator session." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
