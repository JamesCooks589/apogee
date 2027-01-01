import { useRef } from "react";
import { placeOf, type LandingSite } from "./landing/sites";
import type { Clock } from "./scene/clock";
import type { SceneHandle } from "./scene/createScene";
import { ShareButton } from "./ShareButton";
import { usePanelInsets } from "./usePanelInsets";
import "./InfoPanel.css";

interface SitePanelProps {
  scene: SceneHandle;
  clock: Clock;
  site: LandingSite;
  expanded: boolean;
  onExpand: (expanded: boolean) => void;
  /** Back to the Moon and its list of sites. */
  onBack: () => void;
  onClose: () => void;
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

const measuredBy: Record<LandingSite["measured"], { name: string; at: string }> = {
  lroc: { name: "LRO’s camera team", at: "https://lroc.im-ldi.com/images/938" },
  nasa: {
    name: "NASA",
    at: "https://www.nasa.gov/missions/lro/nasas-lro-images-intuitive-machines-odysseus-lander/",
  },
  wikipedia: {
    name: "Wikipedia",
    at: "https://en.wikipedia.org/wiki/List_of_artificial_objects_on_the_Moon",
  },
};

/** Where something landed on the Moon, and what it did there. Give it a key for each site. */
export function SitePanel({
  scene,
  clock,
  site,
  expanded,
  onExpand,
  onBack,
  onClose,
}: SitePanelProps) {
  const ref = useRef<HTMLElement>(null);
  usePanelInsets(ref, scene, true);
  const source = measuredBy[site.measured];

  return (
    <section ref={ref} className={expanded ? "info expanded" : "info"} aria-labelledby="info-name">
      <header>
        <h2 id="info-name">{site.name}</h2>
        <p>
          {site.crewed ? "Crewed landing" : "Robotic landing"},{" "}
          {dateFormat.format(Date.parse(`${site.landed}T12:00:00Z`))}
        </p>
        <button type="button" className="close" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" />
          </svg>
        </button>
      </header>

      <p className="about">{site.text}</p>
      {site.still && <p className="about">{site.still}</p>}
      <p className="read-more">
        <a href={`https://en.wikipedia.org/wiki/${site.article}`}>
          Read more: {site.name} on Wikipedia
        </a>
      </p>

      <button type="button" className="approach" onClick={onBack}>
        All landing sites
      </button>

      <div className="actions">
        <button
          type="button"
          className="more"
          aria-expanded={expanded}
          onClick={() => onExpand(!expanded)}
        >
          {expanded ? "Fewer details" : "Details"}
        </button>
        <ShareButton name={site.name} target={`site:${site.slug}`} clock={clock} />
      </div>

      <dl className="facts">
        <dt>Where</dt>
        <dd>{site.place}</dd>
        <dt>Sent by</dt>
        <dd>{site.by}</dd>
        <dt>Position</dt>
        <dd>
          {site.rough && "About "}
          {placeOf(site)}
        </dd>
      </dl>

      <p className="sources">
        Position from <a href={source.at}>{source.name}</a>
        {site.rough && ", only known to within a few kilometres"}, and map from NASA’s{" "}
        <a href="https://svs.gsfc.nasa.gov/4720">CGI Moon Kit</a>
      </p>
    </section>
  );
}
