// Numeric config for the board.

// Kept from before the rename to Gafferboard: changing it would lose every saved board.
export const STORAGE_KEY = "squad-board:v1";

// The gaffer picked on the landing page, so a new board starts with the same one.
export const VOICE_STORAGE_KEY = "gafferboard:voice";

export const BOARD_CONFIG = {
  /** Wait after the last change before writing to localStorage. */
  saveDebounceMs: 350,
  /** Pointer travel before a press becomes a drag. */
  dragThresholdPx: 8,
  /** Distance from the viewport edge that starts auto-scroll while reordering. */
  edgeScrollZonePx: 90,
  /** The most the page scrolls in one frame, with the finger at the very edge. Slower the further in. */
  edgeScrollStepPx: 14,
  /** How far back the finger's speed is measured when a dragged player is let go. */
  velocityWindowMs: 80,
  clockTickMs: 1000,
  /** How far an arrow key moves a custom marker, in percent of the pitch. With Shift held, the bigger step. */
  markerStep: 2,
  markerBigStep: 10,
  /** A clock still running this long after it started was left on by mistake, so the board reopens it paused. */
  clockStaleMs: 4 * 60 * 60_000,
  /** Past this much on the match clock, Reset asks first: there is a real match's worth of minutes to lose. */
  resetAskAfterMs: 2 * 60_000,
  /** Minutes played are shown in whole minutes, so they need checking far less often. */
  minutesTickMs: 15000,
  /** Saved line-ups kept, newest first. */
  maxSavedLineups: 8,
  /** Cover names shown under a shirt and on the team sheet. */
  coverNamesShown: 2,
  shirtNumberMaxLength: 2,
  shirtLabelMaxLength: 10,
  /** Shows the getting-started card until the squad is bigger than this. */
  startCardUntil: 2,
  /** Players read from a pasted squad list. Anything past this is ignored. */
  pasteMaxPlayers: 40,
  /** Rows shown in the squad box on the start screen. */
  pasteRows: 9,
  /** How long the Gaffer's reaction stays in the bar under Pick the team before it gives way to the status line. */
  gafferQuietMs: 6000,
  /** The gap above and below the pinned pitch column. Matches spacer(4) on .board-step__centre in _board.scss. */
  stickyGapPx: 16,
  /** A pitch this short or shorter hides bench cover names, and the toggle with them. Matches $pitch-short in _pitch.scss. */
  pitchShortPx: 400,
  /** A phone pitch is never so short that two rows of a shape need closer than this: a small shirt and the
   *  name under it, with a little air. Read by pitchFitPx in lib/board/queries. */
  pitchRowPx: 60,
  /** What a short pitch gives up at the foot so the keeper has a row to itself. Matches $keeper-room in _pitch.scss. */
  keeperRoomPx: 32,
} as const;

// The club badge a coach can add. It is shrunk to a small square PNG in the browser,
// so it fits in localStorage and in the squad file next to everything else.
export const BADGE_CONFIG = {
  accept: "image/png,image/jpeg,image/webp,image/gif,image/svg+xml",
  /** Width and height of the stored badge. Sharp on the header crest and the shared picture. */
  size: 192,
  type: "image/png",
  /** A stored badge longer than this is not one we made, so it is dropped on read. */
  maxChars: 300_000,
  /** The board header crest, in CSS pixels. Mirrors .crest in components/_board.scss. */
  crestPx: 46,
  /**
   * The small copy that goes to another device. It is redrawn at each size and quality in turn until it
   * fits: WebP where the browser can write it, PNG where it cannot. Both still sharp at the header crest.
   */
  travel: {
    sizes: [64, 48, 40],
    qualities: [0.8, 0.6, 0.4],
    type: "image/webp",
    /** The most a shared link carries. A link has room; this keeps it easy to paste. */
    linkMaxChars: 12_000,
    /**
     * The most the badge QR code carries. A detailed crest needs over 2,000 even at 40px, and a QR code
     * holds under 2,950 at low error correction. A code this full reads off a Retina laptop screen; the
     * squad's own code is smaller, about 1,400, and reads off any screen.
     */
    codeMaxChars: 2_400,
  },
} as const;

