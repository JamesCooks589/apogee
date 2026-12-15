import { useEffect, useRef } from "react";
import type { Landmark } from "./deepspace/createDeepSpace";
import type { SceneHandle } from "./scene/createScene";
import "./Landmarks.css";

interface Spot {
  x: number;
  y: number;
}

/** Room a name needs beside its dot, as well as its own width, in CSS pixels. */
const GAP = 22;

/** Names for what's out past the satellites: the Moon, L2 and its telescopes. */
export function Landmarks({ scene, landmarks }: { scene: SceneHandle; landmarks: Landmark[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const spots = new Map<Landmark, Spot>();
    const stops = landmarks.map((landmark, index) => {
      const label = ref.current!.children[index] as HTMLElement;
      const name = label.lastElementChild as HTMLElement;
      const distance = name.querySelector(".distance");
      let width = 0;

      /** Whether something else is where the name would go, to one side of its dot. */
      const isBlocked = ({ x, y }: Spot, side: 1 | -1) => {
        const end = x + side * (width + GAP);
        if (end < 0 || end > window.innerWidth) return true;
        return [...spots].some(([other, spot]) => {
          const across = (spot.x - x) * side;
          const down = spot.y - y;
          return other !== landmark && across > 0 && across < width + GAP && Math.abs(down) < 28;
        });
      };

      // Moved directly rather than through React, because this runs on every frame.
      return scene.followLandmark(landmark.id, (spot) => {
        label.hidden = spot === undefined;
        if (!spot) {
          spots.delete(landmark);
          return;
        }
        spots.set(landmark, spot);
        label.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
        label.style.opacity = String(spot.strength);
        const text = distanceText(spot.distance);
        if (distance && distance.textContent !== text) {
          distance.textContent = text;
          width = 0;
        }
        // Measuring makes the browser work out its layout, so only when the text has changed.
        width ||= name.offsetWidth;
        if (landmark.empty) return;
        label.classList.toggle("flipped", isBlocked(spot, 1) && !isBlocked(spot, -1));
      });
    });
    return () => stops.forEach((stop) => stop());
  }, [scene, landmarks]);

  return (
    <div ref={ref} aria-hidden="true">
      {landmarks.map(({ id, name, empty }) => (
        <div
          key={id}
          className={`landmark${typeof id === "number" && id < 0 ? " spacecraft" : ""}${empty ? " empty" : ""}`}
          hidden
        >
          <span className="spot" />
          <span className="landmark-name">
            {name}
            {id !== "earth" && !empty && <span className="distance" />}
          </span>
        </div>
      ))}
    </div>
  );
}

/** "1.66 million km", or "382,000 km" for nearer things. */
function distanceText(km: number): string {
  if (km >= 1_000_000) return `${(km / 1_000_000).toFixed(2)} million km`;
  return `${(Math.round(km / 1000) * 1000).toLocaleString("en")} km`;
}
