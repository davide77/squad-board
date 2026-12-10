import { SYNC_CONFIG } from "@/constants/config";

// Where each address's locked board is kept: one string, "<version>.<keyId>.<locked board>". The
// server cannot read the board and never tries. Saves are compare-and-set on the version, so two
// devices saving at once cannot write over each other unseen. Server only.

export interface SyncRecord {
  /** Goes up by one on every save. 0 means nothing is stored. */
  readonly version: number;
  /** The fingerprint of the key the board is locked with. */
  readonly keyId: string;
  readonly blob: string;
}

export type SyncSave = { readonly ok: true; readonly version: number } | { readonly ok: false; readonly current: SyncRecord | null };

export interface SyncStore {
  read(key: string): Promise<SyncRecord | null>;
  /** Saves only when what is stored is still at `base`. Otherwise returns what is there. */
  save(key: string, base: number, keyId: string, blob: string): Promise<SyncSave>;
  remove(key: string): Promise<void>;
}

/** The stored string back as a record, or null when it is not one of ours. */
export function parseRecord(raw: unknown): SyncRecord | null {
  if (typeof raw !== "string") return null;
  const first = raw.indexOf(".");
  const second = raw.indexOf(".", first + 1);
  if (first < 1 || second < 0) return null;
  const version = Number(raw.slice(0, first));
  const keyId = raw.slice(first + 1, second);
  const blob = raw.slice(second + 1);
  if (!Number.isInteger(version) || version < 1 || !keyId || !blob) return null;
  return { version, keyId, blob };
}

// Compare-and-set in one step on the store. Plain string matching, so it needs no JSON library there.
const SAVE_SCRIPT = `
local cur = redis.call('GET', KEYS[1])
local v = 0
if cur then v = tonumber(string.match(cur, '^(%d+)%.')) or 0 end
if v ~= tonumber(ARGV[1]) then
  if cur then return {0, cur} end
  return {0, ''}
end
local nv = v + 1
redis.call('SET', KEYS[1], nv .. '.' .. ARGV[2], 'EX', ARGV[3])
return {1, tostring(nv)}
`;

export function upstashSyncStore(url: string, token: string): SyncStore {
  async function run(command: readonly (string | number)[]): Promise<unknown> {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Sync store answered ${res.status}`);
    return ((await res.json()) as { result?: unknown }).result ?? null;
  }
  return {
    read: async (key) => parseRecord(await run(["GET", key])),
    save: async (key, base, keyId, blob) => {
      const result = await run(["EVAL", SAVE_SCRIPT, 1, key, base, `${keyId}.${blob}`, SYNC_CONFIG.storeTtlS]);
      const [done, value] = Array.isArray(result) ? result : [];
      if (Number(done) === 1) return { ok: true, version: Number(value) };
      return { ok: false, current: parseRecord(value) };
    },
    remove: async (key) => {
      await run(["DEL", key]);
    },
  };
}

/** A store held in memory: for the tests, and for local work without Upstash. Forgets on restart. */
export function memorySyncStore(): SyncStore {
  const records = new Map<string, SyncRecord>();
  return {
    read: async (key) => records.get(key) ?? null,
    save: async (key, base, keyId, blob) => {
      const current = records.get(key) ?? null;
      if ((current?.version ?? 0) !== base) return { ok: false, current };
      const version = base + 1;
      records.set(key, { version, keyId, blob });
      return { ok: true, version };
    },
    remove: async (key) => {
      records.delete(key);
    },
  };
}

let local: SyncStore | null = null;

/** The same Upstash database sign-in uses, or a memory store locally. In production with neither, null. */
export function syncStore(): SyncStore | null {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return upstashSyncStore(url, token);
  if (process.env.NODE_ENV !== "production") return (local ??= memorySyncStore());
  return null;
}
