import { PLAN_BADGE_CONFIG } from "@/constants/config";
import { badgeStore } from "@/lib/server/badge-store";
import { connectionId, keepPlanBadge } from "@/lib/server/plan-badges";

// Keeps a small copy of a club badge so a plan link's preview picture can show it. Answers with the
// code the link carries. Only the badge: never a squad, and nothing about who sent it.

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;
/** Room for the badge and the JSON around it. Anything longer is refused unread. */
const MAX_BODY = PLAN_BADGE_CONFIG.maxChars + 64;
const reply = (status: number, body?: unknown) =>
  body === undefined ? new Response(null, { status, headers: NO_STORE }) : Response.json(body, { status, headers: NO_STORE });

export async function POST(request: Request) {
  const store = badgeStore();
  if (!store) return reply(503);
  if (Number(request.headers.get("content-length") ?? MAX_BODY + 1) > MAX_BODY) return reply(413);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return reply(400);
  }
  const badge = typeof body === "object" && body !== null ? (body as Record<string, unknown>).badge : undefined;
  try {
    const kept = await keepPlanBadge(store, badge, await connectionId(request));
    return kept.ok ? reply(200, { id: kept.id }) : reply(kept.status);
  } catch (error) {
    // Only the store's own answer: never the badge or who sent it.
    console.error("Plan badge store failed:", error instanceof Error ? error.message : error);
    return reply(503);
  }
}
