import type { WeaknessProfile } from "../../shared/domain/profile";

export interface PlatformAdapter {
  readonly id: string;
  applyRestrictions(profile: WeaknessProfile): void;
  showLockScreen(reason: "session-required" | "recovery"): void;
}
