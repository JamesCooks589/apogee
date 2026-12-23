import { useEffect, useState, type CSSProperties } from "react";

export interface Stage {
  title: string;
  text: string;
}

interface PlayerOptions {
  /** How long it takes to play from one end to the other, in milliseconds. */
  length: number;
  /** Where to stop along the way for people who'd rather not see movement, from 0 to 1. */
  stops: number[];
}

export interface Player {
  /** How far along it is, from 0 to 1. */
  place: number;
  playing: boolean;
  press: () => void;
  moveTo: (place: number) => void;
}

/** Something to play or drag through. It never starts by itself. */
export function usePlayer({ length, stops }: PlayerOptions): Player {
  const [place, setPlace] = useState(0);
  const [pressed, setPressed] = useState(false);
  const playing = pressed && place < 1;

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const passed = Math.max(0, now - last) / length;
      last = now;
      setPlace((from) => Math.min(1, from + passed));
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, length]);

  return {
    place,
    playing,
    press: () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        // One step at a time, without the movement between.
        setPlace(stops.find((stop) => stop > place + 0.001) ?? 0);
        return;
      }
      if (place >= 1) setPlace(0);
      setPressed(!playing);
    },
    moveTo: (next) => {
      setPressed(false);
      setPlace(next);
    },
  };
}

interface PlayerControlsProps {
  player: Player;
  /** What the button says before it has played. */
  start: string;
  /** What the slider does, for screen readers. */
  label: string;
  stages: Stage[];
  stage: Stage;
}

/** The button, the slider and what's happening now. */
export function PlayerControls({ player, start, label, stages, stage }: PlayerControlsProps) {
  const { place, playing, press, moveTo } = player;
  return (
    <>
      <div className="player-controls">
        <button type="button" onClick={press}>
          {playing ? "Pause" : place >= 1 ? "Start again" : start}
        </button>
        <input
          type="range"
          min="0"
          max="1000"
          value={Math.round(place * 1000)}
          aria-label={label}
          aria-valuetext={stage.title}
          style={{ "--done": `${place * 100}%` } as CSSProperties}
          onChange={(event) => moveTo(event.target.valueAsNumber / 1000)}
        />
      </div>
      <figcaption>
        {/* All of them, so the page below doesn't move when one is longer than the last. */}
        {/* By place, since titles can repeat and the list never changes. */}
        {stages.map((one, index) => (
          <p
            key={index}
            className={one === stage ? undefined : "waiting"}
            aria-hidden={one !== stage}
          >
            <strong>{one.title}</strong> {one.text}
          </p>
        ))}
      </figcaption>
    </>
  );
}
