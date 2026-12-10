import { SYNC_CONFIG } from "@/constants/config";
import { fromBase64Url, toBase64Url } from "./handoff";

/*
 * Locking and unlocking the board for sync, in the browser, with Web Crypto. The key is 32 random
 * bytes, written as base64url so it fits in a link. A locked board is "<nonce>.<ciphertext>", both
 * base64url: the board squeezed with gzip, then sealed with AES-GCM, which also refuses anything that
 * was changed on the way. The server only ever sees the locked string and the key's fingerprint.
 */

const KEY_CHARS = Math.ceil((SYNC_CONFIG.keyBytes * 4) / 3);
const KEY_PATTERN = new RegExp(`^[A-Za-z0-9_-]{${KEY_CHARS}}$`);

/** True for a key written the way newSyncKey writes one. */
export const isSyncKey = (key: string): boolean => KEY_PATTERN.test(key);

/** A new random key, as base64url. */
export function newSyncKey(): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(SYNC_CONFIG.keyBytes)));
}

/** A short fingerprint of the key, so the server can tell two keys apart without holding either. */
export async function syncKeyId(key: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", fromBase64Url(key));
  return toBase64Url(new Uint8Array(digest)).slice(0, SYNC_CONFIG.keyIdChars);
}

const cryptoKey = (key: string) => crypto.subtle.importKey("raw", fromBase64Url(key), "AES-GCM", false, ["encrypt", "decrypt"]);

async function squeeze(text: string): Promise<Uint8Array<ArrayBuffer>> {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream(SYNC_CONFIG.compression));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function unsqueeze(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(SYNC_CONFIG.compression));
  return new Response(stream).text();
}

/** The board's stored JSON, locked with the key. */
export async function lockBoard(json: string, key: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(SYNC_CONFIG.ivBytes));
  const sealed = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await cryptoKey(key), await squeeze(json));
  return `${toBase64Url(iv)}.${toBase64Url(new Uint8Array(sealed))}`;
}

/** The board's JSON back, or null when the key is wrong or the locked copy was changed or cut short. */
export async function unlockBoard(locked: string, key: string): Promise<string | null> {
  const [iv = "", body = "", ...rest] = locked.split(".");
  if (!iv || !body || rest.length) return null;
  try {
    const opened = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64Url(iv) }, await cryptoKey(key), fromBase64Url(body));
    return await unsqueeze(new Uint8Array(opened));
  } catch {
    return null;
  }
}
