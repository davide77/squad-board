"use client";

import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PICKER, REST } from "@/constants/content/board";
import { GAFFER } from "@/constants/content/gaffer";
import { MOTION } from "@/constants/motion";
import { PHONE_QUERY, PICKER_CONFIG } from "@/constants/config";
import { POSITIONS, ROLE_NAMES, type Role } from "@/constants/football";
import {
  useEscapeKey,
  useFocusTrap,
  useMediaQuery,
  useScrollLock,
} from "@/lib/hooks";
import { firstName, shirtCodes } from "@/lib/board/names";
import {
  byId,
  fitLevel,
  onBench,
  positionCodes,
  slotById,
  slotOf,
  squadChecks,
  where,
} from "@/lib/board/queries";
import type { BoardData, Player } from "@/lib/board/types";
import { Button } from "../Button";
import { cx } from "../cx";
import { useBoard } from "./BoardProvider";
import { useSheetDrag } from "./useSheetDrag";
import { RosterGroup } from "./SquadPanel";
import { Icon } from "../Icon";

// On a wider screen the picker grows out of the tapped position, and shrinks back into it.
const GROW = {
  initial: { opacity: 0, scale: MOTION.popScale },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: MOTION.popScale },
  transition: MOTION.pop,
} as const;

interface ChoiceProps {
  readonly player: Player;
  readonly role: string;
  /** Where they are now: the bench, the squad, or the position they would swap from. */
  readonly from: string;
  readonly push?: boolean;
}

function Choice({ player: p, role, from, push = false }: ChoiceProps) {
  const { state, act } = useBoard();
  const codes = shirtCodes(state.data.players);
  return (
    <button
      type="button"
      className="picker-option is-flex is-align-center has-gap-3 is-w-full text-left has-py-2 has-px-2"
      data-pick
      aria-label={PICKER.putIn(p.name, role)}
      onClick={() => act({ type: "pickerPick", pid: p.id })}
    >
      {/* The number, or the initials where there is none: the same as their marker on the pitch. */}
      <span
        className={cx(
          "picker-option__chip is-flex is-align-center is-justify-center is-shrink-0 has-radius-pill has-font-headline has-font-bold text-md is-tabular",
          push && "picker-option__chip--push",
        )}
        aria-hidden="true"
      >
        {p.num || codes.get(p.id)}
      </span>
      <span className="is-flex is-flex-column is-flex-1 is-min-w-0">
        <span className="has-font-medium is-truncate">{p.name}</span>
        {p.pos.length > 0 && (
          <span className="has-font-headline text-xs tracking-tag is-dim">
            {positionCodes(p).join(" · ")}
          </span>
        )}
      </span>
      {/* Free to wrap onto two lines, so a long position name never squeezes the player's name. */}
      <span className="picker-option__from text-sm is-dim text-right leading-snug">{from}</span>
    </button>
  );
}

interface GroupProps {
  readonly title: string;
  readonly choices: readonly ChoiceProps[];
}

function Group({ title, choices }: GroupProps) {
  if (!choices.length) return null;
  return (
    <div role="group" aria-label={title}>
      <div className="picker-group has-font-headline text-sm tracking-group is-dim has-pt-3 has-pb-1">
        {title}
      </div>
      {choices.map((c) => (
        <Choice key={c.player.id} {...c} />
      ))}
    </div>
  );
}

/**
 * Who could go in at `role`, by how well they fit, from the bench first, then the squad, then the pitch, where
 * a tap swaps them over. Only called-up players: the ones left out are brought back from the squad list.
 */
function choicesFor(d: BoardData, role: Role, except: string | null) {
  const rank = (p: Player) => (onBench(d, p.id) ? 0 : slotOf(d, p.id) ? 2 : 1);
  const from = (p: Player) => {
    const at = slotOf(d, p.id);
    const atSlot = at ? slotById(d, at) : null;
    return atSlot
      ? PICKER.swapFrom(ROLE_NAMES[atSlot.role])
      : onBench(d, p.id)
        ? PICKER.fromBench
        : PICKER.fromSquad;
  };
  const free = d.players
    .filter((p) => !p.out && p.id !== except)
    .sort((a, b) => rank(a) - rank(b));
  const at = (level: 0 | 1 | 2) =>
    free
      .filter((p) => p.pos.length > 0 && fitLevel(p, role) === level)
      .map((p) => ({ player: p, role, from: from(p), push: level === 1 }));
  return {
    there: at(2),
    push: at(1),
    // Nobody is shut out: a player with no positions set, or another position, can still go in.
    rest: free
      .filter((p) => !p.pos.length || fitLevel(p, role) === 0)
      .map((p) => ({ player: p, role, from: from(p), push: true })),
  };
}

