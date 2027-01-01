import { useEffect, useEffectEvent, useRef, useState } from "react";
import { regions, WEBB, type Craft } from "./deepspace/crafts";
import { MOON } from "./deepspace/positions";
import { sites } from "./landing/sites";
import type { Moment, Schedule } from "./deepspace/schedule";
import type { Clock } from "./scene/clock";
import type { SceneHandle } from "./scene/createScene";
import { PictureOf } from "./pictures/PictureOf";
import { useReference } from "./pictures/pictures";
import { ShareButton } from "./ShareButton";
import { stories } from "./story/stories";
import { useApproach } from "./useApproach";
import { usePanelInsets } from "./usePanelInsets";
import { ScheduleNow } from "./ScheduleNow";
import "./InfoPanel.css";

interface CraftPanelProps {
  scene: SceneHandle;
  clock: Clock;
  craft: Craft;
  /** On phones only the top of the panel shows until it's expanded. */
  expanded: boolean;
  /** Whether the view has gone in to look at it. */
  close: boolean;
  /** What Webb is scheduled to look at. */
  schedule: Schedule | "failed" | undefined;
  moment: Moment | undefined;
  onExpand: (expanded: boolean) => void;
  /** Open the page about its history. */
  onStory: () => void;
  onClose: () => void;
  /** For the Moon: show one of its landing sites. */
  onSite?: (slug: string) => void;
}

const UPDATE_EVERY = 250;
const LIGHT_KM_PER_SECOND = 299_792.458;
/** On average. */
const MOON_KM = 384_400;

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });
/** Such as "2 hours" or "1 hour 57 minutes". */
const hours = (time: number) => {
  const minutes = Math.round(time * 60);
  if (minutes >= 600) return `${Math.round(time)} hours`;
  const [whole, rest] = [Math.floor(minutes / 60), minutes % 60];
  const start = `${whole} hour${whole === 1 ? "" : "s"}`;
  return rest ? `${start} ${rest} minute${rest === 1 ? "" : "s"}` : start;
};
const thousands = (km: number) => (Math.round(km / 1000) * 1000).toLocaleString("en");

function useReadings(scene: SceneHandle, craft: number) {
  const read = () => ({
    distance: scene.craftDistance(craft),
    orbit: scene.measureOrbiter(craft),
  });
  const [readings, setReadings] = useState(read);
  const refresh = useEffectEvent(() => setReadings(read()));
  useEffect(() => {
    const timer = setInterval(refresh, UPDATE_EVERY);
    return () => clearInterval(timer);
  }, []);
  return readings;
}

