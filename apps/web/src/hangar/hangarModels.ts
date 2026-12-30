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
}

/** The rest comes from what the globe already says about each one. */
const satellites: {
  noradId: number;
  slug: string;
  name: string;
  size: string;
  by: string;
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
    ] as const
  ).map(([noradId, slug, name, size]) => ({
    noradId,
    slug,
    name,
    size,
    by: "NASA 3D Resources, simplified",
  })),
];

const further: { slug: string; size: string; by: string; at: string }[] = [
  {
    slug: "webb",
    size: "21 m by 14 m across its sunshield",
    by: "NASA 3D Resources, simplified and recoloured",
    at: "https://github.com/nasa/NASA-3D-Resources",
  },
];

export const hangar: HangarModel[] = [
  ...satellites.map(({ noradId, slug, name, size, by }) => {
    const about = describe(noradId, "", undefined)!;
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
    };
  }),
  ...further.map(({ slug, size, by, at }) => {
    const craft = crafts.find((one) => one.slug === slug)!;
    return {
      slug,
      name: craft.name,
      purpose: craft.purpose,
      text: craft.text,
      file: craft.model!,
      size,
      credit: { by, at },
      target: slug,
      where: "beyond" as const,
    };
  }),
];
