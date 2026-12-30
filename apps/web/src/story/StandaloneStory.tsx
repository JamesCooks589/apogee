import { useState, type ComponentType } from "react";
import { useMoment, useSchedule } from "../ScheduleNow";
import { loadWebbSchedule } from "../satellites/loadData";
import { createClock } from "../scene/clock";
import type { Story, StoryProps } from "./stories";

/** Away from the globe there's nothing to measure. */
const unmeasured = () => undefined;

interface StandaloneStoryProps {
  story: Story;
  Content: ComponentType<StoryProps>;
}

/**
 * A story as a page of its own, written out when the site is built so that it reads without
 * JavaScript, and comes alive with it. Links lead to the globe for what only it can show.
 */
export function StandaloneStory({ story, Content }: StandaloneStoryProps) {
  const [clock] = useState(() => createClock());
  const { target } = story.page;
  const isWebb = target === "webb";
  const moment = useMoment(useSchedule(loadWebbSchedule, isWebb), clock);

  const globe = (view?: "close") => {
    const which = typeof target === "number" ? `sat=${target}` : `craft=${target}`;
    return `${import.meta.env.BASE_URL}?${which}${view ? `&view=${view}` : ""}`;
  };

  return (
    <div className="story standalone">
      <a className="story-home" href={import.meta.env.BASE_URL}>
        Apogee
      </a>
      <a className="story-close" href={globe()}>
        See it on the globe
      </a>
      <main className="story-page">
        <Content
          clock={clock}
          id={typeof target === "number" ? target : undefined}
          measure={unmeasured}
          moment={isWebb ? moment : undefined}
          onApproach={() => window.location.assign(globe("close"))}
        />
      </main>
    </div>
  );
}
