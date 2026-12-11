"use client";

import { useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { MORE_TEAMS } from "@/constants/content/account";
import { BOARD_MENU, CLUB, HANDOFF, HEADER } from "@/constants/content/board";
import { SITE } from "@/constants/site";
import { kitColours } from "@/lib/board/kit";
import { cx } from "../cx";
import { Icon } from "../Icon";
import { useBoard } from "./BoardProvider";
import { Crest } from "./Crest";
import { useBackupDue } from "./KeepSafe";
import { Popover } from "./Popover";
import { SendToPhoneSheet, useSquadLink } from "./SendSquad";
import { useOpenTeams } from "./TeamsSheet";

const noSubscribe = () => () => {};

const MENU_ITEM =
  "button button--quiet is-flex is-align-center has-gap-3 is-w-full has-py-3 has-px-3 text-md text-left has-radius-field";

interface BoardMenuProps {
  /** On a phone the menu also holds Club settings and the export, which have no room in the header there. */
  readonly phone?: boolean;
  readonly className?: string;
}

/**
 * The board's menu: Open on your phone and Add a team, and on a phone Club settings and the squad export
 * too. A dot on the button says a fresh squad file is due.
 */
export function BoardMenu({ phone = false, className }: BoardMenuProps) {
  const { state, act, sandbox } = useBoard();
  const openTeams = useOpenTeams("header");
  const backup = useBackupDue();
  const handoff = useSquadLink();
  const [phoneOpen, setPhoneOpen] = useState(false);
  const dot = phone && backup.due;

  return (
    <>
      <Popover
        label={BOARD_MENU.heading}
        align="end"
        triggerClassName={cx(
          "board-menu__button is-flex is-align-center is-justify-center has-radius-field",
          className,
        )}
        triggerLabel={dot ? BOARD_MENU.labelDue : BOARD_MENU.label}
        trigger={
          <>
            <Icon name="menu" size="button" />
            {dot && <span className="board-menu__dot" aria-hidden="true" />}
          </>
        }
      >
        {(close) => (
          <nav
            aria-label={BOARD_MENU.heading}
            className="is-flex is-flex-column has-gap-1"
          >
            {phone && (
              <button
                type="button"
                className={MENU_ITEM}
                aria-haspopup="dialog"
                onClick={() => {
                  close();
                  act({ type: "openClub" });
                }}
              >
                <Crest
                  className="crest--sm"
                  team={state.data.team}
                  badge={state.data.badge}
                />
                {HEADER.club}
              </button>
            )}
            {phone && backup.due && (
              <button
                type="button"
                className={MENU_ITEM}
                onClick={() => {
                  close();
                  backup.save();
                }}
              >
                <span
                  className="board-menu__dot board-menu__dot--inline"
                  aria-hidden="true"
                />
                {CLUB.export}
              </button>
            )}
            {/* On a phone the board is already there. */}
            {!phone && !state.data.example && (
              <button
                type="button"
                className={MENU_ITEM}
                aria-haspopup="dialog"
                onClick={() => {
                  close();
                  setPhoneOpen(true);
                  void handoff.make();
                }}
              >
                <Icon name="phone" size="button" className="is-kit" />
                {HANDOFF.toPhone}
              </button>
            )}
            {/* The example team is a try-out: no second team to add. */}
            {!sandbox && (
              <button
                type="button"
                className={MENU_ITEM}
                aria-haspopup="dialog"
                onClick={() => {
                  close();
                  openTeams();
                }}
              >
                <Icon name="add" size="button" className="is-kit" />
                {MORE_TEAMS.button}
              </button>
            )}
          </nav>
        )}
      </Popover>
      {!phone && (
        <SendToPhoneSheet
          open={phoneOpen}
          links={handoff.links}
          onClose={() => {
            setPhoneOpen(false);
            handoff.clear();
          }}
        />
      )}
    </>
  );
}

/**
 * The far end of the top bar on a laptop or tablet: "Not backed up · Export squad" while a fresh squad file is
 * due, Club settings, and the menu. The site header sits outside the board, so it is portalled there.
 */
export function BoardTopBar() {
  const { state, act } = useBoard();
  const backup = useBackupDue();
  const slot = useSyncExternalStore(
    noSubscribe,
    () => document.getElementById(SITE.headerSlotId),
    () => null,
  );
  if (!slot) return null;

  return createPortal(
    // The header sits outside the board, so it carries the club colour itself.
    <div
      className="is-flex is-align-center has-gap-2"
      style={kitColours(state.data.colour)}
    >
      {backup.due && (
        <button
          type="button"
          className="backup-status is-inline-flex is-align-center has-gap-2 hit-area text-sm is-dim"
          aria-label={BOARD_MENU.statusLabel}
          onClick={backup.save}
        >
          <span
            className="board-menu__dot board-menu__dot--inline"
            aria-hidden="true"
          />
          <span>
            {BOARD_MENU.notBackedUp} ·{" "}
            <span className="is-kit has-font-semibold">
              {BOARD_MENU.exportSquad}
            </span>
          </span>
        </button>
      )}
      <button
        type="button"
        className="club-pill is-inline-flex is-align-center has-gap-2 has-radius-pill text-base has-font-semibold"
        aria-haspopup="dialog"
        onClick={() => act({ type: "openClub" })}
      >
        <Crest
          className="crest--sm"
          team={state.data.team}
          badge={state.data.badge}
        />
        {HEADER.club}
      </button>
      <BoardMenu />
    </div>,
    slot,
  );
}
