"use client";

import { HEADER } from "@/constants/content/board";
import { cx } from "../cx";
import { useBoard } from "./BoardProvider";
import { Crest } from "./Crest";

/**
 * Club settings in the board header, for the example team: its own sheet covers the site header, where the
 * real board keeps the button (BoardTopBar).
 */
interface ClubButtonProps {
  readonly className?: string;
}

export function ClubButton({ className }: ClubButtonProps) {
  const { state, act } = useBoard();
  return (
    <button
      type="button"
      className={cx(
        "club-pill is-align-center has-gap-2 has-radius-pill text-base has-font-semibold",
        className ?? "is-inline-flex",
      )}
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
  );
}
