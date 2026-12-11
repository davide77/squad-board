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
import { PICKER } from "@/constants/content/board";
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
import { firstName, monogram } from "@/lib/board/names";
import {
  byId,
  fitLevel,
  onBench,
  positionCodes,
  slotById,
  slotOf,
} from "@/lib/board/queries";
import type { BoardData, Player } from "@/lib/board/types";
import { Button } from "../Button";
import { cx } from "../cx";
import { useBoard } from "./BoardProvider";
import { useSheetDrag } from "./useSheetDrag";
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
  const { act } = useBoard();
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
        {p.num || monogram(p.name)}
      </span>
      <span className="is-flex is-flex-column is-flex-1 is-min-w-0">
        <span className="has-font-medium is-truncate">{p.name}</span>
        {p.pos.length > 0 && (
          <span className="has-font-headline text-xs tracking-tag is-dim">
            {positionCodes(p).join(" · ")}
          </span>
        )}
      </span>
      <span className="text-sm is-dim is-shrink-0">{from}</span>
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
      ? PICKER.swapFrom(atSlot.role)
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
          <h3 id={titleId} className="text-2xl leading-tight">
            {ROLE_NAMES[slot.role]}
          </h3>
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
        {showRest ? (
          <Group title={PICKER.anyoneElse} choices={rest} />
        ) : (
          rest.length > 0 && (
            <button
              type="button"
              className="picker-more is-flex is-align-center has-gap-2 is-w-full text-left text-base is-dim has-py-3"
              onClick={() => setEveryone(true)}
            >
              <Icon name="chevronDown" size="small" />
              {PICKER.showEveryone(rest.length)}
            </button>
          )
        )}
        {!there.length && !push.length && !rest.length && (
          <p className="text-base is-dim has-py-2">
            {GAFFER[data.voice].nobody}
          </p>
        )}
      </div>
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
 * On a wider screen the picker is a panel docked to the right of the pitch, from the top of the shape
 * toolbar down to the bar along the foot, so the whole list has the height there is and the pitch stays
 * in full view. Where the window has no room beside the pitch it sits beside the tapped position instead,
 * over the pitch. Written to custom properties on the panel, as the pitch sits still while the picker is
 * open but the window may be resized.
 */
function usePlaceBeside(slotId: string | null, panelRef: RefObject<HTMLDivElement | null>, on: boolean) {
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!on || !slotId || !panel) return;
    const place = () => {
      const target = document.querySelector(`[data-slot="${CSS.escape(slotId)}"]`);
      if (!target) return;
      const r = target.getBoundingClientRect();
      const { widthPx: w, dockedMinPx, gapPx: gap, edgePx: edge } = PICKER_CONFIG;
      const pitchEl = target.closest<HTMLElement>("[data-pitch]");
      const pitch = pitchEl?.getBoundingClientRect();
      const foot = document.querySelector("[data-foot]")?.getBoundingClientRect();
      const floor = Math.min(window.innerHeight - edge, (foot?.top ?? window.innerHeight) - gap);
      // The board's own right edge, so a docked panel never runs past the board's frame.
      const boardRight = Math.min(
        window.innerWidth - edge,
        pitchEl?.closest("[data-step]")?.getBoundingClientRect().right ?? window.innerWidth - edge,
      );
      // The toolbar above the pitch can be a little wider than it, so the panel docks clear of both.
      const toolbar = pitchEl?.closest("[data-shape-panel]")?.getBoundingClientRect();
      const nearEdge = pitch ? Math.max(pitch.right, toolbar?.right ?? pitch.right) : 0;
      const dockWidth = pitch ? Math.min(w, boardRight - nearEdge - gap) : 0;
      const docked = !!pitch && dockWidth >= dockedMinPx;
      panel.dataset.docked = String(docked);
      if (docked && pitch) {
        panel.style.setProperty("--pick-w", `${dockWidth}px`);
        // Level with the toolbar above the pitch, and down to the bar: the panel takes the column's height.
        const top = Math.max(edge, toolbar?.top ?? pitch.top);
        panel.style.setProperty("--pick-max-h", `${Math.max(0, floor - top)}px`);
        panel.style.setProperty("--pick-left", `${nearEdge + gap}px`);
        // It opens out of the tapped player and closes back into them.
        panel.style.setProperty("--pick-origin-y", `${r.top + r.height / 2 - top}px`);
        panel.style.setProperty("--pick-top", `${top}px`);
        return;
      }
      const right = r.right + gap;
      const left = right + w <= window.innerWidth - edge ? right : Math.max(edge, r.left - gap - w);
      // It stays over the pitch: no higher than the pitch's top, no lower than the bar along the foot, so the
      // toolbar and the send buttons stay in view. A longer list scrolls inside it.
      const ceiling = Math.max(edge, pitch?.top ?? edge);
      panel.style.setProperty("--pick-max-h", `${Math.max(0, floor - ceiling)}px`);
      const h = panel.offsetHeight;
      const top = Math.min(Math.max(ceiling, r.top + r.height / 2 - h / 2), Math.max(ceiling, floor - h));
      panel.style.setProperty("--pick-left", `${left}px`);
      panel.style.setProperty("--pick-top", `${top}px`);
    };
    place();
    // Show everyone else makes it taller, so it is placed again as it grows.
    const observer = new ResizeObserver(place);
    observer.observe(panel);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [slotId, panelRef, on]);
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
