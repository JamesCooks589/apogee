/**
 * Reads Jonathan McDowell's General Catalog of Artificial Space Objects (GCAT), which says what
 * satellites are for, who runs them, who built them, what they weigh and which rocket took them up.
 * https://planet4589.org/space/gcat, licensed CC BY 4.0: keep the credit in the app and README.
 */
const ROOT = "https://planet4589.org/space/gcat/tsv";
export const ACTIVE_URL = `${ROOT}/derived/active.tsv`;
/** Every payload ever launched, including those thought to have stopped. The second starts at 100000. */
export const PAYLOAD_URLS = [`${ROOT}/cat/psatcat.tsv`, `${ROOT}/cat/psatcat100k.tsv`];
/** Every launch to orbit, with a line for each thing it carried. */
export const LAUNCHES_URL = `${ROOT}/derived/launchlog.tsv`;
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
  /** Which design of Starlink it is, such as 1.5 or 2MO. Empty for everything else. */
  design: string;
  /** The year it may have stopped working, or 0. GCAT says these dates are rough and often late. */
  stopped: number;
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

/** S and a number is a NORAD number. Other letters are objects NORAD doesn't list. */
function noradIdOf(id: string): number | undefined {
  return /^S\d+$/.test(id) ? Number(id.slice(1)) : undefined;
}

/** Drops the marks for a best guess, and for a less important mission. */
const tidyCategory = (category: string) => category.replace(/[?*]/g, "");

/** Rockets better known by another name, or by a shorter one than GCAT's. The first match wins. */
const rockets: [pattern: RegExp, name: string][] = [
  [/^Chang Zheng /, "Long March "],
  [/^Soyuz-(2-|ST).*/, "Soyuz 2"],
  [/^Ariane ([456]).*/, "Ariane $1"],
  [/^Atlas V .*/, "Atlas V"],
  [/^Atlas 3.*/, "Atlas III"],
  [/^Atlas IIA.*/, "Atlas II"],
  [/^Delta 4.*/, "Delta IV"],
  [/^Delta [67]\d{3}.*/, "Delta II"],
  [/^Delta \d{4}.*/, "Delta"],
  [/^Titan 4.*/, "Titan IV"],
  [/^(H-IIA|H3|PSLV|Minotaur-C|Taurus|Starship|Vulcan Centaur|Pegasus)\b.*/, "$1"],
  [/^GSLV Mk III$/, "LVM3"],
  [/^GSLV .*/, "GSLV"],
  [/^Kosmos 11K65M.*/, "Kosmos-3M"],
  [/^Lijian-/, "Kinetica-"],
  [/^Gushenxing[ -]/, "Ceres-"],
  [/^Jielong-/, "Smart Dragon-"],
  [/^Yinli-/, "Gravity-"],
  [/^Shuang Quxian /, "Hyperbola-"],
];

/** The everyday name for a rocket, without its upper stage. */
export function tidyRocket(type: string): string {
  const name = type.split("/")[0]!;
  const [pattern, better] = rockets.find(([start]) => start.test(name)) ?? ["", ""];
  return name.replace(pattern, better);
}

/** Which rocket took up each thing, by NORAD number. */
export function readRockets(launches: string): Map<number, string> {
  const rockets = new Map<number, string>();
  for (const [id, type] of readTable(launches, ["JCAT", "LV_Type"])) {
    const noradId = noradIdOf(id!);
    if (noradId !== undefined && type) rockets.set(noradId, tidyRocket(type));
  }
  return rockets;
}

/** Mirrors and metal balls, for lasers and radars to aim at. */
const PASSIVE = /GEOD|CAL/;
/** LARES 2, a ball of mirrors that GCAT counts as a technology test. */
const LARES_2 = 53105;

/** The year in a date, or 0 for the * that means it's still working. */
const yearOf = (date: string) => Number(/^\d{4}/.exec(date)?.[0] ?? 0);

/**
 * Details by NORAD number. The active list says the most, but leaves out satellites GCAT thinks have
 * stopped, which CelesTrak may still call active. The payload lists cover those too.
 */
export function readGcat(
  active: string,
  payloads: string[],
  orgs: string,
): Map<number, GcatDetails> {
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
    const noradId = noradIdOf(id!);
    if (noradId === undefined) continue;
    details.set(noradId, {
      operator: nameOf(owner!),
      maker: nameOf(maker!),
      mass: Math.round(Number(mass) * 10) / 10 || 0,
      category: tidyCategory(category!),
      operatorClass: operatorClass!,
      design: "",
      stopped: 0,
    });
  }

  for (const list of payloads) {
    for (const [id, launched, ended, program, operatorClass, category] of readTable(list, [
      "JCAT",
      "LDate",
      "TDate",
      "Program",
      "Class",
      "Category",
    ])) {
      const noradId = noradIdOf(id!);
      if (noradId === undefined) continue;
      const known = details.get(noradId);
      // Things with nothing in them to stop have an end around when they launched.
      const isPassive = PASSIVE.test(category!) || noradId === LARES_2;
      const neverRan =
        ended!.replace("?", "").trim() === launched!.trim() ||
        (isPassive && yearOf(ended!) === yearOf(launched!));
      details.set(noradId, {
        operator: known?.operator ?? "",
        maker: known?.maker ?? "",
        mass: known?.mass ?? 0,
        category: known?.category || tidyCategory(category!),
        operatorClass: known?.operatorClass || operatorClass!,
        // Such as "Starlink 1.0V2" or "Starlink 2MO S4". The rest is which group it flies in.
        design: /^Starlink (\d\.\d|\d(?:MO|M D|M)?)/.exec(program!)?.[1] ?? "",
        stopped: known || neverRan ? 0 : yearOf(ended!),
      });
    }
  }
  return details;
}
