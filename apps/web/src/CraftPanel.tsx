import { useEffect, useRef, useState } from "react";
import { regions, type Craft } from "./deepspace/crafts";
import type { Clock } from "./scene/clock";
import type { SceneHandle } from "./scene/createScene";
import { ShareButton } from "./ShareButton";
import { usePanelInsets } from "./usePanelInsets";
import "./InfoPanel.css";

interface CraftPanelProps {
  scene: SceneHandle;
  clock: Clock;
  craft: Craft;
  /** On phones only the top of the panel shows until it's expanded. */
  expanded: boolean;
  /** Whether the view has gone in to look at it. */
  close: boolean;
  onExpand: (expanded: boolean) => void;
  onClose: () => void;
}

const UPDATE_EVERY = 250;
const LIGHT_KM_PER_SECOND = 299_792.458;
/** On average. */
const MOON_KM = 384_400;

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });
const thousands = (km: number) => (Math.round(km / 1000) * 1000).toLocaleString("en");

function useDistance(scene: SceneHandle, craft: number): number | undefined {
  const [distance, setDistance] = useState(() => scene.craftDistance(craft));
  useEffect(() => {
    const timer = setInterval(() => setDistance(scene.craftDistance(craft)), UPDATE_EVERY);
    return () => clearInterval(timer);
  }, [scene, craft]);
  return distance;
}

/** Everything known about a spacecraft at L1 or L2. Give it a key so it starts fresh for each one. */
export function CraftPanel({
  scene,
  clock,
  craft,
  expanded,
  close,
  onExpand,
  onClose,
}: CraftPanelProps) {
  const ref = useRef<HTMLElement>(null);
  const distance = useDistance(scene, craft.id);
  usePanelInsets(ref, scene, true);
  const [model, setModel] = useState<"loading" | "failed">();
  const approach = () => {
    setModel("loading");
    scene.approach(craft.id).then(
      () => setModel(undefined),
      (error: unknown) => {
        console.error(error);
        setModel("failed");
      },
    );
  };
  const { name, fullName, region, purpose, text, launched, from, operator } = craft;

  return (
    <section ref={ref} className={expanded ? "info expanded" : "info"} aria-labelledby="info-name">
      <header>
        <h2 id="info-name">{name}</h2>
        {fullName !== name && <p className="nickname">{fullName}</p>}
        <p>
          {purpose}, at {regions[region].name}
        </p>
        <button type="button" className="close" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" />
          </svg>
        </button>
      </header>

      <p className="about">{text}</p>

      {distance === undefined ? (
        <p className="about">NASA’s JPL hasn’t published where it is on this date.</p>
      ) : (
        <dl className="live uneven">
          <div>
            <dt>Distance</dt>
            <dd>{thousands(distance)} km</dd>
          </div>
          <div>
            <dt>Light takes</dt>
            <dd>{(distance / LIGHT_KM_PER_SECOND).toFixed(1)} s</dd>
          </div>
        </dl>
      )}

      {craft.model && distance !== undefined && (
        <button type="button" className="approach" onClick={close ? scene.leave : approach}>
          <span aria-live="polite">
            {close && "See where it is"}
            {!close && (model === "loading" ? "Loading the model…" : "See it up close")}
          </span>
        </button>
      )}
      {model === "failed" && <p className="pending">The model couldn’t load. Try again.</p>}

      <div className="actions">
        <button
          type="button"
          className="more"
          aria-expanded={expanded}
          onClick={() => onExpand(!expanded)}
        >
          {expanded ? "Fewer details" : "Details"}
        </button>
        <ShareButton name={fullName} target={craft.slug} clock={clock} close={close} />
      </div>

      <dl className="facts">
        {distance !== undefined && (
          <>
            <dt>Compared</dt>
            <dd>{(distance / MOON_KM).toFixed(1)} times as far as the Moon</dd>
          </>
        )}
        <dt>Circles</dt>
        <dd>{regions[region].name}, about once every six months</dd>
        <dt>Launched</dt>
        <dd>{dateFormat.format(Date.parse(launched))}</dd>
        <dt>From</dt>
        <dd>{from}</dd>
        <dt>Run by</dt>
        <dd>{operator}</dd>
      </dl>
      <p className="band-note">The line behind it is the path it has taken.</p>
      <p className="sources">
        Position from NASA’s <a href="https://ssd.jpl.nasa.gov/horizons/">JPL Horizons</a>
        {craft.model && (
          <>
            , and model from{" "}
            <a href="https://github.com/nasa/NASA-3D-Resources">NASA 3D Resources</a>. The sunshield
            faces the Sun as it really does, but which way the mirror looks is only an example
          </>
        )}
      </p>
    </section>
  );
}
