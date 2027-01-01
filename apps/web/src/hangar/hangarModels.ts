import { describe } from "../satellites/about";
import { crafts } from "../deepspace/crafts";
import { MOON } from "../deepspace/positions";
import { fleets, models } from "../satellites/models";

/** Where the hangar files a model: round Earth, at L1 or L2, or round the Moon. */
export type Place = "earth" | "l1" | "l2" | "moon";

export const places: { place: Place; title: string; about: string; also: string }[] = [
  {
    place: "earth",
    title: "Around Earth",
    also: "Also round Earth",
    about: "From a few hundred kilometres up to TESS, which swings out almost as far as the Moon.",
  },
  {
    place: "l1",
    title: "At L1",
    also: "Also at L1",
    about: "1.5 million km towards the Sun, where they can watch it with nothing in the way.",
  },
  {
    place: "l2",
    title: "At L2",
    also: "Also at L2",
    about: "1.5 million km out beyond Earth’s night side, where it’s cold and dark.",
  },
  {
    place: "moon",
    title: "Around the Moon",
    also: "Also round the Moon",
    about: "About 384,000 km away, in orbit round it.",
  },
];

/** A spacecraft Apogee has a 3D model of. */
export interface HangarModel {
  /** What it's called in the hangar's address, as in /hangar?model=hubble. */
  slug: string;
  name: string;
  purpose: string;
  text: string;
  /** In public/models. */
  file: string;
  /** How big it really is, in words. */
  size: string;
  /** Where the model came from. */
  credit: { by: string; at: string };
  /** A satellite's catalogue number or a spacecraft's slug, for links to the globe. */
  target: number | string;
  /** Where it is. Satellites that share its model may be somewhere else. */
  where: Place;
  /** How far to zoom in from fitting all of it, for ones with long thin booms. */
  zoom?: number;
  /** When satellites built the same share it, all of them, to fly to any one. */
  fleet?: { target: number | string; name: string; where: Place }[];
  /** Why they look alike: they really were built the same, so the model isn't a stand-in. */
  alike?: string;
  /** Who those somewhere else are, for a pointer to this model from there. */
  away?: string;
  /** For a fleet of thousands: links show one of them, rather than listing them all. */
  fleetSlug?: string;
  /** A simple shape built from published sizes, for illustration, rather than a real model. */
  basic?: boolean;
  /** For a basic shape: whose sizes it's built from, and who runs the fleet. */
  sizes?: string;
  owner?: string;
}

/** What to say about each big fleet's simple shape. */
const fleetCards: Record<string, { purpose: string; text: string; size: string }> = {
  "starlink-v2-mini": {
    purpose: "Internet",
    text: "SpaceX’s Starlinks launched since 2023, now most of the fleet. Each serves about four times as many users as the ones before, and lasers pass signals between them in orbit.",
    size: "About 29 m across its two solar wings, on a flat body about 4.1 m by 2.7 m",
  },
  oneweb: {
    purpose: "Internet",
    text: "The first generation of OneWeb, over 600 small satellites about 1,200 km up, higher than Starlink. They bring internet to places cables don’t reach, through ground stations and dishes rather than lasers between them.",
    size: "About 5 m across its two solar panels, on a body about 1.3 m long",
  },
};

/** For the models that are shared. */
const alike: Record<string, { alike: string; away?: string }> = {
  "landsat-8": {
    alike:
      "Landsat 9 is very nearly a copy of Landsat 8, with upgraded instruments, so the two look almost the same.",
  },
  "sentinel-6": {
    alike:
      "Sentinel-6A and 6B are identical twins, built together so that the second could take over measuring the sea when the first wears out.",
  },
  mms: {
    alike:
      "The four were built as identical copies, so they could fly in a tight group and measure the same thing in four places at once.",
  },
  themis: {
    alike:
      "Five identical probes went up together in 2007. In 2010, two of them, THEMIS B and C, were sent on to the Moon and renamed ARTEMIS-P1 and P2: the very same spacecraft, now somewhere else.",
    away: "THEMIS B and C, sent on to the Moon in 2010",
  },
  "tdrs-first": {
    alike: "TDRS 1 to 7 were all built by TRW to one design, so they really do look the same.",
  },
  "tdrs-later": {
    alike:
      "TDRS 8 and 11 to 13 are two generations of Boeing’s design, with only small changes between them, so they look almost the same.",
  },
  cygnss: {
    alike:
      "The eight were built as identical copies, spread out round one orbit so that together they measure winds over more of the ocean.",
  },
};

