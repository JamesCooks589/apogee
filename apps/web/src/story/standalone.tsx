import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { StandaloneStory } from "./StandaloneStory";
import { storyPages } from "./stories";
import "../styles.css";
import "./StoryPage.css";

// The page names its story, and already holds it as HTML from the build.
const root = document.getElementById("root")!;
const story = storyPages.find(({ page }) => page.slug === root.dataset.story);
story?.load().then(
  (Content) =>
    hydrateRoot(
      root,
      <StrictMode>
        <StandaloneStory story={story} Content={Content} />
      </StrictMode>,
    ),
  // Without it the page still reads, just without its moving parts.
  (error: unknown) => console.error(error),
);