/** The position picker beside a tapped position on a wider screen. Its width is mirrored in _picker.scss. */
export const PICKER_CONFIG = {
  widthPx: 320,
  /** Docked beside the pitch, the panel fills the room to the board's edge, but no narrower than this. */
  dockedMinPx: 280,
  /** Between the tapped position and the picker. */
  gapPx: 12,
  /** Between the pitch and a panel docked beside it: the gap between the squad list and the pitch,
   * spacer(8) on .board-step--no-right in _board.scss. */
  dockGapPx: 40,
  /** Kept clear of the window's edges. */
  edgePx: 16,
  /** How long a panel beside the pitch follows it every frame once shown: longer than MOTION.sheet. */
  settleMs: 800,
} as const;

// The squad message for the parents' group.
export const MESSAGE_CONFIG = {
  /** A Google Maps search for the address. Opens the Maps app on a phone, and WhatsApp previews it. */
  mapUrl: "https://www.google.com/maps/search/?api=1&query=",
  whatsappUrl: "https://wa.me/?text=",
  /** Opens the WhatsApp app on a laptop with nothing typed in, so the coach lands in a chat ready to paste. */
  whatsappApp: "whatsapp://",
  /** WhatsApp shows text between two of these in bold. The preview on the board does the same. */
  boldMark: "*",
  locale: "en-GB",
  addressRows: 2,
} as const;

/** "Sunday 4 October", the way a coach writes it. */
export const MESSAGE_DATE_FORMAT: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" };

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

// The cards at the top of the board that help keep it safe. One shows at a time.
export const KEEP_CONFIG = {
  /** The home screen card waits this long after the team is made, so it shows on a later visit. */
  homeAfterMs: 10 * MINUTE_MS,
  /** The backup card shows once the last squad file is older than this. */
  backupEveryMs: 28 * DAY_MS,
  /** This much on the match clock means a real match was played, so the first backup card need not wait. */
  matchPlayedMs: 20 * MINUTE_MS,
  /** Remembers, on this device only, that the coach closed the home screen card. */
  homeDismissedKey: "gafferboard:home-card-closed",
  /** Remembers that the coach was asked once to name the team before sending a sheet. */
  nameFirstKey: "gafferboard:name-first-asked",
} as const;

// The line-up picture shared from the team sheet panel. Portrait 4:5, the shape
// WhatsApp and Instagram show without cropping.
/**
 * A plan sent to another coach in a link: the shape, the plan's name, the note and the team. No players.
 * The link is /plan/<code>, which the server reads to draw the preview WhatsApp shows, so it never holds a player.
 */
export const PLAN_LINK_CONFIG = {
  /** The name in the board's address, /board#plan=..., which a plan link at /plan/<code> opens. */
  param: "plan",
  /** The coach's note and the plan's name are cut to these lengths, on the way out and on the way in. */
  noteMax: 120,
  nameMax: 40,
  teamMax: 40,
  /** The preview picture redraws this long after the coach stops typing the note. */
  previewDelayMs: 300,
} as const;

/**
 * The club badge on a plan link's preview picture. The board keeps the badge on the phone, so when a plan
 * is sent a small PNG copy is kept on the server, under a code made from the picture itself, and the link
 * carries only that code.
 */
export const PLAN_BADGE_CONFIG = {
  /** The sizes a badge was drawn at. The largest is the most a kept badge may be. Shown at 72px. */
  sizes: [128, 96, 64],
  maxChars: 80_000,
  /** Characters of the badge's SHA-256, in base64url, that name it. */
  idChars: 22,
  storeKey: "plan-badge",
  /** Kept this long after the last plan sent with it: about six months. Nothing new is kept. */
  ttlS: 60 * 60 * 24 * 182,
} as const;

export const PICTURE_CONFIG = {
  width: 1080,
  height: 1350,
  fileSuffix: "-line-up.png",
  type: "image/png",
  /** Pitch lines are the kit colour at this opacity, like --line on the board. */
  lineAlpha: 0.24,
  /** Bench names wrap onto at most this many lines. */
  benchLines: 2,
  /** Substitutions listed on the picture, most recent last. */
  subsShown: 5,
  /** The coach's note on the plan picture wraps onto at most this many lines. */
  noteLines: 2,
} as const;

