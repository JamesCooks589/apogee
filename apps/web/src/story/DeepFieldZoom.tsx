import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ARRIVED,
  closeness,
  CORNER,
  EXPOSED,
  GROUND,
  HUBBLE,
  HUBBLE_SHAPE,
  PLOUGH,
  stageAt,
  stages,
  starAt,
  strengthOf,
  TURN,
  viewAt,
  type View,
} from "./deepField";

/** How long it takes to play from one end to the other. */
const LENGTH = 24_000;
const FOLDER = `${import.meta.env.BASE_URL}stories/deep-field/`;
/** The square around the patch never gets smaller than this, in pixels. */
const SMALLEST_SQUARE = 16;

const whole = new Intl.NumberFormat("en-GB", { maximumSignificantDigits: 2 });

/** Draws the stars you can see without a telescope, from the same file as the globe's sky. */
function drawStars(canvas: HTMLCanvasElement, stars: Int16Array, view: View) {
  const context = canvas.getContext("2d");
  const size = canvas.clientWidth;
  if (!context || !size) return;
  const ratio = Math.min(window.devicePixelRatio, 2);
  if (canvas.width !== Math.round(size * ratio)) {
    canvas.width = canvas.height = Math.round(size * ratio);
  }
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, size, size);
  context.translate(size / 2, size / 2);
  context.rotate((view.turn * Math.PI) / 180);
  const scale = size / view.span;

  // The Plough's outline, until it's too close to make out.
  const faint = Math.min(1, Math.max(0, (view.span - 0.5) / 0.5));
  if (faint > 0) {
    context.globalAlpha = faint;
    context.strokeStyle = "#4a5157";
    context.lineWidth = 1;
    context.beginPath();
    for (const [x, y] of PLOUGH) context.lineTo(x * scale, y * scale);
    context.stroke();
  }

  context.fillStyle = "#e4ebf0";
  for (let i = 0; i < stars.length; i += 4) {
    const spot = starAt(stars[i]! / 32767, stars[i + 1]! / 32767, stars[i + 2]! / 32767);
    if (!spot) continue;
    const [x, y] = [spot[0] * scale, spot[1] * scale];
    if (Math.hypot(x, y) > size * 0.75) continue;
    const light = 10 ** (-0.4 * (stars[i + 3]! / 1000));
    context.globalAlpha = Math.min(1, Math.max(0.4, 1.15 * light ** 0.18));
    context.beginPath();
    context.arc(x, y, Math.min(3.4, Math.max(0.75, 3.1 * light ** 0.2)), 0, 2 * Math.PI);
    context.fill();
  }
}

