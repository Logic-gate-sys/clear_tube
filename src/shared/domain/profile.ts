export type WeaknessProfile = "scrolling" | "watching" | "both";

export interface YouTubeContentSettings {
  grayscaleVideo: boolean;
  disableShorts: boolean;
  hideComments: boolean;
  hidePlaylist: boolean;
  hideSuggestions: boolean;
  hideRecommendations: boolean;
}

export interface UserPreferences extends YouTubeContentSettings {
  profile: WeaknessProfile;
  recoveryMinutes: number;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  profile: "both",
  recoveryMinutes: 20,
  grayscaleVideo: false,
  disableShorts: true,
  hideComments: false,
  hidePlaylist: false,
  hideSuggestions: false,
  hideRecommendations: false
};

export function isWeaknessProfile(value: unknown): value is WeaknessProfile {
  return value === "scrolling" || value === "watching" || value === "both";
}

export function normalizePreferences(value: unknown): UserPreferences {
  const stored = value && typeof value === "object" ? value as Partial<UserPreferences> : {};
  return {
    ...DEFAULT_PREFERENCES,
    ...stored,
    profile: isWeaknessProfile(stored.profile) ? stored.profile : DEFAULT_PREFERENCES.profile,
    recoveryMinutes: typeof stored.recoveryMinutes === "number" &&
      Number.isInteger(stored.recoveryMinutes) && stored.recoveryMinutes >= 1 && stored.recoveryMinutes <= 120
      ? stored.recoveryMinutes : DEFAULT_PREFERENCES.recoveryMinutes,
    grayscaleVideo: typeof stored.grayscaleVideo === "boolean" ? stored.grayscaleVideo : DEFAULT_PREFERENCES.grayscaleVideo,
    disableShorts: typeof stored.disableShorts === "boolean" ? stored.disableShorts : DEFAULT_PREFERENCES.disableShorts,
    hideComments: typeof stored.hideComments === "boolean" ? stored.hideComments : DEFAULT_PREFERENCES.hideComments,
    hidePlaylist: typeof stored.hidePlaylist === "boolean" ? stored.hidePlaylist : DEFAULT_PREFERENCES.hidePlaylist,
    hideSuggestions: typeof stored.hideSuggestions === "boolean" ? stored.hideSuggestions : DEFAULT_PREFERENCES.hideSuggestions,
    hideRecommendations: typeof stored.hideRecommendations === "boolean" ? stored.hideRecommendations : DEFAULT_PREFERENCES.hideRecommendations
  };
}
