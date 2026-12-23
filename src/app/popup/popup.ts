type SessionStatus = "idle" | "active" | "recovery";
type StateResponse = {
  session: {
    status: SessionStatus;
    endsAt: number | null;
    recoveryEndsAt: number | null;
    purpose: string | null;
  };
  preferences: { profile: "scrolling" | "watching" | "both"; recoveryMinutes: number } | null;
  error?: string;
};

const durations = [5, 10, 15, 20, 30];
const SESSION_KEY = "cleartube.session";
const PREFERENCES_KEY = "cleartube.preferences";

function formatRemaining(milliseconds: number): string {
  const totalSeconds = Math.ceil(Math.max(0, milliseconds) / 1_000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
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
      <button class="primary" id="start">Start intentional session</button>
      <p class="note">When your session ends, YouTube is blocked during recovery. Closing a tab does not end the timer.</p>
    </section>`;

  const profile = root.querySelector<HTMLSelectElement>("#profile")!;
  const purpose = root.querySelector<HTMLInputElement>("#purpose")!;
  const recovery = root.querySelector<HTMLSelectElement>("#recovery")!;
  const status = root.querySelector<HTMLDivElement>("#status")!;
  const countdown = root.querySelector<HTMLDivElement>("#countdown")!;
  const startButton = root.querySelector<HTMLButtonElement>("#start")!;
  let current: StateResponse | undefined;

  const renderState = (state: StateResponse): void => {
    current = state;
    profile.value = state.preferences?.profile ?? "";
    recovery.value = String(state.preferences?.recoveryMinutes ?? 20);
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
      return;
    }

    const inRecovery = session.status === "recovery";
    status.textContent = inRecovery
      ? "Recovery is active. YouTube remains locked until the timer ends."
      : `Session active: ${session.purpose ?? "your planned activity"}.`;
    countdown.hidden = false;
    startButton.disabled = true;
    startButton.textContent = inRecovery ? "Recovery in progress" : "Session already active";
    profile.disabled = true;
    recovery.disabled = true;
    purpose.disabled = true;
    root.querySelectorAll<HTMLButtonElement>("[data-duration]").forEach((button) => { button.disabled = true; });
    updateCountdown(target);
  };

  const updateCountdown = (target: number | null): void => {
    if (target === null) {
      countdown.hidden = true;
      return;
    }
    const remaining = target - Date.now();
    if (remaining <= 0) {
      countdown.textContent = "Updating session status…";
      void refresh();
      return;
    }
    countdown.textContent = `${current?.session.status === "recovery" ? "Unlocks in" : "Time remaining"} · ${formatRemaining(remaining)}`;
  };

  const refresh = async (): Promise<void> => {
    try {
      const response = await chrome.runtime.sendMessage({ type: "GET_STATE" }) as StateResponse;
      if (!response?.session) {
        status.textContent = response?.error ?? "Unable to read ClearTube status.";
        return;
      }
      renderState(response);
    } catch {
      status.textContent = "ClearTube could not read its current status. Reopen the popup to retry.";
    }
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

  startButton.addEventListener("click", async () => {
    if (current?.session.status !== "idle") return;
    const selected = root.querySelector<HTMLButtonElement>('[data-duration][aria-pressed="true"]');
    if (!profile.value) {
      status.textContent = "Choose the distraction you want ClearTube to address first.";
      profile.focus();
      return;
    }
    if (!purpose.value.trim()) {
      status.textContent = "Enter a purpose for this session.";
      purpose.focus();
      return;
    }
    if (!selected) {
      status.textContent = "Choose a session length first.";
      return;
    }

    startButton.disabled = true;
    startButton.textContent = "Starting…";
    try {
      const saved = await chrome.runtime.sendMessage({
        type: "SAVE_PREFERENCES",
        preferences: { profile: profile.value, recoveryMinutes: Number(recovery.value) }
      });
      if (saved?.error) {
        status.textContent = saved.error;
        startButton.disabled = false;
        startButton.textContent = "Start intentional session";
        return;
      }
      const result = await chrome.runtime.sendMessage({
        type: "START_SESSION",
        durationMinutes: Number(selected.dataset.duration),
        purpose: purpose.value.trim()
      });
      if (result?.error) {
        status.textContent = result.error;
        await refresh();
        return;
      }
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
