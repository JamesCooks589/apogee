// Downloads the pictures for the long stories from Wikimedia Commons, and shrinks them for the site.
// A few come straight from the Chandra X-ray Center instead, which claims no copyright on them, and Las Vegas from NASA.
// Nearly all are in the public domain, and the rest say so in their credits. Ones already there are skipped, so delete any to make them again.
// Usage: pnpm stories
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

/** The widest a picture is ever drawn, and one for phones. */
const WIDTHS = [1800, 900];
/** Where the originals are kept, so trying another crop doesn't download them again. */
const CACHE = new URL("../node_modules/.cache/stories/", import.meta.url);
const AGENT = { "User-Agent": "satellite-globe/1.0 (one-off asset script)" };

const M100 = "Hubble Images of M100 Before and After Mirror Repair - GPN-2002-000064.jpg";
const CXC = "https://chandra.harvard.edu/photo/";
const PILLARS = "The Pillars of Creation (Hubble and Webb Images Side by Side).png";
/** NASA's nine years of Las Vegas from Landsat, 1972 to 2024, three across and three down. */
const VEGAS =
  "https://assets.science.nasa.gov/content/dam/science/cds/svs/a030000/a031100/a031195/landsat_las_vegas_9_years_1972-2024.tif";

/** One year from that grid, without its label along the top or some of the empty mountains to the left. */
function vegas(index) {
  const [column, row] = [index % 3, Math.floor(index / 3)];
  return [VEGAS, [(column + 0.11) / 3, (row + 0.11) / 3, 0.89 / 3, 0.89 / 3]];
}

/** Commons file names or other addresses, and the part to keep where it isn't all of it, as left, top, width, height. */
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
  webb: {
    mirror: ["James Webb Space Telescope Mirror Seen in Full Bloom (33433274343).jpg"],
    segments: ["James Webb Space Telescope Mirrors (6559887053).jpg"],
    chamber: [
      "JWST being prepared for the Space Environment Simulation Laboratory's Chamber A.jpg",
    ],
    shield: ["James Webb telescope sunshield.jpg"],
    folding: ["The James Webb Space Telescope, Partially Stowed.jpg"],
    pad: ["Ariane 5 with James Webb Space Telescope Prelaunch (NHQ202112230015).jpg"],
    launch: ["James Webb Space Telescope Launch (NHQ202112250022).jpg"],
    reflection: ["James Webb Space Telescope Launch (NHQ202112250008).jpg"],
    relief: ["James Webb Space Telescope Launch (NHQ202112250017).jpg"],
    goodbye: ["JWST as seen from the ESC-D Cryotechnic upper stage.png"],
    selfie: ['Primary Mirror "selfie" (51885950254).png', [0.1, 0.085, 0.88, 0.89]],
    deep: ["Webb's First Deep Field.jpg"],
    cliffs: ["NASA’s Webb Reveals Cosmic Cliffs, Glittering Landscape of Star Birth.jpg"],
    // Lined up with each other.
    "pillars-hubble": [PILLARS, [0.001, 0.0022, 0.4969, 0.9957]],
    "pillars-webb": [PILLARS, [0.5077, 0.0084, 0.4871, 0.9762]],
    neptune: ["New Webb Image Captures Clearest View of Neptune’s Rings in Decades.png"],
    jupiter: ["Jupiter Showcases Auroras, Hazes (NIRCam Closeup).jpg"],
    distant: [
      "MoM-z14 in the COSMOS Legacy Field as seen by the NIRCam instrument aboard the JWST.png",
      [0.2, 0.25, 0.6, 0.45],
    ],
  },
  chandra: {
    release: ["Chandra X-ray Observatory after release from Space Shuttle Columbia.jpg"],
    polishing: [
      "Optician Polishing Large CXO Mirror Shell At HDOS (illustrations-mirrorFab-Optician Polishing Large CXO Mirror Shell At HDOS - 1-300).jpg",
    ],
    mirror: [
      "Largest of Chandra's Eight Mirrors (illustrations-mirrorFab-Largest of Chandra's Eight Mirrors).jpg",
    ],
    bench: ["CXO Telescope Assembly (illustrations-teleAsmbly-CXO Telescope Assembly - 300).jpg"],
    crew: ["STS-93 crew.jpg"],
    bay: ["Chandra X-ray Observatory inside the Space Shuttle payload bay.jpg"],
    night: ["STS-93 Launch (illustrations-launch-index-STS-93 Launch -).jpg"],
    launch: ["STS-93 Launch (19588603018).jpg"],
    collins: ["Eileen Collins (S93-E-5033, 1999-07-24).jpg"],
    namibia: ["STS-93 Deployment of Chandra (deploy1).jpg"],
    tilted: ["STS-93 Deployment of Chandra (deploy3).jpg"],
    "first-light": [`${CXC}1999/0237/0237_xray.tif`],
    // Without the labels underneath.
    perseus: [`${CXC}2003/perseus/perseus_xray.tif`, [0, 0, 1, 0.915]],
    // Each pair covers the same patch of sky.
    "crab-light": [`${CXC}2009/crab/crab_optical.tif`],
    "crab-xray": [`${CXC}2009/crab/crab_xray.tif`],
    "kepler-light": [`${CXC}2004/kepler/kepler_opt_2.tif`],
    "kepler-xray": [`${CXC}2004/kepler/kepler_xray_2.tif`],
    "m82-light": [`${CXC}2006/m82/m82_hubble_comp.tif`],
    "m82-xray": [`${CXC}2006/m82/m82_xray_blue.tif`],
  },
  tiangong: {
    rear: ["Rear view of Tiangong Space Station.jpg"],
    built: ["Tianhe before launch 02.png"],
    launch: ["Launch of Tianhe Core Module.jpg"],
    climb: ["Launch of Tianhe Core Module 2.jpg"],
    "crew-launch": ["Shenzhou 12 launch.jpg"],
    crew: ["Shenzhou 12 Crew Portrait.jpg"],
    spacewalk: ["Shenzhou-13 spacewalk.jpg"],
    wentian: ["CNEWS Wentian.png"],
    mengtian: ["Mengtian launch.jpg"],
    six: ["First gathering on Tiangong.jpg"],
    inside: ["Interior of Wentian.jpg"],
    outside: ["Shenzhou-15 spacewalk.jpg"],
    lifeboat: ["Shenzhou 21 docking with CSS view from CSS 02.png"],
    sky: ["The Chinese Tiangong Space Station passes through the Cygnus constellation.jpg"],
  },
  landsat: {
    launch: ["Landsat 9 Launch (NHQ202109270012).jpg"],
    built: ["ERTS in the GE facility.jpg"],
    "half-dome": ["MSS image of Half Dome.jpg"],
    mapper: ["Landsat 5 Thematic Mapper Assembly.jpg"],
    eight: ["LDCM Spacecraft (8454246636).jpg"],
    pad: ["Landsat 9 Prepares for Launch (NHQ202109270001).jpg"],
    ...Object.fromEntries(
      [1972, 1978, 1985, 1991, 1998, 2004, 2011, 2017, 2024].map((year, index) => [
        `vegas-${year}`,
        vegas(index),
      ]),
    ),
  },
};

const exists = (path) =>
  access(path).then(
    () => true,
    () => false,
  );

async function download(url) {
  const response = await fetch(url, { headers: AGENT, signal: AbortSignal.timeout(120_000) });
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
  const address = file.startsWith("https://") ? file : await addressOf(file);
  const original = await (await download(address)).arrayBuffer();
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
