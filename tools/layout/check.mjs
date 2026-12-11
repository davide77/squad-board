// Layout check for Pick the team.
//
// Opens the board in a real browser at every screen size below, builds a team for each format
// through the start screen (and opens the example team), tries every formation, opens the picker
// and turns cover names on, and measures what is on screen. It fails when players or names
// overlap, when the picker runs off screen or covers the toolbar, or when the page scrolls sideways.
// A team that only fits by scrolling to the keeper is reported as a warning.
//
//   npm run dev                         # in one terminal
//   npm run test:layout                 # checks http://localhost:3000
//   BASE_URL=https://gafferboard.com npm run test:layout
//   ONLY=phone npm run test:layout      # only the screen sizes whose name contains "phone"
//
// Exits 1 when anything fails, so it can gate a push.

import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const BASE_URL = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const ONLY = process.env.ONLY ?? "";
const CHROME = process.env.CHROME_PATH; // optional: a system Chrome when Playwright's own is not installed
// Optional: a stylesheet of @font-face rules for Barlow and Saira Condensed, for a machine that cannot
// reach Google Fonts. Without the real fonts the toolbar wraps and every measurement is off.
const FONT_CSS = process.env.FONT_CSS ? readFileSync(process.env.FONT_CSS, "utf8") : "";

const SCREENS = [
  { name: "laptop 1440x900", width: 1440, height: 900 },
  { name: "laptop 1280x800", width: 1280, height: 800 },
  { name: "desktop 1920x1080", width: 1920, height: 1080 },
  { name: "tablet 768x1024", width: 768, height: 1024, touch: true },
  { name: "phone 390x844", width: 390, height: 844, touch: true },
  { name: "phone 375x667", width: 375, height: 667, touch: true },
];

// One age group per format. Positions use codes the start screen reads (a lone "W" is a surname initial).
const SQUAD = [
  "1 Sam GK", "2 Alex RB", "3 Kai LB", "4 Leo CB", "5 Max CB", "6 Ben CDM", "7 Jay RW", "8 Tom CM",
  "9 Ola ST", "10 Ravi CAM", "11 Eli LW", "12 Noah RW", "13 Finn CB", "14 Zac CM", "15 Ike ST", "16 Ash GK",
];
const TEAMS = [
  { label: "11-a-side", age: "U15", players: 16 },
  { label: "9-a-side", age: "U12", players: 13 },
  { label: "7-a-side", age: "U10", players: 10 },
  { label: "5-a-side", age: "U8", players: 7 },
];

// A gap of a pixel or two is a rounding error, not an overlap.
const SLACK = 1;

const results = [];
const report = (level, screen, team, shape, what) => results.push({ level, screen, team, shape, what });

const overlap = (a, b) =>
  a.left < b.right - SLACK && b.left < a.right - SLACK && a.top < b.bottom - SLACK && b.top < a.bottom - SLACK;

async function settle(page) {
  await page.waitForSelector("[data-pitch]", { timeout: 15000 });
  await page.waitForTimeout(700); // players glide when the shape changes
}

/** Everything the checks need, measured in one go. */
function measure() {
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) return null;
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  };
  const visible = (el) => el && getComputedStyle(el).visibility !== "hidden" && rect(el);
  const slots = [...document.querySelectorAll("[data-slot]")].map((slot) => ({
    who: (slot.getAttribute("aria-label") ?? "").split(",")[0],
    keeper: /\bGK\b/.test(slot.getAttribute("aria-label") ?? ""),
    disc: rect(slot.querySelector(".pitch-slot__disc")),
    name: visible(slot.querySelector(".pitch-slot__name")) ? rect(slot.querySelector(".pitch-slot__name")) : null,
    cover: visible(slot.querySelector(".pitch-slot__cover")) ? rect(slot.querySelector(".pitch-slot__cover")) : null,
  }));
  // Whatever is pinned over the bottom of the page: the bar on a laptop, the squad bar on a phone.
  const pinned = (el) => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (["fixed", "sticky"].includes(getComputedStyle(n).position)) return true;
    }
    return false;
  };
  const blockers = [...document.querySelectorAll(".pick-bar, .squad-bar")]
    .filter((el) => pinned(el) || el.classList.contains("squad-bar"))
    .map(rect)
    .filter((r) => r && r.top > 0 && r.top < window.innerHeight);
  const floor = Math.min(window.innerHeight, ...blockers.map((r) => r.top));
  return {
    slots,
    floor,
    pitch: rect(document.querySelector("[data-pitch]")),
    tools: rect(document.querySelector(".shape-tools")),
    card: rect(document.querySelector(".picker__card")),
    actions: rect(document.querySelector(".picker__actions")),
    beside: !!document.querySelector(".picker--beside"),
    viewport: { width: window.innerWidth, height: window.innerHeight },
    sideways: document.scrollingElement.scrollWidth - window.innerWidth,
    scrollY: window.scrollY,
  };
}

