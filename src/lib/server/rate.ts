import { headers } from "next/headers";
import { addressKey } from "./auth";
import { authStore } from "./store";

// Hourly limits on the forms that reach Brevo, so nobody can flood an inbox, fill a list with junk or
// spend the quota. Counted per address and per connection, each under a keyed hash, so the store
// never holds the address or the IP itself. Server only.

export interface RateLimit {
  /** Store key prefixes for the two counts. */
  readonly toKey: string;
  readonly fromKey: string;
  readonly perAddress: number;
  readonly perConnection: number;
  readonly windowS: number;
}

/**
 * Counts one more go for this address and this connection, and says whether both are still within
 * the limit. False when either is over it, or the store cannot say.
 */
export async function underLimit(rate: RateLimit, email: string): Promise<boolean> {
  const store = authStore();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const to = addressKey(rate.toKey, email);
  const from = addressKey(rate.fromKey, ip);
  if (!store || !to || !from) return false;
  try {
    const [toCount, fromCount] = await Promise.all([store.count(to, rate.windowS), store.count(from, rate.windowS)]);
    return toCount <= rate.perAddress && fromCount <= rate.perConnection;
  } catch {
    return false;
  }
}
