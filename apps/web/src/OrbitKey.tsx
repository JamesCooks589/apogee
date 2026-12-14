import { orbitTypes } from "./satellites/orbitTypes";
import "./OrbitKey.css";

interface OrbitKeyProps {
  /** Satellites of each orbit type, in the order of orbitTypes. */
  counts: number[];
  colored: boolean;
  onToggle: () => void;
}

export function OrbitKey({ counts, colored, onToggle }: OrbitKeyProps) {
  return (
    <div className="orbit-key">
      <button type="button" aria-pressed={colored} onClick={onToggle}>
        Colour by orbit
      </button>
      {colored && (
        <ul>
          {orbitTypes.map(({ name, hint, color }, type) => (
            <li key={name}>
              <span className="dot" style={{ background: color }} />
              <span className="name">{name}</span>
              <span className="count">{counts[type]?.toLocaleString("en")}</span>
              <span className="hint">{hint}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
