import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OpenPlan } from "@/components/board/OpenPlan";
import { PageShell } from "@/components/landing/PageShell";
import { INCOMING_PLAN, PLAN_PAGE } from "@/constants/content/board";
import { FORMATS } from "@/constants/football";
import { planPath } from "@/constants/routes";
import { OG_IMAGE } from "@/constants/seo";
import { readPlanCode } from "@/lib/board/plan-link";
import { pageMetadata } from "@/lib/seo";

interface PlanPageProps {
  readonly params: Promise<{ code: string }>;
}

/** The plan in the address, or a 404 when the link was cut short or is not one of ours. */
async function arriving(params: PlanPageProps["params"]) {
  const { code } = await params;
  const incoming = await readPlanCode(code);
  if (!incoming) notFound();
  return { code, incoming };
}

// What WhatsApp shows under the preview picture (opengraph-image.tsx beside this file).
export async function generateMetadata({ params }: PlanPageProps): Promise<Metadata> {
  const { code, incoming } = await arriving(params);
  const { plan, team, format } = incoming;
  const from = INCOMING_PLAN.from(team || PLAN_PAGE.anotherCoach);
  const base = pageMetadata({
    title: PLAN_PAGE.title(plan.name, plan.formation),
    description: PLAN_PAGE.description(from, FORMATS[format].label, plan.note ?? ""),
    path: planPath(code),
  });
  // pageMetadata names the site's own card, which would win over the one beside this file.
  const image = { url: `${planPath(code)}${OG_IMAGE.path}`, width: OG_IMAGE.width, height: OG_IMAGE.height, alt: PLAN_PAGE.imageAlt };
  return {
    ...base,
    openGraph: { ...base.openGraph, images: [image] },
    twitter: { ...base.twitter, images: [image] },
    // One coach's plan, for one other coach. Nothing here for a search engine.
    robots: { index: false, follow: false },
  };
}

// A plan link lands here so its preview can show the plan. The page sends the coach straight on
// to the board, which offers to add the plan to their line-ups.
export default async function PlanPage({ params }: PlanPageProps) {
  const { code } = await arriving(params);
  return (
    <PageShell>
      <h1 className="text-5xl tracking-heading has-mb-6">{PLAN_PAGE.opening}</h1>
      <OpenPlan code={code} />
    </PageShell>
  );
}
