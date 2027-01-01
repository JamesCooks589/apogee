/** One satellite's details, in the column order written by server/celestrak.ts. */
export type CatalogRow = [
  noradId: number,
  launchDate: string,
  launchSite: string,
  owner: string,
  status: string,
  orbitCenter: string,
  operator: string,
  maker: string,
  mass: number,
  category: string,
  operatorClass: string,
  design: string,
  stopped: number,
  rocket: string,
];

export interface CatalogFile {
  fetchedAt: string;
  satellites: CatalogRow[];
}

export interface CatalogEntry {
  /** Such as 2024-03-14. */
  launchDate: string | undefined;
  launchSite: string | undefined;
  /** The country it belongs to. Missing when the catalogue names a company instead. */
  country: string | undefined;
  operator: string | undefined;
  maker: string | undefined;
  /** At launch, in kilograms. */
  mass: number | undefined;
  /** What it's for, as one or two of the codes in about.ts. */
  categories: string[];
  /** A for amateur, B for business, C for civil and D for defence. */
  operatorClass: string;
  /** Which design of Starlink it is, and how wide. */
  design: string | undefined;
  /** GCAT's code for that design, such as 2MO. */
  designCode: string;
  status: string | undefined;
  /** Which rocket took it up, such as "Falcon 9". */
  rocket: string | undefined;
  /** The year it may have stopped working, whatever its status says. */
  stopped: number | undefined;
  /** The catalogue number of the spacecraft this one is docked to. */
  dockedTo: number | undefined;
}

// Names follow CelesTrak's code lists, shortened to what most people call these places:
// https://celestrak.org/satcat/launchsites.php and https://celestrak.org/satcat/sources.php
const launchSites: Record<string, string> = {
  AFETR: "Cape Canaveral, Florida",
  AFWTR: "Vandenberg, California",
  ALCLC: "Alcântara, Brazil",
  ANDSP: "Andøya, Norway",
  BOS: "Bowen, Australia",
  CAS: "Aircraft near the Canary Islands",
  DLS: "Dombarovsky, Russia",
  ERAS: "Aircraft off the eastern US",
  FRGUI: "Kourou, French Guiana",
  HGSTR: "Hammaguir, Algeria",
  JJSLA: "Ship near Jeju, South Korea",
  JSC: "Jiuquan, China",
  KODAK: "Kodiak, Alaska",
  KSCUT: "Uchinoura, Japan",
  KWAJ: "Kwajalein, Marshall Islands",
  KYMSC: "Kapustin Yar, Russia",
  NSC: "Naro, South Korea",
  PLMSC: "Plesetsk, Russia",
  RLLB: "Māhia, New Zealand",
  SCSLA: "Ship in the South China Sea",
  SEAL: "Sea Launch platform",
  SEMLS: "Semnan, Iran",
  SMTS: "Shahrud, Iran",
  SNMLP: "San Marco platform, Kenya",
  SPKII: "Kii, Japan",
  SRILR: "Sriharikota, India",
  STARB: "Starbase, Texas",
  SUBL: "Submarine",
  SVOBO: "Svobodny, Russia",
  TAISC: "Taiyuan, China",
  TANSC: "Tanegashima, Japan",
  TYMSC: "Baikonur, Kazakhstan",
  VOSTO: "Vostochny, Russia",
  WLPIS: "Wallops Island, Virginia",
  WOMRA: "Woomera, Australia",
  WRAS: "Aircraft off the western US",
  WSC: "Wenchang, China",
  XICLF: "Xichang, China",
  YAVNE: "Palmachim, Israel",
  YSLA: "Ship in the Yellow Sea",
  YUN: "Sohae, North Korea",
};

