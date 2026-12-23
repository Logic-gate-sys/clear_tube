import { describe, expect, it } from "vitest";
import { IDLE_SESSION } from "../../shared/domain/session";
import { startSession, transitionAt } from "./session-service";

describe("session service", () => {
  it("starts a session with its declared purpose", () => {
    const state = startSession(IDLE_SESSION, 15, 1_000, "Study for biology");
    expect(state.status).toBe("active");
    expect(state.endsAt).toBe(901_000);
    expect(state.purpose).toBe("Study for biology");
  });

  it("rejects a blank purpose and overlapping sessions", () => {
    expect(() => startSession(IDLE_SESSION, 15, 1_000, "  ")).toThrow();
    const active = startSession(IDLE_SESSION, 15, 1_000, "Study");
    expect(() => startSession(active, 5, 2_000, "Browse")).toThrow();
  });

  it("starts recovery at the scheduled session end, not worker wake time", () => {
    const active = startSession(IDLE_SESSION, 1, 1_000, "Read");
    const next = transitionAt(active, 65_000, { recoveryMinutes: 10 });
    expect(next.status).toBe("recovery");
    expect(next.recoveryEndsAt).toBe(661_000);
  });

  it("returns to idle if the worker wakes after the full recovery period", () => {
    const active = startSession(IDLE_SESSION, 1, 1_000, "Read");
    expect(transitionAt(active, 700_000, { recoveryMinutes: 10 })).toEqual(IDLE_SESSION);
  });

  it("returns to idle when a persisted recovery period expires", () => {
    const active = startSession(IDLE_SESSION, 1, 1_000, "Read");
    const recovery = transitionAt(active, 61_000, { recoveryMinutes: 1 });
    expect(transitionAt(recovery, 121_000, { recoveryMinutes: 1 })).toEqual(IDLE_SESSION);
  });
});