/** Everything known about the Moon, or a spacecraft there, at L1 or at L2. Give it a key so it starts fresh for each one. */
export function CraftPanel({
  scene,
  clock,
  craft,
  expanded,
  close,
  schedule,
  moment,
  onExpand,
  onStory,
  onClose,
  onSite,
}: CraftPanelProps) {
  const ref = useRef<HTMLElement>(null);
  const { distance, orbit } = useReadings(scene, craft.id);
  const isMoon = craft.id === MOON;
  usePanelInsets(ref, scene, true);
  const [model, approach] = useApproach(() => scene.approach(craft.id));
  /** Whether the view is past Webb to what it's looking at. */
  const [along, setAlong] = useState(false);
  if (along && !close) setAlong(false);
  const isWebb = craft.id === WEBB;
  const { name, fullName, region, purpose, text, mission } = craft;
  const reference = useReference(craft.id, name);

  return (
    <section ref={ref} className={expanded ? "info expanded" : "info"} aria-labelledby="info-name">
      <header>
        <h2 id="info-name">{name}</h2>
        {fullName !== name && <p className="nickname">{fullName}</p>}
        <p>
          {purpose}
          {region === "moon" && !isMoon && ", in lunar orbit"}
          {region === "earth" && ", in a high orbit round Earth"}
          {region !== "moon" && region !== "earth" && `, at ${regions[region].name}`}
        </p>
        <button type="button" className="close" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" />
          </svg>
        </button>
      </header>

      {reference?.picture && <PictureOf key={reference.picture.id} picture={reference.picture} />}

      {craft.id in stories && (
        <button type="button" className="read-story" onClick={onStory}>
          Read its story
        </button>
      )}

      {isWebb && <ScheduleNow telescope="Webb" schedule={schedule} moment={moment} clock={clock} />}

      <p className="about">{text}</p>
      {reference?.article && !(craft.id in stories) && (
        <p className="read-more">
          <a href={reference.article}>Read more: {reference.title} on Wikipedia</a>
        </p>
      )}

      {distance === undefined ? (
        <p className="about">NASA’s JPL hasn’t published where it is on this date.</p>
      ) : (
        <dl className={orbit ? "live" : "live uneven"}>
          {orbit ? (
            <>
              <div>
                <dt>Height</dt>
                <dd>{Math.round(orbit.height).toLocaleString("en")} km</dd>
              </div>
              <div>
                <dt>Speed</dt>
                <dd>{(Math.round(orbit.speed / 10) * 10).toLocaleString("en")} km/h</dd>
              </div>
            </>
          ) : (
            <>
              <div>
                <dt>Distance</dt>
                <dd>{thousands(distance)} km</dd>
              </div>
              <div>
                <dt>Light takes</dt>
                <dd>{(distance / LIGHT_KM_PER_SECOND).toFixed(1)} s</dd>
              </div>
            </>
          )}
        </dl>
      )}

      {isMoon && onSite && (
        <>
          {[true, false].map((crewed) => (
            <section
              key={String(crewed)}
              className="here"
              aria-label={crewed ? "Crewed landings" : "Robotic landings"}
            >
              <h3>{crewed ? "Where people have landed" : "Where robots have landed"}</h3>
              <ul>
                {sites
                  .filter((site) => site.crewed === crewed)
                  .map(({ slug, name }) => (
                    <li key={slug}>
                      <button type="button" onClick={() => onSite(slug)}>
                        {name}
                      </button>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </>
      )}

      {isWebb && close && (along || moment?.now?.ra !== undefined) && (
        <button
          type="button"
          className="approach"
          onClick={() => {
            setAlong(!along);
            scene.lookAlong(!along);
          }}
        >
          {along ? "See its mirror" : "See where it’s looking"}
        </button>
      )}
      {craft.model && distance !== undefined && (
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
          name={fullName}
          target={craft.slug}
          clock={clock}
          view={close ? "close" : undefined}
        />
      </div>

      <dl className="facts">
        {region !== "moon" && distance !== undefined && (
          <>
            <dt>Compared</dt>
            <dd>{(distance / MOON_KM).toFixed(1)} times as far as the Moon</dd>
          </>
        )}
        <dt>Circles</dt>
        <dd>
          {isMoon && "Earth, every 27.3 days"}
          {!isMoon &&
            region === "moon" &&
            `The Moon${orbit ? `, every ${hours(orbit.period)}` : ""}`}
          {region === "earth" && `Earth, every ${craft.period} days`}
          {region !== "moon" &&
            region !== "earth" &&
            `${regions[region].name}, about once every six months`}
        </dd>
        {isMoon && (
          <>
            <dt>Width</dt>
            <dd>3,475 km, about a quarter of Earth’s</dd>
          </>
        )}
        {mission && (
          <>
            <dt>Launched</dt>
            <dd>{dateFormat.format(Date.parse(mission.launched))}</dd>
            <dt>From</dt>
            <dd>{mission.from}</dd>
            <dt>Run by</dt>
            <dd>{mission.operator}</dd>
          </>
        )}
      </dl>
      {region !== "moon" && region !== "earth" && (
        <p className="band-note">The line behind it is the path it has taken.</p>
      )}
      {region === "earth" && <p className="band-note">The line round Earth is its orbit.</p>}
      <p className="sources">
        Position from NASA’s <a href="https://ssd.jpl.nasa.gov/horizons/">JPL Horizons</a>
        {region === "moon" && (
          <>
            , and map from NASA’s <a href="https://svs.gsfc.nasa.gov/4720">CGI Moon Kit</a>
          </>
        )}
        {craft.model && (
          <>
            , and model from{" "}
            <a href="https://github.com/nasa/NASA-3D-Resources">NASA 3D Resources</a>
          </>
        )}
        {isWebb && (
          <>
            . What it’s looking at is from the{" "}
            <a href="https://www.stsci.edu/jwst/science-execution/observing-schedules">
              weekly schedule
            </a>
            , which can change at short notice
          </>
        )}
      </p>
    </section>
  );
}
