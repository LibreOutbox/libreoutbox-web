export const dynamic = "force-dynamic";

/** Liveness probe for container orchestrators and the Docker HEALTHCHECK. */
export function GET() {
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