/** Zooms from the night sky into the spot Hubble looked at for ten days. */
export function DeepFieldZoom() {
  const [place, setPlace] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [stars, setStars] = useState<Int16Array>();
  const [size, setSize] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const view = viewAt(place);
  const stage = stageAt(place);
  const starlight = 1 - strengthOf(GROUND[0]!, view);

  useEffect(() => {
    let cancelled = false;
    fetch(`${import.meta.env.BASE_URL}stars.bin`)
      .then(async (response) => {
        if (!response.ok) throw new Error(`Stars answered ${response.status}`);
        const file = new Int16Array(await response.arrayBuffer());
        if (!cancelled) setStars(file);
      })
      .catch((error: unknown) => console.error(error));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const observer = new ResizeObserver(() => setSize(canvas.clientWidth));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (stars && size && starlight > 0) drawStars(canvasRef.current!, stars, viewAt(place));
  }, [stars, size, starlight, place]);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const passed = Math.max(0, now - last) / LENGTH;
      last = now;
      setPlace((from) => Math.min(1, from + passed));
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const isOver = place >= 1;
  const isPlaying = playing && !isOver;

  const onPress = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // One step at a time, without the movement between.
      const stops = [0, 0.3, ARRIVED, EXPOSED, 1];
      setPlace(stops.find((stop) => stop > place + 0.001) ?? 0);
      return;
    }
    if (isOver) setPlace(0);
    setPlaying(!isPlaying);
  };

  /** Puts something this wide on the sky in its place. */
  const placed = (span: number, strength: number): CSSProperties => ({
    opacity: strength,
    visibility: strength > 0 && span / view.span < 60 ? "visible" : "hidden",
    transform: `scale(${span / view.span})`,
  });
  const share = (1 / view.span) * 100;
  const square = Math.max(HUBBLE / view.span, size ? SMALLEST_SQUARE / size : 0);
  const exposed = Math.min(1, view.exposure * 4);
  const day = Math.min(10, 1 + Math.floor(view.exposure * 10));
  const times = closeness(view);

  return (
    <figure className="deep-zoom">
      <div className="deep-view" role="img" aria-label={`${stage.title}. ${stage.text}`}>
        {/* Everything in here turns together, around the middle of the view. */}
        <canvas ref={canvasRef} style={{ opacity: starlight }} />
        <div
          className="deep-sky"
          style={{
            transform: `rotate(${view.turn + TURN}deg) translate(${-view.x * share}%, ${-view.y * share}%)`,
          }}
        >
          <div className="deep-sky" style={{ transform: `rotate(${-TURN}deg)` }}>
            {GROUND.map((span, index) => (
              <img
                key={span}
                src={`${FOLDER}ground-${index + 1}.webp`}
                width={1200}
                height={1200}
                loading="lazy"
                alt=""
                style={placed(span, strengthOf(span, view))}
              />
            ))}
          </div>
          <div className="deep-hubble" style={placed(HUBBLE, exposed)}>
            <img
              srcSet={`${FOLDER}hubble-900.webp 900w, ${FOLDER}hubble-1800.webp 1800w`}
              sizes="min(100vw, 760px)"
              src={`${FOLDER}hubble-900.webp`}
              width={1800}
              height={1818}
              loading="lazy"
              alt=""
              style={{ filter: `brightness(${0.12 + 0.88 * view.exposure})` }}
            />
            <img
              className="deep-corner"
              src={`${FOLDER}corner.webp`}
              width={1197}
              height={1197}
              loading="lazy"
              alt=""
              style={{
                left: `${CORNER.left * 100}%`,
                top: `${(CORNER.top / HUBBLE_SHAPE) * 100}%`,
                width: `${CORNER.size * 100}%`,
                opacity: Math.min(1, Math.max(0, (HUBBLE / view.span - 1) * 2)),
              }}
            />
          </div>
        </div>
        <span
          className="deep-square"
          style={{
            width: `${square * 100}%`,
            transform: `translate(-50%, -50%) rotate(${view.turn + TURN}deg)`,
            opacity: 1 - exposed,
          }}
        />
        <span className="deep-readout" aria-hidden="true">
          {view.exposure > 0 && view.exposure < 1
            ? `Day ${day} of 10`
            : times > 1.5 && `${whole.format(times)} times closer`}
        </span>
      </div>
      <div className="deep-controls">
        <button type="button" onClick={onPress}>
          {isPlaying ? "Pause" : isOver ? "Start again" : "Zoom in"}
        </button>
        <input
          type="range"
          min="0"
          max="1000"
          value={Math.round(place * 1000)}
          aria-label="How far to zoom in"
          aria-valuetext={stage.title}
          style={{ "--done": `${place * 100}%` } as CSSProperties}
          onChange={(event) => {
            setPlaying(false);
            setPlace(event.target.valueAsNumber / 1000);
          }}
        />
      </div>
      <figcaption>
        {/* All of them, so the page below doesn't move when one is longer than the last. */}
        {stages.map((one) => (
          <p
            key={one.title}
            className={one === stage ? undefined : "waiting"}
            aria-hidden={one !== stage}
          >
            <strong>{one.title}</strong> {one.text}
          </p>
        ))}
      </figcaption>
    </figure>
  );
}
