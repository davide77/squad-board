"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { SYNC } from "@/constants/content/account";
import { ROUTES } from "@/constants/routes";
import { qrPath } from "@/lib/board/handoff";
import { newSyncKey } from "@/lib/board/sync-crypto";
import { pairLink, peekRemote, readSyncLocal, startSyncLocal, stopSync, syncNow } from "@/lib/board/sync";
import { pageSyncIO } from "@/lib/board/sync-io";
import { Button } from "../Button";

type View = "checking" | "offline" | "off" | "on" | "elsewhere" | "keyChanged";

/** Which state sync is in for this device, from what it holds and what the server holds. */
async function look(): Promise<View> {
  const local = readSyncLocal();
  const remote = await peekRemote();
  if (!remote || !remote.signedIn) return "offline";
  if (local) {
    if (remote.keyId === local.keyId) return "on";
    if (remote.keyId === null) return local.version > 0 ? "off" : "on";
    return "keyChanged";
  }
  return remote.keyId ? "elsewhere" : "off";
}

const noSubscribe = () => () => {};

/** The pairing link for this device's key, or "" before the page is in the browser. */
function usePairLink(view: View): string {
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => "");
  const key = view === "on" ? (readSyncLocal()?.key ?? "") : "";
  return origin && key ? pairLink(origin, ROUTES.syncPair, key) : "";
}

function PairCode({ link }: { readonly link: string }) {
  const { size, path } = qrPath(link);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={SYNC.on.codeLabel} className="handoff__code is-w-full bg-chalk is-black has-radius-sm">
      <path d={path} fill="currentColor" />
    </svg>
  );
}

/** A button that asks once more before it deletes or replaces anything. */
function ConfirmButton({
  label,
  question,
  busyLabel,
  busy,
  onConfirm,
}: {
  readonly label: string;
  readonly question: string;
  readonly busyLabel: string;
  readonly busy: boolean;
  readonly onConfirm: () => void;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <div>
        <Button variant="quiet" disabled={busy} aria-busy={busy} onClick={() => setAsking(true)}>
          {busy ? busyLabel : label}
        </Button>
      </div>
    );
  }
  return (
    <div role="group" aria-label={label} className="is-flex is-flex-column has-gap-3 measure-52ch">
      <p className="text-md">{question}</p>
      <div className="is-flex is-flex-wrap has-gap-3">
        <Button
          variant="out"
          onClick={() => {
            setAsking(false);
            onConfirm();
          }}
        >
          {SYNC.confirmYes}
        </Button>
        <Button variant="quiet" onClick={() => setAsking(false)}>
          {SYNC.cancel}
        </Button>
      </div>
    </div>
  );
}

/** Sync on the account page: turn it on or off, add a device, or bring this one back in. */
export function SyncPanel() {
  const [view, setView] = useState<View>("checking");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(false);
  const [copied, setCopied] = useState(false);
  const link = usePairLink(view);

  useEffect(() => {
    let live = true;
    void look().then((v) => {
      if (live) setView(v);
    });
    return () => {
      live = false;
    };
  }, []);

  async function run(job: () => Promise<boolean>) {
    setBusy(true);
    setProblem(false);
    const ok = await job();
    setProblem(!ok);
    setView(await look());
    setBusy(false);
  }

  const start = () =>
    run(async () => {
      await startSyncLocal(newSyncKey(), false);
      const outcome = await syncNow(pageSyncIO);
      return outcome === "done";
    });

  const replace = () =>
    run(async () => {
      if (!(await stopSync())) return false;
      await startSyncLocal(newSyncKey(), false);
      return (await syncNow(pageSyncIO)) === "done";
    });

  const stop = () => run(stopSync);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section aria-labelledby="sync-heading" className="has-mt-9 is-flex is-flex-column has-gap-4">
      <h2 id="sync-heading" className="text-3xl tracking-heading">
        {SYNC.heading}
      </h2>

      {view === "checking" && <p className="text-md is-dim">{SYNC.checking}</p>}
      {view === "offline" && <p className="text-md is-dim measure-52ch">{SYNC.offline}</p>}

      {view === "off" && (
        <>
          <p className="text-md is-dim measure-52ch">{SYNC.off.body}</p>
          <div>
            <Button variant="primary" disabled={busy} aria-busy={busy} onClick={start}>
              {busy ? SYNC.off.busy : SYNC.off.button}
            </Button>
          </div>
        </>
      )}

      {(view === "elsewhere" || view === "keyChanged") && (
        <>
          <p className="text-md is-dim measure-52ch">{view === "elsewhere" ? SYNC.elsewhere.body : SYNC.keyChanged.body}</p>
          <ConfirmButton label={SYNC.replace.button} question={SYNC.replace.confirm} busyLabel={SYNC.replace.busy} busy={busy} onConfirm={replace} />
        </>
      )}

      {view === "on" && (
        <>
          <p className="text-md is-kit has-font-semibold">{SYNC.on.status}</p>
          <div className="is-flex is-flex-column has-gap-3 measure-52ch">
            <h3 className="text-xl tracking-heading">{SYNC.on.addHeading}</h3>
            <p className="text-md is-dim">{SYNC.on.addBody}</p>
            {link && (
              <>
                <PairCode link={link} />
                <div>
                  <Button icon="copy" onClick={copy}>
                    {copied ? SYNC.on.copied : SYNC.on.copy}
                  </Button>
                </div>
              </>
            )}
          </div>
          <ConfirmButton label={SYNC.on.stop} question={SYNC.on.stopConfirm} busyLabel={SYNC.on.stopBusy} busy={busy} onConfirm={stop} />
        </>
      )}

      {problem && (
        <p role="alert" className="text-md is-out">
          {SYNC.failed}
        </p>
      )}
    </section>
  );
}
