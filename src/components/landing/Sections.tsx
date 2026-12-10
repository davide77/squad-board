import Link from "next/link";
import { FOOTER_SIGN_IN } from "@/constants/content/account";
import { FAQ, PRIVATE_MORE, PRIVATE_ROWS, PROBLEM_SECTION } from "@/constants/content/landing";
import { FORMAT_PAGES } from "@/constants/content/formats";
import { GUIDES, GUIDE_PAGE } from "@/constants/content/guides";
import { FOOTER_LINKS, FOUNDING_CLUB_OFFER, MAKER } from "@/constants/content/pages";
import { FOUNDING_CLUB } from "@/constants/config";
import { FORMATS } from "@/constants/football";
import { ROUTES, formatPagePath, guidePath } from "@/constants/routes";
import { SITE, SOCIAL } from "@/constants/site";
import { InstagramIcon } from "../InstagramIcon";
import { ClubWaitlist } from "./ClubWaitlist";
import { VoiceCta, VoiceText } from "./VoiceText";

/** The week before the board, between the story and the demo, so a coach has a reason to scroll on. */
export function ProblemSection() {
  return (
    <section id="week" className="landing-section">
      <div className="container landing-split is-grid has-gap-8 landing-section__pad">
        <h2 className="landing-display landing-display--section">{PROBLEM_SECTION.heading}</h2>
        <ul className="landing-rows is-flex is-flex-column">
          {PROBLEM_SECTION.rows.map((r) => (
            <li key={r.title} className="is-flex is-flex-column has-gap-1 has-py-4">
              <span className="has-font-semibold text-lg">{r.title}</span>
              <span className="text-md is-dim">{r.body}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function PrivateSection() {
  return (
    <section id="private" className="landing-section">
      <div className="container landing-split is-grid has-gap-8 landing-section__pad">
        <h2 className="landing-display landing-display--section">
          <VoiceText k="privH" />
        </h2>
        <div>
          <ul className="landing-rows is-flex is-flex-column">
            {PRIVATE_ROWS.map((r) => (
              <li key={r.title} className="is-flex is-flex-column has-gap-1 has-py-4">
                <span className="has-font-semibold text-lg">{r.title}</span>
                <span className="text-md is-dim">{r.body}</span>
              </li>
            ))}
          </ul>
          <Link href={ROUTES.privacy} className="hit-area is-inline-block has-mt-4 text-md has-font-semibold is-kit">
            {PRIVATE_MORE}
          </Link>
        </div>
      </div>
    </section>
  );
}

/** The questions, each a native details element: open and close with a tap, readable with no script. */
export function FaqSection() {
  return (
    <section id="faq" className="landing-section">
      <div className="container landing-split is-grid has-gap-8 landing-section__pad">
        <h2 className="landing-display landing-display--section">{FAQ.heading}</h2>
        <div className="faq">
          {FAQ.items.map((item) => (
            <details key={item.q} className="faq__item">
              <summary className="faq__question is-flex is-align-center is-justify-between has-gap-4 has-py-4 has-font-semibold text-lg">{item.q}</summary>
              <p className="text-md is-dim leading-relaxed has-pb-4 measure-62ch">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function EndSection() {
  return (
    <section className="landing-section">
      <div className="container is-flex is-flex-column is-align-start has-gap-7 landing-section__pad landing-section__pad--end">
        <h2 className="landing-display landing-display--end">
          <VoiceText k="endH" />
        </h2>
        <VoiceCta size="large" />
      </div>
    </section>
  );
}

export function LandingFooter() {
  return (
    <footer className="landing-section landing-footer">
      <div className="container has-pt-6">
        <ClubWaitlist />
        <p className="text-md has-mt-3">
          <span className="is-chalk has-font-semibold">{FOUNDING_CLUB_OFFER.prompt}</span>{" "}
          <span className="is-dim">{FOUNDING_CLUB_OFFER.body(FOUNDING_CLUB.places)}</span>{" "}
          <a href={FOUNDING_CLUB.payUrl} className="is-chalk has-font-semibold hit-area" rel="noopener">
            {FOUNDING_CLUB_OFFER.cta}
          </a>
        </p>
      </div>
      <p className="landing-footer__word" aria-hidden="true" translate="no">
        {SITE.name}
      </p>
      <div className="landing-footer__glass">
        <div className="landing-footer__body container is-flex is-flex-wrap is-justify-between has-gap-3 has-pb-6 text-sm is-dimmer">
          <span translate="no">{SITE.name}</span>
          <nav aria-label={FOOTER_LINKS.formats} className="is-flex is-flex-wrap has-gap-6">
            {FORMAT_PAGES.map((f) => (
              <Link key={f.slug} href={formatPagePath(f.slug)} className="hit-area">
                {FORMATS[f.format].label}
              </Link>
            ))}
          </nav>
          <nav aria-label={GUIDE_PAGE.footer} className="is-flex is-flex-wrap has-gap-6">
            {GUIDES.map((g) => (
              <Link key={g.slug} href={guidePath(g.slug)} className="hit-area">
                {g.short}
              </Link>
            ))}
          </nav>
          <nav aria-label={FOOTER_LINKS.label} className="is-flex is-flex-wrap has-gap-6">
            <Link href={ROUTES.account} className="hit-area">
              {FOOTER_SIGN_IN}
            </Link>
            <Link href={ROUTES.privacy} className="hit-area">
              {FOOTER_LINKS.privacy}
            </Link>
            <Link href={ROUTES.terms} className="hit-area">
              {FOOTER_LINKS.terms}
            </Link>
            <Link href={ROUTES.credits} className="hit-area">
              {FOOTER_LINKS.credits}
            </Link>
            <a href={`mailto:${MAKER.email}`} className="hit-area">
              {FOOTER_LINKS.contact}
            </a>
            <a
              href={SOCIAL.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="hit-area is-inline-flex is-align-center has-gap-2"
            >
              <InstagramIcon />
              <span className="sr-only">{SOCIAL.instagram.label}</span>
              <span translate="no">{SOCIAL.instagram.handle}</span>
            </a>
          </nav>
          <p>
            {FOOTER_LINKS.madeBy} {MAKER.name} {FOOTER_LINKS.at}{" "}
            <a href={MAKER.url} className="hit-area is-dim has-font-semibold">
              {MAKER.studio}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
