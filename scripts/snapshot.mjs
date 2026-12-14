// Saves one CelesTrak snapshot of every active satellite for the app to develop against.
// Usage: pnpm snapshot [path to an already downloaded CelesTrak JSON file]
//
// CelesTrak updates every two hours and blocks clients that download more often, so this refuses to
// fetch again too soon and never retries.
import { readFile, writeFile } from "node:fs/promises";

const SOURCE = "https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=json";
const OUTPUT = new URL("../apps/web/public/data/satellites.json", import.meta.url);
const UPDATE_CYCLE = 2 * 60 * 60 * 1000;

// Rows instead of objects: the field names would otherwise repeat for every satellite.
// Keep in step with apps/web/src/satellites/snapshot.ts.
const FIELDS = [
  "NORAD_CAT_ID",
  "OBJECT_NAME",
  "OBJECT_ID",
  "EPOCH",
  "MEAN_MOTION",
  "ECCENTRICITY",
  "INCLINATION",
  "RA_OF_ASC_NODE",
  "ARG_OF_PERICENTER",
  "MEAN_ANOMALY",
  "BSTAR",
  "MEAN_MOTION_DOT",
  "MEAN_MOTION_DDOT",
];

async function lastFetched() {
  try {
    return Date.parse(JSON.parse(await readFile(OUTPUT, "utf8")).fetchedAt);
  } catch {
    return 0;
  }
}

async function download() {
  const age = Date.now() - (await lastFetched());
  if (age < UPDATE_CYCLE) {
    throw new Error(`The snapshot is ${Math.round(age / 60000)} min old. Wait for two hours.`);
  }
  const response = await fetch(SOURCE);
  if (!response.ok) throw new Error(`CelesTrak answered ${response.status}. Don't retry yet.`);
  return response.json();
}

const file = process.argv[2];
const records = file ? JSON.parse(await readFile(file, "utf8")) : await download();
if (!Array.isArray(records) || records.length < 1000) {
  throw new Error("That doesn't look like the full list of active satellites.");
}

const rows = records.map((record) =>
  FIELDS.map((field) => {
    if (record[field] === undefined) throw new Error(`${record.OBJECT_NAME} has no ${field}`);
    return record[field];
  }),
);
const lines = rows.map((row) => JSON.stringify(row)).join(",\n");
const header = JSON.stringify({ fetchedAt: new Date().toISOString(), fields: FIELDS }).slice(0, -1);
await writeFile(OUTPUT, `${header},"satellites":[\n${lines}\n]}\n`);
console.log(`Saved ${rows.length} satellites.`);
