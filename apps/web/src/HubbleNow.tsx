import { useEffect, useMemo, useState } from "react";
import { aimAt } from "./deepspace/schedule";
import { loadHubbleSchedule } from "./satellites/loadData";
import type { Clock } from "./scene/clock";
import type { SceneHandle } from "./scene/createScene";
import { ScheduleNow, useMoment, useSchedule } from "./ScheduleNow";

/** Hubble's catalogue number. */
export const HUBBLE = 20580;

const UPDATE_EVERY = 500;

interface HubbleNowProps {
  scene: SceneHandle;
  satellite: number;
  clock: Clock;
}

/** What Hubble is scheduled to be doing, with a line on the globe towards it. */
export function HubbleNow({ scene, satellite, clock }: HubbleNowProps) {
  const schedule = useSchedule(loadHubbleSchedule, true);
  const moment = useMoment(schedule, clock);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (!schedule || schedule === "failed") return;
    scene.aimSatellite(satellite, (time) => aimAt(schedule, time));
    const check = () => setBlocked(scene.isSightBlocked());
    check();
    const timer = setInterval(check, UPDATE_EVERY);
    return () => {
      clearInterval(timer);
      scene.aimSatellite(satellite, undefined);
    };
  }, [scene, satellite, schedule]);

  // It checks its instruments in between, but the next target says more.
  const shown = useMemo(() => {
    if (!moment?.next || !schedule || schedule === "failed") return moment;
    const { visits } = schedule;
    const next = visits.slice(visits.indexOf(moment.next)).find(({ target }) => target);
    return { now: moment.now, next: next ?? moment.next };
  }, [moment, schedule]);

  return (
    <ScheduleNow
      telescope="Hubble"
      schedule={schedule}
      moment={shown}
      clock={clock}
      blocked={blocked && moment?.now?.ra !== undefined}
    />
  );
}
