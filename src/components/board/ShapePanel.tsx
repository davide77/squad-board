"use client";

import { useId } from "react";
import { SHAPE } from "@/constants/content/board";
import { CUSTOM_FORMATION, FORMATS } from "@/constants/football";
import { Button } from "../Button";
import { cx } from "../cx";
import { useBoard } from "./BoardProvider";
import { LineupsMenu, MoreMenu } from "./PickActions";
import { Pitch } from "./Pitch";


/**
 * The pitch for picking the team, with one row of controls above it: the shape, the line-ups, bench cover,
 * and starting over at the far end. The format lives in Club settings, and Send to a coach in the bar along
 * the foot, as "Line-up picture for coaches".
 */
export function ShapePanel() {
  const { state, act } = useBoard();
  const { data, ui } = state;
  const shapeId = useId();
  const isCustom = data.formation === CUSTOM_FORMATION;
  const shapes = [...FORMATS[data.format].shapes, CUSTOM_FORMATION];
  // Bench cover names who can step into each position, so with no positions set it has nothing to show.
  const anyPositions = data.players.some((p) => p.pos.length > 0);

  return (
    // No heading: the toolbar says what this is, and the bar along the foot counts who is on.
    <section aria-label={SHAPE.label} className="shape-panel" data-shape-panel>
      {/* One row. On a phone Start over sits on the pitch's right edge; on a laptop it follows the others. */}
      <div className="is-flex is-align-start has-gap-2 has-mb-3">
        <div className="shape-tools is-flex is-flex-wrap is-align-stretch has-gap-2 is-flex-1 is-min-w-0">
          <label htmlFor={shapeId} className="is-flex">
            <span className="sr-only">{SHAPE.formationLabel}</span>
            <select
              id={shapeId}
              className="formation-select has-font-headline has-font-semibold text-lg tracking-tag has-radius-field has-py-2"
              value={data.formation}
              onChange={(e) => act({ type: "setFormation", name: e.target.value })}
            >
              {shapes.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          {isCustom && (
            <>
              <Button className="has-py-3" icon="grip" on={ui.posMode} aria-pressed={ui.posMode} onClick={() => act({ type: "togglePosMode" })}>
                {ui.posMode ? SHAPE.doneMoving : SHAPE.movePositions}
              </Button>
              <Button variant="quiet" className="has-py-3" icon="undo" onClick={() => act({ type: "resetCustom" })}>
                {SHAPE.resetShape}
              </Button>
            </>
          )}
          <LineupsMenu />
          {/* On a phone the icon alone, named for a screen reader; aria-pressed says whether it is on, so
              the name stays the same either way. */}
          {anyPositions && (
            <Button
              variant="quiet"
              className="cover-toggle has-py-3"
              icon="bench"
              aria-pressed={data.showCover}
              aria-label={SHAPE.cover}
              onClick={() => act({ type: "toggleCover" })}
            >
              <span className="is-hidden is-md-inline">{SHAPE.cover}</span>
            </Button>
          )}
        </div>
        <MoreMenu />
      </div>

      <Pitch />
      {/* The pitch leaves room for this line on a laptop (usePitchRoom). On a phone the bar along the foot
          would cover it, so the bench icon under each player carries bench cover there; only the moving
          positions hint, which the coach needs, shows on a phone. A short laptop screen drops the other
          hints too, so the whole pitch fits above the bar. */}
      <p className={cx("text-sm is-dim has-mt-3", !ui.posMode && "shape-panel__hint is-hidden is-md-block")} data-below-pitch>
        {ui.posMode ? SHAPE.moveHint : anyPositions && data.showCover ? SHAPE.coverHint : SHAPE.hint}
      </p>
    </section>
  );
}
