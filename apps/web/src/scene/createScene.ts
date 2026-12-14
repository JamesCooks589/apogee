import {
  DirectionalLight,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  Spherical,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { ScreenCircle } from "../loader/orbit";
import { createSatellites, type SatelliteInfo } from "../satellites/createSatellites";
import type { Clock } from "./clock";

export interface SceneHandle {
  /** Place Earth at a spot and size on screen. Undefined hands the camera to the visitor. */
  setView: (view: ScreenCircle | undefined) => void;
  /** Where Earth sits once the page has loaded. */
  restView: () => ScreenCircle;
  satellitesReady: Promise<SatelliteInfo>;
  dispose: () => void;
}

/** Camera distances from Earth's centre, in Earth radii. The far limit is well past geostationary. */
const NEAREST = 1.25;
const FARTHEST = 40;

/** Slightly above the equator, so the geostationary ring reads as a ring. */
const START_DIRECTION = new Vector3(0, 0.35, 1).normalize();

/**
 * One scene holds everything from low Earth orbit out to L2.
 * Distances are in Earth radii, and space stays fixed while Earth turns inside it.
 */
export function createScene(canvas: HTMLCanvasElement, clock: Clock): SceneHandle {
  // Transparent, so the page's own background shows through as space.
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });

  const scene = new Scene();
  const camera = new PerspectiveCamera(45, 1, 0.01, 1000);

  // Placeholder Earth until the textured one lands.
  const geometry = new SphereGeometry(1, 96, 64);
  const material = new MeshStandardMaterial({ color: "#55585d", roughness: 1 });
  scene.add(new Mesh(geometry, material));

  const sun = new DirectionalLight("#ffffff", 3);
  sun.position.set(-5, 2, 3);
  scene.add(sun);

  const satellites = createSatellites();
  scene.add(satellites.points);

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
    camera.position.copy(START_DIRECTION).multiplyScalar(distanceFor(radius));
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, width / 2 - x, height / 2 - y, width, height);
    // Satellites appear over the second half of the approach, clear of the loader's text.
    satellites.setOpacity(MathUtils.smoothstep(radius / restView().radius, 0.45, 1));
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
    satellites.update(clock.now());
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

  camera.position.copy(START_DIRECTION);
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
    satellitesReady: satellites.ready,
    dispose: () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      canvas.removeEventListener("keydown", onKeyDown);
      controls.dispose();
      satellites.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
