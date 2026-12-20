import { ModelPlayer } from "./ModelPlayer";
import { stepAt, steps, stops } from "./webbStages";

const create = (canvas: HTMLCanvasElement) =>
  import("./webbScene").then(({ createWebbScene }) => createWebbScene(canvas));

/** Unfolds Webb in the order it happened. */
export function WebbUnfolder() {
  return (
    <ModelPlayer
      create={create}
      length={42_000}
      stages={steps}
      stageAt={(place) => stepAt(place).index}
      stops={stops}
      start="Unfold it"
      label="How far Webb has unfolded"
      describe={({ when }) => `A model of the Webb telescope, as it was on ${when}.`}
    />
  );
}
