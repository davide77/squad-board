import { describe, expect, it } from "vitest";
import { planSync, updatedAtOf, type SyncLocal } from "./sync";
import { isSyncKey, lockBoard, newSyncKey, syncKeyId, unlockBoard } from "./sync-crypto";

const board = JSON.stringify({ team: "Northgate U12", players: [{ id: "p1", name: "Sam" }], updatedAt: 1_700 });

describe("lockBoard and unlockBoard", () => {
  it("unlocks what it locked", async () => {
    const key = newSyncKey();
    expect(isSyncKey(key)).toBe(true);
    const locked = await lockBoard(board, key);
    expect(locked).not.toContain("Sam");
    expect(await unlockBoard(locked, key)).toBe(board);
  });

  it("locks the same board differently every time", async () => {
    const key = newSyncKey();
    expect(await lockBoard(board, key)).not.toBe(await lockBoard(board, key));
  });

  it("refuses the wrong key", async () => {
    const locked = await lockBoard(board, newSyncKey());
    expect(await unlockBoard(locked, newSyncKey())).toBeNull();
  });

  it("refuses a locked board that was changed", async () => {
    const key = newSyncKey();
    const locked = await lockBoard(board, key);
    const last = locked.at(-1) === "A" ? "B" : "A";
    expect(await unlockBoard(locked.slice(0, -1) + last, key)).toBeNull();
    expect(await unlockBoard("nonsense", key)).toBeNull();
  });

  it("gives each key its own fingerprint", async () => {
    const key = newSyncKey();
    expect(await syncKeyId(key)).toBe(await syncKeyId(key));
    expect(await syncKeyId(key)).not.toBe(await syncKeyId(newSyncKey()));
  });
});

const local = (over: Partial<SyncLocal> = {}): SyncLocal => ({ key: "k", keyId: "id", version: 3, syncedAt: 100, fresh: false, ...over });

describe("planSync", () => {
  it("does nothing when both sides match", () => {
    expect(planSync(local(), 100, { version: 3, keyId: "id", updatedAt: 100 })).toEqual({ kind: "nothing" });
  });

  it("sends changes the server has not seen", () => {
    expect(planSync(local(), 150, { version: 3, keyId: "id", updatedAt: 100 })).toEqual({ kind: "push", base: 3 });
  });

  it("takes a newer copy when this device has nothing unsent", () => {
    expect(planSync(local(), 100, { version: 5, keyId: "id", updatedAt: 200 })).toEqual({ kind: "take" });
  });

  it("lets the board edited last win when both changed", () => {
    expect(planSync(local(), 150, { version: 5, keyId: "id", updatedAt: 200 })).toEqual({ kind: "take" });
    expect(planSync(local(), 250, { version: 5, keyId: "id", updatedAt: 200 })).toEqual({ kind: "push", base: 5 });
  });

  it("always takes the server's board on a device that has just been added", () => {
    expect(planSync(local({ version: 0, syncedAt: 0, fresh: true }), 999, { version: 5, keyId: "id", updatedAt: 200 })).toEqual({ kind: "take" });
  });

  it("stops when the server's copy is locked with another key", () => {
    expect(planSync(local(), 150, { version: 5, keyId: "other", updatedAt: 200 })).toEqual({ kind: "keyChanged" });
  });

  it("sends the first copy, but never an empty board", () => {
    expect(planSync(local({ version: 0, syncedAt: 0 }), 150, null)).toEqual({ kind: "push", base: 0 });
    expect(planSync(local({ version: 0, syncedAt: 0 }), 0, null)).toEqual({ kind: "nothing" });
  });

  it("notices sync was turned off from another device", () => {
    expect(planSync(local(), 150, null)).toEqual({ kind: "gone" });
  });
});

describe("updatedAtOf", () => {
  it("reads the board's updatedAt, or 0", () => {
    expect(updatedAtOf(board)).toBe(1_700);
    expect(updatedAtOf(null)).toBe(0);
    expect(updatedAtOf("{")).toBe(0);
  });
});
