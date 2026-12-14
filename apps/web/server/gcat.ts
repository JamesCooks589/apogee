/**
 * Reads Jonathan McDowell's General Catalog of Artificial Space Objects (GCAT), which says what
 * satellites are for, who runs them, who built them and what they weigh.
 * https://planet4589.org/space/gcat, licensed CC BY 4.0: keep the credit in the app and README.
 */
const ROOT = "https://planet4589.org/space/gcat/tsv";
export const ACTIVE_URL = `${ROOT}/derived/active.tsv`;
export const ORGS_URL = `${ROOT}/tables/orgs.tsv`;

export interface GcatDetails {
  operator: string;
  maker: string;
  /** At launch, in kilograms. 0 if not known. */
  mass: number;
  /** One or two codes, such as COM/IMG. */
  category: string;
  /** A for amateur, B for business, C for civil and D for defence. */
  operatorClass: string;
}

/** The named columns of every line, in the order asked for. */
function readTable(tsv: string, fields: string[]): string[][] {
  const [header = "", ...lines] = tsv.split(/\r?\n/);
  const names = header.replace(/^#/, "").split("\t");
  const columns = fields.map((field) => {
    const index = names.indexOf(field);
    if (index === -1) throw new Error(`GCAT's data has no ${field} column`);
    return index;
  });
  return lines
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const cells = line.split("\t");
      return columns.map((index) => {
        const cell = cells[index]?.trim() ?? "";
        return cell === "-" ? "" : cell;
      });
    });
}

const ACCENTS: Record<string, string> = {
  "'": "\u0301",
  "`": "\u0300",
  '"': "\u0308",
  "^": "\u0302",
};

/** Drops notes in brackets and puts GCAT's spellings into everyday ones. */
function tidyName(name: string): string {
  return name
    .replace(/\s*\([^)]*\)?/g, "")
    .replace(/\\(['`"^])(\w)/g, (_, accent, letter) => (letter + ACCENTS[accent]).normalize("NFC"))
    .replace("One Web", "OneWeb")
    .replace("OOO 'Byuro 1440'", "Bureau 1440")
    .replace(/,\s*$/, "")
    .trim();
}

/** Details by NORAD number. */
export function readGcat(active: string, orgs: string): Map<number, GcatDetails> {
  const names = new Map(
    readTable(orgs, ["Code", "Name", "EName"]).map(([code, name, englishName]) => [
      code!,
      tidyName(englishName || name!),
    ]),
  );
  // Shared satellites have codes like NASA/ESA, with the lead first. A ? marks a best guess.
  const nameOf = (code: string) => names.get(code.split("/")[0]!.replace("?", "")) ?? "";

  const rows = readTable(active, ["JCAT", "Owner", "Manu", "LaunchMass", "Category", "Class"]);
  const details = new Map<number, GcatDetails>();
  for (const [id, owner, maker, mass, category, operatorClass] of rows) {
    // S and a number is a NORAD number. Other letters are objects NORAD doesn't list.
    if (!/^S\d+$/.test(id!)) continue;
    details.set(Number(id!.slice(1)), {
      operator: nameOf(owner!),
      maker: nameOf(maker!),
      mass: Math.round(Number(mass) * 10) / 10 || 0,
      category: category!.replace(/[?*]/g, ""),
      operatorClass: operatorClass!,
    });
  }
  return details;
}
