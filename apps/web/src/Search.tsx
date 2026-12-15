import { useEffect, useMemo, useRef, useState } from "react";
import { craftById, searchCrafts, WEBB } from "./deepspace/crafts";
import { describe, nicknameOf, purposeByName, starters } from "./satellites/about";
import type { CatalogEntry } from "./satellites/catalog";
import type { SatelliteInfo } from "./satellites/createSatellites";
import { findGroup, groups } from "./satellites/groups";
import { orbitTypes } from "./satellites/orbitTypes";
import { simplify } from "./satellites/search";
import "./Search.css";

interface SearchProps {
  satellites: SatelliteInfo;
  /** Lets people search by owner too, once it's here. */
  catalog: Map<number, CatalogEntry> | undefined;
  onChoose: (satellite: number) => void;
  /** Undefined when there's no way to show spacecraft further out. */
  onCraft: ((craft: number) => void) | undefined;
  onGroup: (group: number) => void;
  /** Someone is about to search, so the catalogue is worth loading. */
  onOpen: () => void;
}

/** Something to pick from the list: a satellite, a spacecraft further out, or a group to filter by. */
type Option = { satellite: number } | { craft: number } | { group: number };

const optionId = (index: number) => `search-option-${index}`;

/** What to say under the results. */
function summary(shown: number, total: number, hasGroup: boolean): string {
  if (total > shown) {
    return `${total.toLocaleString("en")} matches. Keep typing to narrow them down.`;
  }
  if (total > 0) return `${total} ${total === 1 ? "match" : "matches"}`;
  return hasGroup ? "No satellites have that name." : "No active satellites match that.";
}

export function Search({ satellites, catalog, onChoose, onCraft, onGroup, onOpen }: SearchProps) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [narrow] = useState(() => window.matchMedia("(max-width: 400px)").matches);

  const owners = useMemo(() => {
    if (!catalog) return undefined;
    return Array.from({ length: satellites.count }, (_, satellite) => {
      const entry = catalog.get(satellites.details(satellite).noradId);
      return simplify(`${entry?.operator ?? ""} ${entry?.country ?? ""}`);
    });
  }, [satellites, catalog]);

  const empty = query.trim() === "";
  const found = satellites.search(query, owners);
  const group = findGroup(query);
  const listed = empty
    ? starters.map(satellites.find).filter((satellite) => satellite !== undefined)
    : found.satellites;
  const options: Option[] = listed.map((satellite) => ({ satellite }));
  const distant = !onCraft ? [] : empty ? [craftById(WEBB)!] : searchCrafts(query);
  // There are only a few of these, so a match is most likely the one meant.
  options.splice(empty ? options.length : 0, 0, ...distant.map(({ id }) => ({ craft: id })));
  // "Weather" most likely means all of them, but "space station" means the station.
  if (group !== undefined) options.splice(found.sure ? options.length : 0, 0, { group });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof HTMLInputElement) return;
      if (document.querySelector("dialog[open]")) return;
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

  const choose = (option: Option) => {
    change("");
    // Puts a phone's keyboard away, so the globe can be seen.
    inputRef.current?.blur();
    setOpen(false);
    if ("group" in option) onGroup(option.group);
    else if ("craft" in option) onCraft?.(option.craft);
    else onChoose(option.satellite);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    // Enter while typing Japanese or Chinese confirms a word rather than a result.
    if (event.nativeEvent.isComposing) return;
    const option = options[active];
    if (event.key === "Enter" && open && option) {
      choose(option);
    } else if (event.key === "ArrowDown" && open && options.length > 0) {
      setActive((active + 1) % options.length);
    } else if (event.key === "ArrowUp" && open && options.length > 0) {
      setActive((active - 1 + options.length) % options.length);
    } else if (event.key === "Escape" && (query || open)) {
      change("");
      setOpen(false);
    } else {
      return;
    }
    event.preventDefault();
  };

  const nameOf = (option: Option) => {
    if ("group" in option) return groups[option.group]!.name;
    if ("craft" in option) return craftById(option.craft)!.name;
    return satellites.details(option.satellite).name;
  };

  const hintFor = (option: Option) => {
    if ("group" in option) return "Show only these";
    if ("craft" in option) return craftById(option.craft)!.purpose;
    const { satellite } = option;
    const { name, noradId, orbit } = satellites.details(satellite);
    const entry = catalog?.get(noradId);
    const purpose = entry ? describe(noradId, name, entry)?.purpose : purposeByName(noradId, name);
    return nicknameOf(noradId) ?? purpose ?? `${orbitTypes[orbit]?.name} orbit`;
  };

  return (
    <search className="search">
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label="Search satellites by name, owner, purpose or NORAD number"
        aria-expanded={open}
        aria-controls="search-results"
        aria-autocomplete="list"
        aria-activedescendant={open && options[active] ? optionId(active) : undefined}
        placeholder={narrow ? "Search" : "Search satellites"}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="go"
        value={query}
        onChange={(event) => change(event.target.value)}
        onFocus={() => {
          setOpen(true);
          onOpen();
        }}
        onClick={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {open && (
        // Keeps the field focused while a result is pressed, so the list doesn't close first.
        <div className="results" onMouseDown={(event) => event.preventDefault()}>
          {empty && <p className="results-title">Good places to start</p>}
          <ul id="search-results" role="listbox" aria-label="Results">
            {options.map((option, index) => (
              <li
                key={Object.entries(option).join()}
                id={optionId(index)}
                role="option"
                aria-selected={index === active}
                onMouseMove={() => setActive(index)}
                onClick={() => choose(option)}
              >
                <span className="result-name">{nameOf(option)}</span>
                <span className="result-hint">{hintFor(option)}</span>
              </li>
            ))}
          </ul>
          {!empty && (
            <p role="status">
              {summary(
                found.satellites.length + distant.length,
                found.total + distant.length,
                group !== undefined,
              )}
            </p>
          )}
        </div>
      )}
    </search>
  );
}
