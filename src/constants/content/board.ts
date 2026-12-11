// Every string on the board. Players are never gendered: squads can be boys, girls or mixed.

export type NameStyle = "first" | "initials" | "full" | "last";

export const NAME_STYLES: readonly { readonly key: NameStyle; readonly label: string }[] = [
  { key: "first", label: "First names" },
  { key: "initials", label: "Initials" },
  { key: "full", label: "Full names" },
  { key: "last", label: "Surnames" },
];

/** Shown where a player has no shirt number, or a position is empty on the team sheet. */
export const NO_NUMBER = "-";

export const UNDO = {
  button: "Undo",
} as const;

/** Read out while the board's skeleton stands in for it. */
export const LOADING = {
  board: "Loading your board",
} as const;

/** The Gaffer's line at the top of each step. */
export const GAFFER_LINE = {
  /** Names his avatar for a screen reader, as the line beside it is unlabelled. */
  label: "The Gaffer",
} as const;

/** The three matchday steps along the top of the board. Numbered, so the order reads at a glance. */
export const STEPS = {
  label: "Matchday steps",
  items: [
    { key: "pick", n: "1", label: "Pick the team", short: "Pick" },
    { key: "match", n: "2", label: "Matchday", short: "Matchday" },
    { key: "full", n: "3", label: "Full time", short: "Full time" },
  ],
  /** The Matchday tab while the clock runs, so the way back to the match is never lost. */
  liveLabel: (time: string) => `Matchday, ${time} played`,
} as const;

export const HEADER = {
  teamLabel: "Team name",
  /** An unnamed board, straight off the start screen, asks for its name here. */
  teamPlaceholder: "Name your team",
  clockLabel: "Match clock",
  /** Opens the club sheet (Customise your club): the settings set once a season, out of the weekly column. */
  club: "Club settings",
  /** The same button on a phone, where the header has room for one word. */
  clubShort: "Club",
  /** The match line under the team name opens the call-up sheet. Empty, it asks for the match. */
  addMatch: "Add this week's match",
  /** The match line is one button, with a pencil: the details and the call-up to the parents sit behind it. */
  matchLabel: (summary: string) => `Match details: ${summary}. Edit`,
  start: "Start",
  pause: "Pause",
  resume: "Resume",
} as const;

/** The board's menu and the backup status, at the far end of the top bar. */
export const BOARD_MENU = {
  /** The menu button's name for a screen reader. */
  label: "Menu: open on your phone, add a team",
  /** The same, on a phone, when the squad has not been exported lately: the dot on the button says so. */
  labelDue: "Menu. Squad not backed up",
  heading: "Menu",
  /** Beside the menu while a fresh squad file is due. Gone once one is exported. */
  notBackedUp: "Not backed up",
  exportSquad: "Export squad",
  statusLabel: "Not backed up. Export a squad file",
} as const;

export const SHAPE = {
  /** The first stop for a keyboard on the board: past the header and the squad list, straight to the positions. */
  skipToPitch: "Skip to pitch",
  formationLabel: "Formation",
  movePositions: "Move positions",
  doneMoving: "Done moving",
  resetShape: "Reset shape",
  /** In the toolbar above the pitch: sends what is on the pitch now to another coach. */
  sendToCoach: "Send to a coach",
  hint: "Tap a position to see who can play there. Drag works too.",
  moveHint: "Drag the markers anywhere on the pitch, or tab to one and use the arrow keys. Each one takes its role from where it sits.",
  /** Names the area round the pitch for a screen reader, as it has no visible heading. */
  label: "Shape",
  /** The toggle's words beside its icon, and its name on a phone, where it shows the icon alone. */
  cover: "Who covers",
  /** Under the pitch while cover names are on: the usual hint, then what the small names under each player are. */
  coverHint: "Tap a position to see who can play there. The small names are who can cover it.",
  /** Added to a position's label while cover names are on. */
  coverNote: (names: string) => `, covered by ${names}`,
  slotEmpty: (role: string) => `${role}, empty`,
  /** Said after an arrow key moves a custom marker, as its role can change with where it sits. */
  markerNow: (role: string) => `Now ${role}`,
  /** Starts with what the slot shows, number then name, so voice control matches it. */
  slotFilled: (num: number | string, name: string, role: string, captain = false) =>
    `${num} ${name}, ${role}${captain ? ", captain" : ""}`,
  /** Added to a position's label while a player is picked: how well they fit it. */
  fitNote: { 2: ", plays there", 1: ", at a push" } as Readonly<Record<number, string>>,
} as const;

