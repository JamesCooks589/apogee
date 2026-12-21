import type { StoryPicture } from "./StoryPicture";

const CXC = "https://chandra.harvard.edu/photo/";

/** Made by `pnpm stories`. All are in the public domain or free of copyright. */
export const pictures = {
  release: {
    file: "chandra/release",
    width: 1800,
    height: 970,
    by: "NASA/Cady Coleman",
    source: "Chandra X-ray Observatory after release from Space Shuttle Columbia.jpg",
  },
  polishing: {
    file: "chandra/polishing",
    width: 1800,
    height: 1436,
    by: "NASA/SAO",
    source:
      "Optician Polishing Large CXO Mirror Shell At HDOS (illustrations-mirrorFab-Optician Polishing Large CXO Mirror Shell At HDOS - 1-300).jpg",
  },
  mirror: {
    file: "chandra/mirror",
    width: 1800,
    height: 1306,
    by: "NASA/SAO",
    source:
      "Largest of Chandra's Eight Mirrors (illustrations-mirrorFab-Largest of Chandra's Eight Mirrors).jpg",
  },
  bench: {
    file: "chandra/bench",
    width: 1800,
    height: 2205,
    by: "NASA/SAO",
    source: "CXO Telescope Assembly (illustrations-teleAsmbly-CXO Telescope Assembly - 300).jpg",
  },
  crew: {
    file: "chandra/crew",
    width: 1800,
    height: 1405,
    by: "NASA",
    source: "STS-93 crew.jpg",
  },
  bay: {
    file: "chandra/bay",
    width: 1744,
    height: 2617,
    by: "NASA",
    source: "Chandra X-ray Observatory inside the Space Shuttle payload bay.jpg",
  },
  night: {
    file: "chandra/night",
    width: 1800,
    height: 1421,
    by: "NASA",
    source: "STS-93 Launch (illustrations-launch-index-STS-93 Launch -).jpg",
  },
  launch: {
    file: "chandra/launch",
    width: 1739,
    height: 2617,
    by: "NASA",
    source: "STS-93 Launch (19588603018).jpg",
  },
  collins: {
    file: "chandra/collins",
    width: 1800,
    height: 1200,
    by: "NASA",
    source: "Eileen Collins (S93-E-5033, 1999-07-24).jpg",
  },
  namibia: {
    file: "chandra/namibia",
    width: 1800,
    height: 1837,
    by: "NASA",
    source: "STS-93 Deployment of Chandra (deploy1).jpg",
  },
  tilted: {
    file: "chandra/tilted",
    width: 1800,
    height: 1776,
    by: "NASA",
    source: "STS-93 Deployment of Chandra (deploy3).jpg",
  },
  "first-light": {
    file: "chandra/first-light",
    width: 1800,
    height: 1800,
    by: "NASA/CXC/SAO",
    source: `${CXC}1999/0237/`,
    title: "Cassiopeia A, first light",
  },
  perseus: {
    file: "chandra/perseus",
    width: 1800,
    height: 872,
    by: "NASA/CXC/IoA/A. Fabian et al.",
    source: `${CXC}2003/perseus/`,
    title: "Sound waves in the Perseus cluster",
  },
} satisfies Record<string, StoryPicture>;

/** The same patches of sky as our eyes would see them, through Hubble, and in X-rays. */
export const pairs = {
  crab: {
    light: {
      file: "chandra/crab-light",
      width: 1800,
      height: 1715,
      by: "NASA/ESA/ASU/J. Hester & A. Loll",
      source: `${CXC}2009/crab/more.html`,
      title: "The Crab Nebula, from Hubble",
    },
    xray: {
      file: "chandra/crab-xray",
      width: 1800,
      height: 1715,
      by: "NASA/CXC/SAO/F. Seward",
      source: `${CXC}2009/crab/more.html`,
      title: "The Crab Nebula, from Chandra",
    },
  },
  kepler: {
    light: {
      file: "chandra/kepler-light",
      width: 1666,
      height: 1666,
      by: "NASA/ESA/JHU/R. Sankrit & W. Blair",
      source: `${CXC}2004/kepler/more.html`,
      title: "Kepler’s supernova, from Hubble",
    },
    xray: {
      file: "chandra/kepler-xray",
      width: 1800,
      height: 1800,
      by: "NASA/ESA/JHU/R. Sankrit & W. Blair",
      source: `${CXC}2004/kepler/more.html`,
      title: "Kepler’s supernova, from Chandra",
    },
  },
  m82: {
    light: {
      file: "chandra/m82-light",
      width: 1800,
      height: 1461,
      by: "NASA/ESA/STScI/AURA/The Hubble Heritage Team",
      source: `${CXC}2006/m82/more.html`,
      title: "M82, from Hubble",
    },
    xray: {
      file: "chandra/m82-xray",
      width: 1800,
      height: 1461,
      by: "NASA/CXC/JHU/D. Strickland",
      source: `${CXC}2006/m82/more.html`,
      title: "M82, from Chandra",
    },
  },
} satisfies Record<string, Record<"light" | "xray", StoryPicture>>;
