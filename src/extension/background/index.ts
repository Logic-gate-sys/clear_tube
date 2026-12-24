import type { SessionState } from "../../shared/domain/session";
import { DEFAULT_PREFERENCES, type UserPreferences, isWeaknessProfile } from "../../shared/domain/profile";
import { startSession, transitionAt } from "../../core/session/session-service";
import { ChromeSessionRepository } from "../../infrastructure/storage/chrome-session-repository";
import { scheduleTransition, SESSION_ALARM } from "../../infrastructure/alarms/session-alarm";

const repository = new ChromeSessionRepository();

async function readPreferences(): Promise<UserPreferences> {
  return (await repository.readPreferences()) ?? DEFAULT_PREFERENCES;
}

// YouTube must load so the content script can render the full-screen gate.
// Blocking the navigation with DNR would prevent that overlay from ever appearing.
async function publishAccessState(state: SessionState): Promise<void> {
  const tabs = await chrome.tabs.query({ url: ["https://www.youtube.com/*", "https://youtube.com/*"] });
  for (const tab of tabs) {
    if (tab.id !== undefined) {
      void chrome.tabs.sendMessage(tab.id, {
        type: "SET_ACCESS", status: state.status, recoveryEndsAt: state.recoveryEndsAt
      }).catch(() => undefined);
    }
  }
}

async function reconcileState(): Promise<SessionState> {
  const current = await repository.readSession();
  const preferences = await readPreferences();
  const next = transitionAt(current, Date.now(), { recoveryMinutes: preferences.recoveryMinutes });
  if (next !== current) await repository.writeSession(next);
  await publishAccessState(next);
  const target = next.status === "active" ? next.endsAt : next.status === "recovery" ? next.recoveryEndsAt : null;
  await scheduleTransition(target);
  return next;
}

let operationQueue: Promise<unknown> = Promise.resolve();
function enqueue<T>(operation: () => Promise<T>): Promise<T> {
  const result = operationQueue.then(operation, operation);
  operationQueue = result.then(() => undefined, () => undefined);
  return result;
}
function reconcile(): Promise<SessionState> {
  return enqueue(reconcileState);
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
      return await enqueue(async () => {
      const state = await reconcileState();
      const next = startSession(state, message.durationMinutes!, Date.now(), message.purpose!);
      await repository.writeSession(next);
      await publishAccessState(next);
      await scheduleTransition(next.endsAt);
      return next;
      });
    })().then(sendResponse).catch((error: unknown) => sendResponse({ error: error instanceof Error ? error.message : "Unable to start session." }));
    return true;
  }

  if (message.type === "GET_STATE") {
    void enqueue(async () => {
      const session = await reconcileState();
      return { session, preferences: await repository.readPreferences() };
    }).then(sendResponse).catch((error: unknown) => sendResponse({ error: error instanceof Error ? error.message : "Unable to read session state." }));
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
      profile, recoveryMinutes,
      grayscaleVideo: message.preferences.grayscaleVideo as boolean,
      disableShorts: message.preferences.disableShorts as boolean,
      hideComments: message.preferences.hideComments as boolean,
      hidePlaylist: message.preferences.hidePlaylist as boolean,
      hideSuggestions: message.preferences.hideSuggestions as boolean,
      hideRecommendations: message.preferences.hideRecommendations as boolean
    };
    void enqueue(async () => {
      await repository.writePreferences(preferences);
      return reconcileState();
    }).then(sendResponse)
      .catch((error: unknown) => sendResponse({ error: error instanceof Error ? error.message : "Unable to save preferences." }));
    return true;
  }
  return false;
});

void reconcile();
