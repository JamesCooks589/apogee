import { useEffect, useRef } from "react";
import { isSite, slugOf, type Landmark } from "./deepspace/createDeepSpace";
import { placeNames, type Box, type Label, type Side } from "./deepspace/labels";
import { MOON } from "./deepspace/positions";
import type { SceneHandle } from "./scene/createScene";
import "./Landmarks.css";

interface LandmarksProps {
  scene: SceneHandle;
  landmarks: Landmark[];
  /** The spacecraft that's selected. */
  selected: number | undefined;
  onChoose: (craft: number) => void;
  /** The landing site that's chosen, if one is. */
  site: string | undefined;
  onSite: (slug: string) => void;
}

interface Item {
  landmark: Landmark;
  element: HTMLElement;
  name: HTMLElement;
  /** The size of its name, once measured. */
  width: number;
  height: number;
  side: Side | undefined;
}

/** Everything drawn over the scene that names should keep out of, and how often to look for it. */
const COVERS = ".search, .view-buttons, .filters, .orbit-key, .time, .deep-space, .caption, .info";
const LOOK_EVERY = 250;

/** Whether a dot would be under, or touching, something drawn over the scene. */
const isCovered = (x: number, y: number, covers: Box[]) =>
  covers.some(
    ({ left, top, right, bottom }) =>
      x > left - 14 && x < right + 14 && y > top - 14 && y < bottom + 14,
  );

/** The one nearest a point on the page. Dots can be so close that the wrong one is on top. */
function nearest(items: HTMLElement[], x: number, y: number): HTMLElement | undefined {
  const distance = (item: HTMLElement) => {
    const { left, top } = item.getBoundingClientRect();
    return Math.hypot(left - x, top - y);
  };
  return items.toSorted((a, b) => distance(a) - distance(b))[0];
}

/** A place rather than a thing. */
const isEmpty = (id: Landmark["id"]) => id !== "earth" && id !== MOON;

/** Names for what's out past the satellites: the Moon, L1, L2 and the spacecraft there. */
export function Landmarks({ scene, landmarks, selected, onChoose, site, onSite }: LandmarksProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const items = landmarks.map((landmark, index): Item => {
      const element = ref.current!.children[index] as HTMLElement;
      const name = element.querySelector<HTMLElement>(".landmark-name")!;
      return { landmark, element, name, width: 0, height: 0, side: undefined };
    });
    // The selected one gets the best place for its name, then the other spacecraft.
    const rank = ({ id, craft }: Landmark) =>
      id === selected || id === `site:${site}` ? 0 : craft ? 1 : isSite(id) ? 3 : 2;
    items.sort((a, b) => rank(a.landmark) - rank(b.landmark));

    let covered: Box[] = [];
    let lookedAt = -Infinity;

    // Moved directly rather than through React, because this runs on every frame.
    return scene.followLandmarks((locate) => {
      const now = performance.now();
      if (now - lookedAt > LOOK_EVERY) {
        lookedAt = now;
        covered = Array.from(document.querySelectorAll(COVERS), (cover) =>
          cover.getBoundingClientRect(),
        );
      }
      const shown: Item[] = [];
      const labels: Label[] = [];
      for (const item of items) {
        const { element, name } = item;
        const spot = locate(item.landmark.id);
        const isShown = spot !== undefined && !isCovered(spot.x, spot.y, covered);
        element.hidden = !isShown;
        if (!isShown) continue;
        element.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
        element.style.opacity = String(spot.strength);
        // Measuring makes the browser work out its layout, so only do it once.
        if (!item.width) {
          item.width = name.offsetWidth;
          item.height = name.offsetHeight;
        }
        const { width, height, side } = item;
        shown.push(item);
        labels.push({ x: spot.x, y: spot.y, width, height, side });
      }
      const sides = placeNames(labels, window.innerWidth, window.innerHeight, covered);
      shown.forEach((item, index) => {
        item.side = sides[index];
        const side = item.side ?? "none";
        if (item.element.dataset.side !== side) item.element.dataset.side = side;
      });
    });
  }, [scene, landmarks, selected, site]);

  const press = (event: React.MouseEvent, id: number) => {
    const onDot = (event.target as Element).closest(".craft-dot") !== null;
    const items = Array.from(ref.current!.querySelectorAll<HTMLElement>(".craft:not([hidden])"));
    const item = onDot ? nearest(items, event.clientX, event.clientY) : undefined;
    onChoose(item ? Number(item.dataset.craft) : id);
  };

  return (
    <div ref={ref}>
      {landmarks.map(({ id, name, craft }) =>
        isSite(id) ? (
          <button
            key={id}
            type="button"
            className="landmark craft site"
            aria-pressed={slugOf(id) === site}
            aria-label={`${name} landing site`}
            hidden
            onClick={() => onSite(slugOf(id))}
            onWheel={({ nativeEvent }) =>
              document
                .querySelector("canvas")
                ?.dispatchEvent(new WheelEvent(nativeEvent.type, nativeEvent))
            }
          >
            <span className="craft-dot" />
            <span className="landmark-name">{name}</span>
          </button>
        ) : craft ? (
          <button
            key={id}
            type="button"
            className={id === MOON ? "landmark craft world" : "landmark craft"}
            aria-pressed={id === selected}
            hidden
            data-craft={id}
            onClick={(event) => press(event, id as number)}
            // Otherwise scrolling with the mouse over a name wouldn't zoom.
            onWheel={({ nativeEvent }) =>
              document
                .querySelector("canvas")
                ?.dispatchEvent(new WheelEvent(nativeEvent.type, nativeEvent))
            }
          >
            <span className="craft-dot" />
            <span className="landmark-name">{name}</span>
          </button>
        ) : (
          <div
            key={id}
            className={isEmpty(id) ? "landmark empty" : "landmark"}
            aria-hidden="true"
            hidden
          >
            {(id === "l1" || id === "l2") && <span className="cross" />}
            <span className="landmark-name">{name}</span>
          </div>
        ),
      )}
    </div>
  );
}
