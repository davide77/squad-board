"use client";

import { useEffect, useId, useState } from "react";
import { ANALYTICS_EVENTS, MESSAGE_CONFIG, PLAN_LINK_CONFIG, SENT_HOW } from "@/constants/config";
import { CLUB, PLAN_LABELS, SAVED, SHARE_PLAN, SHEET, type PlanLabels } from "@/constants/content/board";
import { GAFFER } from "@/constants/content/gaffer";
import { trackSend } from "@/lib/analytics";
import { copyText } from "@/lib/clipboard";
import { canHandOff } from "@/lib/board/handoff";
import { teamSlug } from "@/lib/board/names";
import { planPicture, sharePicture } from "@/lib/board/picture";
import { sendPlanBadge } from "@/lib/board/plan-badge";
import { planLink, planMessage } from "@/lib/board/plan-link";
import { captureLineup } from "@/lib/board/queries";
import type { BoardData, NamedLineup } from "@/lib/board/types";
import { Button } from "../Button";
import { Icon } from "../Icon";
import { useBoard } from "./BoardProvider";
import { SideSheet } from "./SideSheet";

const SECTION_HEADING = "has-font-headline text-xs tracking-caps uppercase is-dim has-mb-2";

type Which = number | "board";

/** The plan the sheet is sending: a saved line-up, or what is on the pitch now. */
function planFor(d: BoardData, which: Which | null): NamedLineup | null {
  if (which === null) return null;
  if (which === "board") return { ...captureLineup(d), name: SAVED.defaultName(d.formation) };
  return d.lineups[which] ?? null;
}

/**
 * Runs `make` a moment after its inputs settle, and keeps the result with the key it was made for, so a
 * stale result never shows. Used for the preview picture and for the link, which both take a moment.
 */
