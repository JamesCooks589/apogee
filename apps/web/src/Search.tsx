import { useEffect, useRef, useState } from "react";
import { nicknameOf, purposeByName } from "./satellites/about";
import type { SatelliteInfo } from "./satellites/createSatellites";
import { orbitTypes } from "./satellites/orbitTypes";
import "./Search.css";

interface SearchProps {
  satellites: SatelliteInfo;
  onChoose: (satellite: number) => void;
}

const optionId = (satellite: number) => `search-option-${satellite}`;

export function Search({ satellites, onChoose }: SearchProps) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const { satellites: found, total } = satellites.search(query);
  const showing = open && query.trim() !== "";
  const activeSatellite = found[active];

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof HTMLInputElement) return;
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const change = (text: string) => {
    setQuery(text);
    setActive(0);
    setOpen(true);
  };

  const choose = (satellite: number) => {
    change("");
    // Puts a phone's keyboard away, so the globe can be seen.
    inputRef.current?.blur();
    onChoose(satellite);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    // Enter while typing Japanese or Chinese confirms a word rather than a result.
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter" && showing && activeSatellite !== undefined) {
      choose(activeSatellite);
    } else if (event.key === "ArrowDown" && showing && found.length > 0) {
      setActive((active + 1) % found.length);
    } else if (event.key === "ArrowUp" && showing && found.length > 0) {
      setActive((active - 1 + found.length) % found.length);
    } else if (event.key === "Escape" && query) {
      change("");
    } else {
      return;
    }
    event.preventDefault();
  };

  return (
    <search className="search">
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label="Search satellites by name or NORAD number"
        aria-expanded={showing}
        aria-controls="search-results"
        aria-autocomplete="list"
        aria-activedescendant={
          showing && activeSatellite !== undefined ? optionId(activeSatellite) : undefined
        }
        placeholder="Search satellites"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="go"
        value={query}
        onChange={(event) => change(event.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {showing && (
        // Keeps the field focused while a result is pressed, so the list doesn't close first.
        <div className="results" onMouseDown={(event) => event.preventDefault()}>
          <ul id="search-results" role="listbox" aria-label="Satellites">
            {found.map((satellite, index) => {
              const { name, noradId, orbit } = satellites.details(satellite);
              return (
                <li
                  key={satellite}
                  id={optionId(satellite)}
                  role="option"
                  aria-selected={index === active}
                  onMouseMove={() => setActive(index)}
                  onClick={() => choose(satellite)}
                >
                  <span className="result-name">{name}</span>
                  <span className="result-hint">
                    {nicknameOf(noradId) ??
                      purposeByName(noradId, name) ??
                      `${orbitTypes[orbit]?.name} orbit`}
                  </span>
                </li>
              );
            })}
          </ul>
          <p role="status">
            {total === 0
              ? "No active satellites match that."
              : total > found.length
                ? `${total.toLocaleString("en")} matches. Keep typing to narrow them down.`
                : `${total} ${total === 1 ? "match" : "matches"}`}
          </p>
        </div>
      )}
    </search>
  );
}
