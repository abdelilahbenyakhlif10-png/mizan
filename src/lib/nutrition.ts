import type { ActivityLevel, Goal, NutritionTargets, UserProfile } from '../types';

export const ACTIVITY_OPTIONS: Array<{
  value: ActivityLevel;
  label: string;
  description: string;
  multiplier: number;
}> = [
  {
    value: 'sedentary',
    label: 'Sédentaire',
    description: 'Travail assis, peu de marche au quotidien',
    multiplier: 1.2,
  },
  {
    value: 'light',
    label: 'Légèrement actif',
    description: 'Marche légère ou 1 à 2 séances par semaine',
    multiplier: 1.375,
  },
  {
    value: 'moderate',
    label: 'Modérément actif',
    description: 'Sport 3 à 4 fois par semaine',
    multiplier: 1.55,
  },
  {
    value: 'active',
    label: 'Très actif',
    description: 'Entraînement intense 5 à 6 jours par semaine',
    multiplier: 1.725,
  },
  {
    value: 'very_active',
    label: 'Extrêmement actif',
    description: 'Travail physique exigeant ou double séance',
    multiplier: 1.9,
  },
];

export const GOAL_OPTIONS: Array<{
  value: Goal;
  label: string;
  description: string;
  /** Fraction of TDEE (positive = surplus, negative = deficit) */
  deltaRatio: number;
  /** Soft cap in kcal so adjustments stay moderate */
  maxAbsDelta: number;
}> = [
  {
    value: 'bulk',
    label: 'Prise de masse',
    description: 'Surplus modéré pour construire du muscle',
    deltaRatio: 0.1,
    maxAbsDelta: 300,
  },
  {
    value: 'maintain',
    label: 'Maintien',
    description: 'Stabiliser le poids et progresser en force',
    deltaRatio: 0,
    maxAbsDelta: 0,
  },
  {
    value: 'cut',
    label: 'Perte de graisse',
    description: 'Déficit modéré en préservant la masse musculaire',
    deltaRatio: -0.17,
    maxAbsDelta: 450,
  },
];

export function getActivityMultiplier(level: ActivityLevel): number {
  return ACTIVITY_OPTIONS.find((opt) => opt.value === level)?.multiplier ?? 1.55;
}

/**
 * Calculates Basal Metabolic Rate using the Mifflin-St Jeor equation:
 * - Male:   10 * weight(kg) + 6.25 * height(cm) - 5 * age + 5
 * - Female: 10 * weight(kg) + 6.25 * height(cm) - 5 * age - 161
 */
export function calculateMifflinStJeorBMR(
  weightKg: number,
  heightCm: number,
  age: number,
  sex: 'male' | 'female'
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(sex === 'male' ? base + 5 : base - 161);
}

/**
 * Computes full calorie and macro targets with strict guardrails:
 * 1. Target calories NEVER go below BMR.
 * 2. Protein stays adjustable between 1.6 and 2.2 g/kg.
 * 3. Fat respects a healthy minimum floor (0.6 g/kg).
 * 4. Carbohydrates take the remaining calories (never negative).
 */
