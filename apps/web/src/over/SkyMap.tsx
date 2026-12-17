import { useEffect, useRef } from "react";
import type { Pass } from "./passes";
import { project, SIZE } from "./project";
import type { Look } from "./sky";
import { timeOf } from "./words";

export interface SkyDot extends Look {
  satellite: number;
  /** Drawn bigger, with its name. */
  name?: string | undefined;
}

interface SkyMapProps {
  dots: SkyDot[];
  pass: Pass | undefined;
  /** The time shown on the globe. */
  time: number;
  onChoose: (satellite: number) => void;
}

const CENTRE = SIZE / 2;
/** How close a click has to be to a dot, in pixels. */
const REACH = 12;

const BACKGROUND = "#0e1113";
const LINE = "#2d3236";
const TEXT = "#e4e7e9";
const QUIET = "#8e959b";
const ACCENT = "#ff6a2b";

const winds = [
  ["N", 0],
  ["E", 90],
  ["S", 180],
  ["W", 270],
] as const;

type Pen = CanvasRenderingContext2D;

function disc(pen: Pen, [x, y]: [number, number], radius: number, color: string) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, 2 * Math.PI);
  pen.fillStyle = color;
  pen.fill();
}

/** A label's middle, and half its width. */
type Spot = [x: number, y: number, half: number];

/**
 * Text with a dark edge, so it reads over dots, and kept inside the map. It goes above or below,
 * whichever is free of the others in `taken`, or is left out if neither is.
 */
function label(pen: Pen, text: string, x: number, heights: number[], taken: Spot[]) {
  const half = pen.measureText(text).width / 2;
  const middle = Math.min(SIZE - half - 2, Math.max(half + 2, x));
  const y = heights.find((height) =>
    taken.every(
      ([otherX, otherY, otherHalf]) =>
        Math.abs(otherX - middle) > otherHalf + half + 2 || Math.abs(otherY - height) > 13,
    ),
  );
  if (y === undefined) return;
  taken.push([middle, y, half]);
  pen.lineWidth = 4;
  pen.strokeStyle = BACKGROUND;
  pen.strokeText(text, middle, y);
  pen.fillStyle = TEXT;
  pen.fillText(text, middle, y);
}

function drawPass(pen: Pen, { path, start, end }: Pass, taken: Spot[]) {
  pen.beginPath();
  for (const moment of path) pen.lineTo(...project(moment));
  pen.strokeStyle = ACCENT;
  pen.lineWidth = 2;
  pen.stroke();
  // An arrowhead, to say which way it goes.
  const [x, y] = project(end);
  const [beforeX, beforeY] = project(path.at(-4) ?? start);
  const angle = Math.atan2(y - beforeY, x - beforeX);
  pen.beginPath();
  for (const turn of [0, 2.5, -2.5]) {
    pen.lineTo(x + 7 * Math.cos(angle + turn), y + 7 * Math.sin(angle + turn));
  }
  pen.fillStyle = ACCENT;
  pen.fill();
  const [startX, startY] = project(start);
  const side = startY > CENTRE ? 12 : -12;
  label(pen, timeOf(start.time), startX, [startY + side, startY - side], taken);
}

function draw(canvas: HTMLCanvasElement, { dots, pass, time }: Omit<SkyMapProps, "onChoose">) {
  const scale = Math.min(window.devicePixelRatio, 3);
  canvas.width = SIZE * scale;
  canvas.height = SIZE * scale;
  const pen = canvas.getContext("2d");
  if (!pen) return;
  pen.scale(scale, scale);
  pen.font = '500 12px "Archivo Variable", sans-serif';
  pen.textAlign = "center";
  pen.textBaseline = "middle";

  const edge = CENTRE - project({ azimuth: 0, elevation: 0 })[1];
  disc(pen, [CENTRE, CENTRE], edge, BACKGROUND);
  pen.strokeStyle = LINE;
  for (const elevation of [0, 30, 60]) {
    pen.beginPath();
    pen.arc(CENTRE, CENTRE, (edge * (90 - elevation)) / 90, 0, 2 * Math.PI);
    pen.stroke();
  }
  pen.fillStyle = QUIET;
  const taken: Spot[] = [];
  for (const [letter, azimuth] of winds) {
    const [x, y] = project({ azimuth, elevation: -7 });
    pen.fillText(letter, x, y);
    taken.push([x, y, 5]);
  }

  for (const dot of dots) if (!dot.name) disc(pen, project(dot), 1.3, "rgb(195 200 204 / 62%)");
  if (pass) drawPass(pen, pass, taken);
  const isPassing = ({ satellite }: SkyDot) =>
    pass?.satellite === satellite && time >= pass.start.time && time <= pass.end.time;
  const named = dots.filter(({ name }) => name);
  // The one passing over gets first pick of where its name goes.
  for (const dot of named.sort((a, b) => Number(isPassing(b)) - Number(isPassing(a)))) {
    const [x, y] = project(dot);
    disc(pen, [x, y], isPassing(dot) ? 5 : 3, isPassing(dot) ? ACCENT : TEXT);
    label(pen, dot.name ?? "", x, [y - 13, y + 13], taken);
  }
}

/** The whole sky from one place, with every satellite that's up and the way a pass will go. */
export function SkyMap({ dots, pass, time, onChoose }: SkyMapProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) draw(ref.current, { dots, pass, time });
  }, [dots, pass, time]);

  const chooseAt = (clickX: number, clickY: number) => {
    let best: number | undefined;
    let bestDistance = REACH;
    for (const dot of dots) {
      const [x, y] = project(dot);
      const distance = Math.hypot(x - clickX, y - clickY) - (dot.name ? 4 : 0);
      if (distance < bestDistance) [best, bestDistance] = [dot.satellite, distance];
    }
    if (best !== undefined) onChoose(best);
  };

  return (
    <figure className="sky-map">
      <canvas
        ref={ref}
        role="img"
        aria-label={`The sky, with ${dots.length} satellites above the horizon`}
        onClick={({ nativeEvent }) => chooseAt(nativeEvent.offsetX, nativeEvent.offsetY)}
      />
      <figcaption>
        The edge is the horizon and the middle is straight up. East is on the left, as it is when
        you lie on your back with your head to the north. The long arc is the geostationary ring.
      </figcaption>
    </figure>
  );
}