const owners: Record<string, string> = {
  AB: "Arabsat",
  ABS: "ABS",
  AC: "AsiaSat",
  ALG: "Algeria",
  ANG: "Angola",
  ARGN: "Argentina",
  ARM: "Armenia",
  ASRA: "Austria",
  AUS: "Australia",
  AZER: "Azerbaijan",
  BEL: "Belgium",
  BELA: "Belarus",
  BERM: "Bermuda",
  BGD: "Bangladesh",
  BHR: "Bahrain",
  BHUT: "Bhutan",
  BOL: "Bolivia",
  BRAZ: "Brazil",
  BUL: "Bulgaria",
  BWA: "Botswana",
  CA: "Canada",
  CHBZ: "China and Brazil",
  CHLE: "Chile",
  CHTU: "China and Türkiye",
  CIS: "Russia or former USSR",
  COL: "Colombia",
  CRI: "Costa Rica",
  CZCH: "Czechia",
  DEN: "Denmark",
  DJI: "Djibouti",
  ECU: "Ecuador",
  EGYP: "Egypt",
  ESA: "European Space Agency",
  ESRO: "European Space Research Organisation",
  EST: "Estonia",
  ETH: "Ethiopia",
  EUME: "EUMETSAT",
  EUTE: "Eutelsat",
  FGER: "France and Germany",
  FIN: "Finland",
  FR: "France",
  FRIT: "France and Italy",
  GER: "Germany",
  GHA: "Ghana",
  GLOB: "Globalstar",
  GREC: "Greece",
  GRSA: "Greece and Saudi Arabia",
  GUAT: "Guatemala",
  HRV: "Croatia",
  HUN: "Hungary",
  IM: "Inmarsat",
  IND: "India",
  INDO: "Indonesia",
  IRAN: "Iran",
  IRAQ: "Iraq",
  IRID: "Iridium",
  IRL: "Ireland",
  ISRA: "Israel",
  ISRO: "Indian Space Research Organisation",
  ISS: "International Space Station partners",
  IT: "Italy",
  ITSO: "Intelsat",
  JOR: "Jordan",
  JPN: "Japan",
  KAZ: "Kazakhstan",
  KEN: "Kenya",
  KWT: "Kuwait",
  LAOS: "Laos",
  LKA: "Sri Lanka",
  LTU: "Lithuania",
  LUXE: "Luxembourg",
  MA: "Morocco",
  MALA: "Malaysia",
  MCO: "Monaco",
  MDA: "Moldova",
  MEX: "Mexico",
  MMR: "Myanmar",
  MNE: "Montenegro",
  MNG: "Mongolia",
  MUS: "Mauritius",
  NATO: "NATO",
  NETH: "Netherlands",
  NICO: "ICO",
  NIG: "Nigeria",
  NKOR: "North Korea",
  NOR: "Norway",
  NPL: "Nepal",
  NZ: "New Zealand",
  O3B: "O3b Networks",
  ORB: "Orbcomm",
  PAKI: "Pakistan",
  PERU: "Peru",
  POL: "Poland",
  POR: "Portugal",
  PRC: "China",
  PRES: "China and European Space Agency",
  PRY: "Paraguay",
  QAT: "Qatar",
  RASC: "RascomStar-QAF",
  ROC: "Taiwan",
  ROM: "Romania",
  RP: "Philippines",
  RWA: "Rwanda",
  SAFR: "South Africa",
  SAUD: "Saudi Arabia",
  SDN: "Sudan",
  SEAL: "Sea Launch",
  SEN: "Senegal",
  SES: "SES",
  SGJP: "Singapore and Japan",
  SING: "Singapore",
  SKOR: "South Korea",
  SLB: "Solomon Islands",
  SPN: "Spain",
  STCT: "Singapore and Taiwan",
  SVK: "Slovakia",
  SVN: "Slovenia",
  SWED: "Sweden",
  SWTZ: "Switzerland",
  TBD: "Not identified yet",
  THAI: "Thailand",
  TMMC: "Turkmenistan and Monaco",
  TUN: "Tunisia",
  TURK: "Türkiye",
  UAE: "United Arab Emirates",
  UK: "United Kingdom",
  UKR: "Ukraine",
  URY: "Uruguay",
  US: "United States",
  USBZ: "United States and Brazil",
  VAT: "Vatican City",
  VENZ: "Venezuela",
  VTNM: "Vietnam",
  ZWE: "Zimbabwe",
};

/** Owners in that list that aren't countries. */
const organisations = new Set(
  "AB ABS AC ESA ESRO EUME EUTE GLOB IM IRID ISRO ISS ITSO NATO NICO O3B ORB RASC SEAL SES TBD".split(
    " ",
  ),
);

const statuses: Record<string, string> = {
  "+": "Operational",
  "-": "Not operational",
  P: "Partly operational",
  B: "On standby",
  S: "Spare",
  X: "Extended mission",
  D: "No longer in orbit",
};

/** Starlink's designs by GCAT's names for them, and how wide each is with its solar panels out. */
const designs: Record<string, string> = {
  "1.0": "V1.0, about 9 m wide",
  "1.5": "V1.5, about 9 m wide",
  "2M": "V2 Mini, about 29 m wide",
  "2MO": "V2 Mini Optimized, about 29 m wide",
  "2M D": "V2 Mini Direct to Cell, about 29 m wide",
  "3": "V3, about 60 m wide",
};

/** The name for a code. New codes appear from time to time, so an unknown one is shown as it is. */
function nameFor(names: Record<string, string>, code: string): string | undefined {
  return names[code] ?? (code === "UNK" || code === "?" ? undefined : code || undefined);
}

function readRow(row: CatalogRow): CatalogEntry {
  const [, launchDate, site, owner, status, center, ...fromGcat] = row;
  const [operator, maker, mass, category, operatorClass, design, stopped, rocket] = fromGcat;
  const ownerName = nameFor(owners, owner);
  const isCountry = !organisations.has(owner);
  return {
    launchDate: launchDate || undefined,
    launchSite: nameFor(launchSites, site),
    country: isCountry ? ownerName : undefined,
    // The space station is shared, whoever runs the module in question.
    operator: owner === "ISS" ? ownerName : operator || (isCountry ? undefined : ownerName),
    maker: maker || undefined,
    mass: mass || undefined,
    categories: category ? category.split("/") : [],
    operatorClass,
    design: designs[design],
    designCode: design,
    status: nameFor(statuses, status),
    stopped: stopped || undefined,
    rocket: rocket || undefined,
    dockedTo: /^\d+$/.test(center) ? Number(center) : undefined,
  };
}

export function readCatalog({ satellites }: CatalogFile): Map<number, CatalogEntry> {
  return new Map(satellites.map((row) => [row[0], readRow(row)]));
}
