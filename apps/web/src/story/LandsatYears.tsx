import { vegas } from "./landsatPictures";
import { blendAt, stops, yearAt, years } from "./vegasYears";
import { PlayerControls, usePlayer } from "./Player";
import { StoryImage } from "./StoryPicture";

/** Las Vegas from 1972 to 2024, one picture from each Landsat, to play or drag through. */
export function LandsatYears() {
  const player = usePlayer({ length: 27_000, stops });
  const { place } = player;
  const stage = years[yearAt(place)]!;
  const { from, to, mix } = blendAt(place);
  return (
    <figure className="player years-player">
      <div className="years-view" role="img" aria-label={`Las Vegas from above in ${stage.year}.`}>
        {/* All of them, so they've loaded by the time they're needed. */}
        {years.map(({ year }, index) => (
          <div
            key={year}
            className="years-frame"
            style={{ opacity: index === from ? 1 : index === to ? mix : 0 }}
            aria-hidden="true"
          >
            <StoryImage picture={vegas(year)} alt="" sizes="min(100vw, 1000px)" />
          </div>
        ))}
        <span className="player-readout" aria-hidden="true">
          {stage.year}
        </span>
      </div>
      <PlayerControls
        player={player}
        start="Play 52 years"
        label="Which year of Las Vegas to show"
        stages={years}
        stage={stage}
      />
    </figure>
  );
}