function checkPitch(m, ctx, { covers = false } = {}) {
  const [screen, team, shape] = ctx;
  const say = (level, what) => report(level, screen, team, shape, what);
  const slots = m.slots.filter((s) => s.disc);
  if (slots.length === 0) return say("fail", "no players on the pitch");

  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      const a = slots[i];
      const b = slots[j];
      if (overlap(a.disc, b.disc)) say("fail", `${a.who} and ${b.who} overlap`);
      if (a.name && b.name && overlap(a.name, b.name)) say("fail", `${a.who}'s and ${b.who}'s names overlap`);
      if (a.name && overlap(a.name, b.disc)) say("fail", `${a.who}'s name touches ${b.who}`);
      if (b.name && overlap(b.name, a.disc)) say("fail", `${b.who}'s name touches ${a.who}`);
      if (covers) {
        for (const [x, y] of [[a, b], [b, a]]) {
          if (x.cover && (overlap(x.cover, y.disc) || (y.name && overlap(x.cover, y.name)) || (y.cover && overlap(x.cover, y.cover)))) {
            say("fail", `${x.who}'s cover name runs into ${y.who}`);
          }
        }
      }
    }
  }

  if (m.sideways > SLACK) say("fail", `the page scrolls sideways by ${Math.round(m.sideways)}px`);

  // Whole team in view on arrival: every shirt and name above whatever is pinned to the foot.
  const lowest = Math.max(...slots.map((s) => Math.max(s.disc.bottom, s.name?.bottom ?? 0)));
  if (lowest > m.floor + SLACK) {
    const keeper = slots.find((s) => s.keeper);
    const who = keeper && Math.max(keeper.disc.bottom, keeper.name?.bottom ?? 0) >= lowest - SLACK ? "the keeper" : "the lowest player";
    say("warn", `${who} is ${Math.round(lowest - m.floor)}px below the fold or under the bar; you scroll to see the whole team`);
  }
}

function checkPicker(m, ctx, stage) {
  const [screen, team, shape] = ctx;
  const say = (level, what) => report(level, screen, team, shape, `picker ${stage}: ${what}`);
  if (!m.card) return say("fail", "did not open");
  const { width, height } = m.viewport;
  if (m.card.top < -SLACK || m.card.left < -SLACK || m.card.right > width + SLACK || m.card.bottom > height + SLACK) {
    say("fail", "runs off the screen");
  }
  if (m.actions && (m.actions.bottom > height + SLACK || m.actions.bottom > m.card.bottom + SLACK)) {
    say("fail", "Bench and Leave out are off screen");
  }
  // Only the picker docked beside the pitch must leave the toolbar clear. A phone or tablet opens it as a
  // sheet over a dimmed page, where covering the toolbar is the point.
  if (m.beside && m.tools && overlap(m.card, m.tools)) say("fail", "covers the toolbar");
}

async function formations(page) {
  return page.evaluate(() => {
    const select = [...document.querySelectorAll(".shape-tools select")].find((s) =>
      [...s.options].some((o) => /^\d(-\d)+$/.test(o.value)),
    );
    return select ? [...select.options].map((o) => o.value).filter((v) => /^\d(-\d)+$/.test(v)) : [];
  });
}

async function pickFormation(page, shape) {
  await page.evaluate((value) => {
    const select = [...document.querySelectorAll(".shape-tools select")].find((s) =>
      [...s.options].some((o) => o.value === value),
    );
    const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set;
    set.call(select, value);
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }, shape);
  await page.evaluate(() => window.scrollTo(0, 0));
  await settle(page);
}

