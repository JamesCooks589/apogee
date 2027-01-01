import type { CatalogEntry } from "./catalog";

/**
 * Satellites with a model to go in and see, by catalogue number, and the page each came from. Apart
 * from scene/closeModels.ts so that the page can list them without waiting for Three.js.
 */
const LIT = "It’s lit from where the Sun really is";

export const models: Record<
  number,
  {
    file: string;
    source: string;
    sunlit?: string;
    /** For ones that share a model. */ name?: string;
    /** Who made it, if not NASA. */
    by?: string;
    /** A simple shape built from published sizes, rather than a model of the real thing. */
    basic?: boolean;
    /** Whose sizes those are. */
    sizes?: string;
    /** For a basic shape of one satellite: who runs it, who hasn't endorsed this. */
    owner?: string;
  }
> = {
  25544: { file: "models/station.glb", source: "https://github.com/nasa/NASA-3D-Resources" },
  // No model of it to download, so a basic shape.
  48274: {
    file: "models/tiangong.glb",
    source: "https://en.wikipedia.org/wiki/Tiangong_space_station",
    by: "Apogee, from the sizes China has published",
    sizes: "the sizes China has published",
    owner: "The China Manned Space Agency",
    basic: true,
  },
  20580: { file: "models/hubble.glb", source: "https://science.nasa.gov/mission/hubble/" },
  25867: {
    file: "models/chandra.glb",
    source: "https://github.com/nasa/NASA-3D-Resources",
    sunlit: LIT,
  },
  ...Object.fromEntries(
    (
      [
        [27424, "aqua"],
        [28376, "aura"],
        [33053, "fermi"],
        [43613, "icesat-2"],
        [29479, "hinode"],
        [36395, "sdo"],
        [40059, "oco-2"],
        [37849, "suomi-npp"],
        [41240, "jason"],
        [39574, "gpm"],
        // Those built the same share a model, and the hangar lists them by these names.
        [39084, "landsat-8", "Landsat 8"],
        [49260, "landsat-8", "Landsat 9"],
        [46984, "sentinel-6", "Sentinel-6A"],
        [66514, "sentinel-6", "Sentinel-6B"],
        [40482, "mms", "MMS 1"],
        [40483, "mms", "MMS 2"],
        [40484, "mms", "MMS 3"],
        [40485, "mms", "MMS 4"],
        [30580, "themis", "THEMIS A"],
        [30797, "themis", "THEMIS D"],
        [30798, "themis", "THEMIS E"],
        [19548, "tdrs-first", "TDRS 3"],
        [21639, "tdrs-first", "TDRS 5"],
        [22314, "tdrs-first", "TDRS 6"],
        [23613, "tdrs-first", "TDRS 7"],
        [26388, "tdrs-later", "TDRS 8"],
        [39070, "tdrs-later", "TDRS 11"],
        [39504, "tdrs-later", "TDRS 12"],
        [42915, "tdrs-later", "TDRS 13"],
        [41887, "cygnss", "CYGNSS 1"],
        [41886, "cygnss", "CYGNSS 2"],
        [41891, "cygnss", "CYGNSS 3"],
        [41885, "cygnss", "CYGNSS 4"],
        [41884, "cygnss", "CYGNSS 5"],
        [41890, "cygnss", "CYGNSS 7"],
        [41888, "cygnss", "CYGNSS 8"],
      ] as const
    ).map(([noradId, file, name]: readonly [number, string, string?]) => [
      noradId,
      // Their solar panels stay still here, even the ones that turn.
      {
        name,
        file: `models/${file}.glb`,
        source: "https://github.com/nasa/NASA-3D-Resources",
        sunlit: LIT,
      },
    ]),
  ),
};

/** For the big fleets with no model to download: simple shapes, built from published sizes. */
const basicShape = (file: string, source: string, sizes: string) => ({
  file: `models/${file}.glb`,
  source,
  by: `Apogee, from ${sizes}`,
  /** Whose sizes they are, as in "built from SpaceX’s published sizes". */
  sizes,
  basic: true,
  sunlit: LIT,
});

/** What the catalogue says about a satellite that picks out its fleet. */
type Maker = Pick<CatalogEntry, "designCode" | "operator" | "mass">;

/** The big fleets with a simple shape, and how to tell which satellites are in each. */
export const fleets = [
  {
    slug: "starlink-v2-mini",
    name: "Starlink V2 Mini",
    /** To search for, in lower case. Not "starlink", which means every one. */
    words: ["v2 mini"],
    /** Who runs them, who hasn't endorsed this. */
    owner: "SpaceX",
    // GCAT names each Starlink's design.
    matches: ({ designCode }: Maker) => ["2M", "2MO", "2M D"].includes(designCode),
    model: basicShape(
      "starlink-v2-mini",
      "https://spaceflightnow.com/2023/02/26/spacex-unveils-first-batch-of-larger-upgraded-starlink-satellites/",
      "SpaceX’s published sizes",
    ),
  },
  {
    slug: "oneweb",
    name: "OneWeb",
    words: ["oneweb"],
    owner: "Eutelsat OneWeb",
    // All of the first generation were built alike, and weigh the same.
    matches: ({ operator, mass }: Maker) => !!operator?.includes("OneWeb") && mass === 148,
    model: basicShape(
      "oneweb",
      "https://keeptrack.space/satellite/49283",
      "the sizes reported for it",
    ),
  },
];

/**
 * Small fleets that make a picture on the globe, such as the relay satellites round the
 * geostationary ring. Picked out by their models, and only in the Filter list while they're shown.
 */
export const smallFleets = [
  {
    slug: "tdrs",
    name: "TDRS",
    words: ["tdrs"],
    files: ["models/tdrs-first.glb", "models/tdrs-later.glb"],
  },
  { slug: "cygnss", name: "CYGNSS", words: ["cygnss"], files: ["models/cygnss.glb"] },
];

export const fleetOf = (entry: Maker) => fleets.find(({ matches }) => matches(entry));

/** Gives a satellite its fleet's shape, once the catalogue says who made it and how. */
export function addFleetShape(noradId: number, entry: Maker) {
  const fleet = fleetOf(entry);
  if (fleet && !(noradId in models)) models[noradId] = fleet.model;
}
