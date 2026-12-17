import { useEffect, useRef, useState, type FormEvent } from "react";
import { REACH, type Clock } from "./scene/clock";
import "./TimeControls.css";

const SPEEDS = [1, 10, 100];
const UPDATE_EVERY = 100;
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

/** The visitor's local time in the form a date field uses, such as 2027-01-01T00:00. */
function toFieldValue(time: number): string {
  const offset = new Date(time).getTimezoneOffset() * MINUTE;
  return new Date(time - offset).toISOString().slice(0, 16);
}

/** How far from the real time this is, when it's far enough to make positions less certain. */
function describeDistance(time: number, real: number): string | undefined {
  const days = Math.round((time - real) / DAY);
  if (Math.abs(days) < 2) return undefined;
  return `An estimate, ${Math.abs(days)} days ${days > 0 ? "ahead" : "back"}`;
}

const read = (clock: Clock) => ({ time: clock.now(), real: Date.now(), live: clock.isLive() });

interface TimeControlsProps {
  clock: Clock;
  /** The time has moved to another date, or back to now. */
  onJump: () => void;
}

/** The date and time shown in the scene, with buttons to pause it, speed it up or change it. */
export function TimeControls({ clock, onJump }: TimeControlsProps) {
  const [{ time, real, live }, setReading] = useState(() => read(clock));
  const [rate, setRate] = useState(() => clock.rate());
  // The speed to go back to after a pause.
  const [speed, setSpeed] = useState(() => clock.rate() || 1);
  const [choosing, setChoosing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const refresh = () => {
    setReading(read(clock));
    setRate(clock.rate());
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setReading(read(clock));
      // It can be changed from elsewhere too.
      setRate(clock.rate());
    }, UPDATE_EVERY);
    return () => clearInterval(timer);
  }, [clock]);

  useEffect(() => {
    if (!choosing) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setChoosing(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [choosing]);

  const run = (next: number) => {
    clock.setRate(next);
    if (next > 0) setSpeed(next);
    refresh();
  };

  const backToNow = () => {
    clock.backToNow();
    setSpeed(1);
    setChoosing(false);
    refresh();
    onJump();
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const chosen = Date.parse(String(new FormData(event.currentTarget).get("when")));
    if (Number.isNaN(chosen)) return;
    clock.jumpTo(chosen);
    // Arriving at 100x would race straight past the moment that was asked for.
    if (rate > 1) run(1);
    setChoosing(false);
    refresh();
    onJump();
  };

  return (
    <div
      ref={ref}
      className={live ? "time" : "time away"}
      role="group"
      aria-label="Time"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !choosing) return;
        event.preventDefault();
        setChoosing(false);
      }}
    >
      {!live && (
        <div className="away-row">
          <span>{describeDistance(time, real)}</span>
          <button type="button" onClick={backToNow}>
            Back to now
          </button>
        </div>
      )}
      <div className="time-row">
        <button
          type="button"
          className="when"
          aria-expanded={choosing}
          aria-label={`${dateFormat.format(time)}, ${timeFormat.format(time)}. Change date and time`}
          onClick={() => setChoosing(!choosing)}
        >
          <span>{dateFormat.format(time)}</span>
          <span>
            {timeFormat.format(time)}
            <span className="seconds">:{String(new Date(time).getSeconds()).padStart(2, "0")}</span>
          </span>
        </button>
        <button
          type="button"
          className="pause"
          aria-label={rate === 0 ? "Play" : "Pause"}
          onClick={() => run(rate === 0 ? speed : 0)}
        >
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d={rate === 0 ? "M4 2l10 6-10 6z" : "M3 2h3.5v12H3zM9.5 2H13v12H9.5z"} />
          </svg>
        </button>
        <div className="speeds">
          {SPEEDS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={rate === option}
              aria-label={option === 1 ? "Normal speed" : `${option} times faster`}
              onClick={() => run(option)}
            >
              {option}×
            </button>
          ))}
        </div>
      </div>
      {choosing && (
        <form className="chooser" onSubmit={onSubmit}>
          <label htmlFor="when">Go to a date, in your local time</label>
          <div className="chooser-row">
            <input
              id="when"
              name="when"
              type="datetime-local"
              required
              defaultValue={toFieldValue(time)}
              min={toFieldValue(real - REACH + MINUTE)}
              max={toFieldValue(real + REACH)}
            />
            <button type="submit">Go</button>
          </div>
          <p>
            Up to 30 days either way. Low satellites could be off by hundreds of kilometres at the
            far end, because drag from the thin air up there keeps changing.
          </p>
        </form>
      )}
    </div>
  );
}
