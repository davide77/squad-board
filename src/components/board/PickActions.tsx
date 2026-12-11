"use client";

import { useState, type Ref } from "react";
import { PICK, PICK_BAR, SAVED } from "@/constants/content/board";
import { GAFFER } from "@/constants/content/gaffer";
import {
  changedFromStrongest,
  matchUnderway,
  planName,
  squadChecks,
  where,
} from "@/lib/board/queries";
import { Button } from "../Button";
import { useBoard } from "./BoardProvider";
import { ConfirmBox } from "./ConfirmBox";
import { GafferAvatar, GafferBubble, useGafferReaction } from "./GafferLine";
import { Popover } from "./Popover";
import { SavedLineups } from "./SavedLineups";
import { SquadBar } from "./SquadSheet";
import { Icon } from "../Icon";

const MENU_HEADING =
  "has-font-headline text-xs tracking-caps uppercase is-dim has-mb-2";
const TOOLBAR_BUTTON =
  "button button--default is-inline-flex is-align-center has-gap-2 has-py-3 has-px-2 text-base has-radius-field";

/** The strongest side to save or go back to, and the saved plans under it, in a menu above the pitch. */
export function LineupsMenu() {
  const { state, act } = useBoard();
  const { data } = state;
  const [confirming, setConfirming] = useState(false);
  const plan = planName(data);
  const changed = changedFromStrongest(data);

  // During a match, going back to the strongest side undoes the changes made on the day, so it asks first.
  function backToStrongest(close: () => void) {
    if (data.preset && matchUnderway(data)) setConfirming(true);
    else {
      act({ type: "backToStrongest" });
      close();
    }
  }

  return (
    <Popover
      label={SAVED.button}
      triggerClassName={`${TOOLBAR_BUTTON} lineups-trigger`}
      trigger={
        <>
          {/* On a laptop the toolbar is as wide as the pitch, so the words alone have to do there: the
              longest shape name, Who covers and Reset still fit on one line beside them. */}
          <Icon name="saveLineup" size="button" className="is-md-hidden" />
          {SAVED.button}
          <Icon name="chevronDown" size="small" className="is-dim is-md-hidden" />
        </>
      }
    >
      {(close) => (
        <>
          <section>
            <h3 className={MENU_HEADING}>{PICK.strongestHeading(plan)}</h3>
            <p className="text-sm is-dim has-mb-3">
              {!data.preset
                ? PICK.planNone(plan)
                : changed
                  ? PICK.planChanged(plan)
                  : PICK.planSame(plan, data.preset.formation)}
            </p>
            <div className="is-flex has-gap-2">
              <Button
                className="is-flex-1"
                icon="saveLineup"
                onClick={() => act({ type: "setStrongest" })}
              >
                {PICK.saveStrongest}
              </Button>
              <Button
                className="is-flex-1"
                disabled={!data.preset || !changed}
                onClick={() => backToStrongest(close)}
              >
                {PICK.backToStrongest}
              </Button>
            </div>
            {confirming && (
              <ConfirmBox
                className="has-mt-3"
                text={GAFFER[data.voice].matchUnderway(plan)}
                yes={PICK.backConfirm}
                keep={PICK.keep}
                onYes={() => {
                  act({ type: "backToStrongest" });
                  setConfirming(false);
                  close();
                }}
                onKeep={() => setConfirming(false)}
              />
            )}
          </section>
          <section className="drawer__section has-pt-4">
            <h3 className={MENU_HEADING}>{SAVED.heading}</h3>
            <SavedLineups onSend={close} />
          </section>
        </>
      )}
    </Popover>
  );
}

type Confirming = "new" | "clear" | null;

/** New matchday and Clear the pitch, behind the start-over button at the end of the shape toolbar. Each asks first, in place. */
export function MoreMenu() {
  const { act } = useBoard();
  const [confirming, setConfirming] = useState<Confirming>(null);

  return (
    <Popover
      label={PICK.startOver}
      align="end"
      triggerClassName={`${TOOLBAR_BUTTON} is-justify-center`}
      triggerLabel={PICK.startOverLabel}
      trigger={
        <>
          <Icon name="startOver" size="button" />
          <span aria-hidden="true">{PICK.reset}</span>
        </>
      }
    >
      {(close) => (
        <section>
          <h3 className="has-font-headline has-font-bold text-sm tracking-caps uppercase is-out has-mb-3">
            {PICK.startOver}
          </h3>
          {confirming ? (
            <ConfirmBox
              text={
                confirming === "new"
                  ? PICK.newMatchdayText
                  : PICK.clearPitchText
              }
              yes={
                confirming === "new"
                  ? PICK.newMatchdayConfirm
                  : PICK.clearPitchConfirm
              }
              keep={PICK.keep}
              variant="out"
              onYes={() => {
                act(
                  confirming === "new"
                    ? { type: "newMatchday" }
                    : { type: "clearPitch" },
                );
                setConfirming(null);
                close();
              }}
              onKeep={() => setConfirming(null)}
            />
          ) : (
            <div className="is-flex is-flex-column has-gap-2">
              <Button
                variant="out"
                className="has-py-3 text-left"
                onClick={() => setConfirming("new")}
              >
                {PICK.newMatchday}
              </Button>
              <Button
                variant="out"
                className="has-py-3 text-left"
                onClick={() => setConfirming("clear")}
              >
                {PICK.clearPitch}
              </Button>
            </div>
          )}
        </section>
      )}
    </Popover>
  );
}

