import { authCookieHeaders, getSupabaseConfig, readAuthCookies } from "@/lib/server/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const { accessToken } = readAuthCookies(request);
    if (accessToken) {
      const { url, anonKey } = getSupabaseConfig();
      await fetch(`${url}/auth/v1/logout`, {
        method: "POST",
        headers: { apikey: anonKey, Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      });
    }
    const response = Response.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
    for (const cookie of authCookieHeaders(null, true)) response.headers.append("Set-Cookie", cookie);
    return response;
  } catch (error) {
    console.error("Admin sign-out failed:", error);
    const response = Response.json({ success: true });
    for (const cookie of authCookieHeaders(null, true)) response.headers.append("Set-Cookie", cookie);
    return response;
  }
}
