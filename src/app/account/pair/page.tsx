import type { Metadata } from "next";
import { PairDevice } from "@/components/account/PairDevice";
import { PageShell } from "@/components/landing/PageShell";
import { SYNC } from "@/constants/content/account";
import { ROUTES } from "@/constants/routes";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({ title: SYNC.pair.title, description: SYNC.off.body, path: ROUTES.syncPair }),
  // A pairing page has nothing for a search engine, and its link must never be indexed.
  robots: { index: false, follow: false },
};

// The key is after the # in the address, which only the browser can read. The page is static and
// hands the work to the client.
export default function PairPage() {
  return (
    <PageShell>
      <h1 className="text-5xl tracking-heading has-mb-3">{SYNC.pair.heading}</h1>
      <PairDevice />
    </PageShell>
  );
}
