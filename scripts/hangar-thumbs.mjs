// Takes the pictures for the hangar's list, one for each model, into public/models/thumbs.
// Needs the site running first, with `pnpm dev` or `pnpm preview`, and Chrome installed.
//
//   node scripts/hangar-thumbs.mjs [address of the site] [slugs…]
//
// With no slugs it takes them all. Set CHROME if Chrome isn't where this looks for it.

import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const [site = "http://localhost:5173/", ...only] = process.argv.slice(2);
const out = new URL("../apps/web/public/models/thumbs/", import.meta.url);

const chrome = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find((path) => path && existsSync(path));
if (!chrome) throw new Error("Chrome not found: set CHROME to where it is");

// The list of models, from the hangar page's own source, so the two can't disagree.
const list = await (await fetch(new URL("hangar", site))).text();
if (!list.includes("hangar-list")) throw new Error(`No hangar at ${site}`);
const slugs = only.length
  ? only
  : [...list.matchAll(/models\/thumbs\/([a-z0-9-]+)\.webp/g)].map(([, slug]) => slug);

await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: chrome, args: ["--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 480, height: 360 }, deviceScaleFactor: 1 });
for (const slug of slugs) {
  await page.goto(new URL(`hangar?thumb=${slug}`, site).href);
  await page.waitForSelector("body[data-ready]", { timeout: 60_000 });
  await page.waitForTimeout(300);
  const shot = await page.locator(".hangar-thumb canvas").screenshot({ omitBackground: true });
  await sharp(shot)
    .webp({ quality: 82, alphaQuality: 90 })
    .toFile(fileURLToPath(new URL(`${slug}.webp`, out)));
  console.log(`${slug}.webp`);
}
await browser.close();
