import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StandaloneStory } from "./StandaloneStory";
import { storyPages } from "./stories";

export { storyPages };

/** A story's page as HTML, for the build to write out. */
export async function render(slug: string): Promise<string> {
  const story = storyPages.find(({ page }) => page.slug === slug)!;
  const Content = await story.load();
  return renderToString(
    <StrictMode>
      <StandaloneStory story={story} Content={Content} />
    </StrictMode>,
  );
}
