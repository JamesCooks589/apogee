import { useEffect, useState, type ReactNode } from "react";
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

interface TravelledProps {
  name: string;
  /** In km/h. */
  speed: number;
  /** Anything to say after the distance, such as " around the Sun". */
  where?: string;
  children?: ReactNode;
}

/** How far something has gone since the story was opened. */
export function Travelled({ name, speed, where, children }: TravelledProps) {
  const [opened] = useState(() => performance.now());
  const [now, setNow] = useState(opened);
  useEffect(() => {
    const timer = setInterval(() => setNow(performance.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const distance = (speed * (now - opened)) / 3_600_000;
  return (
    <div className="looking-at">
      <p>Since you opened this story, {name} has travelled</p>
      <p className="kind">
        {whole.format(Math.round(distance / 10) * 10)} km{where}
      </p>
      {children}
    </div>
  );
}

interface SinceOpenedProps extends Pick<StoryProps, "clock" | "measure"> {
  name: string;
}

/** How far a satellite has flown while the story was being read, and where it is. */
export function SinceOpened({ name, clock, measure }: SinceOpenedProps) {
  const [reading, setReading] = useState(measure);
  const [towns, setTowns] = useState<Town[]>();

  useEffect(() => {
    const timer = setInterval(() => setReading(measure()), 1000);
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

  if (!reading) return null;
  return (
    <Travelled name={name} speed={reading.speed}>
      {towns && clock.isLive() && <p>{describePlace(towns, reading)}</p>}
    </Travelled>
  );
}
