import { useState, type ReactNode } from "react";
import { StoryImage, type StoryPicture } from "./StoryPicture";

export interface Sight {
  name: string;
  /** On its button. */
  short: string;
  light: StoryPicture;
  xray: StoryPicture;
  lightAlt: string;
  xrayAlt: string;
  /** What there is to see in each. */
  eyes: ReactNode;
  chandra: ReactNode;
}

const SIZES = "min(100vw, 760px)";

/** The same patch of sky as our eyes see it and as Chandra does, with a switch between them. */
export function XraySwitch({ sights }: { sights: Sight[] }) {
  const [which, setWhich] = useState(0);
  const [xray, setXray] = useState(false);
  const sight = sights[which]!;
  return (
    <figure className="xray-switch">
      <div className="xray-view">
        <div aria-hidden={xray}>
          <StoryImage
            key={sight.light.file}
            picture={sight.light}
            alt={sight.lightAlt}
            sizes={SIZES}
          />
        </div>
        <div className="xray-layer" data-shown={xray} aria-hidden={!xray}>
          <StoryImage
            key={sight.xray.file}
            picture={sight.xray}
            alt={sight.xrayAlt}
            sizes={SIZES}
          />
        </div>
      </div>
      <div className="xray-controls">
        <div className="xray-light" role="group" aria-label="Which light to show">
          <button type="button" aria-pressed={!xray} onClick={() => setXray(false)}>
            What our eyes see
          </button>
          <button type="button" aria-pressed={xray} onClick={() => setXray(true)}>
            What Chandra sees
          </button>
        </div>
        <div className="xray-sights" role="group" aria-label="What to look at">
          {sights.map(({ name, short }, index) => (
            <button
              key={name}
              type="button"
              aria-pressed={index === which}
              onClick={() => setWhich(index)}
            >
              {short}
            </button>
          ))}
        </div>
      </div>
      <figcaption aria-live="polite">
        <strong>{sight.name}</strong>
        {xray ? sight.chandra : sight.eyes}
      </figcaption>
    </figure>
  );
}
