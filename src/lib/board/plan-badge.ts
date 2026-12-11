import { PLAN_BADGE_CONFIG } from "@/constants/config";
import { pngBadge } from "./badge";
import { toBase64Url } from "./handoff";

// The club badge on a plan link's preview: a small PNG kept on the server under a code made from the
// picture itself, so the same badge always gets the same code and nobody can write over another's.
// Checked the same way where it is sent, kept and drawn.

const PNG_PREFIX = "data:image/png;base64,";
const PNG_MAGIC = [137, 80, 78, 71, 13, 10, 26, 10];
const IHDR = [73, 72, 68, 82];
/** Base64 characters that hold the PNG signature, the header's length and name, and the width and height. */
const HEAD_CHARS = 32;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;
const ID = new RegExp(`^[A-Za-z0-9_-]{${PLAN_BADGE_CONFIG.idChars}}$`);

const readU32 = (b: Uint8Array, at: number) => ((b[at] << 24) | (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3]) >>> 0;

/** A PNG data URL no bigger than the largest plan badge, in pixels and in characters. */
export function isPlanBadge(v: unknown): v is string {
  if (typeof v !== "string" || !v.startsWith(PNG_PREFIX) || v.length > PLAN_BADGE_CONFIG.maxChars) return false;
  const body = v.slice(PNG_PREFIX.length);
  if (body.length < HEAD_CHARS || !BASE64.test(body)) return false;
  const head = Uint8Array.from(atob(body.slice(0, HEAD_CHARS)), (c) => c.charCodeAt(0));
  if (PNG_MAGIC.some((b, i) => head[i] !== b) || IHDR.some((b, i) => head[12 + i] !== b)) return false;
  const most = Math.max(...PLAN_BADGE_CONFIG.sizes);
  const w = readU32(head, 16);
  const h = readU32(head, 20);
  return w > 0 && h > 0 && w <= most && h <= most;
}

export const isPlanBadgeId = (v: unknown): v is string => typeof v === "string" && ID.test(v);

/** The code a badge is kept under: the start of its SHA-256, in base64url. */
export async function planBadgeId(badge: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(badge));
  return toBase64Url(new Uint8Array(hash)).slice(0, PLAN_BADGE_CONFIG.idChars);
}

/**
 * Leaves a small copy of the board's badge on the server for the plan link's preview, and returns its
 * code. "" when there is no badge, or it could not be kept in time: the link then goes without it.
 */
export async function sendPlanBadge(badge: string): Promise<string> {
  if (!badge) return "";
  try {
    const small = await pngBadge(badge, PLAN_BADGE_CONFIG.sizes, PLAN_BADGE_CONFIG.maxChars);
    if (!isPlanBadge(small)) return "";
    const res = await fetch(PLAN_BADGE_CONFIG.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ badge: small }),
      signal: AbortSignal.timeout(PLAN_BADGE_CONFIG.timeoutMs),
    });
    if (!res.ok) return "";
    const { id } = (await res.json()) as { id?: unknown };
    return isPlanBadgeId(id) ? id : "";
  } catch {
    return "";
  }
}
