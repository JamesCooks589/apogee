import { useEffect, type RefObject } from "react";
import type { SceneHandle } from "./scene/createScene";

/** On phones, the search box and time controls at the top take up this much, in pixels. */
const CONTROLS_HEIGHT = 112;

/**
 * Keeps the view clear of a panel. On phones it covers the bottom of the page. Anywhere else it's at
 * the side, which only matters when there's something to see across the whole page.
 */
export function usePanelInsets(
  ref: RefObject<HTMLElement | null>,
  scene: SceneHandle,
  wide: boolean,
) {
  useEffect(() => {
    const panel = ref.current;
    if (!panel) return;
    const observer = new ResizeObserver(() => {
      const acrossPage = panel.offsetWidth === document.documentElement.clientWidth;
      if (acrossPage) scene.setInsets({ top: CONTROLS_HEIGHT, bottom: panel.offsetHeight });
      else scene.setInsets({ left: wide ? panel.getBoundingClientRect().right : 0 });
    });
    observer.observe(panel);
    return () => {
      observer.disconnect();
      scene.setInsets({});
    };
  }, [ref, scene, wide]);
}
