import { describe, expect, it } from "vitest";
import type { PositionKey } from "@/constants/football";
import { boardReducer, initSandbox, type Action } from "./reducer";
import { elapsed, nudgePoint, playedMs, slotOf, slots } from "./queries";
import { buildBoard } from "./start";
import { readSynced, storedJSON } from "./storage";
import type { BoardState } from "./types";

const MIN = 60000;

const SQUAD: readonly [string, PositionKey][] = [
  ["Keeper", "GK"],
  ["Left Back", "FB"],
  ["Centre One", "CB"],
  ["Centre Two", "CB"],
  ["Right Back", "FB"],
  ["Mid One", "CM"],
  ["Mid Two", "CM"],
  ["Mid Three", "CM"],
  ["Wing One", "W"],
  ["Striker", "ST"],
  ["Wing Two", "W"],
  ["Sub Striker", "ST"],
  ["Sub Centre", "CB"],
];

/** An 11-a-side board, ids p1 to p13 in squad order, before kick-off. */
function board(): BoardState {
  let n = 0;
  const squad = SQUAD.map(([name, pos], i) => ({ num: String(i + 1), name, pos: [pos] }));
  return initSandbox(buildBoard("Reds", squad, () => `p${++n}`, "U15"), "");
}

/** Plays actions in order, each at its own time. */
function play(state: BoardState, ...steps: [Action, number][]): BoardState {
  return steps.reduce((s, [action, now]) => boardReducer(s, { ...action, now }), state);
}

const idOf = (s: BoardState, name: string) => s.data.players.find((p) => p.name === name)?.id ?? "";
const slotFor = (s: BoardState, name: string) => slotOf(s.data, idOf(s, name)) ?? "";

describe("picking the team", () => {
  it("starts every player on the pitch or the bench, keeper in goal", () => {
    const s = board();
    expect(Object.keys(s.data.xi)).toHaveLength(11);
    expect(s.data.bench).toEqual(["p12", "p13"]);
    const goal = slots(s.data).find((sl) => sl.role === "GK");
    expect(goal && s.data.xi[goal.id]).toBe(idOf(s, "Keeper"));
  });

  it("swaps a bench player onto an occupied position before kick-off without logging a change", () => {
    const s0 = board();
    const target = slotFor(s0, "Striker");
    const s = play(s0, [{ type: "drop", pid: idOf(s0, "Sub Striker"), target: { kind: "slot", id: target } }, 0]);
    expect(s.data.xi[target]).toBe(idOf(s, "Sub Striker"));
    expect(s.data.bench[0]).toBe(idOf(s, "Striker"));
    expect(s.data.subs).toEqual([]);
  });

  it("refuses an injured player and leaves the team as it was", () => {
    const s0 = board();
    const sub = idOf(s0, "Sub Centre");
    const s1 = play(s0, [{ type: "toggleInjured", id: sub }, 0]);
    expect(s1.data.bench).not.toContain(sub);

    const target = slotFor(s1, "Centre One");
    const s2 = play(s1, [{ type: "drop", pid: sub, target: { kind: "slot", id: target } }, 0]);
    expect(s2.data.xi).toEqual(s1.data.xi);
    expect(s2.ui.notice?.id).toBeGreaterThan(s1.ui.notice?.id ?? 0);
  });
});

