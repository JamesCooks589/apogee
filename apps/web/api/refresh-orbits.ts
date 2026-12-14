import { handleSchedule } from "@vercel/schedules";
import { downloadOrbits, packSnapshot, UPDATE_CYCLE } from "../server/celestrak.js";
import { readOrbits, saveOrbits } from "../server/store.js";

/**
 * Runs on the schedule in vercel.json and has no public address. If anything goes wrong it throws,
 * which marks the run as failed and leaves the last good snapshot in place until the next one.
 */
export const POST = handleSchedule(async () => {
  // Preview deployments get schedules too, and would double our downloads.
  if (process.env.VERCEL_ENV !== "production") return;

  const saved = await readOrbits();
  // Vercel can occasionally deliver a run twice.
  if (saved && Date.now() - saved.blob.uploadedAt.getTime() < UPDATE_CYCLE) {
    console.log("Skipped: the saved orbits are less than two hours old.");
    return;
  }

  const snapshot = packSnapshot(await downloadOrbits(), new Date());
  await saveOrbits(snapshot);
  console.log(`Saved ${Math.round(snapshot.length / 1024)} KB of orbits.`);
});
