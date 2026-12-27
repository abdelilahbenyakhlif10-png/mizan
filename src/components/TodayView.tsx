import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  Droplets,
  Dumbbell,
  Flame,
  Plus,
  Utensils,
} from 'lucide-react';
import { db } from '../db/database';
import { sumMealEntries } from '../lib/foodMath';
import { getTodayISO } from '../lib/nutrition';
import type { AppTab, NutritionTargets, UserProfile } from '../types';

interface TodayViewProps {
  profile: UserProfile;
  targets: NutritionTargets;
  onNavigate: (tab: AppTab) => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  profile,
  targets,
  onNavigate,
}) => {
  const todayISO = getTodayISO();
  const entries =
    useLiveQuery(
      () => db.mealEntries.where('date').equals(todayISO).toArray(),
      [todayISO]
    ) ?? [];
  const waterLog = useLiveQuery(() => db.waterLogs.get(todayISO), [todayISO]);
  const activePlan = useLiveQuery(
    () => db.workoutPlans.filter((p) => p.isActive).first(),
    []
  );
  const completedToday =
    useLiveQuery(
      () =>
        db.workoutSessions
          .where('date')
          .equals(todayISO)
          .and((s) => s.status === 'completed')
          .count(),
      [todayISO]
    ) ?? 0;

  const totals = useMemo(() => sumMealEntries(entries), [entries]);
  const waterMl = waterLog?.ml ?? 0;
  const calPct = Math.min(100, Math.round((totals.calories / targets.targetCalories) * 100));
  const waterPct = Math.min(100, Math.round((waterMl / profile.waterGoalMl) * 100));

  const addWater = async (ml: number) => {
    await db.waterLogs.put({
      date: todayISO,
      ml: Math.max(0, waterMl + ml),
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Salam{profile.name ? ` ${profile.name}` : ''}
        </h1>
        <p className="text-sm text-[var(--ink-muted)] mt-0.5">
          {new Date().toLocaleDateString('fr-FR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
        </p>
      </div>

      {/* Main Nutrition Card */}
      <section className="card p-5 space-y-4 zellige-strip">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Flame className="w-4 h-4 text-[var(--accent)]" />
            Énergie du jour
          </div>
          <span className="text-xs font-semibold text-[var(--ink-soft)] tabular-nums">
            BMR {targets.bmr} · TDEE {targets.tdee}
          </span>
        </div>

        <div className="flex items-baseline gap-2 tabular-nums">
          <span className="text-4xl font-extrabold text-[var(--accent)]">{totals.calories}</span>
          <span className="text-base font-semibold text-[var(--ink-soft)]">
            / {targets.targetCalories} kcal
          </span>
        </div>

        <div className="h-2.5 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${calPct}%`, backgroundColor: 'var(--accent)' }}
          />
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center tabular-nums">
          <div className="rounded-xl p-2.5 bg-[var(--protein-soft)]">
            <div className="text-[11px] font-semibold text-[var(--protein)]">Protéines</div>
            <div className="text-sm font-bold mt-0.5">
              {Math.round(totals.proteinG)} / {targets.proteinG} g
            </div>
          </div>
          <div className="rounded-xl p-2.5 bg-[var(--carbs-soft)]">
            <div className="text-[11px] font-semibold text-[var(--carbs)]">Glucides</div>
            <div className="text-sm font-bold mt-0.5">
              {Math.round(totals.carbsG)} / {targets.carbsG} g
            </div>
          </div>
          <div className="rounded-xl p-2.5 bg-[var(--fat-soft)]">
            <div className="text-[11px] font-semibold text-[var(--fat)]">Lipides</div>
            <div className="text-sm font-bold mt-0.5">
              {Math.round(totals.fatG)} / {targets.fatG} g
            </div>
          </div>
        </div>

        {totals.hasUnverified && (
          <div className="flex items-center gap-2 text-xs text-[var(--warning)] font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Aliments « à vérifier » présents dans le journal.</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => onNavigate('journal')}
          className="btn-primary w-full flex items-center justify-center gap-2 text-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Ajouter un repas
        </button>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Water Card */}
        <section className="card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm text-[var(--water)]">
              <Droplets className="w-4 h-4" />
              Hydratation
            </div>
            <span className="text-xs font-bold tabular-nums">
              {(waterMl / 1000).toFixed(2).replace('.', ',')} /{' '}
              {(profile.waterGoalMl / 1000).toFixed(1).replace('.', ',')} L
            </span>
          </div>
          <div className="h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${waterPct}%`, backgroundColor: 'var(--water)' }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => addWater(250)}
              className="min-h-[40px] rounded-xl bg-[var(--water-soft)] text-[var(--water)] text-xs font-bold cursor-pointer"
            >
              +1 verre (250 ml)
            </button>
            <button
              type="button"
              onClick={() => addWater(500)}
              className="min-h-[40px] rounded-xl bg-[var(--water)] text-white text-xs font-bold cursor-pointer"
            >
              +500 ml
            </button>
          </div>
        </section>

        {/* Workout Card */}
        <button
          type="button"
          onClick={() => onNavigate('workout')}
          className="card p-5 text-left hover:border-[var(--accent)] transition-colors flex flex-col justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm text-[var(--accent)]">
              <Dumbbell className="w-4 h-4" />
              Musculation
            </div>
            {completedToday > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--accent-soft)] text-[var(--accent)]">
                {completedToday} faite(s)
              </span>
            )}
          </div>
          <div>
            <div className="text-base font-bold">
              {activePlan ? activePlan.name : 'Créer mon programme'}
            </div>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              {profile.trainingDaysPerWeek} j / sem ·{' '}
              {profile.equipment === 'gym' ? 'Salle de sport' : 'Maison'}
            </p>
          </div>
        </button>
      </div>

      {/* Quick Journal Shortcut */}
      <button
        type="button"
        onClick={() => onNavigate('journal')}
        className="card p-4 w-full flex items-center justify-between text-left hover:border-[var(--border-strong)] cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--surface-muted)] flex items-center justify-center">
            <Utensils className="w-5 h-5 text-[var(--ink-muted)]" />
          </div>
          <div>
            <div className="text-sm font-bold">Aliments marocains &amp; recettes</div>
            <div className="text-xs text-[var(--ink-muted)]">
              Tajine, couscous, harira · Recherche FR &amp; darija
            </div>
          </div>
        </div>
        <span className="text-xs font-bold text-[var(--accent)]">Ouvrir →</span>
      </button>
    </div>
  );
};
