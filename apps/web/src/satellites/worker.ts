import type { SatRec } from "satellite.js";
import { computeKeyframe, KEYFRAME_SECONDS } from "./keyframe";
import { toSatrec, type Snapshot } from "./snapshot";

/** Asks for the keyframe with this index, counted in keyframe lengths since 1970. */
export interface KeyframeRequest {
  index: number;
}

export type WorkerMessage =
  | { type: "loaded"; count: number; fetchedAt: string }
  | { type: "keyframe"; index: number; data: Float32Array<ArrayBuffer> }
  | { type: "failed"; reason: string };

const send = (message: WorkerMessage, transfer: Transferable[] = []) =>
  self.postMessage(message, { transfer });

async function load(): Promise<SatRec[]> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/satellites.json`);
  if (!response.ok) throw new Error(`Satellite data answered ${response.status}`);
  const snapshot = (await response.json()) as Snapshot;
  const satellites = snapshot.satellites.map(toSatrec);
  send({ type: "loaded", count: satellites.length, fetchedAt: snapshot.fetchedAt });
  return satellites;
}

const loading = load();
loading.catch((error: unknown) => send({ type: "failed", reason: String(error) }));

self.addEventListener("message", async ({ data: { index } }: MessageEvent<KeyframeRequest>) => {
  const satellites = await loading.catch(() => undefined);
  if (!satellites) return;
  const data = computeKeyframe(satellites, index * KEYFRAME_SECONDS * 1000);
  send({ type: "keyframe", index, data }, [data.buffer]);
});