function PickerBody({
  slotId,
  titleId,
}: {
  readonly slotId: string;
  readonly titleId: string;
}) {
  const { state, act } = useBoard();
  const { data } = state;
  // Everyone else waits behind one row, so the list stays short: open on its own when nobody plays there.
  const [everyone, setEveryone] = useState(false);
  const slot = slotById(data, slotId);
  if (!slot) return null;
  const current = byId(data, data.xi[slotId]);
  const { there, push, rest } = choicesFor(
    data,
    slot.role,
    current?.id ?? null,
  );
  // Only a known misfit: someone with no positions set is not out of position, nobody has said yet.
  const misfit =
    current && current.pos.length > 0 && fitLevel(current, slot.role) === 0;
  const plays = misfit
    ? POSITIONS.find((p) => p.key === current.pos[0])?.label
    : undefined;
  const showRest = everyone || (!there.length && !push.length);

  return (
    <>
      <div className="is-flex is-align-start is-justify-between has-gap-2">
        <div className="is-flex is-flex-column has-gap-1 is-min-w-0">
          <div className="is-flex is-align-center has-gap-3">
            {/* On a phone the sheet covers the pitch, so it shows the shirt that was tapped: the same
                shirt the squad list draws (_roster.scss). */}
            {current && (
              <span
                className={cx(
                  "roster-row__chip roster-row__chip--in is-flex is-md-hidden is-align-center is-justify-center has-font-headline has-font-bold text-md is-tabular has-radius-pill is-shrink-0",
                  slot.role === "GK" && "roster-row__chip--keeper",
                  !current.num && "roster-row__chip--letters",
                )}
                aria-hidden="true"
              >
                {current.num || shirtCodes(data.players).get(current.id)}
              </span>
            )}
            <h3 id={titleId} className="text-2xl leading-tight">
              {ROLE_NAMES[slot.role]}
            </h3>
          </div>
          {current && plays && (
            <p className="text-sm is-out">
              {PICKER.outOfPosition(firstName(current.name), plays)}
            </p>
          )}
        </div>
        <button
          type="button"
          className="picker__close is-flex is-align-center is-justify-center is-dim"
          aria-label={PICKER.close}
          onClick={() => act({ type: "closePicker" })}
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="picker__list">
        <Group title={PICKER.playsThere} choices={there} />
        <Group title={PICKER.atAPush} choices={push} />
        {showRest && <Group title={PICKER.anyoneElse} choices={rest} />}
        {!there.length && !push.length && !rest.length && (
          <p className="text-base is-dim has-py-2">
            {GAFFER[data.voice].nobody}
          </p>
        )}
      </div>
      {/* Under the list rather than at its end, so it is in reach however long the list runs. */}
      {!showRest && rest.length > 0 && (
        <button
          type="button"
          className="picker-more is-flex is-align-center has-gap-2 is-w-full text-left text-base is-dim has-py-2"
          onClick={() => setEveryone(true)}
        >
          <Icon name="chevronDown" size="small" />
          {PICKER.showEveryone(rest.length)}
        </button>
      )}
      {/* The player there now: bench them, or leave them out this week. */}
      {current && (
        <div className="picker__actions is-flex has-gap-2 has-pt-3">
          <Button
            className="is-flex-1 has-py-3"
            icon="bench"
            onClick={() => act({ type: "pickerOff", to: "bench" })}
          >
            {PICKER.toBench(firstName(current.name))}
          </Button>
          <Button
            className="is-flex-1 has-py-3"
            onClick={() => act({ type: "pickerOff", to: "pool" })}
          >
            {PICKER.toPool(firstName(current.name))}
          </Button>
        </div>
      )}
    </>
  );
}

/**
 * Docks a panel to the right of the pitch: level with its top, down to the bar along the foot, and
 * never over a bar that stays at the top while the page
 * scrolls, such as the example team's. Written to custom properties on the panel. `originY`, in the
 * window, is where it grows from: the tapped position. Returns false where the window has no room.
 */
