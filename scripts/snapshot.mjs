// Refreshes the copy of the orbits that is built into the site. The app uses it during development,
// and as a fallback whenever the live orbits can't be reached.
// Usage: pnpm snapshot
import { readFile, writeFile } from "node:fs/promises";
import { downloadOrbits, packSnapshot, UPDATE_CYCLE } from "../apps/web/server/celestrak.ts";

const OUTPUT = new URL("../apps/web/public/data/satellites.json", import.meta.url);

const current = JSON.parse(await readFile(OUTPUT, "utf8"));
const age = Date.now() - Date.parse(current.fetchedAt);
if (age < UPDATE_CYCLE) {
  console.error(`The snapshot is ${Math.round(age / 60000)} min old. Wait until it's two hours.`);
  process.exit(1);
}

await writeFile(OUTPUT, packSnapshot(await downloadOrbits(), new Date()));
console.log("Saved.");
