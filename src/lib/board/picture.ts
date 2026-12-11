import { BOARD_PALETTE, KIT_COLOURS, VISOR_MARK } from "@/constants/brand";
import { SHEET, SUBS } from "@/constants/content/board";
import { PICTURE_CONFIG } from "@/constants/config";
import { FORMATS } from "@/constants/football";
import { containIn, loadImage } from "./badge";
import { downloadBlob } from "./files";
import { fixtureVersus, matchDate } from "./message";
import { monogram, shirtName } from "./names";
import { PITCH_BOX, PITCH_LINES, hexAlpha, pitchPoint } from "./pitch-lines";
import { byId, slots, slotsFor } from "./queries";
import type { BoardData, NamedLineup, Slot } from "./types";

// Where everything sits on the 1080 x 1350 picture. Single use, so kept here.
const L = {
  pad: 64,
  crestR: 44,
  crestY: 124,
  teamSize: 60,
  fixtureSize: 30,
  shapeSize: 44,
  pitchTop: 212,
  /** The room the 1080x1350 picture leaves for the plan's pitch. A 3:4 pitch, as on the board, needs more, so the picture grows. */
  planPitch: 1000,
  notePad: 24,
  noteRadius: 14,
  pitchRadius: 24,
  lineWidth: 2.5,
  discR: 40,
  numberSize: 40,
  nameSize: 26,
  nameGap: 16,
  namePadX: 10,
  namePadY: 5,
  labelSize: 24,
  listSize: 30,
  listLeading: 42,
  blockGap: 30,
  footerY: 1306,
  markSize: 48,
  footerSize: 26,
} as const;

const ELLIPSIS = "\u2026";

const BOX = PITCH_BOX;
const LINES = PITCH_LINES;

function cssFont(variable: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(variable).trim() || "sans-serif";
}

/** Shortens text with an ellipsis until it fits the width. */
function fit(ctx: CanvasRenderingContext2D, text: string, width: number): string {
  if (ctx.measureText(text).width <= width) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + ELLIPSIS).width > width) t = t.slice(0, -1);
  return t.trimEnd() + ELLIPSIS;
}

const GAP = "   ";

/** Splits items into lines that fit the width. If some are left over, the last line ends in an ellipsis. */
function wrap(ctx: CanvasRenderingContext2D, items: readonly string[], width: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const item of items) {
    const next = line ? line + GAP + item : item;
    if (!line || ctx.measureText(next).width <= width) {
      line = next;
      continue;
    }
    lines.push(line);
    line = item;
    if (lines.length === maxLines) break;
  }
  if (lines.length < maxLines) {
    if (line) lines.push(line);
    return lines.map((l) => fit(ctx, l, width));
  }
  lines[maxLines - 1] = fit(ctx, lines[maxLines - 1] + GAP + ELLIPSIS, width);
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Everything the drawing needs: the canvas, the kit, the fonts and the images, loaded. */
interface Paint {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly kit: (typeof KIT_COLOURS)[number];
  readonly head: string;
  readonly body: string;
  readonly mark: HTMLImageElement | null;
  readonly badge: HTMLImageElement | null;
}

async function prepare(d: BoardData): Promise<Paint> {
  const { width, height } = PICTURE_CONFIG;
  const kit = KIT_COLOURS[d.colour] ?? KIT_COLOURS[0];
  const head = cssFont("--font-headline");
  const body = cssFont("--font-body");
  await Promise.all([document.fonts.load(`700 40px ${head}`), document.fonts.load(`500 30px ${body}`)]);
  const mark = await loadImage(VISOR_MARK.src).catch(() => null);
  const badge = d.badge ? await loadImage(d.badge).catch(() => null) : null;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");
  ctx.fillStyle = BOARD_PALETTE.board;
  ctx.fillRect(0, 0, width, height);
  ctx.textBaseline = "alphabetic";
  return { canvas, ctx, kit, head, body, mark, badge };
}

