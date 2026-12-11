# Gafferboard security

What the app accepts, who can sign in, what it keeps, where it could be attacked, and what to check before a release. Most squads are children, so treat every change that touches the server, sign-in or stored data as one that needs this page.

Last checked against the code: 11 December 2026.

## 1. Security rules

### What people type in

| Where | What is accepted | Checked in |
| --- | --- | --- |
| Sign-in form | One email address, 254 characters at most. A hidden trap field catches bots. At most 5 emails per address and 20 per connection an hour | [signin.ts](../src/lib/server/signin.ts) |
| Club waitlist and founding coach forms | One email address, 254 characters at most, and the same trap field. At most 3 joins per address and 10 per connection an hour | [waitlist.ts](../src/lib/server/waitlist.ts), [rate.ts](../src/lib/server/rate.ts) |
| `PUT /api/sync` | A signed-in session, a whole-number version, a key fingerprint of a fixed length and pattern, and a locked board of 800,000 characters at most in `nonce.ciphertext` form. Anything else gets a 400 | [api/sync/route.ts](../src/app/api/sync/route.ts) |
| `/plan/<code>` and its preview picture | A plan code. The badge code inside it must match a fixed pattern, and a badge read from the store must be a PNG no bigger than 128 x 128 before it is drawn | [plan-link.ts](../src/lib/board/plan-link.ts), [plan-badge.ts](../src/lib/board/plan-badge.ts) |
| Squad files, synced boards, shared squad links | Read in the browser. Every way in goes through `readBoard`, which rebuilds the board field by field and drops anything it does not know | [storage.ts](../src/lib/board/storage.ts) |
| JSON-LD in the page head | Built from constants, with `</` escaped so it cannot close the script tag | [JsonLd.tsx](../src/components/JsonLd.tsx) |

The rate limits need Upstash and `AUTH_SECRET`. If the store cannot answer, the sign-in and waitlist forms say the send failed rather than run without a limit.

Server responses that carry anything private are sent `Cache-Control: no-store`. Errors are logged without the request body or who sent it.

### Passwords and keys

There are no passwords. The secrets are environment variables, set in Vercel and in a local `.env.local` that git ignores. [.env.example](../.env.example) lists them without values.

| Variable | What it does |
| --- | --- |
| `AUTH_SECRET` | Signs sign-in links and session cookies, and makes the scrambled codes the store uses instead of addresses. At least 32 characters, or sign-in refuses to run. Changing it signs everyone out |
| `BREVO_API_KEY` | Sends sign-in emails and adds addresses to the waitlist lists |
| `BREVO_SENDER_EMAIL`, `BREVO_WAITLIST_LIST_ID`, `BREVO_FOUNDING_LIST_ID` | Not secret, but kept beside the key |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Upstash Redis, for sign-in notes, sync and the old plan badges |

Rules: a secret is never prefixed `NEXT_PUBLIC_`, never imported into a `"use client"` file, and never written to a log. If one leaks, rotate it in its own service first, then in Vercel, then redeploy.

### Page headers

