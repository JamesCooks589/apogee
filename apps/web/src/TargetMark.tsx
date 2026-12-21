import { useEffect, useRef } from "react";
import type { SceneHandle } from "./scene/createScene";
import "./TargetMark.css";

/** Marks the spot in the sky a telescope seen up close is looking at, when that's in view. */
export function TargetMark({ scene, name }: { scene: SceneHandle; name: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      // Moved directly rather than through React, because this runs on every frame.
      scene.followTarget((spot) => {
        const mark = ref.current;
        if (!mark) return;
        mark.hidden = spot === undefined;
        if (spot) mark.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
      }),
    [scene],
  );
  return (
    <div ref={ref} className="target-mark" aria-hidden="true" hidden>
      <svg viewBox="-18 -18 36 36" width="36" height="36">
        <path d="M-16-8v-8h8M8-16h8v8M16 8v8H8M-8 16h-8V8" />
      </svg>
      <span>{name}</span>
    </div>
  );
}
