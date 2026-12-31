import { simplify } from "../satellites/search";
import { MOON } from "./positions";

/** Where a spacecraft is: L1 is towards the Sun from Earth, and L2 is away from it. */
export type Region = "l1" | "l2";

/** A spacecraft too far out for the satellites' orbits, round L1, L2 or the Moon, or high round Earth. */
export interface Craft {
  /** Its number in JPL's Horizons system. */
  id: number;
  /** What it's called in links. */
  slug: string;
  name: string;
  fullName: string;
  /** Anything else people might search for. */
  also?: string;
  region: Region | "moon" | "earth";
  /** Days to go round Earth, for one in a high orbit round it. */
  period?: number;
  /** A few words, such as "Infrared telescope". */
  purpose: string;
  text: string;
  /** Missing for the Moon. */
  mission?: { launched: string; from: string; operator: string };
  /** A model of it at its real size, if there is one. */
  model?: CraftModelFile;
}

/**
 * In public/models. reach is about how far it reaches from its centre, in metres. Webb turns to what
 * it's looking at. The rest keep their y axis towards the Sun, or up from the plane of Earth's orbit
 * for ones that spin on that, and z towards the other. Or for one that watches the Moon, y up from it
 * and z ahead.
 */
export interface CraftModelFile {
  file: string;
  reach: number;
  facing: "aim" | "sun" | "north" | "moon";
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
    mission: {
      launched: "2021-12-25",
      from: "Kourou, French Guiana",
      operator: "NASA, with ESA and Canada’s CSA",
    },
    model: { file: "models/webb.glb", reach: 9.2, facing: "aim" },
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
    mission: { launched: "2026-08-30", from: KENNEDY, operator: "NASA" },
    model: { file: "models/roman.glb", reach: 6.6, facing: "sun" },
  },
  {
    id: -680,
    slug: "euclid",
    name: "Euclid",
    fullName: "Euclid space telescope",
    region: "l2",
    purpose: "Mapping galaxies",
    text: "Making a 3D map of galaxies across a third of the sky, to work out what dark matter and dark energy are doing to the universe.",
    mission: { launched: "2023-07-01", from: CAPE, operator: "ESA" },
  },
  {
    id: -21,
    slug: "soho",
    name: "SOHO",
    fullName: "Solar and Heliospheric Observatory",
    region: "l1",
    purpose: "Watching the Sun",
    text: "Has watched the Sun since 1996, on a mission planned to last two years. By blocking out the Sun’s disc to see around it, it has also found more than 5,000 comets.",
    mission: { launched: "1995-12-02", from: CAPE, operator: "ESA and NASA" },
    model: { file: "models/soho.glb", reach: 4.9, facing: "sun" },
  },
  {
    id: -92,
    slug: "ace",
    name: "ACE",
    fullName: "Advanced Composition Explorer",
    region: "l1",
    purpose: "Solar wind and cosmic rays",
    text: "Samples the particles streaming past from the Sun and from far outside the solar system, to learn what they’re made of.",
    mission: { launched: "1997-08-25", from: CAPE, operator: "NASA" },
    model: { file: "models/ace.glb", reach: 4.5, facing: "sun" },
  },
  {
    id: -8,
    slug: "wind",
    name: "Wind",
    fullName: "Wind",
    region: "l1",
    purpose: "Solar wind",
    text: "Measures the solar wind, the stream of particles that flows from the Sun, before it reaches Earth. It’s the oldest spacecraft out here.",
    mission: { launched: "1994-11-01", from: CAPE, operator: "NASA" },
    model: { file: "models/wind.glb", reach: 3.5, facing: "north" },
  },
  {
    id: -78,
    slug: "dscovr",
    name: "DSCOVR",
    fullName: "Deep Space Climate Observatory",
    region: "l1",
    purpose: "Photographing Earth",
    text: "Always looks back at Earth’s sunlit side, so its camera can photograph the whole disc several times a day. It also used to warn of solar storms, a job SOLAR-1 has taken over.",
    mission: { launched: "2015-02-11", from: CAPE, operator: "NOAA, with NASA" },
    model: { file: "models/dscovr.glb", reach: 3.6, facing: "sun" },
  },
  {
    id: -156,
    slug: "aditya-l1",
    name: "Aditya-L1",
    fullName: "Aditya-L1 solar observatory",
    region: "l1",
    purpose: "Watching the Sun",
    text: "India’s first mission to study the Sun. It watches the Sun’s surface and its faint outer atmosphere, the corona.",
    mission: { launched: "2023-09-02", from: "Sriharikota, India", operator: "ISRO" },
  },
  {
    id: -43,
    slug: "imap",
    name: "IMAP",
    fullName: "Interstellar Mapping and Acceleration Probe",
    region: "l1",
    purpose: "Mapping the Sun’s bubble",
    text: "Maps the edge of the giant bubble that the solar wind blows around the solar system, which shields us from much of the radiation outside it.",
    mission: { launched: "2025-09-24", from: KENNEDY, operator: "NASA" },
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
    mission: { launched: "2025-09-24", from: KENNEDY, operator: "NASA" },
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
    mission: { launched: "2025-09-24", from: KENNEDY, operator: "NOAA" },
  },
  {
    id: -95,
    slug: "tess",
    name: "TESS",
    fullName: "Transiting Exoplanet Survey Satellite",
    region: "earth",
    period: 13.7,
    purpose: "Finding planets",
    text: "Watches hundreds of thousands of nearby stars for the tiny dip in light as a planet passes in front of one, and has found thousands of possible planets. Its orbit takes it out almost as far as the Moon, which keeps it steady: it goes round twice for each time the Moon goes round once.",
    mission: { launched: "2018-04-18", from: CAPE, operator: "NASA, with MIT" },
    model: { file: "models/tess.glb", reach: 2.1, facing: "sun" },
  },
  {
    id: MOON,
    slug: "moon",
    name: "Moon",
    fullName: "Moon",
    region: "moon",
    purpose: "Earth’s only natural moon",
    text: "It turns once for each time it goes round Earth, so the same side always faces us. The dark patches are plains of old lava. Spacecraft still orbit it, making maps and studying the space around it.",
  },
  {
    id: -85,
    slug: "lro",
    name: "LRO",
    fullName: "Lunar Reconnaissance Orbiter",
    region: "moon",
    purpose: "Mapping the Moon",
    text: "Has photographed the Moon since 2009, sharply enough to show the tracks left by Apollo astronauts. Its pictures and heights made the map of the Moon you see here.",
    mission: { launched: "2009-06-18", from: CAPE, operator: "NASA" },
    model: { file: "models/lro.glb", reach: 3, facing: "moon" },
  },
  {
    id: -155,
    slug: "danuri",
    name: "Danuri",
    fullName: "Korea Pathfinder Lunar Orbiter",
    also: "KPLO",
    region: "moon",
    purpose: "Mapping the Moon",
    text: "South Korea’s first mission beyond Earth orbit. One of its cameras, from NASA, is sensitive enough to see into craters near the poles that sunlight never reaches.",
    mission: { launched: "2022-08-04", from: CAPE, operator: "KARI" },
  },
  {
    id: -152,
    slug: "chandrayaan-2",
    name: "Chandrayaan-2",
    fullName: "Chandrayaan-2 orbiter",
    region: "moon",
    purpose: "Mapping the Moon",
    text: "Maps the Moon’s surface and looks for water ice. Its lander crashed in 2019, but the orbiter carried on, and later relayed signals for the Chandrayaan-3 landing.",
    mission: { launched: "2019-07-22", from: "Sriharikota, India", operator: "ISRO" },
  },
  {
    id: -192,
    slug: "artemis-p1",
    name: "ARTEMIS-P1",
    fullName: "ARTEMIS-P1",
    also: "THEMIS-B",
    region: "moon",
    purpose: "Measuring the solar wind",
    text: "One of a pair that measures how the solar wind flows past the Moon. They spent their first years studying the northern lights from Earth orbit, then moved here in 2011. They aren’t part of NASA’s Artemis landings.",
    mission: { launched: "2007-02-17", from: CAPE, operator: "NASA and UC Berkeley" },
    model: { file: "models/themis.glb", reach: 2, facing: "north" },
  },
  {
    id: -193,
    slug: "artemis-p2",
    name: "ARTEMIS-P2",
    fullName: "ARTEMIS-P2",
    also: "THEMIS-C",
    region: "moon",
    purpose: "Measuring the solar wind",
    text: "The other half of the pair with ARTEMIS-P1. Measuring in two places at once shows how the solar wind changes as it passes the Moon.",
    mission: { launched: "2007-02-17", from: CAPE, operator: "NASA and UC Berkeley" },
    model: { file: "models/themis.glb", reach: 2, facing: "north" },
  },
];

export { WEBB } from "./ids";

export const craftById = (id: number) => crafts.find((craft) => craft.id === id);

export const regions: Record<Region, { name: string; caption: string }> = {
  l1: { name: "L1", caption: "L1 is always between Earth and the Sun" },
  l2: { name: "L2", caption: "L2 is always out beyond Earth’s night side" },
};

/** Finds spacecraft whose name has a word starting with this, or all of them at L1, L2 or the Moon. */
export function searchCrafts(text: string): Craft[] {
  const query = simplify(text);
  if (!query) return [];
  if (query === "l1" || query === "l2" || query === "moon")
    return crafts.filter(({ region }) => region === query);
  return crafts.filter(({ name, fullName, also }) =>
    ` ${simplify(`${name} ${fullName} ${also ?? ""}`)}`.includes(` ${query}`),
  );
}
