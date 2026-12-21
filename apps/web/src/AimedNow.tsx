import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { aimAt, kindOf, type Schedule } from "./deepspace/schedule";
import { loadChandraSchedule, loadHubbleSchedule } from "./satellites/loadData";
import type { Clock } from "./scene/clock";
import type { SceneHandle } from "./scene/createScene";
import { ScheduleNow, useMoment, useSchedule } from "./ScheduleNow";
import { TargetMark } from "./TargetMark";

/** Hubble's catalogue number. */
export const HUBBLE = 20580;

/** Telescopes near the Earth whose schedules we have, by catalogue number. */
export const AIMED: Record<number, { telescope: "Hubble" | "Chandra"; load: Load }> = {
  [HUBBLE]: { telescope: "Hubble", load: loadHubbleSchedule },
  25867: { telescope: "Chandra", load: loadChandraSchedule },
};

type Load = (base: string) => Promise<Schedule>;

const UPDATE_EVERY = 500;

interface AimedNowProps {
  scene: SceneHandle;
  satellite: number;
  noradId: number;
  clock: Clock;
  /** Whether the view has gone in close, where the target gets a mark in the sky. */
  close: boolean;
}

/** What a telescope is scheduled to be doing, with a line on the globe towards it. */
export function AimedNow({ scene, satellite, noradId, clock, close }: AimedNowProps) {
  const { telescope, load } = AIMED[noradId]!;
  const schedule = useSchedule(load, true);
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

  // With Webb's in the main part of the page, under the panels.
  const main = document.querySelector("main");
  const target = moment?.now?.target ? moment.now : undefined;
  return (
    <>
      {close &&
        target &&
        main &&
        createPortal(<TargetMark scene={scene} name={kindOf(target)} />, main)}
      <ScheduleNow
        telescope={telescope}
        schedule={schedule}
        moment={shown}
        clock={clock}
        blocked={blocked && moment?.now?.ra !== undefined}
      />
    </>
  );
}
