import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarDays, Clock, Dumbbell, Flame, Trophy } from 'lucide-react';
import { db } from '../db/database';
import {
  computePersonalRecords,
  computeWeeklySummary,
  getExerciseProgression,
} from '../lib/analytics';
import { formatDurationMMSS } from '../lib/timerEngine';
import { getTodayISO } from '../lib/nutrition';

export const ProgressView: React.FC = () => {
  const sessions = useLiveQuery(() => db.workoutSessions.toArray(), []) ?? [];
  const mealEntries = useLiveQuery(() => db.mealEntries.toArray(), []) ?? [];
  const todayISO = getTodayISO();

  const completedSessions = useMemo(
    () =>
      [...sessions]
        .filter((s) => s.status === 'completed')
        .sort((a, b) => (b.endedAt ?? b.startedAt) - (a.endedAt ?? a.startedAt)),
    [sessions]
  );

  const weekly = useMemo(
    () => computeWeeklySummary(sessions, mealEntries, todayISO),
    [sessions, mealEntries, todayISO]
  );

  const records = useMemo(() => computePersonalRecords(sessions), [sessions]);

  const exerciseOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of completedSessions) {
      for (const ex of s.exercises) {
        if (ex.sets.some((st) => st.completed)) {
          map.set(ex.exerciseId, ex.exerciseName);
        }
      }
    }
    return [...map.entries()].map(([id, name]) => ({ id, name }));
  }, [completedSessions]);

  const [selectedExId, setSelectedExId] = useState<string>('');
  const activeExId = selectedExId || exerciseOptions[0]?.id || '';

  const progression = useMemo(
    () => (activeExId ? getExerciseProgression(sessions, activeExId) : []),
    [sessions, activeExId]
  );

  // Build current month calendar
  const calendarInfo = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Mon=0..Sun=6
    const workoutDays = new Set(completedSessions.map((s) => s.date));
    const label = now.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    return { year, month, daysInMonth, firstWeekday, workoutDays, label };
  }, [completedSessions]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Progrès &amp; bilans</h1>
        <p className="text-sm text-[var(--ink-muted)] mt-0.5">
          Bilan des 7 derniers jours, records personnels et courbes par exercice.
        </p>
      </div>

      {/* Weekly Summary */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="card p-4 space-y-1">
          <div className="text-xs text-[var(--ink-soft)] flex items-center gap-1">
            <Dumbbell className="w-3.5 h-3.5 text-[var(--accent)]" />
            Séances (7j)
          </div>
          <div className="text-2xl font-extrabold tabular-nums">{weekly.sessionsCount}</div>
          <div className="text-[11px] text-[var(--ink-muted)] tabular-nums">
            {weekly.totalSets} séries
          </div>
        </div>
        <div className="card p-4 space-y-1">
          <div className="text-xs text-[var(--ink-soft)] flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-[var(--water)]" />
            Temps (7j)
          </div>
          <div className="text-2xl font-extrabold tabular-nums">{weekly.totalDurationMin} m</div>
          <div className="text-[11px] text-[var(--ink-muted)] tabular-nums">
            {weekly.activeDays} j actif(s)
          </div>
        </div>
        <div className="card p-4 space-y-1">
          <div className="text-xs text-[var(--ink-soft)] flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-[var(--carbs)]" />
            Volume (7j)
          </div>
          <div className="text-2xl font-extrabold tabular-nums">
            {weekly.totalVolumeKg} <span className="text-xs font-semibold">kg</span>
          </div>
          <div className="text-[11px] text-[var(--ink-muted)]">Charge × rép.</div>
        </div>
        <div className="card p-4 space-y-1">
          <div className="text-xs text-[var(--ink-soft)] flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-[var(--protein)]" />
            Moy. kcal (7j)
          </div>
          <div className="text-2xl font-extrabold tabular-nums">{weekly.avgCalories || '—'}</div>
          <div className="text-[11px] text-[var(--ink-muted)] tabular-nums">
            {weekly.daysLoggedNutrition > 0
              ? `${weekly.avgProteinG} g prot./j`
              : 'Aucun repas'}
          </div>
        </div>
      </section>

      {/* Progression Chart */}
      <section className="card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">Courbe par exercice</h2>
          {exerciseOptions.length > 0 && (
            <select
              value={activeExId}
              onChange={(e) => setSelectedExId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-sm font-semibold text-[var(--ink)]"
            >
              {exerciseOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {progression.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)] py-6 text-center">
            Terminez votre première séance pour voir apparaître vos courbes de progression.
          </p>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={progression} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--ink-soft)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--ink-soft)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="maxWeightKg"
                  name="Charge max (kg)"
                  stroke="var(--accent)"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="estimated1RM"
                  name="1RM estimé (kg)"
                  stroke="var(--protein)"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Monthly Calendar */}
      <section className="card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[var(--accent)]" />
            Calendrier
          </h2>
          <span className="text-xs font-semibold capitalize text-[var(--ink-soft)]">
            {calendarInfo.label}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-[var(--ink-soft)]">
          {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => (
            <span key={`${d}-${i}`}>{d}</span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {Array.from({ length: calendarInfo.firstWeekday }).map((_, i) => (
            <span key={`empty-${i}`} />
          ))}
          {Array.from({ length: calendarInfo.daysInMonth }).map((_, idx) => {
            const day = idx + 1;
            const iso = `${calendarInfo.year}-${String(calendarInfo.month + 1).padStart(
              2,
              '0'
            )}-${String(day).padStart(2, '0')}`;
            const hasWorkout = calendarInfo.workoutDays.has(iso);
            const isToday = iso === todayISO;
            return (
              <div
                key={iso}
                className={`h-9 rounded-lg flex items-center justify-center text-xs font-semibold tabular-nums ${
                  hasWorkout
                    ? 'bg-[var(--accent)] text-white'
                    : isToday
                      ? 'border border-[var(--accent)] text-[var(--accent)]'
                      : 'bg-[var(--surface-muted)] text-[var(--ink-muted)]'
                }`}
              >
                {day}
              </div>
            );
          })}
        </div>
      </section>

      {/* Personal Records */}
      <section className="card p-5 space-y-3">
        <h2 className="text-base font-bold flex items-center gap-2">
          <Trophy className="w-4 h-4 text-[var(--carbs)]" />
          Records personnels
        </h2>
        {records.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)]">
            Aucun record enregistré pour le moment.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {records.map((pr) => (
              <div
                key={pr.exerciseId}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{pr.exerciseName}</div>
                  <div className="text-[11px] text-[var(--ink-soft)] tabular-nums">
                    Le {pr.date} · 1RM estimé : {pr.bestEstimated1RM} kg
                  </div>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <div className="text-sm font-bold text-[var(--accent)]">
                    {pr.maxWeightKg} kg
                  </div>
                  <div className="text-[11px] text-[var(--ink-soft)]">
                    × {pr.maxWeightReps} rép.
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Workout History */}
      <section className="card p-5 space-y-3">
        <h2 className="text-base font-bold">Historique des séances</h2>
        {completedSessions.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)]">
            Aucune séance terminée pour le moment.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {completedSessions.slice(0, 12).map((s) => {
              const setsDone = s.exercises.reduce(
                (acc, ex) => acc + ex.sets.filter((st) => st.completed).length,
                0
              );
              return (
                <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold">{s.dayName}</div>
                    <div className="text-[11px] text-[var(--ink-soft)] tabular-nums">
                      {s.date} · {setsDone} séries validées
                    </div>
                  </div>
                  <span className="text-sm font-bold tabular-nums text-[var(--ink-muted)]">
                    {formatDurationMMSS(s.durationSeconds)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
