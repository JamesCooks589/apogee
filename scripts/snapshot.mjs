// Refreshes the copies of the satellite data that are built into the site. The app uses them during
// development, and as a fallback whenever the live copies can't be reached.
// Usage: pnpm snapshot
import { readFile, writeFile } from "node:fs/promises";
import { registerHooks } from "node:module";

// The server's files import each other as .js, which Vercel needs, but here they're still .ts.
registerHooks({
  resolve: (specifier, context, next) =>
    next(
      context.parentURL?.includes("/apps/web/server/")
        ? specifier.replace(/^(\..*)\.js$/, "$1.ts")
        : specifier,
      context,
    ),
});
const { catalog, orbits } = await import("../apps/web/server/celestrak.ts");
const { deepSpace, moon } = await import("../apps/web/server/horizons.ts");
const { hubble } = await import("../apps/web/server/hubble.ts");
const { chandra } = await import("../apps/web/server/chandra.ts");
const { webb } = await import("../apps/web/server/webb.ts");

const files = [
  ["satellites.json", orbits],
  ["catalog.json", catalog],
  ["deep-space.json", deepSpace],
  ["moon.json", moon],
  ["webb.json", webb],
  ["hubble.json", hubble],
  ["chandra.json", chandra],
];

for (const [name, source] of files) {
  const path = new URL(`../apps/web/public/data/${name}`, import.meta.url);
  const saved = await readFile(path, "utf8").catch(() => undefined);
  const hours = saved
    ? (Date.now() - Date.parse(JSON.parse(saved).fetchedAt)) / 3_600_000
    : Infinity;
  if (hours * 3_600_000 < source.minAge) {
    console.log(`Skipped ${name}: it's only ${hours.toFixed(1)} hours old.`);
    continue;
  }
  await writeFile(path, await source.build(saved));
  console.log(`Saved ${name}.`);
}