/**
 * Makes the picture taller by `extra`, before anything is drawn on it: a canvas clears when it changes
 * size, so the background goes back on. The footer stays the same distance from the new bottom.
 */
function grow({ canvas, ctx }: Paint, extra: number) {
  if (extra <= 0) return;
  canvas.height += extra;
  ctx.fillStyle = BOARD_PALETTE.board;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textBaseline = "alphabetic";
}

/** The crest, a title in the kit colour with a line under it, and the shape on the right. */
function drawHeader({ ctx, kit, head, body, badge }: Paint, team: string, title: string, sub: string, shape: string) {
  const { width } = PICTURE_CONFIG;
  const cx = L.pad + L.crestR;
  if (badge) {
    const box = containIn(badge, L.crestR * 2);
    ctx.drawImage(badge, L.pad + box.x, L.crestY - L.crestR + box.y, box.w, box.h);
  } else {
    ctx.fillStyle = kit.kit;
    ctx.beginPath();
    ctx.arc(cx, L.crestY, L.crestR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = kit.ink;
    ctx.font = `700 34px ${head}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(monogram(team), cx, L.crestY + 2);
    ctx.textBaseline = "alphabetic";
  }

  ctx.textAlign = "right";
  ctx.font = `700 ${L.shapeSize}px ${head}`;
  ctx.fillStyle = kit.kit;
  const shapeW = ctx.measureText(shape).width;
  ctx.fillText(shape, width - L.pad, L.crestY + 14);

  const textX = cx + L.crestR + 24;
  const textW = width - L.pad - shapeW - 32 - textX;
  ctx.textAlign = "left";
  ctx.fillStyle = kit.kit;
  ctx.font = `700 ${L.teamSize}px ${head}`;
  ctx.fillText(fit(ctx, title, textW), textX, sub ? L.crestY + 8 : L.crestY + 20);
  if (sub) {
    ctx.fillStyle = BOARD_PALETTE.dim;
    ctx.font = `500 ${L.fixtureSize}px ${body}`;
    ctx.fillText(fit(ctx, sub, textW), textX, L.crestY + 48);
  }
}

interface PitchBox {
  readonly px: number;
  readonly py: number;
  readonly pw: number;
  readonly ph: number;
}

/** The pitch surface and its lines, in the kit colour. */
function drawPitch({ ctx, kit }: Paint, { px, py, pw, ph }: PitchBox) {
  const grad = ctx.createLinearGradient(px, py, px + pw * 0.09, py + ph * 0.66);
  grad.addColorStop(0, BOARD_PALETTE.pitchTop);
  grad.addColorStop(1, BOARD_PALETTE.pitchBottom);
  roundRect(ctx, px, py, pw, ph, L.pitchRadius);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = BOARD_PALETTE.edge;
  ctx.lineWidth = 2;
  ctx.stroke();

  const sx = pw / BOX.w;
  const sy = ph / BOX.h;
  ctx.strokeStyle = hexAlpha(kit.kit, PICTURE_CONFIG.lineAlpha);
  ctx.fillStyle = hexAlpha(kit.kit, PICTURE_CONFIG.lineAlpha);
  ctx.lineWidth = L.lineWidth;
  for (const [x, y, w, h] of LINES.rects) ctx.strokeRect(px + x * sx, py + y * sy, w * sx, h * sy);
  const [x1, y1, x2, y2] = LINES.halfway;
  ctx.beginPath();
  ctx.moveTo(px + x1 * sx, py + y1 * sy);
  ctx.lineTo(px + x2 * sx, py + y2 * sy);
  ctx.stroke();
  const [ccx, ccy, cr] = LINES.circle;
  ctx.beginPath();
  ctx.ellipse(px + ccx * sx, py + ccy * sy, cr * sx, cr * sy, 0, 0, Math.PI * 2);
  ctx.stroke();
  const [spx, spy, spr] = LINES.spot;
  ctx.beginPath();
  ctx.arc(px + spx * sx, py + spy * sy, spr * sx, 0, Math.PI * 2);
  ctx.fill();
}

/** Where a slot sits on the drawn pitch. */
function slotPoint(s: Slot, { px, py, pw, ph }: PitchBox) {
  const at = pitchPoint(s, pw, ph);
  return { x: px + at.x, y: py + at.y };
}

/** An empty position: a dashed ring with the role under it. */
function drawEmpty({ ctx, kit, head }: Paint, s: Slot, x: number, y: number) {
  ctx.beginPath();
  ctx.arc(x, y, L.discR, 0, Math.PI * 2);
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = hexAlpha(kit.kit, PICTURE_CONFIG.lineAlpha);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = BOARD_PALETTE.dim;
  ctx.font = `600 ${L.nameSize}px ${head}`;
  ctx.textAlign = "center";
  ctx.fillText(s.role, x, y + L.discR + L.nameGap + L.nameSize);
}

/** A filled shirt disc, the keeper in chalk, with `text` in the middle. */
function drawDisc({ ctx, kit, head }: Paint, s: Slot, x: number, y: number, text: string, size: number = L.numberSize) {
  const keeper = s.role === "GK";
  ctx.beginPath();
  ctx.arc(x, y, L.discR, 0, Math.PI * 2);
  ctx.fillStyle = keeper ? BOARD_PALETTE.chalk : kit.kit;
  ctx.fill();
  ctx.strokeStyle = keeper ? BOARD_PALETTE.keeperEdge : kit.edge;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = keeper ? BOARD_PALETTE.board : kit.ink;
  ctx.font = `700 ${size}px ${head}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(fit(ctx, text, L.discR * 2 - 8), x, y + 2);
  ctx.textBaseline = "alphabetic";
}

/** A name in a dark tag under a disc. */
function drawNameTag({ ctx, body }: Paint, x: number, y: number, text: string, width: number) {
  ctx.font = `500 ${L.nameSize}px ${body}`;
  const name = fit(ctx, text, width);
  const nw = ctx.measureText(name).width + L.namePadX * 2;
  const nh = L.nameSize + L.namePadY * 2;
  const ny = y + L.discR + L.nameGap - 6;
  roundRect(ctx, x - nw / 2, ny, nw, nh, 6);
  ctx.fillStyle = BOARD_PALETTE.nameBack;
  ctx.fill();
  ctx.fillStyle = BOARD_PALETTE.chalk;
  ctx.textAlign = "center";
  ctx.fillText(name, x, ny + L.namePadY + L.nameSize * 0.8);
}

/** The visor mark and the address, along the foot. */
function drawFooter({ canvas, ctx, body, mark }: Paint) {
  const footerY = canvas.height - (PICTURE_CONFIG.height - L.footerY);
  if (mark) ctx.drawImage(mark, L.pad, footerY - L.markSize + 10, L.markSize, L.markSize);
  ctx.textAlign = "left";
  ctx.fillStyle = BOARD_PALETTE.dimmer;
  ctx.font = `500 ${L.footerSize}px ${body}`;
  ctx.fillText(SHEET.pictureFooter, L.pad + (mark ? L.markSize + 14 : 0), footerY);
}

function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No picture"))), PICTURE_CONFIG.type);
  });
}

