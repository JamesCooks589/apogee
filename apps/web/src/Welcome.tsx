import { useEffect, useRef, useState } from "react";
import "./Welcome.css";

const WELCOMED_KEY = "apogee:welcomed";

/** Whether this browser has been shown the welcome before. */
export function hasBeenWelcomed(): boolean {
  try {
    return localStorage.getItem(WELCOMED_KEY) !== null;
  } catch {
    return true; // storage blocked: it would come back every time, so leave it out
  }
}

function markWelcomed() {
  try {
    localStorage.setItem(WELCOMED_KEY, "1");
  } catch {
    // storage blocked: hasBeenWelcomed already says yes
  }
}

/** Something to try, or undefined when it isn't possible on this visit. */
type Try = { label: string; run: () => void } | undefined;

interface Step {
  title: string;
  text: string;
  tries: Try[];
  /** The controls this step talks about, which get a ring while it's shown. */
  hint?: "search" | "models" | "deep" | "more";
}

interface WelcomeProps {
  total: number;
  /** Hidden while a panel or a story is open in its place, keeping its step. */
  hidden: boolean;
  onStation: (() => void) | undefined;
  onFly: (() => void) | undefined;
  onWebb: (() => void) | undefined;
  onStory: (() => void) | undefined;
  onClose: () => void;
}

/**
 * A few steps on a first visit, saying what the page can do, each with a button that does it.
 * It sits where the info panel opens and leaves the globe free to use.
 */
export function Welcome({
  total,
  hidden,
  onStation,
  onFly,
  onWebb,
  onStory,
  onClose,
}: WelcomeProps) {
  const [index, setIndex] = useState(0);
  const ref = useRef<HTMLElement>(null);

  const steps: Step[] = [
    {
      title: "Every dot is a working satellite",
      text: `All ${total.toLocaleString("en")} of them, where they are right now. Drag to turn the Earth and tap a dot to see what it is. Search finds one by name, and Filter shows just one kind, such as weather.`,
      tries: [onStation && { label: "Show me the space station", run: onStation }],
      hint: "search",
    },
    {
      title: "Fly alongside",
      hint: "models",
      text: "The space station, Hubble, Webb and more than 30 others have 3D models. Pick one and press See it up close to fly round it, or see them all in the hangar.",
      tries: [
        onFly && { label: "Fly alongside the space station", run: onFly },
        {
          label: "Open the hangar",
          run: () => window.location.assign(`${import.meta.env.BASE_URL}hangar`),
        },
      ],
    },
    {
      title: "Go further out",
      text: "Keep zooming out, or press Deep space, for the Moon, with every place anything has landed, and the telescopes a million miles away. Webb’s panel shows what it’s looking at this week.",
      tries: [onWebb && { label: "See what Webb is looking at", run: onWebb }],
      hint: "deep",
    },
    {
      title: "Stories, the sky above you, and time",
      text: "Some spacecraft have a story with their history and photos. Over me shows what’s in your sky, and the date moves time up to 30 days either way. Help has all of this, any time.",
      tries: [onStory && { label: "Read Hubble’s story", run: onStory }],
      hint: "more",
    },
  ];
  const step = steps[index]!;
  const last = index === steps.length - 1;

  // Shown once, even if they leave before the end.
  useEffect(markWelcomed, []);

  // Rings round the controls this step talks about.
  useEffect(() => {
    const root = document.documentElement;
    if (hidden || !step.hint) return;
    root.dataset.hint = step.hint;
    return () => {
      delete root.dataset.hint;
    };
  }, [hidden, step.hint]);

  // On phones the buttons above it make room.
  useEffect(() => {
    const card = ref.current;
    const root = document.documentElement;
    if (!card || hidden) return;
    const observer = new ResizeObserver(() => {
      root.style.setProperty("--welcome-height", `${card.offsetHeight}px`);
    });
    observer.observe(card);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--welcome-height");
    };
  }, [hidden]);

  const next = () => (last ? onClose() : setIndex(index + 1));

  return (
    <section ref={ref} className="welcome-card" aria-labelledby="welcome-title" hidden={hidden}>
      <p className="welcome-count">
        Welcome to Apogee <span aria-hidden="true">·</span> {index + 1} of {steps.length}
      </p>
      <h2 id="welcome-title">{step.title}</h2>
      <p>{step.text}</p>
      {step.tries.map(
        (one) =>
          one && (
            <button
              key={one.label}
              type="button"
              className="welcome-try"
              onClick={() => {
                one.run();
                next();
              }}
            >
              {one.label}
            </button>
          ),
      )}
      <div className="welcome-nav">
        {!last && (
          <button type="button" className="welcome-skip" onClick={onClose}>
            Skip
          </button>
        )}
        {index > 0 && (
          <button type="button" onClick={() => setIndex(index - 1)}>
            Back
          </button>
        )}
        <button type="button" onClick={next}>
          {last ? "Start exploring" : "Next"}
        </button>
      </div>
    </section>
  );
}
