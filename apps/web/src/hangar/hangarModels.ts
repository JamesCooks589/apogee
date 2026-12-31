import { describe } from "../satellites/about";
import { crafts } from "../deepspace/crafts";
import { models } from "../satellites/models";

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
  where: "earth" | "beyond";
  /** How far to zoom in from fitting all of it, for ones with long thin booms. */
  zoom?: number;
  /** When satellites built the same share it, all of them, to fly to any one. */
  fleet?: { target: number | string; name: string }[];
}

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
      .map(([noradId, { name }]) => ({ target: Number(noradId), name: name ?? noradId })),
    // THEMIS B and C, which went on to the Moon.
    ...crafts
      .filter(({ model }) => model?.file === file)
      .map(({ slug, name }) => ({ target: slug, name })),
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
      fleet: fleetOf(model.file),
    };
  }),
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
      where: "beyond" as const,
      zoom,
    };
  }),
];