/** New matchday on its own, at the foot of Full time: once the result is sent, next week starts here. */
export function NewMatchday() {
  const { act } = useBoard();
  const [confirming, setConfirming] = useState(false);

  return (
    <section className="start-over has-mt-6 has-pt-5">
      {confirming ? (
        <ConfirmBox
          text={PICK.newMatchdayText}
          yes={PICK.newMatchdayConfirm}
          keep={PICK.keep}
          variant="out"
          onYes={() => {
            act({ type: "newMatchday" });
            setConfirming(false);
          }}
          onKeep={() => setConfirming(false)}
        />
      ) : (
        <Button
          variant="out"
          className="is-w-full has-py-3"
          onClick={() => setConfirming(true)}
        >
          {PICK.newMatchday}
        </Button>
      )}
    </section>
  );
}

/**
 * The foot of Pick the team: where the team stands, what is worth checking, and the two ways to send it.
 * The line-up picture goes to other coaches, the call-up to the parents. Matchday is the next tab along.
 */
interface PickBarProps {
  /** The board measures the bar, so the pinned pitch above it keeps clear. */
  readonly ref?: Ref<HTMLDivElement>;
  /** On a phone, the squad list is a sheet: whether it is open, and how to open it. */
  readonly squadOpen: boolean;
  readonly onOpenSquad: () => void;
}

export function PickBar({ ref, squadOpen, onOpenSquad }: PickBarProps) {
  const { state, act } = useBoard();
  const { data } = state;
  const onPitch = Object.keys(data.xi).length;
  const bench = data.players.filter(
    (p) => !p.out && where(data, p.id) === "bench",
  ).length;
  const out = data.players.filter((p) => p.out).length;
  const { flagged } = squadChecks(data);
  const reaction = useGafferReaction();

  return (
    <div
      ref={ref}
      data-foot
      data-floor
      className="pick-bar is-flex is-flex-wrap is-align-center is-justify-between has-gap-2 has-py-2"
      role="region"
      aria-label={PICK_BAR.label}
    >
      {/* On a phone the squad list waits in a sheet, opened from here. */}
      <div className="is-w-full is-md-hidden">
        <SquadBar open={squadOpen} onOpen={onOpenSquad} />
      </div>
      {/* The counts stay put, so this corner never swaps one thing for another. The Gaffer, reacting to what
          the coach just did, speaks up beside them and steps out once he goes quiet. On a phone the pitch
          needs the row: the counts are on the squad bar above, and the undo note says what changed. */}
      <div className="pick-bar__gaffer is-hidden is-md-flex is-align-center has-gap-4 is-min-w-0">
        <p className="is-flex is-flex-wrap is-align-center has-gap-3 text-base is-dim is-shrink-0">
          <span>{PICK_BAR.ready(onPitch, bench, out)}</span>
          {flagged > 0 && (
            <span className="pick-bar__check text-sm">
              {PICK_BAR.checks(flagged)}
            </span>
          )}
        </p>
        {reaction && (
          <span className="is-flex is-align-center is-min-w-0">
            <GafferAvatar />
            <GafferBubble key={reaction.id} text={reaction.text} oneLine />
          </span>
        )}
      </div>
      <div className="pick-bar__actions is-flex has-gap-2">
        <button
          type="button"
          className="button button--quiet is-inline-flex is-align-center is-justify-center has-gap-2 has-py-3 has-px-3 has-px-md-5 text-md has-radius-field is-shrink-0"
          aria-haspopup="dialog"
          aria-label={PICK_BAR.lineupPicture}
          onClick={() => act({ type: "openSharePlan", which: "board" })}
        >
          <Icon name="teamSheet" size="button" />
          {/* A phone has room for the words on two short lines beside the main button. */}
          <span className="pick-bar__coach is-inline-block text-left" aria-hidden="true">
            {PICK_BAR.lineupPicture}
          </span>
        </button>
        <Button
          variant="primary"
          icon="send"
          className="is-flex-1 has-py-3 has-px-5 text-md"
          aria-haspopup="dialog"
          onClick={() => act({ type: "openCallUp" })}
        >
          {PICK_BAR.sendCallUp}
        </Button>
      </div>
    </div>
  );
}
