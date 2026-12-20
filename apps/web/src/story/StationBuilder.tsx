import { useEffect, useRef, useState } from "react";
import { PlayerControls, usePlayer } from "./Player";
import type { StationScene } from "./stationScene";
import { arrivals, deliveries, deliveryAt } from "./stationStages";

const LENGTH = 50_000;
/** Start loading the model when it's this close to being seen. */
const AHEAD = "800px";

/** Puts the space station together in the order it happened. */
export function StationBuilder() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [station, setStation] = useState<StationScene | "failed">();
  const [wanted, setWanted] = useState(false);
  const [turn, setTurn] = useState(0);
  const [size, setSize] = useState(0);
  const player = usePlayer({ length: LENGTH, stops: arrivals });
  const { place } = player;
  const delivery = deliveries[deliveryAt(place).index]!;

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
    let made: StationScene | undefined;
    import("./stationScene")
      .then(({ createStationScene }) => createStationScene(canvasRef.current!))
      .then(
        (scene) => {
          if (cancelled) return scene.dispose();
          made = scene;
          setStation(scene);
        },
        (error: unknown) => {
          console.error(error);
          if (!cancelled) setStation("failed");
        },
      );
    return () => {
      cancelled = true;
      made?.dispose();
    };
  }, [wanted]);

  useEffect(() => {
    if (!station || station === "failed") return;
    const observer = new ResizeObserver(() => {
      station.resize();
      setSize(canvasRef.current?.clientWidth ?? 0);
    });
    observer.observe(canvasRef.current!);
    return () => observer.disconnect();
  }, [station]);

  useEffect(() => {
    // Before it's played, there's the first piece to see rather than empty space.
    if (station && station !== "failed" && size) {
      station.draw(Math.max(place, 0.7 / deliveries.length), turn);
    }
  }, [station, size, place, turn]);

  return (
    <figure className="player station-builder">
      <div className="station-view">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`A model of the space station, as it was in ${delivery.when}.`}
          onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              const moved = (event.movementX / event.currentTarget.clientWidth) * 4;
              setTurn((from) => from - moved);
            }
          }}
        />
        <span className="player-readout" aria-hidden="true">
          {delivery.when}
        </span>
        {!station && <p className="station-wait">Loading the model…</p>}
        {station === "failed" && <p className="station-wait">The model couldn’t load.</p>}
      </div>
      <PlayerControls
        player={player}
        start="Build it"
        label="How much of the station is built"
        stages={deliveries}
        stage={delivery}
      />
    </figure>
  );
}
