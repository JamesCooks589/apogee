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

/** The spacecraft in a link such as ?craft=webb, if there is one. */
export function craftInLink(href: string): string | undefined {
  return new URL(href).searchParams.get("craft") ?? undefined;
}

/** The landing site in a link such as ?site=apollo-11, if there is one. */
export function siteInLink(href: string): string | undefined {
  return new URL(href).searchParams.get("site") ?? undefined;
}

/** The fleet in a link such as ?fleet=starlink-v2-mini, to show one of, if there is one. */
export function fleetInLink(href: string): string | undefined {
  return new URL(href).searchParams.get("fleet") ?? undefined;
}

/** Whether a link such as ?craft=webb&view=close starts with a close look. */
export function isCloseInLink(href: string): boolean {
  return new URL(href).searchParams.get("view") === "close";
}

/** Whether a link such as ?view=over starts with what's over the visitor. */
export function isOverInLink(href: string): boolean {
  return new URL(href).searchParams.get("view") === "over";
}

/** Whether a link such as ?sat=20580&view=story opens its story. */
export function isStoryInLink(href: string): boolean {
  return new URL(href).searchParams.get("view") === "story";
}

/** A close look at a spacecraft, what's over the visitor, or a satellite's story. */
export type LinkView = "close" | "over" | "story";

/**
 * What a link points at: a satellite's catalogue number, the name of a spacecraft further out, or a
 * landing site, such as site:apollo-11.
 */
export type LinkTarget = number | string | undefined;

/**
 * The same address, pointing at this satellite or spacecraft and this group, or at none, right now.
 */
export function linkTo(href: string, target: LinkTarget, group?: string, view?: LinkView): string {
  const url = new URL(href);
  const noradId = typeof target === "number" ? target : undefined;
  url.searchParams.delete("at");
  // Once one of a fleet is picked, the link is to that one.
  url.searchParams.delete("fleet");
  const site =
    typeof target === "string" && target.startsWith("site:") ? target.slice(5) : undefined;
  if (typeof target === "string" && !site) url.searchParams.set("craft", target);
  else url.searchParams.delete("craft");
  if (site) url.searchParams.set("site", site);
  else url.searchParams.delete("site");
  if (view) url.searchParams.set("view", view);
  else url.searchParams.delete("view");
  if (noradId === undefined) url.searchParams.delete("sat");
  else url.searchParams.set("sat", String(noradId));
  if (group === undefined) url.searchParams.delete("show");
  else url.searchParams.set("show", group);
  return url.href;
}

/** A link to send to someone, to see one thing live or at one moment. */
export function shareLink(
  href: string,
  target: number | string,
  time?: number,
  view?: LinkView,
): string {
  const { origin, pathname } = new URL(href);
  const link = linkTo(origin + pathname, target, undefined, view);
  if (time === undefined) return link;
  return `${link}&at=${new Date(time).toISOString().slice(0, 19)}Z`;
}
