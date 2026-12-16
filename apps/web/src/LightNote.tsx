import { useEffect, useState } from "react";

const CHECK_EVERY = 500;

/** What to know about the light on a satellite seen from a few metres away. */
export function LightNote({ isInShadow }: { isInShadow: () => boolean }) {
  const [shadowed, setShadowed] = useState(isInShadow);
  useEffect(() => {
    const timer = setInterval(() => setShadowed(isInShadow()), CHECK_EVERY);
    return () => clearInterval(timer);
  }, [isInShadow]);
  return shadowed
    ? "It’s in Earth’s shadow now, so it’s lit here to show it"
    : "Its solar panels turn to face the Sun as it goes round";
}
