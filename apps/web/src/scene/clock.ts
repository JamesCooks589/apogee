const DAY = 24 * 60 * 60 * 1000;

/**
 * How far from the real time the clock goes. Thin air drags on low satellites by an amount nobody
 * can predict exactly, so after a month they could be hundreds of kilometres from where we'd say.
 */
export const REACH = 30 * DAY;

/** Closer than this to the real time counts as now, in milliseconds. */
const LIVE_WITHIN = 1500;

/** The time shown in the scene, which can be paused, sped up or moved to another date. */
export interface Clock {
  /** In milliseconds since 1970. */
  now: () => number;
  /** How many times faster than real time it runs. 0 is paused. */
  rate: () => number;
  setRate: (rate: number) => void;
  jumpTo: (time: number) => void;
  backToNow: () => void;
  /** Whether it shows the real time, running normally. */
  isLive: () => boolean;
}

/** Whether the clock can show this time. */
export function isWithinReach(time: number): boolean {
  return Math.abs(time - Date.now()) <= REACH;
}

/** Starts at the real time, or paused at another one. */
export function createClock(pausedAt?: number): Clock {
  let rate = pausedAt === undefined ? 1 : 0;
  let setAt = Date.now();
  let base = pausedAt ?? setAt;

  const now = () => {
    const real = Date.now();
    const time = base + (real - setAt) * rate;
    return Math.min(real + REACH, Math.max(real - REACH, time));
  };
  const restart = (time: number, nextRate: number) => {
    base = time;
    setAt = Date.now();
    rate = nextRate;
  };

  return {
    now,
    rate: () => rate,
    setRate: (next) => restart(now(), next),
    jumpTo: (time) => restart(time, rate),
    backToNow: () => restart(Date.now(), 1),
    isLive: () => rate === 1 && Math.abs(now() - Date.now()) < LIVE_WITHIN,
  };
}
