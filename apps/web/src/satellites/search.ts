import { nicknameOf } from "./about";

export interface SearchResult {
  /** The best matches, best first. */
  satellites: number[];
  /** How many there are altogether. */
  total: number;
  /** The best match is almost certainly the one meant. */
  sure: boolean;
}

const MOST_SHOWN = 6;

/** Lower case, with everything but letters and numbers as single spaces. */
export const simplify = (text: string) =>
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

/** Finds satellites by name, nickname, catalogue number or owner. */
export function createSearch(names: string[], noradIds: ArrayLike<number>) {
  const entries = names.map((name, satellite) => {
    const id = noradIds[satellite]!;
    // CelesTrak lists GPS satellites by their older name.
    const also = nicknameOf(id) ?? (name.startsWith("NAVSTAR") ? `GPS ${name}` : undefined);
    return { id: String(id), name: simplify(name), also: also && simplify(also) };
  });

  /** Owners are optional, one for each satellite, already simplified. */
  return (text: string, owners?: string[]): SearchResult => {
    const query = simplify(text);
    if (!query) return { satellites: [], total: 0, sure: false };
    const matches: { satellite: number; score: number }[] = [];
    entries.forEach(({ id, name, also }, satellite) => {
      if (id === query) {
        matches.push({ satellite, score: 0 });
        return;
      }
      const byNickname = also === undefined ? undefined : rank(also, query);
      // Someone typing a nickname almost always means the famous one.
      let score = byNickname !== undefined && byNickname < 4 ? 1 : rank(name, query);
      // Better than the middle of a word, so "nasa" finds NASA's before VINASAT.
      const owned = owners !== undefined && ` ${owners[satellite]}`.includes(` ${query}`);
      if (owned && (score === undefined || score > 3)) score = 3.5;
      if (score !== undefined) matches.push({ satellite, score });
    });
    // Among equals, the well-known ones first.
    const fame = (satellite: number) => (nicknameOf(noradIds[satellite]!) ? 0 : 1);
    matches.sort(
      (a, b) =>
        a.score - b.score || fame(a.satellite) - fame(b.satellite) || a.satellite - b.satellite,
    );
    return {
      satellites: matches.slice(0, MOST_SHOWN).map(({ satellite }) => satellite),
      total: matches.length,
      sure: matches.length > 0 && matches[0]!.score <= 1,
    };
  };
}
