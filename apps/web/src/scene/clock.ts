export interface Clock {
  /** Simulated time, in milliseconds since 1970. */
  now: () => number;
}

/** Starts at the real time and runs at the given multiple of real speed. */
export function createClock(speed = 1): Clock {
  const start = Date.now();
  return { now: () => start + (Date.now() - start) * speed };
}
