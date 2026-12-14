import { useEffect, useRef, useState } from "react";
import type { SceneHandle } from "./scene/createScene";
import "./Marker.css";

interface MarkerProps {
  scene: SceneHandle;
  /** Which satellite to follow. */
  satellite: number;
  name: string;
  selected?: boolean;
}

/** A ring and name that stay on a satellite as it moves. Give it a key, so it starts fresh. */
export function Marker({ scene, satellite, name, selected = false }: MarkerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [others] = useState(() => scene.companions(satellite).length);

  useEffect(
    () =>
      // Moved directly rather than through React, because this runs on every frame.
      scene.follow(satellite, (spot) => {
        const marker = ref.current;
        if (!marker) return;
        marker.hidden = spot === undefined;
        if (!spot) return;
        marker.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
        marker.classList.toggle("behind", spot.behind);
        const label = marker.lastElementChild as HTMLElement;
        marker.classList.toggle("flipped", spot.x + label.offsetWidth + 24 > window.innerWidth);
      }),
    [scene, satellite],
  );

  return (
    <div ref={ref} className={selected ? "marker selected" : "marker"} aria-hidden="true" hidden>
      <span className="ring" />
      <span className="label">
        {name}
        {others > 0 && ` +${others}`}
      </span>
    </div>
  );
}
