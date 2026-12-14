import { useEffect, useState } from "react";
import { shareLink } from "./link";

const MESSAGE_TIME = 2500;

/** Opens the share menu on phones and tablets, and copies the link everywhere else. */
export function ShareButton({ name, noradId }: { name: string; noradId: number }) {
  const [message, setMessage] = useState<string>();

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(undefined), MESSAGE_TIME);
    return () => clearTimeout(timer);
  }, [message]);

  const share = async () => {
    const url = shareLink(window.location.href, noradId);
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
