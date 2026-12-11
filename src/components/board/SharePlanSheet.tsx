"use client";

import { useEffect, useId, useState } from "react";
import { ANALYTICS_EVENTS, MESSAGE_CONFIG, PLAN_LINK_CONFIG, SENT_HOW } from "@/constants/config";
import { CLUB, PLAN_LABELS, SAVED, SHARE_PLAN, SHEET, type PlanLabels } from "@/constants/content/board";
import { GAFFER } from "@/constants/content/gaffer";
import { trackSend } from "@/lib/analytics";
import { copyPicture, copyText } from "@/lib/clipboard";
import { downloadBlob } from "@/lib/board/files";
import { useIsTouch } from "@/lib/hooks";
import { teamSlug } from "@/lib/board/names";
import { planPicture, sharePicture } from "@/lib/board/picture";
import { planCaption } from "@/lib/board/plan-link";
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

/** The plan picture, drawn: the file to send and an address the sheet can show it at. */
interface Picture {
  readonly blob: Blob;
  readonly url: string;
}

/**
 * The plan picture, drawn ahead of the tap so the share sheet opens straight away, as a phone only lets
 * a page share right after a tap. Nothing is drawn while the sheet is shut.
 */
function usePicture(d: BoardData, c: Choices | null): Picture | null {
  return useSettled(
    c ? `${c.which}|${c.labels}|${c.note}|${d.updatedAt}` : "",
    c ? () => planPicture(d, c).then((blob) => ({ blob, url: URL.createObjectURL(blob) })) : null,
    (p) => URL.revokeObjectURL(p.url),
  );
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
 * Send on WhatsApp and Copy. On a phone, Send hands the plan picture to the share sheet with a short line
 * under it. On a laptop, whose share sheet has no WhatsApp, it copies the picture and opens WhatsApp with
 * the line typed in, ready to paste. Copy puts the picture and the line on the clipboard.
 */
function SendButtons({ choices, picture }: { readonly choices: Choices; readonly picture: Picture | null }) {
  const { state, act } = useBoard();
  const { data } = state;
  const say = GAFFER[data.voice];
  const touch = useIsTouch();
  const caption = planCaption(data, choices.plan);
  const fileName = teamSlug(`${data.team} ${choices.plan.name}`, CLUB.fileFallback) + SHARE_PLAN.fileSuffix;

  /** The picture as a download, with the line copied, where the clipboard will not take a picture. */
  function saveInstead(blob: Blob) {
    downloadBlob(blob, fileName);
    void copyText(caption);
    trackSend(ANALYTICS_EVENTS.planShared, data, SENT_HOW.downloaded);
    act({ type: "notify", text: say.planPictureSaved });
  }

  async function copy() {
    if (!picture) {
      const ok = await copyText(caption);
      act({ type: "notify", text: ok ? say.copied : say.copyFailed });
      return;
    }
    const ok = await copyPicture(picture.blob, caption);
    if (!ok) return saveInstead(picture.blob);
    trackSend(ANALYTICS_EVENTS.planShared, data, SENT_HOW.copy);
    act({ type: "notify", text: say.planCopied });
  }

  async function share() {
    if (!picture) return;
    // The line goes to the clipboard as well, since some phones drop the text that comes with a picture.
    // Not waited for: the share sheet has to open while the tap still counts.
    void copyText(caption);
    try {
      const result = await sharePicture(picture.blob, fileName, choices.plan.name || SHEET.fallbackTitle, caption);
      if (result === "cancelled") return;
      trackSend(ANALYTICS_EVENTS.planShared, data, result === "downloaded" ? SENT_HOW.downloaded : SENT_HOW.shared);
      if (result === "downloaded") act({ type: "notify", text: say.planPictureSaved });
    } catch {
      act({ type: "notify", text: say.pictureFailed });
    }
  }

  // On a laptop the link opens WhatsApp itself; the click copies the picture while the page still has focus.
  // Only the picture: the line is already typed in, so a paste must not bring it in again.
  async function copyForWhatsApp() {
    if (!picture) return;
    const ok = await copyPicture(picture.blob);
    if (!ok) return saveInstead(picture.blob);
    trackSend(ANALYTICS_EVENTS.planShared, data, SENT_HOW.whatsapp);
    act({ type: "notify", text: say.planPaste });
  }

  const sendClass = "is-flex-1 has-py-3 text-md";
  return (
    <div className="is-flex is-flex-column has-gap-2">
      <div className="is-flex has-gap-2">
        {!picture ? (
          <Button variant="primary" className={sendClass} disabled aria-busy>
            {SHARE_PLAN.making}
          </Button>
        ) : touch ? (
          <Button variant="primary" icon="send" className={sendClass} onClick={share}>
            {SHARE_PLAN.whatsapp}
          </Button>
        ) : (
          <a
            href={MESSAGE_CONFIG.whatsappUrl + encodeURIComponent(caption)}
            target="_blank"
            rel="noopener"
            onClick={copyForWhatsApp}
            className="button button--primary is-flex is-flex-1 is-align-center is-justify-center has-gap-2 has-py-3 text-md has-radius-field has-font-bold"
          >
            <Icon name="send" size="button" />
            {SHARE_PLAN.whatsapp}
          </a>
        )}
        <Button className="has-py-3 has-px-5" icon="copy" onClick={copy}>
          {SHARE_PLAN.copy}
        </Button>
      </div>
      <p className="text-sm is-dim">{touch ? SHARE_PLAN.captionHint : SHARE_PLAN.pasteHint}</p>
    </div>
  );
}

/** Send to a coach: a plan as a picture with a short line under it. For a coach, never the parents. */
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
  const picture = usePicture(data, choices);

  return (
    <SideSheet
      open={choices !== null}
      onClose={() => act({ type: "closeSharePlan" })}
      title={SHARE_PLAN.heading}
      hint={plan ? SHARE_PLAN.hint(plan.name) : undefined}
      closeLabel={SHARE_PLAN.close}
      foot={choices && <SendButtons choices={choices} picture={picture} />}
    >
      {choices && <Fields choices={choices} preview={picture?.url ?? null} onLabels={setLabels} onNote={setNote} />}
    </SideSheet>
  );
}
