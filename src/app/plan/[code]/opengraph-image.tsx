import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BOARD_PALETTE, KIT_COLOURS, VISOR_MARK } from "@/constants/brand";
import { INCOMING_PLAN, PLAN_PAGE, SHEET } from "@/constants/content/board";
import { FORMATS } from "@/constants/football";
import { OG_IMAGE } from "@/constants/seo";
import { SITE } from "@/constants/site";
import { PITCH_BOX, PITCH_LINES, pitchLineColour, pitchPoint } from "@/lib/board/pitch-lines";
import { readPlanCode } from "@/lib/board/plan-link";
import { slotsFor } from "@/lib/board/queries";
import { headlineFont } from "@/lib/og-font";
import { badgeStore } from "@/lib/server/badge-store";
import { readPlanBadge } from "@/lib/server/plan-badges";

// The preview a plan link shows in WhatsApp, in the sender's club colour: the shape on a pitch, with positions on the markers,
// the plan's name, who sent it with their club badge, and the coach's note. Never a player, because the link carries none.
//
// ImageResponse renders with Satori, which reads inline `style` only: no stylesheet, no classes.
// That is why this file uses style props, against the house rule for JSX.

export const alt = PLAN_PAGE.imageAlt;
export const size = { width: OG_IMAGE.width, height: OG_IMAGE.height };
export const contentType = "image/png";

// Where everything sits on the 1200 x 630 card. Single use, so kept here.
const PAD = 40;
const PITCH_H = OG_IMAGE.height - PAD * 2;
const PITCH_W = Math.round((PITCH_H * PITCH_BOX.w) / PITCH_BOX.h);
const PITCH_RADIUS = 16;
const LINE_WIDTH = 1.6;
const DISC_R = 25;
const ROLE_PX = 20;
const COLUMN_GAP = 56;
const MARK_PX = 56;
const LOCKUP_PX = 34;
const LOCKUP_GAP = 14;
const FROM_PX = 26;
const BADGE_PX = 72;
const BADGE_GAP = 16;
const NAME_PX = 84;
/** A long plan name drops to this size so it still fits on two lines. */
const NAME_LONG_PX = 60;
const NAME_LONG_AT = 16;
const SHAPE_PX = 38;
const NOTE_PX = 28;
const NOTE_LABEL_PX = 20;
const NOTE_PAD = 20;
const NOTE_RADIUS = 14;
const DOMAIN_PX = 28;

interface Props {
  readonly params: Promise<{ code: string }>;
}

/** The visor mark as a data URL, or nothing when the file can't be read. */
async function mark(): Promise<string | null> {
  try {
    const logo = await readFile(join(process.cwd(), "public", VISOR_MARK.src));
    return `data:image/svg+xml;base64,${logo.toString("base64")}`;
  } catch {
    return null;
  }
}

/** The sender's club badge, or nothing when the plan came without one or it is no longer kept. */
async function clubBadge(id: string | undefined): Promise<string | null> {
  const store = badgeStore();
  if (!id || !store) return null;
  try {
    return await readPlanBadge(store, id);
  } catch {
    return null;
  }
}

/** The pitch markings, as on the board, in the kit colour. */
function Markings({ colour }: { readonly colour: string }) {
  const [x1, y1, x2, y2] = PITCH_LINES.halfway;
  const [cx, cy, r] = PITCH_LINES.circle;
  const [sx, sy, sr] = PITCH_LINES.spot;
  return (
    <svg
      width={PITCH_W}
      height={PITCH_H}
      viewBox={`0 0 ${PITCH_BOX.w} ${PITCH_BOX.h}`}
      preserveAspectRatio="none"
      style={{ position: "absolute", left: 0, top: 0 }}
    >
      {PITCH_LINES.rects.map(([x, y, w, h]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} fill="none" stroke={colour} strokeWidth={LINE_WIDTH} />
      ))}
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={colour} strokeWidth={LINE_WIDTH} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={colour} strokeWidth={LINE_WIDTH} />
      <circle cx={sx} cy={sy} r={sr} fill={colour} />
    </svg>
  );
}

