import { applyYouTubeRestrictions } from "./restrictions";
import type { WeaknessProfile } from "../../shared/domain/profile";

const SESSION_KEY = "cleartube.session";
const PREFERENCES_KEY = "cleartube.preferences";
const OVERLAY_ID = "cleartube-access-overlay";

type AccessStatus = "idle" | "active" | "recovery";

function renderLock(status: AccessStatus): void {
  let host = document.getElementById(OVERLAY_ID);
  if (!host) {
    host = document.createElement("div");
    host.id = OVERLAY_ID;
    document.documentElement.append(host);
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <style>
        :host { all: initial; position: fixed; inset: 0; z-index: 2147483647; }
        .veil { min-height: 100vh; display: grid; place-items: center; padding: 24px; box-sizing: border-box; background: #101216; color: #f4f5f6; font: 16px/1.5 system-ui, sans-serif; text-align: center; }
        .card { max-width: 380px; padding: 32px; border: 1px solid #343944; border-radius: 18px; background: #191d24; }
        .mark { margin: 0 auto 16px; display: grid; place-items: center; width: 42px; height: 42px; border-radius: 13px; background: #d8f36a; color: #202711; font-weight: 800; font-size: 22px; }
        h1 { margin: 0 0 8px; font-size: 23px; } p { margin: 0; color: #b1b6c0; }
      </style>
      <div class="veil"><section class="card"><div class="mark">C</div><h1 id="heading">YouTube is paused</h1><p id="message"></p></section></div>`;
  }
  const shadow = host.shadowRoot!;
  shadow.querySelector("#heading")!.textContent = status === "recovery" ? "Recovery time" : "Start with intention";
  shadow.querySelector("#message")!.textContent = status === "recovery"
    ? "Your planned session has ended. YouTube will be available again when your recovery period is complete."
    : "YouTube is locked until you choose a purpose and start a session in ClearTube.";
}

function setAccess(status: AccessStatus): void {
  const existing = document.getElementById(OVERLAY_ID);
  if (status === "active") {
    existing?.remove();
    void chrome.storage.local.get(PREFERENCES_KEY).then((stored) => {
      const preferences = stored[PREFERENCES_KEY] as { profile?: WeaknessProfile } | undefined;
      if (preferences?.profile) applyYouTubeRestrictions(preferences.profile);
    });
  } else {
    renderLock(status);
  }
}

async function syncFromStorage(): Promise<void> {
  const stored = await chrome.storage.local.get([SESSION_KEY, PREFERENCES_KEY]);
  const session = stored[SESSION_KEY] as { status?: AccessStatus } | undefined;
  const preferences = stored[PREFERENCES_KEY] as { profile?: WeaknessProfile } | undefined;
  const status = session?.status ?? "idle";
  setAccess(status);
  if (status === "active" && preferences?.profile) applyYouTubeRestrictions(preferences.profile);
}

chrome.runtime.onMessage.addListener((message: { type?: string; status?: AccessStatus }) => {
  if (message.type === "SET_ACCESS" && message.status) setAccess(message.status);
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && (changes[SESSION_KEY] || changes[PREFERENCES_KEY])) void syncFromStorage();
});

let mutationTimer: ReturnType<typeof setTimeout> | undefined;
const observer = new MutationObserver(() => {
  if (mutationTimer) clearTimeout(mutationTimer);
  mutationTimer = setTimeout(() => {
    void chrome.storage.local.get([SESSION_KEY, PREFERENCES_KEY]).then((stored) => {
      const session = stored[SESSION_KEY] as { status?: AccessStatus } | undefined;
      const preferences = stored[PREFERENCES_KEY] as { profile?: WeaknessProfile } | undefined;
      if ((session?.status ?? "idle") === "active" && preferences?.profile) {
        applyYouTubeRestrictions(preferences.profile);
      }
    });
  }, 350);
});
observer.observe(document.querySelector("ytd-app") ?? document.body, { childList: true, subtree: true });
void syncFromStorage();
