export const SESSION_ALARM = "cleartube.session-transition";

export async function scheduleTransition(timestamp: number | null): Promise<void> {
  await chrome.alarms.clear(SESSION_ALARM);
  if (timestamp !== null) {
    chrome.alarms.create(SESSION_ALARM, { when: Math.max(timestamp, Date.now() + 1_000) });
  }
}
