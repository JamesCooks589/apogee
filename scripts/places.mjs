// Builds the list of towns people can choose from in Over me, from Natural Earth.
// Usage: pnpm places. Only needed to change which towns are included: the result is committed.
//
// Each is its name, then its region if that's needed to tell it apart, country, latitude and
// longitude in degrees. The biggest come first.
import { writeFile } from "node:fs/promises";

const SOURCE =
  "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_populated_places_simple.geojson";
const OUTPUT = new URL("../apps/web/public/places.json", import.meta.url);

/** Known better by another name in English. */
const names = { København: "Copenhagen" };
const countries = { "United States of America": "United States" };

const response = await fetch(SOURCE);
if (!response.ok) throw new Error(`Natural Earth answered ${response.status}`);
const towns = (await response.json()).features
  .map(({ properties: town }) => ({
    name: names[town.name] ?? town.name,
    region: town.adm1name ?? "",
    country: countries[town.adm0name] ?? town.adm0name,
    people: town.pop_max,
    at: [town.latitude, town.longitude].map((value) => Number(value.toFixed(2))),
  }))
  .sort((one, other) => other.people - one.people);

const times = new Map();
const keyOf = ({ name, country }) => `${name}, ${country}`;
for (const town of towns) times.set(keyOf(town), (times.get(keyOf(town)) ?? 0) + 1);

const rows = towns.map((town) => {
  // Some regions lost their letters on the way into the source.
  const isClear = town.region && !town.region.includes("?") && town.region !== town.name;
  const needsRegion = town.country === "United States" || times.get(keyOf(town)) > 1;
  return [town.name, isClear && needsRegion ? town.region : "", town.country, ...town.at];
});
await writeFile(OUTPUT, `[\n${rows.map((row) => JSON.stringify(row)).join(",\n")}\n]\n`);
console.log(`${rows.length} towns`);