describe("picking a player from the squad list", () => {
  it("selects the player tapped, and a second name selects that one instead of swapping", () => {
    const s0 = board();
    const a = idOf(s0, "Sub Striker");
    const b = idOf(s0, "Sub Centre");
    const s1 = play(s0, [{ type: "selectPlayer", pid: a }, 0]);
    expect(s1.ui.selected).toBe(a);
    const s2 = play(s1, [{ type: "selectPlayer", pid: b }, 0]);
    expect(s2.ui.selected).toBe(b);
    expect(s2.data.bench).toEqual(s0.data.bench);
    expect(play(s2, [{ type: "selectPlayer", pid: b }, 0]).ui.selected).toBeNull();
  });

  it("puts the selected player in the position tapped next, the player there going to the bench", () => {
    const s0 = board();
    const sub = idOf(s0, "Sub Striker");
    const target = slotFor(s0, "Striker");
    const s = play(s0, [{ type: "selectPlayer", pid: sub }, 0], [{ type: "tapSlot", slotId: target }, 0]);
    expect(s.data.xi[target]).toBe(sub);
    expect(s.data.bench).toContain(idOf(s, "Striker"));
    expect(s.ui.selected).toBeNull();
  });

  it("puts the player tapped into a position already picked", () => {
    const s0 = board();
    const sub = idOf(s0, "Sub Centre");
    const target = slotFor(s0, "Centre One");
    const s = play(s0, [{ type: "tapSlot", slotId: target }, 0], [{ type: "selectPlayer", pid: sub }, 0]);
    expect(s.data.xi[target]).toBe(sub);
    expect(s.ui.pickerSlot).toBeNull();
  });

  it("does not select a player who is not called up", () => {
    const s0 = board();
    const sub = idOf(s0, "Sub Centre");
    const s1 = play(s0, [{ type: "setCalledUp", id: sub, called: false }, 0]);
    expect(play(s1, [{ type: "selectPlayer", pid: sub }, 0]).ui.selected).toBeNull();
  });
});

describe("matchday changes", () => {
  it("logs a change with its minute and keeps each player's time", () => {
    const s0 = board();
    const off = idOf(s0, "Striker");
    const on = idOf(s0, "Sub Striker");
    const s = play(
      s0,
      [{ type: "clockToggle" }, 0],
      [{ type: "selectOff", slotId: slotFor(s0, "Striker") }, 20 * MIN],
      [{ type: "bringOn", pid: on }, 20 * MIN],
    );
    expect(s.data.subs).toEqual([{ min: 21, onName: "Sub Striker", offName: "Striker", inj: false }]);
    expect(s.data.bench).toContain(off);
    expect(playedMs(s.data, off, 50 * MIN)).toBe(20 * MIN);
    expect(playedMs(s.data, on, 50 * MIN)).toBe(30 * MIN);
  });

  it("takes an injured player off the squad for the week, and Reset goes back to kick-off", () => {
    const s0 = board();
    const off = idOf(s0, "Centre One");
    const kickoffXI = s0.data.xi;
    const s1 = play(
      s0,
      [{ type: "clockToggle" }, 0],
      [{ type: "selectOff", slotId: slotFor(s0, "Centre One") }, 10 * MIN],
      [{ type: "toggleOffInjured" }, 10 * MIN],
      [{ type: "bringOn", pid: idOf(s0, "Sub Centre") }, 10 * MIN],
    );
    expect(s1.data.subs[0].inj).toBe(true);
    expect(s1.data.players.find((p) => p.id === off)).toMatchObject({ inj: true, out: true });
    expect(s1.data.bench).not.toContain(off);

    const s2 = play(s1, [{ type: "clockReset" }, 15 * MIN]);
    expect(s2.data.xi).toEqual(kickoffXI);
    expect(s2.data.players.find((p) => p.id === off)).toMatchObject({ inj: false, out: false });
    expect(s2.data.subs).toEqual([]);
    expect(s2.data.clock.base).toBe(0);
    expect(s2.ui.step).toBe("pick");
  });
});

describe("undo", () => {
  it("takes back the last change to the team", () => {
    const s0 = board();
    const s1 = play(s0, [{ type: "drop", pid: idOf(s0, "Keeper"), target: { kind: "bench" } }, 1000]);
    expect(s1.ui.undo).not.toBeNull();

    const s2 = play(s1, [{ type: "undo" }, 2000]);
    expect(s2.data.xi).toEqual(s0.data.xi);
    expect(s2.data.bench).toEqual(s0.data.bench);
    expect(s2.ui.undo).toBeNull();
  });

  it("is lost once something else on the board changes", () => {
    const s0 = board();
    const s1 = play(
      s0,
      [{ type: "drop", pid: idOf(s0, "Keeper"), target: { kind: "bench" } }, 1000],
      [{ type: "setTeam", value: "Blues" }, 2000],
    );
    expect(s1.ui.undo).toBeNull();
    expect(play(s1, [{ type: "undo" }, 3000])).toBe(s1);
  });

  it("brings back a deleted saved line-up", () => {
    const s0 = board();
    const s1 = play(s0, [{ type: "saveNamed", name: "Plan A" }, 1000], [{ type: "deleteNamed", index: 0 }, 2000]);
    expect(s1.data.lineups).toHaveLength(0);
    expect(s1.ui.undo?.text).toContain("Plan A");

    const s2 = play(s1, [{ type: "undo" }, 3000]);
    expect(s2.data.lineups.map((l) => l.name)).toEqual(["Plan A"]);
  });

  it("brings back the strongest side a new save replaced", () => {
    const s0 = play(board(), [{ type: "setStrongest" }, 1000]);
    const first = s0.data.preset;
    const s1 = play(
      s0,
      [{ type: "drop", pid: idOf(s0, "Keeper"), target: { kind: "bench" } }, 2000],
      [{ type: "setStrongest" }, 3000],
    );
    expect(s1.data.preset).not.toEqual(first);

    const s2 = play(s1, [{ type: "undo" }, 4000]);
    expect(s2.data.preset).toEqual(first);
  });
});

