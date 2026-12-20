// Makes the pictures for the zoom into the Hubble Deep Field: the same spot from the ground at four
// sizes, then Hubble's own. apps/web/src/story/deepField.ts knows how big each is on the sky.
// Ground: Sloan Digital Sky Survey, CC BY. Hubble: ESA/Hubble's opo9601c1, CC BY 4.0.
// Usage: pnpm deep-field
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const FOLDER = new URL("../apps/web/public/stories/deep-field/", import.meta.url);
const AGENT = { "User-Agent": "satellite-globe/1.0 (one-off asset script)" };

/** The middle of Hubble's picture, found by matching its galaxies to ones with known positions. */
const CENTRE = { ra: 189.19904, dec: 62.21686 };
const GROUND_SIZE = 1200;
/** Arcseconds in each pixel. */
const GROUND_SCALES = [50, 12, 2.5, 0.45];

/** The shape of the camera's view in Hubble's picture, without the writing under it. */
const SHAPE = [
  [0.006, 0.004],
  [0.496, 0.004],
  [0.496, 0.2645],
  [0.7245, 0.2645],
  [0.7245, 0.478],
  [0.995, 0.478],
  [0.995, 0.9665],
  [0.006, 0.9665],
];
/** The part the zoom ends on, as left, top and size. */
const CORNER = [0.02, 0.53, 0.39];

async function download(url) {
  const response = await fetch(url, { headers: AGENT, signal: AbortSignal.timeout(90_000) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

async function save(name, picture, quality) {
  const { data, info } = await picture
    .webp({ quality, alphaQuality: 80 })
    .toBuffer({ resolveWithObject: true });
  await writeFile(new URL(`${name}.webp`, FOLDER), data);
  console.log(name, `${info.width}x${info.height}`, Math.round(info.size / 1024), "KB");
}

await mkdir(FOLDER, { recursive: true });

await Promise.all(
  GROUND_SCALES.map(async (scale, index) => {
    const query = new URLSearchParams({
      ...CENTRE,
      scale,
      width: GROUND_SIZE,
      height: GROUND_SIZE,
    });
    const address = `https://skyserver.sdss.org/dr18/SkyServerWS/ImgCutout/getjpeg?${query}`;
    const picture = sharp(await download(address));
    // Softer colours, because the survey turns bright stars into red and blue smudges.
    await save(`ground-${index + 1}`, picture.modulate({ saturation: 0.6 }), 72);
  }),
);

const hubble = await download("https://cdn.esahubble.org/archives/images/large/opo9601c1.jpg");
const { width, height } = await sharp(hubble).metadata();
const points = SHAPE.map(([x, y]) => `${x * width},${y * height}`).join(" ");
const shape = Buffer.from(
  `<svg width="${width}" height="${height}"><polygon points="${points}"/></svg>`,
);
const cut = await sharp(hubble)
  .ensureAlpha()
  .composite([{ input: shape, blend: "dest-in" }])
  .png()
  .toBuffer();
await save("hubble-1800", sharp(cut).resize({ width: 1800 }), 74);
await save("hubble-900", sharp(cut).resize({ width: 900 }), 74);

const [left, top, size] = CORNER;
const corner = { left: Math.round(left * width), top: Math.round(top * height) };
const side = Math.round(size * width);
await save("corner", sharp(hubble).extract({ ...corner, width: side, height: side }), 78);