/** Pick the team's line-ups menu, the way on to the match, and starting over. */
export const PICK = {
  /** "Strongest XI", from planName, which knows the age group. */
  strongestHeading: (plan: string) => plan.charAt(0).toUpperCase() + plan.slice(1),
  planSame: (plan: string, shape: string) => `This is your ${plan}, in ${shape}.`,
  planChanged: (plan: string) => `Changed from your ${plan}.`,
  planNone: (plan: string) => `No ${plan} saved yet. Pick it, then save it here.`,
  saveStrongest: "Save as strongest",
  backToStrongest: "Back to strongest",
  startOver: "Start over",
  /** The words beside the Start over icon in the toolbar, so it is not mistaken for undo. */
  reset: "Reset",
  newMatchday: "New matchday",
  clearPitch: "Clear the pitch",
  newMatchdayText:
    "Clears the call-ups, the clock, the subs, the score and this week's match details. The squad, injuries and your strongest side stay.",
  clearPitchText: "Takes everyone off the pitch. The squad stays.",
  newMatchdayConfirm: "Start a new matchday",
  clearPitchConfirm: "Clear the pitch",
  keep: "Keep it",
  backConfirm: "Go back to it",
  /** The menu at the end of the shape toolbar that holds starting over. */
  /** The start-over button's name for a screen reader: it is an icon alone. */
  startOverLabel: "Start over: new matchday or clear the pitch",
} as const;

/** The bar along the foot of Pick the team: where the team stands, and the two ways on. */
export const PICK_BAR = {
  label: "Ready to go",
  ready: (on: number, bench: number, out: number) =>
    `${on} starting \u00b7 ${bench} on the bench \u00b7 ${out} not called up`,
  checks: (n: number) => (n === 1 ? "1 thing to check" : `${n} things to check`),
  sendCallUp: "Send call-up to parents",
  /** Opens Send to a coach: the line-up picture with a note. Icon only on a phone. */
  lineupPicture: "Send to a coach",
} as const;

/** On a phone the squad list is a sheet, opened from a bar under the pitch that says where the squad stands. */
export const SQUAD_BAR = {
  /** The same line as the bar along the foot on a laptop, PICK_BAR.ready. */
  label: (on: number, bench: number, out: number) => PICK_BAR.ready(on, bench, out),
  open: "Open the squad list",
  close: "Close the squad list",
} as const;

/** The Send call-up sheet: this week's match, the message as the parents will read it, and the send buttons. */
export const CALL_UP = {
  heading: "Send call-up",
  previewHeading: "What the parents see",
  close: "Close",
} as const;

export const ZONES = {
  bench: "Bench",
  pool: "Not called up",
  removed: "Removed from the squad",
  bringBack: "Bring back",
  restore: (name: string) => `Bring ${name} back`,
  deleteForGood: (name: string) => `Delete ${name} for good`,
  deleteConfirm: "Delete for good",
  keep: "Keep them",
} as const;

export const SQUAD = {
  heading: "Squad",
  /** The list in three runs, each under a small divider: who starts, who is on the bench, and who is not called up. */
  groups: [
    { key: "xi", label: "Starting" },
    { key: "bench", label: "Bench" },
    { key: "rest", label: "Not called up" },
  ],
  /** On a row, for a starter playing somewhere they do not play. */
  playing: (role: string) => `Playing ${role}`,
  /** The chip on a row for a player with no shirt number. */
  noNumber: "-",
  noNumberLabel: "No shirt number",
  count: (n: number) => `${n} ${n === 1 ? "player" : "players"}`,
  startTitle: "Getting started",
  startSteps: [
    "Put your club or team name at the top of the page.",
    "Add your players below, with their shirt numbers.",
    "Tap each one to set the positions they play.",
    "Tick who is called up, then tap a position on the pitch to pick your team.",
  ],
  pickedCount: (picked: number, total: number, injured: number, away: number) =>
    `${picked} of ${total} called up` +
    (injured ? `, ${injured} injured` : "") +
    (away ? `, ${away} unavailable` : ""),
  callUpEveryone: "Call up everyone",
  clearCallUps: "Untick everyone",
  empty: "No players yet. Add the squad below.",
  noPosition: "no position set",
  status: {
    xi: "Starting",
    bench: "Bench",
    pool: "Called up",
    out: "Not called up",
    inj: "Injured",
    una: "Unavailable",
    trn: "Missed training",
  },
  reorder: (name: string) => `Reorder ${name}. Drag, or use the up and down arrow keys.`,
  calledUp: (name: string) => `${name} called up`,
  editLabel: (name: string) => `Edit ${name}`,
  numberLabel: "No.",
  nameLabel: "Name",
  sides: [
    { key: "L", label: "Left" },
    { key: null, label: "Either" },
    { key: "R", label: "Right" },
  ],
  shirtLabelHint: "Shirt label, used when shirts are labelled by initials",
  shirtLabelPlaceholder: "Shirt label",
  /** Match time so far, after the positions, once the clock has started. */
  minutes: (m: number) => `${m} min`,
  addNumberLabel: "Shirt number",
  addNumberPlaceholder: "No.",
  addNameLabel: "Player name",
  addNamePlaceholder: "Player name",
  /** Opens the number and name fields under the list. */
  addPlayer: "Add player",
  /** Add pressed with the name empty. */
  addNameMissing: "Type the player's name, then press Add.",
  add: "Add",
  warnDupes: (nums: readonly string[]) =>
    `Shirt ${nums.join(" and ")} ${nums.length > 1 ? "are each on two players." : "is on two players."}`,
} as const;

