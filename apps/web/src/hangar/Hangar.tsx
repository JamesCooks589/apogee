import { useEffect, useRef, useState } from "react";
import { smallFleets } from "../satellites/models";
import { storyAddress } from "../story/stories";
import {
  hangar,
  places,
  visitorsIn,
  withoutModelIn,
  type HangarModel,
  type Place,
} from "./hangarModels";
import { HangarView } from "./HangarView";

const BASE = import.meta.env.BASE_URL;

/** For a satellite that shares a model with ones somewhere else. */
const placeNames: Record<Place, string> = {
  earth: "round Earth",
  l1: "at L1",
  l2: "at L2",
  moon: "at the Moon",
};

const list = new Intl.ListFormat("en", { type: "conjunction" });

/** Its place on the globe, close up, or one of its fleet's. */
function globeLink({ target, fleetSlug }: Pick<HangarModel, "target" | "fleetSlug">): string {
  if (fleetSlug) return `${BASE}?fleet=${fleetSlug}&view=close`;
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
  /** A small fleet worth seeing together on the globe, if it's one of those. */
  const together = smallFleets.find(({ files }) => files.includes(chosen.file));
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

  const card = (model: HangarModel) => (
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
        {model.fleet && <span className="hangar-count">{model.fleet.length} built alike</span>}
        {model.fleetSlug && <span className="hangar-count">Thousands built alike</span>}
      </button>
    </li>
  );

  const group = ({ place, title, about, also }: (typeof places)[number]) => {
    const models = hangar.filter((model) => model.where === place);
    const visitors = visitorsIn(place);
    const missing = withoutModelIn(place);
    if (!models.length && !visitors.length) return null;
    return (
      <section key={place} aria-labelledby={`hangar-${place}`}>
        <h2 id={`hangar-${place}`}>{title}</h2>
        <p className="hangar-about">{about}</p>
        <ul className="hangar-list">
          {models.map(card)}
          {/* Not a second copy: a way to the model they share, filed where the rest are. */}
          {visitors.map(({ model, names }) => (
            <li key={`${model.slug}-here`}>
              <button type="button" className="hangar-visitor" onClick={() => choose(model)}>
                <img
                  src={`${BASE}models/thumbs/${model.slug}.webp`}
                  alt=""
                  width={240}
                  height={180}
                  loading="lazy"
                />
                <span className="hangar-name">{list.format(names)}</span>
                <span className="hangar-purpose">
                  {model.away ?? `Built the same as ${model.name}`}
                </span>
                <span className="hangar-count">See the {model.name} model</span>
              </button>
            </li>
          ))}
        </ul>
        {missing.length > 0 && (
          <p className="hangar-missing">
            {also}, without a model yet:{" "}
            {missing.map(({ slug, name }, index) => (
              <span key={slug}>
                {index > 0 && (index === missing.length - 1 ? " and " : ", ")}
                <a href={`${BASE}?craft=${slug}`}>{name}</a>
              </span>
            ))}
          </p>
        )}
      </section>
    );
  };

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
            {chosen.basic && (
              <p className="hangar-basic">
                <strong>A basic model, for illustration.</strong> It’s built from {chosen.sizes}, so
                it’s about the right size, but its layout is simplified and it has none of the real
                details.
                {chosen.fleetSlug &&
                  " So many were built to this design that one shape stands for all of them."}
              </p>
            )}
            {chosen.fleet && (
              <nav
                className="hangar-fleet"
                aria-label={`Fly to one of the ${chosen.name} satellites`}
              >
                <p className="hangar-alike">
                  <strong>
                    Not a stand-in:{" "}
                    {chosen.fleet.length === 2 ? "both" : `all ${chosen.fleet.length}`} were built
                    to this design.
                  </strong>{" "}
                  {chosen.alike}
                </p>
                <p>Fly to one:</p>
                <ul>
                  {chosen.fleet.map(({ target, name, where }) => (
                    <li key={target}>
                      <a className="button" href={globeLink({ target })}>
                        {name}
                        {where !== chosen.where && (
                          <span className="hangar-away">{placeNames[where]}</span>
                        )}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            <div className="hangar-actions">
              {!chosen.fleet && (
                <a className="button" href={globeLink(chosen)}>
                  {chosen.fleetSlug ? "See one live" : "See it live"}
                </a>
              )}
              {together && (
                <a className="button" href={`${BASE}?show=${together.slug}`}>
                  Show every {together.name} on the globe
                </a>
              )}
              {chosen.fleetSlug && (
                <a className="button" href={`${BASE}?show=${chosen.fleetSlug}`}>
                  Show all of them
                </a>
              )}
              {story && (
                <a className="button" href={`${BASE}${story}`}>
                  Read its story
                </a>
              )}
            </div>
            <p className="hangar-credit">
              {chosen.basic ? "Shape" : "Model"}: <a href={chosen.credit.at}>{chosen.credit.by}</a>.{" "}
              {chosen.owner ?? "NASA"} doesn’t endorse this project.
            </p>
          </article>
          <div className="hangar-all">{places.map(group)}</div>
        </div>
      </main>
    </div>
  );
}
