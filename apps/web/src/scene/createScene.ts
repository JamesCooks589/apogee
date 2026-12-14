import {
  DirectionalLight,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  WebGLRenderer,
} from "three";
import type { ScreenCircle } from "../loader/orbit";

export interface SceneHandle {
  /** Place Earth at a spot and size on screen. Undefined returns to the resting view. */
  setView: (view: ScreenCircle | undefined) => void;
  /** Where Earth sits once the page has loaded. */
  restView: () => ScreenCircle;
  dispose: () => void;
}

/**
 * One scene holds everything from low Earth orbit out to L2.
 * Distances are in Earth radii, and space stays fixed while Earth turns inside it.
 */
export function createScene(canvas: HTMLCanvasElement): SceneHandle {
  // Transparent, so the page's own background shows through as space.
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new Scene();
  const camera = new PerspectiveCamera(45, 1, 0.01, 1000);

  // Placeholder Earth until the textured one lands.
  const geometry = new SphereGeometry(1, 96, 64);
  const material = new MeshStandardMaterial({ color: "#8b8e94", roughness: 1 });
  scene.add(new Mesh(geometry, material));

  const sun = new DirectionalLight("#ffffff", 3);
  sun.position.set(-5, 2, 3);
  scene.add(sun);

  let width = 0;
  let height = 0;
  let view: ScreenCircle | undefined;

  const restView = (): ScreenCircle => ({
    x: width / 2,
    y: height / 2,
    radius: Math.min(height * 0.31, width * 0.4),
  });

  const render = () => {
    if (width === 0 || height === 0) return;
    const { x, y, radius } = view ?? restView();
    // Distance at which a unit sphere's outline has this radius on screen.
    const slope = (radius * Math.tan(MathUtils.degToRad(camera.fov / 2))) / (height / 2);
    camera.position.set(0, 0, Math.sqrt(1 + slope * slope) / slope);
    camera.setViewOffset(width, height, width / 2 - x, height / 2 - y, width, height);
    renderer.render(scene, camera);
  };

  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (width === 0 || height === 0) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    render();
  };

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  return {
    setView: (next) => {
      view = next;
      render();
    },
    restView,
    dispose: () => {
      observer.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
