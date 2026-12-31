import { useEffect, useRef, useState } from "react";
import { storyAddress } from "../story/stories";
import { hangar, type HangarModel } from "./hangarModels";
import { HangarView } from "./HangarView";

const BASE = import.meta.env.BASE_URL;

/** Its place on the globe, close up. */
function globeLink({ target }: Pick<HangarModel, "target">): string {
  const which = typeof target === "number" ? `sat=${target}` : `craft=${target}`;
  return `${BASE}?${which}&view=close`;
}

interface HangarProps {
  /** The one shown first, from the page's address. */
  first: string | undefined;
}

/** Every 3D model in one place, to pick from and turn round. */
export function Hangar({ first }: HangarProps) {
  const [chosen, setChosen] = useState(
    () => hangar.find(({ slug }) => slug === first) ?? hangar[0]!,
  );
  const story = storyAddress(chosen.target);
  /** Whether the visitor picked one, rather than it being the first shown. */
  const picked = useRef(false);

  const choose = (model: HangarModel) => {
    picked.current = true;
    setChosen(model);
    const url = new URL(window.location.href);
    url.searchParams.set("model", model.slug);
    window.history.replaceState(window.history.state, "", url);
  };

  // On phones the list is below the view, so go back up to the top, where the model is. Once the new
  // one's words are in, so the page doesn't change height on the way.
  useEffect(() => {
    if (!picked.current) return;
    const view = document.querySelector(".hangar-chosen");
    if (!view || view.getBoundingClientRect().top >= 0) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
  }, [chosen]);

  const group = (where: HangarModel["where"], title: string) => (
    <section aria-labelledby={`hangar-${where}`}>
      <h2 id={`hangar-${where}`}>{title}</h2>
      <ul className="hangar-list">
        {hangar
          .filter((model) => model.where === where)
          .map((model) => (
            <li key={model.slug}>
              <button type="button" aria-pressed={model === chosen} onClick={() => choose(model)}>
                <img
                  src={`${BASE}models/thumbs/${model.slug}.webp`}
                  alt=""
                  width={240}
                  height={180}
                  loading="lazy"
                />
                <span className="hangar-name">{model.name}</span>
                <span className="hangar-purpose">{model.purpose}</span>
              </button>
            </li>
          ))}
      </ul>
    </section>
  );

  return (
    <div className="hangar">
      <header className="hangar-top">
        <a className="hangar-home" href={BASE}>
          Apogee
        </a>
        <a className="hangar-back" href={BASE}>
          Back to the globe
        </a>
      </header>
      <main>
        <div className="hangar-intro">
          <h1>The hangar</h1>
          <p>
            Every spacecraft Apogee has a 3D model of, in one place. Pick one and drag it to turn it
            round, then see it where it is right now.
          </p>
        </div>
        <div className="hangar-layout">
          <article className="hangar-chosen" aria-live="polite">
            <HangarView key={chosen.slug} model={chosen} />
            <h2>{chosen.name}</h2>
            <p className="hangar-purpose">{chosen.purpose}</p>
            <p>{chosen.text}</p>
            <p className="hangar-size">{chosen.size}.</p>
            {chosen.fleet && (
              <nav
                className="hangar-fleet"
                aria-label={`Fly to one of the ${chosen.name} satellites`}
              >
                <p>
                  {chosen.fleet.length === 2 ? "Both" : `All ${chosen.fleet.length}`} are built the
                  same. Fly to one:
                </p>
                <ul>
                  {chosen.fleet.map(({ target, name }) => (
                    <li key={target}>
                      <a className="button" href={globeLink({ target })}>
                        {name}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            <div className="hangar-actions">
              {!chosen.fleet && (
                <a className="button" href={globeLink(chosen)}>
                  See it live
                </a>
              )}
              {story && (
                <a className="button" href={`${BASE}${story}`}>
                  Read its story
                </a>
              )}
            </div>
            <p className="hangar-credit">
              Model: <a href={chosen.credit.at}>{chosen.credit.by}</a>. NASA doesn’t endorse this
              project.
            </p>
          </article>
          <div className="hangar-all">
            {group("earth", "Around Earth")}
            {group("beyond", "Further out")}
          </div>
        </div>
      </main>
    </div>
  );
}
