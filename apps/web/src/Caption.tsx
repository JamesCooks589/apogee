import { useState } from "react";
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
  /** Say that satellites can be selected. */
  hint: boolean;
}

export function Caption({ satellites, shown, hint }: CaptionProps) {
  const fetchedAt = Date.parse(satellites.fetchedAt);
  const [openedAt] = useState(Date.now);
  const age = openedAt - fetchedAt;
  return (
    <p className="caption">
      <span>
        {shown !== undefined && `${shown.toLocaleString("en")} of `}
        {satellites.count.toLocaleString("en")} active satellites
      </span>
      {hint && <span>Select one to see its orbit</span>}
      {age < STALE_AFTER ? (
        <span>Orbits from CelesTrak, updated {dateFormat.format(fetchedAt)}</span>
      ) : (
        <span className="stale">
          Orbits from CelesTrak are {Math.floor(age / DAY)} days old, so positions may be off
        </span>
      )}
    </p>
  );
}