/** One note above the squad for everyone without a position, and the quick sheet that works through them. */
export const SET_POSITIONS = {
  note: (n: number) => (n === 1 ? "1 player needs a position" : `${n} players need positions`),
  open: "Set positions",
  heading: "Set positions",
  progress: (at: number, of: number) => `${at} of ${of}`,
  back: "Back",
  next: "Next player",
  done: "Done",
  close: "Close",
} as const;

/** The first screen on an empty board. */
export const START = {
  heading: "Create your team",
  intro: "One player per line. Numbers and positions if you've got them.",
  ageLabel: "Age group",
  agePrompt: "Choose an age group",
  ageOption: (label: string, format: string) => `${label} \u00b7 ${format}`,
  /** Opens the age list again when the age came from the homepage. */
  ageChange: "Change",
  ageChangeLabel: "Change the age group",
  ageHint: "Sets the format, and whether everyone gets equal time. You can change both later.",
  countNeedsAge: "Choose an age group first.",
  squadLabel: "Your squad",
  squadPlaceholder: "1 Alex GK\n2 Charlie\n3 Sam\n4 Jamie\n5 Riley\n...",
  squadHint: "Copy it straight from WhatsApp, your notes or a spreadsheet.",
  countNone: "Add at least one player.",
  count: (n: number, starting: number) =>
    n <= starting
      ? `${n} ${n === 1 ? "player" : "players"}, all starting.`
      : `${n} players. ${starting} start, ${n - starting} on the bench.`,
  countCapped: (max: number) => `Only the first ${max} are used.`,
  submit: "Pick my team",
  /** Under the button: what comes after. */
  afterSubmit: "Name the team and add a badge on the board.",
  lookHeading: "Just having a look?",
  example: "Try the example team",
  /** For the coach who set the team up on a laptop and has opened the board on their phone. */
  handoffHint: "Set up on your laptop? Open Customise your club there, tap Send the squad and scan the code with this phone.",
  importHint: "Or import a squad file you exported.",
  privacy: "No account needed. Your squad stays on this device.",
} as const;

/** Asked once, the first time an unnamed team's sheet is about to go out. */
export const NAME_FIRST = {
  label: "Name your team first",
  line: "Name your team first? Parents see it at the top.",
  nameIt: "Name it",
  sendAnyway: "Send anyway",
  /** Once the name is in: the sheet the coach meant to send is still waiting. */
  named: "Named. Send it.",
  send: "Send",
} as const;

/** The cards at the top of the board that help keep it safe. */
export const KEEP = {
  homeTitle: "Keep your board safe",
  homeBody: "Add Gafferboard to your home screen. It opens like an app, and your phone won't tidy the board away.",
  homeIos: "Tap Share, then Add to Home Screen.",
  homeOther: "Open your browser menu, then Add to Home screen.",
  homeInstall: "Add to home screen",
  backupTitle: "Keep a copy",
  /** The first backup card, the first time the board opens after a match. */
  backupAfterMatchTitle: "Match done. Keep a copy?",
  backupNever: "You haven't saved a squad file yet. Keep one somewhere safe in case this phone is lost or reset.",
  backupOld: "Your last squad file is a few weeks old. Save a fresh one to keep it up to date.",
  later: "Not now",
} as const;

/**
 * The thank-you to the coaches who found Gafferboard first, at the top of their board, once. The thanks
 * speaks in the coach's chosen voice; the offer, the field and the buttons stay straight (brand.md).
 */
