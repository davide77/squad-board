import { readStoredRaw, readSynced, writeStored } from "./storage";
import type { SyncBoardIO } from "./sync";

/** A stored board with at least one player. An empty board on a new device is never sent over a real one. */
export function hasTeam(raw: string | null): boolean {
  if (!raw) return false;
  try {
    const v: unknown = JSON.parse(raw);
    const players = typeof v === "object" && v !== null ? (v as Record<string, unknown>).players : null;
    return Array.isArray(players) && players.length > 0;
  } catch {
    return false;
  }
}

/** The stored board, or null when there is no team on it yet. */
export function storedTeam(): string | null {
  const raw = readStoredRaw();
  return hasTeam(raw) ? raw : null;
}

/** Sync from a page without the board open: a newer board is written straight to storage. */
export const pageSyncIO: SyncBoardIO = {
  read: storedTeam,
  take: (json) => {
    writeStored(readSynced(json, Date.now()));
  },
};
