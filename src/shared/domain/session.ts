export type SessionStatus = "idle" | "active" | "recovery";

export interface SessionState {
  status: SessionStatus;
  startedAt: number | null;
  endsAt: number | null;
  recoveryEndsAt: number | null;
  purpose: string | null;
}

export const IDLE_SESSION: SessionState = {
  status: "idle",
  startedAt: null,
  endsAt: null,
  recoveryEndsAt: null,
  purpose: null
};
