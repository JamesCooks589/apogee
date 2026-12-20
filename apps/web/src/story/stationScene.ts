import {
  Box3,
  Matrix4,
  PerspectiveCamera,
  Quaternion,
  Scene,
  Sphere,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from "three";
import { METRE } from "../deepspace/approach";
import { loadCraftModel } from "../deepspace/loadCraftModel";
import { deliveries, deliveryAt, MOVED } from "./stationStages";

export interface StationScene {
  /** place is how much has been built, from 0 to 1, and turn is how far it's been dragged round. */
  draw: (place: number, turn: number) => void;
  resize: () => void;
  dispose: () => void;
}

/** How much of each delivery's time its pieces take to arrive. */
const ARRIVING = 0.7;
/** How far out they come from, in metres. */
const AWAY = 26;
/** Looking from in front, above and to one side. */
const VIEW = new Vector3(0.62, 0.62, 0.95).normalize();
const SUN = new Vector3(0.5, 0.8, 0.75).normalize();
/** The robot arm hangs from Harmony, so until that's there it's this far back, under Destiny. */
const ARM = "SSRMS_Base";
const ARM_BACK = -3;
/** When the first wings moved to where they are now. */
const MOVING = deliveries.findIndex(({ title }) => title.startsWith("Harmony"));

const smooth = (value: number) => {
  const held = Math.min(1, Math.max(0, value));
  return held * held * (3 - 2 * held);
};

interface Piece {
  object: Object3D;
  home: Vector3;
  /** Which way it comes from. */
  from: Vector3;
  delivery: number;
}

export async function createStationScene(canvas: HTMLCanvasElement): Promise<StationScene> {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.outputColorSpace = SRGBColorSpace;
  const model = await loadCraftModel(
    `${import.meta.env.BASE_URL}models/station-parts.glb`,
    renderer,
  ).catch((error: unknown) => {
    renderer.dispose();
    throw error;
  });
  const scene = new Scene();
  scene.add(model.object);
  const camera = new PerspectiveCamera(28, 1, 1 * METRE, 1000 * METRE);

  model.place(new Vector3(), new Matrix4(), SUN);
  // In metres, where the pieces are measured and moved.
  const boxOf = (object: Object3D) => {
    const box = new Box3();
    const toParent = new Matrix4();
    object.updateWorldMatrix(true, true);
    const back = object.parent!.matrixWorld.clone().invert();
    object.traverse((part) => {
      const { geometry } = part as {
        geometry?: { boundingBox: Box3 | null; computeBoundingBox: () => void };
      };
      if (!geometry) return;
      geometry.computeBoundingBox();
      box.union(
        geometry
          .boundingBox!.clone()
          .applyMatrix4(toParent.multiplyMatrices(back, part.matrixWorld)),
      );
    });
    return box;
  };

  const middle = new Vector3(0, -4, 0);
  const pieces = new Map<string, Piece>();
  const boxes = new Map<string, Box3>();
  deliveries.forEach(({ parts }, delivery) => {
    for (const name of parts) {
      const object = model.part(name);
      if (!object) throw new Error(`The station has no ${name}`);
      const box = boxOf(object);
      boxes.set(name, box);
      const from = box.getCenter(new Vector3()).sub(middle);
      pieces.set(name, { object, home: object.position.clone(), from: from.normalize(), delivery });
    }
  });

  // The first wings stood on the mast, with their inner end down and reaching out to the sides.
  const wings = pieces.get(MOVED)!;
  const upright = new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(0, 0, 1), new Vector3(1, 0, 0)),
  );
  const mast = boxes.get("Z1")!;
  const inner = boxes.get(MOVED)!.min.x - wings.home.x;
  const onTop = mast.getCenter(new Vector3()).setY(mast.max.y - inner);
  const turned = new Box3();
  wings.object.position.copy(onTop);
  wings.object.quaternion.copy(upright);
  turned.copy(boxOf(wings.object));

  /** What has to fit in view after each delivery. */
  const frames = deliveries.map((_, index) => {
    const all = new Box3();
    for (const [name, { delivery }] of pieces) {
      if (delivery > index) continue;
      all.union(name === MOVED && index < MOVING ? turned : boxes.get(name)!);
    }
    return all.getBoundingSphere(new Sphere());
  });

  const centre = new Vector3();
  const up = new Vector3(0, 1, 0);

  const draw = (place: number, turn: number) => {
    const { index, progress } = deliveryAt(place);
    const arrived = smooth(progress / ARRIVING);
    const moved = index < MOVING ? 0 : index > MOVING ? 1 : smooth((progress - 0.1) / 0.8);
    for (const [name, { object, home, from, delivery }] of pieces) {
      object.visible = delivery < index || (delivery === index && arrived > 0.01);
      const left = delivery === index ? 1 - arrived : 0;
      if (name === MOVED) {
        object.position.lerpVectors(onTop, home, moved);
        // Over the top of everything else on the way.
        object.position.y += Math.sin(moved * Math.PI) * 14 + left * AWAY;
        object.quaternion.slerpQuaternions(upright, new Quaternion(), moved);
      } else {
        object.position.copy(home).addScaledVector(from, left * AWAY);
        if (name === ARM) object.position.z += (1 - moved) * ARM_BACK;
      }
      object.scale.setScalar(0.4 + 0.6 * (1 - left));
    }

    // Steps back as it grows, starting before the next piece gets there.
    const before = frames[Math.max(0, index - 1)]!;
    const after = frames[index]!;
    const step = smooth(progress / 0.5);
    centre.lerpVectors(before.center, after.center, step).multiplyScalar(METRE);
    const radius = before.radius * (after.radius / before.radius) ** step;
    const distance = (radius * 0.8) / Math.sin(((camera.fov / 2) * Math.PI) / 180);
    const angle = turn + (place - 0.5) * 0.7;
    camera.position
      .copy(VIEW)
      .applyAxisAngle(up, angle)
      .multiplyScalar((distance / Math.min(1, camera.aspect)) * METRE)
      .add(centre);
    camera.lookAt(centre);
    // The light comes round with the view, so no side of it is ever in the dark.
    model.place(new Vector3(), new Matrix4(), SUN.clone().applyAxisAngle(up, angle));
    renderer.render(scene, camera);
  };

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
    draw,
    resize,
    dispose: () => {
      model.dispose();
      renderer.dispose();
    },
  };
}
