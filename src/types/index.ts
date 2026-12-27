export type Sex = 'male' | 'female';

export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'very_active';

export type Goal = 'bulk' | 'maintain' | 'cut';

export type Equipment = 'gym' | 'home';

export type ThemeMode = 'light' | 'dark' | 'system';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type PortionUnit = 'g' | 'verre' | 'cuillere_soupe' | 'cuillere_cafe' | 'khobz' | 'bol' | 'piece';

export type SplitType = 'full_body' | 'upper_lower' | 'ppl' | 'custom';

export interface UserProfile {
  id: 'default';
  name: string;
  age: number;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: Goal;
  trainingDaysPerWeek: number; // 1..7
  equipment: Equipment;
  proteinPerKg: number; // 1.6..2.2
  fatPercentage: number; // default 25 (% of target calories, safely clamped)
  waterGoalMl: number;
  defaultRestSeconds: number;
  theme: ThemeMode;
  createdAt: string;
  updatedAt: string;
}

export interface NutritionTargets {
  bmr: number;
  tdee: number;
  goalDelta: number;
  rawTargetCalories: number;
  targetCalories: number;
  clampedToBmr: boolean;
  proteinG: number;
  proteinCalories: number;
  fatG: number;
  fatCalories: number;
  carbsG: number;
  carbsCalories: number;
  notes: string[];
}

export interface BodyWeightEntry {
  id?: number;
  date: string; // YYYY-MM-DD
  weightKg: number;
  note?: string;
}

export type FoodSource = 'ciqual' | 'usda' | 'openfoodfacts' | 'custom' | 'recipe';

export interface PortionPreset {
  unit: PortionUnit;
  label: string;
  grams: number;
}

export interface FoodItem {
  id: string;
  nameFr: string;
  nameDarija?: string[]; // alternative Darija / transliterated spellings
  category:
    | 'pains_cereales'
    | 'legumineuses'
    | 'viandes_poissons'
    | 'oeufs_laitiers'
    | 'matieres_grasses'
    | 'fruits_secs'
    | 'fruits'
    | 'legumes'
    | 'plats_marocains'
    | 'autres';
  // Values per 100g — nullable means "à vérifier" (never invented!)
  caloriesPer100g: number | null;
  proteinPer100g: number | null;
  carbsPer100g: number | null;
  fatPer100g: number | null;
  fiberPer100g?: number | null;
  source: FoodSource;
  sourceRef?: string; // e.g. "Ciqual 2025 — code 7001" or "USDA FDC #172421"
  needsVerification: boolean;
  verificationNote?: string;
  barcode?: string;
  portions: PortionPreset[];
  isRecipe?: boolean;
  recipeId?: string;
  createdAt: string;
}

export interface RecipeIngredient {
  foodId: string;
  nameFr: string;
  grams: number;
}

export interface Recipe {
  id: string;
  nameFr: string;
  nameDarija?: string[];
  description?: string;
  servings: number;
  ingredients: RecipeIngredient[];
  updatedAt: string;
}

export interface MealEntry {
  id?: number;
  date: string; // YYYY-MM-DD
  mealType: MealType;
  foodId: string;
  foodName: string;
  unit: PortionUnit;
  quantity: number; // number of units (or grams if unit === 'g')
  grams: number; // resolved total grams
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  needsVerification: boolean;
  createdAt: string;
}

export interface FavoriteMeal {
  id?: number;
  name: string;
  mealType: MealType;
  items: Array<{
    foodId: string;
    foodName: string;
    unit: PortionUnit;
    quantity: number;
    grams: number;
  }>;
  createdAt: string;
}

export interface WaterLog {
  date: string; // YYYY-MM-DD (primary key)
  ml: number;
  updatedAt: string;
}

export interface ExerciseMedia {
  url: string;
  license: string; // e.g. "CC-BY-SA 3.0"
  author: string;
  sourceUrl: string;
  sourceName: string; // e.g. "wger"
  isLocalSvg?: boolean;
}

export interface Exercise {
  id: string;
  nameFr: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: Equipment | 'bodyweight';
  movementPattern: 'push' | 'pull' | 'legs' | 'core' | 'hinge' | 'carry';
  setup: string;
  execution: string;
  commonMistakes: string[];
  defaultSets: number;
  defaultReps: string;
  defaultRestSeconds: number;
  media?: ExerciseMedia;
  isCustom?: boolean;
}

export interface PlannedExercise {
  exerciseId: string;
  sets: number;
  targetReps: string;
  restSeconds: number;
  notes?: string;
}

export interface WorkoutDayPlan {
  id: string;
  name: string;
  dayOfWeek?: number; // 1 (Mon) .. 7 (Sun)
  exercises: PlannedExercise[];
}

export interface WorkoutPlan {
  id: string;
  name: string;
  splitType: SplitType;
  equipment: Equipment;
  daysPerWeek: number;
  days: WorkoutDayPlan[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SetLog {
  id: string;
  exerciseId: string;
  setIndex: number;
  reps: number;
  weightKg: number;
  completed: boolean;
  completedAt?: string;
  rpe?: number;
}

export interface WorkoutSession {
  id: string;
  planId?: string;
  dayId?: string;
  dayName: string;
  date: string; // YYYY-MM-DD
  startedAt: number; // epoch ms
  endedAt?: number; // epoch ms
  pausedAt?: number | null; // epoch ms if currently paused
  accumulatedPauseMs: number;
  durationSeconds: number;
  status: 'in_progress' | 'completed';
  exercises: Array<{
    exerciseId: string;
    exerciseName: string;
    restSeconds: number;
    sets: SetLog[];
  }>;
  notes?: string;
}

export interface RestTimerState {
  id: 'active_rest';
  active: boolean;
  exerciseName?: string;
  durationSeconds: number;
  startedAt: number; // epoch ms
  targetEndAt: number; // epoch ms
  pausedAt: number | null;
  remainingMsWhenPaused: number | null;
  notificationId: number | null;
}

export interface ExportBundle {
  app: 'Mizan';
  schemaVersion: number;
  exportedAt: string;
  data: {
    profile: UserProfile | null;
    bodyWeights: BodyWeightEntry[];
    foods: FoodItem[];
    recipes: Recipe[];
    mealEntries: MealEntry[];
    favoriteMeals: FavoriteMeal[];
    waterLogs: WaterLog[];
    customExercises: Exercise[];
    workoutPlans: WorkoutPlan[];
    workoutSessions: WorkoutSession[];
  };
}

export type AppTab = 'today' | 'journal' | 'workout' | 'progress' | 'profile';
