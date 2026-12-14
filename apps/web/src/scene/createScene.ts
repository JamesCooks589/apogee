import {
  Color,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  WebGLRenderer,
} from "three";

/**
 * One scene holds everything from low Earth orbit out to L2.
 * Distances are in Earth radii, and space stays fixed while Earth turns inside it.
 * Returns a function that tears the scene down.
 */
export function createScene(canvas: HTMLCanvasElement): () => void {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new Scene();
  scene.background = new Color("#08090a");

  const camera = new PerspectiveCamera(45, 1, 0.01, 1000);
  camera.position.set(0, 0, 4);

  // Placeholder Earth until the textured one lands.
  const geometry = new SphereGeometry(1, 96, 64);
  const material = new MeshStandardMaterial({ color: "#8b8e94", roughness: 1 });
  scene.add(new Mesh(geometry, material));

  const sun = new DirectionalLight("#ffffff", 3);
  sun.position.set(-5, 2, 3);
  scene.add(sun);

  const resize = () => {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth === 0 || clientHeight === 0) return;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  return () => {
    observer.disconnect();
    geometry.dispose();
    material.dispose();
    renderer.dispose();
  };
}
