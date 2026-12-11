"use client";

import { HEADER } from "@/constants/content/board";
import { useBoard } from "./BoardProvider";
import { Crest } from "./Crest";

/**
 * Club settings in the board header, for the example team: its own sheet covers the site header, where the
 * real board keeps the button (BoardTopBar).
 */
export function ClubButton() {
  const { state, act } = useBoard();
  return (
    <button
      type="button"
      className="club-pill is-inline-flex is-align-center has-gap-2 has-radius-pill text-base has-font-semibold"
      aria-haspopup="dialog"
      onClick={() => act({ type: "openClub" })}
    >
      <Crest className="crest--sm" team={state.data.team} badge={state.data.badge} />
      {HEADER.club}
    </button>
  );
}
