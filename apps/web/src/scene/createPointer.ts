/** How far from a satellite you can point and still get it, in CSS pixels. Fingers need more. */
const MOUSE_REACH = 12;
const TOUCH_REACH = 26;

/** A press that moves further than this is a drag. */
const MOUSE_SLIP = 4;
const TOUCH_SLIP = 10;

export interface PointerSpot {
  x: number;
  y: number;
  reach: number;
}

export interface ScenePointer {
  /** Where the mouse is resting, or undefined while dragging, away or on a touch screen. */
  hovering: () => PointerSpot | undefined;
  dispose: () => void;
}

/** Tells clicks and taps apart from the drags and pinches that move the camera. */
export function createPointer(
  canvas: HTMLCanvasElement,
  onPress: (spot: PointerSpot) => void,
): ScenePointer {
  const down = new Set<number>();
  let press: { x: number; y: number } | undefined;
  let hover: PointerSpot | undefined;

  const spot = (event: PointerEvent): PointerSpot => {
    const { left, top } = canvas.getBoundingClientRect();
    const reach = event.pointerType === "touch" ? TOUCH_REACH : MOUSE_REACH;
    return { x: event.clientX - left, y: event.clientY - top, reach };
  };

  const onDown = (event: PointerEvent) => {
    down.add(event.pointerId);
    // A second finger makes it a pinch.
    const single = down.size === 1 && event.button === 0;
    press = single ? { x: event.clientX, y: event.clientY } : undefined;
  };
  const onMove = (event: PointerEvent) => {
    if (press) {
      const slip = event.pointerType === "touch" ? TOUCH_SLIP : MOUSE_SLIP;
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > slip) press = undefined;
    }
    const dragging = down.size > 0 && !press;
    hover = event.pointerType === "touch" || dragging ? undefined : spot(event);
  };
  const onUp = (event: PointerEvent) => {
    down.delete(event.pointerId);
    if (press) onPress(spot(event));
    press = undefined;
    if (event.pointerType !== "touch") hover = spot(event);
  };
  const onCancel = (event: PointerEvent) => {
    down.delete(event.pointerId);
    press = undefined;
    hover = undefined;
  };
  const onLeave = () => (hover = undefined);

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onCancel);
  canvas.addEventListener("pointerleave", onLeave);

  return {
    hovering: () => hover,
    dispose: () => {
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      canvas.removeEventListener("pointerleave", onLeave);
    },
  };
}
