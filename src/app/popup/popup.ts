type SessionStatus = "idle" | "active" | "recovery";
type ContentSettings = {
  grayscaleVideo: boolean; disableShorts: boolean; hideComments: boolean;
  hidePlaylist: boolean; hideSuggestions: boolean; hideRecommendations: boolean;
};
type Preferences = ContentSettings & { profile: "scrolling" | "watching" | "both"; recoveryMinutes: number };
type StateResponse = {
  session: { status: SessionStatus; endsAt: number | null; recoveryEndsAt: number | null; purpose: string | null };
  preferences: Preferences | null; error?: string;
};

const durations = [5, 10, 15, 20, 30];
const SESSION_KEY = "cleartube.session";
const PREFERENCES_KEY = "cleartube.preferences";
const defaults: Preferences = {
  profile: "both", recoveryMinutes: 20, grayscaleVideo: false, disableShorts: true,
  hideComments: false, hidePlaylist: false, hideSuggestions: false, hideRecommendations: false
};

function formatRemaining(milliseconds: number): string {
  const totalSeconds = Math.ceil(Math.max(0, milliseconds) / 1_000);
  return `${String(Math.floor(totalSeconds / 60)).padStart(2, "0")}:${String(totalSeconds % 60).padStart(2, "0")}`;
}

