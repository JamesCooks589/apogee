import { Fragment, useState, type ReactNode } from "react";
import { groups, isFleet, isListed } from "./satellites/groups";
import { orbitTypes } from "./satellites/orbitTypes";
import "./ViewControls.css";

interface ViewControlsProps {
  /** Every satellite, whatever the filter. */
  total: number;
  /** Satellites in each group, in the order of groups. Undefined while that's worked out. */
  groupCounts: number[] | "failed" | undefined;
  /** The group being shown, as an index into groups. Undefined shows everything. */
  group: number | undefined;
  onGroup: (group: number | undefined) => void;
  /** The list of groups has been opened, so its counts are needed. */
  onOpen: () => void;
  /** Satellites shown of each orbit type, in the order of orbitTypes. */
  orbitCounts: number[];
  colored: boolean;
  onColor: () => void;
  /** More buttons for the end of the row. */
  children?: ReactNode;
}

/** Buttons for which satellites are shown, and how they're coloured. */
export function ViewControls({
  total,
  groupCounts,
  group,
  onGroup,
  onOpen,
  orbitCounts,
  colored,
  onColor,
  children,
}: ViewControlsProps) {
  const [open, setOpen] = useState(false);
  const groupName = group === undefined ? undefined : groups[group]?.name;

  const toggle = () => {
    if (!open) onOpen();
    setOpen(!open);
  };

  const choose = (next: number | undefined) => {
    onGroup(next);
    // On phones the list covers the globe.
    if (window.matchMedia("(max-width: 600px)").matches) setOpen(false);
  };

  return (
    <div
      className={open ? "view-controls filtering" : "view-controls"}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        event.preventDefault();
        setOpen(false);
      }}
    >
      <div className="view-buttons">
        <button
          type="button"
          className={groupName && "active"}
          aria-expanded={open}
          aria-label={groupName ? `Filter: ${groupName}` : "Filter"}
          onClick={toggle}
        >
          Filter{groupName && <span className="wide-only">: {groupName}</span>}
        </button>
        <button type="button" aria-pressed={colored} aria-label="Colour by orbit" onClick={onColor}>
          Colour<span className="wide-only"> by orbit</span>
        </button>
        {children}
      </div>
      {open && (
        <fieldset className="filters">
          <legend className="visually-hidden">Show only</legend>
          {groupCounts === undefined || groupCounts === "failed" ? (
            <p role="status">
              {groupCounts ? "The details couldn’t load. Close this and try again." : "Loading…"}
            </p>
          ) : (
            [undefined, ...groups.keys()]
              .filter((option) => option === undefined || option === group || isListed(option))
              .map((option, index, shown) => (
                <Fragment key={option ?? "all"}>
                  {/* The fleets, picked out by design, come after a heading of their own. */}
                  {option !== undefined && isFleet(option) && !isFleet(shown[index - 1]!) && (
                    <p className="filters-heading">Fleets</p>
                  )}
                  <label>
                    <input
                      type="radio"
                      name="group"
                      checked={group === option}
                      onChange={() => choose(option)}
                    />
                    <span className="name">
                      {option === undefined ? "All satellites" : groups[option]!.name}
                    </span>
                    <span className="count">
                      {(option === undefined ? total : groupCounts[option]!).toLocaleString("en")}
                    </span>
                  </label>
                </Fragment>
              ))
          )}
        </fieldset>
      )}
      {colored && (
        <ul className="orbit-key">
          {orbitTypes.map(({ name, hint, color }, type) => (
            <li key={name}>
              <span className="dot" style={{ background: color }} />
              <span className="name">{name}</span>
              <span className="count">{orbitCounts[type]?.toLocaleString("en")}</span>
              <span className="hint">{hint}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
