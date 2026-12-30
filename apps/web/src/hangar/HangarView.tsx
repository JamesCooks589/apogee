import { useEffect, useRef, useState } from "react";
import { Box3, Vector3 } from "three";
import { METRE } from "../deepspace/approach";
import { openModel, type ModelView } from "../story/modelView";
import type { HangarModel } from "./hangarModels";

const VIEW = new Vector3(0.62, 0.42, 0.95).normalize();
const SUN = new Vector3(0.5, 0.8, 0.75).normalize();
/** How much of its size to fit in, leaving room as it turns. */
const FRAME = 0.72;
/** Radians a second, when it turns on its own. */
const SPIN = 0.15;

interface Fitted {
  view: ModelView;
  centre: Vector3;
  radius: number;
}

interface HangarViewProps {
  model: HangarModel;
  /** For pictures of it: no turning, no words. */
  still?: boolean;
  onReady?: () => void;
}

/** One model, turning slowly, that can be dragged round. Give it a key, so each gets its own. */
export function HangarView({ model, still, onReady }: HangarViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fitted, setFitted] = useState<Fitted | "failed">();
  const angle = useRef(0);
  const dragging = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let made: ModelView | undefined;
    openModel(canvasRef.current!, model.file.replace(/^models\//, ""), VIEW, SUN).then(
      (view) => {
        if (cancelled) return view.dispose();
        made = view;
        // Its size in metres, to frame all of it.
        view.model.object.updateMatrixWorld(true);
        const box = new Box3().setFromObject(view.model.object);
        box.min.divideScalar(METRE);
        box.max.divideScalar(METRE);
        const centre = box.getCenter(new Vector3());
        const radius = box.getSize(new Vector3()).length() / 2;
        setFitted({ view, centre, radius });
      },
      (error: unknown) => {
        console.error(error);
        if (!cancelled) setFitted("failed");
      },
    );
    return () => {
      cancelled = true;
      made?.dispose();
    };
  }, [model.file]);

  useEffect(() => {
    if (!fitted || fitted === "failed") return;
    const { view, centre, radius } = fitted;
    const draw = () => view.show(centre, radius * FRAME, angle.current);
    const observer = new ResizeObserver(() => {
      view.resize();
      draw();
    });
    observer.observe(canvasRef.current!);
    draw();
    onReady?.();

    const holdStill = still || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (holdStill) return () => observer.disconnect();
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      if (!dragging.current) angle.current += ((now - last) / 1000) * SPIN;
      last = now;
      draw();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [fitted, still, onReady]);

  return (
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
          if (fitted && fitted !== "failed" && still) {
            fitted.view.show(fitted.centre, fitted.radius * FRAME, angle.current);
          }
        }}
      />
      {!still && !fitted && (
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
      {fitted === "failed" && <p className="hangar-wait">The model couldn’t load.</p>}
    </div>
  );
}
