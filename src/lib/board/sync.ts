import { SYNC_CONFIG } from "@/constants/config";
import { lockBoard, syncKeyId, unlockBoard } from "./sync-crypto";

/*
 * Keeping one coach's devices in step. Each device holds the key and remembers how far it has synced.
 * The server holds one locked copy with a version number. A device sends its board when it has
 * changes the server has not seen, and takes the server's copy when that is newer. When both changed,
 * the board edited last wins, and the one it replaced is kept on this device.
 */

/** What this device remembers about sync, in localStorage. The key never leaves the coach's devices. */
export interface SyncLocal {
  readonly key: string;
  readonly keyId: string;
  /** The server version this device last matched. 0 before the first sync. */
  readonly version: number;
  /** The board's updatedAt when it last matched the server, so later edits count as unsent. */
  readonly syncedAt: number;
  /** Just paired: take the server's board whatever this device has. */
  readonly fresh: boolean;
}

export function readSyncLocal(): SyncLocal | null {
  try {
    const raw = localStorage.getItem(SYNC_CONFIG.localKey);
    const v: unknown = raw ? JSON.parse(raw) : null;
    if (typeof v !== "object" || v === null) return null;
    const r = v as Record<string, unknown>;
    if (typeof r.key !== "string" || typeof r.keyId !== "string") return null;
    return {
      key: r.key,
      keyId: r.keyId,
      version: typeof r.version === "number" ? r.version : 0,
      syncedAt: typeof r.syncedAt === "number" ? r.syncedAt : 0,
      fresh: r.fresh === true,
    };
  } catch {
    return null;
  }
}

export function writeSyncLocal(s: SyncLocal): void {
  try {
    localStorage.setItem(SYNC_CONFIG.localKey, JSON.stringify(s));
  } catch {
    // storage refused: sync stays off on this device
  }
}

export function clearSyncLocal(): void {
  try {
    localStorage.removeItem(SYNC_CONFIG.localKey);
  } catch {
    // nothing to clear
  }
}

/** This device's sync settings for a key: new, or brought over from another device. */
export async function startSyncLocal(key: string, fresh: boolean): Promise<SyncLocal> {
  const s: SyncLocal = { key, keyId: await syncKeyId(key), version: 0, syncedAt: 0, fresh };
  writeSyncLocal(s);
  return s;
}

/** The server's copy, as far as deciding goes. */
export interface RemoteState {
  readonly version: number;
  readonly keyId: string;
  /** The unlocked board's updatedAt. */
  readonly updatedAt: number;
}

export type SyncPlan =
  | { readonly kind: "nothing" }
  | { readonly kind: "push"; readonly base: number }
  | { readonly kind: "take" }
  /** The server's copy is locked with another key: this device needs pairing again. */
  | { readonly kind: "keyChanged" }
  /** Sync was turned off from another device. */
  | { readonly kind: "gone" };

/** What to do, given this device's board and the server's copy. Pure, so it can be tested. */
export function planSync(local: SyncLocal, boardUpdatedAt: number, remote: RemoteState | null): SyncPlan {
  if (!remote) {
    if (local.version > 0) return { kind: "gone" };
    return boardUpdatedAt > 0 ? { kind: "push", base: 0 } : { kind: "nothing" };
  }
  if (remote.keyId !== local.keyId) return { kind: "keyChanged" };
  const unsent = boardUpdatedAt > local.syncedAt;
  if (remote.version === local.version && !local.fresh) return unsent ? { kind: "push", base: remote.version } : { kind: "nothing" };
  if (local.fresh || !unsent) return { kind: "take" };
  return remote.updatedAt >= boardUpdatedAt ? { kind: "take" } : { kind: "push", base: remote.version };
}

/** The updatedAt inside a board's JSON, or 0. */
export function updatedAtOf(json: string | null): number {
  if (!json) return 0;
  try {
    const v: unknown = JSON.parse(json);
    const t = typeof v === "object" && v !== null ? (v as Record<string, unknown>).updatedAt : 0;
    return typeof t === "number" && Number.isFinite(t) ? t : 0;
  } catch {
    return 0;
  }
}

export type SyncOutcome = "off" | "done" | "signedOut" | "keyChanged" | "offline";

/** What sync needs from the board: its stored JSON (null with no team yet), and a way to take a newer one. */
export interface SyncBoardIO {
  readonly read: () => string | null;
  readonly take: (json: string) => void;
}

interface Wire {
  readonly version: number;
  readonly keyId: string;
  readonly blob: string;
}

const isWire = (v: unknown): v is Wire => {
  const r = (typeof v === "object" && v !== null ? v : {}) as Record<string, unknown>;
  return typeof r.version === "number" && typeof r.keyId === "string" && typeof r.blob === "string";
};

type Fetched = { readonly ok: true; readonly wire: Wire | null } | { readonly ok: false; readonly outcome: SyncOutcome };

