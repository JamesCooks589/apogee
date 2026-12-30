import { useEffect, useRef, useState } from "react";
import { Box3, Vector3 } from "three";
import { METRE } from "../deepspace/approach";
import { openModel, type ModelView } from "../story/modelView";
import { compareWith, type Comparison } from "./compare";
import type { HangarModel } from "./hangarModels";

const VIEW = new Vector3(0.62, 0.42, 0.95).normalize();
const SUN = new Vector3(0.5, 0.8, 0.75).normalize();
/** How much of its size to fit in, leaving room as it turns. */
const FRAME = 0.72;
/** Radians a second, when it turns on its own. */
const SPIN = 0.15;

/** How quickly the view eases out to fit what it's compared with, each second. */
const EASE = 4;

/** Where to look and how much to fit in, in metres. */
interface Framing {
  centre: Vector3;
  radius: number;
}

interface Fitted {
  view: ModelView;
  alone: Framing;
  compared: Framing;
  comparison: Comparison;
}

interface HangarViewProps {
  model: HangarModel;
  /** For pictures of it: no turning, no words. */
  still?: boolean;
  onReady?: () => void;
}

const framingOf = (box: Box3, zoom = 1): Framing => ({
  centre: box.getCenter(new Vector3()),
  radius: ((box.getSize(new Vector3()).length() / 2) * FRAME) / zoom,
});

/** One model, turning slowly, that can be dragged round. Give it a key, so each gets its own. */
export function HangarView({ model, still, onReady }: HangarViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // The model and what it's compared with, which change as it's drawn, so not kept as state.
  const fitted = useRef<Fitted>(undefined);
  /** Once it's loaded, what it's compared with in words. */
  const [loaded, setLoaded] = useState<{ caption: string } | "failed">();
  const [comparing, setComparing] = useState(false);
  const angle = useRef(0);
  const dragging = useRef(false);
  /** Draws it as it is now, for anything that changes it between frames. */
  const redraw = useRef<() => void>(undefined);
  /** Where the view has got to, kept between changes so it eases on from there. */
  const framing = useRef<Framing>(undefined);

  useEffect(() => {
    let cancelled = false;
    let made: Fitted | undefined;
    openModel(canvasRef.current!, model.file.replace(/^models\//, ""), VIEW, SUN).then(
      (view) => {
        if (cancelled) return view.dispose();
        // Its size in metres, to frame all of it.
        view.model.object.updateMatrixWorld(true);
        const box = new Box3().setFromObject(view.model.object);
        box.min.divideScalar(METRE);
        box.max.divideScalar(METRE);
        const comparison = compareWith(box);
        const both = box.clone().union(new Box3().setFromObject(comparison.group));
        comparison.group.scale.setScalar(METRE);
        comparison.group.position.multiplyScalar(METRE);
        comparison.group.visible = false;
        view.scene.add(comparison.group);
        made = { view, alone: framingOf(box, model.zoom), compared: framingOf(both), comparison };
        fitted.current = made;
        setLoaded({ caption: comparison.caption });
      },
      (error: unknown) => {
        console.error(error);
        if (!cancelled) setLoaded("failed");
      },
    );
    return () => {
      cancelled = true;
      made?.comparison.dispose();
      made?.view.dispose();
      fitted.current = undefined;
    };
  }, [model.file, model.zoom]);

  useEffect(() => {
    if (!fitted.current) return;
    const { view, alone, compared, comparison } = fitted.current;
    comparison.group.visible = comparing;
    const target = comparing ? compared : alone;
    framing.current ??= { centre: target.centre.clone(), radius: target.radius };
    const now = framing.current;
    const draw = () => view.show(now.centre, now.radius, angle.current);
    redraw.current = draw;
    const observer = new ResizeObserver(() => {
      view.resize();
      draw();
    });
    observer.observe(canvasRef.current!);
    draw();
    onReady?.();

    const holdStill = still || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (holdStill) {
      now.centre.copy(target.centre);
      now.radius = target.radius;
      draw();
      return () => observer.disconnect();
    }
    let frame = 0;
    let last = performance.now();
    const tick = (time: number) => {
      const seconds = (time - last) / 1000;
      last = time;
      if (!dragging.current) angle.current += seconds * SPIN;
      const step = Math.min(1, seconds * EASE);
      now.centre.lerp(target.centre, step);
      now.radius += (target.radius - now.radius) * step;
      draw();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [loaded, comparing, still, onReady]);

  return (
    <figure className="hangar-view">
      <div className="hangar-canvas">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`A 3D model of ${model.name}. Drag to turn it round.`}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            dragging.current = true;
          }}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          onPointerMove={(event) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            angle.current -= (event.movementX / event.currentTarget.clientWidth) * 4;
            redraw.current?.();
          }}
        />
        {!still && !loaded && (
          <>
            {/* Its picture, while the model downloads or if it never can. */}
            <img
              className="hangar-stand-in"
              src={`${import.meta.env.BASE_URL}models/thumbs/${model.slug}.webp`}
              alt=""
              width={480}
              height={360}
            />
            <p className="hangar-wait">Loading the model…</p>
          </>
        )}
        {loaded === "failed" && <p className="hangar-wait">The model couldn’t load.</p>}
        {!still && loaded && loaded !== "failed" && (
          <button
            type="button"
            className="hangar-compare"
            aria-pressed={comparing}
            onClick={() => setComparing(!comparing)}
          >
            Compare size
          </button>
        )}
      </div>
      {!still && (
        <figcaption className="hangar-scale" aria-live="polite">
          {comparing && loaded && loaded !== "failed" ? loaded.caption : "\u00a0"}
        </figcaption>
      )}
    </figure>
  );
}
