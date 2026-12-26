import { getSupabaseConfig, requireAdmin } from "@/lib/server/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;
  const period = new URL(request.url).searchParams.get("period") || "daily";
  if (!["daily", "weekly", "monthly", "yearly"].includes(period)) {
    return Response.json({ error: "Choose daily, weekly, monthly or yearly." }, { status: 400 });
  }
  try {
    const { url, serviceKey } = getSupabaseConfig();
    const response = await fetch(`${url}/rest/v1/rpc/get_whatsapp_analytics`, {
      method: "POST",
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_period: period }),
      cache: "no-store",
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) throw new Error(payload?.message || "Unable to load WhatsApp analytics.");
    return Response.json(payload, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("WhatsApp analytics request failed:", error);
    return Response.json({ error: "WhatsApp analytics could not be loaded." }, { status: 500 });
  }
}
