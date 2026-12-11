"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { BoardStep } from "@/lib/board/types";
import { cx } from "../cx";
import { CLUB, SHAPE } from "@/constants/content/board";
import { BOARD_CONFIG, PHONE_QUERY } from "@/constants/config";
import { kitColours } from "@/lib/board/kit";
import { useMediaQuery, usePitchRoom, useStickyTop } from "@/lib/hooks";
import { BoardHeader } from "./BoardHeader";
import { useBoard } from "./BoardProvider";
import { BoardTopBar } from "./BoardTopBar";
import { ClubSheet } from "./ClubSheet";
import { ExampleBanner } from "./ExampleBanner";
import { KeepSafe } from "./KeepSafe";
import { GafferLine } from "./GafferLine";
import { BenchRest, Picker } from "./Picker";
import { PlayerDrawer } from "./PlayerDrawer";
import { UndoBar } from "./UndoBar";
import { ShapePanel } from "./ShapePanel";
import { TeamsSheet } from "./TeamsSheet";
import { FullActions, FullKinds, FullPreview } from "./Full";
import { CallUpSheet } from "./CallUpSheet";
import { SharePlanSheet } from "./SharePlanSheet";
import { NewMatchday, PickBar } from "./PickActions";
import {
  BenchTray,
  ChangeBar,
  MatchBench,
  MatchClockCard,
  MatchLog,
} from "./Matchday";
import { Pitch, PITCH_ID } from "./Pitch";
import { SquadPanel } from "./SquadPanel";
import { SquadSheet } from "./SquadSheet";
import { STEP_PANEL_ID, stepTabId } from "./StepTabs";
import { Toast } from "./Toast";
import { useBoardDrag } from "./useBoardDrag";

interface BoardViewProps {
  /** Shown above the board in place of the usual banner. The example sheet puts its own bar here. */
  readonly top?: ReactNode;
}

interface StepColumns {
  readonly left?: ReactNode;
  readonly centre: ReactNode;
  readonly right?: ReactNode;
}

/**
 * What each step shows, and where. Left is the list the coach works from, centre the pitch,
 * right what comes next. A phone stacks them with the centre first. Pick the team has no right
 * column: its way on is the bar along the foot, and the call-up is a sheet.
 */
const STEP_COLUMNS: Readonly<Record<BoardStep, StepColumns>> = {
  pick: {
    left: <SquadPanel />,
    // Only the pitch, so it fits the screen and stays pinned. The bench and the rest of the squad are
    // groups in the squad list, which take a player dragged off the pitch.
    centre: <ShapePanel />,
  },
  match: {
    left: <MatchBench />,
    centre: (
      <>
        <MatchClockCard />
        <Pitch />
        <ChangeBar />
        <BenchTray />
      </>
    ),
    right: <MatchLog />,
  },
  full: {
    left: <FullKinds />,
    centre: <FullPreview />,
    right: (
      <>
        <FullActions />
        <NewMatchday />
      </>
    ),
  },
};

