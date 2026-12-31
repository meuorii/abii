// Captures the Features page screenshots from a demo account.
//
//   node scripts/capture-screenshots.mjs [base-url]
//
// A visible browser opens. Log in yourself with a DEMO account, then open each page it asks
// for and press Enter in the terminal. Nothing about your password or session is read,
// logged or saved: the browser profile is discarded when the script ends.
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline/promises";

const base = process.argv[2] ?? "http://localhost:3000";
const out = path.join(process.cwd(), "screenshots-new");

// Same file names and shapes as public/landing/features.
const wide = { width: 1280, height: 720 };
const tall = { width: 810, height: 1080 };
const shots = [
  ["1-subject-folders", "My Subjects, Folders tab", wide],
  ["2-subjects", "My Subjects, Subjects tab", wide],
  ["3-topic-folders", "A subject's folder view", wide],
  ["4-topics", "A subject's Topics tab", wide],
  ["flashcards", "A subject's All Flashcards tab", wide],
  ["creating-flashcard-standard", "Create flashcard, Standard, filled in", tall],
  ["creating-flashcard-enumeration", "Create flashcard, Enumeration, filled in", tall],
  ["multiple-choice", "A multiple choice review question", wide],
  ["identification", "An identification review question", wide],
  ["true-or-false", "A true or false review question", wide],
  ["progress", "The Progress page", wide],
];

const terminal = createInterface({ input: process.stdin, output: process.stdout });
const browser = await chromium.launch({ headless: false });
try {
  const context = await browser.newContext({ viewport: wide, deviceScaleFactor: 1.5, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(new URL("/login", base).href);
  await mkdir(out, { recursive: true });
  await terminal.question("Log in with your demo account, then press Enter here. ");
  for (const [name, hint, size] of shots) {
    await page.setViewportSize(size);
    const answer = await terminal.question(`Open: ${hint}. Press Enter to capture, or type s to skip. `);
    if (answer.trim().toLowerCase() === "s") continue;
    await page.screenshot({ path: path.join(out, `${name}.png`), animations: "disabled" });
    console.log(`  saved screenshots-new/${name}.png`);
  }
  console.log("Done. Check the images, then copy the good ones into public/landing/features.");
} finally {
  terminal.close();
  await browser.close();
}
