import type { StoryPicture } from "./StoryPicture";

const CMSEO = "China Manned Space Engineering Office, CC BY 4.0";
const CNS = "China News Service";

/** Made by `pnpm stories`. Their licences are in the credits. */
export const pictures = {
  rear: {
    file: "tiangong/rear",
    width: 1000,
    height: 751,
    by: CMSEO,
    source: "Rear view of Tiangong Space Station.jpg",
  },
  built: {
    file: "tiangong/built",
    width: 1800,
    height: 1013,
    by: `${CNS}, CC BY 3.0`,
    source: "Tianhe before launch 02.png",
  },
  launch: {
    file: "tiangong/launch",
    width: 1800,
    height: 1013,
    by: `${CNS}, CC BY 4.0`,
    source: "Launch of Tianhe Core Module.jpg",
  },
  climb: {
    file: "tiangong/climb",
    width: 1800,
    height: 1013,
    by: `${CNS}, CC BY 4.0`,
    source: "Launch of Tianhe Core Module 2.jpg",
  },
  "crew-launch": {
    file: "tiangong/crew-launch",
    width: 1800,
    height: 1013,
    by: `${CNS}, CC BY 4.0`,
    source: "Shenzhou 12 launch.jpg",
  },
  crew: {
    file: "tiangong/crew",
    width: 1050,
    height: 590,
    by: `${CNS}, CC BY 4.0`,
    source: "Shenzhou 12 Crew Portrait.jpg",
  },
  spacewalk: {
    file: "tiangong/spacewalk",
    width: 1000,
    height: 746,
    by: CMSEO,
    source: "Shenzhou-13 spacewalk.jpg",
  },
  outside: {
    file: "tiangong/outside",
    width: 1734,
    height: 1287,
    by: CMSEO,
    source: "Shenzhou-15 spacewalk.jpg",
  },
  wentian: {
    file: "tiangong/wentian",
    width: 1026,
    height: 1079,
    by: `${CNS}, CC BY 4.0`,
    source: "CNEWS Wentian.png",
  },
  mengtian: {
    file: "tiangong/mengtian",
    width: 833,
    height: 550,
    by: "Gmandian, CC0",
    source: "Mengtian launch.jpg",
  },
  six: {
    file: "tiangong/six",
    width: 1000,
    height: 760,
    by: CMSEO,
    source: "First gathering on Tiangong.jpg",
  },
  inside: {
    file: "tiangong/inside",
    width: 1000,
    height: 775,
    by: CMSEO,
    source: "Interior of Wentian.jpg",
  },
  lifeboat: {
    file: "tiangong/lifeboat",
    width: 900,
    height: 1118,
    by: `${CNS}, CC BY 4.0`,
    source: "Shenzhou 21 docking with CSS view from CSS 02.png",
  },
  sky: {
    file: "tiangong/sky",
    width: 1800,
    height: 1200,
    by: "Giuseppe Donatiello, CC0",
    source: "The Chinese Tiangong Space Station passes through the Cygnus constellation.jpg",
  },
} satisfies Record<string, StoryPicture>;
