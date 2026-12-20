import { kindOf } from "../deepspace/schedule";
import { Travelled } from "./SinceOpened";
import type { StoryProps } from "./stories";

/** It goes round the Sun with the Earth, a little further out. From JPL Horizons, December 2026. */
const KM_PER_HOUR = 30.3 * 3600;

/** How far Webb has flown while the story was being read, and what it's looking at. */
export function WebbSinceOpened({ clock, moment }: Pick<StoryProps, "clock" | "moment">) {
  const now = moment?.now;
  return (
    <Travelled name="Webb" speed={KM_PER_HOUR} where=" around the Sun">
      {clock.isLive() && now?.target && (
        <p>
          Scheduled to look at right now:{" "}
          {kindOf(now).replace(/^(An?|Many|The) /, (word) => word.toLowerCase())}
          {now.constellation && `, in ${now.constellation}`}.
        </p>
      )}
    </Travelled>
  );
}
