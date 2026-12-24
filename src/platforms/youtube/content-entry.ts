import { applyYouTubeRestrictions, enforceYouTubeAutoplay } from "./restrictions";
import { pauseYouTubePlayback } from "./playback";
import { normalizePreferences, type UserPreferences } from "../../shared/domain/profile";

const OVERLAY_ID = "cleartube-access-overlay";
type AccessStatus = "idle" | "active" | "recovery";
type SessionSnapshot = { status: AccessStatus; endsAt: number | null; recoveryEndsAt: number | null; purpose?: string | null };
type StateResponse = { session: SessionSnapshot; preferences: UserPreferences | null };

let hasContinued = false;
let gateObserver: MutationObserver | undefined;
let overlayTimer: ReturnType<typeof setInterval> | undefined;
let activeEndsAt: number | null = null;
let recoveryEndsAt: number | null = null;
let currentStatus: AccessStatus = "idle";
let lastPreferences = normalizePreferences(undefined);
let refreshInFlight = false;
let refreshPending = false;
let restrictionSignature = "";

function formatCountdown(milliseconds: number): string {
  const seconds = Math.ceil(Math.max(0, milliseconds) / 1_000);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function syncRestrictions(): void {
  if (!document.documentElement) return;
  const signature = JSON.stringify(lastPreferences);
  if (signature !== restrictionSignature) {
    applyYouTubeRestrictions(lastPreferences.profile, lastPreferences);
    restrictionSignature = signature;
  } else {
    // YouTube can recreate the player after initial injection. Re-check autoplay
    // whenever its control is replaced or its accessible state changes.
    enforceYouTubeAutoplay(lastPreferences.profile);
  }
}

function removeOverlay(): void {
  // Mark the page as admitted before removing the node. The DOM observer must
  // not interpret this intentional removal as YouTube having removed our gate.
  hasContinued = true;
  document.getElementById(OVERLAY_ID)?.remove();
}

function renderOverlay(status: AccessStatus): void {
  let host = document.getElementById(OVERLAY_ID);
  if (!host) {
    host = document.createElement("div");
    host.id = OVERLAY_ID;
    const root = document.documentElement;
    if (!root) return;
    host.style.cssText = "all:initial!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483647!important;display:block!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important;";
    root.appendChild(host);
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <style>
        :host { all: initial; position: fixed; inset: 0; z-index: 2147483647; display: block; pointer-events: auto; }
        .veil { width: 100%; min-height: 100vh; min-height: 100dvh; display: grid; place-items: center; padding: 24px; box-sizing: border-box; background: #101216; color: #f4f5f6; font: 16px/1.5 system-ui, sans-serif; text-align: center; }
        .card { width: min(100%, 440px); padding: 42px 32px; border: 1px solid #343944; border-radius: 22px; background: #191d24; box-sizing: border-box; }
        .mark { margin: 0 auto 18px; display: grid; place-items: center; width: 46px; height: 46px; border-radius: 14px; background: #d8f36a; color: #202711; font-weight: 800; font-size: 24px; }
        h1 { margin: 0 0 10px; font-size: clamp(24px, 5vw, 32px); letter-spacing: -.04em; }
        p { margin: 0; color: #b1b6c0; }
        #countdown { margin: 26px 0 18px; color: #d8f36a; font-size: clamp(48px, 12vw, 76px); line-height: 1; font-weight: 800; font-variant-numeric: tabular-nums; letter-spacing: -.04em; }
        .eyebrow { margin-bottom: 10px; color: #aab0ba; font-size: 11px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }
        .continue { width: 100%; margin-top: 24px; padding: 13px 18px; border: 0; border-radius: 10px; background: #d8f36a; color: #202711; font: 700 14px system-ui, sans-serif; cursor: pointer; }
        .continue:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
      </style>
      <main class="veil"><section class="card">
        <div class="mark">C</div><div class="eyebrow" id="eyebrow"></div>
        <h1 id="heading"></h1><div id="countdown" aria-live="off"></div>
        <p id="message"></p><button class="continue" id="continue" hidden>Continue to YouTube</button>
      </section></main>`;
  }
  const shadow = host.shadowRoot!;
  const eyebrow = shadow.querySelector<HTMLElement>("#eyebrow")!;
  const heading = shadow.querySelector<HTMLElement>("#heading")!;
  const message = shadow.querySelector<HTMLElement>("#message")!;
  const countdown = shadow.querySelector<HTMLElement>("#countdown")!;
  const button = shadow.querySelector<HTMLButtonElement>("#continue")!;

  if (status === "active") {
    eyebrow.textContent = "Intentional access";
    heading.textContent = "Ready for your session?";
    message.textContent = "Your session is active. Continue only if you're ready to focus on the purpose you set.";
    countdown.hidden = false;
    countdown.textContent = formatCountdown((activeEndsAt ?? Date.now()) - Date.now());
    button.hidden = false;
    button.onclick = () => {
      if (activeEndsAt === null || Date.now() >= activeEndsAt) { void syncFromBackground(); return; }
      removeOverlay();
      applyYouTubeRestrictions(lastPreferences.profile, lastPreferences);
    };
  } else if (status === "recovery") {
    eyebrow.textContent = "Recovery period";
    heading.textContent = "Your session is complete.";
    message.textContent = "YouTube is locked until your recovery period ends.";
    countdown.hidden = false;
    countdown.textContent = formatCountdown((recoveryEndsAt ?? Date.now()) - Date.now());
    button.hidden = true;
  } else {
    eyebrow.textContent = "Intentional access";
    heading.textContent = "Start with intention.";
    message.textContent = "YouTube is locked. Open ClearTube, choose your purpose, and start a session.";
    countdown.hidden = true;
    button.hidden = true;
  }
}

function applyState(session: SessionSnapshot, preferences: UserPreferences): void {
  const previousStatus = currentStatus;
  currentStatus = session.status;
  activeEndsAt = session.endsAt;
  recoveryEndsAt = session.recoveryEndsAt;
  lastPreferences = preferences;
  // A page must not keep playing media behind the lock. Stop playback before
  // rendering recovery/idle, and while an active session awaits admission.
  if (session.status !== "active" || !hasContinued) pauseYouTubePlayback();
  // Content preferences are independent of session access and apply in every state.
  syncRestrictions();

  if (session.status === "active") {
    if (activeEndsAt === null || Date.now() >= activeEndsAt) {
      pauseYouTubePlayback();
      void syncFromBackground();
      return;
    }
    if (previousStatus !== "active") hasContinued = false;
    if (hasContinued) {
      removeOverlay();
    } else {
      renderOverlay("active");
    }
  } else {
    hasContinued = false;
    renderOverlay(session.status);
  }
  if (!overlayTimer) {
    overlayTimer = setInterval(() => {
      if (currentStatus === "active" && activeEndsAt !== null) {
        if (Date.now() >= activeEndsAt) {
          pauseYouTubePlayback();
          void syncFromBackground();
        }
        else {
          const output = document.getElementById(OVERLAY_ID)?.shadowRoot?.querySelector<HTMLElement>("#countdown");
          if (output && !output.hidden) output.textContent = formatCountdown(activeEndsAt - Date.now());
        }
      } else if (currentStatus === "recovery" && recoveryEndsAt !== null) {
        const output = document.getElementById(OVERLAY_ID)?.shadowRoot?.querySelector<HTMLElement>("#countdown");
        if (output) output.textContent = formatCountdown(recoveryEndsAt - Date.now());
        if (Date.now() >= recoveryEndsAt) void syncFromBackground();
      }
    }, 1_000);
  }
}

async function syncFromBackground(): Promise<void> {
  if (refreshInFlight) { refreshPending = true; return; }
  refreshInFlight = true;
  try {
    const response = await chrome.runtime.sendMessage({ type: "GET_STATE" }) as StateResponse;
    if (response?.session) applyState(response.session, normalizePreferences(response.preferences));
    else { hasContinued = false; renderOverlay("idle"); }
  } catch {
    // Fail closed: an unavailable background worker must not expose YouTube.
    hasContinued = false;
    renderOverlay("idle");
  } finally {
    refreshInFlight = false;
    if (refreshPending) {
      refreshPending = false;
      void syncFromBackground();
    }
  }
}

// Capture play attempts while access is locked. YouTube can start media again
// during SPA transitions or autoplay, so pausing only once at expiry is not enough.
document.addEventListener("play", (event) => {
  const locked = currentStatus !== "active" || !hasContinued || activeEndsAt === null || Date.now() >= activeEndsAt;
  if (!locked) return;
  const media = event.target;
  if (media instanceof HTMLMediaElement) media.pause();
  if (currentStatus === "active" && activeEndsAt !== null && Date.now() >= activeEndsAt) {
    pauseYouTubePlayback();
    void syncFromBackground();
  }
}, true);

chrome.runtime.onMessage.addListener((message: { type?: string }) => {
  if (message.type === "SET_ACCESS") void syncFromBackground();
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && (changes["cleartube.session"] || changes["cleartube.preferences"])) void syncFromBackground();
});

// Mount at the earliest point Chrome exposes the document root. Keep the gate
// mounted if YouTube replaces page content or removes injected nodes.
function mountGate(): void {
  if (!document.documentElement) return;
  syncRestrictions();
  if (hasContinued) return;
  if (!document.getElementById(OVERLAY_ID)) renderOverlay(currentStatus);
}
gateObserver = new MutationObserver(() => {
  // Once admitted, do not re-create the overlay when our own remove() runs.
  // If the site removes it while access is still gated, restore it.
  mountGate();
});
gateObserver.observe(document, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["aria-checked", "aria-label", "title", "data-tooltip-text"]
});
mountGate();
void syncFromBackground();
