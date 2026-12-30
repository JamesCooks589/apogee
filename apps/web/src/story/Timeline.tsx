import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { placeAt, scrollFor } from "./timelinePlace";

export interface Moment {
  /** The id of the part of the story it leads to. */
  to: string;
  when: string;
  what: string;
}

interface TimelineProps {
  label: string;
  /** In the order they come in the story. */
  moments: Moment[];
}

/** How far a press can wander and still count as a click, in pixels. */
const SLACK = 6;
/** How far below the timeline a part of the story has to come to count as reached, in pixels. */
const LEAD = 80;

/**
 * The dates in a story, which stay in view and fill up on the way down. Press one to go to it, or
 * drag along them to move through the whole story.
 */
export function Timeline({ label, moments }: TimelineProps) {
  const bar = useRef<HTMLElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const press = useRef<{ x: number; dragged: boolean }>(undefined);
  const [current, setCurrent] = useState(-1);

  const measure = () => {
    // The story covering the globe, or a story's own page.
    const page = bar.current!.closest<HTMLElement>(".story")!;
    const line = bar.current!.offsetHeight + LEAD;
    // A part that can't be found would throw everything after it out, so let that fail loudly.
    const stops = moments.map(
      ({ to }) => page.scrollTop + document.getElementById(to)!.getBoundingClientRect().top - line,
    );
    return { page, stops, end: page.scrollHeight - page.clientHeight };
  };

  useEffect(() => {
    const { page } = measure();
    let frame = 0;
    const update = () => {
      frame = 0;
      const { stops, end } = measure();
      const place = placeAt(page.scrollTop, stops, end);
      bar.current!.style.setProperty("--place", String(Math.max(0, place)));
      setCurrent(Math.floor(place));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    page.addEventListener("scroll", onScroll, { passive: true });
    // Pictures and turned phones move everything.
    const observer = new ResizeObserver(onScroll);
    observer.observe(page.querySelector(".story-page")!);
    observer.observe(page);
    return () => {
      cancelAnimationFrame(frame);
      page.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
    // oxlint-disable-next-line react/exhaustive-deps -- the moments of a story never change
  }, []);

  const goTo = (index: number) => {
    const { page, stops } = measure();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    page.scrollTo({ top: stops[index]! + 1, behavior: still ? "instant" : "smooth" });
  };

  const onPointerMove = (event: PointerEvent) => {
    const start = press.current;
    if (!start) return;
    if (!start.dragged && Math.abs(event.clientX - start.x) < SLACK) return;
    if (!start.dragged) {
      start.dragged = true;
      track.current!.setPointerCapture(event.pointerId);
    }
    const { left, width } = track.current!.getBoundingClientRect();
    // The dots are in the middle of equal columns.
    const place = ((event.clientX - left) / width) * moments.length - 0.5;
    const { page, stops, end } = measure();
    page.scrollTo({ top: scrollFor(place, stops, end), behavior: "instant" });
  };

  return (
    <nav
      ref={bar}
      className="timeline"
      aria-label={label}
      style={{ "--count": moments.length } as CSSProperties}
    >
      <ol
        ref={track}
        onPointerDown={(event) => {
          press.current = { x: event.clientX, dragged: false };
        }}
        onPointerMove={onPointerMove}
        onPointerUp={() => {
          // The click comes after this, and still needs to know.
          setTimeout(() => (press.current = undefined));
        }}
        onPointerCancel={() => (press.current = undefined)}
      >
        {moments.map(({ to, when, what }, index) => (
          <li key={to} className={index <= current ? "passed" : undefined}>
            <button
              type="button"
              aria-current={index === current ? "true" : undefined}
              onClick={() => !press.current?.dragged && goTo(index)}
            >
              <span className="when">{when}</span>
              <span className="what">{what}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