// The toast fades in, holds and fades out over this time. The SCSS animation
// in components/_toast.scss uses the same duration: keep them in sync.
export const TOAST_MS = 1800;

/**
 * How long Undo stays offered after a change to the team. Long enough to spot a mis-tap on the touchline.
 * The line draining along the undo bar's foot reads it as --undo-ms (components/_board.scss).
 */
export const UNDO_MS = 8000;

// A longer line stays up long enough to read: this much per character, up to the cap.
export const TOAST_MS_PER_CHAR = 55;
export const TOAST_MAX_MS = 5000;

// The demo board on the landing page. Minutes jump forward with each change so
// the substitutions on the example team sheet read like a real second half.
export const LANDING_CONFIG = {
  /** The first change comes this long after half-time. */
  halfTimeMinute: 46,
  minutesPerChange: 6,
  /** Each change after the first comes a little later again. */
  extraMinutesPerSub: 3,
  fullTimeMinute: 90,
  /** How long the Copy button reads "Copied". Same length as the board's toast. */
  copiedMs: TOAST_MS,
} as const;

/**
 * The email lists, contact lists in Brevo. The server adds each address through Brevo's API with
 * BREVO_API_KEY, to the list numbered in the environment variable named under `lists` (see .env.example).
 */
export const WAITLIST_CONFIG = {
  endpoint: "https://api.brevo.com/v3/contacts",
  /** Longest address an email can have. */
  maxEmail: 254,
  /** A field people never see: a bot that fills it in is thanked and ignored. */
  trapField: "website",
  /** The hidden field that says which list the form joins. */
  listField: "list",
  /** Each list, and the environment variable that holds its number in Brevo. */
  lists: {
    club: "BREVO_WAITLIST_LIST_ID",
    founding: "BREVO_FOUNDING_LIST_ID",
  },
  /** Joins an hour, per address and per connection, so nobody can fill the lists with junk. */
  rate: {
    toKey: "gb:rate:join:to:",
    fromKey: "gb:rate:join:from:",
    perAddress: 3,
    perConnection: 10,
    windowS: 60 * 60,
  },
} as const;

export type WaitlistList = keyof typeof WAITLIST_CONFIG.lists;

/**
 * The thank-you to the coaches who found Gafferboard first. Only a board made on this device before
 * `before` sees the card, so it can never be shown to someone who arrived later. Boards from before
 * createdAt was kept (0) were made earlier still, so they count.
 */
export const FOUNDING_CONFIG = {
  /** Midnight at the start of 16 October 2026, UK time. */
  before: Date.UTC(2026, 9, 15, 23),
  /** Remembers, on this device only, that the card was closed or the coach joined. */
  closedKey: "gafferboard:founding-card-closed",
  /**
   * The card waits for this many matches played to the end, because a coach who has run two knows what
   * the board is worth. Shown before that, it reached 5 coaches from October to December 2026 and none joined.
   */
  afterFullTimes: 2,
  /** How many times full time has been called on this device. Only the count, never the match. */
  fullTimesKey: "gafferboard:full-times",
} as const;

/**
 * Sign-in by email link. No password and no account database: the link and the session are both
 * signed with AUTH_SECRET, and the link is sent through Brevo's email API with BREVO_API_KEY from
 * BREVO_SENDER_EMAIL (see .env.example). Upstash remembers which links were used and when an address
 * last signed out, so a link works once and signing out ends every copy of the session.
 */
export const AUTH_CONFIG = {
  emailEndpoint: "https://api.brevo.com/v3/smtp/email",
  /** The name the sign-in email comes from. */
  senderName: "Gafferboard",
  /** How long the link in the email works. */
  linkMinutes: 15,
  /** How long a phone stays signed in. Roughly one season. */
  sessionDays: 180,
  /** The one cookie Gafferboard sets, and only once someone signs in. Strictly necessary, so no banner. */
  cookie: "gb_session",
  /** The query the link carries its token in. */
  tokenParam: "token",
  /** Back on the account page after a link, saying how it went. */
  statusParam: "link",
  /** Store keys: a used link by its id, and an address's last sign-out by a keyed hash of it. */
  usedLinkKey: "gb:link:",
  signedOutKey: "gb:out:",
  maxEmail: 254,
  trapField: "website",
  /**
   * Sign-in emails, so nobody can use the form to flood someone's inbox or spend the Brevo quota.
   * Counted per address and per connection, each under a keyed hash, never the address or IP itself.
   */
  rate: {
    toKey: "gb:rate:to:",
    fromKey: "gb:rate:from:",
    perAddress: 5,
    perConnection: 20,
    windowS: 60 * 60,
  },
} as const;

