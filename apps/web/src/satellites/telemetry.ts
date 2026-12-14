import { eciToGeodetic, gstime } from "satellite.js";
import { Vector3 } from "three";
import { EARTH_RADIUS_KM, KEYFRAME_SECONDS } from "./keyframe";
import { positionAt, velocityAt, type Moment } from "./pick";

/** What a satellite is doing right now. */
export interface Telemetry {
  /** Above the ground, in kilometres. */
  height: number;
  /** In kilometres per hour, as seen from space rather than from the turning ground. */
  speed: number;
  /** The spot it's above, in degrees. North and east are positive. */
  latitude: number;
  longitude: number;
}

export function telemetryAt(moment: Moment, satellite: number, time: number) {
  const position = new Vector3();
  if (!positionAt(moment, satellite, position)) return undefined;
  position.multiplyScalar(EARTH_RADIUS_KM);
  const velocity = velocityAt(moment, satellite, new Vector3());

  // Back from the scene's axes to the ones satellite.js uses.
  const { height, latitude, longitude } = eciToGeodetic(
    { x: position.x, y: -position.z, z: position.y },
    gstime(new Date(time)),
  );
  const telemetry: Telemetry = {
    height,
    speed: velocity.length() * EARTH_RADIUS_KM * (3600 / KEYFRAME_SECONDS),
    latitude: (latitude * 180) / Math.PI,
    longitude: (longitude * 180) / Math.PI,
  };
  return telemetry;
}
