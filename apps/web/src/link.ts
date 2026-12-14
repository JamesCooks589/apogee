/** The catalogue number in a link such as ?sat=25544, if there is one. */
export function satelliteInLink(href: string): number | undefined {
  const value = new URL(href).searchParams.get("sat");
  return value && /^\d{1,9}$/.test(value) ? Number(value) : undefined;
}

/** The same address, pointing at this satellite or at none. */
export function linkTo(href: string, noradId: number | undefined): string {
  const url = new URL(href);
  if (noradId === undefined) url.searchParams.delete("sat");
  else url.searchParams.set("sat", String(noradId));
  return url.href;
}

/** A clean link to send to someone, without development settings such as ?speed. */
export function shareLink(href: string, noradId: number): string {
  const { origin, pathname } = new URL(href);
  return linkTo(origin + pathname, noradId);
}
