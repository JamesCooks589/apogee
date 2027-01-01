import {
  Group,
  Line3,
  MathUtils,
  Matrix4,
  PerspectiveCamera,
  Quaternion,
  Scene,
  Spherical,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  apartAt,
  atMoonAt,
  boostAt,
  facingAxes,
  falling,
  homingAt,
  METRE,
  rollAt,
  turnBetween,
  webbAxes,
} from "../deepspace/approach";
import { createBeam } from "../deepspace/createBeam";
import { createMoon, MOON_RADIUS, type OrbiterReadings } from "../deepspace/createMoon";
import { moonAxes } from "../deepspace/moonTurn";
import { siteBySlug, siteDirection } from "../landing/sites";
import type { OrbitersFile } from "../deepspace/orbiters";
import {
  createDeepSpace,
  isSite,
  type DeepSpace,
  type Landmark,
} from "../deepspace/createDeepSpace";
import { depthAt, fadesAt, frame, type Framing } from "../deepspace/depth";
import { craftById, WEBB, type Region } from "../deepspace/crafts";
import type { CraftModel } from "../deepspace/loadCraftModel";
import type { Aim } from "../deepspace/schedule";
import { L_DISTANCE, MOON, sunAxes, type DeepSpaceFile } from "../deepspace/positions";
import type { ScreenCircle } from "../loader/orbit";
import type { Pass } from "../over/passes";
import { horizonAt, lookAt, sunAt, sunHeight, type Look, type Place } from "../over/sky";
import { EARTH_RADIUS_KM, KEYFRAME_STRIDE } from "../satellites/keyframe";
import {
  createSatellites,
  HIDDEN_REACH,
  type HeightRange,
  type SatelliteInfo,
} from "../satellites/createSatellites";
import {
  behindEarth,
  companionsOf,
  pickSatellite,
  positionAt,
  velocityAt,
} from "../satellites/pick";
import { telemetryAt, type Telemetry } from "../satellites/telemetry";
import type { Clock } from "./clock";
import { createCloseUp, type CloseMoment } from "./createCloseUp";
import { createEarth } from "./createEarth";
import { createGroundTrack } from "./createGroundTrack";
import { createOrbitLine, type OrbitLine } from "./createOrbitLine";
import { createPointer, type PointerSpot } from "./createPointer";
import { createSight, isBlocked } from "./createSight";
import { createStars } from "./createStars";
import { between, viewpointFor } from "./flight";
import { sunDirection } from "./sky";

/** Where a satellite appears on screen, in CSS pixels. */
export interface ScreenSpot {
  x: number;
  y: number;
  /** On the far side of Earth, so it can't be seen. */
  behind: boolean;
}

/** Where a landmark appears on screen, in CSS pixels. */
export interface LandmarkSpot {
  x: number;
  y: number;
  /** How strongly to show it, from 0 to 1. */
  strength: number;
}

/** How much of each edge of the page something is covering, in CSS pixels. */
export interface Insets {
  top?: number;
  bottom?: number;
  left?: number;
}

/** What's above the horizon somewhere, at the time shown. */
export interface Overhead {
  time: number;
  satellites: ({ satellite: number } & Look)[];
  /** The same, in the form filter takes. */
  shown: Uint8Array<ArrayBuffer>;
  /** How high the Sun is there, in degrees. */
  sunHeight: number;
}

export interface SceneEvents {
  /** The mouse is now over this satellite, or over none. */
  onHover: (satellite: number | undefined) => void;
  /** This satellite was clicked or tapped, or empty space was. */
  onPress: (satellite: number | undefined) => void;
  /** The view has moved out past the Moon, or back to the satellites. */
  onDepth: (deep: boolean) => void;
  /** The view has gone in to look at one spacecraft, or left it. */
  onClose: (close: boolean) => void;
  /** The view has gone in to the Moon, or left it. */
  onMoon: (there: boolean) => void;
}

export interface SceneHandle {
  /** Place Earth at a spot and size on screen. Undefined hands the camera to the visitor. */
  setView: (view: ScreenCircle | undefined) => void;
  /** Stop drawing while something covers the whole page. */
  pause: (paused: boolean) => void;
  /** Where Earth sits once the page has loaded. */
  restView: () => ScreenCircle;
  colorByOrbit: (colored: boolean) => void;
  /** Show only satellites with a 1 here, or all of them. */
  filter: (shown: Uint8Array<ArrayBuffer> | undefined) => void;
  /** Draw the orbits of these satellites, such as a small fleet's, or none. */
  showOrbits: (satellites: number[] | undefined) => void;
  /**
   * Zoom so that orbits reaching this far from Earth's centre fit, in Earth radii. It never goes
   * closer than where the page starts.
   */
  fitOrbits: (reach: number) => void;
  /** Make it possible to zoom out to L1 and L2, now that it's known where things are there. */
  addDeepSpace: (file: DeepSpaceFile) => Landmark[];
  /** Show what's orbiting the Moon, now that it's known where those are. */
  addOrbiters: (file: OrbitersFile) => Landmark[];
  /** Move to the Moon, to see it or something orbiting it. */
  visitMoon: (craft: number) => void;
  /** Once at the Moon, turn to look down on this landing site, and keep it in view. Or stop. */
  faceSite: (slug: string | undefined) => void;
  /** How something orbiting the Moon is doing, if that's known. */
  measureOrbiter: (craft: number) => OrbiterReadings | undefined;
  /** Move to where Earth, L1 or L2 and everything around it is in view. */
  flyToRegion: (region: Region) => void;
  /** On every frame, offer a way to find where landmarks are. Undefined means out of view. */
  followLandmarks: (
    onMove: (locate: (id: Landmark["id"]) => LandmarkSpot | undefined) => void,
  ) => () => void;
  /**
   * Go in to look at a spacecraft that has a model. Waits for the model, and rejects if it can't
   * be loaded.
   */
  approach: (craft: number) => Promise<void>;
  /** The same for a satellite, once it's been given to showOrbit. noradId says which model it has. */
  approachSatellite: (satellite: number, noradId: number) => Promise<void>;
  /** Whether the Earth is keeping the Sun off the satellite the view has gone in to. */
  isInShadow: () => boolean;
  /** Say which way Webb points at any time, or undefined when that isn't known. */
  aimWebb: (aimAt: (time: number) => Aim | undefined) => void;
  /** Turn the view to see past Webb, Hubble or Chandra to what it's looking at, or back. */
  lookAlong: (along: boolean) => void;
  /** On every frame during a close look at a telescope, where its target is, or undefined when out of view. */
  followTarget: (onMove: (spot: ScreenSpot | undefined) => void) => () => void;
  /** Back out from either of those, to everything around L1 or L2 or to the whole Earth. */
  leave: () => void;
  /** Make a spacecraft's path stand out, or none. If it has a model, zooming in now leads to it. */
  selectCraft: (craft: number | undefined) => void;
  /** How far a spacecraft is from Earth's centre, in kilometres, if that's known. */
  craftDistance: (craft: number) => number | undefined;
  /** Draw a line from this satellite towards what it's looking at, or stop. */
  aimSatellite: (satellite: number, aimAt: ((time: number) => Aim | undefined) | undefined) => void;
  /** Whether the Earth is between that satellite and what it's looking at. */
  isSightBlocked: () => boolean;
  /** Draw this satellite's orbit and the ground it's about to pass over, or none. */
  showOrbit: (satellite: number | undefined) => void;
  /** Move the camera to where a satellite and its orbit can be seen. Dragging or zooming stops it. */
  flyTo: (satellite: number) => void;
  /** Everything in the sky above a place. Undefined while positions are being worked out. */
  lookUp: (place: Place) => Overhead | undefined;
  /** When any of these can be seen from a place between two times, soonest first. */
  findPasses: (satellites: number[], place: Place, from: number, until: number) => Promise<Pass[]>;
  /** Move the camera to above a place on the ground. */
  flyToPlace: (place: Place) => void;
  /** Report where a place on the ground is on every frame, or undefined when it's out of view. */
  followPlace: (place: Place, onMove: (spot: ScreenSpot | undefined) => void) => () => void;
  /** Report where a satellite is on every frame, or undefined when it's out of view. */
  follow: (satellite: number, onMove: (spot: ScreenSpot | undefined) => void) => () => void;
  /** Where a satellite is and how fast it's going. Undefined if its orbit can't be worked out. */
  measure: (satellite: number) => Telemetry | undefined;
  /** How low and high the satellite given to showOrbit goes, once that's known. */
  heights: () => HeightRange | undefined;
  /** Other satellites in the same place right now, such as those docked to a space station. */
  companions: (satellite: number) => number[];
  /** Keep the view centred in what's left of the page. */
  setInsets: (insets: Insets) => void;
  earthReady: Promise<void>;
  satellitesReady: Promise<SatelliteInfo>;
  dispose: () => void;
}

