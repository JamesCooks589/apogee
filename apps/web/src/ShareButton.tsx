import { useEffect, useState } from "react";
import { shareLink, type LinkView } from "./link";
import type { Clock } from "./scene/clock";
import { storyAddress } from "./story/stories";

const MESSAGE_TIME = 2500;

interface ShareButtonProps {
  name: string;
  /** A catalogue number, or the name of a spacecraft in links. */
  target: number | string;
  clock: Clock;
  /** What the link should open on, other than the view from far away. */
  view?: LinkView;
}

/**
 * Opens the share menu on phones and tablets, and copies the link everywhere else. If the scene is
 * showing another time, the link does too.
 */
export function ShareButton({ name, target, clock, view }: ShareButtonProps) {
  const [message, setMessage] = useState<string>();

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(undefined), MESSAGE_TIME);
    return () => clearTimeout(timer);
  }, [message]);

  const share = async () => {
    const time = clock.isLive() ? undefined : clock.now();
    // A story's own page shows it in link previews, but can't be set to another time.
    const page = view === "story" && time === undefined ? storyAddress(target) : undefined;
    const url = page
      ? `${window.location.origin}${import.meta.env.BASE_URL}${page}`
      : shareLink(window.location.href, target, time, view);
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch && "share" in navigator) {
      // Rejects when the menu is closed without choosing anything, which needs no message.
      await navigator.share({ title: `${name} on Apogee`, url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied");
    } catch {
      setMessage("Copy it from the address bar");
    }
  };

  return (
    <button type="button" className="share" onClick={() => void share()}>
      <span aria-live="polite">{message ?? "Share"}</span>
    </button>
  );
}