function dockBeside(panel: HTMLElement, pitchEl: HTMLElement | null, originY: number | null): boolean {
  const { widthPx: w, dockedMinPx, dockGapPx: gap, edgePx: edge } = PICKER_CONFIG;
  const pitch = pitchEl?.getBoundingClientRect();
  if (!pitchEl || !pitch) {
    panel.dataset.docked = "false";
    return false;
  }
  // The board's own right edge, so a docked panel never runs past the board's frame.
  const boardRight = Math.min(
    window.innerWidth - edge,
    pitchEl.closest("[data-step]")?.getBoundingClientRect().right ?? window.innerWidth - edge,
  );
  // The toolbar above the pitch can be a little wider than it, so the panel docks clear of both.
  const toolbar = pitchEl.closest("[data-shape-panel]")?.getBoundingClientRect();
  const nearEdge = Math.max(pitch.right, toolbar?.right ?? pitch.right);
  const width = Math.min(w, boardRight - nearEdge - gap);
  // Level with the pitch's own top, not the toolbar's, so the panel reads as part of the pitch.
  const top = Math.max(pitch.top, ceilingFor(pitchEl));
  // Down to the bar along the foot, where the pitch and the squad list fade out too, so all three columns
  // end on one line, and a short window still gets a list of more than one row.
  const bottom = floorFor();
  // As tall as it is wide at the least, or it would show one row: then it sits beside the position instead.
  const docked = width >= dockedMinPx && bottom - top >= dockedMinPx;
  panel.dataset.docked = String(docked);
  if (!docked) return false;
  panel.style.setProperty("--pick-w", `${width}px`);
  panel.style.setProperty("--pick-max-h", `${bottom - top}px`);
  // From the board's right edge back, so it lines up with Close example and Send call-up above and below.
  panel.style.setProperty("--pick-left", `${boardRight - width}px`);
  panel.style.setProperty("--pick-top", `${top}px`);
  if (originY !== null) {
    panel.style.setProperty("--pick-origin-y", `${Math.min(Math.max(0, originY - top), bottom - top)}px`);
  }
  return true;
}

/** The highest a panel beside the pitch goes: under the window's edge, and under a bar pinned at the top. */
function ceilingFor(pitchEl: HTMLElement | null) {
  const { gapPx: gap, edgePx: edge } = PICKER_CONFIG;
  const head = pitchEl?.closest("[data-scroller]")?.querySelector("[data-sticky-head]")?.getBoundingClientRect();
  return Math.max(edge, head ? head.bottom + gap : edge);
}

/** The lowest: above the bar along the foot, so the send buttons stay in view. */
function floorFor() {
  const { gapPx: gap, edgePx: edge } = PICKER_CONFIG;
  const foot = document.querySelector("[data-foot]")?.getBoundingClientRect();
  return Math.min(window.innerHeight - edge, (foot?.top ?? window.innerHeight) - gap);
}

