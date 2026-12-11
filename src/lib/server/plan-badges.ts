import { PLAN_BADGE_CONFIG } from "@/constants/config";
import { isPlanBadge, isPlanBadgeId } from "@/lib/board/plan-badge";
import type { BadgeStore } from "./badge-store";

// Reading the badges on the previews of plan links sent before 11 December 2026. Nothing new is kept:
// the upload route is gone, and each badge expires six months after the last plan sent with it. Server only.

export const badgeKey = (id: string) => `${PLAN_BADGE_CONFIG.storeKey}:${id}`;

/** The badge kept under a code, or null when there is none or what is there is not one. */
export async function readPlanBadge(store: BadgeStore, id: string): Promise<string | null> {
  if (!isPlanBadgeId(id)) return null;
  const badge = await store.read(badgeKey(id));
  return isPlanBadge(badge) ? badge : null;
}
