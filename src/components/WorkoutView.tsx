import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  BellOff,
  Check,
  Dumbbell,
  Info,
  Pause,
  Play,
  Plus,
  RefreshCw,
  SkipForward,
  Square,
  Timer,
  Trash2,
} from 'lucide-react';
import { db } from '../db/database';
import { EXERCISE_LIBRARY, getExerciseById, getExercisesForEquipment } from '../data/exercises';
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
} from '../lib/timerEngine';
import {
  cancelRestNotification,
  getNotificationPermissionStatus,
  requestNotificationPermission,
  scheduleRestNotification,
  triggerForegroundRestChime,
  type NotificationPermissionStatus,
} from '../lib/notifications';
import {
  generateWorkoutPlan,
  getLastPerformanceMap,
  SPLIT_OPTIONS,
} from '../lib/workoutPlanner';
import { getTodayISO } from '../lib/nutrition';
import { ExerciseCardModal } from './ExerciseCardModal';
import type {
  Equipment,
  Exercise,
  SetLog,
  SplitType,
  UserProfile,
  WorkoutDayPlan,
  WorkoutPlan,
  WorkoutSession,
} from '../types';

interface WorkoutViewProps {
  profile: UserProfile;
}

export const WorkoutView: React.FC<WorkoutViewProps> = ({ profile }) => {
  const plans = useLiveQuery(() => db.workoutPlans.toArray(), []) ?? [];
  const activePlan = plans.find((p) => p.isActive) ?? plans[0] ?? null;
  const sessions = useLiveQuery(() => db.workoutSessions.toArray(), []) ?? [];
  const customExercises = useLiveQuery(() => db.customExercises.toArray(), []) ?? [];
  const restTimer = useLiveQuery(
    async () => (await db.restTimer.get('active_rest')) ?? null,
    []
  );

  const activeSession = useMemo(
    () => sessions.find((s) => s.status === 'in_progress') ?? null,
    [sessions]
  );

  const lastPerfMap = useMemo(() => getLastPerformanceMap(sessions), [sessions]);

  const [showWizard, setShowWizard] = useState(false);
  const [wizardSplit, setWizardSplit] = useState<SplitType>(
    profile.trainingDaysPerWeek >= 5
      ? 'ppl'
      : profile.trainingDaysPerWeek === 4
        ? 'upper_lower'
        : 'full_body'
  );
  const [wizardEquip, setWizardEquip] = useState<Equipment>(profile.equipment);
  const [wizardDays, setWizardDays] = useState(profile.trainingDaysPerWeek);

  const [infoExercise, setInfoExercise] = useState<Exercise | null>(null);
  const [replaceTarget, setReplaceTarget] = useState<{
    dayId: string;
    index: number;
  } | null>(null);
  const [addTargetDayId, setAddTargetDayId] = useState<string | null>(null);
  const [notifStatus, setNotifStatus] = useState<NotificationPermissionStatus | null>(null);

  // Tick every 500ms purely for repainting timestamp-derived durations
  const [nowMs, setNowMs] = useState(Date.now());
  const firedRestRef = useRef<number | null>(null);

  useEffect(() => {
    getNotificationPermissionStatus().then(setNotifStatus).catch(() => {});
  }, []);

  useEffect(() => {
    if (!activeSession && !restTimer?.active) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    const onVis = () => setNowMs(Date.now());
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [activeSession, restTimer?.active]);

  // Detect rest timer completion when app is open/returned
  useEffect(() => {
    if (!restTimer || !restTimer.active || restTimer.pausedAt !== null) return;
    const rem = getRestRemainingMs(restTimer, nowMs);
    if (rem <= 0 && firedRestRef.current !== restTimer.startedAt) {
      firedRestRef.current = restTimer.startedAt;
      triggerForegroundRestChime();
      db.restTimer.put({ ...restTimer, active: false, notificationId: null });
    }
  }, [restTimer, nowMs]);

  const handleGeneratePlan = async () => {
    const plan = generateWorkoutPlan(
      wizardSplit,
      wizardEquip,
      wizardDays,
      profile.defaultRestSeconds
    );
    await db.transaction('rw', db.workoutPlans, async () => {
      const existing = await db.workoutPlans.toArray();
      for (const p of existing) {
        if (p.isActive) await db.workoutPlans.put({ ...p, isActive: false });
      }
      await db.workoutPlans.put(plan);
    });
    setShowWizard(false);
  };

  const savePlanUpdate = async (updated: WorkoutPlan) => {
    await db.workoutPlans.put({ ...updated, updatedAt: new Date().toISOString() });
  };

  const moveExercise = async (dayId: string, index: number, delta: -1 | 1) => {
    if (!activePlan) return;
    const days = activePlan.days.map((d) => {
      if (d.id !== dayId) return d;
      const target = index + delta;
      if (target < 0 || target >= d.exercises.length) return d;
      const nextEx = [...d.exercises];
      [nextEx[index], nextEx[target]] = [nextEx[target], nextEx[index]];
      return { ...d, exercises: nextEx };
    });
    await savePlanUpdate({ ...activePlan, days });
  };

  const removeExerciseFromDay = async (dayId: string, index: number) => {
    if (!activePlan) return;
    const days = activePlan.days.map((d) =>
      d.id === dayId
        ? { ...d, exercises: d.exercises.filter((_, i) => i !== index) }
        : d
    );
    await savePlanUpdate({ ...activePlan, days });
  };

  const replaceOrAddExercise = async (exerciseId: string) => {
    if (!activePlan) return;
    const ex = getExerciseById(exerciseId, customExercises);
    if (!ex) return;
    if (replaceTarget) {
      const days = activePlan.days.map((d) => {
        if (d.id !== replaceTarget.dayId) return d;
        const nextEx = [...d.exercises];
        const prev = nextEx[replaceTarget.index];
        nextEx[replaceTarget.index] = {
          exerciseId: ex.id,
          sets: prev?.sets ?? ex.defaultSets,
          targetReps: prev?.targetReps ?? ex.defaultReps,
          restSeconds: prev?.restSeconds ?? ex.defaultRestSeconds,
        };
        return { ...d, exercises: nextEx };
      });
      await savePlanUpdate({ ...activePlan, days });
      setReplaceTarget(null);
    } else if (addTargetDayId) {
      const days = activePlan.days.map((d) =>
        d.id === addTargetDayId
          ? {
              ...d,
              exercises: [
                ...d.exercises,
                {
                  exerciseId: ex.id,
                  sets: ex.defaultSets,
                  targetReps: ex.defaultReps,
                  restSeconds: ex.defaultRestSeconds,
                },
              ],
            }
          : d
      );
      await savePlanUpdate({ ...activePlan, days });
      setAddTargetDayId(null);
    }
  };

  const startSession = async (day: WorkoutDayPlan) => {
    const now = Date.now();
    const session: WorkoutSession = {
      id: `sess_${now}`,
      planId: activePlan?.id,
      dayId: day.id,
      dayName: day.name,
      date: getTodayISO(),
      startedAt: now,
      pausedAt: null,
      accumulatedPauseMs: 0,
      durationSeconds: 0,
      status: 'in_progress',
      exercises: day.exercises.map((pe) => {
        const def = getExerciseById(pe.exerciseId, customExercises);
        const last = lastPerfMap.get(pe.exerciseId);
        const sets: SetLog[] = Array.from({ length: pe.sets }, (_, idx) => ({
          id: `set_${pe.exerciseId}_${idx}_${now}`,
          exerciseId: pe.exerciseId,
          setIndex: idx,
          reps: last?.reps ?? (parseInt(pe.targetReps, 10) || 10),
          weightKg: last?.weightKg ?? 0,
          completed: false,
        }));
        return {
          exerciseId: pe.exerciseId,
          exerciseName: def?.nameFr ?? pe.exerciseId,
          restSeconds: pe.restSeconds,
          sets,
        };
      }),
    };
    await db.workoutSessions.put(session);
  };

  const startRest = async (seconds: number, exerciseName?: string) => {
    const now = Date.now();
    const next = createRestTimerState(seconds, exerciseName, now, null);
    const notifId = await scheduleRestNotification(next.targetEndAt, exerciseName);
    await db.restTimer.put({ ...next, notificationId: notifId });
    setNowMs(now);
  };

  const handleToggleRestPause = async () => {
    if (!restTimer || !restTimer.active) return;
    const now = Date.now();
    if (restTimer.pausedAt === null) {
      await cancelRestNotification();
      await db.restTimer.put(pauseRestTimerState(restTimer, now));
    } else {
      const resumed = resumeRestTimerState(restTimer, now, null);
      const notifId = await scheduleRestNotification(resumed.targetEndAt, resumed.exerciseName);
      await db.restTimer.put({ ...resumed, notificationId: notifId });
    }
    setNowMs(now);
  };

  const handleAdjustRest = async (deltaSeconds: number) => {
    if (!restTimer || !restTimer.active) return;
    const now = Date.now();
    const adjusted = adjustRestTimerDuration(restTimer, deltaSeconds, now);
    let notifId: number | null = null;
    if (adjusted.pausedAt === null) {
      notifId = await scheduleRestNotification(adjusted.targetEndAt, adjusted.exerciseName);
    } else {
      await cancelRestNotification();
    }
    await db.restTimer.put({ ...adjusted, notificationId: notifId });
    setNowMs(now);
  };

  const handleSkipRest = async () => {
    await cancelRestNotification();
    if (restTimer) {
      await db.restTimer.put({ ...restTimer, active: false, notificationId: null });
    }
  };

  const handleToggleSessionPause = async () => {
    if (!activeSession) return;
    const now = Date.now();
    const updated = activeSession.pausedAt
      ? resumeSessionTiming(activeSession, now)
      : pauseSessionTiming(activeSession, now);
    await db.workoutSessions.put(updated);
    setNowMs(now);
  };

  const handleFinishSession = async () => {
    if (!activeSession) return;
    const now = Date.now();
    await cancelRestNotification();
    if (restTimer) {
      await db.restTimer.put({ ...restTimer, active: false, notificationId: null });
    }
    await db.workoutSessions.put({
      ...activeSession,
      status: 'completed',
      endedAt: now,
      pausedAt: null,
      durationSeconds: getSessionElapsedSeconds(activeSession, now),
    });
  };

  const updateSet = async (
    exIdx: number,
    setIdx: number,
    patch: Partial<SetLog>,
    autoStartRest = false
  ) => {
    if (!activeSession) return;
    const nextExercises = activeSession.exercises.map((ex, i) => {
      if (i !== exIdx) return ex;
      const nextSets = ex.sets.map((st, j) =>
        j === setIdx ? { ...st, ...patch } : st
      );
      return { ...ex, sets: nextSets };
    });
    await db.workoutSessions.put({ ...activeSession, exercises: nextExercises });
    if (autoStartRest) {
      const targetEx = activeSession.exercises[exIdx];
      await startRest(targetEx.restSeconds, targetEx.exerciseName);
    }
  };

  const addExtraSet = async (exIdx: number) => {
    if (!activeSession) return;
    const ex = activeSession.exercises[exIdx];
    const last = ex.sets[ex.sets.length - 1];
    const newSet: SetLog = {
      id: `set_${ex.exerciseId}_${Date.now()}`,
      exerciseId: ex.exerciseId,
      setIndex: ex.sets.length,
      reps: last?.reps ?? 10,
      weightKg: last?.weightKg ?? 0,
      completed: false,
    };
    const nextExercises = activeSession.exercises.map((item, i) =>
      i === exIdx ? { ...item, sets: [...item.sets, newSet] } : item
    );
    await db.workoutSessions.put({ ...activeSession, exercises: nextExercises });
  };

  const availablePool = getExercisesForEquipment(
    activePlan?.equipment ?? profile.equipment,
    customExercises
  );

  // === ACTIVE SESSION VIEW ===
  if (activeSession) {
    const elapsedSec = getSessionElapsedSeconds(activeSession, nowMs);
    const restRemainingSec = Math.ceil(getRestRemainingMs(restTimer, nowMs) / 1000);
    const completedSets = activeSession.exercises.reduce(
      (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
      0
    );
    const totalSets = activeSession.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);

    return (
      <div className="space-y-4 pb-24">
        {/* Session Chrono Bar */}
        <section className="card p-4 sticky top-14 md:top-3 z-20 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[var(--ink-soft)] truncate">
                Séance en cours · {completedSets}/{totalSets} séries
              </div>
              <div className="text-base font-bold truncate">{activeSession.dayName}</div>
            </div>
            <div className="text-2xl font-extrabold tabular-nums text-[var(--accent)]">
              {formatDurationMMSS(elapsedSec)}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleToggleSessionPause}
              className="btn-secondary flex-1 flex items-center justify-center gap-1.5 text-sm cursor-pointer"
            >
              {activeSession.pausedAt ? (
                <>
                  <Play className="w-4 h-4" /> Reprendre
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4" /> Pause
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleFinishSession}
              className="btn-primary flex-1 flex items-center justify-center gap-1.5 text-sm cursor-pointer"
            >
              <Square className="w-4 h-4" /> Terminer
            </button>
          </div>
        </section>

        {/* Notification Permission Banner */}
        {notifStatus && notifStatus.display !== 'granted' && (
          <div className="rounded-2xl p-3.5 bg-[var(--warning-soft)] text-[var(--warning)] text-xs flex items-center justify-between gap-3">
            <div className="flex items-start gap-2">
              <BellOff className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Activez les notifications pour que le repos sonne et vibre même écran verrouillé.
              </span>
            </div>
            <button
              type="button"
              onClick={async () => setNotifStatus(await requestNotificationPermission())}
              className="px-3 py-2 rounded-xl bg-[var(--warning)] text-white font-bold shrink-0 cursor-pointer"
            >
              Autoriser
            </button>
          </div>
        )}

        {/* Active Rest Timer Banner */}
        {restTimer && restTimer.active && (
          <section className="rounded-2xl p-4 bg-[var(--accent)] text-white space-y-3 shadow-md">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-wider opacity-85 flex items-center gap-1.5">
                  <Timer className="w-3.5 h-3.5" />
                  Repos {restTimer.pausedAt !== null ? '(en pause)' : ''}
                </div>
                {restTimer.exerciseName && (
                  <div className="text-xs opacity-90 truncate mt-0.5">
                    {restTimer.exerciseName}
                  </div>
                )}
              </div>
              <div className="text-4xl font-extrabold tabular-nums">
                {formatDurationMMSS(restRemainingSec)}
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => handleAdjustRest(-15)}
                className="min-h-[40px] rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
              >
                -15 s
              </button>
              <button
                type="button"
                onClick={() => handleAdjustRest(15)}
                className="min-h-[40px] rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
              >
                +15 s
              </button>
              <button
                type="button"
                onClick={handleToggleRestPause}
                className="min-h-[40px] rounded-xl bg-white/20 hover:bg-white/30 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                {restTimer.pausedAt !== null ? (
                  <>
                    <Play className="w-3.5 h-3.5" /> Go
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5" /> Pause
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleSkipRest}
                className="min-h-[40px] rounded-xl bg-white text-[var(--accent)] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" /> Passer
              </button>
            </div>
          </section>
        )}

        {/* Exercises & One-Tap Set Logging */}
        {activeSession.exercises.map((ex, exIdx) => {
          const def = getExerciseById(ex.exerciseId, customExercises);
          const last = lastPerfMap.get(ex.exerciseId);
          return (
            <section key={`${ex.exerciseId}-${exIdx}`} className="card p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold">{ex.exerciseName}</h3>
                  <div className="text-xs text-[var(--ink-soft)] mt-0.5 tabular-nums">
                    Repos : {ex.restSeconds} s
                    {last ? ` · Dernière fois : ${last.summary}` : ''}
                  </div>
                </div>
                {def && (
                  <button
                    type="button"
                    aria-label="Fiche exercice"
                    onClick={() => setInfoExercise(def)}
                    className="w-9 h-9 rounded-xl bg-[var(--surface-muted)] flex items-center justify-center text-[var(--accent)] shrink-0 cursor-pointer"
                  >
                    <Info className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-[36px_1fr_1fr_50px] gap-2 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-soft)] px-1">
                  <span>#</span>
                  <span>Charge (kg)</span>
                  <span>Répétitions</span>
                  <span className="text-center">Fait</span>
                </div>
                {ex.sets.map((st, setIdx) => (
                  <div
                    key={st.id}
                    className={`grid grid-cols-[36px_1fr_1fr_50px] gap-2 items-center rounded-xl p-1.5 transition-colors ${
                      st.completed ? 'bg-[var(--accent-soft)]' : 'bg-[var(--surface-muted)]'
                    }`}
                  >
                    <span className="text-center text-sm font-bold tabular-nums text-[var(--ink-muted)]">
                      {setIdx + 1}
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      min={0}
                      value={st.weightKg}
                      onChange={(e) =>
                        updateSet(exIdx, setIdx, { weightKg: Math.max(0, Number(e.target.value)) })
                      }
                      className="min-h-[42px] px-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-sm font-bold tabular-nums text-center"
                    />
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      value={st.reps}
                      onChange={(e) =>
                        updateSet(exIdx, setIdx, { reps: Math.max(0, Number(e.target.value)) })
                      }
                      className="min-h-[42px] px-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-sm font-bold tabular-nums text-center"
                    />
                    <button
                      type="button"
                      aria-label={st.completed ? 'Annuler la série' : 'Valider la série'}
                      onClick={() => {
                        const nextDone = !st.completed;
                        updateSet(
                          exIdx,
                          setIdx,
                          {
                            completed: nextDone,
                            completedAt: nextDone ? new Date().toISOString() : undefined,
                          },
                          nextDone
                        );
                      }}
                      className={`h-[42px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                        st.completed
                          ? 'bg-[var(--accent)] text-white'
                          : 'bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--ink-soft)]'
                      }`}
                    >
                      <Check className="w-5 h-5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => addExtraSet(exIdx)}
                  className="text-xs font-bold text-[var(--accent)] flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Ajouter une série
                </button>
                <button
                  type="button"
                  onClick={() => startRest(ex.restSeconds, ex.exerciseName)}
                  className="text-xs font-semibold text-[var(--ink-muted)] flex items-center gap-1 cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" /> Lancer repos ({ex.restSeconds}s)
                </button>
              </div>
            </section>
          );
        })}

        {infoExercise && (
          <ExerciseCardModal
            exercise={infoExercise}
            onClose={() => setInfoExercise(null)}
          />
        )}
      </div>
    );
  }

  // === PLAN QUESTIONNAIRE WIZARD ===
  if (!activePlan || showWizard) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Créer votre programme</h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            Répondez à 3 questions pour générer un plan hebdomadaire entièrement modifiable.
          </p>
        </div>

        <section className="card p-5 space-y-4">
          <div>
            <div className="text-sm font-bold mb-2">1. Type de répartition (split)</div>
            <div className="grid gap-2">
              {SPLIT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setWizardSplit(opt.value)}
                  className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    wizardSplit === opt.value
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border)] bg-[var(--surface)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold">{opt.label}</span>
                    <span className="text-[11px] font-semibold text-[var(--ink-soft)]">
                      {opt.recommendedDays}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--ink-muted)] mt-1">{opt.description}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-sm font-bold mb-2">2. Matériel disponible</div>
            <div className="grid grid-cols-2 gap-3">
              {(['gym', 'home'] as const).map((eq) => (
                <button
                  key={eq}
                  type="button"
                  onClick={() => setWizardEquip(eq)}
                  className={`min-h-[48px] rounded-xl border font-semibold text-sm cursor-pointer ${
                    wizardEquip === eq
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]'
                  }`}
                >
                  {eq === 'gym' ? 'Salle de sport' : 'Maison'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-sm font-bold mb-2">3. Jours par semaine ({wizardDays} j)</div>
            <div className="grid grid-cols-6 gap-1.5">
              {[2, 3, 4, 5, 6, 7].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setWizardDays(d)}
                  className={`min-h-[44px] rounded-xl border font-bold text-sm tabular-nums cursor-pointer ${
                    wizardDays === d
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            {activePlan && (
              <button
                type="button"
                onClick={() => setShowWizard(false)}
                className="btn-secondary px-4 cursor-pointer"
              >
                Annuler
              </button>
            )}
            <button
              type="button"
              onClick={handleGeneratePlan}
              className="btn-primary flex-1 cursor-pointer"
            >
              Générer le plan
            </button>
          </div>
        </section>
      </div>
    );
  }

  // === WEEKLY PLAN VIEW ===
  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Musculation</h1>
          <p className="text-sm text-[var(--ink-muted)] mt-0.5">{activePlan.name}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowWizard(true)}
          className="btn-secondary px-3 text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Changer de split
        </button>
      </div>

      {/* Days */}
      <div className="space-y-4">
        {activePlan.days.map((day) => (
          <section key={day.id} className="card overflow-hidden">
            <div className="px-4 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold">{day.name}</h2>
                <p className="text-xs text-[var(--ink-soft)] tabular-nums">
                  {day.exercises.length} exercice(s)
                </p>
              </div>
              <button
                type="button"
                onClick={() => startSession(day)}
                className="h-10 px-4 rounded-xl bg-[var(--accent)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Démarrer
              </button>
            </div>

            <div className="divide-y divide-[var(--border)]">
              {day.exercises.map((pe, idx) => {
                const ex = getExerciseById(pe.exerciseId, customExercises);
                const last = lastPerfMap.get(pe.exerciseId);
                return (
                  <div
                    key={`${pe.exerciseId}-${idx}`}
                    className="px-4 py-3 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => ex && setInfoExercise(ex)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="text-sm font-semibold truncate flex items-center gap-1.5">
                        <span>{ex?.nameFr ?? pe.exerciseId}</span>
                        <Info className="w-3.5 h-3.5 text-[var(--ink-soft)] shrink-0" />
                      </div>
                      <div className="text-[11px] text-[var(--ink-soft)] tabular-nums mt-0.5">
                        {pe.sets} × {pe.targetReps} · Repos {pe.restSeconds}s
                        {last ? ` · Dernier : ${last.summary}` : ''}
                      </div>
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        aria-label="Monter"
                        disabled={idx === 0}
                        onClick={() => moveExercise(day.id, idx, -1)}
                        className="p-2 text-[var(--ink-soft)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Descendre"
                        disabled={idx === day.exercises.length - 1}
                        onClick={() => moveExercise(day.id, idx, 1)}
                        className="p-2 text-[var(--ink-soft)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Remplacer"
                        onClick={() => setReplaceTarget({ dayId: day.id, index: idx })}
                        className="p-2 text-[var(--accent)] cursor-pointer"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Retirer"
                        onClick={() => removeExerciseFromDay(day.id, idx)}
                        className="p-2 text-[var(--danger)] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-4 py-2.5 bg-[var(--surface-muted)]/50 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => setAddTargetDayId(day.id)}
                className="text-xs font-bold text-[var(--accent)] flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Ajouter un exercice
              </button>
            </div>
          </section>
        ))}
      </div>

      {/* Exercise Picker (Add or Replace) */}
      {(replaceTarget || addTargetDayId) && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end md:items-center justify-center p-0 md:p-4">
          <div className="w-full md:max-w-md max-h-[85vh] bg-[var(--surface)] rounded-t-3xl md:rounded-3xl overflow-hidden flex flex-col border border-[var(--border)]">
            <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2">
                <Dumbbell className="w-4 h-4 text-[var(--accent)]" />
                {replaceTarget ? 'Remplacer l’exercice' : 'Ajouter un exercice'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setReplaceTarget(null);
                  setAddTargetDayId(null);
                }}
                className="text-sm font-semibold text-[var(--ink-muted)] cursor-pointer"
              >
                Fermer
              </button>
            </div>
            <div className="overflow-y-auto divide-y divide-[var(--border)] safe-pb">
              {(availablePool.length ? availablePool : EXERCISE_LIBRARY).map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => replaceOrAddExercise(ex.id)}
                  className="w-full px-5 py-3.5 text-left hover:bg-[var(--surface-muted)] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-semibold">{ex.nameFr}</div>
                    <div className="text-[11px] text-[var(--ink-soft)]">
                      {ex.primaryMuscles.join(', ')}
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[var(--accent)]">Choisir</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {infoExercise && (
        <ExerciseCardModal
          exercise={infoExercise}
          onClose={() => setInfoExercise(null)}
        />
      )}
    </div>
  );
};
