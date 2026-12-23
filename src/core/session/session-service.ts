import type { SessionState } from "../../shared/domain/session";
import { IDLE_SESSION } from "../../shared/domain/session";

export interface SessionPolicy {
  recoveryMinutes: number;
}

export function startSession(
  current: SessionState,
  durationMinutes: number,
  now: number
): SessionState {
  if (current.status !== "idle") throw new Error("A session or recovery period is already active.");
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
    throw new Error("Session duration must be a positive number.");
  }
  return {
    status: "active",
    startedAt: now,
    endsAt: now + durationMinutes * 60_000,
    recoveryEndsAt: null
  };
}

export function transitionAt(
  current: SessionState,
  now: number,
  policy: SessionPolicy
): SessionState {
  if (current.status === "active" && current.endsAt !== null && now >= current.endsAt) {
    return {
      status: "recovery",
      startedAt: current.startedAt,
      endsAt: current.endsAt,
      recoveryEndsAt: now + policy.recoveryMinutes * 60_000
    };
  }
  if (current.status === "recovery" && current.recoveryEndsAt !== null && now >= current.recoveryEndsAt) {
    return IDLE_SESSION;
  }
  return current;
}

export function remainingMilliseconds(state: SessionState, now: number): number {
  const target = state.status === "active"
    ? state.endsAt
    : state.status === "recovery"
      ? state.recoveryEndsAt
      : null;
  return target === null ? 0 : Math.max(0, target - now);
}
