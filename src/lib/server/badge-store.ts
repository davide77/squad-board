// Where the club badges on plan link previews are kept: one small PNG per key, which expires on its
// own, and a count per connection so nobody can fill the store. Never a squad. Server only.

export interface BadgeStore {
  read(key: string): Promise<string | null>;
  /** Keeps a badge already there for another `ttlS`. False when there is none. */
  refresh(key: string, ttlS: number): Promise<boolean>;
  put(key: string, badge: string, ttlS: number): Promise<void>;
  /** Adds one to a count that starts over every `windowS`, and returns it. */
  count(key: string, windowS: number): Promise<number>;
}

const COUNT_SCRIPT = `
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return n
`;

export function upstashBadgeStore(url: string, token: string): BadgeStore {
  async function run(command: readonly (string | number)[]): Promise<unknown> {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Badge store answered ${res.status} to ${command[0]}: ${(await res.text()).slice(0, 200)}`);
    return ((await res.json()) as { result?: unknown }).result ?? null;
  }
  return {
    read: async (key) => {
      const v = await run(["GET", key]);
      return typeof v === "string" ? v : null;
    },
    refresh: async (key, ttlS) => Number(await run(["EXPIRE", key, ttlS])) === 1,
    put: async (key, badge, ttlS) => {
      await run(["SET", key, badge, "EX", ttlS]);
    },
    count: async (key, windowS) => Number(await run(["EVAL", COUNT_SCRIPT, 1, key, windowS])),
  };
}

/** A store held in memory: for the tests, and for local work without Upstash. Forgets on restart. */
export function memoryBadgeStore(): BadgeStore {
  const keys = new Map<string, { value: string; until: number }>();
  const live = (key: string) => {
    const hit = keys.get(key);
    if (hit && hit.until <= Date.now()) keys.delete(key);
    return keys.get(key) ?? null;
  };
  return {
    read: async (key) => live(key)?.value ?? null,
    refresh: async (key, ttlS) => {
      const hit = live(key);
      if (!hit) return false;
      hit.until = Date.now() + ttlS * 1000;
      return true;
    },
    put: async (key, badge, ttlS) => {
      keys.set(key, { value: badge, until: Date.now() + ttlS * 1000 });
    },
    count: async (key, windowS) => {
      const hit = live(key);
      const n = Number(hit?.value ?? 0) + 1;
      keys.set(key, { value: String(n), until: hit?.until ?? Date.now() + windowS * 1000 });
      return n;
    },
  };
}

// Next bundles the upload route and the preview picture apart, so in local work the memory store sits
// on the global object, where both find the same one.
const shared = globalThis as typeof globalThis & { planBadgeStore?: BadgeStore };

/** The same Upstash database sign-in uses, or a memory store locally. In production with neither, null. */
export function badgeStore(): BadgeStore | null {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return upstashBadgeStore(url, token);
  if (process.env.NODE_ENV !== "production") return (shared.planBadgeStore ??= memoryBadgeStore());
  return null;
}