describe("formats", () => {
  it("moves to 7-a-side without losing anyone, keeper still in goal", () => {
    const s0 = board();
    const s = play(s0, [{ type: "setFormat", format: "7v7" }, 0]);
    const placed = [...Object.values(s.data.xi), ...s.data.bench];
    expect(Object.keys(s.data.xi)).toHaveLength(7);
    expect(new Set(placed).size).toBe(13);
    const goal = slots(s.data).find((sl) => sl.role === "GK");
    expect(goal && s.data.xi[goal.id]).toBe(idOf(s, "Keeper"));
  });

  it("will not load an 11-a-side plan onto a 7-a-side board", () => {
    const s1 = play(board(), [{ type: "saveNamed", name: "Cup final" }, 0], [{ type: "setFormat", format: "7v7" }, 0]);
    expect(play(s1, [{ type: "loadNamed", index: 0 }, 0])).toBe(s1);
  });
});

describe("new matchday", () => {
  it("clears the week but keeps injuries", () => {
    const s0 = board();
    const hurt = idOf(s0, "Wing One");
    const missed = idOf(s0, "Wing Two");
    const s = play(
      s0,
      [{ type: "toggleInjured", id: hurt }, 0],
      [{ type: "toggleTraining", id: missed }, 0],
      [{ type: "setMatch", field: "date", value: "2026-10-10" }, 0],
      [{ type: "newMatchday" }, 0],
    );
    expect(s.data.players.every((p) => p.out)).toBe(true);
    expect(s.data.players.find((p) => p.id === hurt)?.inj).toBe(true);
    expect(s.data.players.find((p) => p.id === missed)?.trn).toBe(false);
    expect(s.data.match.date).toBe("");
    expect(Object.keys(s.data.xi)).toHaveLength(0);
  });
});

describe("two tabs on one board", () => {
  // Tab A and Tab B open the same saved board. Each plays its own actions, then saves in turn.
  it("keeps both tabs' changes when one saves over the other", () => {
    const opened = board();
    const tabA = play(opened, [{ type: "setName", id: "p1", value: "Alfie" }, 1000]);
    const fromA = readSynced(storedJSON(tabA.data), 2000);

    // Tab B renamed someone else before it heard about Tab A's save.
    const unsaved = { type: "setFormation", name: "4-4-2", now: 1500 } as const;
    const tabB = play(opened, [unsaved, 1500]);
    const merged = boardReducer(tabB, { type: "adopt", data: fromA, ui: opened.ui, replay: [unsaved], now: 2000 });

    expect(merged.data.players.find((p) => p.id === "p1")?.name).toBe("Alfie");
    expect(merged.data.formation).toBe("4-4-2");
  });

  it("takes the other tab's board as it is when this tab has nothing unsaved", () => {
    const opened = board();
    const tabA = play(opened, [{ type: "setName", id: "p2", value: "Bea" }, 1000]);
    const fromA = readSynced(storedJSON(tabA.data), 2000);
    const tabB = boardReducer(opened, { type: "adopt", data: fromA, ui: opened.ui, replay: [], now: 2000 });

    expect(tabB.data).toBe(fromA);
    expect(tabB.data.players.find((p) => p.id === "p2")?.name).toBe("Bea");
  });

  it("does not let an undo in one tab take back the other tab's change", () => {
    const opened = board();
    const tabB = play(opened, [{ type: "setFormation", name: "4-4-2" }, 1000]);
    const fromA = readSynced(storedJSON(play(opened, [{ type: "setName", id: "p1", value: "Alfie" }, 1500]).data), 2000);
    const adopted = boardReducer(tabB, { type: "adopt", data: fromA, ui: opened.ui, replay: [], now: 2000 });

    expect(adopted.ui.undo).toBeNull();
  });

  it("carries a running match clock across to the other tab", () => {
    const kickOff = play(board(), [{ type: "clockToggle" }, 10 * MIN]);
    const other = readSynced(storedJSON(kickOff.data), 35 * MIN);
    expect(other.clock.running).toBe(true);
    expect(elapsed(other, 35 * MIN)).toBe(25 * MIN);
  });

  it("never reads below zero when the screen's clock is behind kick-off", () => {
    const kickOff = play(board(), [{ type: "clockToggle" }, 10 * MIN]);
    expect(elapsed(kickOff.data, 10 * MIN - 800)).toBe(0);
  });
});

