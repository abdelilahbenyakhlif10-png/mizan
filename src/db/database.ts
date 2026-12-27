import Dexie, { type Table } from 'dexie';
import type {
  BodyWeightEntry,
  Exercise,
  FavoriteMeal,
  FoodItem,
  MealEntry,
  Recipe,
  RestTimerState,
  UserProfile,
  WaterLog,
  WorkoutPlan,
  WorkoutSession,
} from '../types';

export const SCHEMA_VERSION = 1;

export class MizanDB extends Dexie {
  profile!: Table<UserProfile, 'default'>;
  bodyWeights!: Table<BodyWeightEntry, number>;
  foods!: Table<FoodItem, string>;
  recipes!: Table<Recipe, string>;
  mealEntries!: Table<MealEntry, number>;
  favoriteMeals!: Table<FavoriteMeal, number>;
  waterLogs!: Table<WaterLog, string>;
  customExercises!: Table<Exercise, string>;
  workoutPlans!: Table<WorkoutPlan, string>;
  workoutSessions!: Table<WorkoutSession, string>;
  restTimer!: Table<RestTimerState, 'active_rest'>;

  constructor() {
    super('mizan_db');
    this.version(1).stores({
      profile: 'id',
      bodyWeights: '++id, date',
      foods: 'id, nameFr, category, barcode, source',
      recipes: 'id, nameFr',
      mealEntries: '++id, date, mealType, foodId, [date+mealType]',
      favoriteMeals: '++id, mealType, name',
      waterLogs: 'date',
      customExercises: 'id, nameFr, equipment, movementPattern',
      workoutPlans: 'id, isActive, splitType',
      workoutSessions: 'id, date, status, planId',
      restTimer: 'id',
    });
  }
}

export const db = new MizanDB();
