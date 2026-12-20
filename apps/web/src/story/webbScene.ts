import { Vector3, type Object3D } from "three";
import { openModel, type ModelScene } from "./modelView";
import { stepAt, steps, unfoldedAt } from "./webbStages";

/** From in front and to one side, where the mirror shows. */
const VIEW = new Vector3(0.78, 0.34, 0.95).normalize();
const SUN = new Vector3(0.55, 0.6, 0.9).normalize();

const RADIANS = Math.PI / 180;
/** How far the frames tip up to stand either side of the telescope. */
const FORE_UP = -80 * RADIANS;
const AFT_UP = 70 * RADIANS;
/** The panels start flat against the body, folded back and forth. */
const PANEL_UP = 72 * RADIANS;
const PANEL_FOLD = 176 * RADIANS;
const FLAP_FOLD = -150 * RADIANS;
const TRIPOD_UP = -66 * RADIANS;
const WING_BACK = 100 * RADIANS;
/** How far the tower lifts the telescope, in metres. */
const LIFT = 1.22;
const SHADE_FOLD = 85 * RADIANS;
/** How much of its width the sunshield has when it's packed on its frames. */
const PACKED = 0.16;
/** How far apart the layers are in the middle, and packed together. */
const APART = 0.26;
const TOGETHER = 0.03;
/** Where the shield's side arms end. */
const TIP = 5.5;

/** What's in view after each step: the height of its middle, and how far round that, in metres. */
const frames = steps.map(({ moves }, index) => {
  const isDown = index >= steps.findIndex((step) => "fore" in step.moves);
  const isOut = index >= steps.findIndex((step) => "left" in step.moves);
  if (isOut) return { middle: 1.1, radius: 9 };
  if (isDown) return { middle: 0.9, radius: 8.6 };
  return "panels" in moves ? { middle: 2, radius: 6.4 } : { middle: 2.2, radius: 5.8 };
});

const X = new Vector3(1, 0, 0);
const DOWN = new Vector3(0, -1, 0);

export async function createWebbScene(canvas: HTMLCanvasElement): Promise<ModelScene> {
  const { model, show, resize, dispose } = await openModel(canvas, "webb-parts.glb", VIEW, SUN);
  const part = (name: string): Object3D => {
    const found = model.part(name);
    if (!found) throw new Error(`Webb has no ${name}`);
    return found;
  };
  const panels = [1, 2, 3, 4, 5].map((panel) => part(`panel-${panel}`));
  const telescope = part("telescope");
  const [fore, aft, flap] = [part("pallet-fore"), part("pallet-aft"), part("flap")];
  const [left, right] = [part("tip-left"), part("tip-right")];
  const [leftWing, rightWing] = [part("wing-left"), part("wing-right")];
  const [leftFin, rightFin] = [part("fin-left"), part("fin-right")];
  const [leftShade, rightShade] = [part("shade-left"), part("shade-right")];
  const tripod = part("tripod");
  const [near, far] = [part("strut-near"), part("strut-far")];
  const layers = [1, 2, 3, 4, 5].flatMap((layer) =>
    (["fore", "middle", "aft"] as const).map((where) => {
      const object = part(`layer-${layer}-${where}`);
      return { object, where, layer, home: object.position.clone() };
    }),
  );

  // The long strut bends in the middle, and both halves are found from where its ends are.
  const top = near.position.clone();
  const mirror = far.position.clone();
  const half = top.distanceTo(mirror) / 2;
  const straight = Math.atan2(mirror.z - top.z, mirror.y - top.y);
  const [end, elbow, middle] = [new Vector3(), new Vector3(), new Vector3()];
  const flapFromAft = flap.position.clone().sub(aft.position);

  const centre = new Vector3();
  const draw = (place: number, turn: number) => {
    const is = unfoldedAt(place);

    panels.forEach((panel, index) => {
      const way = index % 2 ? -1 : 1;
      panel.rotation.x = (1 - is.panels) * (index ? way * PANEL_FOLD : PANEL_UP);
    });
    leftShade.rotation.z = -(1 - is.panels) * SHADE_FOLD;
    rightShade.rotation.z = (1 - is.panels) * SHADE_FOLD;
    const tipped = { fore: (1 - is.fore) * FORE_UP, middle: 0, aft: (1 - is.aft) * AFT_UP };
    fore.rotation.x = tipped.fore;
    aft.rotation.x = tipped.aft;
    flap.position.copy(flapFromAft).applyAxisAngle(X, tipped.aft).add(aft.position);
    flap.rotation.x = tipped.aft + (1 - is.flap) * FLAP_FOLD;

    const width = PACKED + (1 - PACKED) * ((is.left + is.right) / 2);
    left.position.x = -(1 - is.left) * (1 - PACKED) * TIP;
    right.position.x = (1 - is.right) * (1 - PACKED) * TIP;
    for (const { object, where, layer, home } of layers) {
      // The ones furthest from the Sun go first, so they never pass through each other.
      const apart = Math.min(1, Math.max(0, is.layers * 2 - (5 - layer) / 4));
      const down = (layer - 1) * (APART - TOGETHER) * (1 - apart);
      object.position.set(0, -down, 0).applyAxisAngle(X, tipped[where]).add(home);
      object.rotation.x = tipped[where];
      object.scale.x = width;
    }

    telescope.position.y = (is.tower - 1) * LIFT;
    leftWing.rotation.y = (1 - is.leftWing) * WING_BACK;
    rightWing.rotation.y = -(1 - is.rightWing) * WING_BACK;
    // These are behind the wings, and have to be out of their way.
    leftFin.scale.x = Math.max(0.01, is.leftWing);
    rightFin.scale.x = Math.max(0.01, is.rightWing);

    tripod.rotation.x = (1 - is.tripod) * TRIPOD_UP;
    end.copy(mirror).sub(tripod.position).applyAxisAngle(X, tripod.rotation.x).add(tripod.position);
    const apart = Math.min(top.distanceTo(end), half * 2);
    // Packed away, it hangs in front of the mirror. Opening out, it bends that way too.
    elbow
      .set(0, top.z - end.z, end.y - top.y)
      .normalize()
      .lerp(DOWN, 1 - Math.min(1, is.tripod * 4))
      .setLength(Math.sqrt(half ** 2 - (apart / 2) ** 2))
      .add(middle.addVectors(top, end).multiplyScalar(0.5));
    far.position.copy(end);
    for (const [strut, from, to] of [
      [near, top, elbow],
      [far, elbow, end],
    ] as const) {
      strut.rotation.x = Math.atan2(to.z - from.z, to.y - from.y) - straight;
      strut.scale.setScalar(from.distanceTo(to) / half);
    }

    const { index, progress } = stepAt(place);
    const before = frames[Math.max(0, index - 1)]!;
    const after = frames[index]!;
    const held = Math.min(1, progress / 0.6);
    const step = held * held * (3 - 2 * held);
    centre.set(0, before.middle + (after.middle - before.middle) * step, 0);
    const radius = before.radius + (after.radius - before.radius) * step;
    show(centre, radius, turn + (place - 1) * 0.5);
  };

  return { draw, resize, dispose };
}
