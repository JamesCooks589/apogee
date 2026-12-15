/** A dot with a name to place beside it. */
export interface Label {
  x: number;
  y: number;
  /** The size of its name. */
  width: number;
  height: number;
  /** Where its name is now. It stays there while it fits, so names don't jump about. */
  side: Side | undefined;
}

export type Side = "right" | "left" | "above" | "below";

const SIDES: Side[] = ["right", "left", "below", "above"];

/** Between a dot's middle and its name, and the room each dot keeps clear, in CSS pixels. */
export const GAP = 12;
const DOT = 7;

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function boxFor({ x, y, width, height }: Label, side: Side): Box {
  const left = side === "right" ? x + GAP : side === "left" ? x - GAP - width : x - width / 2;
  const top = side === "below" ? y + GAP - 2 : side === "above" ? y - GAP + 2 - height : y - 9;
  return { left, top, right: left + width, bottom: top + height };
}

const touch = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * Picks a side of each dot for its name, so that names don't cover each other or other dots. The
 * first ones get the best places. Undefined means there's no room for it. Anything in covered is
 * already taken.
 */
export function placeNames(
  labels: Label[],
  width: number,
  height: number,
  covered: Box[] = [],
): (Side | undefined)[] {
  const dots = labels.map(({ x, y }) => ({
    left: x - DOT,
    top: y - DOT,
    right: x + DOT,
    bottom: y + DOT,
  }));
  const placed = [...covered];
  return labels.map((label, index) => {
    const sides = label.side ? [label.side, ...SIDES] : SIDES;
    const side = sides.find((candidate) => {
      const box = boxFor(label, candidate);
      if (box.left < 4 || box.right > width - 4 || box.top < 0 || box.bottom > height) return false;
      if (placed.some((other) => touch(box, other))) return false;
      return !dots.some((dot, other) => other !== index && touch(box, dot));
    });
    if (side) placed.push(boxFor(label, side));
    return side;
  });
}