/**
 * Sync between a coach's own devices. The board is locked on the device with a key the server never
 * sees, and only the locked copy is stored, under a keyed hash of the signed-in address. A new device
 * gets the key from a link or QR code made on a device that has it, after the #, which never reaches us.
 */
export const SYNC_CONFIG = {
  /** This device's key and how far it has synced. Never sent anywhere. */
  localKey: "gafferboard:sync",
  /** The board this device had before a newer one from another device replaced it. Kept here only. */
  previousKey: "gafferboard:sync:previous",
  /** The route handler that keeps the locked copy. */
  endpoint: "/api/sync",
  /** Store key for an address's locked board, followed by a keyed hash of the address. */
  storeKey: "gb:sync:",
  /** A locked board left untouched this long is dropped. Refreshed on every save. About 13 months. */
  storeTtlS: 400 * 86_400,
  /** Wait after the board saves on this device before sending the locked copy. */
  pushDebounceMs: 2_000,
  /** While the board is open and in view, look for a newer copy this often. */
  pollMs: 60_000,
  /** A locked board longer than this is refused. Well above a full squad with a badge. */
  maxBlobChars: 800_000,
  /** Where the key sits in the pairing link's #. */
  keyParam: "k",
  /** AES-GCM with a 256-bit key and a 96-bit nonce, as Web Crypto names them. */
  keyBytes: 32,
  ivBytes: 12,
  /** The board is squeezed before it is locked: the same compression the squad link uses. */
  compression: "gzip",
  /** How many characters of the key's fingerprint the server keeps, to tell keys apart. */
  keyIdChars: 16,
} as const;

/** Screens laid out as a phone: below the md breakpoint (900px, see _breakpoints.scss). Change both together. */
export const PHONE_QUERY = "(max-width: 899.98px)";

// When the hero's clips may start downloading. The page itself comes first, so on a weak
// touchline signal the words and buttons never wait behind a video.
export const VIDEO_CONFIG = {
  /** Wait this long after the page has loaded before a clip starts to download. */
  afterLoadMs: 1500,
  /** Connections too slow for video at all. The poster stays. Reported by Chrome and Android only. */
  slowConnections: ["slow-2g", "2g"],
  /** Screens that get the phone copy of each clip. */
  phoneQuery: PHONE_QUERY,
} as const;

// The Gaffer's clip in the homepage hero: the full width on a phone, half the page
// beside the headline from the md breakpoint (900px, see _breakpoints.scss).
export const ONBOARDING_CONFIG = {
  mediaSizes: "(max-width: 900px) 100vw, 50vw",
} as const;

// Each chapter of the homepage story stays up this long before the next one. The
// tab's progress bar reads it as --story-ms, and the next chapter comes when it fills.
export const STORY_DURATION_MS = 9000;

// Visitor counts, through Vercel Web Analytics: no cookies, and the script is served from gafferboard.com.
// Page views work on every Vercel plan. Custom events (a board started, a sheet sent) need Pro,
// which the team is on. Set `events` to false to stop them, and the privacy page follows.
export const ANALYTICS_CONFIG = {
  events: true,
} as const;

