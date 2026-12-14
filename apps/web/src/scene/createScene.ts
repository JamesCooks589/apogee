import { MathUtils, PerspectiveCamera, Scene, Spherical, Vector3, WebGLRenderer } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { ScreenCircle } from "../loader/orbit";
import { createSatellites, type SatelliteInfo } from "../satellites/createSatellites";
import type { Clock } from "./clock";
import { createEarth } from "./createEarth";
import { createStars } from "./createStars";
import { sunDirection } from "./sky";

export interface SceneHandle {
  /** Place Earth at a spot and size on screen. Undefined hands the camera to the visitor. */
  setView: (view: ScreenCircle | undefined) => void;
  /** Where Earth sits once the page has loaded. */
  restView: () => ScreenCircle;
  colorByOrbit: (colored: boolean) => void;
  earthReady: Promise<void>;
  satellitesReady: Promise<SatelliteInfo>;
  dispose: () => void;
}

/** Camera distances from Earth's centre, in Earth radii. The far limit is well past geostationary. */
const NEAREST = 1.25;
const FARTHEST = 40;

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
export function createScene(canvas: HTMLCanvasElement, clock: Clock): SceneHandle {
  // Transparent, so the page's own background shows through as space.
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });

  const scene = new Scene();
  const camera = new PerspectiveCamera(45, 1, 0.01, 1000);

  const earth = createEarth(renderer);
  const satellites = createSatellites();
  const stars = createStars();
  scene.add(earth.object, satellites.points, stars.points);

  const start = startDirection(clock.now());

  const controls = new OrbitControls(camera, canvas);
  controls.enabled = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.minDistance = NEAREST;
  controls.maxDistance = FARTHEST;

  let width = 0;
  let height = 0;
  let view: ScreenCircle | undefined;
  let moved = false;
  controls.addEventListener("start", () => (moved = true));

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

  const render = () => {
    if (width === 0 || height === 0) return;
    if (view) {
      frameEarth(view);
    } else if (controls.enabled) {
      // Slow down near the surface, where the same drag would otherwise fling you round the world.
      const closeness = MathUtils.clamp((camera.position.length() - 1) / 3, 0.08, 1);
      controls.rotateSpeed = closeness;
      controls.update();
    }
    const time = clock.now();
    earth.update(time);
    satellites.update(time);
    stars.follow(camera);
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
    camera.clearViewOffset();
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
    earthReady: earth.ready,
    satellitesReady: satellites.ready,
    dispose: () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      canvas.removeEventListener("keydown", onKeyDown);
      controls.dispose();
      earth.dispose();
      satellites.dispose();
      stars.dispose();
      renderer.dispose();
    },
  };
}
