import { describe, expect, it } from "vitest";
import { shirtCodes } from "./names";
import type { Player } from "./types";

function player(id: string, name: string, num = "", init = ""): Player {
  return { id, num, name, init, pos: [], side: null, out: false, inj: false, una: false, trn: false };
}

describe("shirtCodes", () => {
  it("gives every unnumbered player two letters no one else has", () => {
    const codes = shirtCodes([player("a", "Toby"), player("b", "Timilehin"), player("c", "Tobias"), player("d", "Sahil W")]);
    expect(codes.get("a")).toBe("TO");
    expect(codes.get("b")).toBe("TI");
    expect(codes.get("c")).toBe("TB");
    expect(codes.get("d")).toBe("SW");
    expect(new Set(codes.values()).size).toBe(4);
  });

  it("leaves numbered players out and keeps the coach's own initials", () => {
    const codes = shirtCodes([player("a", "Josh", "21"), player("b", "Enry", "", "ER")]);
    expect(codes.has("a")).toBe(false);
    expect(codes.get("b")).toBe("ER");
  });
});