export function calculateNutritionTargets(
  profile: Pick<
    UserProfile,
    | 'age'
    | 'sex'
    | 'heightCm'
    | 'weightKg'
    | 'activityLevel'
    | 'goal'
    | 'proteinPerKg'
    | 'fatPercentage'
  >
): NutritionTargets {
  const weight = Math.max(30, Number(profile.weightKg) || 70);
  const height = Math.max(120, Number(profile.heightCm) || 175);
  const age = Math.max(14, Math.min(100, Number(profile.age) || 25));

  const bmr = calculateMifflinStJeorBMR(weight, height, age, profile.sex);
  const multiplier = getActivityMultiplier(profile.activityLevel);
  const tdee = Math.round(bmr * multiplier);

  const goalConfig = GOAL_OPTIONS.find((g) => g.value === profile.goal) ?? GOAL_OPTIONS[1];
  let goalDelta = 0;
  if (goalConfig.deltaRatio > 0) {
    goalDelta = Math.min(Math.round(tdee * goalConfig.deltaRatio), goalConfig.maxAbsDelta);
  } else if (goalConfig.deltaRatio < 0) {
    goalDelta = Math.max(Math.round(tdee * goalConfig.deltaRatio), -goalConfig.maxAbsDelta);
  }

  const rawTargetCalories = tdee + goalDelta;
  const clampedToBmr = rawTargetCalories < bmr;
  const targetCalories = Math.max(bmr, rawTargetCalories);

  const notes: string[] = [];
  if (clampedToBmr) {
    notes.push(
      `Objectif remonté au métabolisme de base (${bmr} kcal) pour ne jamais descendre en dessous de vos besoins vitaux.`
    );
  }

  // Clamp protein factor strictly to [1.6, 2.2] g/kg
  const proteinFactor = Math.min(2.2, Math.max(1.6, Number(profile.proteinPerKg) || 1.8));
  const proteinG = Math.round(weight * proteinFactor);
  const proteinCalories = proteinG * 4;

  // Fat target from requested % of target calories, bounded by a minimum healthy floor
  const fatPct = Math.min(40, Math.max(18, Number(profile.fatPercentage) || 25));
  const minFatG = Math.round(weight * 0.6);
  let fatG = Math.max(minFatG, Math.round((targetCalories * (fatPct / 100)) / 9));
  let fatCalories = fatG * 9;

  // Carbohydrates from remaining calories
  let remainingForCarbs = targetCalories - proteinCalories - fatCalories;

  // Safety check if remaining calories fall below zero
  if (remainingForCarbs < 0) {
    const maxFatCalories = Math.max(minFatG * 9, targetCalories - proteinCalories);
    fatG = Math.max(0, Math.floor(maxFatCalories / 9));
    fatCalories = fatG * 9;
    remainingForCarbs = Math.max(0, targetCalories - proteinCalories - fatCalories);
    notes.push(
      'Lipides ajustés automatiquement pour équilibrer les glucides avec votre objectif protéique.'
    );
  }

  const carbsG = Math.round(remainingForCarbs / 4);
  const carbsCalories = carbsG * 4;

  return {
    bmr,
    tdee,
    goalDelta: targetCalories - tdee,
    rawTargetCalories,
    targetCalories,
    clampedToBmr,
    proteinG,
    proteinCalories,
    fatG,
    fatCalories,
    carbsG,
    carbsCalories,
    notes,
  };
}

export function createDefaultProfile(): UserProfile {
  const now = new Date().toISOString();
  return {
    id: 'default',
    name: '',
    age: 26,
    sex: 'male',
    heightCm: 176,
    weightKg: 74,
    activityLevel: 'moderate',
    goal: 'maintain',
    trainingDaysPerWeek: 4,
    equipment: 'gym',
    proteinPerKg: 1.8,
    fatPercentage: 25,
    waterGoalMl: 2500,
    defaultRestSeconds: 90,
    theme: 'light',
    createdAt: now,
    updatedAt: now,
  };
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateISO(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatDateFr(dateStr: string): string {
  const today = getTodayISO();
  if (dateStr === today) return "Aujourd'hui";
  if (dateStr === shiftDateISO(today, -1)) return 'Hier';
  if (dateStr === shiftDateISO(today, 1)) return 'Demain';
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function validateProfile(profile: UserProfile): string[] {
  const errors: string[] = [];
  if (!Number.isFinite(profile.age) || profile.age < 14 || profile.age > 100) {
    errors.push("L'âge doit être compris entre 14 et 100 ans.");
  }
  if (!Number.isFinite(profile.heightCm) || profile.heightCm < 120 || profile.heightCm > 240) {
    errors.push('La taille doit être comprise entre 120 et 240 cm.');
  }
  if (!Number.isFinite(profile.weightKg) || profile.weightKg < 30 || profile.weightKg > 250) {
    errors.push('Le poids doit être compris entre 30 et 250 kg.');
  }
  if (profile.trainingDaysPerWeek < 1 || profile.trainingDaysPerWeek > 7) {
    errors.push("Les jours d'entraînement doivent être entre 1 et 7.");
  }
  if (profile.proteinPerKg < 1.6 || profile.proteinPerKg > 2.2) {
    errors.push('Les protéines doivent être entre 1,6 et 2,2 g/kg.');
  }
  return errors;
}
