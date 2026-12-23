import type { WeaknessProfile } from "../../shared/domain/profile";
import { YOUTUBE_SELECTORS } from "./selectors";

const STYLE_ID = "cleartube-distraction-controls";

export function applyYouTubeRestrictions(profile: WeaknessProfile): void {
  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement("style");
    style.id = STYLE_ID;
    document.documentElement.append(style);
  }

  const hideShorts = profile === "scrolling" || profile === "both";
  const hideRecommendations = true;
  style.textContent = [
    hideShorts ? `${YOUTUBE_SELECTORS.shorts} { display: none !important; }` : "",
    hideRecommendations ? `${YOUTUBE_SELECTORS.recommendations} { display: none !important; }` : ""
  ].filter(Boolean).join("\n");

  const autoplay = document.querySelector<HTMLElement>(YOUTUBE_SELECTORS.autoplay);
  if (autoplay?.getAttribute("aria-checked") === "true") autoplay.click();
}