export const FOUNDING = {
  hairdryer: {
    title: "You were here early",
    body: "Before most had heard of us. That counts. Thanks.",
    joined: "Noted. Founding coach. We'll be in touch.",
  },
  arm: {
    title: "Thank you, Coach",
    body: "You were one of the very first coaches on Gafferboard, before most people had heard of it. That means a lot to us.",
    joined: "Lovely stuff. You're a founding coach now. We'll be in touch.",
  },
  prompt: "Be a founding coach.",
  cta: "Leave your email for a founding price when the season pass comes, and first look at anything new. Nothing else, and you can leave any time.",
  label: "Email address for founding coaches",
  close: "Close",
} as const;

/** The made-up team a coach can try the board with. The players come from the landing demo. */
export const EXAMPLE = {
  team: "Ashford Juniors",
  /** Under 12s play 9-a-side, the format most junior coaches have, so the example plays it too. */
  age: "U12",
  /** A shape from FORMATS["9v9"].shapes in football.ts. */
  shape: "3-2-3",
  /** The made-up squad, starters first in the order they fill the shape, then the bench. */
  squad: [
    { num: 1, name: "Alex", pos: ["GK"] },
    { num: 5, name: "Riley", pos: ["CB"] },
    { num: 4, name: "Jamie", pos: ["CB"] },
    { num: 2, name: "Charlie", pos: ["CB", "FB"] },
    { num: 6, name: "Frankie", pos: ["CM", "CDM"] },
    { num: 8, name: "Robin", pos: ["CM"] },
    { num: 7, name: "Remi", pos: ["W"] },
    { num: 9, name: "Taylor", pos: ["ST"] },
    { num: 11, name: "Nico", pos: ["W"] },
    { num: 12, name: "Morgan", pos: ["W"] },
    { num: 14, name: "Jordan", pos: ["CM"] },
    { num: 15, name: "Sol", pos: ["CB"] },
    { num: 16, name: "Kit", pos: ["ST"] },
    { num: 17, name: "Ash", pos: ["FB", "CB"] },
    { num: 18, name: "Rowan", pos: ["GK"] },
  ],
  fixture: "v Northgate",
  competition: "league",
  /** Times and kit for the example's squad message. No address: a made-up team has no ground. */
  match: { kickoff: "10:30", meet: "09:45", kit: "Pink kit" },
  note: "This is an example team. Play with it as much as you like.",
  ownTeam: "Start my own team",
  /** The example plays in its own colour, so it never looks like the coach's board. A name from KIT_COLOURS. */
  kit: "Pink",
  /** The sheet the example opens in, over the start screen. */
  sheetTag: "Example team",
  sheetNote: "Made up. Tap, drag, sub. Your team's safe.",
  close: "Close example",
} as const;

export const SUBS = {
  heading: "Substitutions",
  for: "for",
} as const;

/** The drawer that edits one player, from the Edit button in the squad list. */
export const DRAWER = {
  label: "Edit player",
  newPlayer: "New player",
  close: "Close",
  numberClash: (num: string, names: string) => `Shirt ${num} is also on ${names}.`,
  positionsHeading: "Positions",
  positionsHint: "Tap every position they can play. The first one you tap is their main position.",
  main: "Main",
  sideHint: "Which side for full-back and wing",
  listedAs: "Listed as",
  captainHeading: "Captain",
  /** A toggle: pressed, this player wears the armband. Picking another moves it to them. */
  captain: "Captain",
  captainHint: "Gets a C on the pitch, in the list and in the call-up.",
  weekHeading: "This week",
  statuses: [
    { key: "available", label: "Available" },
    { key: "inj", label: "Injured" },
    { key: "una", label: "Unavailable" },
    { key: "trn", label: "Missed training" },
  ],
  done: "Done",
  remove: "Remove from squad",
  removeText: (first: string) => `Takes ${first} out of the squad and off the pitch. You can bring them back from the list.`,
  removeConfirm: "Remove",
  keep: "Keep them",
} as const;

