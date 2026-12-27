import { describe, expect, it } from 'vitest';
import {
  computePersonalRecords,
  computeWeeklySummary,
  estimate1RM,
  getExerciseProgression,
} from './analytics';
import type { WorkoutSession } from '../types';

const sampleSessions: WorkoutSession[] = [
  {
    id: 's1',
    dayName: 'Push',
    date: '2026-12-22',
    startedAt: 1000,
    endedAt: 1000 + 3600_000,
    accumulatedPauseMs: 0,
    durationSeconds: 3600,
    status: 'completed',
    exercises: [
      {
        exerciseId: 'bench_press_barbell',
        exerciseName: 'Développé couché barre',
        restSeconds: 120,
        sets: [
          { id: '1', exerciseId: 'bench_press_barbell', setIndex: 0, reps: 8, weightKg: 60, completed: true },
          { id: '2', exerciseId: 'bench_press_barbell', setIndex: 1, reps: 6, weightKg: 70, completed: true },
        ],
      },
    ],
  },
  {
    id: 's2',
    dayName: 'Push',
    date: '2026-12-26',
    startedAt: 2000,
    endedAt: 2000 + 2700_000,
    accumulatedPauseMs: 0,
    durationSeconds: 2700,
    status: 'completed',
    exercises: [
      {
        exerciseId: 'bench_press_barbell',
        exerciseName: 'Développé couché barre',
        restSeconds: 120,
        sets: [
          { id: '3', exerciseId: 'bench_press_barbell', setIndex: 0, reps: 8, weightKg: 72.5, completed: true },
        ],
      },
    ],
  },
];

describe('analytics', () => {
  it('computes Epley estimated 1RM accurately', () => {
    expect(estimate1RM(100, 1)).toBe(100);
    expect(estimate1RM(100, 10)).toBeCloseTo(133.3, 1);
  });

  it('extracts personal records from completed sessions', () => {
    const prs = computePersonalRecords(sampleSessions);
    expect(prs.length).toBe(1);
    expect(prs[0].maxWeightKg).toBe(72.5);
    expect(prs[0].bestEstimated1RM).toBeGreaterThan(90);
  });

  it('builds chronological progression points', () => {
    const pts = getExerciseProgression(sampleSessions, 'bench_press_barbell');
    expect(pts.length).toBe(2);
    expect(pts[0].date).toBe('2026-12-22');
    expect(pts[1].maxWeightKg).toBe(72.5);
  });

  it('computes weekly summary metrics', () => {
    const sum = computeWeeklySummary(sampleSessions, [], '2026-12-27');
    expect(sum.sessionsCount).toBe(2);
    expect(sum.totalDurationMin).toBe(105);
    expect(sum.totalSets).toBe(3);
    expect(sum.activeDays).toBe(2);
    expect(sum.totalVolumeKg).toBe(60 * 8 + 70 * 6 + 72.5 * 8);
  });
});
