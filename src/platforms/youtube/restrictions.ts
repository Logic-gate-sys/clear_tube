import type { UserPreferences, WeaknessProfile } from "../../shared/domain/profile";
import { DEFAULT_PREFERENCES } from "../../shared/domain/profile";
import { YOUTUBE_SELECTORS } from "./selectors";

const STYLE_ID = "cleartube-distraction-controls";

export interface AutoplayControlState {
  ariaChecked: string | null;
  ariaLabel: string | null;
  title: string | null;
  tooltip: string | null;
}

/** Resolve YouTube's autoplay state across its switch and tooltip variants. */
export function isYouTubeAutoplayEnabled(state: AutoplayControlState): boolean {
  if (state.ariaChecked === "true") return true;
  if (state.ariaChecked === "false") return false;

  const description = [state.ariaLabel, state.title, state.tooltip]
    .filter((value): value is string => Boolean(value))
    .join(" ")
    .toLowerCase()
    .replace(/\s+/g, " ");

  if (/autoplay (is )?on|turn off autoplay|disable autoplay/.test(description)) return true;
  if (/autoplay (is )?off|turn on autoplay|enable autoplay/.test(description)) return false;
  return false;
}

export function getYouTubeRestrictionStyles(
  profile: WeaknessProfile,
  settings: Partial<UserPreferences> = DEFAULT_PREFERENCES
): string {
  const rules: string[] = [];
  void profile;

  if (settings.disableShorts) rules.push(`${YOUTUBE_SELECTORS.shorts} { display: none !important; }`);
  if (settings.hideComments) rules.push(`${YOUTUBE_SELECTORS.comments} { display: none !important; }`);
  if (settings.hidePlaylist) rules.push(`${YOUTUBE_SELECTORS.playlist} { display: none !important; }`);
  if (settings.hideSuggestions) rules.push(`${YOUTUBE_SELECTORS.searchSuggestions} { display: none !important; }`);
  if (settings.hideRecommendations) {
    rules.push(`${YOUTUBE_SELECTORS.relatedVideos} { display: none !important; }`);
    rules.push(`${YOUTUBE_SELECTORS.homeFeed} { display: none !important; }`);
  }
  if (settings.grayscaleVideo) {
    rules.push(`${YOUTUBE_SELECTORS.video} { filter: grayscale(1) !important; }`);
  }

  return rules.join("\n");
}

export function enforceYouTubeAutoplay(profile: WeaknessProfile): void {
  if (profile !== "watching" && profile !== "both") return;

  const autoplay = document.querySelector<HTMLElement>(YOUTUBE_SELECTORS.autoplay);
  if (!autoplay) return;

  const enabled = isYouTubeAutoplayEnabled({
    ariaChecked: autoplay.getAttribute("aria-checked"),
    ariaLabel: autoplay.getAttribute("aria-label"),
    title: autoplay.getAttribute("title"),
    tooltip: autoplay.getAttribute("data-tooltip-text")
  });

  if (enabled) autoplay.click();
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
  enforceYouTubeAutoplay(profile);
}
