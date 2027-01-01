import { useEffect, useRef, useState } from "react";
import { AIMED, AimedNow } from "./AimedNow";
import { LightNote } from "./LightNote";
import { describe, nicknameOf } from "./satellites/about";
import { anecdotes } from "./satellites/anecdotes";
import type { CatalogEntry } from "./satellites/catalog";
import type { HeightRange, SatelliteInfo } from "./satellites/createSatellites";
import { models } from "./satellites/models";
import { PictureOf } from "./pictures/PictureOf";
import { useReference } from "./pictures/pictures";
import { orbitFacts } from "./satellites/orbitFacts";
import { orbitTypes } from "./satellites/orbitTypes";
import type { Telemetry } from "./satellites/telemetry";
import type { Clock } from "./scene/clock";
import type { SceneHandle } from "./scene/createScene";
import { useApproach } from "./useApproach";
import { stories } from "./story/stories";
import { ShareButton } from "./ShareButton";
import { usePanelInsets } from "./usePanelInsets";
import "./InfoPanel.css";

interface InfoPanelProps {
  scene: SceneHandle;
  clock: Clock;
  satellites: SatelliteInfo;
  selected: number;
  /** Undefined while it loads. */
  catalog: Map<number, CatalogEntry> | "failed" | undefined;
  /** On phones only the top of the panel shows until it's expanded. */
  expanded: boolean;
  /** Whether the view has gone in to look at it. */
  close: boolean;
  onExpand: (expanded: boolean) => void;
  /** Show one of the other satellites in the same place. */
  onSwitch: (satellite: number) => void;
  /** Open the page about its history. */
  onStory: () => void;
  onClose: () => void;
}

const UPDATE_EVERY = 250;

/** More than this many satellites in the same place, and only the first few show at first. */
const MANY = 4;
const FEW = 3;

const whole = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

/** These stand for a whole station, but the catalogue only weighs their first module. */
const STATIONS = new Set([25544, 48274]);

const weight = new Intl.NumberFormat("en", { maximumSignificantDigits: 3 });

const kilometres = (value: number) => `${whole.format(value)} km`;

function duration(minutes: number): string {
  // Round first, so 59.6 minutes past the hour doesn't become "60 min".
  const total = Math.round(minutes);
  if (total < 120) return `${total} min`;
  if (total >= 48 * 60) return `${(total / 1440).toFixed(1)} days`;
  return `${Math.floor(total / 60)} h ${total % 60} min`;
}

const degrees = (value: number, positive: string, negative: string) =>
  `${Math.abs(value).toFixed(1)}° ${value < 0 ? negative : positive}`;

interface Readings {
  now: Telemetry | undefined;
  heights: HeightRange | undefined;
}

function useReadings(scene: SceneHandle, satellite: number): Readings {
  const [readings, setReadings] = useState<Readings>(() => ({
    now: scene.measure(satellite),
    heights: undefined,
  }));
  useEffect(() => {
    const read = () => setReadings({ now: scene.measure(satellite), heights: scene.heights() });
    const timer = setInterval(read, UPDATE_EVERY);
    return () => clearInterval(timer);
  }, [scene, satellite]);
  return readings;
}

