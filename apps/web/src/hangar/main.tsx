import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { Hangar } from "./Hangar";
import { hangar } from "./hangarModels";
import { HangarView } from "./HangarView";
import "../styles.css";
import "./Hangar.css";

const root = document.getElementById("root")!;
const params = new URL(window.location.href).searchParams;
const thumb = hangar.find(({ slug }) => slug === params.get("thumb"));

if (thumb) {
  // For scripts/hangar-thumbs.mjs: one model on its own, which says when it's drawn.
  createRoot(root).render(
    <div className="hangar-thumb">
      <HangarView model={thumb} still onReady={() => (document.body.dataset.ready = "")} />
    </div>,
  );
} else {
  const first = params.get("model") ?? undefined;
  const page = (
    <StrictMode>
      <Hangar first={first} />
    </StrictMode>
  );
  // The page already holds the first model from the build. Asked for another, it starts afresh.
  if (!first || first === hangar[0]!.slug) hydrateRoot(root, page);
  else {
    root.replaceChildren();
    createRoot(root).render(page);
  }
}