async function fetchRemote(): Promise<Fetched> {
  try {
    const res = await fetch(SYNC_CONFIG.endpoint, { cache: "no-store", credentials: "same-origin" });
    if (res.status === 401) return { ok: false, outcome: "signedOut" };
    if (res.status === 404) return { ok: true, wire: null };
    if (!res.ok) return { ok: false, outcome: "offline" };
    const body: unknown = await res.json();
    return isWire(body) ? { ok: true, wire: body } : { ok: false, outcome: "offline" };
  } catch {
    return { ok: false, outcome: "offline" };
  }
}

type Pushed = { readonly ok: true; readonly version: number } | { readonly ok: false; readonly conflict: boolean; readonly outcome: SyncOutcome };

async function sendRemote(local: SyncLocal, json: string, base: number): Promise<Pushed> {
  try {
    const blob = await lockBoard(json, local.key);
    if (blob.length > SYNC_CONFIG.maxBlobChars) return { ok: false, conflict: false, outcome: "offline" };
    const res = await fetch(SYNC_CONFIG.endpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ base, keyId: local.keyId, blob }),
    });
    if (res.status === 401) return { ok: false, conflict: false, outcome: "signedOut" };
    if (res.status === 409) return { ok: false, conflict: true, outcome: "offline" };
    if (!res.ok) return { ok: false, conflict: false, outcome: "offline" };
    const body = (await res.json()) as { version?: unknown };
    return typeof body.version === "number" ? { ok: true, version: body.version } : { ok: false, conflict: false, outcome: "offline" };
  } catch {
    return { ok: false, conflict: false, outcome: "offline" };
  }
}

/** Keeps the board this device is about to replace, so it is never lost without trace. */
function keepPrevious(json: string | null): void {
  if (!json) return;
  try {
    localStorage.setItem(SYNC_CONFIG.previousKey, json);
  } catch {
    // no room: the newer board still wins
  }
}

async function syncRound(io: SyncBoardIO, triesLeft: number): Promise<SyncOutcome> {
  const local = readSyncLocal();
  if (!local) return "off";
  const fetched = await fetchRemote();
  if (!fetched.ok) return fetched.outcome;

  let remote: RemoteState | null = null;
  let remoteJson: string | null = null;
  if (fetched.wire) {
    remoteJson = fetched.wire.keyId === local.keyId ? await unlockBoard(fetched.wire.blob, local.key) : null;
    if (fetched.wire.keyId === local.keyId && remoteJson === null) return "keyChanged";
    remote = { version: fetched.wire.version, keyId: fetched.wire.keyId, updatedAt: updatedAtOf(remoteJson) };
  }

  const json = io.read();
  const boardUpdatedAt = updatedAtOf(json);
  const plan = planSync(local, boardUpdatedAt, remote);
  switch (plan.kind) {
    case "nothing":
      return "done";
    case "gone":
      clearSyncLocal();
      return "off";
    case "keyChanged":
      return "keyChanged";
    case "take": {
      if (!remote || remoteJson === null) return "done";
      if (boardUpdatedAt > local.syncedAt && !local.fresh) keepPrevious(json);
      io.take(remoteJson);
      writeSyncLocal({ ...local, version: remote.version, syncedAt: remote.updatedAt, fresh: false });
      return "done";
    }
    case "push": {
      if (json === null) return "done";
      const sent = await sendRemote(local, json, plan.base);
      if (sent.ok) {
        writeSyncLocal({ ...local, version: sent.version, syncedAt: boardUpdatedAt, fresh: false });
        return "done";
      }
      // Another device saved first: look again, once.
      if (sent.conflict && triesLeft > 0) return syncRound(io, triesLeft - 1);
      return sent.outcome;
    }
  }
}

let running: Promise<SyncOutcome> | null = null;

/** One round of sync. Rounds never overlap: a call during one waits for it and gets its answer. */
export function syncNow(io: SyncBoardIO): Promise<SyncOutcome> {
  running ??= syncRound(io, 1).finally(() => {
    running = null;
  });
  return running;
}

/** Turns sync off for this address: removes the locked copy from the server and the key from this device. */
export async function stopSync(): Promise<boolean> {
  try {
    const res = await fetch(SYNC_CONFIG.endpoint, { method: "DELETE", credentials: "same-origin" });
    if (!res.ok && res.status !== 401) return false;
  } catch {
    return false;
  }
  clearSyncLocal();
  return true;
}

/** The server's copy as it stands: for the account page to say what state sync is in. */
export async function peekRemote(): Promise<{ readonly signedIn: boolean; readonly keyId: string | null } | null> {
  const fetched = await fetchRemote();
  if (!fetched.ok) return fetched.outcome === "signedOut" ? { signedIn: false, keyId: null } : null;
  return { signedIn: true, keyId: fetched.wire?.keyId ?? null };
}

/** The pairing link for another device: the key after the #, which the browser never sends anywhere. */
export function pairLink(origin: string, path: string, key: string): string {
  return `${origin}${path}#${new URLSearchParams({ [SYNC_CONFIG.keyParam]: key }).toString()}`;
}
