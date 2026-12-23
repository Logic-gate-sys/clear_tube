import type { SessionState } from "../../shared/domain/session";
import type { UserPreferences } from "../../shared/domain/profile";

export interface SessionRepository {
  readSession(): Promise<SessionState>;
  writeSession(state: SessionState): Promise<void>;
  readPreferences(): Promise<UserPreferences | null>;
  writePreferences(preferences: UserPreferences): Promise<void>;
}
