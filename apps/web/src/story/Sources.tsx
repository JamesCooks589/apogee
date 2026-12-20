import { Children, type ReactNode } from "react";

interface SourceProps {
  /** Who published it. */
  of: string;
  /** Its address. */
  at: string;
  /** What the article is called. Left out right after a fact, where only the publisher shows. */
  children?: string;
}

/** A link to where a fact comes from. It opens in a new tab, to keep the place in the story. */
export function Source({ of, at, children }: SourceProps) {
  return (
    <a
      className={children ? undefined : "source"}
      href={at}
      target="_blank"
      rel="noreferrer"
      aria-label={children ? undefined : `${of}, source`}
    >
      {children ? `${children} (${of})` : of}
    </a>
  );
}

/** The articles a section was written from. */
export function ReadMore({ children }: { children: ReactNode }) {
  return (
    <div className="read-more">
      <h3>Read more</h3>
      <ul>
        {Children.map(children, (source) => (
          <li>{source}</li>
        ))}
      </ul>
    </div>
  );
}
