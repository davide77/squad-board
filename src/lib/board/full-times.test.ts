import { describe, expect, it } from "vitest";
import { parseFullTimes } from "./full-times";

describe("parseFullTimes", () => {
  it("reads a stored count", () => {
    expect(parseFullTimes("2")).toBe(2);
  });

  it("treats nothing stored as no matches", () => {
    expect(parseFullTimes(null)).toBe(0);
  });

  it("treats a broken value as no matches", () => {
    expect(parseFullTimes("two")).toBe(0);
    expect(parseFullTimes("-1")).toBe(0);
    expect(parseFullTimes("1.5")).toBe(0);
  });
});
