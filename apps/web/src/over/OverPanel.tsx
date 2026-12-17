import { useEffect, useMemo, useRef, useState } from "react";
import { nicknameOf } from "../satellites/about";
import type { SatelliteInfo } from "../satellites/createSatellites";
import type { Clock } from "../scene/clock";
import type { Overhead, SceneHandle } from "../scene/createScene";
import { usePanelInsets } from "../usePanelInsets";
import type { Pass } from "./passes";
import { PlacePicker } from "./PlacePicker";
import { SkyMap } from "./SkyMap";
import type { NamedPlace, PlaceState } from "./usePlace";
import { dayOf, describePass, timeOf, waitFor } from "./words";
import "../InfoPanel.css";
import "./Over.css";

interface OverPanelProps {
  scene: SceneHandle;
  clock: Clock;
  satellites: SatelliteInfo;
  state: PlaceState;
  expanded: boolean;
  onExpand: (expanded: boolean) => void;
  onChoose: (satellite: number) => void;
  /** Which station is up now, to mark it on the globe. */
  onStation: (station: number | undefined) => void;
  onClose: () => void;
}

const UPDATE_EVERY = 500;
const DAY = 24 * 60 * 60 * 1000;
/** Further ahead than this, the stations' orbits can't be trusted to the minute. */
const DAYS = 10;
const ISS = 25544;
/** The only satellites that are always bright, by catalogue number. */
const STATIONS: Record<number, { name: string; short: string }> = {
  [ISS]: { name: "the space station", short: "Space station" },
  48274: { name: "China’s space station", short: "Tiangong" },
};
const MOST_PASSES = 5;
const MOST_NAMES = 4;
/** With the Sun higher than this, the sky is too light to see satellites. */
const DUSK = -6;

/** What's above this place, at the time shown on the globe. Nothing else shows while this does. */
function useOverhead(scene: SceneHandle, place: NamedPlace | undefined): Overhead | undefined {
  const [overhead, setOverhead] = useState<Overhead>();
  useEffect(() => {
    if (!place) return;
    const look = () => {
      const next = scene.lookUp(place);
      if (!next) return;
      setOverhead(next);
      scene.filter(next.shown);
    };
    look();
    const timer = setInterval(look, UPDATE_EVERY);
    return () => {
      clearInterval(timer);
      scene.filter(undefined);
    };
  }, [scene, place]);
  return place && overhead;
}

/** Times either station can be seen from here, soonest first. Undefined while they're worked out. */
function usePasses(scene: SceneHandle, satellites: SatelliteInfo, place: NamedPlace | undefined) {
  const [result, setResult] = useState<{ place: NamedPlace; passes: Pass[] }>();
  useEffect(() => {
    if (!place) return;
    let cancelled = false;
    const stations = Object.keys(STATIONS)
      .map((noradId) => satellites.find(Number(noradId)))
      .filter((station) => station !== undefined);
    const now = Date.now();
    void scene.findPasses(stations, place, now, now + DAYS * DAY).then((passes) => {
      if (!cancelled) setResult({ place, passes });
    });
    return () => {
      cancelled = true;
    };
  }, [scene, satellites, place]);
  return result?.place === place ? result?.passes : undefined;
}

