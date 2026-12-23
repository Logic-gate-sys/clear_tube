import { applyYouTubeRestrictions } from "./restrictions";
import type { WeaknessProfile } from "../../shared/domain/profile";

const KEY = "cleartube.preferences";

async function sync(): Promise<void> {
  const stored = await chrome.storage.local.get(KEY);
  const preferences = stored[KEY] as { profile?: WeaknessProfile } | undefined;
  if (preferences?.profile) applyYouTubeRestrictions(preferences.profile);
}

void sync();
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[KEY]) void sync();
});
