import { useEffect, useRef } from "react";
import "../Marker.css";
import type { SceneHandle } from "../scene/createScene";
import type { NamedPlace } from "./usePlace";

/** A pin that stays on a place as the Earth turns. */
export function PlaceMark({ scene, place }: { scene: SceneHandle; place: NamedPlace }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      // Moved directly rather than through React, because this runs on every frame.
      scene.followPlace(place, (spot) => {
        const mark = ref.current;
        if (!mark) return;
        mark.hidden = spot === undefined || spot.behind;
        if (spot) mark.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
      }),
    [scene, place],
  );
  return (
    <div ref={ref} className="marker place-mark" aria-hidden="true" hidden>
      <span className="ring" />
      <span className="label">{place.name}</span>
    </div>
  );
}
