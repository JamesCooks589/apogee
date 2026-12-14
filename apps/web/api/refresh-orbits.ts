import { handleSchedule } from "@vercel/schedules";
import { orbits } from "../server/celestrak.js";
import { refresh } from "../server/store.js";

/** Runs on the schedule in vercel.json and has no public address. */
export const POST = handleSchedule(() => refresh("orbits.json", orbits));