async function checkShapes(page, screen, team) {
  for (const shape of await formations(page)) {
    await pickFormation(page, shape);
    checkPitch(await page.evaluate(measure), [screen, team, shape]);
  }
}

async function checkPickerAndCovers(page, screen, team) {
  const shape = (await formations(page))[0] ?? "default";
  await pickFormation(page, shape);
  const ctx = [screen, team, shape];

  // Picker on a midfielder, then with everyone else shown.
  const slots = page.locator("[data-slot]");
  const count = await slots.count();
  await slots.nth(Math.floor(count / 2)).click();
  await page.waitForTimeout(800);
  checkPicker(await page.evaluate(measure), ctx, "open");
  const more = page.locator(".picker-more");
  if (await more.count()) {
    await more.first().click();
    await page.waitForTimeout(600);
    checkPicker(await page.evaluate(measure), ctx, "with everyone shown");
  }
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  if (await page.locator(".picker__card").count()) report("fail", screen, team, shape, "Escape did not close the picker");

  // Cover names, where the toggle is offered.
  const toggle = page.getByRole("button", { name: /cover/i }).filter({ hasNot: page.locator("[data-slot]") });
  const shown = await toggle.first().isVisible().catch(() => false);
  if (shown) {
    const before = await toggle.first().getAttribute("aria-pressed");
    if (before !== "true") await toggle.first().click();
    await page.waitForTimeout(600);
    const m = await page.evaluate(measure);
    if (!m.slots.some((s) => s.cover)) report("fail", screen, team, shape, "Cover names is on but no cover names show");
    checkPitch(m, [screen, team, `${shape}, cover names on`], { covers: true });
    if (before !== "true") await toggle.first().click();
  }
}

async function freshPage(browser, screen) {
  const context = await browser.newContext({
    viewport: { width: screen.width, height: screen.height },
    hasTouch: !!screen.touch,
    isMobile: !!screen.touch && screen.width < 768,
    deviceScaleFactor: 1,
  });
  if (FONT_CSS) {
    await context.addInitScript((css) => {
      document.addEventListener("DOMContentLoaded", () => {
        const style = document.createElement("style");
        style.textContent = css;
        document.head.append(style);
      });
    }, FONT_CSS);
  }
  const page = await context.newPage();
  page.on("pageerror", (e) => report("fail", screen.name, "-", "-", `page error: ${e.message}`));
  await page.goto(`${BASE_URL}/board`);
  return { context, page };
}

async function run() {
  const browser = await chromium.launch(CHROME ? { executablePath: CHROME } : {});
  for (const screen of SCREENS.filter((s) => s.name.includes(ONLY))) {
    for (const team of TEAMS) {
      const { context, page } = await freshPage(browser, screen);
      await page.locator("select").first().selectOption(team.age);
      await page.locator("textarea").fill(SQUAD.slice(0, team.players).join("\n"));
      await page.getByRole("button", { name: "Pick my team" }).click();
      await settle(page);
      await checkShapes(page, screen.name, team.label);
      await checkPickerAndCovers(page, screen.name, team.label);
      await context.close();
    }
    const { context, page } = await freshPage(browser, screen);
    await page.getByRole("button", { name: "Try the example team" }).click();
    await settle(page);
    checkPitch(await page.evaluate(measure), [screen.name, "example", "as it opens"]);
    await checkPickerAndCovers(page, screen.name, "example");
    if (!(await page.getByRole("button", { name: "Close example" }).isVisible())) {
      report("fail", screen.name, "example", "-", "Escape on the picker closed the example team");
    }
    await context.close();
    process.stdout.write(".");
  }
  await browser.close();

  const fails = results.filter((r) => r.level === "fail");
  const warns = results.filter((r) => r.level === "warn");
  console.log(`\n\nLayout check against ${BASE_URL}: ${fails.length} failing, ${warns.length} warnings\n`);
  for (const r of [...fails, ...warns]) {
    console.log(`${r.level === "fail" ? "FAIL" : "warn"}  ${r.screen.padEnd(18)} ${r.team.padEnd(10)} ${r.shape.padEnd(24)} ${r.what}`);
  }
  process.exitCode = fails.length ? 1 : 0;
}

await run();
