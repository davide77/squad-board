// Every string about signing in and the account page. The site speaks Hairdryer (brand.md);
// labels, buttons and anything about access stay straight.

import type { IconName } from "@/constants/icons";

export const ACCOUNT = {
  title: "Sign in",
  titleSignedIn: "Your account",
  description: "Sign in to Gafferboard with a link by email. No password.",
  signedOut: {
    heading: "Sign in.",
    lede: "Email in. Link out. Tap it on this phone. No password.",
    note: "Signing in tells us your email address. Your squad stays on this device unless you turn on sync, and then it is locked before it leaves.",
    label: "Email address",
    placeholder: "Your email",
    button: "Email me a link",
    sending: "Sending",
    sent: (email: string) => `Link sent to ${email}. Check your inbox. It works once, for 15 minutes.`,
    spam: "Nothing there? Check spam. Still nothing? Send it again.",
    again: "Send it again",
    invalid: "That email doesn't look right. Check it and go again.",
    failed: "That didn't send. Try again in a minute.",
  },
  link: {
    expired: "That link has run out. Send a new one.",
    invalid: "That link doesn't work. Send a new one.",
    used: "That link has been used. Each one works once. Send a new one.",
    failed: "That didn't work at our end. Send a new link and try again.",
  },
  /** The page the emailed link opens. Signing in takes a press, so an email app checking the link cannot use it up. */
  confirm: {
    title: "Sign in",
    heading: "Sign in.",
    as: (email: string) => `Signing in as ${email}.`,
    note: "The link works once. Not you? Close this page.",
    button: "Sign in",
    signingIn: "Signing in",
  },
  signedIn: {
    heading: "Signed in.",
    welcome: "You're in. Good.",
    as: "Signed in as",
    planLabel: "Plan",
    plan: "Free. One team.",
    planNote: "More than one team is coming for clubs. You're on this phone for six months, then it asks again.",
    board: "Open the board",
    signOut: "Sign out",
    signingOut: "Signing out",
    signOutNote: "Signing out here signs you out on every device.",
  },
} as const;

/**
 * Sync between the coach's own devices, on the account page and the page a pairing link opens.
 * Anything about data or access stays straight: it says what happens, plainly.
 */
export const SYNC = {
  heading: "Every device.",
  /** The row in the club sheet that leads to sync on the account page. */
  board: {
    label: "Sync",
    off: "Sync your phone and laptop",
    on: "Sync is on: add a device",
  },
  checking: "Checking sync",
  offline: "Can't reach sync right now. Your board is still saved on this device.",
  failed: "That didn't work. Check your signal and try again.",
  /** The second press on anything that deletes or replaces. */
  confirmYes: "Yes, carry on",
  cancel: "Cancel",
  off: {
    body: "Turn on sync and this board follows you to your phone, laptop or tablet. It is locked on this device before it is sent, with a key only your devices have. We can't read it.",
    button: "Turn on sync",
    busy: "Turning on",
  },
  elsewhere: {
    body: "Sync is on from another of your devices. To bring the board here, open Your account on that device, then scan its code or open its link on this one.",
  },
  keyChanged: {
    body: "Sync was started again from another device, with a new key. Add this device again from that one.",
  },
  replace: {
    button: "Use this device's board instead",
    confirm:
      "This replaces the synced board with the one on this device. Your other devices keep their own board, but they will need adding again to follow this one. Carry on?",
    busy: "Replacing",
  },
  on: {
    status: "Sync is on. This device is in.",
    addHeading: "Add a device",
    addBody: "Scan the code with the other device's camera, or send yourself the link and open it there. The link carries the key to your board, so keep it to yourself.",
    codeLabel: "QR code that adds another device to sync",
    copy: "Copy the link",
    copied: "Copied",
    stop: "Turn off sync",
    stopConfirm:
      "This deletes the synced copy from our server. Each device keeps the board it has now, but they stop following each other. Carry on?",
    stopBusy: "Turning off",
  },
  pair: {
    title: "Add this device",
    heading: "Adding this device.",
    done: "Added. Your board is on its way.",
    signIn: "One more step: sign in on this device with the same email address. The key is saved here and sync starts once you're in.",
    signInButton: "Sign in",
    board: "Open the board",
    bad: "That link isn't complete. Make a new one on your other device.",
  },
} as const;

/** The email with the link. Anything about access stays straight. */
export const SIGN_IN_EMAIL = {
  subject: "Your Gafferboard sign-in link",
  heading: "Your sign-in link",
  body: "Tap the button on the phone or computer you want to sign in on. The link works once, for 15 minutes.",
  button: "Sign in to Gafferboard",
  ignore: "Didn't ask for this? Ignore it. Nobody can sign in without this email.",
} as const;

/** One line of what a second team gets, with its icon. */
export interface TeamBenefit {
  readonly icon: IconName;
  readonly text: string;
}

const TEAM_BENEFITS: readonly TeamBenefit[] = [
  { icon: "squad", text: "Each team keeps its own squad, kits and line-ups." },
  { icon: "yourClub", text: "Switch teams with one tap, from the top of the board." },
  { icon: "teamSheet", text: "Call-ups and team sheets for every side, sent the same way." },
];

/**
 * Add a team: the button beside Customise your club, the row in the club sheet, and the sheet both open.
 * One team is free for good. More than one comes with the season pass, so for now the sheet is the waitlist.
 * The price is stated so the waitlist measures who would pay it, not only who is curious.
 */
export const MORE_TEAMS = {
  label: "Teams",
  button: "Add a team",
  heading: "Add a team",
  hint: "Run every side you coach from one board.",
  close: "Close",
  benefitsHeading: "What you get",
  benefits: TEAM_BENEFITS,
  free: "Your first team stays free. For good.",
  price: "£19.99 a season for all your teams.",
  when: "Coming for the 2027-28 season. Paid once a season, not every month.",
  prompt: "Want it first?",
  cta: "Leave your email and we'll tell you the day it's ready.",
} as const;

export const FOOTER_SIGN_IN = "Sign in";