export async function renderPopup(root: HTMLDivElement): Promise<void> {
  root.innerHTML = `
    <section class="panel">
      <header><span class="mark">C</span><div><h1>ClearTube</h1><p>Make YouTube intentional.</p></div></header>
      <nav class="tabs" aria-label="ClearTube sections">
        <button class="tab active" type="button" data-tab="session" aria-selected="true"><span class="tab-icon">◷</span>Session</button>
        <button class="tab" type="button" data-tab="settings" aria-selected="false"><svg class="tab-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Z"/><path d="m19.4 13.5 1.1.9-1.1 1.9-1.4-.5a7.8 7.8 0 0 1-1.5.9l-.2 1.5h-2.2l-.4-1.4a7.8 7.8 0 0 1-1.8 0l-.8 1.2-1.9-1.1.5-1.4a7.8 7.8 0 0 1-.9-1.5l-1.5-.2v-2.2l1.4-.4a7.8 7.8 0 0 1 0-1.8l-1.2-.8 1.1-1.9 1.4.5a7.8 7.8 0 0 1 1.5-.9l.2-1.5h2.2l.4 1.4a7.8 7.8 0 0 1 1.8 0l.8-1.2 1.9 1.1-.5 1.4a7.8 7.8 0 0 1 .9 1.5l1.5.2v2.2l-1.4.4a7.8 7.8 0 0 1 0 1.8Z"/></svg>Settings</button>
      </nav>
      <div class="status" id="status" role="status" aria-live="polite"></div>
      <div class="countdown" id="countdown" hidden></div>
      <section class="tab-panel" id="session-panel" data-panel="session">
        <div class="section-heading"><h2>Plan a session</h2><p>Decide what you came to YouTube to do.</p></div>
        <label for="purpose">Your purpose</label>
        <input id="purpose" maxlength="100" placeholder="e.g. Watch the lecture on recursion" />
        <label>Session length</label>
        <div class="durations">${durations.map((n) => `<button type="button" data-duration="${n}" aria-pressed="false">${n}m</button>`).join("")}</div>
        <button class="primary" id="start">Start intentional session</button>
        <p class="note">When time runs out, YouTube is blocked and the recovery countdown takes over. Closing a tab does not stop the timer.</p>
      </section>
      <section class="tab-panel" id="settings-panel" data-panel="settings" hidden>
        <div class="section-heading"><h2>Your preferences</h2><p>These settings are independent of your sessions.</p></div>
        <label for="profile">What tends to pull you in?</label>
        <select id="profile"><option value="scrolling">Endless scrolling</option><option value="watching">Endless watching</option><option value="both">Both</option></select>
        <label for="recovery">Recovery period after a session</label>
        <select id="recovery"><option value="10">10 minutes</option><option value="15">15 minutes</option><option value="20">20 minutes</option><option value="30">30 minutes</option></select>
        <fieldset class="settings">
          <legend>YouTube content</legend>
          <label class="setting"><span><strong>Grayscale video</strong><small>Remove colour from the playing video.</small></span><input id="grayscaleVideo" type="checkbox"></label>
          <label class="setting"><span><strong>Disable Shorts</strong><small>Hide Shorts shelves and entry points.</small></span><input id="disableShorts" type="checkbox"></label>
          <label class="setting"><span><strong>Hide comments</strong><small>Remove the comments section.</small></span><input id="hideComments" type="checkbox"></label>
          <label class="setting"><span><strong>Hide playlists</strong><small>Hide playlist panels and pages.</small></span><input id="hidePlaylist" type="checkbox"></label>
          <label class="setting"><span><strong>Hide suggestions</strong><small>Hide search autocomplete suggestions.</small></span><input id="hideSuggestions" type="checkbox"></label>
          <label class="setting"><span><strong>Hide recommendations</strong><small>Hide the home feed and related videos.</small></span><input id="hideRecommendations" type="checkbox"></label>
        </fieldset>
        <p class="settings-feedback" id="settings-feedback" aria-live="polite">Changes apply automatically.</p>
      </section>
    </section>`;

  const status = root.querySelector<HTMLDivElement>("#status")!;
  const countdown = root.querySelector<HTMLDivElement>("#countdown")!;
  const purpose = root.querySelector<HTMLInputElement>("#purpose")!;
  const profile = root.querySelector<HTMLSelectElement>("#profile")!;
  const recovery = root.querySelector<HTMLSelectElement>("#recovery")!;
  const startButton = root.querySelector<HTMLButtonElement>("#start")!;
  const settingsFeedback = root.querySelector<HTMLParagraphElement>("#settings-feedback")!;
  let current: StateResponse | undefined;
  let selectedDuration: number | null = null;
  let preferencesQueue = Promise.resolve();
  let preferencesVersion = 0;
  let initializedPreferences = false;

  const readPreferences = (): Preferences => ({
    profile: profile.value as Preferences["profile"], recoveryMinutes: Number(recovery.value),
    grayscaleVideo: root.querySelector<HTMLInputElement>("#grayscaleVideo")!.checked,
    disableShorts: root.querySelector<HTMLInputElement>("#disableShorts")!.checked,
    hideComments: root.querySelector<HTMLInputElement>("#hideComments")!.checked,
    hidePlaylist: root.querySelector<HTMLInputElement>("#hidePlaylist")!.checked,
    hideSuggestions: root.querySelector<HTMLInputElement>("#hideSuggestions")!.checked,
    hideRecommendations: root.querySelector<HTMLInputElement>("#hideRecommendations")!.checked
  });

  const setTab = (name: "session" | "settings"): void => {
    root.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((button) => {
      const active = button.dataset.tab === name;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });
    root.querySelectorAll<HTMLElement>("[data-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.panel !== name;
    });
  };
  root.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((button) => {
    button.addEventListener("click", () => setTab(button.dataset.tab as "session" | "settings"));
  });

  const refresh = async (): Promise<void> => {
    try {
      const state = await chrome.runtime.sendMessage({ type: "GET_STATE" }) as StateResponse;
      if (!state?.session) { status.textContent = state?.error ?? "Unable to read ClearTube status."; return; }
      current = state;
      const prefs = state.preferences ?? defaults;
      if (!initializedPreferences) {
        profile.value = prefs.profile;
        recovery.value = String(prefs.recoveryMinutes);
        for (const key of ["grayscaleVideo", "disableShorts", "hideComments", "hidePlaylist", "hideSuggestions", "hideRecommendations"] as const) {
          root.querySelector<HTMLInputElement>(`#${key}`)!.checked = prefs[key];
        }
        initializedPreferences = true;
      }
      const session = state.session;
      const target = session.status === "active" ? session.endsAt : session.status === "recovery" ? session.recoveryEndsAt : null;
      countdown.hidden = target === null;
      if (target !== null) countdown.textContent = `${session.status === "recovery" ? "Recovery ends" : "Time remaining"} · ${formatRemaining(target - Date.now())}`;
      if (session.status === "idle") {
        status.textContent = "YouTube is locked. Start a session to enter.";
        startButton.disabled = false; startButton.textContent = "Start intentional session";
        purpose.disabled = false;
        root.querySelectorAll<HTMLButtonElement>("[data-duration]").forEach((b) => b.disabled = false);
      } else if (session.status === "active") {
        status.textContent = `Session active: ${session.purpose ?? "your planned activity"}.`;
        startButton.disabled = true; startButton.textContent = "Session already active";
        purpose.disabled = true;
        root.querySelectorAll<HTMLButtonElement>("[data-duration]").forEach((b) => b.disabled = true);
      } else {
        status.textContent = "Recovery is active. YouTube remains locked until the countdown ends.";
        startButton.disabled = true; startButton.textContent = "Recovery in progress";
        purpose.disabled = true;
        root.querySelectorAll<HTMLButtonElement>("[data-duration]").forEach((b) => b.disabled = true);
      }
    } catch { status.textContent = "ClearTube could not read its current status. Reopen the popup to retry."; }
  };

  const savePreferences = (): void => {
    const version = ++preferencesVersion;
    const preferences = readPreferences();
    settingsFeedback.textContent = "Applying changes…";
    preferencesQueue = preferencesQueue.then(async () => {
      const result = await chrome.runtime.sendMessage({ type: "SAVE_PREFERENCES", preferences });
      if (version !== preferencesVersion) return;
      if (result?.error) settingsFeedback.textContent = result.error;
      else settingsFeedback.textContent = "Changes applied.";
    }).catch(() => {
      if (version === preferencesVersion) settingsFeedback.textContent = "Could not apply this change. Try again.";
    });
  };

  for (const control of root.querySelectorAll<HTMLInputElement | HTMLSelectElement>("#profile, #recovery, .settings input[type='checkbox']")) {
    control.addEventListener("change", savePreferences);
  }

  root.querySelectorAll<HTMLButtonElement>("[data-duration]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedDuration = Number(button.dataset.duration);
      root.querySelectorAll<HTMLButtonElement>("[data-duration]").forEach((item) => {
        item.classList.toggle("selected", item === button);
        item.setAttribute("aria-pressed", String(item === button));
      });
    });
  });
  startButton.addEventListener("click", async () => {
    if (current?.session.status !== "idle") return;
    if (!purpose.value.trim()) { status.textContent = "Enter a purpose for this session."; purpose.focus(); return; }
    if (!selectedDuration) { status.textContent = "Choose a session length first."; return; }
    startButton.disabled = true; startButton.textContent = "Starting…";
    try {
      const result = await chrome.runtime.sendMessage({
        type: "START_SESSION", durationMinutes: selectedDuration, purpose: purpose.value.trim()
      });
      if (result?.error) { status.textContent = result.error; await refresh(); return; }
      await refresh();
    } catch { status.textContent = "Could not start the session. Check that the extension is enabled and try again."; await refresh(); }
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[SESSION_KEY]) void refresh();
  });
  await refresh();
  window.setInterval(() => {
    if (!current) return;
    const target = current.session.status === "active" ? current.session.endsAt
      : current.session.status === "recovery" ? current.session.recoveryEndsAt : null;
    if (target === null) return;
    const remaining = target - Date.now();
    countdown.textContent = `${current.session.status === "recovery" ? "Recovery ends" : "Time remaining"} · ${formatRemaining(remaining)}`;
    if (remaining <= 0) void refresh();
  }, 1_000);
}
