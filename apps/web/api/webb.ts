import { serve } from "../server/store.js";

/** What Webb is scheduled to look at. */
export const GET = () => serve("webb.json");
