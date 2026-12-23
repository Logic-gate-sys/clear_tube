export type WeaknessProfile = "scrolling" | "watching" | "both";

export interface UserPreferences {
  profile: WeaknessProfile;
  recoveryMinutes: number;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  profile: "both",
  recoveryMinutes: 20
};

export function isWeaknessProfile(value: unknown): value is WeaknessProfile {
  return value === "scrolling" || value === "watching" || value === "both";
}