const NORTH = new Vector3(0, 1, 0);

/** Camera distances from Earth's centre, in Earth radii. The far limit is well past geostationary. */
const NEAREST = 1.25;
const FARTHEST = 40;

/** Past this the satellites give way to the Moon, L1 and L2, unless what's selected needs more room. */
const DEEP_FROM = 60;

/**
 * Where to look at L2 from, in axes lined up with the Sun: from one side, nearer to Earth, and a
 * little above, so the loops around L2 read as loops. Flipping z gives the same view from the other
 * side. It's the same for L1, so going from one to the other is a glide past Earth.
 */
const VIEWPOINT = new Vector3(-0.5, 0.3, 0.8);
/** The same for tall screens: from behind Earth and well above, so L2 is up the screen. */
const VIEWPOINT_TALL = new Vector3(-0.68, 0.68, 0.28);

/**
 * Where the camera is going: to a satellite, to L1 or L2, straight in or out to fit some orbits, or
 * in to one spacecraft or the Moon and back out again.
 */
type Destination =
  | { satellite: number }
  | { place: Place }
  | { reach: number }
  | { region: Region }
  | { closeUp: number; noradId: number; model: CraftModel }
  | { craft: number; leaving: boolean; along?: boolean; close?: boolean };
type CloseUpDestination = Extract<Destination, { closeUp: number }>;
type Flight = Exclude<Destination, CloseUpDestination> & {
  /** Where it started, and how L1 or L2 was seen then. */
  from: Spherical;
  direction: Vector3;
  stage: Framing;
  started: number;
};

/** How far towards the equator of a place to look at it from, so what's above it stands clear. */
const PLACE_TILT = MathUtils.degToRad(14);

/** How far above a satellite's horizon the camera has to be to go straight in, as a sine. */
const ABOVE_HORIZON = 0.3;

/** How long it takes to get there, in milliseconds. L1 and L2 are much further. */
const FLIGHT_TIME = 1600;
const REGION_FLIGHT_TIME = 4200;
/** To a slightly different view of the same place. */
const SETTLE_TIME = 900;
const APPROACH_TIME = 5500;
const LEAVE_TIME = 4000;
const MOON_FLIGHT_TIME = 4200;

/** Where to look at a spacecraft from, in the model's axes: in front, to one side and above. */
const CLOSE_VIEWPOINT = new Vector3(0.78, 0.42, 0.72).normalize();
/** From behind it, how far to one side and above, at most, for each step back. */
const ALONG_VIEWPOINT = new Vector2(0.32, 0.21);
/** Room to leave between the mark on what it's looking at and the edges of the view, in pixels. */
const MARK_ROOM = { side: 40, above: 62 };
/** How long that turn takes, in milliseconds. */
const ALONG_TIME = 2600;
/** How much further than its reach the camera can go in to a model. */
const CLOSEST = 1.4;
/** Where to look at the Moon from: this far round from the Sun, so there's some night, and above. */
const MOON_SIDE = MathUtils.degToRad(48);
const MOON_ABOVE = 0.22;
/** How much to fit in the view of the Moon, and the closest to go, from its centre. */
const MOON_REACH = MOON_RADIUS * 1.3;
const MOON_CLOSEST = MOON_RADIUS * 1.15;
/** Sites nearer the poles than this are seen from a little towards the equator, to stay in view. */
const SITE_VIEW_LATITUDE = 60;
/** How long turning to a landing site takes to get most of the way, in milliseconds. */
const SITE_TURN = 350;
/** Closer than this, the view is of the Moon rather than of everything around Earth. */
const AT_MOON = 25;

/** What zooming in leads to when this is selected: the Moon, for anything orbiting it. */
const homeOf = (craft: number) => (craftById(craft)?.region === "moon" ? MOON : craft);

/** How big a model has to be on screen to take the place of the dot, in pixels from its centre. */
const DOT_SIZE = 8;

/** Closer than this, the view is of one spacecraft rather than of everything around it. */
const CLOSE = 1;
/** The same for one orbiting the Moon, about 60 km. */
const CLOSE_AT_MOON = 0.01;
/**
 * On the way in to something orbiting the Moon, or out, the camera goes round the Moon to here first,
 * about 1,000 km out from it in the direction it's looked at from, so it never passes through the Moon.
 */
const OFF_MOON_CRAFT = 0.15;

/**
 * Where the camera starts: off to one side of the Sun, so day, night and the line between them are
 * all in view, and slightly above the equator, so the geostationary ring reads as a ring.
 */
function startDirection(time: number): Vector3 {
  const sun = new Spherical().setFromVector3(sunDirection(time));
  return new Vector3().setFromSphericalCoords(
    1,
    MathUtils.degToRad(71),
    sun.theta + MathUtils.degToRad(72),
  );
}

/**
 * One scene holds everything from low Earth orbit out to L2.
 * Distances are in Earth radii, and space stays fixed while Earth turns inside it.
 */
