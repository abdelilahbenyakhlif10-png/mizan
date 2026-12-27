import type {
  Equipment,
  PlannedExercise,
  SplitType,
  WorkoutDayPlan,
  WorkoutPlan,
  WorkoutSession,
} from '../types';

export const SPLIT_OPTIONS: Array<{
  value: SplitType;
  label: string;
  description: string;
  recommendedDays: string;
}> = [
  {
    value: 'full_body',
    label: 'Full Body',
    description: 'Tout le corps à chaque séance — idéal pour 2 à 3 jours / semaine.',
    recommendedDays: '2–3 j/sem',
  },
  {
    value: 'upper_lower',
    label: 'Upper / Lower',
    description: 'Alternance haut du corps / bas du corps — parfait sur 4 jours.',
    recommendedDays: '4 j/sem',
  },
  {
    value: 'ppl',
    label: 'Push / Pull / Legs',
    description: 'Poussée, tirage, jambes — classique pour 3 ou 6 jours.',
    recommendedDays: '3 ou 6 j/sem',
  },
  {
    value: 'custom',
    label: 'Personnalisé',
    description: 'Créez vos propres jours et choisissez librement chaque exercice.',
    recommendedDays: 'Libre',
  },
];

function pe(
  exerciseId: string,
  sets: number,
  targetReps: string,
  restSeconds: number
): PlannedExercise {
  return { exerciseId, sets, targetReps, restSeconds };
}

