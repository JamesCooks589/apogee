import { useEffect, useRef, useState, type ComponentType } from "react";
import type { Story, StoryProps } from "./stories";
import "./StoryPage.css";

interface StoryPageProps extends StoryProps {
  story: Story;
  onClose: () => void;
}

/** A long read that covers the globe. Give it a key so it starts at the top for each one. */
export function StoryPage({ story, onClose, ...props }: StoryPageProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const opener = useRef<Element>(null);
  const [Content, setContent] = useState<ComponentType<StoryProps>>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    opener.current ??= document.activeElement;
    if (!ref.current?.open) ref.current?.showModal();
    // So that the arrow keys and the space bar scroll it.
    page.current?.focus();
    return () => {
      // The browser's Back button takes the page away without closing it, which would lose focus.
      if (opener.current instanceof HTMLElement) opener.current.focus();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    story.load().then(
      (loaded) => {
        if (cancelled) return;
        if (loaded) setContent(() => loaded);
        else setFailed(true);
      },
      (error: unknown) => {
        console.error(error);
        if (!cancelled) setFailed(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [story, attempt]);

  return (
    <dialog
      ref={ref}
      className="story"
      aria-label={story.title}
      onClose={onClose}
      // Escape should close this, not deselect the satellite as well.
      onKeyDown={(event) => event.stopPropagation()}
    >
      <button type="button" className="story-close" onClick={() => ref.current?.close()}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="M3 3l10 10M13 3L3 13" />
        </svg>
        Close
      </button>
      <div ref={page} className="story-page" tabIndex={-1}>
        {Content && <Content {...props} />}
        {!Content && (
          <div className="story-wait" role="status">
            {failed ? (
              <>
                <p>The story couldn’t load.</p>
                <button
                  type="button"
                  onClick={() => {
                    setFailed(false);
                    setAttempt(attempt + 1);
                  }}
                >
                  Try again
                </button>
              </>
            ) : (
              <p>Loading the story…</p>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