/** Matchday: the clock, the bench, the change in progress, and the log. */
export const MATCH = {
  clockLabel: "Match clock",
  running: "Clock running",
  firstHalf: "First half",
  secondHalf: "Second half",
  atBreak: "Half time",
  halfTime: "Half time",
  startSecondHalf: "Second half",
  /** The bench tray docked under the pitch on a phone. */
  trayFor: (off: string) => `On for ${off}`,
  trayHint: "Bench · tap a player on the pitch first",
  trayLabel: (name: string, off: string) => `${name}, on for ${off}`,
  stopped: "Clock stopped",
  notStarted: "Not started",
  kickOff: "Kick off",
  pause: "Pause",
  resume: "Resume",
  fullTime: "Full time",
  reset: "Back to kick-off",
  resetText: "Takes the match back to before kick-off: the team you started with, the clock at 0:00, no subs and 0-0.",
  resetConfirm: "Go back",
  keep: "Keep it",
  benchHeading: "Bench",
  benchHint: "Tap a player on the pitch, then bring someone on.",
  benchFor: (off: string) => `Who's coming on for ${off}?`,
  on: "On",
  onFor: (off: string) => `On for ${off}`,
  /** A called-up player who is not on the bench, still free to come on. */
  calledUp: "Called up",
  injuredHeading: "Injured",
  injured: "Injured",
  changeTitle: "Make a change",
  changeHint: "Tap the player coming off.",
  offTitle: (name: string, mins: number) => `${name} · ${mins}' played`,
  offHint: "Pick who comes on from the bench.",
  offInjuredHint: "Marked injured. They won't go back on the bench.",
  cancel: "Cancel",
  played: (mins: number) => `${mins}' played`,
  minute: (m: number) => `${m}'`,
  subOn: "on",
  subOff: "off",
  subInjured: "injured",
  minutesHeading: "Minutes played",
  noChanges: "No changes yet.",
} as const;

export const SAVED = {
  /** The toolbar button above the pitch that opens the strongest side and the saved plans. */
  button: "Line-ups",
  heading: "Saved line-ups",
  nameLabel: "Name this line-up",
  namePlaceholder: "e.g. Plan A, press high",
  save: "Save plan",
  load: "Load",
  delete: (name: string) => `Delete ${name}`,
  defaultName: (formation: string) => `${formation} line-up`,
  /** Beside each saved line-up: sends that plan to another coach. */
  share: (name: string) => `Send ${name} to a coach`,
} as const;

/** The Send to a coach sheet: a plan as a picture or a link, for another coach and never the parents. */
export const SHARE_PLAN = {
  heading: "Send to a coach",
  hint: (name: string) => `${name}. The shape, your players and your note. For a coach, never the parents.`,
  close: "Close",
  noteLabel: "A line for the other coach",
  notePlaceholder: "e.g. Press high. Full-backs stay home.",
  previewAlt: "The plan picture, as the other coach will see it.",
  making: "Drawing the picture",
  whatsapp: "Send on WhatsApp",
  /** On a laptop, where a link can't carry the picture: the button says both things it does. */
  whatsappLaptop: "Copy picture, open WhatsApp",
  /** The keys that paste, named for the keyboard in front of the coach. */
  pasteKeys: { mac: "Cmd+V", other: "Ctrl+V" },
  copy: "Copy",
  /** Under the buttons on a phone, where Send opens the share sheet. */
  captionHint: "The picture goes with a short line under it. The line is copied too, in case WhatsApp leaves it off.",
  /** Under the buttons on a laptop, where Send copies the picture and opens WhatsApp. */
  pasteHint: (keys: string) => `WhatsApp opens. Pick the chat, press ${keys} to put the picture and its line in, then send.`,
  /** The line under the picture: the plan in bold with its shape and format, then who made it. */
  captionBy: (team: string) => `Made with Gafferboard by ${team}`,
  captionPlain: "Made with Gafferboard",
  captionSite: "gafferboard.com",
  /** The picture's file name ends with this. */
  fileSuffix: "-plan.png",
} as const;

/** A plan link opened on a board: the plan from another coach, and what to do with it. */
export const INCOMING_PLAN = {
  heading: "A plan from another coach",
  from: (team: string) => `A plan from ${team}`,
  fits: (format: string) => `${format} · fits your board`,
  wrongFormat: (format: string, mine: string) => `Made for ${format}. Your board is ${mine}, so it won't load here.`,
  body: "The shape only. Your squad stays as it is: load the plan from Line-ups and put your own players in.",
  waiting: (name: string) => `${name} is waiting. Set up your squad first, then add it to Line-ups.`,
  add: "Add to my line-ups",
  notNow: "Not now",
  ok: "OK",
} as const;

