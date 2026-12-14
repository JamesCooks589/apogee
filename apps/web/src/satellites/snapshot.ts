import { json2satrec, type OMMJsonObject, type SatRec } from "satellite.js";

/** One satellite's orbit, in the column order written by scripts/snapshot.mjs. */
type SnapshotRow = [
  noradId: number,
  name: string,
  objectId: string,
  epoch: string,
  meanMotion: number,
  eccentricity: number,
  inclination: number,
  ascendingNode: number,
  argumentOfPericenter: number,
  meanAnomaly: number,
  bstar: number,
  meanMotionDot: number,
  meanMotionDdot: number,
];

export interface Snapshot {
  /** When the orbits were downloaded from CelesTrak. */
  fetchedAt: string;
  satellites: SnapshotRow[];
}

export function toSatrec(row: SnapshotRow): SatRec {
  const record: OMMJsonObject = {
    NORAD_CAT_ID: row[0],
    OBJECT_NAME: row[1],
    OBJECT_ID: row[2],
    EPOCH: row[3],
    MEAN_MOTION: row[4],
    ECCENTRICITY: row[5],
    INCLINATION: row[6],
    RA_OF_ASC_NODE: row[7],
    ARG_OF_PERICENTER: row[8],
    MEAN_ANOMALY: row[9],
    BSTAR: row[10],
    MEAN_MOTION_DOT: row[11],
    MEAN_MOTION_DDOT: row[12],
    EPHEMERIS_TYPE: 0,
    CLASSIFICATION_TYPE: "U",
    ELEMENT_SET_NO: 999,
    REV_AT_EPOCH: 0,
  };
  return json2satrec(record);
}