describe("moving a custom marker from the keyboard", () => {
  it("moves it by the step asked for, up the pitch being towards goal", () => {
    expect(nudgePoint({ x: 50, y: 50 }, -2, 10)).toEqual({ x: 48, y: 60 });
  });

  it("keeps it on the pitch, as dragging does", () => {
    expect(nudgePoint({ x: 92, y: 95 }, 10, 10)).toEqual({ x: 93, y: 96 });
    expect(nudgePoint({ x: 8, y: 4 }, -10, -10)).toEqual({ x: 7, y: 3 });
  });
});

describe("plans from another coach", () => {
  const plan = { name: "Press high", formation: "4-4-2", custom: [], xi: { "4-4-2#0": "x9" }, bench: ["x8"], note: "Full-backs stay home." };

  it("goes into Line-ups with nobody in it and the note kept", () => {
    const s = play(board(), [{ type: "importPlan", plan }, 0]);
    expect(s.data.lineups[0]).toEqual({ ...plan, xi: {}, bench: [] });
    expect(s.data.formation).toBe(board().data.formation);
  });

  it("is turned away when it was made for another format", () => {
    const s0 = board();
    expect(play(s0, [{ type: "importPlan", plan: { ...plan, formation: "3-2-3" } }, 0])).toBe(s0);
  });

  it("loads with the coach's own players left to pick", () => {
    const s = play(board(), [{ type: "importPlan", plan }, 0], [{ type: "loadNamed", index: 0 }, 0]);
    expect(s.data.formation).toBe("4-4-2");
    expect(Object.keys(s.data.xi)).toHaveLength(0);
  });

  it("keeps a saved line-up's note through a save and reload", () => {
    const s = play(board(), [{ type: "importPlan", plan }, 0]);
    expect(readSynced(storedJSON(s.data), 0).lineups[0]?.note).toBe("Full-backs stay home.");
  });
});

describe("called up means starting or on the bench", () => {
  const benchOrPitch = (s: BoardState, id: string) => slotOf(s.data, id) !== null || s.data.bench.includes(id);

  it("puts a player on the bench when they are called up", () => {
    const s0 = play(board(), [{ type: "setCalledUp", id: "p12", called: false }, 0]);
    expect(benchOrPitch(s0, "p12")).toBe(false);
    const s1 = play(s0, [{ type: "setCalledUp", id: "p12", called: true }, 0]);
    expect(s1.data.bench).toContain("p12");
  });

  it("benches everyone left over when the whole squad is called up", () => {
    const s = play(board(), [{ type: "toggleCallUps" }, 0], [{ type: "toggleCallUps" }, 0]);
    for (const p of s.data.players) expect(benchOrPitch(s, p.id)).toBe(true);
  });

  it("leaves a player out when they go to the rest of the squad", () => {
    const s = play(board(), [{ type: "drop", pid: "p13", target: { kind: "pool" } }, 0]);
    const p = s.data.players.find((x) => x.id === "p13");
    expect(p?.out).toBe(true);
    expect(benchOrPitch(s, "p13")).toBe(false);
  });

  it("tidies a saved board where called-up players were left in the rest of the squad", () => {
    const s0 = board();
    const stale = { ...s0.data, bench: [] };
    const s = play(s0, [{ type: "load", data: stale }, 0]);
    for (const p of s.data.players) expect(benchOrPitch(s, p.id)).toBe(true);
  });
});
