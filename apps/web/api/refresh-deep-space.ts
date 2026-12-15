import { handleSchedule } from "@vercel/schedules";
import { deepSpace } from "../server/horizons.js";
import { refresh } from "../server/store.js";

/** Runs on the schedule in vercel.json and has no public address. */
export const POST = handleSchedule(() => refresh("deep-space.json", deepSpace));