/** Placed again as the window resizes or scrolls, and as anything `watch` returns changes size. */
function usePlaced(place: () => void, watch: () => readonly (Element | null | undefined)[], on: boolean, key: unknown) {
  useLayoutEffect(() => {
    if (!on) return;
    // A sheet sliding in, such as the example team's, moves the pitch without resizing anything, so for
    // its first moments the panel follows it every frame.
    const until = performance.now() + PICKER_CONFIG.settleMs;
    let frame = 0;
    const follow = () => {
      place();
      if (performance.now() < until) frame = requestAnimationFrame(follow);
    };
    follow();
    const observer = new ResizeObserver(place);
    for (const el of watch()) if (el) observer.observe(el);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
    // place is rebuilt each render; key and on say when it needs running again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, key]);
}

/**
 * On a wider screen the picker is a panel docked to the right of the pitch, growing out of the tapped
 * position. Where the window has no room beside the pitch it sits beside the tapped position instead,
 * over the pitch. Written to custom properties on the panel, as the pitch sits still while the picker is
 * open but the window may be resized or scrolled.
 */
function usePlaceBeside(slotId: string | null, panelRef: RefObject<HTMLDivElement | null>, on: boolean) {
  usePlaced(
    () => {
      const panel = panelRef.current;
      const target = slotId ? document.querySelector(`[data-slot="${CSS.escape(slotId)}"]`) : null;
      if (!panel || !target) return;
      const r = target.getBoundingClientRect();
      const pitchEl = target.closest<HTMLElement>("[data-pitch]");
      if (dockBeside(panel, pitchEl, r.top + r.height / 2)) return;
      const { widthPx: w, gapPx: gap, edgePx: edge } = PICKER_CONFIG;
      const right = r.right + gap;
      const left = right + w <= window.innerWidth - edge ? right : Math.max(edge, r.left - gap - w);
      // It stays over the pitch: no higher than the pitch's top or a bar pinned at the top, no lower than
      // the bar along the foot. A longer list scrolls inside it.
      const floor = floorFor();
      const ceiling = Math.max(ceilingFor(pitchEl), pitchEl?.getBoundingClientRect().top ?? 0);
      panel.style.setProperty("--pick-max-h", `${Math.max(0, floor - ceiling)}px`);
      const h = panel.offsetHeight;
      const top = Math.min(Math.max(ceiling, r.top + r.height / 2 - h / 2), Math.max(ceiling, floor - h));
      panel.style.setProperty("--pick-left", `${left}px`);
      panel.style.setProperty("--pick-top", `${top}px`);
    },
    // Show everyone else makes it taller, so it is placed again as it grows.
    () => [panelRef.current],
    on && !!slotId,
    slotId,
  );
}

/** Its own board's pitch: the example team opens over the coach's board, which has one too. */
function pitchOf(panel: HTMLElement) {
  return panel.parentElement?.querySelector<HTMLElement>("[data-pitch]") ?? null;
}

/**
 * Beside the pitch while no position is open: the bench, in the panel the picker opens in, so the room
 * there is never empty and a tap swaps one for the other in place. Only where the window has room for
 * it; elsewhere the squad list beside the pitch already shows the bench.
 */
export function BenchRest() {
  const { state } = useBoard();
  const phone = useMediaQuery(PHONE_QUERY);
  const panelRef = useRef<HTMLElement>(null);
  // Kept in place under the picker while a position is open, so the squad list beside the pitch never
  // jumps between showing its own Bench group and not.
  const on = !phone;
  usePlaced(
    () => {
      const panel = panelRef.current;
      if (panel) dockBeside(panel, pitchOf(panel), null);
    },
    // The pitch settles its size after the board opens, so the panel follows it.
    () => [panelRef.current && pitchOf(panelRef.current)],
    on,
    state.data.bench.length,
  );
  if (!on) return null;
  const { data } = state;
  // In squad order, as the squad list has them, so reordering here moves them there too.
  const bench = data.players.filter((p) => !p.out && where(data, p.id) === "bench");
  const dupes = new Set(squadChecks(data).dupes);

  return (
    <aside
      ref={panelRef}
      aria-label={REST.title}
      data-covered={!!state.ui.pickerSlot}
      className="bench-rest is-flex is-flex-column has-gap-2 bg-board-2 has-pt-4 has-pl-6 has-pr-4"
    >
      <div className="is-flex is-align-baseline is-justify-between has-gap-2">
        <h3 className="text-2xl leading-tight">{REST.title}</h3>
        <span className="text-sm is-dim is-tabular">{REST.count(bench.length)}</span>
      </div>
      {/* The squad list's own Bench rows, moved here: tap one to open the player, drag one by its grip,
          or drop a player off the pitch onto them. */}
      <div className="bench-rest__list">
        <RosterGroup group="bench" label={REST.title} rows={bench} dupes={dupes} bare />
      </div>
    </aside>
  );
}

/** Who can play in a position: beside it on a wider screen, a bottom sheet on a phone. */
export function Picker() {
  const { state, act } = useBoard();
  const phone = useMediaQuery(PHONE_QUERY);
  const slotId = state.ui.pickerSlot;
  const open = !!slotId;
  const titleId = useId();
  const close = useCallback(() => act({ type: "closePicker" }), [act]);
  const panelRef = useRef<HTMLDivElement>(null);
  const sheet = useSheetDrag("bottom", close, panelRef);

  useEscapeKey(open, close);
  // A sheet covers the page, so the page behind it holds still. Beside the pitch, the pitch stays in view.
  useScrollLock(open && phone);
  useFocusTrap(open, panelRef);
  usePlaceBeside(slotId, panelRef, open && !phone);

  return (
    <AnimatePresence>
      {slotId && (
        <motion.div
          key="picker"
          className={cx(
            "picker is-flex is-justify-center",
            !phone && "picker--beside",
          )}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MOTION.fade}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="picker__card is-flex is-flex-column has-gap-2 is-w-full bg-board-2 has-pt-4 has-px-4"
            {...(phone ? sheet.motion : GROW)}
          >
            {phone && (
              <div
                className="sheet-grabber is-flex is-align-center is-justify-center is-shrink-0"
                aria-hidden="true"
                onPointerDown={sheet.grab}
              />
            )}
            <PickerBody key={slotId} slotId={slotId} titleId={titleId} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
