type SessionStatus = "idle" | "active" | "recovery";
type ContentSettings = {
  grayscaleVideo: boolean;
  disableShorts: boolean;
  hideComments: boolean;
  hidePlaylist: boolean;
  hideSuggestions: boolean;
  hideRecommendations: boolean;
};
type Preferences = ContentSettings & {
  profile: "scrolling" | "watching" | "both";
  recoveryMinutes: number;
};
type StateResponse = {
  session: { status: SessionStatus; endsAt: number | null; recoveryEndsAt: number | null; purpose: string | null };
  preferences: Preferences | null;
  error?: string;
};

const durations = [5, 10, 15, 20, 30];
const SESSION_KEY = "cleartube.session";
const PREFERENCES_KEY = "cleartube.preferences";
const defaultSettings: ContentSettings = {
  grayscaleVideo: false,
  disableShorts: true,
  hideComments: false,
  hidePlaylist: false,
  hideSuggestions: false,
  hideRecommendations: false
};

function formatRemaining(milliseconds: number): string {
  const totalSeconds = Math.ceil(Math.max(0, milliseconds) / 1_000);
  return `${String(Math.floor(totalSeconds / 60)).padStart(2, "0")}:${String(totalSeconds % 60).padStart(2, "0")}`;
}

export async function renderPopup(root: HTMLDivElement): Promise<void> {
  root.innerHTML = `
    <section class="panel">
      <header><span class="mark">C</span><div><h1>ClearTube</h1><p>Make YouTube intentional.</p></div></header>
      <div class="status" id="status" role="status" aria-live="polite"></div>
      <div class="countdown" id="countdown" hidden></div>
      <label for="profile">What tends to pull you in? <span aria-hidden="true">*</span></label>
      <select id="profile" required>
        <option value="">Choose your main distraction</option>
        <option value="scrolling">Endless scrolling</option>
        <option value="watching">Endless watching</option>
        <option value="both">Both</option>
      </select>
      <label for="purpose">What are you here to do?</label>
      <input id="purpose" maxlength="100" placeholder="e.g. Watch the lecture on recursion" />
      <label for="recovery">Recovery period</label>
      <select id="recovery">
        <option value="10">10 minutes</option><option value="15">15 minutes</option>
        <option value="20">20 minutes</option><option value="30">30 minutes</option>
      </select>
      <label for="duration">Planned session</label>
      <div class="durations">${durations.map((n) => `<button type="button" data-duration="${n}" aria-pressed="false">${n}m</button>`).join("")}</div>
      <fieldset class="settings">
        <legend>YouTube content controls</legend>
        <p class="settings-note">Choose what ClearTube should remove or change while a session is active.</p>
        <label class="setting"><span><strong>Grayscale video</strong><small>Remove colour from the playing video.</small></span><input id="grayscaleVideo" type="checkbox"></label>
        <label class="setting"><span><strong>Disable Shorts</strong><small>Hide Shorts shelves and entry points.</small></span><input id="disableShorts" type="checkbox"></label>
        <label class="setting"><span><strong>Turn off comments</strong><small>Hide the comments section.</small></span><input id="hideComments" type="checkbox"></label>
        <label class="setting"><span><strong>Turn off playlists</strong><small>Hide playlist panels and playlist pages.</small></span><input id="hidePlaylist" type="checkbox"></label>
        <label class="setting"><span><strong>Turn off suggestions</strong><small>Hide search autocomplete suggestions.</small></span><input id="hideSuggestions" type="checkbox"></label>
        <label class="setting"><span><strong>Turn off recommendations</strong><small>Hide the home feed and related videos.</small></span><input id="hideRecommendations" type="checkbox"></label>
        <button type="button" class="secondary" id="save-settings">Save content settings</button>
      </fieldset>
      <button class="primary" id="start">Start intentional session</button>
      <p class="note">When your session ends, the full-screen recovery timer takes over. Closing a tab does not end the timer.</p>
    </section>`;

  const profile = root.querySelector<HTMLSelectElement>("#profile")!;
  const purpose = root.querySelector<HTMLInputElement>("#purpose")!;
  const recovery = root.querySelector<HTMLSelectElement>("#recovery")!;
  const status = root.querySelector<HTMLDivElement>("#status")!;
  const countdown = root.querySelector<HTMLDivElement>("#countdown")!;
  const startButton = root.querySelector<HTMLButtonElement>("#start")!;
  const saveSettingsButton = root.querySelector<HTMLButtonElement>("#save-settings")!;
  let current: StateResponse | undefined;

  const readSettings = (): ContentSettings => ({
    grayscaleVideo: root.querySelector<HTMLInputElement>("#grayscaleVideo")!.checked,
    disableShorts: root.querySelector<HTMLInputElement>("#disableShorts")!.checked,
    hideComments: root.querySelector<HTMLInputElement>("#hideComments")!.checked,
    hidePlaylist: root.querySelector<HTMLInputElement>("#hidePlaylist")!.checked,
    hideSuggestions: root.querySelector<HTMLInputElement>("#hideSuggestions")!.checked,
    hideRecommendations: root.querySelector<HTMLInputElement>("#hideRecommendations")!.checked
  });

  const readPreferences = (): Preferences => ({
    profile: (profile.value || "both") as Preferences["profile"],
    recoveryMinutes: Number(recovery.value),
    ...readSettings()
  });

  const updateCountdown = (target: number | null): void => {
    if (target === null) { countdown.hidden = true; return; }
    const remaining = target - Date.now();
    if (remaining <= 0) {
      countdown.textContent = "Updating session status…";
      void refresh();
      return;
    }
    countdown.hidden = false;
    countdown.textContent = `${current?.session.status === "recovery" ? "Unlocks in" : "Time remaining"} · ${formatRemaining(remaining)}`;
  };

  const renderState = (state: StateResponse): void => {
    current = state;
    const prefs = state.preferences ?? { profile: "both" as const, recoveryMinutes: 20, ...defaultSettings };
    profile.value = prefs.profile;
    recovery.value = String(prefs.recoveryMinutes);
    for (const [key, value] of Object.entries(prefs)) {
      const control = root.querySelector<HTMLInputElement>(`#${key}`);
      if (control?.type === "checkbox") control.checked = Boolean(value);
    }

    const session = state.session;
    const target = session.status === "active" ? session.endsAt
      : session.status === "recovery" ? session.recoveryEndsAt : null;
    if (session.status === "idle") {
      status.textContent = "YouTube is locked. Choose a purpose and start a session to unlock it.";
      countdown.hidden = true;
      startButton.disabled = false;
      startButton.textContent = "Start intentional session";
      profile.disabled = false;
      recovery.disabled = false;
      purpose.disabled = false;
      root.querySelectorAll<HTMLButtonElement>("[data-duration]").forEach((button) => { button.disabled = false; });
    } else {
      const inRecovery = session.status === "recovery";
      status.textContent = inRecovery
        ? "Recovery is active. YouTube remains locked until the timer ends."
        : `Session active: ${session.purpose ?? "your planned activity"}.`;
      startButton.disabled = true;
      startButton.textContent = inRecovery ? "Recovery in progress" : "Session already active";
      profile.disabled = true;
      recovery.disabled = true;
      purpose.disabled = true;
      root.querySelectorAll<HTMLButtonElement>("[data-duration]").forEach((button) => { button.disabled = true; });
    }
    updateCountdown(target);
  };

  const refresh = async (): Promise<void> => {
    try {
      const response = await chrome.runtime.sendMessage({ type: "GET_STATE" }) as StateResponse;
      if (!response?.session) { status.textContent = response?.error ?? "Unable to read ClearTube status."; return; }
      renderState(response);
    } catch {
      status.textContent = "ClearTube could not read its current status. Reopen the popup to retry.";
    }
  };

  const savePreferences = async (): Promise<boolean> => {
    const result = await chrome.runtime.sendMessage({ type: "SAVE_PREFERENCES", preferences: readPreferences() });
    if (result?.error) { status.textContent = result.error; return false; }
    status.textContent = "Your YouTube content settings have been saved.";
    return true;
  };

  root.querySelectorAll<HTMLButtonElement>("[data-duration]").forEach((button) => {
    button.addEventListener("click", () => {
      root.querySelectorAll<HTMLButtonElement>("[data-duration]").forEach((item) => {
        item.classList.remove("selected");
        item.setAttribute("aria-pressed", "false");
      });
      button.classList.add("selected");
      button.setAttribute("aria-pressed", "true");
    });
  });

  saveSettingsButton.addEventListener("click", async () => {
    saveSettingsButton.disabled = true;
    saveSettingsButton.textContent = "Saving…";
    try { await savePreferences(); }
    catch { status.textContent = "Could not save settings. Please try again."; }
    finally { saveSettingsButton.disabled = false; saveSettingsButton.textContent = "Save content settings"; }
  });

  startButton.addEventListener("click", async () => {
    if (current?.session.status !== "idle") return;
    const selected = root.querySelector<HTMLButtonElement>('[data-duration][aria-pressed="true"]');
    if (!profile.value) { status.textContent = "Choose the distraction you want ClearTube to address first."; profile.focus(); return; }
    if (!purpose.value.trim()) { status.textContent = "Enter a purpose for this session."; purpose.focus(); return; }
    if (!selected) { status.textContent = "Choose a session length first."; return; }

    startButton.disabled = true;
    startButton.textContent = "Starting…";
    try {
      if (!await savePreferences()) { startButton.disabled = false; startButton.textContent = "Start intentional session"; return; }
      const result = await chrome.runtime.sendMessage({
        type: "START_SESSION", durationMinutes: Number(selected.dataset.duration), purpose: purpose.value.trim()
      });
      if (result?.error) { status.textContent = result.error; await refresh(); return; }
      await refresh();
    } catch {
      status.textContent = "Could not start the session. Check that the extension is enabled and try again.";
      startButton.disabled = false;
      startButton.textContent = "Start intentional session";
    }
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && (changes[SESSION_KEY] || changes[PREFERENCES_KEY])) void refresh();
  });

  await refresh();
  window.setInterval(() => {
    if (!current) return;
    const target = current.session.status === "active" ? current.session.endsAt
      : current.session.status === "recovery" ? current.session.recoveryEndsAt : null;
    updateCountdown(target);
  }, 1_000);
}
