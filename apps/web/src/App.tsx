import { useCallback, useEffect, useRef, useState } from "react";
import { Loader, type Pace } from "./loader/Loader";
import type { SatelliteInfo } from "./satellites/createSatellites";
import { createClock } from "./scene/clock";
import type { SceneHandle } from "./scene/createScene";

const FIRST_VISIT: Pace = { trip: 3000, rest: 700, flight: 1900 };
const RETURN_VISIT: Pace = { trip: 800, rest: 200, flight: 1100 };
const FONT_PATIENCE = 1500;
const VISITED_KEY = "apogee:visited";

function hasVisited(): boolean {
  try {
    return localStorage.getItem(VISITED_KEY) !== null;
  } catch {
    return false; // storage blocked: treat as a first visit
  }
}

function markVisited() {
  try {
    localStorage.setItem(VISITED_KEY, "1");
  } catch {
    // storage blocked: the full loader simply plays again next time
  }
}

/** Resolves when the typeface is in, or after a short wait: a slow font must never block the page. */
function loadFont(): Promise<unknown> {
  const font = document.fonts.load('16px "Archivo Variable"').catch(() => undefined);
  const patience = new Promise((resolve) => setTimeout(resolve, FONT_PATIENCE));
  return Promise.race([font, patience]);
}

/** For development: ?speed=100 runs time at 100x, until there are proper time controls. */
function speedFromUrl(): number {
  const speed = Number(new URLSearchParams(window.location.search).get("speed"));
  return speed > 0 ? Math.min(speed, 1000) : 1;
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<SceneHandle>();
  const [fontReady, setFontReady] = useState(false);
  const [failed, setFailed] = useState(false);
  // Null means they failed to load. The globe still works without them.
  const [satellites, setSatellites] = useState<SatelliteInfo | null>();
  const [loading, setLoading] = useState(true);
  const [pace] = useState(() => (hasVisited() ? RETURN_VISIT : FIRST_VISIT));

  useEffect(() => {
    let cancelled = false;
    let handle: SceneHandle | undefined;

    void loadFont().then(() => {
      if (!cancelled) setFontReady(true);
    });

    // Three.js is most of the download, so it arrives behind the loader.
    import("./scene/createScene")
      .then(({ createScene }) => {
        if (cancelled || !canvasRef.current) return;
        handle = createScene(canvasRef.current, createClock(speedFromUrl()));
        setScene(handle);
        return handle.satellitesReady.then(
          (info) => {
            if (!cancelled) setSatellites(info);
          },
          (error: unknown) => {
            console.error(error);
            if (!cancelled) setSatellites(null);
          },
        );
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      handle?.dispose();
    };
  }, []);

  const onDone = useCallback(() => {
    markVisited();
    setLoading(false);
  }, []);

  const steps = [fontReady, scene !== undefined, satellites !== undefined];
  const loaded = steps.filter(Boolean).length / steps.length;

  return (
    <>
      <main>
        <h1 className="visually-hidden">Apogee</h1>
        {/* Hidden until the scene is drawn, so the loader can show its stand-in Earth. */}
        <canvas
          ref={canvasRef}
          className="scene"
          data-ready={scene ? true : undefined}
          aria-label="Earth and its satellites. Arrow keys turn the view, plus and minus zoom."
          role="application"
          tabIndex={0}
        />
      </main>
      {loading && (
        <Loader
          loaded={loaded}
          scene={scene}
          fontReady={fontReady}
          failed={failed}
          pace={pace}
          onDone={onDone}
        />
      )}
      {!loading && satellites && (
        <p className="caption">
          <span>{satellites.count.toLocaleString("en")} active satellites</span>
          <span>Orbits from CelesTrak, {dateFormat.format(new Date(satellites.fetchedAt))}</span>
        </p>
      )}
      {!loading && satellites === null && (
        <p className="caption" role="alert">
          The satellites couldn’t load. Refresh the page to try again.
        </p>
      )}
    </>
  );
}
