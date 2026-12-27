import { shiftDateISO } from './nutrition';
import type { MealEntry, WorkoutSession } from '../types';

export interface ExerciseRecord {
  exerciseId: string;
  exerciseName: string;
  maxWeightKg: number;
  maxWeightReps: number;
  bestEstimated1RM: number;
  date: string;
}

export interface ProgressionPoint {
  date: string;
  label: string;
  maxWeightKg: number;
  estimated1RM: number;
  totalVolume: number;
}

export interface WeeklySummary {
  sessionsCount: number;
  totalDurationMin: number;
  totalSets: number;
  totalVolumeKg: number;
  activeDays: number;
  avgCalories: number;
  avgProteinG: number;
  daysLoggedNutrition: number;
}

export function estimate1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  // Epley formula
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

export function computePersonalRecords(sessions: WorkoutSession[]): ExerciseRecord[] {
  const records = new Map<string, ExerciseRecord>();
  const completed = sessions.filter((s) => s.status === 'completed');

  for (const s of completed) {
    for (const ex of s.exercises) {
      for (const st of ex.sets) {
        if (!st.completed || st.reps <= 0) continue;
        const e1rm = estimate1RM(st.weightKg, st.reps);
        const current = records.get(ex.exerciseId);
        if (
          !current ||
          e1rm > current.bestEstimated1RM ||
          (e1rm === current.bestEstimated1RM && st.weightKg > current.maxWeightKg)
        ) {
          records.set(ex.exerciseId, {
            exerciseId: ex.exerciseId,
            exerciseName: ex.exerciseName,
            maxWeightKg: Math.max(current?.maxWeightKg ?? 0, st.weightKg),
            maxWeightReps:
              st.weightKg >= (current?.maxWeightKg ?? 0)
                ? st.reps
                : current?.maxWeightReps ?? st.reps,
            bestEstimated1RM: e1rm,
            date: s.date,
          });
        }
      }
    }
  }

  return [...records.values()].sort((a, b) => b.bestEstimated1RM - a.bestEstimated1RM);
}

export function getExerciseProgression(
  sessions: WorkoutSession[],
  exerciseId: string
): ProgressionPoint[] {
  const completed = [...sessions]
    .filter((s) => s.status === 'completed')
    .sort((a, b) => a.date.localeCompare(b.date));

  const points: ProgressionPoint[] = [];
  for (const s of completed) {
    const ex = s.exercises.find((e) => e.exerciseId === exerciseId);
    if (!ex) continue;
    const doneSets = ex.sets.filter((st) => st.completed && st.reps > 0);
    if (doneSets.length === 0) continue;

    const maxWeightKg = Math.max(...doneSets.map((st) => st.weightKg));
    const estimated1RM = Math.max(...doneSets.map((st) => estimate1RM(st.weightKg, st.reps)));
    const totalVolume = doneSets.reduce((acc, st) => acc + st.weightKg * st.reps, 0);

    points.push({
      date: s.date,
      label: s.date.slice(5).split('-').reverse().join('/'),
      maxWeightKg,
      estimated1RM,
      totalVolume: Math.round(totalVolume),
    });
  }
  return points;
}

export function computeWeeklySummary(
  sessions: WorkoutSession[],
  mealEntries: MealEntry[],
  todayISO: string
): WeeklySummary {
  const startDate = shiftDateISO(todayISO, -6);
  const weekSessions = sessions.filter(
    (s) => s.status === 'completed' && s.date >= startDate && s.date <= todayISO
  );

  let totalSets = 0;
  let totalVolumeKg = 0;
  let totalDurationSec = 0;
  const activeDates = new Set<string>();

  for (const s of weekSessions) {
    activeDates.add(s.date);
    totalDurationSec += s.durationSeconds || 0;
    for (const ex of s.exercises) {
      for (const st of ex.sets) {
        if (!st.completed) continue;
        totalSets += 1;
        totalVolumeKg += st.weightKg * st.reps;
      }
    }
  }

  // Nutrition average across days that actually have logged entries
  const weekMeals = mealEntries.filter((e) => e.date >= startDate && e.date <= todayISO);
  const byDay = new Map<string, { cal: number; prot: number }>();
  for (const m of weekMeals) {
    const prev = byDay.get(m.date) ?? { cal: 0, prot: 0 };
    byDay.set(m.date, {
      cal: prev.cal + (m.calories ?? 0),
      prot: prev.prot + (m.proteinG ?? 0),
    });
  }

  const daysLoggedNutrition = byDay.size;
  const sumCal = [...byDay.values()].reduce((acc, v) => acc + v.cal, 0);
  const sumProt = [...byDay.values()].reduce((acc, v) => acc + v.prot, 0);

  return {
    sessionsCount: weekSessions.length,
    totalDurationMin: Math.round(totalDurationSec / 60),
    totalSets,
    totalVolumeKg: Math.round(totalVolumeKg),
    activeDays: activeDates.size,
    avgCalories: daysLoggedNutrition > 0 ? Math.round(sumCal / daysLoggedNutrition) : 0,
    avgProteinG: daysLoggedNutrition > 0 ? Math.round(sumProt / daysLoggedNutrition) : 0,
    daysLoggedNutrition,
  };
}
