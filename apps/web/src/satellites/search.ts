/** What people call satellites whose catalogue name doesn't say. Keyed by catalogue number. */
const nicknames: Record<number, string> = {
  20580: "Hubble Space Telescope",
  25544: "International Space Station",
  25867: "Chandra X-ray Observatory",
  33053: "Fermi Gamma-ray Space Telescope",
  48274: "Tiangong space station",
};

export function nicknameOf(noradId: number): string | undefined {
  return nicknames[noradId];
}

export interface SearchResult {
  /** The best matches, best first. */
  satellites: number[];
  /** How many there are altogether. */
  total: number;
}

const MOST_SHOWN = 6;

/** Lower case, with everything but letters and numbers as single spaces. */
const simplify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** How well a name matches, from 0 for exactly, or undefined if it doesn't. */
function rank(name: string, query: string): number | undefined {
  if (name === query) return 0;
  if (name.startsWith(query)) return 2;
  if (name.includes(` ${query}`)) return 3;
  if (name.includes(query)) return 4;
  // So "goes16" finds GOES 16.
  return name.replaceAll(" ", "").includes(query.replaceAll(" ", "")) ? 5 : undefined;
}

/** Finds satellites by name, nickname or catalogue number. */
export function createSearch(names: string[], noradIds: ArrayLike<number>) {
  const entries = names.map((name, satellite) => {
    const id = noradIds[satellite]!;
    // CelesTrak lists GPS satellites by their older name.
    const also = nicknames[id] ?? (name.startsWith("NAVSTAR") ? `GPS ${name}` : undefined);
    return { id: String(id), name: simplify(name), also: also && simplify(also) };
  });

  return (text: string): SearchResult => {
    const query = simplify(text);
    if (!query) return { satellites: [], total: 0 };
    const matches: { satellite: number; score: number }[] = [];
    entries.forEach(({ id, name, also }, satellite) => {
      if (id === query) {
        matches.push({ satellite, score: 0 });
        return;
      }
      const byNickname = also === undefined ? undefined : rank(also, query);
      // Someone typing a nickname almost always means the famous one.
      const score = byNickname !== undefined && byNickname < 4 ? 1 : rank(name, query);
      if (score !== undefined) matches.push({ satellite, score });
    });
    matches.sort((a, b) => a.score - b.score || a.satellite - b.satellite);
    return {
      satellites: matches.slice(0, MOST_SHOWN).map(({ satellite }) => satellite),
      total: matches.length,
    };
  };
}
