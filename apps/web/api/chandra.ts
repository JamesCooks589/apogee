import { serve } from "../server/store.js";

/** What Chandra is scheduled to look at. */
export const GET = () => serve("chandra.json");