/** The rest comes from what the globe already says about each one. */
const satellites: {
  noradId: number;
  slug: string;
  name: string;
  size: string;
  by: string;
  /** Its name in the catalogue, for satellites described by what they're called. */
  known?: string;
  zoom?: number;
}[] = [
  {
    noradId: 25544,
    slug: "space-station",
    name: "The space station",
    size: "109 m from end to end, a little longer than a rugby field",
    by: "NASA 3D Resources, simplified",
  },
  {
    noradId: 48274,
    slug: "tiangong",
    name: "Tiangong",
    size: "About 58 m across its lab modules’ solar wings, and 17 m along each module",
    by: "Apogee, from the sizes China has published",
  },
  {
    noradId: 20580,
    slug: "hubble",
    name: "Hubble",
    size: "13.2 m long, about as long as a bus",
    by: "NASA, simplified",
  },
  {
    noradId: 25867,
    slug: "chandra",
    name: "Chandra",
    size: "13.8 m long, and 19.5 m across its solar panels",
    by: "NASA 3D Resources, simplified",
  },
  ...(
    [
      [36395, "sdo", "Solar Dynamics Observatory", "About 4.5 m tall and 6 m across"],
      [29479, "hinode", "Hinode", "About 4 m tall"],
      [33053, "fermi", "Fermi", "About 15 m across its solar panels, and 2.8 m tall"],
      [27424, "aqua", "Aqua", "About 17 m from end to end with its solar panel out"],
      [28376, "aura", "Aura", "About 17 m from end to end with its solar panel out"],
      [39084, "landsat-8", "Landsat 8", "3 m long and 2.4 m across, with a 9 m solar panel"],
      [
        43613,
        "icesat-2",
        "ICESat-2",
        "About 3.8 m long, and 7 m from end to end with its solar panel out",
      ],
      [40059, "oco-2", "OCO-2", "2.1 m tall, a little taller than a door"],
      [37849, "suomi-npp", "Suomi NPP", "4.2 m long, about as long as a car"],
      [46984, "sentinel-6", "Sentinel-6", "5.1 m long, 4.2 m wide and 2.3 m tall"],
      [41240, "jason-3", "Jason-3", "About 10 m across its solar panels, on a body 1 m across"],
      [
        39574,
        "gpm",
        "GPM",
        "6.5 m tall from the tip of its lower solar wing to its antenna, and 3,850 kg",
      ],
    ] as const
  ).map(([noradId, slug, name, size]) => ({
    noradId,
    slug,
    name,
    size,
    by: "NASA 3D Resources, simplified",
  })),
  ...(
    [
      [
        40482,
        "mms",
        "MMS",
        "MMS 1",
        "3.5 m across and 1.2 m tall. Its wire antennas reach 60 m out, much further than shown",
      ],
      [
        30580,
        "themis",
        "THEMIS",
        "THEMIS A",
        "84 cm across. Its wire antennas reach 20 to 25 m out, much further than shown",
      ],
      [
        19548,
        "tdrs-first",
        "TDRS, first generation",
        "TDRS 3",
        "17.4 m across its solar panels, with two 4.9 m dishes",
      ],
      [
        39070,
        "tdrs-later",
        "TDRS, later generations",
        "TDRS 11",
        "21 m across its solar panels, with two 4.6 m dishes",
      ],
      [41887, "cygnss", "CYGNSS", "CYGFM01", "1.6 m across its solar panels, and 29 kg"],
    ] as const
  ).map(([noradId, slug, name, known, size]) => ({
    noradId,
    slug,
    name,
    size,
    known,
    by: "NASA 3D Resources, simplified",
    // Their booms are long and thin, and would leave the body a speck.
    zoom: slug === "mms" || slug === "themis" ? 3 : undefined,
  })),
];

