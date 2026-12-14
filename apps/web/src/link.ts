/** The catalogue number in a link such as ?sat=25544, if there is one. */
export function satelliteInLink(href: string): number | undefined {
  const value = new URL(href).searchParams.get("sat");
  return value && /^\d{1,9}$/.test(value) ? Number(value) : undefined;
}

/** The moment in a link such as ?at=2027-01-01T12:00:00Z, in milliseconds since 1970. */
export function timeInLink(href: string): number | undefined {
  const value = new URL(href).searchParams.get("at");
  // Only full dates with a time zone, so a link means the same moment everywhere.
  if (!value || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?Z$/.test(value)) return undefined;
  const time = Date.parse(value);
  return Number.isNaN(time) ? undefined : time;
}

/** The group in a link such as ?show=navigation, if there is one. */
export function groupInLink(href: string): string | undefined {
  return new URL(href).searchParams.get("show") ?? undefined;
}

/** The same address, pointing at this satellite and this group or at none, right now. */
export function linkTo(href: string, noradId: number | undefined, group?: string): string {
  const url = new URL(href);
  url.searchParams.delete("at");
  if (noradId === undefined) url.searchParams.delete("sat");
  else url.searchParams.set("sat", String(noradId));
  if (group === undefined) url.searchParams.delete("show");
  else url.searchParams.set("show", group);
  return url.href;
}

/** A link to send to someone, to see this satellite live or at one moment. */
export function shareLink(href: string, noradId: number, time?: number): string {
  const { origin, pathname } = new URL(href);
  const link = linkTo(origin + pathname, noradId);
  if (time === undefined) return link;
  return `${link}&at=${new Date(time).toISOString().slice(0, 19)}Z`;
}
