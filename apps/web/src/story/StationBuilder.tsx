import { ModelPlayer } from "./ModelPlayer";
import { arrivals, deliveries, deliveryAt } from "./stationStages";

const create = (canvas: HTMLCanvasElement) =>
  import("./stationScene").then(({ createStationScene }) => createStationScene(canvas));

/** Puts the space station together in the order it happened. */
export function StationBuilder() {
  return (
    <ModelPlayer
      create={create}
      length={50_000}
      stages={deliveries}
      stageAt={(place) => deliveryAt(place).index}
      stops={arrivals}
      start="Build it"
      label="How much of the station is built"
      describe={({ when }) => `A model of the space station, as it was in ${when}.`}
      // So there's the first piece to see rather than empty space.
      least={0.7 / deliveries.length}
    />
  );
}
