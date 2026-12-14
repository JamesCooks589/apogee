import { handleSchedule } from "@vercel/schedules";
import { catalog } from "../server/celestrak.js";
import { refresh } from "../server/store.js";

/** Runs on the schedule in vercel.json and has no public address. */
export const POST = handleSchedule(() => refresh("catalog.json", catalog));
