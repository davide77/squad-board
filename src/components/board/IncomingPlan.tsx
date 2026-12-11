"use client";

import { useEffect, useState } from "react";
import { ANALYTICS_EVENTS } from "@/constants/config";
import { INCOMING_PLAN } from "@/constants/content/board";
import { GAFFER } from "@/constants/content/gaffer";
import { FORMATS } from "@/constants/football";
import { trackBoard } from "@/lib/analytics";
import { readPlanCode, readPlanParam, type IncomingPlan as Arriving } from "@/lib/board/plan-link";
import { fitsFormat } from "@/lib/board/queries";
import { Button } from "../Button";
import { useBoard } from "./BoardProvider";

/**
 * Opens a plan sent by another coach: /board#plan=..., where a /plan/<code> link sends the coach. It never touches the squad. It asks before adding
 * the plan to Line-ups. On a board with no squad yet it waits, and asks once the squad is in.
 */
export function IncomingPlan() {
  const { state, act } = useBoard();
  const { data } = state;
  // The address is tidied once it is read, so a reload does not bring the plan in twice.
  const [code, setCode] = useState<string | null>(() => readPlanParam(window.location.hash));
  const [arriving, setArriving] = useState<Arriving | null>(null);
  const ready = data.players.length > 0 && !data.example;
  const say = GAFFER[data.voice];

  // A link opened in a tab already on the board changes only the #, which does not reload the page.
  useEffect(() => {
    const onHash = () => {
      const next = readPlanParam(window.location.hash);
      if (next) setCode(next);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (!code) return;
    const url = new URL(window.location.href);
    url.hash = "";
    window.history.replaceState(null, "", url);
    let cancelled = false;
    void readPlanCode(code).then((plan) => {
      if (cancelled) return;
      if (!plan) act({ type: "notify", text: say.linkBroken });
      else setArriving(plan);
    });
    return () => {
      cancelled = true;
    };
    // Runs once for the code in the address.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  function add(plan: Arriving) {
    act({ type: "importPlan", plan: plan.plan });
    trackBoard(ANALYTICS_EVENTS.planAdded, data);
    setArriving(null);
  }

  if (!arriving) return null;

  const fits = fitsFormat(arriving.plan, data);
  const madeFor = FORMATS[arriving.format].label;

  if (!ready) {
    return (
      <div className="container has-pt-4">
        <p role="status" className="bg-board-2 text-base leading-snug has-p-4 has-radius-field">
          {INCOMING_PLAN.waiting(arriving.plan.name)}
        </p>
      </div>
    );
  }

  return (
    <div className="container has-pt-4">
      <section role="alert" className="bg-board-2 is-flex is-flex-column has-gap-3 has-p-4 has-radius-field">
        <p className="has-font-headline text-xs tracking-caps uppercase is-dim">
          {arriving.team ? INCOMING_PLAN.from(arriving.team) : INCOMING_PLAN.heading}
        </p>
        <div className="is-flex is-align-baseline is-justify-between has-gap-3">
          <h2 className="text-2xl is-truncate">{arriving.plan.name}</h2>
          <span className="has-font-headline has-font-bold text-2xl is-kit is-shrink-0">{arriving.plan.formation}</span>
        </div>
        <p className="text-sm is-dim">
          {fits ? INCOMING_PLAN.fits(madeFor) : INCOMING_PLAN.wrongFormat(madeFor, FORMATS[data.format].label)}
        </p>
        {arriving.plan.note && <p className="bg-board text-base leading-snug has-py-2 has-px-3 has-radius-sm">{arriving.plan.note}</p>}
        {fits && <p className="text-base is-dim leading-snug">{INCOMING_PLAN.body}</p>}
        <div className="is-flex has-gap-2">
          {fits && (
            <Button variant="primary" className="is-flex-1 has-py-3" onClick={() => add(arriving)}>
              {INCOMING_PLAN.add}
            </Button>
          )}
          <Button className="is-flex-1 has-py-3" onClick={() => setArriving(null)}>
            {fits ? INCOMING_PLAN.notNow : INCOMING_PLAN.ok}
          </Button>
        </div>
      </section>
    </div>
  );
}
