import { describe, expect, it } from 'vitest';
import {
  adjustRestTimerDuration,
  createRestTimerState,
  formatDurationMMSS,
  getRestRemainingMs,
  getSessionElapsedSeconds,
  pauseRestTimerState,
  pauseSessionTiming,
  resumeRestTimerState,
  resumeSessionTiming,
} from './timerEngine';
import type { WorkoutSession } from '../types';

function makeSession(startedAt: number): WorkoutSession {
  return {
    id: 's1',
    dayName: 'Push',
    date: '2026-12-27',
    startedAt,
    pausedAt: null,
    accumulatedPauseMs: 0,
    durationSeconds: 0,
    status: 'in_progress',
    exercises: [],
  };
}

describe('session timer (lock-screen & kill/reopen safe)', () => {
  it('computes exact elapsed time after app closed for 12 minutes', () => {
    const t0 = 1_000_000;
    const session = makeSession(t0);
    // Simulate app killed and reopened 12m35s later
    const later = t0 + (12 * 60 + 35) * 1000;
    expect(getSessionElapsedSeconds(session, later)).toBe(12 * 60 + 35);
  });

  it('excludes paused duration accurately across pause and resume', () => {
    const t0 = 1_000_000;
    let session = makeSession(t0);
    // Work 5 min -> pause 3 min -> work 4 min = 9 min total
    session = pauseSessionTiming(session, t0 + 300_000);
    expect(getSessionElapsedSeconds(session, t0 + 480_000)).toBe(300);
    session = resumeSessionTiming(session, t0 + 480_000);
    expect(getSessionElapsedSeconds(session, t0 + 720_000)).toBe(540);
  });
});

describe('rest countdown timer (lock-screen & reschedule safe)', () => {
  it('counts down accurately from timestamps even while locked', () => {
    const t0 = 2_000_000;
    const timer = createRestTimerState(90, 'Squat', t0);
    expect(getRestRemainingMs(timer, t0 + 45_000)).toBe(45_000);
    expect(getRestRemainingMs(timer, t0 + 120_000)).toBe(0);
  });

  it('freezes remaining time when paused and shifts targetEndAt on resume', () => {
    const t0 = 2_000_000;
    let timer = createRestTimerState(90, 'Bench', t0, 41001);
    timer = pauseRestTimerState(timer, t0 + 30_000);
    expect(timer.notificationId).toBeNull();
    expect(getRestRemainingMs(timer, t0 + 99_000)).toBe(60_000);

    // Resume 20s later -> 60s left from resume timestamp
    timer = resumeRestTimerState(timer, t0 + 50_000, 41001);
    expect(timer.targetEndAt).toBe(t0 + 110_000);
    expect(getRestRemainingMs(timer, t0 + 80_000)).toBe(30_000);
  });

  it('adjusts duration live while running or paused', () => {
    const t0 = 2_000_000;
    let timer = createRestTimerState(90, 'Row', t0);
    timer = adjustRestTimerDuration(timer, 30, t0 + 10_000);
    expect(getRestRemainingMs(timer, t0 + 10_000)).toBe(110_000);
    timer = adjustRestTimerDuration(timer, -60, t0 + 10_000);
    expect(getRestRemainingMs(timer, t0 + 10_000)).toBe(50_000);
  });

  it('formats durations cleanly', () => {
    expect(formatDurationMMSS(0)).toBe('00:00');
    expect(formatDurationMMSS(95)).toBe('01:35');
    expect(formatDurationMMSS(3665)).toBe('1:01:05');
  });
});
