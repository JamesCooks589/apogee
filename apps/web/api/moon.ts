import { serve } from "../server/store.js";

/** Where the spacecraft orbiting the Moon are. */
export const GET = () => serve("moon.json");
