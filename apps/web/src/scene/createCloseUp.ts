import {
  MathUtils,
  Matrix4,
  Quaternion,
  Vector3,
  type PerspectiveCamera,
  type Scene,
  type WebGLRenderer,
} from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { falling, METRE, turnBetween } from "../deepspace/approach";
import type { CraftModel } from "../deepspace/loadCraftModel";
import { models } from "../satellites/models";
import { closeModels, fleetCloseModels, type CloseModel } from "./closeModels";
import {
  closeBoostAt,
  FARTHEST_CLOSE,
  nearAt,
  orbitAxes,
  sunlightAt,
  sunnyCorner,
} from "./lowOrbit";

const ENTER_TIME = 6000;
const LEAVE_TIME = 4000;
/** To swing round behind a telescope to see where it's looking, and back. */
const SWING_TIME = 2600;
const NORTH = new Vector3(0, 1, 0);
/** The camera stays this far above the ground on its way, in Earth radii from its centre. */
const LOWEST = 1.012;

/** Where a satellite is now, and where it's looking, if that's known. */
export interface CloseMoment {
  position: Vector3;
  velocity: Vector3;
  sun: Vector3;
  looking: Vector3 | undefined;
}

interface Flight {
  leaving: boolean;
  started: number;
  /** How far the camera was, and in which direction from the satellite. */
  distance: number;
  direction: Vector3;
  /** How much it was looking at Earth's centre rather than the satellite, and how far it was rolled. */
  centred: number;
  rolled: number;
}

interface Deps {
  scene: Scene;
  camera: PerspectiveCamera;
  controls: OrbitControls;
  renderer: WebGLRenderer;
  setUp: (up: Vector3) => void;
  /** Whether to go straight there. */
  isStill: () => boolean;
  onClose: (close: boolean) => void;
}

/**
 * The close look at a satellite near Earth: the way in from the view of the whole Earth, going round
 * with it so that the Earth stays below, and the way back out.
 */
