export interface OrbitType {
  name: string;
  hint: string;
  color: string;
}

/**
 * Colours were chosen by search to stay apart from each other and from the orange accent, for
 * colour-blind viewers too. Check any change with a colour-vision simulator.
 */
export const orbitTypes: readonly OrbitType[] = [
  { name: "Low", hint: "Under 2,000 km", color: "#4f78c5" },
  { name: "Medium", hint: "Between low and geosynchronous", color: "#51b1aa" },
  { name: "Geosynchronous", hint: "About 35,800 km, one orbit a day", color: "#d0b5fa" },
  { name: "Highly elliptical", hint: "Long, stretched loops", color: "#dbc62d" },
];

const LOW = 0;
const MEDIUM = 1;
const GEOSYNCHRONOUS = 2;
const ELLIPTICAL = 3;

/** Index into orbitTypes, from orbits per day and how stretched the orbit is (0 is a circle). */
export function classifyOrbit(meanMotion: number, eccentricity: number): number {
  if (eccentricity >= 0.25) return ELLIPTICAL;
  // 11.25 orbits a day is a 128 minute orbit, the usual upper limit for low Earth orbit.
  if (meanMotion > 11.25) return LOW;
  return meanMotion < 1.1 ? GEOSYNCHRONOUS : MEDIUM;
}
