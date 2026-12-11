"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PHONE_QUERY, UNDO_MS } from "@/constants/config";
import { UNDO } from "@/constants/content/board";
import { MOTION } from "@/constants/motion";
import { useMediaQuery } from "@/lib/hooks";
import { useBoard } from "./BoardProvider";
import { Icon } from "../Icon";

// The line along the foot drains over the same time the bar stays (_board.scss reads it).
const TIMER = { "--undo-ms": `${UNDO_MS}ms` } as CSSProperties;

/**
 * After a change to the team, what changed and a way to take it back, for a few seconds.
 * Not a live region: the toast has already said it, so a screen reader hears it once.
 */
export function UndoBar() {
  const { state, act } = useBoard();
  const undo = state.ui.undo;
  const undoId = undo?.id ?? null;
  const [goneId, setGoneId] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  // On a phone it sits just above whatever runs along the foot of the screen (the step tabs, the pick
  // bar, the bench tray), clear of the team name at the top. Those bars are marked data-floor.
  const phone = useMediaQuery(PHONE_QUERY);
  const shown = undo !== null && undo.id !== goneId;

  useLayoutEffect(() => {
    const bar = ref.current;
    if (!phone || !shown || !bar) return;
    const place = () => {
      const view = window.innerHeight;
      const tops = Array.from(document.querySelectorAll<HTMLElement>("[data-floor]"))
        .map((el) => el.getBoundingClientRect().top)
        .filter((top) => top > 0 && top < view);
      bar.style.setProperty("--undo-floor", `${view - Math.min(view, ...tops)}px`);
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { passive: true, capture: true });
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, { capture: true });
    };
  }, [phone, shown, undoId]);

  useEffect(() => {
    if (undoId === null) return;
    const timer = setTimeout(() => setGoneId(undoId), UNDO_MS);
    return () => clearTimeout(timer);
  }, [undoId]);

  return (
    <AnimatePresence>
      {shown && (
        // One bar for a run of changes: it comes in once and then only its text and timer change,
        // so moving player after player does not replay the entrance every time.
        <motion.div
          key="undo"
          ref={ref}
          className="undo-bar is-flex is-align-center has-gap-4 has-py-2 has-pl-4 has-pr-2 has-radius-sheet"
          style={TIMER}
          initial={{ opacity: 0, y: MOTION.toastY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: MOTION.toastY }}
          transition={MOTION.toast}
        >
          <span className="text-md has-font-semibold is-truncate">{undo.text}</span>
          <button type="button" className="undo-bar__button is-inline-flex is-align-center has-gap-2 has-radius-sm has-px-4 has-font-bold text-md"
            onClick={() => act({ type: "undo" })}
          >
            <Icon name="undo" size="button" />
            {UNDO.button}
          </button>
          {/* Keyed, so the drain starts again from full with each change. */}
          <span key={undo.id} className="undo-bar__timer" aria-hidden="true" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
