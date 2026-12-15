// Builds the Moon's two greyscale maps from NASA's CGI Moon Kit (https://svs.gsfc.nasa.gov/4720).
// Usage: pnpm moon-maps [folder holding already downloaded files]
//
// Only needed to change how the maps look: the results are committed.
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const OUTPUT = fileURLToPath(new URL("../apps/web/public/moon/", import.meta.url));
const KIT = "https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720";
const folder = process.argv[2];

async function load(name) {
  if (folder) return readFile(join(folder, name));
  const response = await fetch(`${KIT}/${name}`);
  if (!response.ok) throw new Error(`${name} answered ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

async function save(name, pixels, width, height, quality) {
  await mkdir(OUTPUT, { recursive: true });
  const { size } = await sharp(pixels, { raw: { width, height, channels: 1 } })
    .webp({ quality, effort: 6 })
    .toFile(join(OUTPUT, name));
  console.log(`${name} ${Math.round(size / 1024)} KB`);
}

// How light or dark the ground is.
const WIDTH = 4096;
const HEIGHT = 2048;
const surface = await sharp(await load("lroc_color_16bit_srgb_4k.tif"), { limitInputPixels: false })
  .resize(WIDTH, HEIGHT, { fit: "fill" })
  .removeAlpha()
  .toColourspace("b-w")
  .raw({ depth: "uchar" })
  .toBuffer();
await save("surface.webp", surface, WIDTH, HEIGHT, 72);

// How steep it is, so that hills and craters catch the Sun. Eastward slopes are the top half of the
// picture and northward slopes the bottom half. Mid-grey is flat.
const ACROSS = 2048;
const DOWN = 1024;
const RADIUS = 1_737_400;
/** The slope, as a ratio, that's drawn as black or white. Few are steeper at this scale. */
const STEEPEST = 0.4;
const heights = await sharp(await load("ldem_16_uint.tif"), { limitInputPixels: false })
  .resize(ACROSS, DOWN, { fit: "fill" })
  .toColourspace("grey16")
  .raw({ depth: "ushort" })
  .toBuffer();
const metres = new Uint16Array(heights.buffer, heights.byteOffset, heights.length / 2);
if (metres.length !== ACROSS * DOWN) throw new Error("The height map has an unexpected shape");
/** They come in half metres. */
const heightAt = (x, y) =>
  metres[Math.min(DOWN - 1, Math.max(0, y)) * ACROSS + ((x + ACROSS) % ACROSS)] / 2;

const slopes = Buffer.alloc(ACROSS * DOWN * 2);
const tone = (slope) => Math.round(128 + 127 * Math.min(1, Math.max(-1, slope / STEEPEST)));
for (let y = 0; y < DOWN; y++) {
  const latitude = Math.PI * (0.5 - (y + 0.5) / DOWN);
  const step = (2 * Math.PI * RADIUS) / ACROSS;
  // Close to the poles, the columns are too close together to compare.
  const across = step * Math.max(Math.cos(latitude), 0.05);
  for (let x = 0; x < ACROSS; x++) {
    const i = y * ACROSS + x;
    slopes[i] = tone((heightAt(x + 1, y) - heightAt(x - 1, y)) / (2 * across));
    slopes[i + ACROSS * DOWN] = tone((heightAt(x, y - 1) - heightAt(x, y + 1)) / (2 * step));
  }
}
await save("slopes.webp", slopes, ACROSS, DOWN * 2, 60);
