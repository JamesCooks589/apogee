import { serve } from "../server/store.js";

/** The latest launch and owner details. */
export const GET = () => serve("catalog.json");
