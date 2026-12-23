import type { StoryPicture } from "./StoryPicture";

const INGALLS = "NASA/Bill Ingalls";

/** Las Vegas in some year, cropped from NASA's grid of nine. They share a credit. */
export const vegas = (year: number): StoryPicture => ({
  file: `landsat/vegas-${year}`,
  width: 1709,
  height: 961,
  by: "NASA’s Scientific Visualization Studio, Marit Jentoft-Nilsen",
  source: "https://science.nasa.gov/svs/50-years-of-landsat-las-vegas/",
  title: "50+ years of Landsat: Las Vegas",
});

/** Made by `pnpm stories`. All are in the public domain. */
export const pictures = {
  launch: {
    file: "landsat/launch",
    width: 1800,
    height: 1667,
    by: INGALLS,
    source: "Landsat 9 Launch (NHQ202109270012).jpg",
  },
  built: {
    file: "landsat/built",
    width: 975,
    height: 1280,
    by: "NASA",
    source: "ERTS in the GE facility.jpg",
  },
  "half-dome": {
    file: "landsat/half-dome",
    width: 1222,
    height: 1280,
    by: "NASA",
    source: "MSS image of Half Dome.jpg",
  },
  mapper: {
    file: "landsat/mapper",
    width: 1280,
    height: 940,
    by: "NASA",
    source: "Landsat 5 Thematic Mapper Assembly.jpg",
  },
  eight: {
    file: "landsat/eight",
    width: 1800,
    height: 1197,
    by: "NASA Goddard Space Flight Center",
    source: "LDCM Spacecraft (8454246636).jpg",
  },
  pad: {
    file: "landsat/pad",
    width: 1800,
    height: 1349,
    by: INGALLS,
    source: "Landsat 9 Prepares for Launch (NHQ202109270001).jpg",
  },
} satisfies Record<string, StoryPicture>;
