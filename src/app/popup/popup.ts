type StateResponse = {
  session: { status: "idle" | "active" | "recovery"; endsAt: number | null; recoveryEndsAt: number | null };
  preferences: { profile: "scrolling" | "watching" | "both"; recoveryMinutes: number } | null;
};

const durations = [5, 10, 15, 20, 30];

export async function renderPopup(root: HTMLDivElement): Promise<void> {
  const response = await chrome.runtime.sendMessage({ type: "GET_STATE" }) as StateResponse;
  root.innerHTML = `
    <section class="panel">
      <header><span class="mark">C</span><div><h1>ClearTube</h1><p>Make YouTube intentional.</p></div></header>
      <div class="status" id="status"></div>
      <label for="profile">What tends to pull you in? <span aria-hidden="true">*</span></label>
      <select id="profile" required>
        <option value="">Choose your main distraction</option>
        <option value="scrolling">Endless scrolling</option>
        <option value="watching">Endless watching</option>
        <option value="both">Both</option>
      </select>
      <label for="recovery">Recovery period</label>
      <select id="recovery">
        <option value="10">10 minutes</option><option value="15">15 minutes</option>
        <option value="20">20 minutes</option><option value="30">30 minutes</option>
      </select>
      <label for="duration">Planned session</label>
      <div class="durations">${durations.map((n) => `<button type="button" data-duration="${n}">${n}m</button>`).join("")}</div>
      <button class="primary" id="start">Start intentional session</button>
      <p class="note">When your session ends, YouTube is blocked during recovery. Closing a tab does not end the timer.</p>
    </section>`;
  const profile = root.querySelector<HTMLSelectElement>("#profile")!;
  const recovery = root.querySelector<HTMLSelectElement>("#recovery")!;
  profile.value = response.preferences?.profile ?? "";
  recovery.value = String(response.preferences?.recoveryMinutes ?? 20);

  const status = root.querySelector<HTMLDivElement>("#status")!;
  const deadline = response.session.status === "active" ? response.session.endsAt : response.session.recoveryEndsAt;
  status.textContent = response.session.status === "idle"
    ? "YouTube is locked until you complete setup and start a session."
    : response.session.status === "active"
      ? "A session is currently active."
      : "Recovery is active. YouTube will unlock when it ends.";

  root.querySelectorAll<HTMLButtonElement>("[data-duration]").forEach((button) => {
    button.addEventListener("click", () => {
      root.querySelectorAll<HTMLButtonElement>("[data-duration]").forEach((item) => {
        item.classList.remove("selected");
        delete item.dataset.selected;
      });
      button.classList.add("selected");
      button.dataset.selected = "true";
    });
  });

  root.querySelector<HTMLButtonElement>("#start")!.addEventListener("click", async () => {
    const selected = root.querySelector<HTMLButtonElement>('[data-selected="true"]');
    if (!profile.value) {
      status.textContent = "Choose the distraction you want ClearTube to address first.";
      profile.focus();
      return;
    }
    if (!selected) {
      status.textContent = "Choose a session length first.";
      return;
    }
    const saved = await chrome.runtime.sendMessage({
      type: "SAVE_PREFERENCES",
      preferences: { profile: profile.value, recoveryMinutes: Number(recovery.value) }
    });
    if (saved?.error) {
      status.textContent = saved.error;
      return;
    }
    const result = await chrome.runtime.sendMessage({
      type: "START_SESSION",
      durationMinutes: Number(selected.dataset.duration)
    });
    status.textContent = result?.error ?? "Session started. Use YouTube with intention.";
  });

  if (deadline && deadline > Date.now()) {
    const mins = Math.ceil((deadline - Date.now()) / 60_000);
    status.textContent += ` About ${mins} minute(s) remain.`;
  }
}