/** Draws the current line-up in the board's own colours and type, and returns it as a PNG. */
export async function lineupPicture(d: BoardData): Promise<Blob> {
  const paint = await prepare(d);
  const { ctx, kit, body } = paint;
  const inner = PICTURE_CONFIG.width - L.pad * 2;

  // The fixture, then the day and kick-off when the coach filled them in.
  const sub = [fixtureVersus(d.fixture), matchDate(d.match.date), d.match.kickoff].filter(Boolean).join(SHEET.pictureJoin);

  // The pitch keeps the board's 3:4. The bench and the substitutions go under it, and the picture grows
  // taller to fit them above the footer.
  const ph = Math.round((inner * BOX.h) / BOX.w);
  ctx.font = `500 ${L.listSize}px ${body}`;
  const bench = d.bench
    .map((id) => byId(d, id))
    .filter((p) => p !== null)
    .map((p) => `${p.num ? `${p.num} ` : ""}${shirtName(p, d.nameStyle, d.players)}`);
  const subs = d.subs.slice(-PICTURE_CONFIG.subsShown).map((s) => `${s.min}' ${s.onName} ${SUBS.for} ${s.offName}`);
  const blocks = [
    { label: SHEET.bench, lines: wrap(ctx, bench, inner, PICTURE_CONFIG.benchLines), colour: BOARD_PALETTE.chalk },
    { label: SHEET.subs, lines: wrap(ctx, subs, inner, PICTURE_CONFIG.benchLines), colour: BOARD_PALETTE.dim },
  ].filter((b) => b.lines.length);
  const listed = blocks.reduce((h, b) => h + L.blockGap + L.labelSize + b.lines.length * L.listLeading, 0);
  // From the last line to the bottom edge: a gap, the footer mark, and the footer's own margin.
  const below = L.blockGap + L.markSize + (PICTURE_CONFIG.height - L.footerY);
  grow(paint, L.pitchTop + ph + listed + below - PICTURE_CONFIG.height);
  drawHeader(paint, d.team, d.team || SHEET.fallbackTitle, sub, d.formation);

  const box = { px: L.pad, py: L.pitchTop, pw: inner, ph };
  drawPitch(paint, box);

  for (const s of slots(d)) {
    const { x, y } = slotPoint(s, box);
    const p = byId(d, d.xi[s.id]);
    if (!p) {
      drawEmpty(paint, s, x, y);
      continue;
    }
    // No number, a plain shirt: the name under it says who it is.
    drawDisc(paint, s, x, y, p.num);
    drawNameTag(paint, x, y, shirtName(p, d.nameStyle, d.players), box.pw / 4.4);
  }

  // Bench, then substitutions, under the pitch.
  let y = box.py + box.ph;
  ctx.textAlign = "left";
  for (const b of blocks) {
    y += L.blockGap + L.labelSize;
    ctx.fillStyle = kit.kit;
    ctx.font = `700 ${L.labelSize}px ${paint.head}`;
    ctx.fillText(b.label.toUpperCase(), L.pad, y);
    ctx.fillStyle = b.colour;
    ctx.font = `500 ${L.listSize}px ${body}`;
    for (const line of b.lines) {
      y += L.listLeading;
      ctx.fillText(line, L.pad, y);
    }
  }

  drawFooter(paint);
  return toPng(paint.canvas);
}

