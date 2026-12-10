import { SYNC_CONFIG } from "@/constants/config";
import { addressKey, getSession } from "@/lib/server/auth";
import { syncStore, type SyncRecord } from "@/lib/server/sync-store";

// The locked board for whoever is signed in on this browser. It is only ever the locked copy: the
// key stays on the coach's devices. Every answer is private and never cached.

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;
const reply = (status: number, body?: unknown) =>
  body === undefined ? new Response(null, { status, headers: NO_STORE }) : Response.json(body, { status, headers: NO_STORE });

const toWire = (r: SyncRecord) => ({ version: r.version, keyId: r.keyId, blob: r.blob });
const BLOB = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const KEY_ID = /^[A-Za-z0-9_-]+$/;

/** The store and this address's key in it, or an answer to send back instead. */
async function where(): Promise<{ readonly key: string; readonly store: NonNullable<ReturnType<typeof syncStore>> } | Response> {
  const session = await getSession();
  if (!session) return reply(401);
  const store = syncStore();
  const key = addressKey(SYNC_CONFIG.storeKey, session.email);
  if (!store || !key) return reply(503);
  return { key, store };
}

export async function GET() {
  const at = await where();
  if (at instanceof Response) return at;
  try {
    const record = await at.store.read(at.key);
    return record ? reply(200, toWire(record)) : reply(404);
  } catch {
    return reply(503);
  }
}

export async function PUT(request: Request) {
  const at = await where();
  if (at instanceof Response) return at;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return reply(400);
  }
  const { base, keyId, blob } = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  if (
    typeof base !== "number" ||
    !Number.isInteger(base) ||
    base < 0 ||
    typeof keyId !== "string" ||
    keyId.length !== SYNC_CONFIG.keyIdChars ||
    !KEY_ID.test(keyId) ||
    typeof blob !== "string" ||
    blob.length > SYNC_CONFIG.maxBlobChars ||
    !BLOB.test(blob)
  ) {
    return reply(400);
  }
  try {
    const saved = await at.store.save(at.key, base, keyId, blob);
    if (saved.ok) return reply(200, { version: saved.version });
    return reply(409, saved.current ? toWire(saved.current) : { version: 0 });
  } catch {
    return reply(503);
  }
}

export async function DELETE() {
  const at = await where();
  if (at instanceof Response) return at;
  try {
    await at.store.remove(at.key);
    return reply(204);
  } catch {
    return reply(503);
  }
}
