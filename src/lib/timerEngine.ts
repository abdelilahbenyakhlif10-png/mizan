import type { RestTimerState, WorkoutSession } from '../types';

/**
 * Pure timestamp-based elapsed seconds for a workout session.
 * Always accurate even after locking the phone or killing/reopening the app.
 */
export function getSessionElapsedSeconds(
  session: Pick<WorkoutSession, 'startedAt' | 'pausedAt' | 'accumulatedPauseMs' | 'status' | 'endedAt'>,
  nowMs: number = Date.now()
): number {
  const endRef =
    session.status === 'completed' && session.endedAt
      ? session.endedAt
      : session.pausedAt ?? nowMs;
  const activeMs = Math.max(0, endRef - session.startedAt - session.accumulatedPauseMs);
  return Math.floor(activeMs / 1000);
}

export function pauseSessionTiming(
  session: WorkoutSession,
  nowMs: number = Date.now()
): WorkoutSession {
  if (session.pausedAt || session.status === 'completed') return session;
  return {
    ...session,
    pausedAt: nowMs,
    durationSeconds: getSessionElapsedSeconds(session, nowMs),
  };
}

export function resumeSessionTiming(
  session: WorkoutSession,
  nowMs: number = Date.now()
): WorkoutSession {
  if (!session.pausedAt || session.status === 'completed') return session;
  const addedPause = Math.max(0, nowMs - session.pausedAt);
  return {
    ...session,
    pausedAt: null,
    accumulatedPauseMs: session.accumulatedPauseMs + addedPause,
  };
}

/**
 * Pure timestamp-based remaining seconds for the rest countdown timer.
 * Accurate across screen lock, backgrounding, or closing and reopening the app.
 */
export function getRestRemainingMs(
  timer: RestTimerState | null | undefined,
  nowMs: number = Date.now()
): number {
  if (!timer || !timer.active) return 0;
  if (timer.pausedAt !== null && timer.remainingMsWhenPaused !== null) {
    return Math.max(0, timer.remainingMsWhenPaused);
  }
  return Math.max(0, timer.targetEndAt - nowMs);
}

export function createRestTimerState(
  durationSeconds: number,
  exerciseName?: string,
  nowMs: number = Date.now(),
  notificationId: number | null = null
): RestTimerState {
  const safeSeconds = Math.max(5, Math.round(durationSeconds));
  return {
    id: 'active_rest',
    active: true,
    exerciseName,
    durationSeconds: safeSeconds,
    startedAt: nowMs,
    targetEndAt: nowMs + safeSeconds * 1000,
    pausedAt: null,
    remainingMsWhenPaused: null,
    notificationId,
  };
}

export function pauseRestTimerState(
  timer: RestTimerState,
  nowMs: number = Date.now()
): RestTimerState {
  if (!timer.active || timer.pausedAt !== null) return timer;
  const remaining = Math.max(0, timer.targetEndAt - nowMs);
  return {
    ...timer,
    pausedAt: nowMs,
    remainingMsWhenPaused: remaining,
    notificationId: null, // Caller cancels the OS notification
  };
}

export function resumeRestTimerState(
  timer: RestTimerState,
  nowMs: number = Date.now(),
  notificationId: number | null = null
): RestTimerState {
  if (!timer.active || timer.pausedAt === null) return timer;
  const remaining = Math.max(0, timer.remainingMsWhenPaused ?? 0);
  return {
    ...timer,
    targetEndAt: nowMs + remaining,
    pausedAt: null,
    remainingMsWhenPaused: null,
    notificationId,
  };
}

export function adjustRestTimerDuration(
  timer: RestTimerState,
  deltaSeconds: number,
  nowMs: number = Date.now()
): RestTimerState {
  if (!timer.active) return timer;
  const deltaMs = deltaSeconds * 1000;
  if (timer.pausedAt !== null) {
    const nextRemaining = Math.max(5000, (timer.remainingMsWhenPaused ?? 0) + deltaMs);
    return {
      ...timer,
      durationSeconds: Math.max(5, timer.durationSeconds + deltaSeconds),
      remainingMsWhenPaused: nextRemaining,
    };
  }
  const currentRemaining = Math.max(0, timer.targetEndAt - nowMs);
  const nextRemaining = Math.max(5000, currentRemaining + deltaMs);
  return {
    ...timer,
    durationSeconds: Math.max(5, timer.durationSeconds + deltaSeconds),
    targetEndAt: nowMs + nextRemaining,
  };
}

export function formatDurationMMSS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
