import type { Stage } from "./Player";

export interface Delivery extends Stage {
  when: string;
  /** The pieces it brought, by their names in station-parts.glb. */
  parts: string[];
}

/** The solar panels that spent their first years on top of the station. */
export const MOVED = "Truss_P6";

/**
 * How the station was put together, by launch date. Small pieces that moved later only turn up once
 * there's something at their final place to hold them.
 */
export const deliveries: Delivery[] = [
  {
    when: "November 1998",
    title: "Zarya",
    text: "The first piece, launched from Kazakhstan on a Russian Proton rocket. It gave the station its first power and steering.",
    parts: ["Zarya_FGB"],
  },
  {
    when: "December 1998",
    title: "Unity",
    text: "Two weeks later a shuttle crew caught Zarya with a robot arm and joined it to the first American piece.",
    parts: ["Node1", "PMA1"],
  },
  {
    when: "July 2000",
    title: "Zvezda",
    text: "Somewhere to live: beds, a toilet, a table and engines. The first crew moved in that November.",
    parts: ["Zvezda_SM"],
  },
  {
    when: "October 2000",
    title: "The first bit of backbone",
    text: "A short mast on top of Unity, with heavy spinning wheels that turn the station without fuel.",
    parts: ["Z1"],
  },
  {
    when: "November 2000",
    title: "The first big solar wings",
    text: "The frame they belonged on didn’t exist yet, so they spent seven years standing on top.",
    parts: [MOVED],
  },
  {
    when: "February 2001",
    title: "Destiny",
    text: "The American laboratory, and the station’s first place built for science.",
    parts: ["USLab", "ESP1"],
  },
  {
    when: "April 2001",
    title: "Canadarm2",
    text: "Canada’s robot arm, 17 metres long. From here on, the station helped to build itself.",
    parts: ["SSRMS_Base"],
  },
  {
    when: "July 2001",
    title: "Quest",
    text: "An airlock, so people could go out on spacewalks without a shuttle there.",
    parts: ["Airlock"],
  },
  {
    when: "2002",
    title: "The backbone begins",
    text: "Three sections of the long frame in eight months, and a small railway for the arm to ride along.",
    parts: ["Truss_S0", "MT_Location", "Truss_S1", "Truss_P1"],
  },
  {
    when: "2005",
    title: "A long wait",
    text: "After the Columbia disaster, building stopped for nearly four years. One of the few new things was this rack for spare parts.",
    parts: ["ESP2"],
  },
  {
    when: "September 2006",
    title: "Building again",
    text: "A second pair of solar wings, on the left-hand end of the frame.",
    parts: ["Truss_P3", "Truss_P4"],
  },
  {
    when: "June 2007",
    title: "The right-hand side",
    text: "A third pair of wings, after a short spacer had gone on the left for the ones still to come.",
    parts: ["Truss_P5", "Truss_S3", "Truss_S4", "Truss_S5", "ESP3"],
  },
  {
    when: "October 2007",
    title: "Harmony, and a big move",
    text: "A hallway for new laboratories. The same crew carried the first wings from the top to the far left, where one of them tore.",
    parts: ["Node2", "PMA2", "PMA3", "IDA2", "IDA3"],
  },
  {
    when: "February 2008",
    title: "Columbus",
    text: "Europe’s laboratory.",
    parts: ["Columbus"],
  },
  {
    when: "June 2008",
    title: "Kibo",
    text: "Japan’s laboratory, the biggest on the station, with a storeroom on its roof. Its name means hope.",
    parts: ["JEM_PM", "JEM_PS", "SPDM_LEE_Base"],
  },
  {
    when: "March 2009",
    title: "The last wings",
    text: "With all eight solar wings in place, the frame was finished: 109 metres from end to end.",
    parts: ["Truss_S6"],
  },
  {
    when: "2009",
    title: "Outdoor science",
    text: "A porch on Kibo for experiments that need open space, the small Russian Poisk module, and shelves for spares.",
    parts: ["JEM_EF", "MRM2", "ELC_1", "ELC_2"],
  },
  {
    when: "February 2010",
    title: "Tranquility and the Cupola",
    text: "Room for the exercise machines and the toilet, and the window everyone loves, underneath.",
    parts: ["Node3", "Cupola"],
  },
  {
    when: "2010 to 2011",
    title: "The last shuttle deliveries",
    text: "Two storerooms, more spares, and a detector that has been counting cosmic rays ever since.",
    parts: ["MRM1", "PMM", "ELC_4", "ELC_3", "AMS"],
  },
  {
    when: "April 2016",
    title: "BEAM",
    text: "A room that went up folded and was blown up like a balloon. It was meant to stay for two years and is still there.",
    parts: ["BEAM"],
  },
  {
    when: "2020 to 2021",
    title: "Still growing",
    text: "An airlock owned by a company, then Nauka, a Russian laboratory delayed by more than ten years, and its docking port.",
    parts: ["Bishop_Airlock", "MLM", "Russian_RSNode_DockingModule"],
  },
];

/** Which delivery some place on the slider belongs to, and how far along that one is. */
export function deliveryAt(place: number): { index: number; progress: number } {
  const along = place * deliveries.length;
  const index = Math.min(deliveries.length - 1, Math.floor(along + 1e-9));
  return { index, progress: Math.min(1, along - index) };
}

/** Where to stop for each delivery to have just arrived. */
export const arrivals = deliveries.map((_, index) => (index + 0.9) / deliveries.length).concat(1);
