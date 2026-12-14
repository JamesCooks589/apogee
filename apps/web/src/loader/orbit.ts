/** A circle on screen, in CSS pixels. */
export interface ScreenCircle {
  x: number;
  y: number;
  radius: number;
}

/**
 * The loader's orbit, laid out to wrap the definition. Earth sits at a focus, as in a real orbit:
 * wide screens put it on the left with the apogee on the right, tall screens run bottom to top.
 */
export interface OrbitLayout {
  width: number;
  height: number;
  tall: boolean;
  /** Semi-major and semi-minor axes. */
  a: number;
  b: number;
  earth: ScreenCircle;
  /** Size multiplier for the definition, so it always fits inside the orbit. */
  textScale: number;
}

export function layoutOrbit(width: number, height: number): OrbitLayout {
  const tall = width < height;
  let a: number;
  let b: number;
  if (tall) {
    b = Math.min(width / 2 - 14, 300);
    a = Math.min(height * 0.43, b * 1.85);
  } else {
    a = Math.min(width * 0.42, 660);
    b = Math.min(height * 0.43, a * 0.6);
  }
  // Very square windows would otherwise give a near circle, which has no far point to speak of.
  b = Math.min(b, a * 0.8);

  const focus = Math.sqrt(a * a - b * b);
  const radius = Math.max(9, a * 0.028);
  const textScale = tall
    ? Math.min(1, Math.max(0.6, b / 260))
    : Math.min(1.35, Math.max(0.58, Math.min(a / 450, b / 265)));

  return {
    width,
    height,
    tall,
    a,
    b,
    earth: tall
      ? { x: width / 2, y: height / 2 + focus, radius }
      : { x: width / 2 - focus, y: height / 2, radius },
    textScale,
  };
}

/**
 * Where the satellite is on its ellipse after a share of the trip from perigee (0) to apogee (1).
 * Solves Kepler's equation, so it whips past Earth and slows towards the far point.
 */
export function eccentricAnomaly(progress: number, eccentricity: number): number {
  const mean = Math.PI * Math.min(1, Math.max(0, progress));
  let angle = Math.PI;
  for (let i = 0; i < 12; i++) {
    angle -= (angle - eccentricity * Math.sin(angle) - mean) / (1 - eccentricity * Math.cos(angle));
  }
  return angle;
}

export function pointOnOrbit(layout: OrbitLayout, angle: number): { x: number; y: number } {
  const { width, height, tall, a, b } = layout;
  const along = -a * Math.cos(angle);
  const across = -b * Math.sin(angle);
  return tall
    ? { x: width / 2 + across, y: height / 2 - along }
    : { x: width / 2 + along, y: height / 2 + across };
}

export function eccentricity({ a, b }: OrbitLayout): number {
  return Math.sqrt(1 - (b * b) / (a * a));
}

/** SVG path from perigee to the given angle. */
export function travelledPath(layout: OrbitLayout, angle: number): string {
  const start = pointOnOrbit(layout, 0);
  const end = pointOnOrbit(layout, angle);
  const [rx, ry] = layout.tall ? [layout.b, layout.a] : [layout.a, layout.b];
  return `M${start.x} ${start.y}A${rx} ${ry} 0 0 1 ${end.x} ${end.y}`;
}
