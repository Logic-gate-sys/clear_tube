export type SessionStatus = "idle" | "active" | "recovery";

export interface SessionState {
  status: SessionStatus;
  startedAt: number | null;
  endsAt: number | null;
  recoveryEndsAt: number | null;
}

export const IDLE_SESSION: SessionState = {
  status: "idle",
  startedAt: null,
  endsAt: null,
  recoveryEndsAt: null
};

export type SessionEvent =
  | { type: "session-started"; endsAt: number }
  | { type: "session-expired"; recoveryEndsAt: number }
  | { type: "recovery-ended" };
