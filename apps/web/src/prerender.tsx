import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { Hangar } from "./hangar/Hangar";
import { hangar } from "./hangar/hangarModels";
import { StandaloneStory } from "./story/StandaloneStory";
import { storyPages } from "./story/stories";

export { hangar, storyPages };

/** A story's page as HTML, for the build to write out. */
export async function renderStory(slug: string): Promise<string> {
  const story = storyPages.find(({ page }) => page.slug === slug)!;
  const Content = await story.load();
  return renderToString(
    <StrictMode>
      <StandaloneStory story={story} Content={Content} />
    </StrictMode>,
  );
}

/** The hangar as HTML, opened on its first model. */
export function renderHangar(): string {
  return renderToString(
    <StrictMode>
      <Hangar first={undefined} />
    </StrictMode>,
  );
}
