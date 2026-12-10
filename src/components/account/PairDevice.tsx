"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SYNC_CONFIG } from "@/constants/config";
import { SYNC } from "@/constants/content/account";
import { ROUTES } from "@/constants/routes";
import { isSyncKey } from "@/lib/board/sync-crypto";
import { peekRemote, startSyncLocal, syncNow } from "@/lib/board/sync";
import { pageSyncIO } from "@/lib/board/sync-io";

type Step = "working" | "done" | "signIn" | "bad" | "offline";

/**
 * Takes the sync key from the address's #, keeps it on this device, then takes the synced board.
 * The # is cleared straight away, so the key does not sit in the address bar or the history.
 */
export function PairDevice() {
  const [step, setStep] = useState<Step>("working");

  useEffect(() => {
    let live = true;
    const key = new URLSearchParams(window.location.hash.replace(/^#/, "")).get(SYNC_CONFIG.keyParam) ?? "";
    window.history.replaceState(null, "", window.location.pathname);
    const settle = (s: Step) => {
      if (live) setStep(s);
    };
    if (!isSyncKey(key)) {
      settle("bad");
      return;
    }
    void (async () => {
      await startSyncLocal(key, true);
      const remote = await peekRemote();
      if (!remote) return settle("offline");
      if (!remote.signedIn) return settle("signIn");
      await syncNow(pageSyncIO);
      settle("done");
    })();
    return () => {
      live = false;
    };
  }, []);

  if (step === "working") return <p className="text-md is-dim">{SYNC.checking}</p>;
  if (step === "offline") return <p className="text-md is-dim measure-52ch">{SYNC.offline}</p>;
  if (step === "bad")
    return (
      <p role="alert" className="text-md is-out measure-52ch">
        {SYNC.pair.bad}
      </p>
    );
  if (step === "signIn")
    return (
      <div className="is-flex is-flex-column is-align-start has-gap-4">
        <p className="text-md is-dim measure-52ch">{SYNC.pair.signIn}</p>
        <Link href={ROUTES.account} className="button button--primary has-py-3 has-px-4 has-radius-field has-font-bold text-base">
          {SYNC.pair.signInButton}
        </Link>
      </div>
    );
  return (
    <div className="is-flex is-flex-column is-align-start has-gap-4">
      <p role="status" className="text-lg is-kit has-font-semibold">
        {SYNC.pair.done}
      </p>
      <Link href={ROUTES.board} className="button button--primary has-py-3 has-px-4 has-radius-field has-font-bold text-base">
        {SYNC.pair.board}
      </Link>
    </div>
  );
}
