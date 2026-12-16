import { handleSchedule } from "@vercel/schedules";
import { hubble } from "../server/hubble.js";
import { refresh } from "../server/store.js";

/** Runs on the schedule in vercel.json and has no public address. */
export const POST = handleSchedule(() => refresh("hubble.json", hubble));