/** The page a plan link lands on, and what WhatsApp shows when the link is sent. */
export const PLAN_PAGE = {
  /** The preview's title: the plan's name and its shape. */
  title: (name: string, formation: string) => `${name} \u00b7 ${formation}`,
  /** The preview's line under the title: who sent it (INCOMING_PLAN.from), the format, then the coach's note. */
  description: (from: string, format: string, note: string) => [`${from} \u00b7 ${format}.`, note].filter(Boolean).join(" "),
  imageAlt: "A plan from another coach: the shape, drawn on a pitch",
  opening: "Opening the plan on your board",
  open: "Open the plan",
  /** In place of the team when the sender's board had no name. */
  anotherCoach: "another coach",
} as const;

export const SHEET = {
  /** The last line of the copied sheet, when the coach leaves it on. How other coaches find Gafferboard. */
  credit: "Made with gafferboard.com",
  creditLabel: "End with \u201cMade with gafferboard.com\u201d",
  pictureFooter: "gafferboard.com",
  /** Between the fixture, the day and the kick-off on the line-up picture. */
  pictureJoin: " \u00b7 ",
  /** Heads a message or picture from a board with no team name yet. */
  fallbackTitle: "Matchday",
  bench: "Bench",
  subs: "Substitutions",
  /** Heads the bench on the plan picture: what another coach calls them. */
  planSubs: "Subs",
  /** Heads the coach's line on the plan picture. */
  noteLabel: "Coach's note",
} as const;

/** The Full time step: the result for the parents, or the picture for the coaches. */
export const FULL = {
  kindsHeading: "What to send",
  kinds: [
    {
      key: "result",
      when: "For the parents",
      title: "The result",
      body: "The full-time score and the player of the match. Worth passing on.",
    },
    {
      key: "picture",
      when: "For the coaches",
      title: "Line-up picture",
      body: "The shape and who started. Not for the parents' group.",
    },
  ],
  resultHeading: "The result",
  fullTime: "Full time",
  us: (team: string) => team.trim() || "Us",
  them: (opponent: string) => opponent || "Them",
  minus: (side: string) => `One fewer for ${side}`,
  plus: (side: string) => `One more for ${side}`,
  potmLabel: "Player of the match",
  potmNobody: "Nobody this week",
  namesLabel: "Names",
  send: "Send the result",
  copy: "Copy",
  pictureHeading: "For the coaches",
  pictureBody: "This picture shows the shape and who started. Send it to your assistant or the club's coaches' group, not the parents.",
  share: "Share the picture",
  shareHint: "Opens your phone's share sheet. On a laptop it downloads a PNG.",
  pictureAlt: "The line-up picture, for the coaches.",
  pictureMaking: "Drawing the picture",
  /** Lines of the result message. */
  resultTitle: "Full time",
  potmLine: (name: string) => `Player of the match: ${name}`,
} as const;

/** The call-up for the parents, under Pick the team: who's in, when, where and what to wear. */
export const PARENTS = {
  hint: "Who's in, when, where and what to wear. No shape, no bench, no injuries.",
  previewLabel: "Preview",
  namesHint: "Use initials for groups with people outside the club.",
  whatsapp: "Send on WhatsApp",
  copy: "Copy",
} as const;

/** League, cup or friendly: the kind of game, after the opponent in the message. */
export const COMPETITIONS = [
  { key: "league", label: "League" },
  { key: "cup", label: "Cup" },
  { key: "friendly", label: "Friendly" },
  { key: "tournament", label: "Tournament" },
] as const;

/** The captain's mark, wherever their name is shown. */
export const CAPTAIN = {
  /** On the pitch marker and the squad row. A screen reader hears `label` instead. */
  mark: "C",
  label: "captain",
  /** After the name in the call-up: "Sam (C)". */
  messageMark: " (C)",
} as const;

/** How long before kick-off the players meet. The call-up works out the time from the kick-off. */
export const MEET_OPTIONS = [
  { minutes: 30, label: "30 minutes before" },
  { minutes: 45, label: "45 minutes before" },
  { minutes: 60, label: "1 hour before" },
  { minutes: 90, label: "1 hour 30 minutes before" },
] as const;

