import { describe, expect, it } from "vitest";
import { CUSTOM_FORMATION } from "@/constants/football";
import { toBase64Url } from "./handoff";
import { boardWithPlan, planCaption, planLink, readPlanCode, readPlanParam } from "./plan-link";
import { emptyData } from "./storage";
import type { BoardData, NamedLineup } from "./types";

const ORIGIN = "https://gafferboard.com";

function board(): BoardData {
  const d = emptyData();
  return {
    ...d,
    team: "Ayat U10",
    format: "9v9",
    formation: "3-2-3",
    colour: 2,
    players: [{ ...d.players[0], id: "p1", name: "Luca Rossi" } as BoardData["players"][number]],
  };
}

const plan = (over: Partial<NamedLineup> = {}): NamedLineup => ({
  name: "Plan A",
  formation: "3-2-3",
  xi: { "3-2-3#0": "p1" },
  bench: ["p2"],
  custom: [],
  ...over,
});

/** The code at the end of a /plan/<code> link. */
const codeIn = (link: string) => new URL(link).pathname.split("/").pop() ?? "";

async function roundTrip(d: BoardData, p: NamedLineup, note = "") {
  return readPlanCode(codeIn(await planLink(d, p, note, ORIGIN)));
}

async function codeOf(wire: unknown): Promise<string> {
  const squeezed = new Blob([JSON.stringify(wire)]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  return toBase64Url(new Uint8Array(await new Response(squeezed).arrayBuffer()));
}

describe("plan links", () => {
  it("carries the shape, the name, the note and the team", async () => {
    const got = await roundTrip(board(), plan(), " Press high. ");
    expect(got).toEqual({
      plan: { name: "Plan A", formation: "3-2-3", custom: [], xi: {}, bench: [], note: "Press high." },
      team: "Ayat U10",
      format: "9v9",
      colour: 2,
      badge: "",
    });
  });

  it("never carries a player", async () => {
    const link = await planLink(board(), plan(), "", ORIGIN);
    const got = await readPlanCode(codeIn(link));
    expect(JSON.stringify(got)).not.toContain("p1");
    expect(JSON.stringify(got)).not.toContain("Luca");
  });

  it("carries moved markers", async () => {
    const custom = Array.from({ length: 9 }, (_, i) => ({ x: 10 + i * 8, y: 20 + i * 5 }));
    const got = await roundTrip(board(), plan({ formation: CUSTOM_FORMATION, custom }));
    expect(got?.plan.formation).toBe(CUSTOM_FORMATION);
    expect(got?.plan.custom).toEqual(custom);
  });

  it("links to the plan page, which hands the code to the board", async () => {
    const link = await planLink(board(), plan(), "", ORIGIN);
    expect(link.startsWith(`${ORIGIN}/plan/`)).toBe(true);
    const code = codeIn(link);
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(readPlanParam(boardWithPlan(code).split("#")[1])).toBe(code);
  });

  it("carries the badge's code, and only a well-formed one", async () => {
    const id = "A".repeat(22);
    const got = await readPlanCode(new URL(await planLink(board(), plan(), "", ORIGIN, id)).pathname.split("/").pop() ?? "");
    expect(got?.badge).toBe(id);
    const wire = { v: 1, n: "Plan A", f: "3-2-3", t: "", k: "", m: "9v9", c: [], b: "../x" };
    expect((await readPlanCode(await codeOf(wire)))?.badge).toBe("");
  });

  it("falls back to the first club colour for an old or doctored link", async () => {
    const wire = { v: 1, n: "Plan A", f: "3-2-3", t: "", k: "", m: "9v9", c: [] };
    expect((await readPlanCode(await codeOf(wire)))?.colour).toBe(0);
    expect((await readPlanCode(await codeOf({ ...wire, o: 99 })))?.colour).toBe(0);
    expect((await readPlanCode(await codeOf({ ...wire, o: 1.5 })))?.colour).toBe(0);
  });

  it("finds nothing in an address without a plan", () => {
    expect(readPlanParam("")).toBeNull();
    expect(readPlanParam("#squad=abc")).toBeNull();
  });

  it("turns away a broken or doctored code", async () => {
    expect(await readPlanCode("not-a-code")).toBeNull();
    expect(await readPlanCode(await codeOf({ v: 1, n: "X", f: "9-9-9", t: "", k: "", m: "9v9", c: [] }))).toBeNull();
    expect(await readPlanCode(await codeOf({ v: 1, n: "X", f: "4-3-3", t: "", k: "", m: "9v9", c: [] }))).toBeNull();
    expect(await readPlanCode(await codeOf({ v: 1, n: "X", f: CUSTOM_FORMATION, t: "", k: "", m: "9v9", c: [[10, 500]] }))).toBeNull();
    expect(await readPlanCode(await codeOf({ v: 2, n: "X", f: "3-2-3", t: "", k: "", m: "9v9", c: [] }))).toBeNull();
  });

  it("falls back to the formation when the plan has no name", async () => {
    const got = await readPlanCode(await codeOf({ v: 1, n: "", f: "3-2-3", t: "", k: "", m: "9v9", c: [] }));
    expect(got?.plan.name).toBe("3-2-3");
  });
});

describe("plan captions", () => {
  it("names the plan, its shape and format, and who made it", () => {
    expect(planCaption(board(), plan())).toBe(
      ["*Plan A* · 3-2-3 · 9-a-side", "", "Made with Gafferboard by Ayat U10", "gafferboard.com"].join("\n"),
    );
  });

  it("falls back to the shape and plain words when names are empty", () => {
    expect(planCaption({ ...board(), team: "" }, plan({ name: "" }))).toBe(
      ["*3-2-3* · 9-a-side", "", "Made with Gafferboard", "gafferboard.com"].join("\n"),
    );
  });

  it("does not say the shape twice when the plan is named after it", () => {
    expect(planCaption(board(), plan({ name: "3-2-3 line-up" })).split("\n")[0]).toBe("*3-2-3 line-up* · 9-a-side");
  });

  it("never names a player", () => {
    expect(planCaption(board(), plan())).not.toContain("Luca");
  });
});
