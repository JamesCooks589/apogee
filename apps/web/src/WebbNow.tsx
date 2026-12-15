import { useEffect, useState } from "react";
import {
  kindOf,
  momentAt,
  nameOf,
  programmeOf,
  workOf,
  type Moment,
  type WebbSchedule,
} from "./deepspace/schedule";
import type { Clock } from "./scene/clock";

const UPDATE_EVERY = 500;
const DAY = 24 * 60 * 60 * 1000;

const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
const dayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

/** The visitor's local time, with the date unless it's within a day. */
const when = (time: number, now: number) =>
  (Math.abs(time - now) < DAY ? timeFormat : dayFormat).format(time);

/** What's on Webb's schedule at the time shown in the scene. */
export function useWebbMoment(schedule: WebbSchedule | undefined, clock: Clock) {
  const [moment, setMoment] = useState<Moment>();
  useEffect(() => {
    if (!schedule) return;
    const refresh = () => {
      const latest = momentAt(schedule, clock.now());
      // Only when it has changed, or everything would be drawn again twice a second.
      setMoment((old) => (old?.now === latest?.now && old?.next === latest?.next ? old : latest));
    };
    refresh();
    const timer = setInterval(refresh, UPDATE_EVERY);
    return () => clearInterval(timer);
  }, [schedule, clock]);
  return schedule ? moment : undefined;
}

interface WebbNowProps {
  /** Undefined until it's here. */
  schedule: WebbSchedule | "failed" | undefined;
  moment: Moment | undefined;
  clock: Clock;
}

/** What Webb is scheduled to be doing, for its panel. */
export function WebbNow({ schedule, moment, clock }: WebbNowProps) {
  if (schedule === undefined) return <p className="pending">Loading Webb’s schedule…</p>;
  if (schedule === "failed") return <p className="pending">Webb’s schedule couldn’t load.</p>;
  if (!moment) return <p className="pending">Webb’s schedule doesn’t cover this date.</p>;

  const { now, next } = moment;
  const programme = now && programmeOf(now);
  const title = programme && schedule.programmes[programme];
  const end = now && Date.parse(now.start) + now.minutes * 60_000;
  return (
    <section className="now" aria-labelledby="now-title">
      <h3 id="now-title">
        {now?.target ? "Scheduled to look at" : "Scheduled now"}
        {end && <span>until {when(end, clock.now())}</span>}
      </h3>
      {!now && <p className="now-kind">Turning to its next target</p>}
      {now && !now.target && <p className="now-kind">{workOf(now)}</p>}
      {now?.target && (
        <>
          <p className="now-kind">{kindOf(now)}</p>
          <p className="now-place">
            {nameOf(now.target)}
            {now.constellation ? `, in ${now.constellation}` : ", at an unknown position"}
          </p>
          <p className="now-work">{workOf(now)}</p>
        </>
      )}
      <div className="now-more">
        {title && (
          <p>
            For{" "}
            <a href={`https://www.stsci.edu/jwst-program-info/program/?program=${programme}`}>
              {title}
            </a>
          </p>
        )}
        {next && (
          <p>
            Next at {when(Date.parse(next.start), clock.now())}:{" "}
            {next.target ? `${kindOf(next)}, ${nameOf(next.target)}` : workOf(next)}
          </p>
        )}
      </div>
    </section>
  );
}
