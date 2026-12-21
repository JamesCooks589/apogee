import { Matrix4, Vector3 } from "three";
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
};

/** Its solar panels don't turn, so it rolls to face them to the Sun. */
const chandra: CloseModel = {
  reach: 11,
  closest: 15,
  axes: (orbit, sun, looking, target) =>
    hubbleAxes(sun, looking ?? new Vector3().setFromMatrixColumn(orbit, 0), target),
  turn: () => {},
};

/** By catalogue number. */
export const closeModels: Record<number, CloseModel> = {
  25544: station,
  20580: hubble,
  25867: chandra,
};
