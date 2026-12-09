import { describe, expect, it } from "vitest";
import { rubberBand } from "./motion";

describe("rubberBand", () => {
  it("does nothing at the edge", () => {
    expect(rubberBand(0, 400)).toBe(0);
  });

  it("follows less than the finger, and less the further it goes", () => {
    const near = rubberBand(20, 400);
    const far = rubberBand(200, 400);
    expect(near).toBeGreaterThan(0);
    expect(near).toBeLessThan(20);
    expect(far / 200).toBeLessThan(near / 20);
  });

  it("gives the same way in both directions and never past the size", () => {
    expect(rubberBand(-50, 400)).toBeCloseTo(-rubberBand(50, 400));
    expect(rubberBand(1e9, 400)).toBeLessThan(400);
  });
});
