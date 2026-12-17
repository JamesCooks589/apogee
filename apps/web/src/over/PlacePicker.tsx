import { useState } from "react";
import { searchTowns, type Town } from "./places";
import type { PlaceState } from "./usePlace";

const MOST = 5;

/** Buttons to say where you are, by sharing your location or choosing a town. */
export function PlacePicker({ state }: { state: PlaceState }) {
  const { place, towns, locating, choose, locate } = state;
  const [open, setOpen] = useState(false);
  const [changing, setChanging] = useState(false);
  const [text, setText] = useState("");
  // Without a guess there's nothing to show until a place is chosen.
  const isChoosing = open || (!place && towns !== undefined);
  const found = towns && towns !== "failed" ? searchTowns(towns, text, MOST) : [];

  const pick = (town: Town) => {
    choose(town);
    setChanging(false);
    setOpen(false);
    setText("");
  };

  const isSettled = place !== undefined && !place.guessed && !changing;
  if (isSettled) {
    return (
      <div className="place-picker">
        <button type="button" className="change-place" onClick={() => setChanging(true)}>
          Change place
        </button>
      </div>
    );
  }

  return (
    <div className="place-picker">
      <div className="place-buttons">
        <button type="button" onClick={() => locate(() => setChanging(false))}>
          <span aria-live="polite">
            {locating === "asking" ? "Finding you…" : "Use my location"}
          </span>
        </button>
        <button type="button" aria-expanded={isChoosing} onClick={() => setOpen(!open)}>
          Choose a town
        </button>
      </div>
      {(locating === "refused" || locating === "failed") && (
        <p role="alert">
          {locating === "refused"
            ? "Your browser didn’t share your location. You can choose a town instead."
            : "Your location couldn’t be found. Try again, or choose a town."}
        </p>
      )}
      {isChoosing && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (found[0]) pick(found[0]);
          }}
          onKeyDown={(event) => {
            if (event.key !== "Escape" || !open) return;
            event.preventDefault();
            setOpen(false);
          }}
        >
          <input
            type="text"
            aria-label="The town nearest you"
            placeholder="The town nearest you"
            autoComplete="off"
            enterKeyHint="go"
            autoFocus={open}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          {towns === "failed" && <p role="status">The list of towns couldn’t load.</p>}
          {towns && towns !== "failed" && text.trim() && found.length === 0 && (
            <p role="status">Not on the list. Try a bigger town nearby.</p>
          )}
          <ul>
            {found.map((town) => (
              <li key={`${town.name} ${town.latitude} ${town.longitude}`}>
                <button type="button" onClick={() => pick(town)}>
                  {town.name} <span>{town.where}</span>
                </button>
              </li>
            ))}
          </ul>
        </form>
      )}
    </div>
  );
}
