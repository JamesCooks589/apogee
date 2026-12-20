// Downloads the pictures for the long stories from Wikimedia Commons, and shrinks them for the site.
// All are in the public domain. Ones already there are skipped, so delete any to make them again.
// Usage: pnpm stories
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

/** The widest a picture is ever drawn, and one for phones. */
const WIDTHS = [1800, 900];
/** Where the originals are kept, so trying another crop doesn't download them again. */
const CACHE = new URL("../node_modules/.cache/stories/", import.meta.url);
const AGENT = { "User-Agent": "satellite-globe/1.0 (one-off asset script)" };

const M100 = "Hubble Images of M100 Before and After Mirror Repair - GPN-2002-000064.jpg";

/** Commons file names, and the part to keep where it isn't all of it, as left, top, width, height. */
const stories = {
  hubble: {
    closeup: ["Hubble 2009 close-up.jpg"],
    roman: ["Nancy Grace Roman with Space Telescope Model in 1966 (27154772837).jpg"],
    mirror: ["Hubble mirror polishing.jpg"],
    pad: ["Hubble Launch (hst launch hi).tiff"],
    climb: ["STS-31 Hubble launch roll and pitch.jpg"],
    control: ["Windows of Firing Room 1 at KSC during STS-31 launch.jpg"],
    crew: [
      "STS-31 Crew Monitors Hubble Space Telescope from Discovery's Flight Deck (28023937892).jpg",
    ],
    adrift: ["STS-31 Hubble Space Telescope (HST) drifts away from Discovery's RMS.jpg"],
    release: ["1990 s31 IMAX view of HST release.jpg"],
    blurred: [M100, [0.0165, 0.06, 0.464, 0.874]],
    sharp: [M100, [0.5125, 0.06, 0.464, 0.874]],
    repair: ["Upgrading Hubble during SM1.jpg"],
    visit: ["STS-103 Hubble EVA.jpg"],
    pillars: ["Pillars of creation 2014 HST WFC3-UVIS full-res denoised.jpg"],
    "pillars-1995": ["Eagle nebula pillars.jpg"],
    deep: ["NASA-HS201427a-HubbleUltraDeepField2014-20140603.jpg"],
    crab: ["Crab Nebula.jpg"],
    sombrero: ["M104 ngc4594 sombrero galaxy hi-res.jpg"],
    butterfly: ["NGC 6302 Hubble 2009.full.jpg"],
    echo: ["V838 Mon HST.jpg"],
    mystic: ["HH 901 and HH 902 in the Carina nebula (captured by the Hubble Space Telescope).jpg"],
    reef: ["Cosmic Reef (STScI Gallery Image) (4652).png"],
    orion: ["Orion Nebula - Hubble 2006 mosaic 18000.jpg"],
    whirlpool: ["Messier51 sRGB.jpg"],
    jupiter: ["Jupiter showing SL9 impact sites.jpg"],
  },
  station: {
    docked: ["ISS and Endeavour seen from the Soyuz TMA-20 spacecraft 19.jpg"],
    factory: ["Zarya during assembly.jpg"],
    proton: ["Proton-K-Zarya.jpg"],
    endeavour: ["Space Shuttle Endeavour lifts off on STS-88.jpg"],
    joined: ["Unity-Zarya Meet on Orbit (49177404063).jpg"],
    boarding: ["The Expedition 1 crew members pose for final photos prior to their launch.jpg"],
    fruit: ["ISS Expedition 1 crew portrait.jpg"],
    wings: ["Sts-97 slack blanket.jpg"],
    reach: ["STS120EVA4.jpg"],
    tear: ["STS-120 EVA Scott Parazynski.jpg"],
    cupola: ["Tracy Caldwell Dyson in Cupola ISS.jpg"],
    aurora: ["Aurora Australis From ISS.JPG"],
    water: ["ISS-19 Crew members drink water from the Water Recovery System.jpg"],
    nauka: ["Nauka docked to ISS.jpg"],
    today: ["ISS from the SpaceX Crew Dragon Endeavor during Flyaround (iss066e080453).jpg"],
  },
};

const exists = (path) =>
  access(path).then(
    () => true,
    () => false,
  );

async function download(url) {
  const response = await fetch(url, { headers: AGENT, signal: AbortSignal.timeout(30_000) });
  const wait = Number(response.headers.get("retry-after"));
  if (response.status === 429 && wait) {
    console.log(`Commons asked for a break of ${wait} seconds.`);
    await new Promise((resolve) => setTimeout(resolve, (wait + 1) * 1000));
    return download(url);
  }
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response;
}

/** The address of a copy 1,920 pixels wide, which is big enough and kinder to Commons. */
async function addressOf(file) {
  const query = new URLSearchParams({
    action: "query",
    titles: `File:${file}`,
    prop: "imageinfo",
    iiprop: "url",
    iiurlwidth: "1920",
    format: "json",
    formatversion: "2",
  });
  const answer = await download(`https://commons.wikimedia.org/w/api.php?${query}`);
  return (await answer.json()).query.pages[0].imageinfo[0].thumburl;
}

async function originalOf(file) {
  const cached = new URL(encodeURIComponent(encodeURIComponent(file)), CACHE);
  if (await exists(cached)) return readFile(cached);
  const original = await (await download(await addressOf(file))).arrayBuffer();
  await mkdir(CACHE, { recursive: true });
  await writeFile(cached, Buffer.from(original));
  return Buffer.from(original);
}

for (const [story, pictures] of Object.entries(stories)) {
  const folder = new URL(`../apps/web/public/stories/${story}/`, import.meta.url);
  await mkdir(folder, { recursive: true });
  for (const [name, [file, part]] of Object.entries(pictures)) {
    const paths = WIDTHS.map((width) => new URL(`${name}-${width}.webp`, folder));
    if ((await Promise.all(paths.map(exists))).every(Boolean)) continue;
    let picture = sharp(await originalOf(file)).flatten({ background: "#000" });
    if (part) {
      const { width, height } = await picture.metadata();
      const [left, top, wide, high] = part;
      picture = picture.extract({
        left: Math.round(left * width),
        top: Math.round(top * height),
        width: Math.round(wide * width),
        height: Math.round(high * height),
      });
    }
    for (const [index, width] of WIDTHS.entries()) {
      const { data, info } = await picture
        .clone()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 78 })
        .toBuffer({ resolveWithObject: true });
      await writeFile(paths[index], data);
      console.log(story, name, `${info.width}x${info.height}`, Math.round(info.size / 1024), "KB");
    }
  }
}
