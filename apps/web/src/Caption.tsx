import { useState } from "react";
import { regions, WEBB, type Region } from "./deepspace/crafts";
import { models } from "./satellites/models";
import { LightNote } from "./LightNote";
import type { SatelliteInfo } from "./satellites/createSatellites";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const DAY = 24 * 60 * 60 * 1000;
/** Low orbits drift by several kilometres a day once their data stops being refreshed. */
const STALE_AFTER = 2 * DAY;

interface CaptionProps {
  satellites: SatelliteInfo;
  /** How many are showing, with a filter on. */
  shown: number | undefined;
  /** Whether only what's over the visitor is showing. */
  over: boolean;
  /** Whether a satellite is selected, so its lines need explaining. */
  selected: boolean;
  /** Its catalogue number, if there is one. */
  noradId?: number;
  /** Whether that's a telescope with a line to what it's looking at. */
  aimed: boolean;
  /** What's in view, when zoomed out past the Moon. */
  region: Region | "moon" | undefined;
  /** Whether the view has gone in to look at a spacecraft there, or at a satellite. */
  close: boolean;
  /** Whether the Earth is keeping the Sun off that satellite. */
  isInShadow: () => boolean;
  /** The spacecraft out past the Moon that's selected, if one is. */
  craft?: number;
}

export function Caption({
  satellites,
  shown,
  over,
  selected,
  aimed,
  region,
  close,
  isInShadow,
  noradId,
  craft,
}: CaptionProps) {
  const fetchedAt = Date.parse(satellites.fetchedAt);
  const [openedAt] = useState(Date.now);
  const age = openedAt - fetchedAt;
  if (close) {
    return (
      <p className="caption">
        <span>
          {selected ? (
            <LightNote isInShadow={isInShadow} noradId={noradId} />
          ) : craft === WEBB ? (
            "The mirror side never sees the Sun, so it’s lit here to show it"
          ) : (
            "It’s lit from where the Sun really is"
          )}
        </span>
        <span>
          {selected && noradId !== undefined && models[noradId]?.basic
            ? `A basic shape for illustration, built from ${models[noradId]!.sizes}`
            : "Model from NASA"}
        </span>
      </p>
    );
  }
  if (region === "moon") {
    return (
      <p className="caption">
        <span>Orbits are to scale, and dots aren’t</span>
        <span>Map from NASA, and positions from its JPL</span>
      </p>
    );
  }
  if (region) {
    return (
      <p className="caption">
        <span>{regions[region].caption}</span>
        <span>Positions from NASA’s JPL</span>
      </p>
    );
  }
  return (
    <p className="caption">
      {/* Old data needs the room more than the count does, once one is selected. */}
      {!(selected && age >= STALE_AFTER) && (
        <span>
          {over && "Only what’s above your horizon, out of "}
          {shown !== undefined && `${shown.toLocaleString("en")} of `}
          {satellites.count.toLocaleString("en")} active satellites
        </span>
      )}
      <span>
        {selected
          ? `The pale band is the ground it passes over next${aimed ? ", and the line is where it’s looking" : ""}`
          : "Select one to see its orbit"}
      </span>
      {age >= STALE_AFTER ? (
        <span className="stale">
          Orbits are {Math.floor(age / DAY)} days old, so positions may be off
        </span>
      ) : (
        // The info panel credits CelesTrak, and there isn't room for both.
        !selected && <span>Orbits from CelesTrak, updated {dateFormat.format(fetchedAt)}</span>
      )}
    </p>
  );
}
