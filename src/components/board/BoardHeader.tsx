"use client";

import { useId } from "react";
import { HEADER } from "@/constants/content/board";
import { matchSummary } from "@/lib/board/message";
import { started } from "@/lib/board/queries";
import { Icon } from "../Icon";
import { useBoard } from "./BoardProvider";
import { BoardMenu } from "./BoardTopBar";
import { ClubButton } from "./ClubButton";
import { Crest } from "./Crest";
import { MatchClock } from "./MatchClock";
import { TEAM_NAME_MARK } from "./NameFirst";
import { StepTabs } from "./StepTabs";

export function BoardHeader() {
  const { state, act, sandbox } = useBoard();
  const teamId = useId();
  // This week's match on one line. A tap opens Send call-up, where it is filled in beside the message it heads.
  // The age group and format are not repeated here: they live in Club settings.
  const summary = matchSummary(state.data);

  return (
    <header className="board-header is-flex is-flex-wrap is-align-end is-justify-between has-gap-3 has-mb-3 has-pb-2">
      <div className="board-header__ident is-min-w-0">
        <div className="is-flex is-align-center has-gap-3">
          <Crest team={state.data.team} badge={state.data.badge} />
          <div className="is-flex-1 is-min-w-0">
            <label htmlFor={teamId} className="sr-only">
              {HEADER.teamLabel}
            </label>
            <input
              id={teamId}
              {...TEAM_NAME_MARK}
              className="board-header__team is-w-full has-font-headline has-font-bold leading-tight tracking-number is-chalk"
              placeholder={HEADER.teamPlaceholder}
              autoComplete="off"
              value={state.data.team}
              onChange={(e) => act({ type: "setTeam", value: e.target.value })}
            />
          </div>
          {/* On a phone the site header gives the board its room, so the menu sits at the end of the name row. */}
          <BoardMenu phone className="is-md-hidden is-shrink-0" />
        </div>
        <div className="is-flex is-align-center has-gap-3 has-mt-1">
          {/* The whole line is the button, with a pencil, so it reads as the way in to the match details and the call-up. */}
          <button
            type="button"
            className="board-header__match is-flex is-align-center has-gap-2 is-min-w-0 text-left text-md hit-area"
            aria-haspopup="dialog"
            aria-label={summary ? HEADER.matchLabel(summary) : HEADER.addMatch}
            onClick={() => act({ type: "openCallUp" })}
          >
            <span
              className={
                summary
                  ? "is-min-w-0 is-truncate is-dim"
                  : "is-min-w-0 is-truncate is-kit has-font-semibold"
              }
            >
              {summary || HEADER.addMatch}
            </span>
            <Icon
              name={summary ? "edit" : "add"}
              size="small"
              className="is-shrink-0 is-dim"
            />
          </button>
          {/* The example team's sheet covers the site header, so on a laptop it keeps Club settings here.
              On a phone Club settings is in the menu, so the match line keeps the row. */}
          {sandbox && (
            <ClubButton className="is-hidden is-md-inline-flex is-shrink-0" />
          )}
        </div>
      </div>
      <div className="board-header__steps" data-floor>
        <StepTabs />
      </div>
      {/* On Matchday the big clock takes over. Before kick-off, Start the match is the one way to start it. */}
      {state.ui.step !== "match" &&
        (state.ui.step !== "pick" || started(state.data)) && <MatchClock />}
    </header>
  );
}
