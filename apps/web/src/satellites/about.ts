import type { CatalogEntry } from "./catalog";

/** What a satellite is for. */
export interface About {
  /** A few words, such as "Navigation". */
  purpose: string;
  /** A sentence or two in plain English. */
  text: string;
}

interface Notable extends About {
  /** What people call it, when its catalogue name doesn't say. */
  name?: string;
}

const ECLIPSE: Notable = {
  purpose: "Watching the Sun",
  text: "One of a pair that fly about 150 metres apart, so that one blocks the Sun for the other and makes an artificial eclipse.",
};

/** Well-known satellites, by catalogue number. These win over everything below. */
const notable: Record<number, Notable> = {
  // Space stations
  25544: {
    name: "International Space Station",
    purpose: "Space station",
    text: "People have lived and worked here without a break since November 2000, running experiments that need weightlessness. Zarya was the first piece launched, and its name stands for the whole station.",
  },
  48274: {
    name: "Tiangong space station",
    purpose: "Space station",
    text: "China’s space station, usually home to a crew of three. Tianhe is the main living quarters, with two laboratory modules attached.",
  },

  // Telescopes
  20580: {
    name: "Hubble Space Telescope",
    purpose: "Astronomy",
    text: "Photographs stars, nebulae and distant galaxies from above the air that blurs telescopes on the ground. Astronauts visited five times to repair and upgrade it.",
  },
  25867: {
    name: "Chandra X-ray Observatory",
    purpose: "Astronomy",
    text: "NASA’s sharpest X-ray telescope. It sees things too hot for Hubble, such as exploded stars and gas falling into black holes. Its long, stretched orbit keeps it clear of Earth’s radiation belts most of the time, because they would interfere with its instruments.",
  },
  25989: {
    purpose: "Astronomy",
    text: "Europe’s big X-ray telescope. It gathers more X-ray light than Chandra but with less sharpness, so the two work well together.",
  },
  33053: {
    name: "Fermi Gamma-ray Space Telescope",
    purpose: "Astronomy",
    text: "Scans the whole sky for gamma rays, the most energetic light there is. They come from places like colliding neutron stars and jets from giant black holes.",
  },
  38358: {
    purpose: "Astronomy",
    text: "Takes pictures in high-energy X-rays to find black holes hidden behind dust. Its mirrors sit on a 10-metre mast that unfolded in space.",
  },
  49954: {
    purpose: "Astronomy",
    text: "Measures how X-rays are polarised, which shows the shape of the magnetic fields around black holes and dead stars.",
  },
  57800: {
    purpose: "Astronomy",
    text: "A Japanese X-ray telescope built with NASA. It splits X-rays into very fine colours to show what the hot gas between galaxies is made of and how fast it’s moving.",
  },
  58753: {
    purpose: "Astronomy",
    text: "A Chinese telescope that watches huge areas of sky for sudden flashes of X-rays, using optics modelled on a lobster’s eyes.",
  },
  60089: {
    purpose: "Astronomy",
    text: "A French and Chinese telescope that catches gamma-ray bursts, the brightest explosions in the universe.",
  },
  44874: {
    purpose: "Astronomy",
    text: "Measures the size of planets around other stars, by watching for the tiny dip in light as they pass in front.",
  },
  63182: {
    purpose: "Astronomy",
    text: "Maps the whole sky in about a hundred infrared colours, to study how galaxies formed and to look for water ice in our own.",
  },
  41173: {
    purpose: "Astronomy",
    text: "A Chinese detector that looks for signs of dark matter in high-energy particles from space.",
  },
  36395: {
    name: "Solar Dynamics Observatory",
    purpose: "Watching the Sun",
    text: "Photographs the Sun almost without a break, to understand the flares and storms that can disrupt power and radio on Earth.",
  },
  29479: {
    purpose: "Watching the Sun",
    text: "A Japanese telescope that studies the Sun’s magnetic field and how it heats the outer atmosphere.",
  },
  62256: ECLIPSE,
  62258: ECLIPSE,

  // Watching Earth
  37849: {
    purpose: "Weather and climate",
    text: "Feeds weather forecasts and tracks long-term change in the air, land and sea. It can also photograph city lights at night.",
  },
  27424: {
    purpose: "Earth science",
    text: "Follows water around the planet, from clouds and rain to sea ice and snow.",
  },
  28376: {
    purpose: "Earth science",
    text: "Measures the ozone layer, air pollution and gases that affect the climate.",
  },
  40059: {
    name: "Orbiting Carbon Observatory 2",
    purpose: "Earth science",
    text: "Maps carbon dioxide in the air, to show where it’s being released and soaked up.",
  },
  39084: {
    purpose: "Earth photos",
    text: "Photographs all of Earth’s land every 16 days, adding to a record that goes back to 1972. The pictures are free for anyone.",
  },
  46984: {
    name: "Sentinel-6 Michael Freilich",
    purpose: "Earth science",
    text: "Measures the height of the sea all round the world to within a few centimetres, carrying on a record that began in 1992.",
  },
  43613: {
    purpose: "Earth science",
    text: "Fires a laser at the ground 10,000 times a second to measure the height of ice sheets, sea ice and forests.",
  },
  54754: {
    name: "Surface Water and Ocean Topography",
    purpose: "Earth science",
    text: "Maps the height of nearly all the water on Earth’s surface, from ocean currents to rivers and lakes.",
  },
  58928: {
    purpose: "Earth science",
    text: "Studies the colour of the oceans to track plankton, and measures haze and clouds in the air.",
  },
  59908: {
    purpose: "Earth science",
    text: "A European and Japanese satellite that looks inside clouds to show how they warm or cool the planet.",
  },
  63772: {
    purpose: "Earth science",
    text: "Uses radar that passes through leaves to estimate how much wood, and so how much carbon, the world’s forests hold.",
  },
  65053: {
    purpose: "Earth science",
    text: "A radar built by NASA and India that spots the ground moving by as little as a centimetre, from earthquakes to melting ice.",
  },
  36508: {
    purpose: "Earth science",
    text: "Measures how thick the ice is near the poles, and how fast it’s changing.",
  },
  40376: {
    purpose: "Earth science",
    text: "Measures how much water is in the soil, which helps predict droughts, floods and harvests.",
  },
  36036: {
    purpose: "Earth science",
    text: "Measures water in the soil and salt in the sea.",
  },
  39574: {
    purpose: "Weather",
    text: "Measures rain and snow around the world, with a radar that sees inside storms in 3D. Other satellites’ rain measurements are matched to its own, so together they map rain every half hour.",
  },
  41240: {
    purpose: "Earth science",
    text: "Measures sea level around the world to within a few centimetres.",
  },

  // Oddities
  53109: {
    name: "GreenCube",
    purpose: "Amateur radio",
    text: "Built by a university team in Rome to try growing cress in space. Afterwards it became a popular relay for amateur radio, because it flies much higher than most small satellites.",
  },
  7530: {
    purpose: "Amateur radio",
    text: "Launched in 1974 and given up for dead in 1981 when its battery failed. In 2002 it came back to life on solar power alone, and it works whenever it’s in sunlight.",
  },
};

