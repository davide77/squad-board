"use client";

import type { KeyboardEvent } from "react";
import { motion } from "framer-motion";
import { SQUAD } from "@/constants/content/board";
import { BOARD_CONFIG } from "@/constants/config";
import { MOTION } from "@/constants/motion";
import { blocked, playedMinutes, positionCodes, reasonOf, started, where } from "@/lib/board/queries";
import { useNow } from "@/lib/hooks";
import type { Player } from "@/lib/board/types";
import { cx } from "../cx";
import { useBoard } from "./BoardProvider";
import { Icon } from "../Icon";
import { CaptainMark } from "./CaptainMark";

interface RosterRowProps {
  readonly player: Player;
  /** Where the arrow keys move this row to in the squad order: the row above and below it in its group. Null at either end. */
  readonly moves: { readonly up: number | null; readonly down: number | null };
  readonly dupe: boolean;
  /** A position is picked on the pitch and this player can go there: how well they fit it. */
  readonly place?: { readonly role: string; readonly fit: 0 | 1 | 2 };
  /** Shown under a Starting, Bench or Rest of squad divider, which already says where the player is. */
  readonly grouped?: boolean;
}

// Where a player sits, which a group's divider already says. Only the exceptions keep their pill.
const SAID_BY_GROUP = new Set(["xi", "bench", "pool"]);

export function RosterRow({ player: p, moves, dupe, place, grouped = false }: RosterRowProps) {
  const { state, act } = useBoard();
  const { data, ui } = state;
  const status = reasonOf(p) ?? where(data, p.id);
  const isBlocked = blocked(p);
  const now = useNow(data.clock.running, BOARD_CONFIG.minutesTickMs);
  const minutes = started(data) && !p.out ? SQUAD.minutes(playedMinutes(data, p.id, now)) : "";
  const selectable = !p.out && !isBlocked && !ui.posMode && ui.step !== "match";
  const selected = ui.selected === p.id;

  const body = (
    <>
      <span className="is-flex is-align-center has-gap-2 is-min-w-0">
        <b className="roster-row__name is-block has-font-medium is-truncate">{p.name}</b>
        {p.id === data.captain && <CaptainMark />}
      </span>
      <span className="is-flex is-flex-wrap is-align-center has-gap-2">
        {place && place.fit > 0 && (
          <span className={cx("fit-tag text-xs has-font-semibold has-radius-sm has-px-1", place.fit === 2 && "fit-tag--there")}>
            {place.fit === 2 ? SQUAD.playsThere : SQUAD.atAPush}
          </span>
        )}
        {/* No positions is one note above the list, not a line on every row. */}
        {(p.pos.length > 0 || minutes) && (
          <span className="has-font-headline text-xs tracking-tag is-dim">
            {[p.pos.length ? positionCodes(p).join(" · ") : "", minutes].filter(Boolean).join(" · ")}
          </span>
        )}
      </span>
    </>
  );

  function onGripKey(e: KeyboardEvent) {
    const to = e.key === "ArrowUp" ? moves.up : e.key === "ArrowDown" ? moves.down : undefined;
    if (to === undefined) return;
    e.preventDefault();
    // Taking the neighbour's place in the squad order puts this row just past it, either way.
    if (to !== null) act({ type: "reorder", id: p.id, to });
  }

  return (
    // `layout`: when the squad order changes, the rows slide to their new places rather than jumping there.
    <motion.li
      layout="position"
      transition={MOTION.reorder}
      data-pid={p.id}
      className={cx("roster-row is-flex is-align-center has-gap-2 has-py-2", `roster-row--${isBlocked || p.out ? "out" : status}`, {
        "roster-row--dragging": ui.draggingRow === p.id,
        "roster-row--fit": place?.fit === 2,
        "roster-row--selected": selected,
      })}
    >
      <button
        type="button"
        className="roster-row__grip is-flex is-align-center is-justify-center is-dim"
        data-grip={p.id}
        aria-label={SQUAD.reorder(p.name)}
        onKeyDown={onGripKey}
      >
        <Icon name="grip" size="button" />
      </button>
      <label className="roster-row__pick-hit is-shrink-0">
        <input
          type="checkbox"
          className="roster-row__pick is-flex is-align-center is-justify-center has-radius-sm"
          checked={!p.out}
          disabled={isBlocked}
          aria-label={SQUAD.calledUp(p.name)}
          onChange={(e) => act({ type: "setCalledUp", id: p.id, called: e.target.checked })}
        />
      </label>
      <input
        className={cx(
          "roster-row__num has-font-headline has-font-bold text-lg text-center is-tabular has-radius-sm is-shrink-0",
          dupe && "roster-row__num--dupe",
        )}
        value={p.num}
        inputMode="numeric"
        maxLength={BOARD_CONFIG.shirtNumberMaxLength}
        aria-label={SQUAD.shirtFor(p.name)}
        onChange={(e) => act({ type: "setNumber", id: p.id, value: e.target.value })}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
      {/* The name is a button. With a position picked it puts the player in; otherwise it picks them
          up, and the pitch shows where they fit. Not on Matchday, where changes go through the bench. */}
      {place ? (
        <button
          type="button"
          className="roster-row__place is-flex-1 is-min-w-0 text-left"
          data-place
          aria-label={SQUAD.putIn(p.name, place.role)}
          onClick={() => act({ type: "selectPlayer", pid: p.id })}
        >
          {body}
        </button>
      ) : selectable ? (
        <button
          type="button"
          className="roster-row__place is-flex-1 is-min-w-0 text-left"
          aria-pressed={selected}
          aria-label={SQUAD.select(p.name)}
          onClick={() => act({ type: "selectPlayer", pid: p.id })}
        >
          {body}
        </button>
      ) : (
        <span className="is-flex-1 is-min-w-0">{body}</span>
      )}
      {!(grouped && SAID_BY_GROUP.has(status)) && (
        <span
          className={cx(
            "status-pill has-font-headline text-xs tracking-heading text-center has-radius-pill has-px-2 is-shrink-0",
            `status-pill--${status}`,
          )}
        >
          {SQUAD.status[status]}
        </span>
      )}
      <button
        type="button"
        className="roster-row__edit text-md is-dim"
        aria-label={SQUAD.editLabel(p.name)}
        aria-haspopup="dialog"
        onClick={() => act({ type: "toggleEdit", id: p.id })}
      >
        {SQUAD.edit}
      </button>
    </motion.li>
  );
}
