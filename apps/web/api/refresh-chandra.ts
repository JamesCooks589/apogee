import { handleSchedule } from "@vercel/schedules";
import { chandra } from "../server/chandra.js";
import { refresh } from "../server/store.js";

/** Runs on the schedule in vercel.json and has no public address. */
export const POST = handleSchedule(() => refresh("chandra.json", chandra));
