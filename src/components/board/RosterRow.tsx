"use client";

import type { KeyboardEvent } from "react";
import { motion } from "framer-motion";
import { SQUAD } from "@/constants/content/board";
import { BOARD_CONFIG } from "@/constants/config";
import { MOTION } from "@/constants/motion";
import {
  blocked,
  fitLevel,
  playedMinutes,
  positionCodes,
  reasonOf,
  slotById,
  slotOf,
  started,
  where,
} from "@/lib/board/queries";
import { useNow } from "@/lib/hooks";
import type { Player } from "@/lib/board/types";
import { shirtCodes } from "@/lib/board/names";
import { cx } from "../cx";
import { useBoard } from "./BoardProvider";
import { Icon } from "../Icon";
import { CaptainMark } from "./CaptainMark";

interface RosterRowProps {
  readonly player: Player;
  /** Where the arrow keys move this row to in the squad order: the row above and below it in its group. Null at either end. */
  readonly moves: { readonly up: number | null; readonly down: number | null };
  readonly dupe: boolean;
}

/**
 * One player in the squad list. The number, name and positions are one button that opens the player,
 * where the number, positions and this week's status are changed. The group heading says where they
 * are, so the only tag is an exception: injured, away, missed training, or playing out of position.
 */
export function RosterRow({ player: p, moves, dupe }: RosterRowProps) {
  const { state, act } = useBoard();
  const { data, ui } = state;
  const at = where(data, p.id);
  const isBlocked = blocked(p);
  const now = useNow(data.clock.running, BOARD_CONFIG.minutesTickMs);
  const minutes =
    started(data) && !p.out
      ? SQUAD.minutes(playedMinutes(data, p.id, now))
      : "";
  const slotId = at === "xi" ? slotOf(data, p.id) : null;
  const slot = slotId ? slotById(data, slotId) : null;
  // No positions set yet is unknown, not wrong, so only a known misfit is tagged, as on the pitch.
  const misfit = !!slot && p.pos.length > 0 && fitLevel(p, slot.role) === 0;
  // Not called up is said by the group heading, so only the reasons why are tagged.
  const why = reasonOf(p);
  const reason = why === "out" ? null : why;
  const details = [p.pos.length ? positionCodes(p).join(" · ") : "", minutes]
    .filter(Boolean)
    .join(" · ");

  function onGripKey(e: KeyboardEvent) {
    const to =
      e.key === "ArrowUp"
        ? moves.up
        : e.key === "ArrowDown"
          ? moves.down
          : undefined;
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
      className={cx(
        "roster-row is-flex is-align-center has-gap-2",
        `roster-row--${isBlocked || p.out ? "out" : at}`,
        {
          "roster-row--dragging": ui.draggingRow === p.id,
          "roster-row--selected": ui.selected === p.id,
        },
      )}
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
      <button
        type="button"
        className="roster-row__open is-flex is-flex-1 is-align-center has-gap-3 is-min-w-0 text-left has-py-2"
        aria-label={SQUAD.editLabel(p.name)}
        aria-haspopup="dialog"
        onClick={() => act({ type: "toggleEdit", id: p.id })}
      >
        <span
          // The same shirt as on the pitch and in the picker: the club colour once called up, chalk for
          // the keeper, an outline with two letters while there is no number. Not called up stays plain.
          className={cx(
            "roster-row__chip is-flex is-align-center is-justify-center has-font-headline has-font-bold text-md is-tabular has-radius-pill is-shrink-0",
            !p.out && "roster-row__chip--in",
            !p.out && slot?.role === "GK" && "roster-row__chip--keeper",
            !p.num && "roster-row__chip--letters",
            dupe && "roster-row__chip--dupe",
          )}
          aria-hidden="true"
        >
          {p.num || shirtCodes(data.players).get(p.id)}
        </span>
        <span className="is-flex is-flex-column is-min-w-0">
          <span className="is-flex is-align-center has-gap-2 is-min-w-0">
            <b className="roster-row__name is-block has-font-medium is-truncate">
              {p.name}
            </b>
            {p.id === data.captain && <CaptainMark />}
          </span>
          {/* No positions is one note above the list, not a line on every row. */}
          {details && (
            <span className="has-font-headline text-xs tracking-tag is-dim">
              {details}
            </span>
          )}
        </span>
        {!p.num && <span className="sr-only">{SQUAD.noNumberLabel}</span>}
      </button>
      {reason ? (
        <span
          className={cx(
            "status-pill has-font-headline text-xs tracking-heading text-center has-radius-pill has-px-2 is-shrink-0",
            `status-pill--${reason}`,
          )}
        >
          {SQUAD.status[reason]}
        </span>
      ) : (
        misfit &&
        slot && (
          <span className="status-pill status-pill--misfit has-font-headline text-xs tracking-heading text-center has-radius-pill has-px-2 is-shrink-0">
            {SQUAD.playing(slot.role)}
          </span>
        )
      )}
      <label className="roster-row__pick-hit is-shrink-0">
        <input
          type="checkbox"
          className="roster-row__pick is-flex is-align-center is-justify-center"
          checked={!p.out}
          disabled={isBlocked}
          aria-label={SQUAD.calledUp(p.name)}
          onChange={(e) =>
            act({ type: "setCalledUp", id: p.id, called: e.target.checked })
          }
        />
      </label>
    </motion.li>
  );
}