/** The real time, whatever the globe shows. */
function useNow(): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), UPDATE_EVERY);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** What's in the sky above the visitor, and when they can next see a space station cross it. */
export function OverPanel({
  scene,
  clock,
  satellites,
  state,
  expanded,
  onExpand,
  onChoose,
  onStation,
  onClose,
}: OverPanelProps) {
  const ref = useRef<HTMLElement>(null);
  const { place } = state;
  const overhead = useOverhead(scene, place);
  const found = usePasses(scene, satellites, place);
  const [picked, setPicked] = useState<Pass>();
  usePanelInsets(ref, scene, true);

  useEffect(() => {
    if (place) scene.flyToPlace(place);
  }, [scene, place]);

  const now = useNow();
  const numberOf = (pass: Pass) => satellites.details(pass.satellite).noradId;
  const passes = found?.filter(({ end }) => end.time > now);
  // The station people ask about, even when the other one comes first.
  const next = passes?.find((pass) => numberOf(pass) === ISS) ?? passes?.[0];
  const pass = picked && passes?.includes(picked) ? picked : next;
  const listed = passes?.filter((one, index) => index < MOST_PASSES || one === pass) ?? [];

  const dots = useMemo(
    () =>
      overhead?.satellites.map((dot) => {
        const { noradId } = satellites.details(dot.satellite);
        return { ...dot, name: STATIONS[noradId]?.short ?? nicknameOf(noradId) };
      }) ?? [],
    [overhead, satellites],
  );
  const ordered = dots.toSorted((one, other) => other.elevation - one.elevation);
  const named = ordered.filter(({ name }) => name).slice(0, MOST_NAMES);
  const highest = ordered[0];

  const isUp = pass && dots.some(({ satellite }) => satellite === pass.satellite);
  const station = isUp ? pass.satellite : undefined;
  useEffect(() => {
    onStation(station);
    return () => onStation(undefined);
  }, [onStation, station]);

  const skyRef = useRef<HTMLDivElement>(null);
  const [previews, setPreviews] = useState(0);
  // Once the panel has opened out on phones, so there's something to scroll to.
  useEffect(() => {
    if (previews > 0) skyRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [previews]);

  const preview = () => {
    if (!pass || !place) return;
    clock.jumpTo(pass.start.time);
    clock.setRate(10);
    onExpand(true);
    setPreviews(previews + 1);
    scene.flyToPlace(place);
  };

  return (
    <section
      ref={ref}
      className={expanded ? "info over expanded" : "info over"}
      aria-labelledby="over-name"
    >
      <header>
        <h2 id="over-name">Over me</h2>
        {place && (
          <p>
            <span className="place-name">{place.name}</span>
            {place.guessed && ", a guess from your time zone"}
          </p>
        )}
        <button type="button" className="close" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" />
          </svg>
        </button>
      </header>

      <PlacePicker state={state} />

      {place && (
        <section className="now" aria-labelledby="pass-title">
          <h3 id="pass-title">
            {pass ? `See ${STATIONS[numberOf(pass)]!.name}` : "See a space station"}
            {pass && <span>{waitFor(pass.start.time, now)}</span>}
          </h3>
          {!passes && <p>Working out when…</p>}
          {passes && !pass && (
            <p>
              Neither station can be seen from here in the next {DAYS} days. One has to pass over
              while it’s dark down here and still sunny up there.
            </p>
          )}
          {pass && (
            <>
              <p className="now-kind">
                {dayOf(pass.start.time, now)}, {timeOf(pass.start.time)}
              </p>
              <p>{describePass(pass)}</p>
              <p className="pass-look">
                If the sky is clear, it looks like a bright star gliding past, without blinking.
              </p>
            </>
          )}
        </section>
      )}

      {place && (
        <div className="actions">
          <button
            type="button"
            className="more"
            aria-expanded={expanded}
            onClick={() => onExpand(!expanded)}
          >
            {expanded ? "Hide sky map" : "Sky map"}
          </button>
          {pass && (
            <button type="button" onClick={preview}>
              Preview it
            </button>
          )}
        </div>
      )}

      {overhead && (
        <div className="sky">
          <div ref={skyRef}>
            <SkyMap dots={dots} pass={pass} time={overhead.time} onChoose={onChoose} />
          </div>
          <h3>{dots.length.toLocaleString("en")} satellites above the horizon</h3>
          <p>
            {overhead.sunHeight > DUSK
              ? "The sky is too light there to see any."
              : "It’s dark there, but most are too faint to see."}
          </p>
          <ul>
            {named.map(({ satellite, name }) => (
              <li key={satellite}>
                <button type="button" onClick={() => onChoose(satellite)}>
                  {name}
                </button>
              </li>
            ))}
            {highest && !highest.name && (
              <li>
                <button type="button" onClick={() => onChoose(highest.satellite)}>
                  Highest up: {satellites.details(highest.satellite).name}
                </button>
              </li>
            )}
          </ul>
        </div>
      )}

      {listed.length > 1 && (
        <section className="passes" aria-labelledby="passes-title">
          <h3 id="passes-title">Times to see a station</h3>
          <ul>
            {listed.map((one) => (
              <li key={`${one.satellite} ${one.start.time}`}>
                <button type="button" aria-pressed={one === pass} onClick={() => setPicked(one)}>
                  <span>
                    {dayOf(one.start.time, now)}, {timeOf(one.start.time)}
                  </span>
                  <span>
                    {STATIONS[numberOf(one)]!.short}, {Math.round(one.highest.elevation)}°
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="sources">
        Your location stays on this device. Times are in your time zone, and can shift by a minute
        or two for passes days ahead. Towns from{" "}
        <a href="https://www.naturalearthdata.com">Natural Earth</a>
      </p>
    </section>
  );
}
