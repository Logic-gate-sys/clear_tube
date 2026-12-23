import type { SessionState } from "../../shared/domain/session";
import { DEFAULT_PREFERENCES, type UserPreferences, isWeaknessProfile } from "../../shared/domain/profile";
import { startSession, transitionAt } from "../../core/session/session-service";
import { ChromeSessionRepository } from "../../infrastructure/storage/chrome-session-repository";
import { scheduleTransition, SESSION_ALARM } from "../../infrastructure/alarms/session-alarm";

const repository = new ChromeSessionRepository();
const BLOCK_RULE_ID = 1;

async function readPreferences(): Promise<UserPreferences> {
  return (await repository.readPreferences()) ?? DEFAULT_PREFERENCES;
}

async function applyNavigationPolicy(state: SessionState): Promise<void> {
  const shouldBlock = state.status !== "active";
  const addRules: chrome.declarativeNetRequest.Rule[] = shouldBlock ? [{
    id: BLOCK_RULE_ID,
    priority: 1,
    action: { type: chrome.declarativeNetRequest.RuleActionType.BLOCK },
    condition: { urlFilter: "||youtube.com/", resourceTypes: [chrome.declarativeNetRequest.ResourceType.MAIN_FRAME] }
  }] : [];
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [BLOCK_RULE_ID],
    addRules
  });
  const tabs = await chrome.tabs.query({ url: ["https://www.youtube.com/*", "https://youtube.com/*"] });
  for (const tab of tabs) {
    if (tab.id !== undefined) {
      void chrome.tabs.sendMessage(tab.id, { type: "SET_ACCESS", status: state.status, recoveryEndsAt: state.recoveryEndsAt }).catch(() => undefined);
    }
  }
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

chrome.runtime.onMessage.addListener((message: {
  type?: string;
  durationMinutes?: number;
  purpose?: string;
  preferences?: { profile?: unknown; recoveryMinutes?: unknown; grayscaleVideo?: unknown; disableShorts?: unknown; hideComments?: unknown; hidePlaylist?: unknown; hideSuggestions?: unknown; hideRecommendations?: unknown };
}, _sender, sendResponse) => {
  if (message.type === "START_SESSION" && typeof message.durationMinutes === "number" && typeof message.purpose === "string") {
    void (async () => {
      const state = await reconcile();
      const next = startSession(state, message.durationMinutes!, Date.now(), message.purpose!);
      await repository.writeSession(next);
      await applyNavigationPolicy(next);
      await scheduleTransition(next.endsAt);
      return next;
    })().then(sendResponse).catch((error: unknown) => sendResponse({ error: error instanceof Error ? error.message : "Unable to start session." }));
    return true;
  }

  if (message.type === "GET_STATE") {
    void reconcile().then(async (session) => sendResponse({
      session,
      preferences: await repository.readPreferences()
    }));
    return true;
  }

  if (message.type === "SAVE_PREFERENCES" && message.preferences) {
    const { profile, recoveryMinutes } = message.preferences;
    const booleanSettings = ["grayscaleVideo", "disableShorts", "hideComments", "hidePlaylist", "hideSuggestions", "hideRecommendations"] as const;
    const invalidBoolean = booleanSettings.some((key) => typeof message.preferences?.[key] !== "boolean");
    if (!isWeaknessProfile(profile) || typeof recoveryMinutes !== "number" ||
        !Number.isInteger(recoveryMinutes) || recoveryMinutes < 1 || recoveryMinutes > 120 || invalidBoolean) {
      sendResponse({ error: "Choose a valid profile, recovery period, and content settings." });
      return false;
    }
    const preferences: UserPreferences = {
      profile,
      recoveryMinutes,
      grayscaleVideo: message.preferences.grayscaleVideo as boolean,
      disableShorts: message.preferences.disableShorts as boolean,
      hideComments: message.preferences.hideComments as boolean,
      hidePlaylist: message.preferences.hidePlaylist as boolean,
      hideSuggestions: message.preferences.hideSuggestions as boolean,
      hideRecommendations: message.preferences.hideRecommendations as boolean
    };
    void repository.writePreferences(preferences).then(() => reconcile()).then(sendResponse)
      .catch((error: unknown) => sendResponse({ error: error instanceof Error ? error.message : "Unable to save preferences." }));
    return true;
  }
  return false;
});

void reconcile();
