import { handleSchedule } from "@vercel/schedules";
import { refresh } from "../server/store.js";
import { moon } from "../server/horizons.js";

/** Runs on the schedule in vercel.json and has no public address. */
export const POST = handleSchedule(() => refresh("moon.json", moon));
