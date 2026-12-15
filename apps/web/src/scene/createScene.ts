import {
  MathUtils,
  Matrix4,
  PerspectiveCamera,
  Scene,
  Spherical,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { ScreenCircle } from "../loader/orbit";
import {
  createSatellites,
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
import { createEarth } from "./createEarth";
import { createGroundTrack } from "./createGroundTrack";
import { createOrbitLine } from "./createOrbitLine";
import { createPointer, type PointerSpot } from "./createPointer";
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

export interface SceneEvents {
  /** The mouse is now over this satellite, or over none. */
  onHover: (satellite: number | undefined) => void;
  /** This satellite was clicked or tapped, or empty space was. */
  onPress: (satellite: number | undefined) => void;
}

export interface SceneHandle {
  /** Place Earth at a spot and size on screen. Undefined hands the camera to the visitor. */
  setView: (view: ScreenCircle | undefined) => void;
  /** Where Earth sits once the page has loaded. */
  restView: () => ScreenCircle;
  colorByOrbit: (colored: boolean) => void;
  /** Show only satellites with a 1 here, or all of them. */
  filter: (shown: Uint8Array<ArrayBuffer> | undefined) => void;
  /**
   * Zoom so that orbits reaching this far from Earth's centre fit, in Earth radii. It never goes
   * closer than where the page starts.
   */
  fitOrbits: (reach: number) => void;
  /** Draw this satellite's orbit and the ground it's about to pass over, or none. */
  showOrbit: (satellite: number | undefined) => void;
  /** Move the camera to where a satellite and its orbit can be seen. Dragging or zooming stops it. */
  flyTo: (satellite: number) => void;
  /** Report where a satellite is on every frame, or undefined when it's out of view. */
  follow: (satellite: number, onMove: (spot: ScreenSpot | undefined) => void) => () => void;
  /** Where a satellite is and how fast it's going. Undefined if its orbit can't be worked out. */
  measure: (satellite: number) => Telemetry | undefined;
  /** How low and high the satellite given to showOrbit goes, once that's known. */
  heights: () => HeightRange | undefined;
  /** Other satellites in the same place right now, such as those docked to a space station. */
  companions: (satellite: number) => number[];
  /** Keep Earth centred between things this tall at the top and bottom of the page. */
  setInsets: (top: number, bottom: number) => void;
  earthReady: Promise<void>;
  satellitesReady: Promise<SatelliteInfo>;
  dispose: () => void;
}

/** Camera distances from Earth's centre, in Earth radii. The far limit is well past geostationary. */
const NEAREST = 1.25;
const FARTHEST = 40;

/** Where the camera is going: to a satellite, or straight in or out to fit orbits of some size. */
type Flight = ({ satellite: number } | { reach: number }) & { from: Spherical; started: number };

/** How long it takes to get there, in milliseconds. */
const FLIGHT_TIME = 1600;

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
  { onHover, onPress }: SceneEvents,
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
  scene.add(earth.object, groundTrack.object, satellites.points, orbitLine.object, stars.points);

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
  let insetTop = 0;
  let insetBottom = 0;
  /** How far up Earth is moved to make room, and how far it should be. */
  let shift = 0;
  let shiftTarget = 0;
  let lastRender = performance.now();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let flight: Flight | undefined;
  controls.addEventListener("start", () => {
    moved = true;
    flight = undefined;
  });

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

  const frameEarth = ({ x, y, radius }: ScreenCircle) => {
    camera.position.copy(start).multiplyScalar(distanceFor(radius));
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, width / 2 - x, height / 2 - y, width, height);
    // The sky fills in over the second half of the approach, clear of the loader's text.
    const arrival = MathUtils.smoothstep(radius / restView().radius, 0.45, 1);
    satellites.setOpacity(arrival);
    stars.setOpacity(arrival);
  };

  const applyShift = (elapsed: number) => {
    if (shift === shiftTarget) return;
    const step = reducedMotion.matches ? 1 : 1 - Math.exp(-elapsed / 110);
    shift += (shiftTarget - shift) * step;
    if (Math.abs(shift - shiftTarget) < 0.5) shift = shiftTarget;
    shiftView();
  };
  const shiftView = () => {
    if (shift === 0) camera.clearViewOffset();
    else camera.setViewOffset(width, height, 0, shift, width, height);
  };

  const destination = (going: Flight): Spherical | undefined => {
    // What's left around the info panel on phones.
    const clear = Math.min(width, Math.max(height - insetTop - insetBottom, height * 0.3));
    if ("reach" in going) {
      const radius = Math.min(restView().radius, (clear * 0.46) / going.reach);
      return new Spherical(distanceFor(radius), going.from.phi, going.from.theta);
    }
    const moment = satellites.moment();
    if (!moment || !positionAt(moment, going.satellite, point)) return undefined;
    const halfView = Math.tan(MathUtils.degToRad(camera.fov / 2)) * (clear / height);
    const velocity = velocityAt(moment, going.satellite, new Vector3());
    const start = new Vector3().setFromSpherical(going.from);
    return viewpointFor(point, velocity, start, halfView, distanceFor(clear * 0.4));
  };

  const flyTowards = (going: Flight, now: number) => {
    // Worked out every frame, because a satellite keeps moving on the way.
    const to = destination(going);
    if (!to) return;
    const { from, started } = going;
    controls.maxDistance = Math.max(FARTHEST, to.radius);
    const progress = reducedMotion.matches ? 1 : Math.min(1, (now - started) / FLIGHT_TIME);
    camera.position.setFromSpherical(between(from, to, progress));
    if (progress === 1 && satellites.isCaughtUp(clock.now())) flight = undefined;
  };

  const viewProjection = new Matrix4();
  const point = new Vector3();
  const followers = new Set<() => void>();
  let hovered: number | undefined;

  const pick = ({ x, y, reach }: PointerSpot) => {
    const moment = satellites.moment();
    if (!moment || !controls.enabled) return undefined;
    const area = { x, y, reach, width, height };
    const shown = satellites.shown();
    return pickSatellite(moment, viewProjection, camera.position, area, point, shown);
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
    if (!moment || !positionAt(moment, satellite, point)) return undefined;
    const behind = behindEarth(camera.position, point);
    point.applyMatrix4(viewProjection);
    if (point.z > 1 || Math.abs(point.x) > 1 || Math.abs(point.y) > 1) return undefined;
    return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height, behind };
  };

  const render = () => {
    if (width === 0 || height === 0) return;
    const now = performance.now();
    const elapsed = now - lastRender;
    lastRender = now;
    if (view) {
      frameEarth(view);
    } else if (controls.enabled) {
      // Slow down near the surface, where the same drag would otherwise fling you round the world.
      const closeness = MathUtils.clamp((camera.position.length() - 1) / 3, 0.08, 1);
      controls.rotateSpeed = closeness;
      if (flight) flyTowards(flight, now);
      controls.update();
      applyShift(elapsed);
    }
    const time = clock.now();
    earth.update(time);
    satellites.update(time);
    groundTrack.update(time, camera);
    stars.follow(camera);
    camera.updateMatrixWorld();
    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    updateHover();
    for (const follower of followers) follower();
    renderer.render(scene, camera);
  };

  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (width === 0 || height === 0) return;
    const pixelRatio = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    satellites.setPixelRatio(pixelRatio);
    stars.setPixelRatio(pixelRatio);
    camera.aspect = width / height;
    if (!view && !moved) camera.position.setLength(distanceFor(restView().radius));
    shiftView();
    render();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!controls.enabled || event.ctrlKey || event.metaKey || event.altKey) return;
    const turn = 0.12 * controls.rotateSpeed;
    const orbit = new Spherical().setFromVector3(camera.position);
    if (event.key === "ArrowLeft") orbit.theta -= turn;
    else if (event.key === "ArrowRight") orbit.theta += turn;
    else if (event.key === "ArrowUp") orbit.phi -= turn;
    else if (event.key === "ArrowDown") orbit.phi += turn;
    else if (event.key === "+" || event.key === "=") orbit.radius *= 0.9;
    else if (event.key === "-") orbit.radius /= 0.9;
    else return;
    event.preventDefault();
    moved = true;
    flight = undefined;
    camera.position.setFromSpherical(orbit.makeSafe());
  };
  canvas.addEventListener("keydown", onKeyDown);

  camera.position.copy(start);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  renderer.setAnimationLoop(render);

  return {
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
    fitOrbits: (reach) => {
      moved = true;
      const from = new Spherical().setFromVector3(camera.position);
      flight = { reach, from, started: performance.now() };
    },
    showOrbit: (satellite) => {
      orbitLine.show(undefined);
      groundTrack.show(undefined);
      satellites.trackPath(satellite);
    },
    flyTo: (satellite) => {
      moved = true;
      const from = new Spherical().setFromVector3(camera.position);
      flight = { satellite, from, started: performance.now() };
    },
    follow: (satellite, onMove) => {
      const follower = () => onMove(locate(satellite));
      followers.add(follower);
      return () => followers.delete(follower);
    },
    measure: (satellite) => {
      const moment = satellites.moment();
      return moment && telemetryAt(moment, satellite, clock.now());
    },
    heights: satellites.heights,
    companions: (satellite) => {
      const moment = satellites.moment();
      return moment ? companionsOf(moment, satellite) : [];
    },
    setInsets: (top, bottom) => {
      insetTop = top;
      insetBottom = bottom;
      shiftTarget = (bottom - top) / 2;
    },
    earthReady: earth.ready,
    satellitesReady: satellites.ready,
    dispose: () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      canvas.removeEventListener("keydown", onKeyDown);
      pointer.dispose();
      controls.dispose();
      earth.dispose();
      satellites.dispose();
      orbitLine.dispose();
      groundTrack.dispose();
      stars.dispose();
      renderer.dispose();
    },
  };
}
