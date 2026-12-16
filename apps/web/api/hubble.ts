import { serve } from "../server/store.js";

/** What Hubble is scheduled to look at. */
export const GET = () => serve("hubble.json");
