import { HANDOFF_CONFIG, PLAN_LINK_CONFIG } from "@/constants/config";
import { KIT_COLOURS } from "@/constants/brand";
import { CUSTOM_FORMATION, FORMATS, FORMATIONS, type FormatKey } from "@/constants/football";
import { SHARE_PLAN, SHEET } from "@/constants/content/board";
import { ROUTES, planPath } from "@/constants/routes";
import { fromBase64Url, toBase64Url } from "./handoff";
import { isPlanBadgeId } from "./plan-badge";
import type { BoardData, NamedLineup, Point } from "./types";

/*
 * A plan sent to another coach: the shape, the plan's name, the coach's note, the team and the format.
 * Never a player. The link is /plan/<code>, so the server can read it and draw the preview WhatsApp
 * shows. That is why nothing about the squad goes in it. Older links carried it as /board#plan=<code>,
 * and the board still reads those.
 */

/** A plan as it arrives: the line-up to save, who sent it and what format it was made for. */
export interface IncomingPlan {
  readonly plan: NamedLineup;
  readonly team: string;
  readonly format: FormatKey;
  /** The sender's club colour, as a place in KIT_COLOURS, for the preview picture. */
  readonly colour: number;
  /** The code the sender's badge is kept under on the server, or "" when the plan came without one. */
  readonly badge: string;
}

/** The plan as it travels. Short keys keep the link short. */
interface Wire {
  readonly v: 1;
  /** Name, formation, note, team, format. */
  readonly n: string;
  readonly f: string;
  readonly t: string;
  readonly k: string;
  readonly m: FormatKey;
  /** Custom marker positions, as [x, y] pairs. Empty for a named formation. */
  readonly c: readonly (readonly [number, number])[];
  /** The club colour. Links made before it was added have none, and show the first colour. */
  readonly o?: number;
  /** The badge's code, on links sent before 11 December 2026. */
  readonly b?: string;
}

const cut = (text: string, max: number) => text.trim().slice(0, max);

/** The address that brings this plan onto another coach's board. */
export async function planLink(d: BoardData, plan: NamedLineup, note: string, origin: string, badge = ""): Promise<string> {
  return `${origin}${planPath(await planCode(d, plan, note, badge))}`;
}

/** The plan, packed into a code for an address. */
export async function planCode(d: BoardData, plan: NamedLineup, note: string, badge = ""): Promise<string> {
  const wire: Wire = {
    v: 1,
    n: cut(plan.name, PLAN_LINK_CONFIG.nameMax),
    f: plan.formation,
    t: cut(note, PLAN_LINK_CONFIG.noteMax),
    k: cut(d.team, PLAN_LINK_CONFIG.teamMax),
    m: d.format,
    c: plan.formation === CUSTOM_FORMATION ? plan.custom.map((p) => [Math.round(p.x), Math.round(p.y)] as const) : [],
    o: d.colour,
    ...(isPlanBadgeId(badge) ? { b: badge } : {}),
  };
  const squeezed = new Blob([JSON.stringify(wire)]).stream().pipeThrough(new CompressionStream(HANDOFF_CONFIG.compression));
  const bytes = new Uint8Array(await new Response(squeezed).arrayBuffer());
  return toBase64Url(bytes);
}

/** The board's address with a plan in its #, where the plan page sends the coach. */
export function boardWithPlan(code: string): string {
  return `${ROUTES.board}#${new URLSearchParams({ [PLAN_LINK_CONFIG.param]: code }).toString()}`;
}

/** The plan code in an address's #, or null when there is none. */
export function readPlanParam(hash: string): string | null {
  return new URLSearchParams(hash.replace(/^#/, "")).get(PLAN_LINK_CONFIG.param);
}

const isFormat = (v: unknown): v is FormatKey => typeof v === "string" && v in FORMATS;
const isColour = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < KIT_COLOURS.length;
const inPitch = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 100;

function readPoints(v: unknown): Point[] | null {
  if (!Array.isArray(v)) return null;
  const points: Point[] = [];
  for (const p of v) {
    if (!Array.isArray(p) || !inPitch(p[0]) || !inPitch(p[1])) return null;
    points.push({ x: p[0], y: p[1] });
  }
  return points;
}

/** Checks a decoded plan, so a doctored link can only ever bring in a shape. */
function readWire(raw: unknown): IncomingPlan | null {
  if (typeof raw !== "object" || raw === null) return null;
  const w = raw as Record<string, unknown>;
  if (w.v !== 1 || !isFormat(w.m) || typeof w.f !== "string") return null;
  const custom = readPoints(w.c);
  if (!custom) return null;
  const format = w.m;
  if (w.f === CUSTOM_FORMATION) {
    if (custom.length !== FORMATS[format].size) return null;
  } else if (!FORMATS[format].shapes.includes(w.f) || !FORMATIONS[w.f]) return null;
  const text = (v: unknown, max: number) => (typeof v === "string" ? cut(v, max) : "");
  const name = text(w.n, PLAN_LINK_CONFIG.nameMax) || w.f;
  const note = text(w.t, PLAN_LINK_CONFIG.noteMax);
  const plan: NamedLineup = { formation: w.f, custom: w.f === CUSTOM_FORMATION ? custom : [], xi: {}, bench: [], name };
  const colour = isColour(w.o) ? w.o : 0;
  return { plan: note ? { ...plan, note } : plan, team: text(w.k, PLAN_LINK_CONFIG.teamMax), format, colour, badge: isPlanBadgeId(w.b) ? w.b : "" };
}

/** The plan a code carries, or null when the link was cut short or is not one of ours. */
export async function readPlanCode(code: string): Promise<IncomingPlan | null> {
  try {
    const opened = new Blob([fromBase64Url(code)]).stream().pipeThrough(new DecompressionStream(HANDOFF_CONFIG.compression));
    return readWire(JSON.parse(await new Response(opened).text()));
  } catch {
    return null;
  }
}

/**
 * The line that goes under the plan picture in WhatsApp: the plan in bold with its shape and format, then
 * who made it and where. The note is on the picture already. No players.
 */
export function planCaption(d: BoardData, plan: NamedLineup): string {
  const team = d.team.trim();
  const name = plan.name.trim() || plan.formation;
  // A plan named after its shape, such as "4-4-2 line-up", does not say the shape twice.
  const shape = name.includes(plan.formation) ? [] : [plan.formation];
  return [
    [`*${name}*`, ...shape, FORMATS[d.format].label].join(SHEET.pictureJoin),
    "",
    team ? SHARE_PLAN.captionBy(team) : SHARE_PLAN.captionPlain,
    SHARE_PLAN.captionSite,
  ].join("\n");
}
