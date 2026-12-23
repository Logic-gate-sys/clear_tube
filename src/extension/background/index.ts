import { IDLE_SESSION, type SessionState } from "../../shared/domain/session";
import { DEFAULT_PREFERENCES, type UserPreferences } from "../../shared/domain/profile";
import { transitionAt } from "../../core/session/session-service";
import { ChromeSessionRepository } from "../../infrastructure/storage/chrome-session-repository";
import { scheduleTransition, SESSION_ALARM } from "../../infrastructure/alarms/session-alarm";

const repository = new ChromeSessionRepository();
const BLOCK_RULE_ID = 1;

async function readPreferences(): Promise<UserPreferences> {
  return (await repository.readPreferences()) ?? DEFAULT_PREFERENCES;
}

async function applyNavigationPolicy(state: SessionState): Promise<void> {
  const shouldBlock = state.status !== "active";
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [BLOCK_RULE_ID],
    addRules: shouldBlock ? [{
      id: BLOCK_RULE_ID,
      priority: 1,
      action: { type: "block" },
      condition: { urlFilter: "||youtube.com/", resourceTypes: ["main_frame"] }
    }] : []
  });
}

async function reconcile(): Promise<SessionState> {
  const current = await repository.readSession();
  const preferences = await readPreferences();
  const next = transitionAt(current, Date.now(), { recoveryMinutes: preferences.recoveryMinutes });
  if (next !== current) await repository.writeSession(next);
  await applyNavigationPolicy(next);
  const target = next.status === "active" ? next.endsAt : next.status === "recovery" ? next.recoveryEndsAt : null;
  await scheduleTransition(target);
  return next;
}

chrome.runtime.onInstalled.addListener(() => { void reconcile(); });
chrome.runtime.onStartup.addListener(() => { void reconcile(); });
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === SESSION_ALARM) void reconcile();
});

chrome.runtime.onMessage.addListener((message: { type?: string; durationMinutes?: number }, _sender, sendResponse) => {
  if (message.type === "START_SESSION" && typeof message.durationMinutes === "number") {
    void (async () => {
      const state = await reconcile();
      if (state.status !== "idle") throw new Error("A session or recovery period is already active.");
      const next: SessionState = {
        status: "active",
        startedAt: Date.now(),
        endsAt: Date.now() + message.durationMinutes! * 60_000,
        recoveryEndsAt: null
      };
      await repository.writeSession(next);
      await applyNavigationPolicy(next);
      await scheduleTransition(next.endsAt);
      return next;
    })().then(sendResponse).catch((error: unknown) => sendResponse({ error: error instanceof Error ? error.message : "Unable to start session." }));
    return true;
  }

  if (message.type === "GET_STATE") {
    void reconcile().then(async (session) => sendResponse({ session, preferences: await readPreferences() }));
    return true;
  }

  if (message.type === "SAVE_PREFERENCES" && message.preferences) {
    void repository.writePreferences(message.preferences as UserPreferences).then(() => reconcile()).then(sendResponse);
    return true;
  }
  return false;
});

void reconcile();
