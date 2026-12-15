import { simplify } from "../satellites/search";

/** Where a spacecraft is: L1 is towards the Sun from Earth, and L2 is away from it. */
export type Region = "l1" | "l2";

/** A spacecraft too far out to orbit Earth. */
export interface Craft {
  /** Its number in JPL's Horizons system. */
  id: number;
  /** What it's called in links. */
  slug: string;
  name: string;
  fullName: string;
  /** Anything else people might search for. */
  also?: string;
  region: Region;
  /** A few words, such as "Infrared telescope". */
  purpose: string;
  text: string;
  launched: string;
  from: string;
  operator: string;
  /** A model of it at its real size, if there is one. */
  model?: string;
}

const CAPE = "Cape Canaveral, Florida";
const KENNEDY = "Kennedy Space Center, Florida";

export const crafts: Craft[] = [
  {
    id: -170,
    slug: "webb",
    name: "Webb",
    fullName: "James Webb Space Telescope",
    also: "JWST",
    region: "l2",
    purpose: "Infrared telescope",
    text: "The largest telescope ever sent to space. It sees heat rather than visible light, to find the first galaxies and study the air of planets around other stars. Its sunshield is about the size of a tennis court.",
    launched: "2021-12-25",
    from: "Kourou, French Guiana",
    operator: "NASA, with ESA and Canada’s CSA",
    model: "models/webb.glb",
  },
  {
    id: -211,
    slug: "roman",
    name: "Roman",
    fullName: "Nancy Grace Roman Space Telescope",
    also: "RST WFIRST",
    region: "l2",
    purpose: "Wide-field telescope",
    text: "About as sharp as Hubble, but each picture covers at least 100 times more sky. It will map a vast number of galaxies to study dark energy, and look for planets around other stars. It reached L2 in December 2026.",
    launched: "2026-08-30",
    from: KENNEDY,
    operator: "NASA",
  },
  {
    id: -680,
    slug: "euclid",
    name: "Euclid",
    fullName: "Euclid space telescope",
    region: "l2",
    purpose: "Mapping galaxies",
    text: "Making a 3D map of galaxies across a third of the sky, to work out what dark matter and dark energy are doing to the universe.",
    launched: "2023-07-01",
    from: CAPE,
    operator: "ESA",
  },
  {
    id: -21,
    slug: "soho",
    name: "SOHO",
    fullName: "Solar and Heliospheric Observatory",
    region: "l1",
    purpose: "Watching the Sun",
    text: "Has watched the Sun since 1996, on a mission planned to last two years. By blocking out the Sun’s disc to see around it, it has also found more than 5,000 comets.",
    launched: "1995-12-02",
    from: CAPE,
    operator: "ESA and NASA",
  },
  {
    id: -92,
    slug: "ace",
    name: "ACE",
    fullName: "Advanced Composition Explorer",
    region: "l1",
    purpose: "Solar wind and cosmic rays",
    text: "Samples the particles streaming past from the Sun and from far outside the solar system, to learn what they’re made of.",
    launched: "1997-08-25",
    from: CAPE,
    operator: "NASA",
  },
  {
    id: -8,
    slug: "wind",
    name: "Wind",
    fullName: "Wind",
    region: "l1",
    purpose: "Solar wind",
    text: "Measures the solar wind, the stream of particles that flows from the Sun, before it reaches Earth. It’s the oldest spacecraft out here.",
    launched: "1994-11-01",
    from: CAPE,
    operator: "NASA",
  },
  {
    id: -78,
    slug: "dscovr",
    name: "DSCOVR",
    fullName: "Deep Space Climate Observatory",
    region: "l1",
    purpose: "Photographing Earth",
    text: "Always looks back at Earth’s sunlit side, so its camera can photograph the whole disc several times a day. It also used to warn of solar storms, a job SOLAR-1 has taken over.",
    launched: "2015-02-11",
    from: CAPE,
    operator: "NOAA, with NASA",
  },
  {
    id: -156,
    slug: "aditya-l1",
    name: "Aditya-L1",
    fullName: "Aditya-L1 solar observatory",
    region: "l1",
    purpose: "Watching the Sun",
    text: "India’s first mission to study the Sun. It watches the Sun’s surface and its faint outer atmosphere, the corona.",
    launched: "2023-09-02",
    from: "Sriharikota, India",
    operator: "ISRO",
  },
  {
    id: -43,
    slug: "imap",
    name: "IMAP",
    fullName: "Interstellar Mapping and Acceleration Probe",
    region: "l1",
    purpose: "Mapping the Sun’s bubble",
    text: "Maps the edge of the giant bubble that the solar wind blows around the solar system, which shields us from much of the radiation outside it.",
    launched: "2025-09-24",
    from: KENNEDY,
    operator: "NASA",
  },
  {
    id: -171,
    slug: "carruthers",
    name: "Carruthers",
    fullName: "Carruthers Geocorona Observatory",
    also: "CGO",
    region: "l1",
    purpose: "Earth’s outermost air",
    text: "Photographs the faint ultraviolet glow of Earth’s outermost atmosphere, which stretches far beyond most satellites.",
    launched: "2025-09-24",
    from: KENNEDY,
    operator: "NASA",
  },
  {
    id: -231,
    slug: "solar-1",
    name: "SOLAR-1",
    fullName: "Space weather Observations at L1 to Advance Readiness 1",
    also: "SWFO-L1",
    region: "l1",
    purpose: "Solar storm warnings",
    text: "Watches for eruptions on the Sun and measures the solar wind, to warn of storms that can disrupt power grids, radio and satellites.",
    launched: "2025-09-24",
    from: KENNEDY,
    operator: "NOAA",
  },
];

export const WEBB = -170;

export const craftById = (id: number) => crafts.find((craft) => craft.id === id);

export const regions: Record<Region, { name: string; caption: string }> = {
  l1: { name: "L1", caption: "L1 is always between Earth and the Sun" },
  l2: { name: "L2", caption: "L2 is always out beyond Earth’s night side" },
};

/** Finds spacecraft whose name has a word starting with this, or all of them at L1 or L2. */
export function searchCrafts(text: string): Craft[] {
  const query = simplify(text);
  if (!query) return [];
  if (query === "l1" || query === "l2") return crafts.filter(({ region }) => region === query);
  return crafts.filter(({ name, fullName, also }) =>
    ` ${simplify(`${name} ${fullName} ${also ?? ""}`)}`.includes(` ${query}`),
  );
}
