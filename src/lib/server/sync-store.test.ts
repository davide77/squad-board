import { describe, expect, it } from "vitest";
import { memorySyncStore, parseRecord } from "./sync-store";

describe("memorySyncStore", () => {
  it("saves only on top of the version it was given", async () => {
    const store = memorySyncStore();
    expect(await store.save("a", 0, "id", "x.y")).toEqual({ ok: true, version: 1 });
    expect(await store.save("a", 0, "id", "x.z")).toEqual({ ok: false, current: { version: 1, keyId: "id", blob: "x.y" } });
    expect(await store.save("a", 1, "id", "x.z")).toEqual({ ok: true, version: 2 });
    expect(await store.read("a")).toEqual({ version: 2, keyId: "id", blob: "x.z" });
  });

  it("forgets a removed board", async () => {
    const store = memorySyncStore();
    await store.save("a", 0, "id", "x.y");
    await store.remove("a");
    expect(await store.read("a")).toBeNull();
  });
});

describe("parseRecord", () => {
  it("reads version, key id and the locked board", () => {
    expect(parseRecord("7.abc.iv.body")).toEqual({ version: 7, keyId: "abc", blob: "iv.body" });
  });

  it("refuses anything that is not one of ours", () => {
    expect(parseRecord(null)).toBeNull();
    expect(parseRecord("")).toBeNull();
    expect(parseRecord("x.abc.iv.body")).toBeNull();
    expect(parseRecord("0.abc.iv.body")).toBeNull();
    expect(parseRecord("7.abc")).toBeNull();
  });
});
