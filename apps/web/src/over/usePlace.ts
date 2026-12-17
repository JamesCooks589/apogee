import { useEffect, useState } from "react";
import { loadTowns, nameOfPlace, townOfZone, type Town } from "./places";
import type { Place } from "./sky";

export interface NamedPlace extends Place {
  name: string;
  /** Only guessed from the time zone, so it could be a long way off. */
  guessed?: boolean;
}

const KEY = "apogee:place";
const PATIENCE = 15_000;

function remembered(): NamedPlace | undefined {
  try {
    const place = JSON.parse(localStorage.getItem(KEY) ?? "null") as NamedPlace | null;
    const isPlace = place && Number.isFinite(place.latitude) && Number.isFinite(place.longitude);
    return isPlace && typeof place.name === "string" ? place : undefined;
  } catch {
    return undefined; // storage blocked
  }
}

function remember(place: NamedPlace) {
  try {
    localStorage.setItem(KEY, JSON.stringify(place));
  } catch {
    // storage blocked: it's asked for again next time
  }
}

/**
 * Where the visitor is, once they've opened Over me: where they last said, or a guess from their
 * time zone, which needs no permission. It's never sent anywhere.
 */
export function usePlace(wanted: boolean) {
  const [place, setPlace] = useState(remembered);
  const [towns, setTowns] = useState<Town[] | "failed">();
  const [locating, setLocating] = useState<"asking" | "refused" | "failed">();

  useEffect(() => {
    if (!wanted) return;
    let cancelled = false;
    loadTowns(import.meta.env.BASE_URL).then(
      (list) => {
        if (cancelled) return;
        setTowns(list);
        const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
        const town = townOfZone(list, zone);
        if (town) setPlace((known) => known ?? { ...town, guessed: true });
      },
      (error: unknown) => {
        console.error(error);
        if (!cancelled) setTowns("failed");
      },
    );
    return () => {
      cancelled = true;
    };
  }, [wanted]);

  const choose = ({ name, latitude, longitude }: NamedPlace) => {
    const next = { name, latitude, longitude };
    remember(next);
    setPlace(next);
    setLocating(undefined);
  };

  const locate = (onFound: () => void) => {
    if (!("geolocation" in navigator)) return setLocating("failed");
    setLocating("asking");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        // To about a kilometre, which is all this needs.
        const round = (value: number) => Math.round(value * 100) / 100;
        const here = { latitude: round(coords.latitude), longitude: round(coords.longitude) };
        const list = towns === "failed" || !towns ? [] : towns;
        choose({ ...here, name: nameOfPlace(list, here) });
        onFound();
      },
      (error) => setLocating(error.code === error.PERMISSION_DENIED ? "refused" : "failed"),
      { timeout: PATIENCE, maximumAge: 10 * 60_000 },
    );
  };

  return { place, towns, locating, choose, locate };
}

export type PlaceState = ReturnType<typeof usePlace>;
