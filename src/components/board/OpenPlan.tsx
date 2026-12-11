"use client";

import { useEffect } from "react";
import { PLAN_PAGE } from "@/constants/content/board";
import { boardWithPlan } from "@/lib/board/plan-link";

interface OpenPlanProps {
  readonly code: string;
}

/**
 * Takes the coach from a plan link on to the board, with the plan in the # where the board reads it.
 * The link stays as a way through if the page does not move on by itself.
 */
export function OpenPlan({ code }: OpenPlanProps) {
  const href = boardWithPlan(code);
  useEffect(() => {
    window.location.replace(href);
  }, [href]);

  return (
    <a
      href={href}
      className="button button--primary is-inline-flex is-align-center has-py-4 has-px-6 text-lg has-radius-field has-font-bold"
    >
      {PLAN_PAGE.open}
    </a>
  );
}
