import { useState, type CSSProperties, type ReactNode } from "react";
import { StoryImage, type StoryPicture } from "./StoryPicture";

interface BeforeAfterProps {
  before: StoryPicture;
  after: StoryPicture;
  beforeAlt: string;
  afterAlt: string;
  /** What the slider does, for screen readers. */
  label: string;
  children: ReactNode;
}

const SIZES = "min(100vw, 760px)";

/** Two pictures of the same thing on top of each other, with a line to drag between them. */
export function BeforeAfter(props: BeforeAfterProps) {
  const { before, after, beforeAlt, afterAlt, label, children } = props;
  const [share, setShare] = useState(50);
  return (
    <figure className="before-after">
      <div className="pair" style={{ "--share": `${share}%` } as CSSProperties}>
        <StoryImage picture={after} alt={afterAlt} sizes={SIZES} />
        <div className="before">
          <StoryImage picture={before} alt={beforeAlt} sizes={SIZES} />
        </div>
        <input
          type="range"
          min="0"
          max="100"
          value={share}
          aria-label={label}
          aria-valuetext={`${share}% before, ${100 - share}% after`}
          onChange={(event) => setShare(event.target.valueAsNumber)}
        />
        <span className="divider" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="24" height="24">
            <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" />
          </svg>
        </span>
      </div>
      <figcaption>{children}</figcaption>
    </figure>
  );
}