/** The call-up for the parents' group. It goes out in the coach's name, so it stays straight. */
export const MESSAGE = {
  heading: "This week's match",
  hint: "All optional. What you fill in heads the call-up and the result. It clears when you start a new matchday.",
  opponentLabel: "Opponent",
  opponentPlaceholder: "e.g. v City Select",
  competitionLabel: "League, cup or friendly",
  competitionNone: "Not set",
  dateLabel: "Date",
  kickoffLabel: "Kick-off",
  meetLabel: "Meet",
  meetNone: "Not set",
  /** Is the match at home or away. The kit is asked on its own, below. */
  venueLabel: "Home or away match",
  venues: [
    { key: "home", label: "Home" },
    { key: "away", label: "Away" },
  ],
  /** In the message's fixture tag: "v Northgate (away match, league)". */
  venueTag: { home: "home match", away: "away match" },
  /** Which strip the players wear, apart from the venue. */
  kitLabel: "Kit",
  kits: [
    { key: "home", label: "Home kit" },
    { key: "away", label: "Away kit" },
  ],
  /** "To change the kits, customise your club.", with the last words opening the club sheet. */
  venueHint: "To change the kits,",
  venueHintLink: "customise your club",
  /** Put before the opponent when the coach typed only the name, so a parent reads who we play. */
  versus: "v ",
  /** After the fixture in the message: "v Northgate (away, league)". Then the kit line under it. */
  fixtureTag: (parts: readonly string[]) => (parts.length ? ` (${parts.join(", ")})` : ""),
  /** "Home kit: black and yellow stripes, black shorts, black socks." */
  kitLine: (venue: "home" | "away", words: string) => `${venue === "home" ? "Home" : "Away"} kit: ${words}.`,
  surfaceLabel: "Surface",
  surfaces: [
    { key: "grass", label: "Grass" },
    { key: "astro", label: "Astro" },
  ],
  /** Under the kit in the message: the boots to bring. */
  surfaceLine: { grass: "Grass pitch: studs or moulds.", astro: "Astro pitch: moulds or astro boots, no metal studs." },
  /** Under the surface choice for an away match with none picked: a new ground every week, so the boots are not a given. */
  surfaceAwayNudge: "Away match? Pick grass or astro, so the parents know which boots to bring.",
  addressLabel: "Address",
  addressPlaceholder: "Ground name, street, postcode",
  addressHint: "Parents get a Google Maps link with it.",
  mapCheck: "Check it on the map",
  /** Before the kick-off time in the header's match line: "KO 10:00". */
  kickoffShort: "KO ",
  /** Lines of the message itself. */
  kickoff: "Kick-off: ",
  meet: "Meet: ",
  /** After the meet time: "Meet: *09:00* (30 minutes before kick-off)". Without a kick-off, the gap on its own. */
  meetGap: (label: string) => `${label} kick-off`,
  address: "Address: ",
  map: "Map: ",
  squad: "Matchday squad:",
  nobody: "Squad to follow.",
  confirm: "Please confirm availability.",
} as const;

/**
 * The home and away strips, and how a parent hears them. Colours read lower case in a sentence:
 * "red shirts with white sleeves, white shorts, red socks".
 */
export const KIT = {
  sides: [
    { key: "home", label: "Home kit" },
    { key: "away", label: "Away kit" },
  ],
  edit: "Change",
  done: "Done",
  /** Labels for each part, in the order the editor shows them. */
  parts: { shirt: "Shirt", pattern: "Pattern", second: "With", shorts: "Shorts", socks: "Socks" },
  /** "Home kit, shirt: Black" for a swatch's name. */
  swatchLabel: (side: string, part: string, colour: string) => `${side}, ${part}: ${colour}`,
  /** The shirt, in the words a coach would say it. */
  shirtWords: {
    plain: (shirt: string) => `${shirt} shirts`,
    stripes: (shirt: string, second: string) => `${shirt} and ${second} stripes`,
    hoops: (shirt: string, second: string) => `${shirt} and ${second} hoops`,
    halves: (shirt: string, second: string) => `${shirt} and ${second} halves`,
    sleeves: (shirt: string, second: string) => `${shirt} shirts with ${second} sleeves`,
  },
  shortsWords: (colour: string) => `${colour} shorts`,
  socksWords: (colour: string) => `${colour} socks`,
  join: ", ",
} as const;

export const CLUB = {
  heading: "Customise your club",
  close: "Close",
  gaffer: "Gaffer",
  ageLabel: "Age group",
  formatLabel: "Format",
  ageNotSet: "Not set",
  colourLabel: "Club colour",
  colourHint: "Colours the board, the crest and the line-up picture. What the team wears is set below.",
  swatchLabel: (which: string, colour: string) => `${which}: ${colour}`,
  badgeLabel: "Badge",
  badgeAdd: "Add badge",
  badgeChange: "Change",
  badgeRemove: "Remove",
  badgeInput: "Club badge image",
  badgeUnreadable: "That image didn't load. Try a PNG, JPG or SVG.",
  backupLabel: "Backup",
  export: "Export squad file",
  import: "Import squad file",
  importLabel: "Squad file to import",
  wipe: "Start again",
  hint: "Everything is stored in this browser on this device. Send the squad to open it on your phone, or export a file to keep a copy before a season change.",
  stored: "Saved in this browser on this device",
  noStorage: "This browser is blocking storage, so nothing will be saved. Export your squad before you close it.",
  fileSuffix: "-board.json",
  fileFallback: "squad",
} as const;

