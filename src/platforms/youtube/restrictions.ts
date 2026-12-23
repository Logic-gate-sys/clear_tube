import type { WeaknessProfile } from "../../shared/domain/profile";
import { YOUTUBE_SELECTORS } from "./selectors";

const STYLE_ID = "cleartube-distraction-controls";

export function getYouTubeRestrictionStyles(profile: WeaknessProfile): string {
  const rules: string[] = [];
  const reduceScrolling = profile === "scrolling" || profile === "both";
  const reduceWatching = profile === "watching" || profile === "both";

  if (reduceScrolling) {
    rules.push(
      `${YOUTUBE_SELECTORS.shorts} { display: none !important; }`,
      `${YOUTUBE_SELECTORS.homeFeed} { display: none !important; }`
    );
  }

  if (reduceWatching) {
    rules.push(`${YOUTUBE_SELECTORS.relatedVideos} { display: none !important; }`);
  }

  return rules.join("\\n");
}

export function applyYouTubeRestrictions(profile: WeaknessProfile): void {
  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement("style");
    style.id = STYLE_ID;
    document.documentElement.append(style);
  }

  style.textContent = getYouTubeRestrictionStyles(profile);

  const shouldDisableAutoplay = profile === "watching" || profile === "both";
  if (!shouldDisableAutoplay) return;

  const autoplay = document.querySelector<HTMLElement>(YOUTUBE_SELECTORS.autoplay);
  if (autoplay?.getAttribute("aria-checked") === "true") autoplay.click();
}
