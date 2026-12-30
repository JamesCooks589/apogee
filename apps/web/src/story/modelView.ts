import {
  Matrix4,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Vector3Like,
} from "three";
import { METRE } from "../deepspace/approach";
import { loadCraftModel, type CraftModel } from "../deepspace/loadCraftModel";

/** A model that changes as it's played through. */
export interface ModelScene {
  /** place is how far through it is, from 0 to 1, and turn is how far it's been dragged round. */
  draw: (place: number, turn: number) => void;
  resize: () => void;
  dispose: () => void;
}

export interface ModelView extends Omit<ModelScene, "draw"> {
  model: CraftModel;
  /** What's drawn, for anything to show beside the model. */
  scene: Scene;
  /** Draws it with this much of it in view, in metres, from one side and then turned round. */
  show: (centre: Vector3Like, radius: number, angle: number) => void;
}

const UP = new Vector3(0, 1, 0);
const ORIGIN = new Vector3();
const AXES = new Matrix4();

/** Loads a model into a canvas of its own. from is the side it's seen from, and sun where it's lit from. */
export async function openModel(
  canvas: HTMLCanvasElement,
  file: string,
  from: Vector3,
  sun: Vector3,
): Promise<ModelView> {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.outputColorSpace = SRGBColorSpace;
  const url = `${import.meta.env.BASE_URL}models/${file}`;
  const model = await loadCraftModel(url, renderer).catch((error: unknown) => {
    renderer.dispose();
    throw error;
  });
  const scene = new Scene();
  scene.add(model.object);
  const camera = new PerspectiveCamera(28, 1, METRE, 1000 * METRE);
  const middle = new Vector3();
  model.place(ORIGIN, AXES, sun);

  const resize = () => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
  };
  resize();

  return {
    model,
    scene,
    show: (centre, radius, angle) => {
      const distance = radius / Math.sin(((camera.fov / 2) * Math.PI) / 180);
      middle.copy(centre).multiplyScalar(METRE);
      camera.position
        .copy(from)
        .applyAxisAngle(UP, angle)
        .multiplyScalar((distance / Math.min(1, camera.aspect)) * METRE)
        .add(middle);
      camera.lookAt(middle);
      // The light comes round with the view, so no side of it is ever in the dark.
      model.place(ORIGIN, AXES, sun.clone().applyAxisAngle(UP, angle));
      renderer.render(scene, camera);
    },
    resize,
    dispose: () => {
      model.dispose();
      renderer.dispose();
    },
  };
}
