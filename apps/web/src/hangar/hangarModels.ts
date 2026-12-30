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