export function createCloseUp({
  scene,
  camera,
  controls,
  renderer,
  setUp,
  isStill,
  onClose,
}: Deps) {
  /** By file, since satellites built alike share one. */
  const loaded = new Map<string, Promise<CraftModel>>();
  let disposed = false;

  let current:
    | { satellite: number; spec: CloseModel; model: CraftModel; flight: Flight | undefined }
    | undefined;
  let isClose = false;
  /** How far the view is from being of the whole Earth, from 0 to 1. */
  let centred = 1;
  let rolled = 0;
  let sunlight = 1;
  const position = new Vector3();
  const orbit = new Matrix4();
  const lastTurn = new Quaternion();
  const axes = new Matrix4();
  const offset = new Vector3();
  /** Whether the view is from behind, along the way it looks, and so turns with it. */
  let along = false;
  const lastAxes = new Quaternion();
  /** Swinging round to a viewpoint, given in the model's own axes. */
  let swing: { from: Vector3; distance: number; started: number; to: () => Vector3 } | undefined;
  let lastSun = NORTH.clone();
  /** The way it first looks at it, in the model's own axes: from a corner on the sunny side. */
  const arrival = () =>
    sunnyCorner(lastSun.clone().transformDirection(orbit.clone().transpose()))
      .transformDirection(orbit)
      .transformDirection(axes.clone().transpose());

  const load = (noradId: number): Promise<CraftModel> => {
    const { file } = models[noradId]!;
    const known = loaded.get(file);
    if (known) return known;
    const loading = import("../deepspace/loadCraftModel").then(({ loadCraftModel }) =>
      loadCraftModel(import.meta.env.BASE_URL + file, renderer),
    );
    loaded.set(file, loading);
    loading.then(
      (model) => {
        if (disposed) return model.dispose();
        model.object.visible = false;
        scene.add(model.object);
      },
      // So that it's tried again next time.
      () => loaded.delete(file),
    );
    return loading;
  };

  const take = (leaving: boolean) => {
    offset.subVectors(camera.position, position);
    const distance = offset.length();
    current!.flight = {
      leaving,
      started: performance.now(),
      distance,
      direction: offset.clone().divideScalar(distance),
      centred,
      rolled,
    };
    // Nothing the visitor does should leave the camera half way.
    controls.enableRotate = false;
    controls.enableZoom = false;
  };

  const land = () => {
    controls.enableRotate = true;
    controls.enableZoom = true;
    current!.flight = undefined;
  };

  const show = (close: boolean) => {
    if (close === isClose) return;
    isClose = close;
    onClose(close);
  };

  /** How big the model is on screen, in pixels from its centre. */
  const size = (height: number) => {
    if (!current) return 0;
    const halfView = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const distance = camera.position.distanceTo(position);
    return ((current.spec.reach * METRE) / (distance * halfView)) * (height / 2);
  };

  /** Moves the camera along the way in or out. Says whether it has arrived. */
  const fly = (flight: Flight, now: number, sun: Vector3, fit: number, home: Vector3) => {
    const { leaving, direction, distance, started } = flight;
    const length = isStill() ? 0 : leaving ? LEAVE_TIME : ENTER_TIME;
    const progress = length ? Math.min(1, (now - started) / length) : Number(now - started > 100);
    const eased = MathUtils.smootherstep(progress, 0, 1);

    const goal = leaving
      ? home.clone().sub(position)
      : sunnyCorner(sun.clone().transformDirection(orbit.clone().transpose()))
          .transformDirection(orbit)
          .multiplyScalar(Math.max(current!.spec.reach * fit, current!.spec.closest) * METRE);
    const end = goal.length();
    const away = distance * (end / distance) ** eased;
    // On the way out, it has to be looking down by the time it's far away.
    const turned = leaving ? MathUtils.smootherstep(progress, 0, 0.7) : eased;
    const towards = turnBetween(direction, goal.normalize(), turned);
    camera.position.copy(position).addScaledVector(towards, away);
    if (camera.position.length() < LOWEST) camera.position.setLength(LOWEST);

    // Earth's centre slides out of the middle of the view just fast enough to keep both in it.
    centred = leaving
      ? (away / end) ** 1.5 + (flight.centred - (distance / end) ** 1.5) * (1 - eased)
      : flight.centred * Math.min(1, away / distance) ** 1.5;
    rolled = MathUtils.lerp(flight.rolled, leaving ? 0 : 1, eased);
    return progress === 1;
  };

  return {
    load,
    /** The satellite the view is of, or on the way to or from. */
    satellite: () => current?.satellite,
    isLeaving: () => current?.flight?.leaving === true,
    isFlying: () => current?.flight !== undefined,
    /** The model, while it's shown. */
    shown: () => (current?.model.object.visible ? current.model.object : undefined),
    position,
    /** Which way the model is turned. */
    axes,
    /** Where a telescope's light goes in, if it's one with a beam. */
    opening: () => current?.spec.opening,
    sunlight: () => (isClose ? sunlight : 1),
    size,
    /** How far the view has gone in, from 0 to 1: lines for seeing from afar fade as it does. */
    nearness: () =>
      current ? falling(camera.position.distanceTo(position), 0.6, FARTHEST_CLOSE) : 0,

    /** Sets off. The camera has to be where it can see the satellite, looking at Earth's centre. */
    enter: (satellite: number, noradId: number, model: CraftModel, moment: CloseMoment) => {
      const spec = closeModels[noradId] ?? fleetCloseModels[models[noradId]!.file]!;
      current = { satellite, spec, model, flight: undefined };
      position.copy(moment.position);
      orbitAxes(position, moment.velocity, orbit);
      lastTurn.setFromRotationMatrix(orbit);
      centred = 1;
      rolled = 0;
      along = false;
      swing = undefined;
      take(false);
    },
    leave: () => {
      if (!current || current.flight?.leaving) return;
      along = false;
      swing = undefined;
      take(true);
      show(false);
    },
    /** Swings round to see past it to where it's looking, from this viewpoint, or back. */
    lookAlong: (behind: boolean, viewpoint: Vector3) => {
      if (!current || current.flight) return;
      along = behind;
      const from = camera.position.clone().sub(position);
      const distance = Math.max(from.length(), current.spec.reach * 2.4 * METRE);
      swing = {
        from: from.normalize(),
        distance,
        started: performance.now(),
        to: behind ? () => viewpoint : arrival,
      };
      controls.enableRotate = false;
      controls.enableZoom = false;
    },

    /**
     * Moves the camera and the model. moment is undefined while positions are being worked out. fit is
     * how many times its reach to stand back by, and home is where to go back out to. Says whether
     * that's where the view now is.
     */
    update: (now: number, moment: CloseMoment | undefined, fit: number, home: Vector3) => {
      if (!current) return true;
      const { spec, model, flight } = current;
      offset.subVectors(camera.position, position);
      if (moment) {
        position.copy(moment.position);
        orbitAxes(position, moment.velocity, orbit);
      }
      const sun = moment?.sun ?? NORTH;
      lastSun = sun;
      const turn = new Quaternion().setFromRotationMatrix(orbit);
      const up = new Vector3().setFromMatrixColumn(orbit, 1);
      if (moment) spec.axes(orbit, sun, moment.looking, axes);
      const turnOfModel = new Quaternion().setFromRotationMatrix(axes);
      const modelUp = new Vector3().setFromMatrixColumn(axes, 1);
      let arrived = false;
      if (flight) {
        arrived = fly(flight, now, sun, fit, home);
        setUp(turnBetween(NORTH, up, rolled));
        controls.minDistance = 0;
        controls.maxDistance = Infinity;
      } else if (swing) {
        const length = isStill() ? 0 : SWING_TIME;
        const progress = length ? Math.min(1, (now - swing.started) / length) : 1;
        const goal = swing.to().clone().transformDirection(axes);
        const eased = MathUtils.smootherstep(progress, 0, 1);
        const towards = turnBetween(swing.from, goal, eased);
        camera.position.copy(position).addScaledVector(towards, swing.distance);
        setUp(turnBetween(up, modelUp, along ? eased : 1 - eased));
        if (progress === 1) {
          swing = undefined;
          controls.enableRotate = true;
          controls.enableZoom = true;
        }
      } else {
        // From behind, it turns with the telescope, so that where it's looking stays in view.
        const change = along
          ? turnOfModel.clone().multiply(lastAxes.clone().invert())
          : turn.clone().multiply(lastTurn.clone().invert());
        offset.applyQuaternion(change);
        camera.position.copy(position).add(offset);
        // Its own up, so that what it's looking at is off to the side, where the viewpoint puts it.
        setUp(along ? modelUp : up);
        const distance = offset.length();
        controls.rotateSpeed = 1;
        controls.zoomSpeed = 1 + closeBoostAt(distance);
        controls.minDistance = spec.closest * METRE;
        controls.maxDistance = FARTHEST_CLOSE * 1.1;
      }
      lastTurn.copy(turn);
      lastAxes.copy(turnOfModel);
      controls.target.copy(position).multiplyScalar(1 - centred);
      controls.update();

      const distance = camera.position.distanceTo(position);
      camera.near = nearAt(distance);
      camera.far = 1000;
      camera.updateProjectionMatrix();

      if (moment) {
        sunlight = sunlightAt(position, sun);
        model.place(position, axes, sun, sunlight);
        spec.turn(model, sun.clone().transformDirection(axes.clone().transpose()));
      }
      model.object.visible = distance < 0.1;

      if (arrived) land();
      const isLeft = arrived && flight!.leaving;
      if (isLeft) {
        model.object.visible = false;
        current = undefined;
        centred = 1;
        rolled = 0;
        setUp(NORTH);
        controls.target.set(0, 0, 0);
        return true;
      }
      if (!flight?.leaving) show(distance < FARTHEST_CLOSE);
      if (!current.flight && distance > FARTHEST_CLOSE) {
        take(true);
        show(false);
      }
      return false;
    },
    dispose: () => {
      disposed = true;
      for (const loading of loaded.values()) {
        loading.then(
          (model) => model.dispose(),
          () => undefined,
        );
      }
    },
  };
}
