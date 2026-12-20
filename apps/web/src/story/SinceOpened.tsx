import { useEffect, useState } from "react";
import { loadTowns, nearestTown, type Town } from "../over/places";
import type { StoryProps } from "./stories";

const whole = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });
const rough = new Intl.NumberFormat("en-GB", { maximumSignificantDigits: 2 });

/** Any closer than this and it's as good as overhead, in kilometres. */
const OVERHEAD = 50;

function describePlace(towns: Town[], place: { latitude: number; longitude: number }) {
  const nearest = nearestTown(towns, place);
  if (!nearest) return undefined;
  const { town, distance } = nearest;
  const name = `${town.name}, ${town.where}`;
  if (distance < OVERHEAD) return `Right now it’s passing over ${name}.`;
  return `Right now the nearest town below it is ${name}, ${rough.format(distance)} km away.`;
}

interface SinceOpenedProps extends Pick<StoryProps, "clock" | "measure"> {
  name: string;
}

/** How far it has flown while the story was being read. */
export function SinceOpened({ name, clock, measure }: SinceOpenedProps) {
  const [opened] = useState(() => performance.now());
  const [now, setNow] = useState(() => ({ at: opened, reading: measure() }));
  const [towns, setTowns] = useState<Town[]>();

  useEffect(() => {
    const timer = setInterval(() => setNow({ at: performance.now(), reading: measure() }), 1000);
    return () => clearInterval(timer);
  }, [measure]);

  useEffect(() => {
    let cancelled = false;
    loadTowns(import.meta.env.BASE_URL).then(
      (loaded) => !cancelled && setTowns(loaded),
      (error: unknown) => console.error(error),
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const { at, reading } = now;
  if (!reading) return null;
  const distance = (reading.speed * (at - opened)) / 3_600_000;
  return (
    <div className="looking-at">
      <p>Since you opened this story, {name} has travelled</p>
      <p className="kind">{whole.format(Math.round(distance / 10) * 10)} km</p>
      {towns && clock.isLive() && <p>{describePlace(towns, reading)}</p>}
    </div>
  );
}