/** Every custom event the board sends, and the one property each may carry. Never a name from the board. */
export const ANALYTICS_EVENTS = {
  boardStarted: "Board started",
  /** What went to whom. Each carries the age group and how it went out: two properties, Pro's most per event. */
  callUpSent: "Call-up sent",
  resultSent: "Result sent",
  pictureShared: "Picture shared",
  /** The whistle for the break. */
  halfTime: "Half time",
  /** The match clock started from zero: a real match, not a look round. */
  clockStarted: "Clock started",
  /** Full time called: a match played to the end. */
  fullTime: "Full time",
  /** A saved board opened again, with the days since it was last open. A coach coming back. */
  boardReopened: "Board reopened",
  /**
   * The first use of the board in a calendar week, Monday to Sunday, with the weeks since it was last
   * used. "1 week" is a coach back for the next matchweek: the "a third come back" test, measured directly.
   */
  weekActive: "Week active",
  /** A squad sent to another device by link or QR code, and one opened from it. */
  squadSent: "Squad sent",
  squadReceived: "Squad received",
  /** A plan sent to another coach, as a picture or a link, with how; and one added from a link. */
  planShared: "Plan shared",
  planLinkShared: "Plan link shared",
  planAdded: "Plan added",
  /** Add a team opened, with where from: how many coaches want a second team, before it is built. */
  teamsOpened: "Teams opened",
  /** The founding coach card, with what happened: shown, joined or closed. */
  founding: "Founding coach",
} as const;

/** What happened to the founding coach card. */
export const FOUNDING_DID = { shown: "Shown", joined: "Joined", closed: "Closed" } as const;

/** Where Add a team was opened from. */
export const TEAMS_FROM = { header: "Header", club: "Club sheet" } as const;

/**
 * Moving the board to another device. The squad rides in the address after the #, which a browser
 * never sends to a server, so nothing about the players reaches us.
 */
export const HANDOFF_CONFIG = {
  /** The name in the address: /board#squad=... */
  param: "squad",
  /** The badge, beside the squad in a shared link, or on its own in the badge QR code. */
  badgeParam: "badge",
  /** Which team the badge-only code is for, so it never lands on another team's board. */
  teamParam: "team",
  /** Set when the sending device has a badge the code could not carry, so the phone can ask for it. */
  badgeBehindParam: "b",
  /** Squeezes the squad so a full matchday fits in a QR code. */
  compression: "deflate-raw",
  /** Low error correction keeps the code coarse enough to scan off a laptop screen. */
  ecc: "L",
  /** The light margin round the code, in modules, that a camera needs to find it. */
  border: 3,
} as const;

/**
 * When the board was last opened, kept on this device only, so a return can be counted without
 * knowing who anyone is. Only the band below is ever sent, never the time. Only written while events are on.
 */
export const LAST_OPENED_KEY = "gafferboard:last-opened";

/**
 * The gap a "Board reopened" reports, first band that fits. `underDays` is exclusive.
 * 7 to 13 days is the coach back for the next match; that is the number to run it by.
 */
export const REOPEN_GAPS = [
  { underDays: 1, label: "same day" },
  { underDays: 7, label: "1 to 6 days" },
  { underDays: 14, label: "7 to 13 days" },
  { underDays: Infinity, label: "14 days or more" },
] as const;

/**
 * The last week the board was used, as a week number, kept on this device only. Only the band below
 * is sent. Only written while events are on.
 */
export const LAST_ACTIVE_WEEK_KEY = "gafferboard:last-active-week";

/** The weeks a "Week active" reports, first band that fits. `underWeeks` is exclusive. */
export const WEEK_GAPS = [
  { underWeeks: 2, label: "1 week" },
  { underWeeks: 3, label: "2 weeks" },
  { underWeeks: Infinity, label: "3 weeks or more" },
] as const;

/** A "Week active" from a board with no week stored yet: a coach's first week. */
export const FIRST_WEEK = "first week";

/** The age on a "Clock started" from a board made before age groups existed. */
export const AGE_NOT_SET = "Not set";

export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[keyof typeof ANALYTICS_EVENTS];

/** What went out to the parents, and how. Two properties, the most Vercel Pro keeps per event. */
/** How a call-up, result or picture went out. */
export const SENT_HOW = { whatsapp: "WhatsApp", copy: "Copied", shared: "Shared", downloaded: "Downloaded" } as const;
export type SentHow = (typeof SENT_HOW)[keyof typeof SENT_HOW];

/**
 * The founding club offer: the club plan for the 2027-28 season at £99 including VAT, for the first 20 clubs.
 * A Stripe payment link on Origin Social Ltd's live account, created 10 December 2026. Stripe closes it by
 * itself after `places` payments, so the site never has to count.
 */
export const FOUNDING_CLUB = {
  payUrl: "https://buy.stripe.com/5kQeVea6V2KCftO1c4eZ200",
  places: 20,
} as const;
