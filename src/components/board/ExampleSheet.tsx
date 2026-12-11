"use client";

import { useId, useRef, useState, type PointerEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EXAMPLE } from "@/constants/content/board";
import type { VoiceKey } from "@/constants/content/landing";
import { GAFFER } from "@/constants/content/gaffer";
import { MOTION } from "@/constants/motion";
import { useEscapeKey, useFocusTrap, useScrollLock } from "@/lib/hooks";
import { exampleBoard } from "@/lib/board/start";
import { Button } from "../Button";
import { BoardProvider, useBoard } from "./BoardProvider";
import { BoardView } from "./BoardView";
import { useSheetDrag } from "./useSheetDrag";

const newId = () => crypto.randomUUID();

interface ExampleBarProps {
  readonly titleId: string;
  readonly onClose: () => void;
  /** Starts pulling the sheet down from its grabber. */
  readonly onGrab: (e: PointerEvent) => void;
}

/** Stays at the top of the sheet while the coach scrolls the example, with the way back out. */
function ExampleBar({ titleId, onClose, onGrab }: ExampleBarProps) {
  const { state } = useBoard();
  // Escape closes the picker, or puts down a picked player, before it closes the example.
  useEscapeKey(!state.ui.pickerSlot && !state.ui.selected, onClose);

  return (
    <div data-sticky-head className="example-sheet__bar is-flex is-flex-wrap is-align-center is-justify-between has-gap-3 has-py-3 has-py-md-2 has-mb-2">
      <div className="sheet-grabber sheet-grabber--phone is-flex is-align-center is-justify-center is-w-full" aria-hidden="true" onPointerDown={onGrab} />
      {/* One line on a laptop too, so the pitch below keeps the room to show whole. */}
      <div className="is-flex-1 is-min-w-0 is-md-flex is-align-baseline has-gap-3">
        <p id={titleId} className="has-font-headline has-font-bold text-base tracking-heading is-kit is-shrink-0">
          {EXAMPLE.sheetTag}
        </p>
        {/* On a phone the pitch needs the room: the tag and the close button say enough. */}
        <p className="is-hidden is-md-block is-min-w-0 is-truncate text-base is-dim">{EXAMPLE.sheetNote}</p>
      </div>
      {/* Quiet, so Send call-up stays the one filled button on the screen. */}
      <Button onClick={onClose}>
        {EXAMPLE.close}
      </Button>
    </div>
  );
}

interface ExampleSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly voice: VoiceKey;
}

/**
 * The example team, in a sheet over the start screen. It plays in memory only, so
 * closing it leaves the coach exactly where they were, half-typed squad and all.
 */
export function ExampleSheet({ open, onClose, voice }: ExampleSheetProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const sheet = useSheetDrag("bottom", onClose, panelRef);

  useScrollLock(open);
  useFocusTrap(open, panelRef);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="example-sheet is-flex is-justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MOTION.fade}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            data-scroller=""
            className="example-sheet__card is-w-full bg-board"
            {...sheet.motion}
          >
            <ExampleBoard voice={voice} titleId={titleId} onClose={onClose} onGrab={sheet.grab} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface ExampleBoardProps {
  readonly voice: VoiceKey;
  readonly titleId: string;
  readonly onClose: () => void;
  readonly onGrab: (e: PointerEvent) => void;
}

/** A fresh copy of the example each time the sheet opens. */
function ExampleBoard({ voice, titleId, onClose, onGrab }: ExampleBoardProps) {
  const [sandbox] = useState(() => ({ data: { ...exampleBoard(newId), voice }, notice: GAFFER[voice].exampleLoaded }));
  return (
    <BoardProvider sandbox={sandbox}>
      <BoardView top={<ExampleBar titleId={titleId} onClose={onClose} onGrab={onGrab} />} />
    </BoardProvider>
  );
}
