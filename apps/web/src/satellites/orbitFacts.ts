import { EARTH_RADIUS_KM } from "./keyframe";

/** Earth's gravity, in km³/s². */
const GRAVITY = 398600.4418;

export interface OrbitFacts {
  /** Lowest and highest points above the equator's sea level, in kilometres. */
  perigee: number;
  apogee: number;
  /** How long one trip round takes, in minutes. */
  period: number;
}

/** The shape of an orbit, from orbits per day and how stretched it is (0 is a circle). */
export function orbitFacts(meanMotion: number, eccentricity: number): OrbitFacts {
  const period = 1440 / meanMotion;
  const size = Math.cbrt(GRAVITY * ((period * 60) / (2 * Math.PI)) ** 2);
  return {
    perigee: size * (1 - eccentricity) - EARTH_RADIUS_KM,
    apogee: size * (1 + eccentricity) - EARTH_RADIUS_KM,
    period,
  };
}