export function createScene(
  canvas: HTMLCanvasElement,
  clock: Clock,
  { onHover, onPress, onDepth, onClose, onMoon }: SceneEvents,
): SceneHandle {
  // Transparent, so the page's own background shows through as space.
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });

  const scene = new Scene();
  const camera = new PerspectiveCamera(45, 1, 0.01, 1000);

  const earth = createEarth(renderer);
  const orbitLine = createOrbitLine();
  const groundTrack = createGroundTrack();
  const satellites = createSatellites((points, track) => {
    orbitLine.show(points);
    groundTrack.show(track);
  });
  const stars = createStars();
  /** What fades away on the way out to L2. */
  const near = new Group();
  const sight = createSight();
  let watcher: { satellite: number; aimAt: (time: number) => Aim | undefined } | undefined;
  near.add(groundTrack.object, satellites.points, orbitLine.object, sight.object);
  /** A small fleet's orbits, quieter than the selected one's. */
  let fleetLines: OrbitLine[] = [];
  let fleetAsked = 0;
  const beam = createBeam();
  beam.object.visible = false;
  /** The same for Hubble or Chandra, up close. */
  const aimedBeam = createBeam();
  aimedBeam.object.visible = false;
  scene.add(earth.object, near, stars.points, beam.object, aimedBeam.object);
  let deepSpace: DeepSpace | undefined;
  const moon = createMoon(renderer);

  const start = startDirection(clock.now());

  const controls = new OrbitControls(camera, canvas);
  controls.enabled = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.minDistance = NEAREST;
  controls.maxDistance = FARTHEST;
  // The controls put their own cursor on the canvas, which would override the stylesheet's.
  canvas.style.cursor = "";

  let width = 0;
  let height = 0;
  let view: ScreenCircle | undefined;
  let moved = false;
  let insets = { top: 0, bottom: 0, left: 0 };
  /** How far left and up the view is moved to make room, and how far it should be. */
  const shift = { x: 0, y: 0 };
  const shiftTarget = { x: 0, y: 0 };
  let lastRender = performance.now();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let flight: Flight | undefined;
  /** Where to go once that's done. */
  let next: Destination | undefined;
  /** And after that, when there's a model to back away from first. */
  let onward: Destination | undefined;
  const stopFlying = () => {
    flight = undefined;
    next = undefined;
    onward = undefined;
    closeAfter = undefined;
  };
  /** Something orbiting the Moon to go in to once the view gets to the Moon. */
  let closeAfter: number | undefined;
  /** Where the camera was when a flight in to or out from something orbiting the Moon began. */
  let moonStart: { fromMoon: Vector3; fromCraft: Vector3 } | undefined;
  /** The selected spacecraft, when it has a model. Or the Moon, for that and anything orbiting it. */
  let subject: number | undefined;
  /** What zooming in leads to, from when all of L1 or L2 was last in view. */
  let homing: number | undefined;
  let isSelected = false;
  let isAtMoon = false;
  let model: CraftModel | undefined;
  /**
   * Something orbiting the Moon that the view has gone in to, and how far: from 0, turning around the
   * Moon, to 1, turning around it. And how far it was when the flight that's changing that began.
   */
  let moonCraft: number | undefined;
  /** The spacecraft out past the Moon that's selected, if one is. */
  let chosen: number | undefined;
  let closeness = 0;
  let closenessFrom = 0;
  /** Which spacecraft that is, and which one is loading. */
  let modelOf: number | undefined;
  let loadingOf: number | undefined;
  let modelLoading: Promise<void> | undefined;
  /** How far a spacecraft's model reaches from its centre, in metres. */
  const reachOf = (craft: number | undefined) =>
    (craft === undefined ? undefined : craftById(craft)?.model?.reach) ?? 1;
  let isClose = false;
  /** Whether the model shown is of something orbiting the Moon. */
  let isModelAtMoon = false;
  let disposed = false;
  /** From the scene's axes to ones where the camera's up is up. */
  const roll = new Quaternion();
  /** Where the zoom out to L1 or L2 begins and how far along it the camera is, from 0 to 1. */
  let deepFrom = DEEP_FROM;
  let depth = 0;
  let isDeep = false;
  /** How visible everything but Earth is while the page is loading. */
  let arrival = 1;
  /** The landing site to keep in view, until the visitor turns away. */
  let facing: string | undefined;
  controls.addEventListener("start", () => {
    moved = true;
    facing = undefined;
    stopFlying();
  });

  const turnToSite = (time: number, elapsed: number) => {
    const site = siteBySlug(facing);
    if (!site) return;
    const latitude = MathUtils.clamp(site.lat, -SITE_VIEW_LATITUDE, SITE_VIEW_LATITUDE);
    const wanted = siteDirection({ ...site, lat: latitude }).applyMatrix4(
      moonAxes(time, new Matrix4()),
    );
    const offset = new Vector3().subVectors(camera.position, controls.target);
    const distance = offset.length();
    const share = 1 - Math.exp(-elapsed / SITE_TURN);
    const turn = new Quaternion().slerp(
      new Quaternion().setFromUnitVectors(offset.normalize(), wanted),
      share,
    );
    camera.position.copy(controls.target).addScaledVector(offset.applyQuaternion(turn), distance);
  };

  const restView = (): ScreenCircle => ({
    x: width / 2,
    y: height / 2,
    radius: Math.min(height * 0.31, width * 0.4),
  });

  /** Distance at which Earth's outline has this radius on screen. */
  const distanceFor = (radius: number) => {
    const slope = (radius * Math.tan(MathUtils.degToRad(camera.fov / 2))) / (height / 2);
    return Math.sqrt(1 + slope * slope) / slope;
  };

  const halfView = Math.tan(MathUtils.degToRad(camera.fov / 2));
  /** How L1 and L2 are seen. Each fits from either side. */
  let views: Record<Region, Framing> = {
    l1: { distance: FARTHEST, centre: 0 },
    l2: { distance: FARTHEST, centre: 0 },
  };
  /** Which of them zooming out leads to, and how it's seen now, part way while flying. */
  let region: Region = "l2";
  let stage = views.l2;

  const directions = () =>
    [1, -1].map((side) => {
      const direction = (height > width ? VIEWPOINT_TALL : VIEWPOINT).clone();
      direction.z *= side;
      return direction;
    });

  const frameRegions = () => {
    if (!deepSpace || !width || !height) return;
    const { outline } = deepSpace;
    const time = clock.now();
    const up = new Vector3(0, 1, 0).applyMatrix4(sunAxes(time, new Matrix4()).transpose());
    // Clear of the buttons, and with room for names at the side.
    const sides = insets.left + 2 * Math.min(110, width * 0.1);
    const ends = Math.max(insets.top + insets.bottom + 60, height > width ? 300 : 180);
    const across = halfView * (Math.max(width - sides, width * 0.3) / height);
    const upwards = halfView * Math.max(1 - ends / height, 0.25);
    const frameRegion = (place: Region) => {
      const points = outline(place, time);
      const along = place === "l1" ? -L_DISTANCE : L_DISTANCE;
      const [one, other] = directions().map((direction) =>
        frame(points, direction, up, along, across, upwards),
      );
      return one!.distance > other!.distance ? one! : other!;
    };
    views = { l1: frameRegion("l1"), l2: frameRegion("l2") };
  };

  /** Where the camera is, seen from whatever it's turning around. */
  const cameraOffset = () =>
    new Spherical().setFromVector3(
      new Vector3().subVectors(camera.position, controls.target).applyQuaternion(roll),
    );
  const setCameraOffset = (offset: Spherical) => {
    camera.position.setFromSpherical(offset).applyQuaternion(roll.clone().invert());
    camera.position.add(controls.target);
  };

  const setUp = (up: Vector3) => {
    camera.up.copy(up);
    roll.setFromUnitVectors(up, NORTH);
    // The controls only work this out once, when they're created.
    const turning = controls as unknown as { _quat: Quaternion; _quatInverse: Quaternion };
    turning._quat.copy(roll);
    turning._quatInverse.copy(roll).invert();
  };

  const closeUp = createCloseUp({
    scene,
    camera,
    controls,
    renderer,
    setUp,
    isStill: () => reducedMotion.matches,
    onClose,
  });
  /** The satellite given to showOrbit. */
  let tracked: number | undefined;

  const closeMoment = (time: number, satellite: number): CloseMoment | undefined => {
    const moment = satellites.moment();
    const position = new Vector3();
    if (!moment || !positionAt(moment, satellite, position)) return undefined;
    return {
      position,
      velocity: velocityAt(moment, satellite, new Vector3()),
      sun: sunDirection(time),
      looking: watcher?.satellite === satellite ? watcher.aimAt(time)?.direction : undefined,
    };
  };

  /** Goes in, by way of where the whole orbit shows if the Earth could be in between. */
  const enterCloseUp = (going: CloseUpDestination) => {
    const moment = closeMoment(clock.now(), going.closeUp);
    if (!moment) return;
    const towards = camera.position.clone().sub(moment.position).normalize();
    const isAbove = towards.dot(moment.position.clone().normalize()) > ABOVE_HORIZON;
    if (homing === undefined && depth === 0 && isAbove) {
      stopFlying();
      closeUp.enter(going.closeUp, going.noradId, going.model, moment);
    } else {
      launch({ satellite: going.closeUp }, going);
    }
  };

  const leaveCloseUp = (then?: Destination, after?: Destination) => {
    if (then) {
      next = then;
      onward = after;
    }
    closeUp.leave();
  };

  /** How many times its reach to stand back from something, for it to fit in what's left of the page. */
  const fitting = (below: number) => {
    const across = Math.max(width - insets.left - 40, width * 0.3) / height;
    const upwards = Math.max(1 - (insets.top + insets.bottom + below) / height, 0.25);
    return 1 / (halfView * Math.min(across, upwards));
  };

  const updateCloseUp = (satellite: number, now: number, time: number) => {
    const moment = closeMoment(time, satellite);
    const home = destination({
      satellite,
      from: new Spherical().setFromVector3(camera.position),
      direction: camera.position,
      stage,
      started: now,
    });
    const place = new Vector3().setFromSpherical(home ?? new Spherical(FARTHEST / 10));
    if (closeUp.update(now, moment, fitting(130), place) && next) {
      const [then, after] = [next, onward];
      onward = undefined;
      launch(then, after);
    }
  };

  const moonPole = (time: number) =>
    new Vector3().setFromMatrixColumn(moonAxes(time, new Matrix4()), 1);

  /** Which side to look at the Moon from. Of the two with both day and night, the one we can see. */
  const moonDirection = (time: number) => {
    const pole = moonPole(time);
    const towardsEarth = new Vector3();
    if (deepSpace?.locate(MOON, time, towardsEarth)) towardsEarth.negate();
    const [one, other] = [1, -1].map((side) =>
      sunDirection(time)
        .applyAxisAngle(pole, side * MOON_SIDE)
        .addScaledVector(pole, MOON_ABOVE)
        .normalize(),
    );
    return one!.dot(towardsEarth) > other!.dot(towardsEarth) ? one! : other!;
  };

  const modelAxes = new Matrix4();
  /** Its y axis up from the Moon, and z as near the way it's going as that allows. */
  const moonFacing = (time: number, craft: number) => {
    const [here, moonAt, later] = [new Vector3(), new Vector3(), new Vector3()];
    if (
      !deepSpace?.locate(craft, time, here) ||
      !deepSpace.locate(MOON, time, moonAt) ||
      !deepSpace.locate(craft, time + 10_000, later)
    ) {
      return modelAxes.identity();
    }
    const up = here.clone().sub(moonAt).normalize();
    const ahead = later.sub(here);
    ahead.addScaledVector(up, -ahead.dot(up)).normalize();
    return modelAxes.makeBasis(up.clone().cross(ahead), up, ahead);
  };
  let aimAt: (time: number) => Aim | undefined = () => undefined;
  /**
   * Which way a model points. Webb looks at what's on its schedule. Until that's known, it's square to
   * the Sun along the plane of Earth's orbit.
   */
  const turnModel = (time: number, craft = modelOf) => {
    const facing = craft === undefined ? undefined : craftById(craft)?.model?.facing;
    if (facing === "sun" || facing === "north") {
      return facingAxes(facing, sunAxes(time, modelAxes), modelAxes);
    }
    if (facing === "moon" && craft !== undefined) return moonFacing(time, craft);
    const looking =
      aimAt(time)?.direction ?? new Vector3().setFromMatrixColumn(sunAxes(time, modelAxes), 2);
    return webbAxes(sunDirection(time), looking, modelAxes);
  };

  /** Whether the view is along the way Webb looks, and which way Webb was turned a frame ago. */
  let isAlong = false;
  const lastTurn = new Quaternion();
  /** Keeps what Webb is looking at in the same part of that view when it turns to something else. */
  const turnAlong = (time: number) => {
    const turn = new Quaternion().setFromRotationMatrix(turnModel(time));
    if (isAlong && !flight) {
      const change = turn.clone().multiply(lastTurn.invert());
      camera.position.sub(controls.target).applyQuaternion(change).add(controls.target);
    }
    lastTurn.copy(turn);
  };

  const webbPosition = new Vector3();
  const placeBeam = (time: number, strength: number) => {
    const steady = subject === WEBB && aimAt(time)?.steady;
    beam.object.visible = Boolean(steady && deepSpace?.locate(WEBB, time, webbPosition));
    if (!beam.object.visible) return;
    const distance = camera.position.distanceTo(webbPosition);
    const light = 1 - MathUtils.smoothstep(distance, 60 * METRE, 400 * METRE);
    beam.place(webbPosition, turnModel(time, WEBB), distance * 0.3, strength, light);
  };

  /** Where the telescope seen up close is looking, while it's looking at something it can see. */
  const aimedAtClose = (): Aim | undefined => {
    const close = closeUp.satellite();
    if (close === undefined || watcher?.satellite !== close || !closeUp.opening()) return undefined;
    const aim = watcher.aimAt(clock.now());
    if (!aim?.steady || isBlocked(closeUp.position, aim.direction)) return undefined;
    return aim;
  };

  /** Whether the beam is drawn. */
  const placeAimedBeam = (aim: Aim | undefined) => {
    const opening = closeUp.opening();
    const strength = closeUp.nearness();
    aimedBeam.object.visible = Boolean(aim && opening && strength > 0.01);
    if (!aimedBeam.object.visible) return false;
    const distance = camera.position.distanceTo(closeUp.position);
    const light = 1 - MathUtils.smoothstep(distance, 60 * METRE, 400 * METRE);
    aimedBeam.place(closeUp.position, closeUp.axes, distance * 0.3, strength, light, opening);
    return strength > 0.5;
  };

  /** One at a time: each new one takes the place of the last. */
  const loadModel = (craft: number) => {
    if (craft === modelOf && model) return Promise.resolve();
    if (craft !== loadingOf) modelLoading = undefined;
    loadingOf = craft;
    modelLoading ??= import("../deepspace/loadCraftModel")
      .then(({ loadCraftModel }) =>
        loadCraftModel(import.meta.env.BASE_URL + craftById(craft)!.model!.file, renderer),
      )
      .then((loaded) => {
        // Something else may have been chosen in the meantime.
        if (disposed || loadingOf !== craft) return loaded.dispose();
        if (model) {
          scene.remove(model.object);
          model.dispose();
        }
        model = loaded;
        modelOf = craft;
        scene.add(model.object);
      })
      .catch((error: unknown) => {
        // So that it's tried again next time.
        if (loadingOf === craft) modelLoading = undefined;
        throw error;
      });
    return modelLoading;
  };

  /**
   * Near Earth the camera turns around Earth's centre. Going out, that point slides towards L1 or L2, so
   * one zoom leads from satellites to the whole of near space without a cut.
   */
  const slideTarget = (time: number) => {
    const distance = camera.position.distanceTo(controls.target);
    const isWhole = distance >= stage.distance * 0.97;
    // With nothing selected, the view stays at the Moon until it's left.
    if (isWhole && subject === MOON && !isSelected) {
      subject = undefined;
      // It had only just set off.
      if (flight && "craft" in flight && !flight.leaving) stopFlying();
    }
    if (isWhole && homing !== subject)
      homing = subject === MOON || (model && modelOf === subject) ? subject : undefined;
    depth = deepSpace ? depthAt(distance, deepFrom, stage.distance) : 0;
    if (homing !== undefined) depth = 1;
    const target = sunDirection(time).multiplyScalar(-stage.centre * fadesAt(depth).slide);
    if (homing !== undefined && deepSpace?.locate(homing, time, point)) {
      target.lerp(point, homingAt(distance, stage.distance));
    }
    const toMoon = homing === MOON;
    // Part of the way, or all of it, from the Moon to what's orbiting it.
    const craftPoint = new Vector3();
    const hasCraft =
      toMoon &&
      closeness > 0 &&
      moonCraft !== undefined &&
      Boolean(deepSpace?.locate(moonCraft, time, craftPoint));
    if (hasCraft) target.add(craftPoint.clone().sub(point).multiplyScalar(closeness));
    camera.position.add(target).sub(controls.target);
    controls.target.copy(target);
    const rolled = homing === undefined ? 0 : toMoon ? atMoonAt(distance) : rollAt(distance);
    const up = toMoon ? moonPole(time) : sunDirection(time).negate();
    setUp(rolled > 0 ? turnBetween(NORTH, up, rolled) : NORTH);
    const isNearMoonCraft =
      hasCraft && closeness > 0.98 && modelOf === moonCraft && distance < CLOSE_AT_MOON;
    const isNear = (homing !== undefined && !toMoon && distance < CLOSE) || isNearMoonCraft;
    if (model) {
      model.object.visible = isNear && (modelOf === homing || isNearMoonCraft);
      const at = isNearMoonCraft ? craftPoint : point;
      if (model.object.visible) model.place(at, turnModel(time), sunDirection(time));
    }
    isModelAtMoon = isNearMoonCraft;
    if ((toMoon && distance < AT_MOON) !== isAtMoon) {
      isAtMoon = !isAtMoon;
      onMoon(isAtMoon);
    }
    if (isNear !== isClose) {
      isClose = !isClose;
      if (!isClose) isAlong = false;
      onClose(isClose);
    }
    // Depth only has so many steps to share out, so far away they can't start so close.
    camera.near = Math.max(homing === undefined ? 0.01 : 0, distance * 0.002);
    camera.far = Math.max(1000, distance * 4);
    camera.updateProjectionMatrix();
    if (depth > 0.5 === isDeep) return;
    isDeep = depth > 0.5;
    onDepth(isDeep);
  };

  const frameEarth = ({ x, y, radius }: ScreenCircle) => {
    camera.position.copy(start).multiplyScalar(distanceFor(radius));
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, width / 2 - x, height / 2 - y, width, height);
    // The sky fills in over the second half of the approach, clear of the loader's text.
    arrival = MathUtils.smoothstep(radius / restView().radius, 0.45, 1);
    stars.setOpacity(arrival);
  };

  const applyShift = (elapsed: number) => {
    if (shift.x === shiftTarget.x && shift.y === shiftTarget.y) return;
    const step = reducedMotion.matches ? 1 : 1 - Math.exp(-elapsed / 110);
    for (const way of ["x", "y"] as const) {
      shift[way] += (shiftTarget[way] - shift[way]) * step;
      if (Math.abs(shift[way] - shiftTarget[way]) < 0.5) shift[way] = shiftTarget[way];
    }
    shiftView();
  };
  const shiftView = () => {
    if (shift.x === 0 && shift.y === 0) camera.clearViewOffset();
    else camera.setViewOffset(width, height, shift.x, shift.y, width, height);
  };

  /** Which side to look at L1 or L2 from: whichever is less of a turn. */
  const regionDirection = (from: Vector3) => {
    const axes = sunAxes(clock.now(), new Matrix4());
    const [one, other] = directions().map((direction) => direction.applyMatrix4(axes).normalize());
    return one!.dot(from) > other!.dot(from) ? one! : other!;
  };

  /** From behind Webb, with what it's looking at ahead and still inside the view on a narrow screen. */
  const alongViewpoint = () => {
    const slope = (pixels: number) => (Math.max(pixels, 0) / (height / 2)) * halfView;
    const side = Math.min(ALONG_VIEWPOINT.x, slope((width - insets.left) / 2 - MARK_ROOM.side));
    const above = Math.min(
      ALONG_VIEWPOINT.y,
      slope((height - insets.top - insets.bottom) / 2 - MARK_ROOM.above),
    );
    return new Vector3(side, above, -1).normalize();
  };

  const moonReach = (craft: number) =>
    Math.max(MOON_REACH, 1.08 * (moon.reach(craft, clock.now()) ?? 0));

  /** In and out by ratio, while turning straight to the new direction whichever way is up. */
  const flyCraft = (going: Extract<Flight, { craft: number }>, progress: number) => {
    if (moonStart && !going.leaving && (going.close || closenessFrom > 0)) {
      return flyAtMoon(going, progress, moonStart);
    }
    const eased = MathUtils.smootherstep(progress, 0, 1);
    const { from, direction, leaving } = going;
    const isMoon = homeOf(going.craft) === MOON && !going.close;
    closeness = going.close
      ? closenessFrom + (1 - closenessFrom) * eased
      : closenessFrom * (1 - eased);
    // The Moon is round, so on a phone on its side it would reach the buttons below.
    const below = isMoon && height < 480 ? 200 : 130;
    const reach = isMoon ? moonReach(going.craft) : reachOf(going.craft) * METRE;
    const near = reach * fitting(below);
    const distance = leaving ? stage.distance : Math.max(near, isMoon ? 0 : reach * CLOSEST);
    const towards = leaving
      ? regionDirection(direction)
      : isMoon
        ? // Already there, so only go in or out.
          from.radius < AT_MOON
          ? direction
          : moonDirection(clock.now())
        : (going.along ? alongViewpoint() : CLOSE_VIEWPOINT.clone()).applyMatrix4(
            turnModel(clock.now(), going.craft),
          );
    camera.position
      .copy(turnBetween(direction, towards, eased))
      .multiplyScalar(from.radius * (distance / from.radius) ** eased)
      .add(controls.target);
  };

  /** Round from one direction to another and in or out by ratio, a share of the way. */
  const around = (from: Vector3, to: Vector3, share: number) =>
    turnBetween(from.clone().normalize(), to.clone().normalize(), share).multiplyScalar(
      from.length() * (to.length() / from.length()) ** share,
    );

  /**
   * In to something orbiting the Moon, or out from it. Each goes by way of a point well off it, on the
   * side it's seen from: round the Moon to there, then straight in. Or straight out, then round.
   */
  const flyAtMoon = (
    going: Extract<Flight, { craft: number }>,
    progress: number,
    start: NonNullable<typeof moonStart>,
  ) => {
    const now = clock.now();
    const craft = going.close ? going.craft : moonCraft;
    const [moonAt, craftAt] = [new Vector3(), new Vector3()];
    if (
      craft === undefined ||
      !deepSpace?.locate(MOON, now, moonAt) ||
      !deepSpace.locate(craft, now, craftAt)
    ) {
      return;
    }
    const seenFrom = CLOSE_VIEWPOINT.clone().applyMatrix4(turnModel(now, craft));
    const off = craftAt.clone().addScaledVector(seenFrom, OFF_MOON_CRAFT).sub(moonAt);
    const position = new Vector3();
    if (going.close) {
      const split = 0.5;
      if (progress < split) {
        const share = MathUtils.smootherstep(progress, 0, split);
        closeness = closenessFrom + (1 - closenessFrom) * share;
        position.copy(moonAt).add(around(start.fromMoon, off, share));
      } else {
        const share = MathUtils.smootherstep(progress, split, 1);
        closeness = 1;
        const reach = reachOf(craft) * METRE;
        const end = Math.max(reach * fitting(130), reach * CLOSEST);
        position
          .copy(craftAt)
          .addScaledVector(seenFrom, OFF_MOON_CRAFT * (end / OFF_MOON_CRAFT) ** share);
      }
    } else {
      const split = 0.45;
      if (progress < split) {
        const share = MathUtils.smootherstep(progress, 0, split);
        closeness = closenessFrom;
        const to = seenFrom.clone().multiplyScalar(OFF_MOON_CRAFT);
        position.copy(craftAt).add(around(start.fromCraft, to, share));
      } else {
        const share = MathUtils.smootherstep(progress, split, 1);
        closeness = closenessFrom * (1 - share);
        const below = height < 480 ? 200 : 130;
        const whole = Math.max(moonReach(going.craft) * fitting(below), MOON_CLOSEST * 1.5);
        position.copy(moonAt).add(around(off, off.clone().setLength(whole), share));
      }
    }
    controls.target.copy(moonAt).addScaledVector(craftAt.sub(moonAt), closeness);
    camera.position.copy(position);
  };

  const destination = (going: Flight): Spherical | undefined => {
    if ("craft" in going) return undefined;
    if ("region" in going) {
      const to = new Spherical().setFromVector3(regionDirection(going.direction));
      to.radius = views[going.region].distance;
      return to;
    }
    // What's left around the info panel on phones.
    const clear = Math.min(width, Math.max(height - insets.top - insets.bottom, height * 0.3));
    if ("reach" in going) {
      const radius = Math.min(restView().radius, (clear * 0.46) / going.reach);
      return new Spherical(distanceFor(radius), going.from.phi, going.from.theta);
    }
    if ("place" in going) {
      const { up, east } = horizonAt(going.place, clock.now());
      const towards = new Vector3().copy(up).applyAxisAngle(
        // North of the equator the camera goes south of the place, and the other way round.
        new Vector3().copy(east),
        going.place.latitude < 0 ? -PLACE_TILT : PLACE_TILT,
      );
      towards.multiplyScalar(distanceFor(clear * 0.62));
      return new Spherical().setFromVector3(towards).makeSafe();
    }
    const moment = satellites.moment();
    if (!moment || !positionAt(moment, going.satellite, point)) return undefined;
    const clearView = halfView * (clear / height);
    const velocity = velocityAt(moment, going.satellite, new Vector3());
    const start = new Vector3().setFromSpherical(going.from);
    return viewpointFor(point, velocity, start, clearView, distanceFor(clear * 0.4));
  };

  const lengthOf = (going: Flight) => {
    // Coming back takes as long as going.
    if ("craft" in going) {
      // Out from something orbiting the Moon, by way of the point off it.
      if (going.leaving || (moonStart && !going.close)) return LEAVE_TIME;
      if (homeOf(going.craft) === MOON && !going.close) {
        return going.from.radius < AT_MOON ? FLIGHT_TIME : MOON_FLIGHT_TIME;
      }
      return going.from.radius < 1000 * METRE ? ALONG_TIME : APPROACH_TIME;
    }
    const isFar = going.from.radius > stage.distance / 2;
    if (!("region" in going)) return isFar ? REGION_FLIGHT_TIME : FLIGHT_TIME;
    const isThere = Math.sign(going.stage.centre) === Math.sign(views[going.region].centre);
    return isFar && isThere ? SETTLE_TIME : REGION_FLIGHT_TIME;
  };

  const take = (destination: Exclude<Destination, CloseUpDestination>) => {
    let going = destination;
    // Out from something orbiting the Moon first, clear of the Moon, then on.
    const isUpClose = homing === MOON && closeness > 0 && moonCraft !== undefined;
    if (isUpClose && "craft" in going && going.leaving) {
      onward = next;
      next = going;
      going = { craft: MOON, leaving: false };
    }
    moonStart = undefined;
    const isMoonFlight = "craft" in going && (going.close === true || isUpClose);
    const [moonAt, craftAt] = [new Vector3(), new Vector3()];
    const craft = "craft" in going && going.close ? going.craft : moonCraft;
    if (
      isMoonFlight &&
      craft !== undefined &&
      deepSpace?.locate(MOON, clock.now(), moonAt) &&
      deepSpace.locate(craft, clock.now(), craftAt)
    ) {
      moonStart = {
        fromMoon: camera.position.clone().sub(moonAt),
        fromCraft: camera.position.clone().sub(craftAt),
      };
    }
    if ("region" in going) region = going.region;
    const from = cameraOffset();
    const direction = new Vector3().subVectors(camera.position, controls.target).normalize();
    isAlong = "craft" in going && going.along === true;
    closenessFrom = closeness;
    flight = { ...going, from, direction, stage, started: performance.now() };
  };

  /** Starts a flight, by way of the whole of L1 or L2 if the camera has gone in from there. */
  const launch = (going: Destination, then?: Destination) => {
    moved = true;
    if ("closeUp" in going) return enterCloseUp(going);
    if (closeUp.satellite() !== undefined) return leaveCloseUp(going, then);
    const isInside = homing !== undefined && cameraOffset().radius < stage.distance * 0.97;
    if (homing === undefined || !isInside || "craft" in going) {
      next = then;
      // All of it is in view, so zooming in no longer leads to the spacecraft.
      if (!("craft" in going)) homing = undefined;
      take(going);
      return;
    }
    // Going out ends where this would.
    if ("region" in going && going.region === region) {
      next = then;
    } else {
      next = going;
      onward = then;
    }
    if (!(flight && "craft" in flight && flight.leaving)) take({ craft: homing, leaving: true });
  };

  const flyTowards = (going: Flight, now: number) => {
    const { from, started } = going;
    // Without the movement there's still a moment's wait, to know how much room the panel leaves.
    const length = reducedMotion.matches ? 0 : lengthOf(going);
    const progress = length ? Math.min(1, (now - started) / length) : Number(now - started > 100);
    if ("craft" in going) {
      flyCraft(going, progress);
      if (progress === 1) flight = undefined;
      return;
    }
    // Worked out every frame, because a satellite keeps moving on the way.
    const to = destination(going);
    if (!to) return;
    if ("region" in going) {
      const eased = MathUtils.smoothstep(progress, 0, 1);
      const goal = views[going.region];
      stage = {
        distance: MathUtils.lerp(going.stage.distance, goal.distance, eased),
        centre: MathUtils.lerp(going.stage.centre, goal.centre, eased),
      };
    } else {
      const needed = Math.max(DEEP_FROM, to.radius * 1.15);
      deepFrom = MathUtils.lerp(deepFrom, needed, progress);
    }
    setCameraOffset(between(from, to, progress));
    if (progress === 1 && satellites.isCaughtUp(clock.now())) flight = undefined;
  };

  const viewProjection = new Matrix4();
  const point = new Vector3();
  const followers = new Set<() => void>();
  let hovered: number | undefined;

  const pick = ({ x, y, reach }: PointerSpot) => {
    const moment = satellites.moment();
    if (!moment || !controls.enabled || !near.visible) return undefined;
    const area = { x, y, reach, width, height };
    const shown = satellites.shown();
    const found = pickSatellite(moment, viewProjection, camera.position, area, point, shown);
    // The model counts as the satellite, and so does anything docked to it.
    const close = closeUp.satellite();
    if (close === undefined || closeUp.size(height) < DOT_SIZE) return found;
    point.copy(closeUp.position).applyMatrix4(viewProjection);
    const away = Math.hypot(((point.x + 1) / 2) * width - x, ((1 - point.y) / 2) * height - y);
    const isOnModel = point.z < 1 && away < closeUp.size(height);
    const isDocked =
      found !== undefined &&
      positionAt(moment, found, point) &&
      point.distanceTo(closeUp.position) < HIDDEN_REACH;
    return isOnModel || isDocked ? close : found;
  };
  const pointer = createPointer(canvas, (spot) => {
    if (controls.enabled) onPress(pick(spot));
  });

  /** Runs every frame, because satellites move under a mouse that is still. */
  const updateHover = () => {
    const spot = pointer.hovering();
    const next = spot && pick(spot);
    if (next === hovered) return;
    hovered = next;
    canvas.classList.toggle("over-satellite", next !== undefined);
    onHover(next);
  };

  const locate = (satellite: number): ScreenSpot | undefined => {
    const moment = satellites.moment();
    if (!near.visible || !moment || !positionAt(moment, satellite, point)) return undefined;
    if (satellite === closeUp.satellite() && closeUp.size(height) > DOT_SIZE) return undefined;
    const behind = behindEarth(camera.position, point);
    point.applyMatrix4(viewProjection);
    if (point.z > 1 || Math.abs(point.x) > 1 || Math.abs(point.y) > 1) return undefined;
    return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height, behind };
  };

  const locatePlace = (place: Place): ScreenSpot | undefined => {
    if (!near.visible || closeUp.satellite() !== undefined) return undefined;
    point.copy(horizonAt(place, clock.now()).up);
    const behind = behindEarth(camera.position, point);
    point.applyMatrix4(viewProjection);
    if (point.z > 1 || Math.abs(point.x) > 1 || Math.abs(point.y) > 1) return undefined;
    return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height, behind };
  };

  const isBehindMoon = (spot: Vector3) => {
    const line = new Line3(camera.position, spot);
    const closest = line.closestPointToPoint(controls.target, true, new Vector3());
    return closest.distanceTo(controls.target) < MOON_RADIUS;
  };

  const locateLandmark = (id: Landmark["id"]): LandmarkSpot | undefined => {
    const distance = camera.position.distanceTo(controls.target);
    /** How big the model is on screen. */
    const size = model?.object.visible
      ? ((reachOf(modelOf) * METRE) / (distance * halfView)) * (height / 2)
      : 0;
    // A dot until there's something to see instead.
    const strength =
      (id === homing && id !== MOON) || (id === moonCraft && isModelAtMoon)
        ? 1 - MathUtils.smoothstep(size, 6, 20)
        : (deepSpace?.strength(id) ?? 0);
    if (strength < 0.01 || !deepSpace?.locate(id, clock.now(), point)) return undefined;
    // Sites on the Moon fade out by themselves before they go round its edge.
    const isBeyond = isAtMoon && !isSite(id) && isBehindMoon(point);
    // Orbits still show on the far side, only fainter.
    if (isBeyond && !(typeof id === "number" && homeOf(id) === MOON)) return undefined;
    point.applyMatrix4(viewProjection);
    if (point.z > 1 || Math.abs(point.x) > 1 || Math.abs(point.y) > 1) return undefined;
    const x = ((point.x + 1) / 2) * width;
    const y = ((1 - point.y) / 2) * height;
    // Hidden by the model.
    const isBehind = Math.hypot(x + shift.x - width / 2, y + shift.y - height / 2) < size * 0.5;
    if (id !== homing && id !== moonCraft && isBehind) return undefined;
    return { x, y, strength: isBeyond ? strength * 0.6 : strength };
  };

  const render = () => {
    if (width === 0 || height === 0) return;
    const now = performance.now();
    const elapsed = now - lastRender;
    lastRender = now;
    const time = clock.now();
    // First, because a model and the line from it have to be in exactly the same place.
    satellites.update(time);
    const closeTo = closeUp.satellite();
    if (view) {
      frameEarth(view);
    } else if (controls.enabled && closeTo !== undefined) {
      updateCloseUp(closeTo, now, time);
      applyShift(elapsed);
    } else if (controls.enabled) {
      // Slow down near the surface, where the same drag would otherwise fling you round the world.
      const offset = camera.position.distanceTo(controls.target);
      const toMoon = homing === MOON;
      const above = toMoon ? offset / MOON_RADIUS : camera.position.length();
      const isAtMoonCraft = toMoon && closeness > 0.5 && moonCraft !== undefined;
      controls.rotateSpeed = isAtMoonCraft ? 1 : MathUtils.clamp((above - 1) / 3, 0.08, 1);
      // Faster once past most satellites, or L2 would take a hundred turns of the wheel.
      const boost = homing === undefined || (toMoon && !isAtMoonCraft) ? 0 : boostAt(offset);
      const [slow, fast] = toMoon ? [0.2, 1.8] : [2, 3.7];
      controls.zoomSpeed = 1 + 2.5 * MathUtils.smoothstep(Math.log(offset), slow, fast) + boost;
      controls.minDistance =
        homing === undefined
          ? NEAREST
          : isAtMoonCraft
            ? reachOf(moonCraft) * METRE * CLOSEST
            : toMoon
              ? MOON_CLOSEST
              : reachOf(homing) * METRE * CLOSEST;
      // Never pulled back in by turning a phone round, only by the visitor.
      // Flights know where they're going, and a link can start one before there's been a limit.
      controls.maxDistance = flight ? Infinity : Math.max(farthest(), offset);
      if (flight) flyTowards(flight, now);
      else if (facing && homing === MOON && closeness === 0) turnToSite(time, elapsed);
      turnAlong(time);
      controls.update();
      slideTarget(time);
      applyShift(elapsed);
      if (!flight && !next && closeAfter !== undefined && homing === MOON) {
        const craft = closeAfter;
        closeAfter = undefined;
        if (chosen === craft) launch({ craft, leaving: false, close: true });
      }
      if (!flight && next) {
        // A spacecraft may no longer be selected by the time the view gets there.
        const isStale =
          ("craft" in next && homeOf(next.craft) !== homing) ||
          ("closeUp" in next && next.closeUp !== tracked);
        const [then, after] = [next, onward];
        next = undefined;
        onward = undefined;
        if (!isStale) launch(then, after);
      }
    }
    const fades = fadesAt(depth);
    near.visible = fades.satellites > 0.02;
    const nearness = closeUp.nearness();
    // From inside the crowd, the rest would be all over the sky.
    satellites.setOpacity(arrival * fades.satellites * (1 - 0.7 * nearness));
    orbitLine.setOpacity(fades.satellites * (1 - nearness));
    for (const line of fleetLines) line.setOpacity(fades.satellites * (1 - nearness));
    groundTrack.setOpacity(1 - nearness);
    const modelSize = closeUp.size(height);
    satellites.hideAt(closeUp.position, MathUtils.smoothstep(modelSize, DOT_SIZE / 3, DOT_SIZE));
    const aim = watcher?.aimAt(time);
    const shown = satellites.moment();
    const isThere = watcher && shown && positionAt(shown, watcher.satellite, point);
    // Up close the beam takes over from the line, unless it's turning or the Earth is in the way.
    const isBeamed = placeAimedBeam(aimedAtClose());
    sight.update(isThere && !isBeamed ? point : undefined, aim, camera.position.distanceTo(point));
    const pixel = halfView / (height / 2);
    const away = camera.position.distanceTo(controls.target);
    const atMoon = homing === MOON ? atMoonAt(away) : 0;
    const apart = homing === undefined ? 0 : homing === MOON ? atMoon : apartAt(away);
    // Up close to something orbiting the Moon, its line no longer matches where it is, so it goes.
    const apartAtMoon = homing === MOON ? closeness * falling(away, 0.05, 0.003) : 0;
    deepSpace?.update(time, camera.position, pixel, fades, { apart, moon: atMoon, apartAtMoon });
    placeBeam(time, fades.l2);
    earth.update(time);
    groundTrack.update(time, camera);
    stars.follow(camera);
    camera.updateMatrixWorld();
    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    updateHover();
    for (const follower of followers) follower();
    draw();
  };

  /**
   * Up close, the model can be a few metres away while the Earth is tens of thousands of kilometres
   * off. One range of depths can't hold both: the Earth's would all round to the farthest, and parts
   * of it would go missing. So the rest is drawn first, starting further out, then the model and its
   * beam on top.
   */
  const draw = () => {
    const atMoon = isModelAtMoon && model?.object.visible ? model.object : undefined;
    const shown = closeUp.shown() ?? atMoon;
    const closest = camera.near;
    const start = (shown === atMoon ? aboveMoon() : camera.position.length() - 1) * 1e-4;
    if (!shown || start <= closest) {
      renderer.render(scene, camera);
      return;
    }
    const isBeamed = aimedBeam.object.visible;
    shown.visible = aimedBeam.object.visible = false;
    camera.near = start;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    shown.visible = true;
    aimedBeam.object.visible = isBeamed;
    camera.near = closest;
    camera.updateProjectionMatrix();
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(shown, camera);
    if (isBeamed) renderer.render(aimedBeam.object, camera);
    renderer.autoClear = true;
  };

  /** In to something orbiting the Moon, by way of the Moon if the view isn't there yet. */
  const approachAtMoon = async (craft: number) => {
    moon.load();
    subject = MOON;
    isSelected = true;
    await loadModel(craft);
    // Something else may have been selected in the meantime.
    if (chosen !== craft || (isClose && moonCraft === craft)) return;
    moonCraft = craft;
    if (homing === MOON) {
      launch({ craft, leaving: false, close: true });
      return;
    }
    // To its whole orbit first, then in.
    closeAfter = craft;
    launch({ region }, { craft, leaving: false });
  };

  /** How far the camera is from the Moon's surface. */
  const aboveMoon = () =>
    deepSpace?.locate(MOON, clock.now(), point)
      ? camera.position.distanceTo(point) - MOON_RADIUS
      : 0;

  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (width === 0 || height === 0) return;
    const pixelRatio = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    satellites.setPixelRatio(pixelRatio);
    stars.setPixelRatio(pixelRatio);
    deepSpace?.setPixelRatio(pixelRatio);
    camera.aspect = width / height;
    frameRegions();
    stage = views[region];
    if (!view && !moved) camera.position.setLength(distanceFor(restView().radius));
    shiftView();
    render();
  };

  const farthest = () => (deepSpace ? stage.distance * 1.3 : FARTHEST);

  const onKeyDown = (event: KeyboardEvent) => {
    if (!controls.enabled || closeUp.isFlying() || event.ctrlKey || event.metaKey || event.altKey)
      return;
    const turn = 0.12 * controls.rotateSpeed;
    const orbit = cameraOffset();
    const limit = Math.max(farthest(), orbit.radius);
    const zoom = 0.9 ** controls.zoomSpeed;
    if (event.key === "ArrowLeft") orbit.theta -= turn;
    else if (event.key === "ArrowRight") orbit.theta += turn;
    else if (event.key === "ArrowUp") orbit.phi -= turn;
    else if (event.key === "ArrowDown") orbit.phi += turn;
    else if (event.key === "+" || event.key === "=") orbit.radius *= zoom;
    else if (event.key === "-") orbit.radius = Math.min(limit, orbit.radius / zoom);
    else return;
    event.preventDefault();
    moved = true;
    stopFlying();
    setCameraOffset(orbit.makeSafe());
  };
  canvas.addEventListener("keydown", onKeyDown);

  camera.position.copy(start);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  renderer.setAnimationLoop(render);

  return {
    pause: (paused) => renderer.setAnimationLoop(paused ? null : render),
    setView: (next) => {
      view = next;
      if (!next) {
        frameEarth(restView());
        camera.clearViewOffset();
        controls.enabled = true;
        moved = false;
      }
    },
    restView,
    colorByOrbit: satellites.setColored,
    filter: satellites.setFilter,
    showOrbits: (indices) => {
      const asked = ++fleetAsked;
      for (const line of fleetLines) {
        near.remove(line.object);
        line.dispose();
      }
      fleetLines = [];
      if (!indices?.length) return;
      void satellites.findPaths(indices, clock.now()).then((paths) => {
        // Something else was asked for in the meantime.
        if (asked !== fleetAsked) return;
        fleetLines = paths.map((points) => {
          const line = createOrbitLine({ color: "#98a0a6", strength: 0.45, width: 1 });
          line.show(points as Float32Array<ArrayBuffer>);
          near.add(line.object);
          return line;
        });
      });
    },
    fitOrbits: (reach) => {
      launch({ reach });
    },
    addDeepSpace: (file) => {
      deepSpace = createDeepSpace(file, moon);
      deepSpace.setPixelRatio(renderer.getPixelRatio());
      scene.add(deepSpace.object);
      frameRegions();
      stage = views[region];
      return deepSpace.landmarks;
    },
    addOrbiters: (file) => {
      moon.setOrbiters(file);
      return file.bodies.flatMap(({ id }) => {
        const craft = craftById(id);
        return craft ? [{ id, name: craft.name, craft: true }] : [];
      });
    },
    visitMoon: (craft) => {
      moon.load();
      subject = MOON;
      isSelected = true;
      const going: Destination = { craft, leaving: false };
      if (homing !== MOON) return launch({ region }, going);
      // No need to move if its orbit is already a good fit.
      const needed = moonReach(craft) / halfView;
      const { radius } = cameraOffset();
      if (flight || craft === MOON || radius < needed || radius > needed * 4) launch(going);
    },
    faceSite: (slug) => {
      facing = slug;
      if (slug) moon.load();
    },
    measureOrbiter: (craft) => moon.measure(craft, clock.now()),
    flyToRegion: (place) => launch({ region: place }),
    approach: async (craft) => {
      if (homeOf(craft) === MOON) return approachAtMoon(craft);
      subject = craft;
      await loadModel(craft);
      // Something else may have been selected in the meantime.
      if (subject !== craft || (isClose && homing === craft)) return;
      const place = craftById(craft)!.region;
      if (place === "moon") return;
      const going: Destination = { craft, leaving: false };
      if (homing === craft) launch(going);
      // One high round Earth is in view from either side.
      else launch({ region: place === "earth" ? region : place }, going);
    },
    approachSatellite: async (satellite, noradId) => {
      const model = await closeUp.load(noradId);
      // Something else may have been selected in the meantime.
      if (tracked !== satellite || closeUp.satellite() !== undefined) return;
      const going: Destination = { closeUp: satellite, noradId, model };
      // Already on the way to where that starts.
      if (flight && "satellite" in flight && flight.satellite === satellite) next = going;
      else launch(going);
    },
    isInShadow: () => closeUp.sunlight() < 0.5,
    aimWebb: (next) => {
      aimAt = next;
    },
    lookAlong: (along) => {
      if (homing !== undefined) launch({ craft: homing, leaving: false, along });
      else closeUp.lookAlong(along, alongViewpoint());
    },
    followTarget: (onMove) => {
      const follower = () => {
        const isNear = closeUp.nearness() > 0.9;
        const aim =
          homing === WEBB && isClose ? aimAt(clock.now()) : isNear ? aimedAtClose() : undefined;
        if (!aim?.steady) return onMove(undefined);
        // So far away that it's in the same direction from everywhere.
        point
          .copy(aim.direction)
          .multiplyScalar(camera.far / 2)
          .add(camera.position);
        point.applyMatrix4(viewProjection);
        const isSeen = point.z < 1 && Math.abs(point.x) < 1 && Math.abs(point.y) < 1;
        const [x, y] = [((point.x + 1) / 2) * width, ((1 - point.y) / 2) * height];
        onMove(isSeen ? { x, y, behind: false } : undefined);
      };
      followers.add(follower);
      return () => followers.delete(follower);
    },
    leave: () => {
      if (closeUp.satellite() !== undefined) leaveCloseUp();
      // From something orbiting the Moon, back to its whole orbit.
      if (homing === MOON && closeness > 0 && moonCraft !== undefined) {
        launch({ craft: moonCraft, leaving: false });
      } else if (homing !== undefined) {
        launch({ craft: homing, leaving: true });
      }
    },
    followLandmarks: (onMove) => {
      const follower = () => onMove(locateLandmark);
      followers.add(follower);
      return () => followers.delete(follower);
    },
    selectCraft: (craft) => {
      chosen = craft;
      if (craft !== closeAfter) closeAfter = undefined;
      deepSpace?.select(craft);
      isSelected = craft !== undefined;
      if (homing === MOON && closeness > 0 && craft !== moonCraft) {
        // Back to the Moon, or to the whole orbit of the other one there.
        const isThere = craft !== undefined && homeOf(craft) === MOON;
        launch({ craft: isThere ? craft : MOON, leaving: false });
      }
      if (!isSelected && homing === MOON) return;
      const home = craft === undefined ? undefined : homeOf(craft);
      subject = home === MOON || (home && craftById(home)?.model) ? home : undefined;
      if (subject === MOON) {
        moon.load();
        return;
      }
      if (subject !== undefined) {
        loadModel(subject).catch((error: unknown) => console.error(error));
      }
      // Back out from the one it was at, whose model is about to go.
      if (
        homing !== undefined &&
        homing !== MOON &&
        homing !== subject &&
        (!flight || ("craft" in flight && !flight.leaving))
      ) {
        launch({ craft: homing, leaving: true });
      }
    },
    craftDistance: (craft) =>
      deepSpace?.locate(craft, clock.now(), point) ? point.length() * EARTH_RADIUS_KM : undefined,
    aimSatellite: (satellite, aimAt) => {
      watcher = aimAt && { satellite, aimAt };
    },
    isSightBlocked: () => {
      const aim = watcher?.aimAt(clock.now());
      const moment = satellites.moment();
      if (!watcher || !aim || !moment || !positionAt(moment, watcher.satellite, point))
        return false;
      return isBlocked(point, aim.direction);
    },
    showOrbit: (satellite) => {
      tracked = satellite;
      const close = closeUp.satellite();
      if (close !== undefined && close !== satellite && !closeUp.isLeaving()) {
        leaveCloseUp(satellite === undefined ? undefined : { satellite });
      }
      orbitLine.show(undefined);
      groundTrack.show(undefined);
      satellites.trackPath(satellite);
    },
    flyTo: (satellite) => {
      if (satellite === closeUp.satellite() && !closeUp.isLeaving()) return;
      launch({ satellite });
    },
    lookUp: (place) => {
      const moment = satellites.moment();
      if (!moment) return undefined;
      const time = clock.now();
      const horizon = horizonAt(place, time);
      const count = moment.from.length / KEYFRAME_STRIDE;
      const shown = new Uint8Array(count);
      const found: Overhead["satellites"] = [];
      for (let satellite = 0; satellite < count; satellite++) {
        if (!positionAt(moment, satellite, point)) continue;
        const look = lookAt(horizon, point);
        if (look.elevation <= 0) continue;
        shown[satellite] = 1;
        found.push({ satellite, ...look });
      }
      return { time, satellites: found, shown, sunHeight: sunHeight(horizon, sunAt(time)) };
    },
    findPasses: satellites.findPasses,
    flyToPlace: (place) => launch({ place }),
    followPlace: (place, onMove) => {
      const follower = () => onMove(locatePlace(place));
      followers.add(follower);
      return () => followers.delete(follower);
    },
    follow: (satellite, onMove) => {
      const follower = () => onMove(locate(satellite));
      followers.add(follower);
      return () => followers.delete(follower);
    },
    measure: (satellite) => {
      // Nothing else moves them while the scene is paused.
      satellites.update(clock.now());
      const moment = satellites.moment();
      return moment && telemetryAt(moment, satellite, clock.now());
    },
    heights: satellites.heights,
    companions: (satellite) => {
      const moment = satellites.moment();
      return moment ? companionsOf(moment, satellite) : [];
    },
    setInsets: ({ top = 0, bottom = 0, left = 0 }) => {
      insets = { top, bottom, left };
      shiftTarget.x = -left / 2;
      shiftTarget.y = (bottom - top) / 2;
      frameRegions();
    },
    earthReady: earth.ready,
    satellitesReady: satellites.ready,
    dispose: () => {
      disposed = true;
      model?.dispose();
      closeUp.dispose();
      beam.dispose();
      aimedBeam.dispose();
      renderer.setAnimationLoop(null);
      observer.disconnect();
      canvas.removeEventListener("keydown", onKeyDown);
      pointer.dispose();
      controls.dispose();
      earth.dispose();
      satellites.dispose();
      orbitLine.dispose();
      for (const line of fleetLines) line.dispose();
      sight.dispose();
      groundTrack.dispose();
      deepSpace?.dispose();
      moon.dispose();
      stars.dispose();
      renderer.dispose();
    },
  };
}
