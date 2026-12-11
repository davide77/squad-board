"use client";

import { useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SQUAD, SQUAD_BAR } from "@/constants/content/board";
import { MOTION } from "@/constants/motion";
import { where } from "@/lib/board/queries";
import { useEscapeKey, useFocusTrap, useScrollLock } from "@/lib/hooks";
import { Icon } from "../Icon";
import { useBoard } from "./BoardProvider";
import { SquadPanel } from "./SquadPanel";
import { useSheetDrag } from "./useSheetDrag";

interface SquadBarProps {
  readonly open: boolean;
  readonly onOpen: () => void;
}

/**
 * On a phone the pitch has the screen, and the squad list waits in a sheet. This bar opens it, and says
 * where the squad stands: starting, on the bench and not called up.
 */
export function SquadBar({ open, onOpen }: SquadBarProps) {
  const { state } = useBoard();
  const { data } = state;
  const called = data.players.filter((p) => !p.out).length;
  const bench = data.players.filter(
    (p) => !p.out && where(data, p.id) === "bench",
  ).length;
  const out = data.players.length - called;
  const on = Object.keys(data.xi).length;
  return (
    <button
      type="button"
      className="squad-bar is-flex is-align-center has-gap-3 is-w-full text-left has-px-3 has-radius-field"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label={`${SQUAD_BAR.open}: ${SQUAD_BAR.label(on, bench, out)}`}
      onClick={onOpen}
    >
      <Icon name="squad" size="button" />
      <span className="is-flex is-flex-column is-flex-1 is-min-w-0 leading-snug">
        <span className="has-font-headline has-font-bold text-lg">{SQUAD.heading}</span>
        <span className="text-sm is-dim is-truncate">{SQUAD_BAR.label(on, bench, out)}</span>
      </span>
      <Icon
        name="chevronDown"
        size="small"
        className="squad-bar__chevron is-dim"
      />
    </button>
  );
}

interface SquadSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

/** The squad list as a sheet from the bottom, on a phone. It sits at the board's root, over the bar along the foot. */
export function SquadSheet({ open, onClose: close }: SquadSheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const sheet = useSheetDrag("bottom", close, panelRef);
  useEscapeKey(open, close);
  useScrollLock(open);
  useFocusTrap(open, panelRef);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="picker is-flex is-justify-center"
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
            aria-label={SQUAD.heading}
            className="picker__card squad-sheet is-flex is-flex-column is-w-full bg-board has-pt-2 has-px-4"
            {...sheet.motion}
          >
            <div
              className="sheet-grabber is-flex is-align-center is-justify-center is-shrink-0"
              aria-hidden="true"
              onPointerDown={sheet.grab}
            />
            <button
              type="button"
              className="picker__close squad-sheet__close is-flex is-align-center is-justify-center is-dim"
              aria-label={SQUAD_BAR.close}
              onClick={close}
            >
              <Icon name="close" />
            </button>
            <div className="picker__list">
              <SquadPanel />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
