import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { SceneHandle } from "../scene/createScene";
import {
  eccentricAnomaly,
  eccentricity,
  layoutOrbit,
  pointOnOrbit,
  travelledPath,
  type ScreenCircle,
} from "./orbit";
import "./Loader.css";

/** Timings in milliseconds. */
export interface Pace {
  /** Shortest time the trip to apogee may take, so the definition can be read. */
  trip: number;
  /** Pause once the satellite gets there. */
  rest: number;
  /** Camera move into the globe. */
  flight: number;
}

interface LoaderProps {
  /** Share of the real loading work that has finished, 0 to 1. */
  loaded: number;
  /** Undefined until the 3D code has arrived and drawn its first frame. */
  scene: SceneHandle | undefined;
  fontReady: boolean;
  /** Whether it can't load, or is taking too long. It still carries on if the rest turns up. */
  trouble: "failed" | "slow" | undefined;
  pace: Pace;
  onDone: () => void;
}

const FADE = 350;

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** Grow in equal ratios rather than equal steps, which is how an approach looks. */
function between(from: ScreenCircle, to: ScreenCircle, t: number): ScreenCircle {
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    radius: from.radius * (to.radius / from.radius) ** t,
  };
}

export function Loader(props: LoaderProps) {
  const { scene, fontReady, trouble } = props;
  const [layout, setLayout] = useState(() => layoutOrbit(window.innerWidth, window.innerHeight));
  const [phase, setPhase] = useState<"travelling" | "arrived" | "leaving">("travelling");

  const rootRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<SVGPathElement>(null);
  const satelliteRef = useRef<SVGGElement>(null);

  // The animation loop outlives renders, so it reads the latest values from here.
  const latest = useRef({ ...props, layout });
  useLayoutEffect(() => {
    latest.current = { ...props, layout };
  });

  useEffect(() => {
    const onResize = () => setLayout(layoutOrbit(window.innerWidth, window.innerHeight));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // The loader's little Earth is the real globe, seen from far away.
  useEffect(() => {
    scene?.setView(layout.earth);
  }, [scene, layout]);

  useEffect(() => {
    const still = prefersReducedMotion();
    let frame = 0;
    let previous: number | undefined;
    let elapsed = 0;
    let progress = 0;
    let arrivedAt: number | undefined;
    let leftAt: number | undefined;

    const tick = (now: number) => {
      const { loaded, pace, onDone, ...current } = latest.current;
      // Ignore long gaps, such as a backgrounded tab, so the trip never skips ahead.
      const delta = Math.min(50, now - (previous ?? now));
      previous = now;
      if (current.fontReady) elapsed += delta;

      const target = Math.min(loaded, elapsed / pace.trip);
      progress += (target - progress) * (1 - Math.exp(-delta / 90));
      if (target === 1 && progress > 0.995) progress = 1;

      const angle = still ? Math.PI : eccentricAnomaly(progress, eccentricity(current.layout));
      const { x, y } = pointOnOrbit(current.layout, angle);
      satelliteRef.current?.setAttribute("transform", `translate(${x} ${y})`);
      trailRef.current?.setAttribute("d", travelledPath(current.layout, angle));
      rootRef.current?.setAttribute("aria-valuenow", String(Math.round(progress * 100)));

      if (progress === 1 && arrivedAt === undefined) {
        arrivedAt = now;
        setPhase("arrived");
      }
      if (arrivedAt !== undefined && leftAt === undefined) {
        if (now - arrivedAt >= pace.rest) {
          leftAt = now;
          setPhase("leaving");
        }
      }
      if (leftAt !== undefined && current.scene) {
        const t = Math.min(1, (now - leftAt) / (still ? FADE : pace.flight));
        if (!still) {
          const view = between(current.layout.earth, current.scene.restView(), easeInOut(t));
          current.scene.setView(view);
        }
        if (t === 1) {
          current.scene.setView(undefined);
          onDone();
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const { width, height, tall, a, b, earth, textScale } = layout;
  const apogee = pointOnOrbit(layout, Math.PI);

  return (
    <div
      className="loader"
      data-phase={phase}
      data-type-ready={fontReady || undefined}
      data-tall={tall || undefined}
      style={{ "--scale": textScale } as React.CSSProperties}
    >
      <div
        ref={rootRef}
        className="visually-hidden"
        role="progressbar"
        aria-label="Loading Apogee"
        aria-valuemin={0}
        aria-valuemax={100}
      />

      <svg className="orbit" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        <defs>
          <radialGradient id="loader-earth" cx="0.2" cy="0.35" r="0.75">
            <stop offset="0" stopColor="#55585d" />
            <stop offset="0.6" stopColor="#3f4145" />
            <stop offset="1" stopColor="#000" />
          </radialGradient>
        </defs>
        <ellipse
          className="path"
          cx={width / 2}
          cy={height / 2}
          rx={tall ? b : a}
          ry={tall ? a : b}
        />
        <path ref={trailRef} className="trail" />
        {!scene && <circle cx={earth.x} cy={earth.y} r={earth.radius} fill="url(#loader-earth)" />}
        <circle className="ping" cx={apogee.x} cy={apogee.y} r="5" />
        <g ref={satelliteRef}>
          <circle className="satellite" r="5" />
        </g>
      </svg>

      <div className="entry">
        <p className="word">apogee</p>
        <p className="say">
          <span className="ipa">/ˈapədʒiː/</span> <span>noun</span>
        </p>
        <ol>
          <li>
            The point in an orbit <span className="far">farthest from Earth</span>.
          </li>
          <li>The highest point of something.</li>
        </ol>
        {trouble && (
          <div className="trouble" role="alert">
            <p>
              {trouble === "failed"
                ? "The globe couldn’t load."
                : "This is taking longer than it should."}
            </p>
            <button type="button" onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
