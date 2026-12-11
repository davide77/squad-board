import { PLAN_BADGE_CONFIG } from "@/constants/config";
import { isPlanBadge, isPlanBadgeId, planBadgeId } from "@/lib/board/plan-badge";
import type { BadgeStore } from "./badge-store";

// Keeping and reading the badges on plan link previews. Server only.

const badgeKey = (id: string) => `${PLAN_BADGE_CONFIG.storeKey}:${id}`;

export type KeepResult = { readonly ok: true; readonly id: string } | { readonly ok: false; readonly status: 400 | 429 };

/**
 * Keeps a badge for plan previews and returns its code. A badge already kept is only given more time;
 * a new one counts against the connection it came from, named by `who`, a hash of its address.
 */
export async function keepPlanBadge(store: BadgeStore, badge: unknown, who: string): Promise<KeepResult> {
  if (!isPlanBadge(badge)) return { ok: false, status: 400 };
  const id = await planBadgeId(badge);
  const key = badgeKey(id);
  if (await store.refresh(key, PLAN_BADGE_CONFIG.ttlS)) return { ok: true, id };
  const sent = await store.count(`${PLAN_BADGE_CONFIG.rateKey}:${who}`, PLAN_BADGE_CONFIG.windowS);
  if (sent > PLAN_BADGE_CONFIG.perWindow) return { ok: false, status: 429 };
  await store.put(key, badge, PLAN_BADGE_CONFIG.ttlS);
  return { ok: true, id };
}

/** The badge kept under a code, or null when there is none or what is there is not one. */
export async function readPlanBadge(store: BadgeStore, id: string): Promise<string | null> {
  if (!isPlanBadgeId(id)) return null;
  const badge = await store.read(badgeKey(id));
  return isPlanBadge(badge) ? badge : null;
}

/** A short hash of the connection's address, so the count never holds the address itself. */
export async function connectionId(request: Request): Promise<string> {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  return planBadgeId(address);
}
