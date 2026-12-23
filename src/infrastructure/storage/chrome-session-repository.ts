import { IDLE_SESSION, type SessionState } from "../../shared/domain/session";
import { DEFAULT_PREFERENCES, normalizePreferences, type UserPreferences } from "../../shared/domain/profile";
import type { SessionRepository } from "./session-repository";

const SESSION_KEY = "cleartube.session";
const PREFERENCES_KEY = "cleartube.preferences";

export class ChromeSessionRepository implements SessionRepository {
  async readSession(): Promise<SessionState> {
    const stored = await chrome.storage.local.get(SESSION_KEY);
    return (stored[SESSION_KEY] as SessionState | undefined) ?? IDLE_SESSION;
  }

  async writeSession(state: SessionState): Promise<void> {
    await chrome.storage.local.set({ [SESSION_KEY]: state });
  }

  async readPreferences(): Promise<UserPreferences | null> {
    const stored = await chrome.storage.local.get(PREFERENCES_KEY);
    const preferences = stored[PREFERENCES_KEY];
    return preferences === undefined ? null : normalizePreferences(preferences);
  }

  async writePreferences(preferences: UserPreferences): Promise<void> {
    await chrome.storage.local.set({ [PREFERENCES_KEY]: preferences });
  }
}

export { DEFAULT_PREFERENCES };
