import { FOUNDING_CONFIG } from "@/constants/config";

/** A stored count back to a number. Anything missing or broken counts as no matches. */
export function parseFullTimes(raw: string | null): number {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : 0;
}

/** How many times full time has been called on this device. Never leaves the browser. */
export function readFullTimes(): number {
  try {
    return parseFullTimes(localStorage.getItem(FOUNDING_CONFIG.fullTimesKey));
  } catch {
    return 0;
  }
}

/** One more match played to the end on this device. */
export function countFullTime(): void {
  try {
    localStorage.setItem(FOUNDING_CONFIG.fullTimesKey, String(readFullTimes() + 1));
  } catch {
    // storage blocked: the founding card simply waits
  }
}