export function generateWorkoutPlan(
  splitType: SplitType,
  equipment: Equipment,
  daysPerWeek: number,
  defaultRestSeconds: number = 90
): WorkoutPlan {
  const now = new Date().toISOString();
  const restCompound = Math.max(90, defaultRestSeconds);
  const restIso = Math.max(45, Math.min(75, defaultRestSeconds - 15));

  let days: WorkoutDayPlan[] = [];
  let name = '';

  if (splitType === 'full_body') {
    name = `Full Body (${equipment === 'gym' ? 'Salle' : 'Maison'})`;
    if (equipment === 'gym') {
      days = [
        {
          id: 'fb_a',
          name: 'Full Body A',
          exercises: [
            pe('barbell_squat', 4, '6-10', restCompound),
            pe('bench_press_barbell', 4, '6-10', restCompound),
            pe('lat_pulldown', 3, '8-12', defaultRestSeconds),
            pe('overhead_press_db', 3, '8-12', defaultRestSeconds),
            pe('plank', 3, '45s', 45),
          ],
        },
        {
          id: 'fb_b',
          name: 'Full Body B',
          exercises: [
            pe('romanian_deadlift', 3, '8-12', restCompound),
            pe('incline_db_press', 3, '8-12', defaultRestSeconds),
            pe('seated_cable_row', 3, '10-12', defaultRestSeconds),
            pe('leg_press', 3, '10-12', defaultRestSeconds),
            pe('biceps_curl_db', 3, '10-12', restIso),
          ],
        },
      ];
      if (daysPerWeek >= 3) {
        days.push({
          id: 'fb_c',
          name: 'Full Body C',
          exercises: [
            pe('bulgarian_split_squat', 3, '8-12', defaultRestSeconds),
            pe('bench_press_barbell', 3, '8-10', restCompound),
            pe('seated_cable_row', 3, '10-12', defaultRestSeconds),
            pe('lateral_raise_db', 3, '12-15', restIso),
            pe('triceps_pushdown', 3, '12-15', restIso),
          ],
        });
      }
    } else {
      days = [
        {
          id: 'fb_home_a',
          name: 'Full Body Maison A',
          exercises: [
            pe('bodyweight_squat', 4, '12-20', 75),
            pe('push_ups', 4, '8-15', 75),
            pe('backpack_row', 3, '10-12', 75),
            pe('glute_bridge', 3, '12-15', 60),
            pe('plank', 3, '45s', 45),
          ],
        },
        {
          id: 'fb_home_b',
          name: 'Full Body Maison B',
          exercises: [
            pe('bulgarian_split_squat', 3, '8-12', 90),
            pe('pike_push_ups', 3, '6-12', 75),
            pe('pull_ups_or_inverted_row', 3, '6-12', 90),
            pe('chair_dips', 3, '10-15', 60),
            pe('plank', 3, '45s', 45),
          ],
        },
      ];
    }
  } else if (splitType === 'upper_lower') {
    name = `Upper / Lower (${equipment === 'gym' ? 'Salle' : 'Maison'})`;
    if (equipment === 'gym') {
      days = [
        {
          id: 'ul_upper_a',
          name: 'Haut du corps A',
          exercises: [
            pe('bench_press_barbell', 4, '6-10', restCompound),
            pe('seated_cable_row', 4, '8-12', defaultRestSeconds),
            pe('overhead_press_db', 3, '8-12', defaultRestSeconds),
            pe('lat_pulldown', 3, '10-12', defaultRestSeconds),
            pe('biceps_curl_db', 2, '12-15', restIso),
            pe('triceps_pushdown', 2, '12-15', restIso),
          ],
        },
        {
          id: 'ul_lower_a',
          name: 'Bas du corps A',
          exercises: [
            pe('barbell_squat', 4, '6-10', restCompound),
            pe('romanian_deadlift', 3, '8-12', restCompound),
            pe('leg_press', 3, '10-12', defaultRestSeconds),
            pe('glute_bridge', 3, '12-15', 60),
            pe('plank', 3, '45s', 45),
          ],
        },
        {
          id: 'ul_upper_b',
          name: 'Haut du corps B',
          exercises: [
            pe('incline_db_press', 4, '8-12', defaultRestSeconds),
            pe('lat_pulldown', 4, '8-12', defaultRestSeconds),
            pe('lateral_raise_db', 3, '12-15', restIso),
            pe('seated_cable_row', 3, '10-12', defaultRestSeconds),
            pe('triceps_pushdown', 3, '10-15', restIso),
            pe('biceps_curl_db', 3, '10-12', restIso),
          ],
        },
        {
          id: 'ul_lower_b',
          name: 'Bas du corps B',
          exercises: [
            pe('romanian_deadlift', 4, '8-10', restCompound),
            pe('bulgarian_split_squat', 3, '8-12', defaultRestSeconds),
            pe('leg_press', 3, '10-15', defaultRestSeconds),
            pe('plank', 3, '60s', 45),
          ],
        },
      ];
    } else {
      days = [
        {
          id: 'ul_home_upper',
          name: 'Haut du corps Maison',
          exercises: [
            pe('push_ups', 4, '10-15', 75),
            pe('pull_ups_or_inverted_row', 4, '6-12', 90),
            pe('pike_push_ups', 3, '6-12', 75),
            pe('backpack_row', 3, '10-12', 75),
            pe('chair_dips', 3, '10-15', 60),
          ],
        },
        {
          id: 'ul_home_lower',
          name: 'Bas du corps Maison',
          exercises: [
            pe('bodyweight_squat', 4, '12-20', 75),
            pe('bulgarian_split_squat', 3, '8-12', 90),
            pe('glute_bridge', 4, '12-15', 60),
            pe('plank', 3, '45-60s', 45),
          ],
        },
      ];
    }
  } else if (splitType === 'ppl') {
    name = `Push / Pull / Legs (${equipment === 'gym' ? 'Salle' : 'Maison'})`;
    if (equipment === 'gym') {
      days = [
        {
          id: 'ppl_push',
          name: 'Push (Poussée)',
          exercises: [
            pe('bench_press_barbell', 4, '6-10', restCompound),
            pe('incline_db_press', 3, '8-12', defaultRestSeconds),
            pe('overhead_press_db', 3, '8-12', defaultRestSeconds),
            pe('lateral_raise_db', 3, '12-15', restIso),
            pe('triceps_pushdown', 3, '10-15', restIso),
          ],
        },
        {
          id: 'ppl_pull',
          name: 'Pull (Tirage)',
          exercises: [
            pe('lat_pulldown', 4, '8-12', defaultRestSeconds),
            pe('seated_cable_row', 4, '8-12', defaultRestSeconds),
            pe('backpack_row', 3, '10-12', defaultRestSeconds),
            pe('biceps_curl_db', 3, '10-12', restIso),
          ],
        },
        {
          id: 'ppl_legs',
          name: 'Legs (Jambes)',
          exercises: [
            pe('barbell_squat', 4, '6-10', restCompound),
            pe('romanian_deadlift', 3, '8-12', restCompound),
            pe('leg_press', 3, '10-12', defaultRestSeconds),
            pe('bulgarian_split_squat', 3, '8-12', defaultRestSeconds),
            pe('plank', 3, '45-60s', 45),
          ],
        },
      ];
    } else {
      days = [
        {
          id: 'ppl_home_push',
          name: 'Push Maison',
          exercises: [
            pe('push_ups', 4, '10-15', 75),
            pe('pike_push_ups', 3, '6-12', 75),
            pe('chair_dips', 3, '10-15', 60),
          ],
        },
        {
          id: 'ppl_home_pull',
          name: 'Pull Maison',
          exercises: [
            pe('pull_ups_or_inverted_row', 4, '6-12', 90),
            pe('backpack_row', 4, '10-12', 75),
          ],
        },
        {
          id: 'ppl_home_legs',
          name: 'Legs Maison',
          exercises: [
            pe('bodyweight_squat', 4, '15-20', 75),
            pe('bulgarian_split_squat', 3, '8-12', 90),
            pe('glute_bridge', 3, '12-15', 60),
            pe('plank', 3, '45-60s', 45),
          ],
        },
      ];
    }
  } else {
    name = 'Programme personnalisé';
    days = [
      {
        id: `custom_day_${Date.now()}`,
        name: 'Séance A',
        exercises: [
          pe(equipment === 'gym' ? 'barbell_squat' : 'bodyweight_squat', 3, '10-12', defaultRestSeconds),
          pe(equipment === 'gym' ? 'bench_press_barbell' : 'push_ups', 3, '8-12', defaultRestSeconds),
        ],
      },
    ];
  }

  return {
    id: `plan_${Date.now()}`,
    name,
    splitType,
    equipment,
    daysPerWeek,
    days,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };
}

export interface LastPerformance {
  date: string;
  weightKg: number;
  reps: number;
  bestWeightKg: number;
  summary: string;
}

export function getLastPerformanceMap(
  sessions: WorkoutSession[]
): Map<string, LastPerformance> {
  const completed = [...sessions]
    .filter((s) => s.status === 'completed')
    .sort((a, b) => (b.endedAt ?? b.startedAt) - (a.endedAt ?? a.startedAt));

  const map = new Map<string, LastPerformance>();
  for (const s of completed) {
    for (const ex of s.exercises) {
      if (map.has(ex.exerciseId)) continue;
      const doneSets = ex.sets.filter((st) => st.completed && st.reps > 0);
      if (doneSets.length === 0) continue;
      const last = doneSets[doneSets.length - 1];
      const bestWeight = Math.max(...doneSets.map((st) => st.weightKg));
      map.set(ex.exerciseId, {
        date: s.date,
        weightKg: last.weightKg,
        reps: last.reps,
        bestWeightKg: bestWeight,
        summary: `${bestWeight > 0 ? `${bestWeight} kg × ` : ''}${last.reps} rép. (${s.date.slice(5)})`,
      });
    }
  }
  return map;
}
