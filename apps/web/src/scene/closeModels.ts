import { Matrix4, Vector3 } from "three";
import type { Opening } from "../deepspace/createBeam";
import type { CraftModel } from "../deepspace/loadCraftModel";
import { hubbleAxes, turnAboutX, turnOfWing } from "./lowOrbit";

/** How to show a model from satellites/models.ts. Sizes are in metres. */
export interface CloseModel {
  /** About how far it reaches from its centre as seen on arrival, and the closest to go. */
  reach: number;
  closest: number;
  /** Which way it's turned. orbit is orbitAxes, and looking is where it's pointed, if known. */
  axes: (orbit: Matrix4, sun: Vector3, looking: Vector3 | undefined, target: Matrix4) => Matrix4;
  /** Turns the parts that follow the Sun, given where that is in the model's own axes. */
  turn: (model: CraftModel, sun: Vector3) => void;
  /** Where a telescope's light goes in, for the beam from what it's looking at. */
  opening?: Opening;
}

/** Which way each wing's dark side faces at rest: in towards the middle of the station. */
const wings = [
  { truss: "PORT_ALPHA_ROT", side: -1, names: ["2A", "4A", "2B", "4B"] },
  { truss: "STBD_ALPHA_ROT", side: 1, names: ["1A", "3A", "1B", "3B"] },
];

const station: CloseModel = {
  reach: 56,
  closest: 48,
  // It flies level, so the same side always faces the ground.
  axes: (orbit, _sun, _looking, target) => target.copy(orbit),
  turn: (model, sun) => {
    for (const { truss, side, names } of wings) {
      model.part(truss)?.rotation.set(turnAboutX(sun), 0, 0);
      for (const name of names) {
        const wing = `${truss.slice(0, 4)}_BETA_ROT_${name}`;
        model.part(wing)?.rotation.set(0, 0, turnOfWing(sun, side));
      }
    }
  },
};

const hubble: CloseModel = {
  reach: 10,
  closest: 12,
  axes: (orbit, sun, looking, target) =>
    hubbleAxes(sun, looking ?? new Vector3().setFromMatrixColumn(orbit, 0), target),
  turn: (model, sun) => {
    model.part("PANELS")?.rotation.set(turnAboutX(sun), 0, 0);
  },
  // The front of its tube, as wide as its 2.4 m mirror.
  opening: { at: new Vector3(0, 0, 8), radius: 1.2, length: 30, glow: 0.12 },
};

/** Its solar panels don't turn, so it rolls to face them to the Sun. */
const chandra: CloseModel = {
  reach: 11,
  closest: 15,
  axes: (orbit, sun, looking, target) =>
    hubbleAxes(sun, looking ?? new Vector3().setFromMatrixColumn(orbit, 0), target),
  turn: () => {},
  // Its widest mirror is 1.2 m across. X-rays can't be seen, so the glow is only a hint.
  opening: { at: new Vector3(0, 0, 2), radius: 0.6, length: 15, glow: 0.08 },
};

/** Flies level, as most satellites that watch Earth do: the same side always faces the ground. */
const level = (reach: number): CloseModel => ({
  reach,
  closest: reach * 1.2,
  axes: (orbit, _sun, _looking, target) => target.copy(orbit),
  turn: () => {},
});

/** Keeps its top towards something, given where the Sun is, and its front as near ahead as that allows. */
const pointing = (reach: number, towards: (sun: Vector3) => Vector3): CloseModel => ({
  reach,
  closest: reach * 1.2,
  axes: (orbit, sun, _looking, target) => {
    const up = towards(sun).clone().normalize();
    const ahead = new Vector3().setFromMatrixColumn(orbit, 2);
    ahead.addScaledVector(up, -ahead.dot(up));
    // Heading straight for the Sun, any way round will do.
    if (ahead.lengthSq() < 1e-6) {
      ahead.set(Math.abs(up.x) > 0.9 ? 0 : 1, Math.abs(up.x) > 0.9 ? 1 : 0, 0);
      ahead.addScaledVector(up, -ahead.dot(up));
    }
    ahead.normalize();
    return target.makeBasis(up.clone().cross(ahead), up, ahead);
  },
  turn: () => {},
});

const facingSun = (reach: number) => pointing(reach, (sun) => sun);
/**
 * Spins about its top, which points roughly north: really square to Earth's path round the Sun, which
 * is within a quarter turn of that.
 */
const NORTH = new Vector3(0, 1, 0);
const spinning = (reach: number) => pointing(reach, () => NORTH);

/** For the fleets' simple shapes, by file, since each is shared by thousands. */
export const fleetCloseModels: Record<string, CloseModel> = {
  // 29.5 m across its wings.
  "models/starlink-v2-mini.glb": level(15),
  // 5 m across its panels.
  "models/oneweb.glb": level(3),
};

/** By catalogue number. */
export const closeModels: Record<number, CloseModel> = {
  25544: station,
  // 58 m along its lab modules' wings.
  48274: level(30),
  20580: hubble,
  25867: chandra,
  27424: level(10),
  28376: level(10),
  // Its telescope looks up, away from Earth.
  33053: level(8.5),
  43613: level(4),
  46984: level(3.2),
  39084: level(7),
  49260: level(7),
  40059: level(3.6),
  37849: level(5),
  // The Sun telescopes look at it.
  36395: facingSun(3.6),
  29479: facingSun(9),
  // The same as Sentinel-6, and Jason-3 as Jason-2.
  66514: level(3.2),
  41240: level(5.5),
  ...Object.fromEntries([40482, 40483, 40484, 40485].map((mms) => [mms, spinning(5)])),
  ...Object.fromEntries([30580, 30797, 30798].map((themis) => [themis, spinning(2)])),
  // Relays in geostationary orbit, with their dishes towards Earth.
  ...Object.fromEntries([19548, 21639, 22314, 23613].map((tdrs) => [tdrs, level(10)])),
  ...Object.fromEntries([26388, 39070, 39504, 42915].map((tdrs) => [tdrs, level(12)])),
  39574: level(6),
  // Small enough to hold, with their antennas looking down at the sea.
  ...Object.fromEntries(
    [41884, 41885, 41886, 41887, 41888, 41890, 41891].map((cygnss) => [cygnss, level(1)]),
  ),
};
