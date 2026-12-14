import { useCallback, useEffect, useRef, useState } from "react";
import { Loader, type Pace } from "./loader/Loader";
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

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<SceneHandle>();
  const [fontReady, setFontReady] = useState(false);
  const [failed, setFailed] = useState(false);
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
        handle = createScene(canvasRef.current);
        setScene(handle);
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

  return (
    <>
      <main>
        <h1 className="visually-hidden">Apogee</h1>
        {/* Hidden until the scene is drawn, so the loader can show its stand-in Earth. */}
        <canvas
          ref={canvasRef}
          className="scene"
          data-ready={scene ? true : undefined}
          aria-label="3D view of Earth"
          role="img"
        />
      </main>
      {loading && (
        <Loader
          loaded={(Number(fontReady) + Number(scene !== undefined)) / 2}
          scene={scene}
          fontReady={fontReady}
          failed={failed}
          pace={pace}
          onDone={onDone}
        />
      )}
    </>
  );
}