/** Sending the board to another device by link or QR code, under Customise your club. */
export const HANDOFF = {
  label: "Other device",
  open: "Send the squad",
  /** Beside Customise your club at the far end of the header, on a laptop or tablet. */
  toPhone: "Open on your phone",
  sheetTitle: "Open it on your phone",
  close: "Close",
  making: "Making the code.",
  codeLabel: "QR code that opens your squad on another device",
  scan: "Scan this with your phone's camera. The squad opens there, ready for matchday.",
  copy: "Copy link",
  share: "Share link",
  shareTitle: "Gafferboard squad",
  privacy: "The link carries your players' names. Send it to yourself or a coach you trust, never the parents' group.",
  /** After the privacy line, when the board has a badge. The QR code carries the squad only. */
  badgeInLink: "Copy or share the link and your badge goes with it. The code above brings the squad, and the badge has a code of its own.",
  /** When the badge fits in the link but is too detailed for a second code. */
  badgeLinkOnly: "Copy or share the link and your badge goes with it. The code above brings the squad only.",
  /** When even the smallest copy of the badge is too big to travel. */
  badgeTooBig: "Your badge is too detailed to send, so add it again on the other device.",
  badgeCodeOpen: "Show the badge code",
  badgeCodeClose: "Hide the badge code",
  badgeCodeLabel: "QR code that adds your badge on another device",
  badgeCodeHint: "Scan this once the squad is open on your phone. It adds the badge to the same team.",
  /** On the device the squad arrived on, when the badge stayed on the one it came from. */
  badgeBehind: "Your badge stayed on the other device. Tap Show the badge code there and scan it, or add it here.",
  badgeBehindDismiss: "Not now",
  unsupported: "This browser can't make the link. Export a squad file instead.",
} as const;

// "a full-back", "an attacking midfielder".
const withArticle = (label: string) => `${/^[aeiou]/i.test(label) ? "an" : "a"} ${label.toLowerCase()}`;

/** The position picker: opened by a tap on a position, beside it on a wider screen, as a sheet on a phone. */
export const PICKER = {
  /** Said in orange under the title when the player there does not play the position. */
  outOfPosition: (first: string, position: string) => `${first} is ${withArticle(position)}, playing out of position`,
  playsThere: "Plays there",
  atAPush: "At a push",
  /** Called up, but nothing set says they play here: no positions yet, or another position. */
  anyoneElse: "Anyone else",
  /** The row that opens Anyone else: the players who do not play there or have no positions set. */
  showEveryone: (n: number) => `Show everyone else (${n})`,
  /** Where each choice is now, on the right of the row. */
  fromBench: "Bench",
  fromSquad: "Squad",
  /** Takes the position's full name, ROLE_NAMES in football.ts, not its code: "Swap from left centre-back".
   *  The hyphen is a non-breaking one, so "centre-back" never splits across two lines. */
  swapFrom: (role: string) => `Swap from ${role.charAt(0).toLowerCase()}${role.slice(1)}`.replace(/-/g, "\u2011"),
  putIn: (name: string, role: string) => `Put ${name} in at ${role}`,
  /** The first thing a tapped player offers, by name: "Bench Toby". */
  toBench: (first: string) => `Bench ${first}`,
  /** Into the rest of the squad: not called up this week. */
  toPool: (first: string) => `Leave ${first} out`,
  close: "Close",
} as const;

/** Beside the pitch on a laptop while no position is open: the bench, where the picker opens. */
export const REST = {
  title: "Bench",
  count: (n: number) => `${n} on the bench`,
} as const;

export const CONFIRM = {
  deleteForGood: (name: string) => `Delete ${name} for good? This cannot be undone.`,
  replaceSquad: "Replace the squad on this board with the one in the file?",
  replaceSquadYes: "Replace the squad",
  replaceFromLink: "Replace the squad on this device with the one from the link?",
  replaceFromOlderLink:
    "The squad on this device was changed after this link was made. Replace it with the older one from the link?",
  wipe: "Clear this board and start again? Everything on it is deleted. Export a file first if you want a copy.",
  keep: "Keep it",
} as const;

// Toasts, empty states and the match-under-way check are said by the Gaffer: see gaffer.ts.