/** Good ones to look at first: the ISS, Hubble, Tiangong and Chandra. */
export const starters = [25544, 20580, 48274, 25867];

interface Family {
  /** Which catalogue names belong to it. */
  match: RegExp;
  /** Only satellites with this purpose in the catalogue. */
  category?: string;
  /** Left out when the family does several different jobs. */
  purpose?: string;
  text: string;
}

/** Groups of satellites that do the same job. The first match wins. */
const families: Family[] = [
  // Internet, phones and broadcasting
  {
    match: /^STARLINK.*\[DTC\]/,
    purpose: "Mobile phone signal",
    text: "A Starlink that connects straight to ordinary mobile phones, to fill in places with no signal.",
  },
  {
    match: /^STARLINK/,
    purpose: "Internet",
    text: "Part of SpaceX’s network that beams internet to small dishes on the ground. It takes thousands, because each one is so low that it’s only overhead for a few minutes.",
  },
  {
    match: /^ONEWEB/,
    purpose: "Internet",
    text: "Part of a network that provides internet to businesses, ships, aircraft and remote communities.",
  },
  {
    match: /^KUIPER/,
    purpose: "Internet",
    text: "Part of Amazon’s internet network, a rival to Starlink.",
  },
  {
    match: /^QIANFAN/,
    purpose: "Internet",
    text: "Part of a Chinese internet network run from Shanghai. The name means “thousand sails”.",
  },
  {
    match: /^(HULIANWANG|GUOWANG)/,
    purpose: "Internet",
    text: "Part of Guowang, China’s national internet network. “Hulianwang” is simply Chinese for “internet”.",
  },
  {
    match: /^RASSVET-3/,
    purpose: "Internet",
    text: "Part of a Russian internet network being built by the company Bureau 1440.",
  },
  {
    match: /^O3B/,
    purpose: "Internet",
    text: "Provides internet to islands, ships and remote places from a ring above the equator.",
  },
  {
    match: /^(SPACEMOBILE|BLUEWALKER|LYNK)/,
    purpose: "Mobile phone signal",
    text: "Connects straight to ordinary mobile phones, to fill in places with no signal.",
  },
  {
    match: /^IRIDIUM/,
    purpose: "Satellite phones",
    text: "Carries calls and messages for satellite phones anywhere on Earth, including the poles.",
  },
  {
    match: /^GLOBALSTAR/,
    purpose: "Satellite phones",
    text: "Carries satellite phone calls and tracker signals. It’s also what iPhones use to send an emergency text where there’s no signal.",
  },
  {
    match: /^INMARSAT/,
    purpose: "Communications",
    text: "Connects ships and aircraft, including their distress calls.",
  },
  {
    match: /^(ORBCOMM|GONETS|TIANQI|CONNECTA|SATELIOT|FOSSASAT|APRIZESAT)/,
    purpose: "Short messages",
    text: "Relays short messages, mostly from things rather than people, such as shipping containers, farm sensors and meters.",
  },
  {
    match: /^GEESAT/,
    purpose: "Connected cars",
    text: "Part of a network from the Chinese car maker Geely. It helps vehicles find their exact position and send small amounts of data.",
  },
  {
    match: /^KINEIS/,
    purpose: "Tracking",
    text: "Picks up small beacons all over the world, including tags that follow whales, turtles and birds.",
  },
  {
    match: /^SITRO-AIS/,
    purpose: "Ship tracking",
    text: "Listens for the radio signals ships send out to say where they are.",
  },
  {
    match: /^(TDRS|TIANLIAN)/,
    purpose: "Relay",
    text: "Passes signals between the ground and other spacecraft, so they can stay in touch from the far side of the world.",
  },
  {
    match:
      /^(INTELSAT|SES|EUTELSAT|ASTRA|GALAXY|ECHOSTAR|DIRECTV|ASIASAT|JCSAT|TURKSAT|KOREASAT|APSTAR|ZHONGXING|THAICOM|OPTUS|VIASAT)\b/,
    purpose: "TV and communications",
    text: "Carries TV channels, internet or phone calls. Most of these circle once a day, so they seem to hang still in the sky and a dish can stay pointed at them.",
  },
  {
    match: /^(XM-|SXM-)/,
    purpose: "Radio",
    text: "Broadcasts Sirius XM radio to cars and homes across North America.",
  },

  // Navigation
  {
    match: /^NAVSTAR/,
    purpose: "Navigation",
    text: "One of the GPS satellites. Each broadcasts the exact time, and your phone works out where it is by comparing at least four of them.",
  },
  {
    match: /GALILEO/,
    purpose: "Navigation",
    text: "Part of Galileo, Europe’s own version of GPS. Most phones use both together.",
  },
  {
    match: /^BEIDOU/,
    purpose: "Navigation",
    text: "Part of BeiDou, China’s own version of GPS.",
  },
  {
    match: /^COSMOS/,
    category: "NAV",
    purpose: "Navigation",
    text: "Part of GLONASS, Russia’s own version of GPS.",
  },
  {
    match: /^QZS/,
    purpose: "Navigation",
    text: "Makes GPS more accurate in Japan, where tall buildings and mountains block the view of other satellites.",
  },
  {
    match: /^(IRNSS|NVS)/,
    purpose: "Navigation",
    text: "Part of NavIC, India’s own navigation system.",
  },
  {
    match: /^CENTISPACE/,
    purpose: "Navigation",
    text: "Broadcasts corrections that make satellite navigation more precise.",
  },

  // Weather
  {
    match: /^(GOES|METEOSAT|HIMAWARI|ELEKTRO)/,
    purpose: "Weather",
    text: "Hangs over the same part of the world all day and photographs its weather every few minutes, for forecasts and storm warnings.",
  },
  {
    match: /^(NOAA|METOP|METEOR-M|FENGYUN|DMSP|ARKTIKA)/,
    purpose: "Weather",
    text: "Measures clouds, temperature and moisture around the world for weather forecasts.",
  },
  {
    match: /^TOMORROW/,
    purpose: "Weather",
    text: "Measures rain and storms for the forecasting company Tomorrow.io.",
  },
  {
    match: /^CYGFM/,
    purpose: "Weather",
    text: "One of a group that measures wind speeds inside hurricanes, by listening to GPS signals bouncing off the sea.",
  },
  {
    match: /^LEMUR/,
    text: "A small satellite built by the company Spire. Most of them track ships and aircraft, and measure the weather from how GPS signals bend through the air.",
  },

  // Watching Earth
  {
    match: /^FLOCK/,
    purpose: "Earth photos",
    text: "A shoebox-sized camera from the company Planet. Together they photograph almost all the land on Earth every day.",
  },
  {
    match: /^(SKYSAT|PELICAN)/,
    purpose: "Earth photos",
    text: "Takes close-up pictures for the company Planet, sharp enough to see cars.",
  },
  {
    match: /^(WORLDVIEW|LEGION|GLOBAL-|PLEIADES|NUSAT|GRUS|SUPERVIEW-|JILIN)/,
    purpose: "Earth photos",
    text: "Takes detailed pictures of the ground to sell, for things like maps, farming, insurance and news.",
  },
  {
    match: /^LANDSAT/,
    purpose: "Earth photos",
    text: "Part of the longest record of Earth from space. Landsat satellites have photographed the land since 1972, and the pictures are free for anyone.",
  },
  {
    match: /^SENTINEL-6/,
    purpose: "Earth science",
    text: "Measures sea level around the world to within a few centimetres.",
  },
  {
    match: /^SENTINEL/,
    text: "Part of Copernicus, Europe’s programme for watching the land, sea and air. Its data is free for anyone.",
  },
  {
    match: /^(ICEYE|CAPELLA|UMBRA|STRIX|QPS-SAR|PIESAT)/,
    purpose: "Radar pictures",
    text: "Makes pictures with radar instead of a camera, so it can see through cloud and in the dark.",
  },
  {
    match: /^GHGSAT/,
    purpose: "Finding gas leaks",
    text: "Spots methane leaking from places like oil wells, coal mines and rubbish dumps.",
  },
  {
    match: /^(FOREST-|FIRESAT)/,
    purpose: "Finding wildfires",
    text: "Looks for the heat of wildfires, to catch them while they’re small.",
  },
  {
    match: /^GAOFEN/,
    text: "Part of China’s programme for detailed pictures of Earth. The name means “high resolution”.",
  },

  // Science
  {
    match: /^GRACE-FO/,
    purpose: "Earth science",
    text: "One of a pair that chase each other round Earth. Tiny changes in the gap between them show where gravity is stronger, which reveals melting ice and water underground.",
  },
  {
    match: /^SWARM [ABC]$/,
    purpose: "Earth science",
    text: "One of three European satellites that map Earth’s magnetic field.",
  },
  {
    match: /^MMS \d/,
    purpose: "Space science",
    text: "One of four that fly in formation to study how magnetic fields snap and reconnect, which helps drive auroras and solar flares.",
  },
  {
    match: /^THEMIS/,
    purpose: "Space science",
    text: "Studies what sets off sudden bursts of light in the auroras.",
  },
  {
    match: /^PUNCH/,
    purpose: "Watching the Sun",
    text: "One of four that watch the Sun’s outer atmosphere turn into the solar wind.",
  },
  {
    match: /^(LAGEOS|LARES|STARLETTE|STELLA$|AJISAI|LARETS)|ETALON/,
    purpose: "Measuring Earth",
    text: "A ball covered in reflectors, with no power or electronics. Lasers bounced off it from the ground measure Earth’s shape, its gravity and the drift of continents.",
  },
  {
    match: /^(CALSPHERE|SURCAL|TEMPSAT|LCS|RIGIDSPHERE)/,
    purpose: "Radar target",
    text: "A simple target from the 1960s or 70s. Its size is well known, so radars can be tested against it.",
  },

  // Crew and cargo
  {
    match: /^(SOYUZ|CREW DRAGON|SHENZHOU)/,
    purpose: "Carrying crew",
    text: "Takes astronauts to a space station, then waits there to bring them home.",
  },
  {
    match: /^(PROGRESS|CYGNUS|TIANZHOU)/,
    purpose: "Carrying cargo",
    text: "Brings food, fuel and equipment to a space station.",
  },
  {
    match: /^(ISS|CSS) \(|^POISK/,
    purpose: "Space station",
    text: "One of the modules that make up a space station.",
  },

  {
    match: /^SZ-\d+ MODULE/,
    purpose: "Human spaceflight",
    text: "The front section of a Shenzhou crew capsule. It’s left in orbit when the rest comes home, and falls back by itself later.",
  },

  // Leftovers and passengers
  {
    match: /^CELESTIS/,
    purpose: "Space burial",
    text: "Carries small capsules of people’s ashes as a memorial, attached to the craft that took them up.",
  },
  {
    // One with an & is joined to something else, and the catalogue says what that's for.
    match: /^[^&]+ R\/B$/,
    purpose: "Used rocket",
    text: "The last stage of a rocket, left in orbit after doing its job.",
  },

  // Military
  {
    match: /^SBIRS/,
    purpose: "Missile warning",
    text: "Watches for the heat of missile launches, for the US military.",
  },
  {
    match: /^(AEHF|WGS|MUOS)/,
    purpose: "Military communications",
    text: "Carries messages for the US military and its allies.",
  },
  {
    match: /^(SDA_|SDA-|PRAETORIAN SDA|CHECKMATE)/,
    purpose: "Military communications",
    text: "Part of a US military network that passes data quickly between satellites and forces on the ground.",
  },
  {
    match: /^HAWK-/,
    purpose: "Finding radio signals",
    text: "Works in groups of three to pinpoint radio signals, such as those from ships that have switched off their trackers.",
  },
  {
    match: /^YAOGAN/,
    text: "China describes these as satellites for science, farming and disaster relief. Outside experts believe they mostly gather intelligence for the military.",
  },
  {
    match: /^(SHIYAN|SHIJIAN)/,
    text: "A Chinese satellite for testing new technology. China says little about what most of them do.",
  },
  {
    match: /^TJS/,
    text: "China says these test communications technology. Outside experts believe some listen for radio signals or watch for missile launches.",
  },
  {
    match: /^COSMOS/,
    text: "Russia uses the name Cosmos for most of its military satellites, and rarely says what each one does.",
  },
  {
    match: /^USA \d/,
    text: "A US military satellite. Their exact jobs are often secret.",
  },
];

/** The catalogue's codes: https://planet4589.org/space/gcat/web/cat/pcols.html */
const categories: Record<string, About> = {
  AST: { purpose: "Astronomy", text: "Studies the Sun, stars or galaxies from above the air." },
  BIO: { purpose: "Biology", text: "Carries experiments on living things." },
  CAL: {
    purpose: "Calibration",
    text: "A target with a known size, used to check radars and measure the thin upper air.",
  },
  COM: { purpose: "Communications", text: "Relays signals such as internet, TV, calls or data." },
  EDU: { purpose: "Education", text: "Built to teach people how to make and run a satellite." },
  EOSCI: { purpose: "Earth science", text: "Measures the land, sea or air to study the planet." },
  EW: { purpose: "Missile warning", text: "Watches for the heat of missile launches." },
  GEOD: { purpose: "Measuring Earth", text: "Measures Earth’s shape and gravity very precisely." },
  IMG: { purpose: "Earth photos", text: "Takes pictures of the ground." },
  "IMG-R": {
    purpose: "Radar pictures",
    text: "Makes pictures of the ground with radar, so it can see through cloud and in the dark.",
  },
  INF: { purpose: "Support", text: "Carries or releases other satellites." },
  MET: { purpose: "Weather", text: "Watches the weather for forecasts." },
  "MET-RO": {
    purpose: "Weather",
    text: "Measures the air by how it bends signals from navigation satellites.",
  },
  MGRAV: { purpose: "Weightlessness", text: "Runs experiments that need weightlessness." },
  MISC: { purpose: "Other", text: "Doesn’t fit the usual kinds of satellite." },
  NAV: { purpose: "Navigation", text: "Broadcasts signals that tell people where they are." },
  SCI: { purpose: "Space science", text: "Studies Earth and the space around it." },
  SIG: { purpose: "Finding radio signals", text: "Picks up and locates radio signals." },
  SS: { purpose: "Human spaceflight", text: "Part of, or a visitor to, a crewed space station." },
  TARG: { purpose: "Target", text: "A target for testing sensors or weapons." },
  TECH: { purpose: "Testing technology", text: "Tries out new equipment in space." },
};

const operators: Record<string, string> = {
  A: "Run by a university, amateurs or a non-profit.",
  D: "Run for the military.",
};

/** The same for satellites with no description of their own in the list above. */
const nicknames: Record<number, string> = {
  39417: "TshepisoSat",
  39574: "Global Precipitation Measurement",
  42758: "Insight",
  59588: "Advanced Composite Solar Sail System",
};

/** What people call a satellite, when its catalogue name doesn't say. */
export function nicknameOf(noradId: number): string | undefined {
  return notable[noradId]?.name ?? nicknames[noradId];
}

/** What a satellite is for, if that's clear from its name alone. Needs no catalogue. */
export function purposeByName(noradId: number, name: string): string | undefined {
  const known = notable[noradId] ?? families.find((family) => family.match.test(name));
  // A family split by category can't be told apart without the catalogue.
  return known && "category" in known ? undefined : known?.purpose;
}

/** What a satellite is for, or undefined if nobody has said. */
export function describe(
  noradId: number,
  name: string,
  entry: CatalogEntry | undefined,
): About | undefined {
  const known = notable[noradId];
  if (known) return known;

  // Two codes mean it does two jobs.
  const codes = entry?.categories ?? [];
  const jobs = codes.map((code) => categories[code]).filter((job) => job !== undefined);
  const [first, second] = new Set(jobs.map((job) => job.purpose));
  const purpose = second ? `${first} and ${second.toLowerCase()}` : first;

  const family = families.find(
    ({ match, category }) => match.test(name) && (!category || codes.includes(category)),
  );
  if (family) {
    return { purpose: family.purpose ?? purpose ?? "Purpose not published", text: family.text };
  }

  if (!purpose) return undefined;
  const operator = operators[entry?.operatorClass ?? ""];
  return {
    purpose,
    text: [...jobs.map((job) => job.text), operator].filter(Boolean).join(" "),
  };
}