Every page is sent `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, a strict `Referrer-Policy`, a `Permissions-Policy` that turns off camera, microphone, location, payment and USB, and a Content Security Policy that blocks framing, `<base>` changes, forms posting elsewhere and plugins. Vercel adds HSTS. See [next.config.ts](../next.config.ts).

## 2. Login rules

- **Who signs in:** anyone with an email address. Signing in is optional and only needed for sync.
- **How:** an emailed link, made by [auth.ts](../src/lib/server/auth.ts). It is signed with `AUTH_SECRET`, works for 15 minutes, and works once. Opening it shows a Sign in button, and only pressing that uses the link, so an email app that scans links cannot use it up first. In production the link always points at gafferboard.com, whatever host the request claimed.
- **How long they stay in:** one cookie, `gb_session`, for 180 days. It is `httpOnly`, `secure` in production and `SameSite=Lax`. It holds the address and an expiry, signed so it cannot be changed.
- **Signing out** ends every session for that address on every device, copied cookies included: the store remembers when the address last signed out and refuses any session made before then.
- **When the store is down**, nobody is let in on the strength of the cookie alone.
- **The same answer** comes back whether or not an address has signed in before, and when the rate limit is hit, so the form cannot be used to test addresses.
- **What each person can see:** only their own locked board. The sync store key is a keyed hash of the signed-in address, so a session can only ever reach its own record. There are no admin accounts and no roles.

## 3. Data rules

The full public version is the [privacy page](../src/constants/content/pages.ts) (`PRIVACY`). Change both together.

| Data | Where it lives | Who can read it | How long |
| --- | --- | --- | --- |
| The squad: players' names, numbers, positions, injuries, line-ups | The coach's browser (`localStorage`) | Anyone with the device | Until the coach clears it |
| Synced board | Upstash, as an AES-GCM locked copy under a keyed hash of the address. The key stays on the coach's devices | Nobody at our end, Upstash included | Deleted when sync is turned off, or about 13 months after the last save |
| Used sign-in link ids | Upstash | Server only | 16 minutes |
| Last sign-out time | Upstash, under a keyed hash of the address | Server only | 180 days |
| Sign-in and waitlist counts | Upstash, under keyed hashes of the address and the connection | Server only | 1 hour |
| Club badges from plan links sent before 11 December 2026 | Upstash, under a hash of the picture | Anyone with an old plan link | 6 months after the last plan sent with it. Nothing new is kept |
| Waitlist and founding coach addresses | Brevo contact lists | Us | Until the person asks us to delete them, or leaves the list |
| Club plan payments | Stripe's hosted page. We receive name, email, club, billing address, never the card | Us and Stripe | 6 years, for accounts and VAT |
| Request logs: IP address, page, browser | Vercel | Us and Vercel | Vercel's log retention |
| Visit counts | Vercel Web Analytics and Speed Insights. No cookie, no identity | Us | Vercel's retention |

UK GDPR applies. Origin Social Ltd is the controller. Requests to see, correct or delete data go to the contact email on the privacy page and are answered within a month. The children's data stays on the coach's device or travels locked, and we never hold it in a form we can read. Keep it that way: any feature that would send a player's name to the server in readable form needs a new decision, a privacy page change, and probably a data protection impact assessment, before it is built.

## 4. Threat map

| What could go wrong | How it is stopped | Status |
| --- | --- | --- |
| Someone reads a coach's squad on our server | Squads are never on the server in readable form. Sync is locked on the device | Covered |
| Someone takes over a coach's sync by guessing or forging a session | Signed cookie, keyed store keys, one-time links, sign-out everywhere | Covered |
| A stolen cookie is used | `httpOnly` keeps it from page scripts. Signing out on any device kills it | Covered, but a stolen cookie works until the coach signs out |
| The sign-in form is used to flood someone's inbox or burn the Brevo quota | 5 per address, 20 per connection, an hour | Covered from 11 December 2026 |
| Bots fill the waitlist with junk addresses | Trap field, and 3 joins per address and 10 per connection an hour | Covered from 11 December 2026 |
| The sync store is filled with junk | Needs a session. 800,000 characters per address. One record per address | Covered. Many fake addresses could still each store one; watch Upstash size |
| Someone uploads files to the badge store | The upload route was removed on 11 December 2026. Only reads remain | Covered |
| A forged plan link draws something harmful on the preview | Codes are pattern checked, badges are checked as small PNGs before drawing, text is drawn as text | Covered |
| Script injection on the board | React escapes text. The one `dangerouslySetInnerHTML` escapes `</`. Board data is rebuilt by `readBoard` | Covered. No `script-src` CSP as a second wall |
| A leaked secret | Server only, never in git, never logged | Covered. Rotate on any suspicion |
| A known hole in a dependency | `npm audit --omit=dev` before each release | Covered. On 11 December 2026 Next.js went from 16.2.4 to 16.5.1 to close a critical advisory, including RCE in `next/og` (used for plan previews) and DoS in Server Actions (used for sign-in). `npm audit` then showed 0 |
| A shared device | Squad stays in the browser. The privacy page tells coaches to lock phones and use Start again on shared computers | Accepted |
| A squad link or file posted in a parents' group | The squad sits after the `#`, which never reaches us. The app warns before sharing | Accepted. It goes where the coach sends it |

No outside penetration test has been done. Before Gafferboard for clubs takes real club data, get one.

## 5. Launch checklist

Run before any release that touches the server, sign-in, sync, payments, stored data or dependencies.

- [ ] `npm audit --omit=dev` shows nothing high or critical, or each one is written down here with why it does not apply.
- [ ] `npm run typecheck`, `npm run lint` and `npm test` pass.
- [ ] No new `NEXT_PUBLIC_` variable holds a secret. `grep -rn "process.env" src` shows secrets only in `src/lib/server/` and server routes.
- [ ] Every new route or Server Action checks its input's type, length and pattern, and answers `no-store` if it returns anything private.
- [ ] Every new endpoint that writes, or sends email, has a rate limit.
- [ ] Nothing new sends a player's name, or anything else from the board, to the server unlocked.
- [ ] Nothing new logs a request body, an email address or a badge.
- [ ] The privacy page matches what is now stored, where and for how long. The data table above matches too.
- [ ] On the preview deployment: sign in, use the link twice (the second is refused), sign out on one device and check the other is signed out, turn sync on and off and check the locked copy is gone.
- [ ] Security headers are present on the live site: `curl -sI https://gafferboard.com | grep -iE "x-frame|content-security|strict-transport"`.

## Open items

1. Consider a `script-src` Content Security Policy, as a second wall against injected scripts.
2. Get a penetration test before Gafferboard for clubs holds club data.
