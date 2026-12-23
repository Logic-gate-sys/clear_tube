import { applyYouTubeRestrictions } from "./restrictions";
import { normalizePreferences, type UserPreferences } from "../../shared/domain/profile";

const SESSION_KEY = "cleartube.session";
const PREFERENCES_KEY = "cleartube.preferences";
const OVERLAY_ID = "cleartube-access-overlay";

type AccessStatus = "idle" | "active" | "recovery";
type StoredSession = { status?: AccessStatus; endsAt?: number | null; recoveryEndsAt?: number | null };

let overlayTimer: ReturnType<typeof setInterval> | undefined;
let currentRecoveryEndsAt: number | null = null;

function formatCountdown(milliseconds: number): string {
  const seconds = Math.ceil(Math.max(0, milliseconds) / 1_000);
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function updateOverlayCountdown(): void {
  const host = document.getElementById(OVERLAY_ID);
  const output = host?.shadowRoot?.querySelector<HTMLElement>("#countdown");
  if (!output || currentRecoveryEndsAt === null) return;
  const remaining = currentRecoveryEndsAt - Date.now();
  output.textContent = remaining > 0 ? formatCountdown(remaining) : "00:00";
  if (remaining <= 0) {
    void chrome.runtime.sendMessage({ type: "GET_STATE" }).catch(() => undefined);
  }
}

function renderLock(status: AccessStatus, recoveryEndsAt: number | null): void {
  let host = document.getElementById(OVERLAY_ID);
  if (!host) {
    host = document.createElement("div");
    host.id = OVERLAY_ID;
    document.documentElement.append(host);
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <style>
        :host { all: initial; position: fixed; inset: 0; z-index: 2147483647; display: block; }
        .veil { width: 100%; min-height: 100vh; min-height: 100dvh; display: grid; place-items: center; padding: 24px; box-sizing: border-box; background: #101216; color: #f4f5f6; font: 16px/1.5 system-ui, sans-serif; text-align: center; }
        .card { width: min(100%, 440px); padding: 42px 32px; border: 1px solid #343944; border-radius: 22px; background: #191d24; box-sizing: border-box; }
        .mark { margin: 0 auto 18px; display: grid; place-items: center; width: 46px; height: 46px; border-radius: 14px; background: #d8f36a; color: #202711; font-weight: 800; font-size: 24px; }
        h1 { margin: 0 0 10px; font-size: clamp(24px, 5vw, 32px); letter-spacing: -.04em; }
        p { margin: 0; color: #b1b6c0; }
        #countdown { margin: 26px 0 18px; color: #d8f36a; font-size: clamp(48px, 12vw, 76px); line-height: 1; font-weight: 800; font-variant-numeric: tabular-nums; letter-spacing: -.04em; }
        .eyebrow { margin-bottom: 10px; color: #aab0ba; font-size: 11px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }
      </style>
      <main class="veil">
        <section class="card">
          <div class="mark">C</div>
          <div class="eyebrow" id="eyebrow"></div>
          <h1 id="heading"></h1>
          <div id="countdown" aria-live="off"></div>
          <p id="message"></p>
        </section>
      </main>`;
  }

  currentRecoveryEndsAt = status === "recovery" ? recoveryEndsAt : null;
  const shadow = host.shadowRoot!;
  const eyebrow = shadow.querySelector<HTMLElement>("#eyebrow")!;
  const heading = shadow.querySelector<HTMLElement>("#heading")!;
  const message = shadow.querySelector<HTMLElement>("#message")!;
  const countdown = shadow.querySelector<HTMLElement>("#countdown")!;

  if (status === "recovery") {
    eyebrow.textContent = "Recovery period";
    heading.textContent = "Your session is complete.";
    message.textContent = "Take a break. YouTube will unlock automatically when this countdown ends.";
    countdown.hidden = false;
    updateOverlayCountdown();
    if (!overlayTimer) overlayTimer = setInterval(updateOverlayCountdown, 1_000);
  } else {
    eyebrow.textContent = "Intentional access";
    heading.textContent = "Start with intention.";
    message.textContent = "YouTube is locked. Open ClearTube, choose your purpose, and start a session.";
    countdown.hidden = true;
    countdown.textContent = "";
    if (overlayTimer) clearInterval(overlayTimer);
    overlayTimer = undefined;
  }
}

function setAccess(status: AccessStatus, recoveryEndsAt: number | null, preferences: UserPreferences): void {
  const existing = document.getElementById(OVERLAY_ID);
  if (status === "active") {
    existing?.remove();
    currentRecoveryEndsAt = null;
    if (overlayTimer) clearInterval(overlayTimer);
    overlayTimer = undefined;
    applyYouTubeRestrictions(preferences.profile, preferences);
  } else {
    renderLock(status, recoveryEndsAt);
  }
}

async function syncFromStorage(): Promise<void> {
  const stored = await chrome.storage.local.get([SESSION_KEY, PREFERENCES_KEY]);
  const session = (stored[SESSION_KEY] as StoredSession | undefined) ?? {};
  const preferences = normalizePreferences(stored[PREFERENCES_KEY]);
  const status = session.status ?? "idle";
  setAccess(status, session.recoveryEndsAt ?? null, preferences);
}

chrome.runtime.onMessage.addListener((message: { type?: string; status?: AccessStatus; recoveryEndsAt?: number | null }) => {
  if (message.type === "SET_ACCESS" && message.status) {
    void syncFromStorage();
  }
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && (changes[SESSION_KEY] || changes[PREFERENCES_KEY])) void syncFromStorage();
});

let mutationTimer: ReturnType<typeof setTimeout> | undefined;
const observer = new MutationObserver(() => {
  if (mutationTimer) clearTimeout(mutationTimer);
  mutationTimer = setTimeout(() => { void syncFromStorage(); }, 350);
});
observer.observe(document.querySelector("ytd-app") ?? document.body, { childList: true, subtree: true });
void syncFromStorage();
