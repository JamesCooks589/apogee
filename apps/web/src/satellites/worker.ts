import type { SatRec } from "satellite.js";
import { computeKeyframe, KEYFRAME_SECONDS } from "./keyframe";
import { computeOrbitPath, orbitPeriod } from "./orbitPath";
import { classifyOrbit } from "./orbitTypes";
import { loadSnapshot } from "./loadSnapshot";
import { toSatrec } from "./snapshot";

export type WorkerRequest =
  /** The keyframe with this index, counted in keyframe lengths since 1970. */
  | { type: "keyframe"; index: number }
  /** One satellite's whole orbit around this time, in milliseconds since 1970. */
  | { type: "path"; satellite: number; time: number };

export type WorkerMessage =
  | { type: "loaded"; fetchedAt: string; orbits: Uint8Array<ArrayBuffer>; names: string[] }
  | { type: "keyframe"; index: number; data: Float32Array<ArrayBuffer> }
  | {
      type: "path";
      satellite: number;
      time: number;
      period: number;
      points: Float32Array<ArrayBuffer>;
    }
  | { type: "failed"; reason: string };

const send = (message: WorkerMessage, transfer: Transferable[] = []) =>
  self.postMessage(message, { transfer });

async function load(): Promise<SatRec[]> {
  const snapshot = await loadSnapshot(import.meta.env.BASE_URL);
  const satellites = snapshot.satellites.map(toSatrec);
  const orbits = Uint8Array.from(snapshot.satellites, (row) => classifyOrbit(row[4], row[5]));
  const names = snapshot.satellites.map((row) => row[1]);
  send({ type: "loaded", fetchedAt: snapshot.fetchedAt, orbits, names });
  return satellites;
}

const loading = load();
loading.catch((error: unknown) => send({ type: "failed", reason: String(error) }));

self.addEventListener("message", async ({ data: request }: MessageEvent<WorkerRequest>) => {
  const satellites = await loading.catch(() => undefined);
  if (!satellites) return;
  if (request.type === "path") {
    const { satellite, time } = request;
    const orbit = satellites[satellite];
    if (!orbit) return;
    const points = computeOrbitPath(orbit, time);
    send({ type: "path", satellite, time, period: orbitPeriod(orbit), points }, [points.buffer]);
    return;
  }
  const { index } = request;
  const data = computeKeyframe(satellites, index * KEYFRAME_SECONDS * 1000);
  send({ type: "keyframe", index, data }, [data.buffer]);
});
