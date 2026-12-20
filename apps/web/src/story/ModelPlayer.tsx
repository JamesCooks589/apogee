import { useEffect, useRef, useState } from "react";
import type { ModelScene } from "./modelView";
import { PlayerControls, usePlayer, type Stage } from "./Player";

/** Start loading the model when it's this close to being seen. */
const AHEAD = "800px";

interface ModelPlayerProps<T extends Stage> {
  /** Must stay the same between renders. */
  create: (canvas: HTMLCanvasElement) => Promise<ModelScene>;
  length: number;
  stages: (T & { when: string })[];
  /** Which stage some place along the slider belongs to. */
  stageAt: (place: number) => number;
  stops: number[];
  start: string;
  /** What the slider does, for screen readers. */
  label: string;
  describe: (stage: T & { when: string }) => string;
  /** Show at least this much before it's played. */
  least?: number;
}

/** A model to play through and turn round. */
export function ModelPlayer<T extends Stage>({
  create,
  length,
  stages,
  stageAt,
  stops,
  start,
  label,
  describe,
  least = 0,
}: ModelPlayerProps<T>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<ModelScene | "failed">();
  const [wanted, setWanted] = useState(false);
  const [turn, setTurn] = useState(0);
  const [size, setSize] = useState(0);
  const player = usePlayer({ length, stops });
  const { place } = player;
  const stage = stages[stageAt(place)]!;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setWanted(true);
      },
      { root: canvas.closest(".story"), rootMargin: AHEAD },
    );
    watcher.observe(canvas);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!wanted) return;
    let cancelled = false;
    let made: ModelScene | undefined;
    create(canvasRef.current!).then(
      (loaded) => {
        if (cancelled) return loaded.dispose();
        made = loaded;
        setScene(loaded);
      },
      (error: unknown) => {
        console.error(error);
        if (!cancelled) setScene("failed");
      },
    );
    return () => {
      cancelled = true;
      made?.dispose();
    };
  }, [wanted, create]);

  useEffect(() => {
    if (!scene || scene === "failed") return;
    const observer = new ResizeObserver(() => {
      scene.resize();
      setSize(canvasRef.current?.clientWidth ?? 0);
    });
    observer.observe(canvasRef.current!);
    return () => observer.disconnect();
  }, [scene]);

  useEffect(() => {
    if (scene && scene !== "failed" && size) scene.draw(Math.max(place, least), turn);
  }, [scene, size, place, turn, least]);

  return (
    <figure className="player model-player">
      <div className="model-view">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={describe(stage)}
          onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              const moved = (event.movementX / event.currentTarget.clientWidth) * 4;
              setTurn((from) => from - moved);
            }
          }}
        />
        <span className="player-readout" aria-hidden="true">
          {stage.when}
        </span>
        {!scene && <p className="model-wait">Loading the model…</p>}
        {scene === "failed" && <p className="model-wait">The model couldn’t load.</p>}
      </div>
      <PlayerControls player={player} start={start} label={label} stages={stages} stage={stage} />
    </figure>
  );
}
