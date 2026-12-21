import { handleEntityRequest } from "@/lib/server/data-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function dispatch(request, context) {
  const { entity } = await context.params;
  return handleEntityRequest(request, entity);
}

export const GET = dispatch;
export const POST = dispatch;
export const PATCH = dispatch;
export const DELETE = dispatch;
