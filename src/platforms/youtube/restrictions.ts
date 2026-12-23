import type { UserPreferences, WeaknessProfile } from "../../shared/domain/profile";
import { DEFAULT_PREFERENCES } from "../../shared/domain/profile";
import { YOUTUBE_SELECTORS } from "./selectors";

const STYLE_ID = "cleartube-distraction-controls";

export function getYouTubeRestrictionStyles(
  profile: WeaknessProfile,
  settings: Partial<UserPreferences> = DEFAULT_PREFERENCES
): string {
  const rules: string[] = [];
  const reduceScrolling = profile === "scrolling" || profile === "both";
  const reduceWatching = profile === "watching" || profile === "both";

  if (settings.disableShorts) rules.push(`${YOUTUBE_SELECTORS.shorts} { display: none !important; }`);
  if (reduceScrolling) rules.push(`${YOUTUBE_SELECTORS.homeFeed} { display: none !important; }`);
  if (settings.hideComments) rules.push(`${YOUTUBE_SELECTORS.comments} { display: none !important; }`);
  if (settings.hidePlaylist) rules.push(`${YOUTUBE_SELECTORS.playlist} { display: none !important; }`);
  if (settings.hideSuggestions) rules.push(`${YOUTUBE_SELECTORS.searchSuggestions} { display: none !important; }`);
  if (settings.hideRecommendations || reduceWatching) {
    rules.push(`${YOUTUBE_SELECTORS.relatedVideos} { display: none !important; }`);
  }
  if (settings.hideRecommendations) {
    rules.push(`${YOUTUBE_SELECTORS.homeFeed} { display: none !important; }`);
  }
  if (settings.grayscaleVideo) {
    rules.push(`${YOUTUBE_SELECTORS.video} { filter: grayscale(1) !important; }`);
  }

  return rules.join("\n");
}

export function applyYouTubeRestrictions(
  profile: WeaknessProfile,
  settings: Partial<UserPreferences> = DEFAULT_PREFERENCES
): void {
  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement("style");
    style.id = STYLE_ID;
    document.documentElement.append(style);
  }

  style.textContent = getYouTubeRestrictionStyles(profile, settings);

  const shouldDisableAutoplay = profile === "watching" || profile === "both";
  if (!shouldDisableAutoplay) return;

  const autoplay = document.querySelector<HTMLElement>(YOUTUBE_SELECTORS.autoplay);
  if (autoplay?.getAttribute("aria-checked") === "true") autoplay.click();
}