/** Everything known about the selected satellite. Give it a key so it starts fresh for each one. */
export function InfoPanel({
  scene,
  clock,
  satellites,
  selected,
  catalog,
  expanded,
  close,
  onExpand,
  onSwitch,
  onStory,
  onClose,
}: InfoPanelProps) {
  const ref = useRef<HTMLElement>(null);
  const { now, heights } = useReadings(scene, selected);
  const [companions] = useState(() => scene.companions(selected));
  /** Whether the view is from behind the telescope, along the way it looks. */
  const [along, setAlong] = useState(false);
  if (!close && along) setAlong(false);
  const [showAll, setShowAll] = useState(companions.length <= MANY);
  const { name, noradId, meanMotion, eccentricity, inclination, orbit } =
    satellites.details(selected);
  const { period } = orbitFacts(meanMotion, eccentricity);
  const entry = catalog === "failed" ? undefined : catalog?.get(noradId);
  const nickname = nicknameOf(noradId);
  const about = describe(noradId, name, entry);
  const orbitName = `${orbitTypes[orbit]?.name} orbit`;
  const host = entry?.dockedTo ? satellites.find(entry.dockedTo) : undefined;

  const reference = useReference(noradId, name);

  const hasModel = noradId in models;
  const [model, approach] = useApproach(() => scene.approachSatellite(selected, noradId));

  usePanelInsets(ref, scene, close);

  return (
    <section ref={ref} className={expanded ? "info expanded" : "info"} aria-labelledby="info-name">
      <header>
        <h2 id="info-name">{name}</h2>
        {nickname && <p className="nickname">{nickname}</p>}
        <p>{about ? `${about.purpose}, ${orbitName.toLowerCase()}` : orbitName}</p>
        <button type="button" className="close" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" />
          </svg>
        </button>
      </header>

      {reference?.picture && <PictureOf key={reference.picture.id} picture={reference.picture} />}

      {noradId in stories && (
        <button type="button" className="read-story" onClick={onStory}>
          Read its story
        </button>
      )}

      {noradId in AIMED && (
        <AimedNow key={noradId} {...{ scene, noradId, clock, close }} satellite={selected} />
      )}

      {about ? (
        <p className="about">{about.text}</p>
      ) : (
        entry && <p className="about">The catalogues don’t say what this one is for.</p>
      )}
      {reference?.article && !(noradId in stories) && (
        <p className="read-more">
          <a href={reference.article}>Read more: {reference.title} on Wikipedia</a>
        </p>
      )}

      <dl className="live">
        <div>
          <dt>Height</dt>
          <dd>{now ? kilometres(now.height) : "–"}</dd>
        </div>
        <div>
          <dt>Speed</dt>
          <dd>{now ? `${whole.format(Math.round(now.speed / 10) * 10)} km/h` : "–"}</dd>
        </div>
      </dl>

      {close && noradId in AIMED && (
        <button
          type="button"
          className="approach"
          onClick={() => {
            setAlong(!along);
            scene.lookAlong(!along);
          }}
        >
          {along ? "See the whole telescope" : "See where it’s looking"}
        </button>
      )}
      {hasModel && (
        <button type="button" className="approach" onClick={close ? scene.leave : approach}>
          <span aria-live="polite">
            {close && "See where it is"}
            {!close && (model === "loading" ? "Loading the model…" : "See it up close")}
          </span>
        </button>
      )}
      {model === "failed" && <p className="failed">The model couldn’t load. Try again.</p>}

      <div className="actions">
        <button
          type="button"
          className="more"
          aria-expanded={expanded}
          onClick={() => onExpand(!expanded)}
        >
          {expanded ? "Fewer details" : "Details"}
        </button>
        <ShareButton
          name={nickname ?? name}
          target={noradId}
          clock={clock}
          view={close ? "close" : undefined}
        />
      </div>

      {noradId in anecdotes && <p className="anecdote">{anecdotes[noradId]}</p>}

      {companions.length > 0 && (
        <section className="here" aria-labelledby="here-title">
          <h3 id="here-title">
            {companions.length === 1 ? "1 other" : `${companions.length} others`} in the same place
          </h3>
          <ul>
            {companions.slice(0, showAll ? undefined : FEW).map((companion) => (
              <li key={companion}>
                <button type="button" onClick={() => onSwitch(companion)}>
                  {satellites.details(companion).name}
                </button>
              </li>
            ))}
            {!showAll && (
              <li>
                <button type="button" onClick={() => setShowAll(true)}>
                  Show all {companions.length}
                </button>
              </li>
            )}
          </ul>
        </section>
      )}

      <dl className="facts">
        <dt>Above</dt>
        <dd>
          {now
            ? `${degrees(now.latitude, "N", "S")}, ${degrees(now.longitude, "E", "W")}`
            : "Unknown"}
        </dd>
        <dt>Highest</dt>
        <dd>{heights ? kilometres(Math.max(heights.highest, now?.height ?? 0)) : "–"}</dd>
        <dt>Lowest</dt>
        <dd>{heights ? kilometres(heights.lowest) : "–"}</dd>
        <dt>One orbit</dt>
        <dd>{duration(period)}</dd>
        <dt>Tilt</dt>
        <dd>{inclination.toFixed(1)}° to the equator</dd>
      </dl>

      {entry ? (
        <dl className="facts">
          <dt>Launched</dt>
          <dd>{entry.launchDate ? dateFormat.format(Date.parse(entry.launchDate)) : "Unknown"}</dd>
          <dt>From</dt>
          <dd>{entry.launchSite ?? "Unknown"}</dd>
          {entry.rocket && (
            <>
              <dt>Rocket</dt>
              <dd>{entry.rocket}</dd>
            </>
          )}
          {entry.operator && (
            <>
              <dt>Run by</dt>
              <dd>{entry.operator}</dd>
            </>
          )}
          {entry.country && (
            <>
              <dt>Country</dt>
              <dd>{entry.country}</dd>
            </>
          )}
          {entry.maker && (
            <>
              <dt>Built by</dt>
              <dd>{entry.maker}</dd>
            </>
          )}
          {entry.design && (
            <>
              <dt>Design</dt>
              <dd>{entry.design}</dd>
            </>
          )}
          {entry.mass && !STATIONS.has(noradId) && (
            <>
              <dt>Weight</dt>
              <dd>About {weight.format(entry.mass)} kg</dd>
            </>
          )}
          <dt>Status</dt>
          <dd>
            {host === undefined
              ? (entry.status ?? "Unknown")
              : `Docked to ${satellites.details(host).name}`}
            {entry.stopped && `, but may have stopped around ${entry.stopped}`}
          </dd>
          <dt>NORAD no.</dt>
          <dd>{noradId}</dd>
        </dl>
      ) : (
        <p className="pending">
          {catalog === undefined
            ? "Loading launch details…"
            : catalog === "failed"
              ? "Launch details couldn’t load. Select another satellite to try again."
              : "Launch details aren’t in the catalogue yet."}
        </p>
      )}
      <p className="band-note">
        {close ? (
          <LightNote isInShadow={scene.isInShadow} noradId={noradId} />
        ) : (
          `The pale band is the ground it passes over next${noradId in AIMED ? ", and the line is where it’s looking" : ""}`
        )}
        .
      </p>
      <p className="sources">
        Details from <a href="https://celestrak.org">CelesTrak</a> and Jonathan McDowell’s{" "}
        <a href="https://planet4589.org/space/gcat">GCAT</a> (CC BY 4.0)
        {hasModel && (
          <>
            , and{" "}
            {models[noradId]!.basic ? (
              <>
                a basic shape for illustration, built from{" "}
                <a href={models[noradId]!.source}>SpaceX’s published sizes</a>
              </>
            ) : (
              <>
                model from <a href={models[noradId]!.source}>NASA</a>
              </>
            )}
          </>
        )}
      </p>
    </section>
  );
}
