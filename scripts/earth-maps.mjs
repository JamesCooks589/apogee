// Builds the globe's two greyscale maps from NASA imagery (Blue Marble and Black Marble).
// Usage: pnpm earth-maps [folder holding already downloaded layers]
//
// Only needed to change how the maps look: the results are committed.
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const WIDTH = 4096;
const HEIGHT = 2048;
const OUTPUT = fileURLToPath(new URL("../apps/web/public/earth/", import.meta.url));
const GIBS =
  "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap" +
  "&VERSION=1.1.1&SRS=EPSG:4326&BBOX=-180,-90,180,90&FORMAT=image/png" +
  `&WIDTH=${WIDTH}&HEIGHT=${HEIGHT}&LAYERS=`;

const folder = process.argv[2];

async function layer(name) {
  let png;
  if (folder) {
    png = await readFile(join(folder, `${name}.png`));
  } else {
    const response = await fetch(GIBS + name);
    if (!response.ok) throw new Error(`${name} answered ${response.status}`);
    png = Buffer.from(await response.arrayBuffer());
  }
  return sharp(png).removeAlpha().raw().toBuffer();
}

const clamp = (value) => Math.min(1, Math.max(0, value));
const brightness = (map, i) => (0.3 * map[i] + 0.59 * map[i + 1] + 0.11 * map[i + 2]) / 255;

async function save(name, pixels, quality) {
  const file = join(OUTPUT, name);
  const { size } = await sharp(pixels, { raw: { width: WIDTH, height: HEIGHT, channels: 1 } })
    .webp({ quality, effort: 6 })
    .toFile(file);
  console.log(`${name} ${Math.round(size / 1024)} KB`);
}

const [land, seafloor, night] = await Promise.all(
  ["BlueMarble_ShadedRelief", "BlueMarble_ShadedRelief_Bathymetry", "VIIRS_Black_Marble"].map(
    layer,
  ),
);

const surface = Buffer.alloc(WIDTH * HEIGHT);
const lights = Buffer.alloc(WIDTH * HEIGHT);

for (let pixel = 0; pixel < surface.length; pixel++) {
  const i = pixel * 3;
  const tone = brightness(land, i);

  // Water is the only thing on the map that is both dark and bluest in blue.
  const blueness = (land[i + 2] - Math.max(land[i], land[i + 1])) / 255;
  const water = clamp(blueness * 40) * clamp((0.45 - tone) * 8);
  const ground = 0.24 + 0.56 * tone;
  const sea = 0.1 + 0.28 * brightness(seafloor, i);
  surface[pixel] = Math.round(255 * (sea * water + ground * (1 - water)));

  // City lights are white or warm, while everything else on the night map is tinted blue.
  const glow = (night[i] - 0.62 * night[i + 2] - 6) / 92;
  lights[pixel] = Math.round(255 * clamp(glow));
}

await mkdir(OUTPUT, { recursive: true });
await save("surface.webp", surface, 72);
await save("lights.webp", lights, 70);
