import { serve } from "../server/store.js";

/** Where the Moon and the telescopes at L2 are. */
export const GET = () => serve("deep-space.json");
