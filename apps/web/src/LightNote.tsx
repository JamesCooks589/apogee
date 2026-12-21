import { useEffect, useState } from "react";
import { models } from "./satellites/models";

const CHECK_EVERY = 500;

/** What to know about the light on a satellite seen from a few metres away. */
export function LightNote({
  isInShadow,
  noradId,
}: {
  isInShadow: () => boolean;
  noradId?: number;
}) {
  const [shadowed, setShadowed] = useState(isInShadow);
  useEffect(() => {
    const timer = setInterval(() => setShadowed(isInShadow()), CHECK_EVERY);
    return () => clearInterval(timer);
  }, [isInShadow]);
  return shadowed
    ? "It’s in Earth’s shadow now, so it’s lit here to show it"
    : ((noradId !== undefined && models[noradId]?.sunlit) ??
        "Its solar panels turn to face the Sun as it goes round");
}
