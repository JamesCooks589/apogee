import type { Place } from "./sky";

export interface Town extends Place {
  name: string;
  /** Its region, if that's needed to tell it apart, and country. */
  where: string;
}

type Row = [name: string, region: string, country: string, latitude: number, longitude: number];

/** Towns around the world, biggest first. */
export async function loadTowns(base: string): Promise<Town[]> {
  const response = await fetch(`${base}places.json`);
  if (!response.ok) throw new Error(`The list of towns answered ${response.status}`);
  return readTowns((await response.json()) as Row[]);
}

export const readTowns = (rows: Row[]): Town[] =>
  rows.map(([name, region, country, latitude, longitude]) => ({
    name,
    where: region ? `${region}, ${country}` : country,
    latitude,
    longitude,
  }));

/** Without accents, capitals or punctuation. */
const plain = (text: string) =>
  text
    .normalize("NFD")
    .toLowerCase()
    .replaceAll("ø", "o")
    .replaceAll("ł", "l")
    .replaceAll("ı", "i")
    .replace(/[^\p{Letter}\d ]/gu, "")
    .trim();

/** Time zones named after a country or an older spelling, and the town to take for them. */
const zoneTowns: Record<string, string> = {
  Calcutta: "Kolkata",
  Katmandu: "Kathmandu",
  Saigon: "Ho Chi Minh City",
  Rangoon: "Yangon",
  Kiev: "Kyiv",
  Godthab: "Nuuk",
  Bahrain: "Manama",
  Kuwait: "Kuwait City",
  Qatar: "Doha",
  Malta: "Valletta",
  Jamaica: "Kingston",
  Puerto_Rico: "San Juan",
  Panama: "Panama City",
  Costa_Rica: "San José",
  El_Salvador: "San Salvador",
  Mauritius: "Port Louis",
  Fiji: "Suva",
};

/** The town a time zone such as Africa/Johannesburg is named after, if it's on the list. */
export function townOfZone(towns: Town[], zone: string): Town | undefined {
  const name = zone.split("/").at(-1)!;
  const wanted = plain((zoneTowns[name] ?? name).replaceAll("_", " "));
  return towns.find((town) => plain(town.name) === wanted);
}

/** Towns whose name starts with this, then ones with it anywhere, biggest first. */
export function searchTowns(towns: Town[], text: string, most: number): Town[] {
  const wanted = plain(text.split(",")[0]!);
  if (!wanted) return [];
  const starts: Town[] = [];
  const others: Town[] = [];
  for (const town of towns) {
    const name = plain(town.name);
    if (name.startsWith(wanted)) starts.push(town);
    else if (name.includes(` ${wanted}`)) others.push(town);
    if (starts.length === most) break;
  }
  return [...starts, ...others].slice(0, most);
}

const RADIANS = Math.PI / 180;
/** Further than this, a town's name would be misleading. In kilometres. */
const NEAR = 60;

/** The closest town to a spot on the map, and how far away it is in kilometres. */
export function nearestTown(towns: Town[], { latitude, longitude }: Place) {
  let best: { town: Town; distance: number } | undefined;
  for (const town of towns) {
    const north = Math.sin(((town.latitude - latitude) * RADIANS) / 2) ** 2;
    const east = Math.sin(((town.longitude - longitude) * RADIANS) / 2) ** 2;
    const across = Math.cos(latitude * RADIANS) * Math.cos(town.latitude * RADIANS);
    const distance = 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(north + across * east)));
    if (!best || distance < best.distance) best = { town, distance };
  }
  return best;
}

/** What to call a spot on the map: the nearest town, if there's one around. */
export function nameOfPlace(towns: Town[], { latitude, longitude }: Place): string {
  const nearest = nearestTown(towns, { latitude, longitude });
  if (nearest && nearest.distance < NEAR) return `Near ${nearest.town.name}`;
  const degrees = (value: number, letters: string) =>
    `${Math.abs(value).toFixed(1)}° ${letters[value < 0 ? 1 : 0]}`;
  return `${degrees(latitude, "NS")}, ${degrees(longitude, "EW")}`;
}
