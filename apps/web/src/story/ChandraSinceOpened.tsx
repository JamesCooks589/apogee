import { useEffect, useState } from "react";
import { Travelled } from "./SinceOpened";
import type { StoryProps } from "./stories";

/** On average, in km. */
const MOON = 384_400;

const whole = new Intl.NumberFormat("en-GB", { maximumSignificantDigits: 2 });

/** How far Chandra has gone while the story was being read, and how high it is. */
export function ChandraSinceOpened({ measure }: Pick<StoryProps, "measure">) {
  const [reading, setReading] = useState(measure);
  useEffect(() => {
    const timer = setInterval(() => setReading(measure()), 1000);
    return () => clearInterval(timer);
  }, [measure]);
  if (!reading) return null;
  const share = Math.round((reading.height / MOON) * 100);
  return (
    <Travelled name="Chandra" speed={reading.speed}>
      <p>
        It’s {whole.format(reading.height)} km up right now
        {share >= 1 && `, ${share}% of the way to the Moon`}.
      </p>
    </Travelled>
  );
}
