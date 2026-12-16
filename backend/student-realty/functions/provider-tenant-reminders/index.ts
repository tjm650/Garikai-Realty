const json = (body: unknown, status = 200) => Response.json(body, { status });

Deno.serve((req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  return json({
    ok: false,
    disabled: true,
    message: "Provider tenant-management and placement workflows have been discontinued."
  }, 410);
});