export default async function PlanImage({ params }: Props) {
  const { code } = await params;
  const [incoming, logo, fonts] = await Promise.all([readPlanCode(code), mark(), headlineFont()]);
  const kit = KIT_COLOURS[incoming?.colour ?? 0] ?? KIT_COLOURS[0];
  const head = fonts.length ? OG_IMAGE.fontName : undefined;
  const badge = await clubBadge(incoming?.badge);

  // A broken link still gets a card: the plain Gafferboard one, with the name and the domain.
  const plan = incoming?.plan;
  const name = plan ? plan.name || plan.formation : SITE.name;
  const from = incoming ? INCOMING_PLAN.from(incoming.team || PLAN_PAGE.anotherCoach) : "";
  const shape = incoming && plan ? [plan.formation, FORMATS[incoming.format].label].join(SHEET.pictureJoin) : "";
  const note = plan?.note ?? "";
  const markers = plan ? slotsFor(plan.formation, plan.custom) : [];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: PAD,
          gap: COLUMN_GAP,
          background: BOARD_PALETTE.board,
          color: BOARD_PALETTE.chalk,
        }}
      >
        <div
          style={{
            position: "relative",
            display: "flex",
            width: PITCH_W,
            height: PITCH_H,
            flexShrink: 0,
            borderRadius: PITCH_RADIUS,
            border: `2px solid ${BOARD_PALETTE.edge}`,
            backgroundImage: `linear-gradient(170deg, ${BOARD_PALETTE.pitchTop}, ${BOARD_PALETTE.pitchBottom})`,
            overflow: "hidden",
          }}
        >
          <Markings colour={pitchLineColour(kit.kit)} />
          {markers.map((s) => {
            const at = pitchPoint(s, PITCH_W, PITCH_H);
            const keeper = s.role === "GK";
            return (
              <div
                key={s.id}
                style={{
                  position: "absolute",
                  left: at.x - DISC_R,
                  top: at.y - DISC_R,
                  width: DISC_R * 2,
                  height: DISC_R * 2,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: DISC_R,
                  background: keeper ? BOARD_PALETTE.chalk : kit.kit,
                  border: `2px solid ${keeper ? BOARD_PALETTE.keeperEdge : kit.edge}`,
                  color: keeper ? BOARD_PALETTE.board : kit.ink,
                  fontFamily: head,
                  fontSize: ROLE_PX,
                  fontWeight: 700,
                }}
              >
                {s.role}
              </div>
            );
          })}
        </div>

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flexGrow: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: LOCKUP_GAP }}>
            {logo ? <img src={logo} width={MARK_PX} height={MARK_PX} alt="" /> : null}
            <div style={{ fontFamily: head, fontSize: LOCKUP_PX, fontWeight: 700 }}>{SITE.name}</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {from ? (
              <div style={{ display: "flex", alignItems: "center", gap: BADGE_GAP }}>
                {badge ? <img src={badge} width={BADGE_PX} height={BADGE_PX} alt="" /> : null}
                <div style={{ fontFamily: head, fontSize: FROM_PX, fontWeight: 700, color: kit.kit, textTransform: "uppercase" }}>
                  {from}
                </div>
              </div>
            ) : null}
            <div
              style={{
                fontFamily: head,
                fontSize: name.length > NAME_LONG_AT ? NAME_LONG_PX : NAME_PX,
                fontWeight: 700,
                lineHeight: 0.95,
                textTransform: "uppercase",
              }}
            >
              {name}
            </div>
            {shape ? <div style={{ fontFamily: head, fontSize: SHAPE_PX, fontWeight: 700, color: BOARD_PALETTE.dim }}>{shape}</div> : null}
            {note ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  marginTop: 8,
                  padding: NOTE_PAD,
                  borderRadius: NOTE_RADIUS,
                  background: BOARD_PALETTE.board2,
                }}
              >
                <div style={{ fontFamily: head, fontSize: NOTE_LABEL_PX, fontWeight: 700, color: kit.kit, textTransform: "uppercase" }}>
                  {SHEET.noteLabel}
                </div>
                <div style={{ fontSize: NOTE_PX, lineHeight: 1.3 }}>{note}</div>
              </div>
            ) : null}
          </div>

          <div style={{ fontFamily: head, fontSize: DOMAIN_PX, fontWeight: 700, color: kit.kit }}>{OG_IMAGE.domain}</div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