/** Splits text into whole words on lines that fit, ending in an ellipsis if it runs past `maxLines`. */
function wrapWords(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (!line || ctx.measureText(next).width <= width) {
      line = next;
      continue;
    }
    lines.push(line);
    line = word;
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines.map((l) => fit(ctx, l, width));
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = fit(ctx, `${kept[maxLines - 1]} ${lines[maxLines]}`, width - ctx.measureText(ELLIPSIS).width);
  if (!kept[maxLines - 1].endsWith(ELLIPSIS)) kept[maxLines - 1] += ELLIPSIS;
  return kept;
}

/** What the plan picture shows: which plan, and the coach's note. */
export interface PlanPictureOptions {
  readonly plan: NamedLineup;
  readonly note: string;
}

/**
 * A plan for another coach: the shape with each player's number and name on their marker, the coach's
 * note under it, then the subs. An empty position shows its role. The pitch is 3:4, as on the board, and
 * the picture grows downwards to fit the note and the subs above the footer.
 */
export async function planPicture(d: BoardData, { plan, note }: PlanPictureOptions): Promise<Blob> {
  const paint = await prepare(d);
  const { ctx, kit, head, body } = paint;
  const inner = PICTURE_CONFIG.width - L.pad * 2;
  const sub = [d.team.trim(), FORMATS[d.format].label].filter(Boolean).join(SHEET.pictureJoin);

  // The pitch keeps the board's 3:4, and the picture grows to fit it, the note and the subs.
  const ph = Math.round((inner * BOX.h) / BOX.w);
  const text = note.trim();
  ctx.font = `500 ${L.listSize}px ${body}`;
  const noteLines = text ? wrapWords(ctx, text, inner - L.notePad * 2, PICTURE_CONFIG.noteLines) : [];
  const noteH = noteLines.length ? L.notePad * 2 + L.labelSize + noteLines.length * L.listLeading : 0;
  const subs = plan.bench
    .map((id) => byId(d, id))
    .filter((p) => p !== null)
    .map((p) => `${p.num ? `${p.num} ` : ""}${shirtName(p, d.nameStyle, d.players)}`);
  const subLines = wrap(ctx, subs, inner, PICTURE_CONFIG.benchLines);
  grow(
    paint,
    ph - L.planPitch +
      (noteH ? L.blockGap + noteH : 0) +
      (subLines.length ? L.blockGap * 2 + L.labelSize + subLines.length * L.listLeading : 0),
  );
  drawHeader(paint, d.team, plan.name || SHEET.fallbackTitle, sub, plan.formation);

  const box = { px: L.pad, py: L.pitchTop, pw: inner, ph };
  drawPitch(paint, box);

  for (const s of slotsFor(plan.formation, plan.custom)) {
    const { x, y } = slotPoint(s, box);
    const p = byId(d, plan.xi[s.id]);
    if (!p) {
      drawEmpty(paint, s, x, y);
      continue;
    }
    // No number, a plain shirt: the name under it says who it is.
    drawDisc(paint, s, x, y, p.num);
    drawNameTag(paint, x, y, shirtName(p, d.nameStyle, d.players), box.pw / 4.4);
  }
  // The coach's note, in a raised box under the pitch.
  let bottom = box.py + box.ph;
  if (noteH) {
    const top = bottom + L.blockGap;
    const pad = L.notePad;
    roundRect(ctx, L.pad, top, inner, noteH, L.noteRadius);
    ctx.fillStyle = BOARD_PALETTE.board2;
    ctx.fill();
    ctx.textAlign = "left";
    ctx.fillStyle = kit.kit;
    ctx.font = `700 ${L.labelSize}px ${head}`;
    ctx.fillText(SHEET.noteLabel.toUpperCase(), L.pad + pad, top + pad + L.labelSize * 0.8);
    ctx.fillStyle = BOARD_PALETTE.chalk;
    ctx.font = `500 ${L.listSize}px ${body}`;
    noteLines.forEach((line, i) => ctx.fillText(line, L.pad + pad, top + pad + L.labelSize + (i + 1) * L.listLeading - 8));
    bottom = top + noteH;
  }

  // The subs, by number and name, above the footer.
  if (subLines.length) {
    let y = bottom + L.blockGap + L.labelSize;
    ctx.textAlign = "left";
    ctx.fillStyle = kit.kit;
    ctx.font = `700 ${L.labelSize}px ${head}`;
    ctx.fillText(SHEET.planSubs.toUpperCase(), L.pad, y);
    ctx.fillStyle = BOARD_PALETTE.chalk;
    ctx.font = `500 ${L.listSize}px ${body}`;
    for (const line of subLines) {
      y += L.listLeading;
      ctx.fillText(line, L.pad, y);
    }
  }

  drawFooter(paint);
  return toPng(paint.canvas);
}

export type ShareResult = "shared" | "cancelled" | "downloaded";

/** Hands the picture to the phone's share sheet, or downloads it where files cannot be shared. */
export async function sharePicture(blob: Blob, fileName: string, title: string, text?: string): Promise<ShareResult> {
  const file = new File([blob], fileName, { type: PICTURE_CONFIG.type });
  if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
    try {
      // With a caption the title is left off: Messages and others put it above the text as a line of its own.
      await navigator.share(text ? { files: [file], text } : { files: [file], title });
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
      // Some browsers refuse once the tap is too long ago. Fall through to a download.
    }
  }
  downloadBlob(blob, fileName);
  return "downloaded";
}