const further: { slug: string; size: string; by: string; at: string; zoom?: number }[] = [
  {
    slug: "webb",
    size: "21 m by 14 m across its sunshield",
    by: "NASA 3D Resources, simplified and recoloured",
    at: "https://github.com/nasa/NASA-3D-Resources",
  },
  ...(
    [
      ["roman", "12.8 m tall with its cover open, about as tall as a four-storey building"],
      ["soho", "9.5 m across its solar panels, on a body 4.3 m tall"],
      ["ace", "8.3 m across its solar panels, on a body 1.6 m across"],
      [
        "wind",
        "2.4 m across and 1.8 m tall. Its longest wire antennas really reach 50 m out each side, drawn short here",
      ],
      ["dscovr", "About 7 m across its solar panels, on a body 1.9 m long"],
      ["tess", "3.9 m across its solar panels, on a body about 1.5 m tall"],
      [
        "lro",
        "4.3 m across its solar panels, and 3.9 m tall, almost as tall as a double-decker bus",
      ],
    ] as const
  ).map(([slug, size]) => ({
    slug,
    size,
    by: "NASA 3D Resources, simplified",
    at: "https://github.com/nasa/NASA-3D-Resources",
    // Its antennas are long and thin, and would leave the body a speck.
    zoom: slug === "wind" ? 6 : undefined,
  })),
];

/** Every satellite and spacecraft with this model, if there's more than one. */
function fleetOf(file: string): HangarModel["fleet"] {
  const fleet = [
    ...Object.entries(models)
      .filter(([, model]) => model.file === file)
      .map(([noradId, { name }]) => ({
        target: Number(noradId),
        name: name ?? noradId,
        where: "earth" as const,
      })),
    // THEMIS B and C, which went on to the Moon.
    ...crafts
      .filter(({ model }) => model?.file === file)
      .map(({ slug, name, region }) => ({ target: slug, name, where: region })),
  ]
    // In the order of their names, with CYGNSS 2 before CYGNSS 10.
    .sort((one, other) => one.name.localeCompare(other.name, "en", { numeric: true }));
  return fleet.length > 1 ? fleet : undefined;
}

export const hangar: HangarModel[] = [
  ...satellites.map(({ noradId, slug, name, size, by, known, zoom }) => {
    const about = describe(noradId, known ?? "", undefined)!;
    const model = models[noradId]!;
    return {
      slug,
      name,
      purpose: about.purpose,
      text: about.text,
      file: model.file,
      size,
      credit: { by, at: model.source },
      target: noradId,
      where: "earth" as const,
      zoom,
      basic: model.basic,
      sizes: model.sizes,
      owner: model.owner,
      fleet: fleetOf(model.file),
      ...alike[slug],
    };
  }),
  ...fleets.map(({ slug, name, owner, model }) => ({
    slug,
    name,
    ...fleetCards[slug]!,
    file: model.file,
    credit: { by: model.by, at: model.source },
    target: slug,
    where: "earth" as const,
    fleetSlug: slug,
    basic: true,
    sizes: model.sizes,
    owner,
  })),
  ...further.map(({ slug, size, by, at, zoom }) => {
    const craft = crafts.find((one) => one.slug === slug)!;
    return {
      slug,
      name: craft.name,
      purpose: craft.purpose,
      text: craft.text,
      file: craft.model!.file,
      size,
      credit: { by, at },
      target: slug,
      where: craft.region,
      zoom,
    };
  }),
];

/** Spacecraft out here with no model yet. The Moon itself isn't one. */
export function withoutModelIn(place: Place) {
  return crafts.filter(({ region, model, id }) => region === place && !model && id !== MOON);
}

/** Models filed somewhere else that some of the satellites here share, with who they are. */
export function visitorsIn(place: Place): { model: HangarModel; names: string[] }[] {
  return hangar.flatMap((model) => {
    if (model.where === place) return [];
    const here = model.fleet?.filter(({ where }) => where === place) ?? [];
    return here.length ? [{ model, names: here.map(({ name }) => name) }] : [];
  });
}