/** A loaded board, for whichever BoardProvider it sits in. */
export function BoardView({ top }: BoardViewProps) {
  const { state, sandbox } = useBoard();
  const rootRef = useRef<HTMLDivElement>(null);
  const { onPointerDown, onClickCapture } = useBoardDrag(rootRef);
  const { step } = state.ui;
  // On a phone the pitch has Pick the team to itself, and the squad list is a sheet from the bar along the foot.
  const phone = useMediaQuery(PHONE_QUERY);
  const [squadOpen, setSquadOpen] = useState(false);
  const squadInSheet = phone && step === "pick";
  const columns = squadInSheet
    ? { ...STEP_COLUMNS.pick, left: undefined }
    : STEP_COLUMNS[step];
  // The pitch column pins while the lists beside it scroll with the page, clear of the bar along the foot.
  const centreRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  useStickyTop(centreRef, barRef, BOARD_CONFIG.stickyGapPx, step);
  // Pick the team sizes its pitch to show whole when the board opens, above the bar along the foot.
  usePitchRoom(rootRef, barRef, BOARD_CONFIG.stickyGapPx, BOARD_CONFIG.pitchShortPx, step === "pick");

  // Each step remembers where the coach was in it. Back on Pick the team from Matchday, the squad list
  // is where they left it. A step not visited yet starts at the top of the board, not wherever the last
  // one was scrolled to. Inside the example sheet the sheet scrolls, not the page.
  const shownStep = useRef(step);
  const scrolled = useRef<Partial<Record<BoardStep, number>>>({});
  useEffect(() => {
    const scroller =
      rootRef.current?.closest<HTMLElement>("[data-scroller]") ?? null;
    const target = scroller ?? window;
    // Kept as the coach scrolls, because by the time the step changes the new one may already have
    // pulled the page shorter.
    const keep = () => {
      scrolled.current[shownStep.current] = scroller
        ? scroller.scrollTop
        : window.scrollY;
    };
    target.addEventListener("scroll", keep, { passive: true });
    return () => target.removeEventListener("scroll", keep);
  }, []);
  // Before paint, so the new step never shows at the old one's place first. Skipped on the first render,
  // so opening the board never jumps.
  useLayoutEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    const back = scrolled.current[step];
    if (back === undefined) {
      rootRef.current?.scrollIntoView({ block: "start" });
      return;
    }
    const scroller = rootRef.current?.closest<HTMLElement>("[data-scroller]");
    if (scroller) scroller.scrollTo({ top: back });
    else window.scrollTo({ top: back });
  }, [step]);

  return (
    <div
      ref={rootRef}
      className="board board--steps container-lg has-pt-4"
      style={kitColours(state.data.colour)}
      onPointerDown={onPointerDown}
      onClickCapture={onClickCapture}
    >
      {/* Full time has no pitch, so nothing to skip to. */}
      {step !== "full" && (
        <a href={`#${PITCH_ID}`} className="skip-link">
          {SHAPE.skipToPitch}
        </a>
      )}
      {/* On a phone, Pick the team gives its screen to the pitch: the keep-safe cards wait for Matchday or Full time. */}
      {top ??
        (state.data.example ? (
          <ExampleBanner />
        ) : (
          !squadInSheet && <KeepSafe />
        ))}
      <BoardHeader />
      <div
        id={STEP_PANEL_ID}
        role="tabpanel"
        aria-labelledby={stepTabId(step)}
        data-step
        className={cx(
          "board-step",
          `board-step--${step}`,
          !columns.left && "board-step--no-left",
          !columns.right && "board-step--no-right",
        )}
      >
        {columns.left && <div className="board-step__left">{columns.left}</div>}
        <div ref={centreRef} className="board-step__centre" data-centre>
          {/* On Pick the team the Gaffer speaks from the bar along the foot, beside the buttons. */}
          {step !== "pick" && <GafferLine />}
          {columns.centre}
        </div>
        {columns.right && (
          <div className="board-step__right">{columns.right}</div>
        )}
      </div>
      {/* Pinned along the foot while the coach picks: where the team stands, and the two ways on. */}
      {step === "pick" && (
        <PickBar
          ref={barRef}
          squadOpen={squadOpen}
          onOpenSquad={() => setSquadOpen(true)}
        />
      )}
      {/* The board lives in this browser. When it cannot be saved here, say so: nothing else would. */}
      {!state.ui.storageOK && (
        <p className="has-mt-5 text-sm is-out">{CLUB.noStorage}</p>
      )}
      {!sandbox && <BoardTopBar />}
      <Picker />
      {step === "pick" && <BenchRest />}
      {squadInSheet && (
        <SquadSheet open={squadOpen} onClose={() => setSquadOpen(false)} />
      )}
      <ClubSheet />
      {!sandbox && <TeamsSheet />}
      <CallUpSheet />
      <SharePlanSheet />
      <PlayerDrawer />
      <UndoBar />
      <Toast />
    </div>
  );
}
