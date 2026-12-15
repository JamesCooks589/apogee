import { handleSchedule } from "@vercel/schedules";
import { refresh } from "../server/store.js";
import { webb } from "../server/webb.js";

/** Runs on the schedule in vercel.json and has no public address. */
export const POST = handleSchedule(() => refresh("webb.json", webb));
