import { serve } from "../server/store.js";

/** The latest orbits. */
export const GET = () => serve("orbits.json");
