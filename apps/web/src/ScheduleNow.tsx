import { useEffect, useState } from "react";
import {
  kindOf,
  LONGEST_TURN,
  momentAt,
  nameOf,
  programmeOf,
  workOf,
  type Moment,
  type Schedule,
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

/** What's on a telescope's schedule at the time shown in the scene. */
export function useMoment(schedule: Schedule | "failed" | undefined, clock: Clock) {
  const [moment, setMoment] = useState<Moment>();
  const loaded = schedule === "failed" ? undefined : schedule;
  useEffect(() => {
    if (!loaded) return;
    const refresh = () => {
      const latest = momentAt(loaded, clock.now());
      // Only when it has changed, or everything would be drawn again twice a second.
      setMoment((old) => (old?.now === latest?.now && old?.next === latest?.next ? old : latest));
    };
    refresh();
    const timer = setInterval(refresh, UPDATE_EVERY);
    return () => clearInterval(timer);
  }, [loaded, clock]);
  return loaded ? moment : undefined;
}

/** Loads a telescope's schedule once it's wanted. A failed load is tried again next time. */
export function useSchedule(load: (base: string) => Promise<Schedule>, wanted: boolean) {
  const [schedule, setSchedule] = useState<Schedule | "failed">();
  const isLoaded = schedule !== undefined && schedule !== "failed";
  useEffect(() => {
    if (!wanted || isLoaded) return;
    let cancelled = false;
    load(import.meta.env.BASE_URL).then(
      (file) => !cancelled && setSchedule(file),
      (error: unknown) => {
        console.error(error);
        if (!cancelled) setSchedule("failed");
      },
    );
    return () => {
      cancelled = true;
    };
  }, [load, wanted, isLoaded]);
  return schedule;
}

interface ScheduleNowProps {
  telescope: "Webb" | "Hubble" | "Chandra";
  /** Undefined until it's here. */
  schedule: Schedule | "failed" | undefined;
  moment: Moment | undefined;
  clock: Clock;
  /** Whether the Earth is between it and its target. */
  blocked?: boolean;
}

/** Where to read about a programme, by number. */
const PROGRAMMES = {
  Webb: "https://www.stsci.edu/jwst-program-info/program/?program=",
  Hubble: "https://www.stsci.edu/hst-program-info/program/?program=",
  // Chandra's are by observation, as its catalogue has them.
  Chandra: "https://cda.harvard.edu/chaser/startViewer.do?menuItem=details&obsid=",
};

/** What a telescope is scheduled to be doing, for its panel. */
export function ScheduleNow({ telescope, schedule, moment, clock, blocked }: ScheduleNowProps) {
  if (schedule === undefined) return <p className="pending">Loading {telescope}’s schedule…</p>;
  if (schedule === "failed") {
    return <p className="pending">{telescope}’s schedule couldn’t load.</p>;
  }
  if (!moment) return <p className="pending">{telescope}’s schedule doesn’t cover this date.</p>;

  const { now, next } = moment;
  const programme = now && programmeOf(now);
  const title = programme && schedule.programmes[programme];
  const end = now && Date.parse(now.start) + now.minutes * 60_000;
  // It only turns just before the next one, and can wait hours in between.
  const turning = !next || Date.parse(next.start) - clock.now() <= LONGEST_TURN;
  return (
    <section className="now" aria-labelledby="now-title">
      <h3 id="now-title">
        {now?.target ? "Scheduled to look at" : "Scheduled now"}
        {end && <span>until {when(end, clock.now())}</span>}
      </h3>
      {!now && (
        <p className="now-kind">{turning ? "Turning to its next target" : "Between targets"}</p>
      )}
      {now && !now.target && <p className="now-kind">{workOf(now)}</p>}
      {now?.target && (
        <>
          <p className="now-kind">{kindOf(now)}</p>
          <p className="now-place">
            {nameOf(now.target)}
            {now.constellation ? `, in ${now.constellation}` : ", at an unknown position"}
          </p>
          <p className="now-work">
            {blocked ? "Waiting for the Earth to get out of the way" : workOf(now)}
          </p>
        </>
      )}
      <div className="now-more">
        {title && (
          <p>
            For <a href={PROGRAMMES[telescope] + programme}>{title}</a>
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