function useSettled<T>(key: string, make: (() => Promise<T>) | null, release?: (value: T) => void): T | null {
  const [made, setMade] = useState<{ readonly key: string; readonly value: T } | null>(null);
  useEffect(() => {
    if (!make) return;
    let live = true;
    let value: T | null = null;
    const timer = setTimeout(() => {
      make()
        .then((v) => {
          value = v;
          if (live) setMade({ key, value: v });
          else release?.(v);
        })
        .catch(() => {});
    }, PLAN_LINK_CONFIG.previewDelayMs);
    return () => {
      live = false;
      clearTimeout(timer);
      if (value !== null) release?.(value);
    };
    // `make` and `release` are rebuilt every render; the key says when the result would change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return made?.key === key ? made.value : null;
}

interface Choices {
  readonly which: Which;
  readonly plan: NamedLineup;
  readonly labels: PlanLabels;
  readonly note: string;
}

/** The plan picture as an image the sheet can show. Nothing is drawn while the sheet is shut. */
function usePreview(d: BoardData, c: Choices | null): string | null {
  return useSettled(
    c ? `${c.which}|${c.labels}|${c.note}|${d.updatedAt}` : "",
    c ? () => planPicture(d, c).then((blob) => URL.createObjectURL(blob)) : null,
    (url) => URL.revokeObjectURL(url),
  );
}

/**
 * The plan link, ready before the coach taps, so WhatsApp opens straight from the tap. With a badge on
 * the board, a copy goes to the server first so the preview can show it; the link waits for that.
 */
function useLink(d: BoardData, c: Choices | null): string | null {
  const sending = Boolean(c && d.badge && canHandOff());
  const sent = useSettled(sending ? d.badge : "", sending ? () => sendPlanBadge(d.badge) : null);
  const badge = d.badge ? sent : "";
  const make = c && canHandOff() && badge !== null ? () => planLink(d, c.plan, c.note, window.location.origin, badge) : null;
  return useSettled(c && badge !== null ? `${c.which}|${c.note}|${d.updatedAt}|${badge}` : "", make);
}

/** The preview, what goes on the markers and the note. */
function Fields({ choices, preview, onLabels, onNote }: {
  readonly choices: Choices;
  readonly preview: string | null;
  readonly onLabels: (l: PlanLabels) => void;
  readonly onNote: (n: string) => void;
}) {
  const labelsId = useId();
  const noteId = useId();
  const hint = PLAN_LABELS.find((o) => o.key === choices.labels)?.hint;

  return (
    <>
      <div className="send-preview is-flex is-justify-center">
        {preview ? (
          // A blob URL from the canvas: next/image cannot optimise it, and there is nothing to optimise.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={SHARE_PLAN.previewAlt} className="send-preview__picture is-block is-w-full has-radius-sheet" />
        ) : (
          <p className="send-preview__picture send-preview__picture--making is-flex is-align-center is-justify-center has-radius-sheet text-base is-dim">
            {SHARE_PLAN.making}
          </p>
        )}
      </div>

      <div>
        <p id={labelsId} className={SECTION_HEADING}>
          {SHARE_PLAN.labelsHeading}
        </p>
        <div role="group" aria-labelledby={labelsId} className="plan-labels is-grid has-gap-2">
          {PLAN_LABELS.map((o) => (
            <button
              key={o.key}
              type="button"
              aria-pressed={choices.labels === o.key}
              className="choice has-radius-field has-font-semibold text-base"
              onClick={() => onLabels(o.key)}
            >
              {o.label}
            </button>
          ))}
        </div>
        {hint && <p className="text-sm is-dim has-mt-2">{hint}</p>}
      </div>

      <div>
        <label htmlFor={noteId} className={`is-block ${SECTION_HEADING}`}>
          {SHARE_PLAN.noteLabel}
        </label>
        <input
          id={noteId}
          className="field is-w-full has-radius-field has-py-3 has-px-3 text-md"
          value={choices.note}
          maxLength={PLAN_LINK_CONFIG.noteMax}
          placeholder={SHARE_PLAN.notePlaceholder}
          onChange={(e) => onNote(e.target.value)}
        />
      </div>
    </>
  );
}

/**
 * Send on WhatsApp and Copy, as on the call-up: the plan as a message with its link. The picture goes
 * through the phone's share sheet below them, since a link into WhatsApp can carry text only.
 */
function SendButtons({ choices, link }: { readonly choices: Choices; readonly link: string | null }) {
  const { state, act } = useBoard();
  const { data } = state;
  const say = GAFFER[data.voice];
  const [making, setMaking] = useState(false);
  const message = link ? planMessage(data, choices.plan, choices.note, link) : null;

  async function copy() {
    if (!message) return;
    const ok = await copyText(message);
    if (ok) trackSend(ANALYTICS_EVENTS.planLinkShared, data, SENT_HOW.copy);
    act({ type: "notify", text: ok ? say.copied : say.copyFailed });
  }

  async function sharePic() {
    setMaking(true);
    try {
      const blob = await planPicture(data, choices);
      const file = teamSlug(`${data.team} ${choices.plan.name}`, CLUB.fileFallback) + SHARE_PLAN.fileSuffix;
      const result = await sharePicture(blob, file, choices.plan.name || SHEET.fallbackTitle);
      if (result !== "cancelled") {
        trackSend(ANALYTICS_EVENTS.planShared, data, result === "downloaded" ? SENT_HOW.downloaded : SENT_HOW.shared);
      }
      if (result === "downloaded") act({ type: "notify", text: say.planPictureSaved });
    } catch {
      act({ type: "notify", text: say.pictureFailed });
    } finally {
      setMaking(false);
    }
  }

  return (
    <div className="is-flex is-flex-column has-gap-2">
      {canHandOff() ? (
        <>
          <div className="is-flex has-gap-2">
            {message ? (
              <a
                href={MESSAGE_CONFIG.whatsappUrl + encodeURIComponent(message)}
                target="_blank"
                rel="noopener"
                onClick={() => trackSend(ANALYTICS_EVENTS.planLinkShared, data, SENT_HOW.whatsapp)}
                className="button button--primary is-flex is-flex-1 is-align-center is-justify-center has-gap-2 has-py-3 text-md has-radius-field has-font-bold"
              >
                <Icon name="send" size="button" />
                {SHARE_PLAN.whatsapp}
              </a>
            ) : (
              <Button variant="primary" className="is-flex-1 has-py-3 text-md" disabled aria-busy>
                {SHARE_PLAN.makingLink}
              </Button>
            )}
            <Button className="has-py-3 has-px-5" icon="copy" disabled={!message} onClick={copy}>
              {SHARE_PLAN.copy}
            </Button>
          </div>
          <p className="text-sm is-dim">{SHARE_PLAN.linkHint}</p>
        </>
      ) : (
        <p className="text-sm is-dim">{SHARE_PLAN.unsupported}</p>
      )}
      <Button icon="exportFile" className="has-py-3" onClick={sharePic} disabled={making} aria-busy={making}>
        {SHARE_PLAN.share}
      </Button>
    </div>
  );
}

/** Send to a coach: a plan as a WhatsApp message with its link, or as a picture. For a coach, never the parents. */
export function SharePlanSheet() {
  const { state, act } = useBoard();
  const { data } = state;
  const which = state.ui.sharePlan;
  const plan = planFor(data, which);
  const [labels, setLabels] = useState<PlanLabels>("roles");
  const [note, setNote] = useState("");
  // The choices start fresh for each plan the sheet opens on, with the plan's own note if it came with one.
  const [openedFor, setOpenedFor] = useState<Which | null>(null);
  if (which !== openedFor) {
    setOpenedFor(which);
    setLabels("roles");
    setNote(plan?.note ?? "");
  }

  const choices: Choices | null = plan && which !== null ? { which, plan, labels, note } : null;
  const preview = usePreview(data, choices);
  const link = useLink(data, choices);

  return (
    <SideSheet
      open={choices !== null}
      onClose={() => act({ type: "closeSharePlan" })}
      title={SHARE_PLAN.heading}
      hint={plan ? SHARE_PLAN.hint(plan.name) : undefined}
      closeLabel={SHARE_PLAN.close}
      foot={choices && <SendButtons choices={choices} link={link} />}
    >
      {choices && <Fields choices={choices} preview={preview} onLabels={setLabels} onNote={setNote} />}
    </SideSheet>
  );
}
