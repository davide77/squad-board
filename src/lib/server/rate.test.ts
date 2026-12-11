import { beforeAll, describe, expect, it, vi } from "vitest";
import { underLimit, type RateLimit } from "./rate";

let ip = "203.0.113.1";
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": `${ip}, 10.0.0.1` }) }));

const RATE: RateLimit = { toKey: "t:to:", fromKey: "t:from:", perAddress: 2, perConnection: 3, windowS: 60 };

beforeAll(() => {
  process.env.AUTH_SECRET = "x".repeat(32);
});

describe("the form rate limit", () => {
  it("lets an address through its limit, then turns it away", async () => {
    ip = "203.0.113.1";
    expect(await underLimit(RATE, "a@example.com")).toBe(true);
    expect(await underLimit(RATE, "a@example.com")).toBe(true);
    expect(await underLimit(RATE, "a@example.com")).toBe(false);
  });

  it("limits one connection across many addresses, but not the next connection", async () => {
    ip = "203.0.113.2";
    expect(await underLimit(RATE, "b1@example.com")).toBe(true);
    expect(await underLimit(RATE, "b2@example.com")).toBe(true);
    expect(await underLimit(RATE, "b3@example.com")).toBe(true);
    expect(await underLimit(RATE, "b4@example.com")).toBe(false);
    ip = "203.0.113.3";
    expect(await underLimit(RATE, "b5@example.com")).toBe(true);
  });
});
