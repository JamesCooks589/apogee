import { useEffect, useState } from "react";

export interface Picture {
  /** Its file in public/pictures, without the ending. */
  id: string;
  width: number;
  height: number;
  /** What it shows, and whether that's a photo, a drawing or a model. */
  caption: string;
  author: string;
  license: string;
  /** Missing for the public domain. */
  licenseUrl?: string;
  /** Its page on Wikimedia Commons. */
  source: string;
}

/** Checked by hand, so nothing links to the wrong satellite. */
export interface PictureFile {
  pictures: Record<string, Omit<Picture, "id">>;
  /** The picture for a satellite's NORAD number, or a spacecraft's Horizons number. */
  of: Record<string, string>;
  /** Their articles on Wikipedia. */
  articles: Record<string, string>;
}

interface Family {
  match: RegExp;
  /** Left out when there's no good picture that's free to use. */
  picture?: string;
  article: string;
}

/** Satellites without their own, that look like the rest of their family. */
const families: Family[] = [
  { match: /^STARLINK/, article: "Starlink" },
  { match: /^ONEWEB/, article: "Eutelsat OneWeb" },
  { match: /^KUIPER/, article: "Amazon Leo" },
  { match: /^QIANFAN/, article: "Qianfan" },
  { match: /^(HULIANWANG|GUOWANG)/, article: "Guowang" },
  { match: /^IRIDIUM/, article: "Iridium satellite constellation" },
  { match: /^GLOBALSTAR/, article: "Globalstar" },
  { match: /^ORBCOMM/, article: "Orbcomm" },
  { match: /^GONETS/, article: "Gonets" },
  { match: /^TIANQI-/, article: "Tian Qi" },
  { match: /GALILEO/, article: "Galileo (satellite navigation system)" },
  { match: /^BEIDOU/, article: "BeiDou" },
  { match: /^QZS/, article: "Quasi-Zenith Satellite System" },
  { match: /^FENGYUN/, article: "Fengyun" },
  { match: /^LEMUR/, article: "Spire Global" },
  { match: /^(FLOCK|SKYSAT|PELICAN)/, article: "Planet Labs" },
  { match: /^ICEYE/, article: "ICEYE" },
  { match: /^CAPELLA/, article: "Capella Space" },
  { match: /^NUSAT/, article: "Satellogic" },
  { match: /^JILIN/, article: "Jilin-1" },
  { match: /^GAOFEN/, article: "Gaofen" },
  { match: /^YAOGAN/, article: "Yaogan" },
  { match: /^SHIYAN/, article: "Shiyan (satellite)" },
  { match: /^SHIJIAN/, article: "Shijian" },
  { match: /^HAWK-/, article: "HawkEye 360" },
  { match: /^(SDA_|SDA-|PRAETORIAN SDA)/, article: "Space Development Agency" },
  { match: /^INTELSAT/, article: "Intelsat" },
];

export interface Reference {
  picture: Picture | undefined;
  /** The name and address of an article about it. */
  title: string | undefined;
  article: string | undefined;
}

/** The picture and article for a satellite or spacecraft. Those of its own win over its family's. */
export function referenceOf(file: PictureFile, id: number, name: string): Reference {
  const family = families.find(({ match }) => match.test(name));
  const key = file.of[id] ?? family?.picture;
  const picture = key === undefined ? undefined : file.pictures[key];
  const article = file.articles[id] ?? family?.article;
  return {
    picture: picture && { id: key!, ...picture },
    title: article,
    article:
      article &&
      `https://en.wikipedia.org/wiki/${encodeURIComponent(article.replaceAll(" ", "_"))}`,
  };
}

let loading: Promise<PictureFile> | undefined;

function load(): Promise<PictureFile> {
  loading ??= fetch(`${import.meta.env.BASE_URL}pictures/pictures.json`).then((response) => {
    if (!response.ok) throw new Error(`The list of pictures answered ${response.status}`);
    return response.json() as Promise<PictureFile>;
  });
  return loading;
}

/** Undefined until the list is in. Nothing depends on it, so a failure only means no picture. */
export function useReference(id: number, name: string): Reference | undefined {
  const [file, setFile] = useState<PictureFile>();
  useEffect(() => {
    let cancelled = false;
    load().then(
      (loaded) => !cancelled && setFile(loaded),
      (error: unknown) => {
        console.error(error);
        loading = undefined; // try again for the next satellite
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);
  return file && referenceOf(file, id, name);
}
