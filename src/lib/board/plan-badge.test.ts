import { describe, expect, it } from "vitest";
import { PLAN_BADGE_CONFIG } from "@/constants/config";
import { memoryBadgeStore } from "@/lib/server/badge-store";
import { keepPlanBadge, readPlanBadge } from "@/lib/server/plan-badges";
import { isPlanBadge, isPlanBadgeId, planBadgeId } from "./plan-badge";

const PREFIX = "data:image/png;base64,";
/** A 1 x 1 PNG. */
const DOT = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

/** The same PNG claiming another width, to test the size check. */
function claiming(width: number): string {
  const bytes = Uint8Array.from(atob(DOT), (c) => c.charCodeAt(0));
  new DataView(bytes.buffer).setUint32(16, width);
  return PREFIX + btoa(String.fromCharCode(...bytes));
}

describe("plan badges", () => {
  it("takes a small PNG and turns away anything else", () => {
    expect(isPlanBadge(PREFIX + DOT)).toBe(true);
    expect(isPlanBadge(claiming(128))).toBe(true);
    expect(isPlanBadge(claiming(129))).toBe(false);
    expect(isPlanBadge("data:image/webp;base64," + DOT)).toBe(false);
    expect(isPlanBadge(PREFIX + btoa("<svg onload=alert(1)>not a png at all, honest"))).toBe(false);
    expect(isPlanBadge(PREFIX + "A".repeat(PLAN_BADGE_CONFIG.maxChars))).toBe(false);
    expect(isPlanBadge(42)).toBe(false);
  });

  it("names a badge by what it is, so the same badge gets the same code", async () => {
    const a = await planBadgeId(PREFIX + DOT);
    expect(isPlanBadgeId(a)).toBe(true);
    expect(await planBadgeId(PREFIX + DOT)).toBe(a);
    expect(await planBadgeId(claiming(2))).not.toBe(a);
    expect(isPlanBadgeId("../../etc")).toBe(false);
  });

  it("keeps a badge and hands it back by its code", async () => {
    const store = memoryBadgeStore();
    const kept = await keepPlanBadge(store, PREFIX + DOT, "who");
    expect(kept.ok).toBe(true);
    if (!kept.ok) return;
    expect(await readPlanBadge(store, kept.id)).toBe(PREFIX + DOT);
    expect(await readPlanBadge(store, "x".repeat(PLAN_BADGE_CONFIG.idChars))).toBeNull();
  });

  it("refuses what is not a badge", async () => {
    expect(await keepPlanBadge(memoryBadgeStore(), "hello", "who")).toEqual({ ok: false, status: 400 });
  });

  it("limits new badges from one connection, but not sending the same one again", async () => {
    const store = memoryBadgeStore();
    for (let i = 1; i <= PLAN_BADGE_CONFIG.perWindow; i++) expect((await keepPlanBadge(store, claiming(i), "who")).ok).toBe(true);
    expect(await keepPlanBadge(store, claiming(PLAN_BADGE_CONFIG.perWindow + 1), "who")).toEqual({ ok: false, status: 429 });
    expect((await keepPlanBadge(store, claiming(1), "who")).ok).toBe(true);
    expect((await keepPlanBadge(store, claiming(100), "someone else")).ok).toBe(true);
  });
});
