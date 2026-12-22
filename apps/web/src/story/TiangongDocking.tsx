import { PlayerControls, usePlayer } from "./Player";
import { layoutAt, stageAt, stages, stops, type Placed } from "./tiangongStages";

/** The hub's radius, where modules meet it, in metres. Everything here is in metres. */
const HUB = 1.6;

interface Part {
  /** Along the module from its docking end, and half its width. */
  from: number;
  to: number;
  half: number;
}

/** A module drawn pointing right from its docking end, with its solar wings across it. */
interface Shape {
  parts: Part[];
  wings?: { at: number; wide: number; reach: number };
}

// About right in size and shape, from the lengths CMSA gives: 16.6 m, 17.9 m and 4.2 m wide.
const LAB: Shape = {
  parts: [
    { from: 0, to: 1.2, half: 1 },
    { from: 1.2, to: 12.4, half: 2.1 },
    { from: 12.4, to: 17.9, half: 1.5 },
  ],
  wings: { at: 14.2, wide: 3, reach: 22 },
};

const SHENZHOU: Shape = {
  parts: [
    { from: 0, to: 2.8, half: 1.1 },
    { from: 2.8, to: 5.3, half: 1.3 },
    { from: 5.3, to: 8.3, half: 1.4 },
  ],
  wings: { at: 6, wide: 1.6, reach: 8 },
};

const TIANZHOU: Shape = {
  parts: [{ from: 0, to: 10.6, half: 1.7 }],
  wings: { at: 8.6, wide: 1.8, reach: 8.5 },
};

function Module({ shape, className }: { shape: Shape; className?: string }) {
  const { parts, wings } = shape;
  return (
    <g className={className}>
      {wings &&
        [1, -1].map((side) => (
          <rect
            key={side}
            className="dock-wing"
            x={wings.at}
            y={side > 0 ? 1.4 : -wings.reach}
            width={wings.wide}
            height={wings.reach - 1.4}
          />
        ))}
      {parts.map(({ from, to, half }) => (
        <rect
          key={from}
          className="dock-body"
          x={from}
          y={-half}
          width={to - from}
          height={half * 2}
          rx={Math.min(0.6, half / 2)}
        />
      ))}
    </g>
  );
}

/** A module at its place around the hub. */
function Around({ placed, shape, picked }: { placed: Placed; shape: Shape; picked: boolean }) {
  return (
    <g
      transform={`rotate(${placed.angle}) translate(${HUB + placed.away} 0)`}
      opacity={Math.min(1, 1.6 - placed.away / 30)}
    >
      <Module shape={shape} className={picked ? "dock-moving" : undefined} />
    </g>
  );
}

const TIANHE: Shape = {
  parts: [
    { from: HUB, to: 5.8, half: 1.4 },
    { from: 5.8, to: 13.6, half: 2.1 },
    { from: 13.6, to: 16.6, half: 1.4 },
  ],
  wings: { at: 9.4, wide: 2.6, reach: 13 },
};

/** Puts Tiangong together in the order it happened, seen from above. */
export function TiangongDocking() {
  const player = usePlayer({ length: 24_000, stops });
  const { place } = player;
  const stage = stages[stageAt(place)]!;
  const { wentian, mengtian, shenzhou, tianzhou, moving } = layoutAt(place);
  return (
    <figure className="player dock-player">
      <div className="dock-view">
        <svg
          viewBox="-32 -25 64 50"
          role="img"
          aria-label={`Tiangong seen from above, as it was in ${stage.when}.`}
        >
          {shenzhou !== undefined && (
            <Around
              placed={{ angle: 180, away: shenzhou }}
              shape={SHENZHOU}
              picked={moving === "visitors"}
            />
          )}
          {tianzhou !== undefined && (
            <g transform={`translate(${16.6 + tianzhou - HUB} 0)`}>
              <Around
                placed={{ angle: 0, away: 0 }}
                shape={TIANZHOU}
                picked={moving === "visitors"}
              />
            </g>
          )}
          {wentian && <Around placed={wentian} shape={LAB} picked={moving === "wentian"} />}
          {mengtian && <Around placed={mengtian} shape={LAB} picked={moving === "mengtian"} />}
          <Module shape={TIANHE} />
          <circle className="dock-body" r={HUB} />
          <text className="dock-label" x="9" y="-3.2">
            Tianhe
          </text>
          {wentian?.away === 0 && wentian.angle === 90 && (
            <text className="dock-label" x="3" y="10">
              Wentian
            </text>
          )}
          {mengtian?.away === 0 && mengtian.angle === 270 && (
            <text className="dock-label" x="3" y="-9">
              Mengtian
            </text>
          )}
        </svg>
        <span className="player-readout" aria-hidden="true">
          {stage.when}
        </span>
      </div>
      <PlayerControls
        player={player}
        start="Put it together"
        label="How much of Tiangong is put together"
        stages={stages}
        stage={stage}
      />
    </figure>
  );
}
