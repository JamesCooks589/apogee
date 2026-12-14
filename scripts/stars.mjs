// Builds the star background from the Yale Bright Star Catalogue.
// Usage: pnpm stars. Only needed to change which stars are included: the result is committed.
//
// Each star is four little-endian 16-bit integers: a unit vector in the scene's axes (north is +Y,
// the March equinox is +X) scaled by 32767, then visual magnitude times 1000.
// Positions are for the year 2000. The sky has drifted by about a third of a degree since.
import { writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";

const SOURCE = "http://tdc-www.harvard.edu/catalogs/bsc5.dat.gz";
const OUTPUT = new URL("../apps/web/public/stars.bin", import.meta.url);
/** About the faintest star you can see from a dark place. */
const FAINTEST = 6;

const response = await fetch(SOURCE);
if (!response.ok) throw new Error(`The star catalogue answered ${response.status}`);
const lines = gunzipSync(Buffer.from(await response.arrayBuffer()))
  .toString("latin1")
  .split("\n");

const values = [];
for (const line of lines) {
  const magnitude = parseFloat(line.slice(102, 107));
  const hours = parseFloat(line.slice(75, 77));
  // A few entries turned out to be novae or galaxies and have no position.
  if (Number.isNaN(magnitude) || Number.isNaN(hours) || magnitude > FAINTEST) continue;

  const hourAngle = hours + line.slice(77, 79) / 60 + line.slice(79, 83) / 3600;
  const degrees = +line.slice(84, 86) + line.slice(86, 88) / 60 + line.slice(88, 90) / 3600;
  const ascension = (hourAngle * Math.PI) / 12;
  const declination = ((line[83] === "-" ? -degrees : degrees) * Math.PI) / 180;
  values.push(
    Math.round(32767 * Math.cos(declination) * Math.cos(ascension)),
    Math.round(32767 * Math.sin(declination)),
    Math.round(-32767 * Math.cos(declination) * Math.sin(ascension)),
    Math.round(1000 * magnitude),
  );
}

const output = Buffer.alloc(values.length * 2);
values.forEach((value, index) => output.writeInt16LE(value, index * 2));
await writeFile(OUTPUT, output);
console.log(`Saved ${values.length / 4} stars, ${Math.round(output.length / 1024)} KB.`);
