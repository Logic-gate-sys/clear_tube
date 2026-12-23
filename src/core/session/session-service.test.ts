import { describe, expect, it } from "vitest";
import { IDLE_SESSION } from "../../shared/domain/session";
import { startSession, transitionAt } from "./session-service";

describe("session service", () => {
  it("starts a session from idle", () => {
    const state = startSession(IDLE_SESSION, 15, 1_000);
    expect(state.status).toBe("active");
    expect(state.endsAt).toBe(901_000);
  });

  it("rejects starting while a session is active", () => {
    const active = startSession(IDLE_SESSION, 15, 1_000);
    expect(() => startSession(active, 5, 2_000)).toThrow();
  });

  it("starts recovery when the session expires", () => {
    const active = startSession(IDLE_SESSION, 1, 1_000);
    const next = transitionAt(active, 61_000, { recoveryMinutes: 10 });
    expect(next.status).toBe("recovery");
    expect(next.recoveryEndsAt).toBe(661_000);
  });

  it("returns to idle when recovery expires", () => {
    const active = startSession(IDLE_SESSION, 1, 1_000);
    const recovery = transitionAt(active, 61_000, { recoveryMinutes: 1 });
    expect(transitionAt(recovery, 121_000, { recoveryMinutes: 1 })).toEqual(IDLE_SESSION);
  });
});
