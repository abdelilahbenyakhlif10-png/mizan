import { describe, expect, it } from 'vitest';
import { INITIAL_FOODS, INITIAL_RECIPES } from '../data/moroccanFoods';
import {
  computeMacrosForGrams,
  computeRecipeNutrition,
  resolveGrams,
  searchFoods,
  sumMealEntries,
} from './foodMath';
import type { FoodItem, MealEntry } from '../types';

const foodMap = new Map<string, FoodItem>(INITIAL_FOODS.map((f) => [f.id, f]));

describe('searchFoods (FR & Darija)', () => {
  it('finds lentils using Darija Arabizi "3des"', () => {
    const res = searchFoods(INITIAL_FOODS, '3des');
    expect(res.some((f) => f.id === 'lentilles_cuites')).toBe(true);
  });

  it('finds Moroccan specialties by Darija spelling', () => {
    expect(searchFoods(INITIAL_FOODS, 'raib').some((f) => f.id === 'raib')).toBe(true);
    expect(searchFoods(INITIAL_FOODS, 'khbz').some((f) => f.id === 'khobz_blanc')).toBe(true);
    expect(searchFoods(INITIAL_FOODS, 'djaj').some((f) => f.id === 'poulet_blanc_cuit')).toBe(true);
    expect(searchFoods(INITIAL_FOODS, 'tmer').some((f) => f.id === 'dattes_medjool')).toBe(true);
  });
});

describe('portions & macro calculations', () => {
  it('resolves khobz portion accurately', () => {
    const khobz = foodMap.get('khobz_blanc')!;
    expect(resolveGrams(khobz, 'khobz', 2)).toBe(120);
  });

  it('keeps missing nutritional data as null / à vérifier', () => {
    const msemen = foodMap.get('msemen')!;
    const res = computeMacrosForGrams(msemen, 100);
    expect(res.calories).toBeNull();
    expect(res.needsVerification).toBe(true);
  });

  it('computes egg macros accurately', () => {
    const egg = foodMap.get('oeuf_dur')!;
    const res = computeMacrosForGrams(egg, 110); // ~2 eggs
    expect(res.calories).toBe(147);
    expect(res.proteinG).toBeCloseTo(14.9, 1);
    expect(res.needsVerification).toBe(false);
  });
});

describe('computeRecipeNutrition', () => {
  it('computes tajine from its verified Ciqual/USDA ingredients', () => {
    const tajine = INITIAL_RECIPES.find((r) => r.id === 'recipe_tajine_poulet')!;
    const res = computeRecipeNutrition(tajine, foodMap);
    expect(res.missingIngredients).toEqual([]);
    expect(res.total.needsVerification).toBe(false);
    expect(res.perServing.calories!).toBeGreaterThan(300);
    expect(res.perServing.proteinG!).toBeGreaterThan(35);
  });

  it('flags missing ingredients honestly when a recipe uses an unverified food', () => {
    const customRecipe = {
      id: 'test',
      nameFr: 'Test',
      servings: 1,
      ingredients: [
        { foodId: 'oeuf_dur', nameFr: 'Œuf', grams: 55 },
        { foodId: 'msemen', nameFr: 'Msemen', grams: 100 },
      ],
      updatedAt: '2026-12-27T00:00:00.000Z',
    };
    const res = computeRecipeNutrition(customRecipe, foodMap);
    expect(res.missingIngredients).toEqual(['Msemen']);
    expect(res.perServing.needsVerification).toBe(true);
  });
});

describe('sumMealEntries', () => {
  it('sums entries and detects unverified items', () => {
    const entries: MealEntry[] = [
      {
        date: '2026-12-27',
        mealType: 'breakfast',
        foodId: 'oeuf_dur',
        foodName: 'Œuf dur',
        unit: 'piece',
        quantity: 2,
        grams: 110,
        calories: 147,
        proteinG: 14.9,
        carbsG: 0.7,
        fatG: 9.1,
        needsVerification: false,
        createdAt: '',
      },
      {
        date: '2026-12-27',
        mealType: 'breakfast',
        foodId: 'msemen',
        foodName: 'Msemen',
        unit: 'piece',
        quantity: 1,
        grams: 100,
        calories: null,
        proteinG: null,
        carbsG: null,
        fatG: null,
        needsVerification: true,
        createdAt: '',
      },
    ];
    const sum = sumMealEntries(entries);
    expect(sum.calories).toBe(147);
    expect(sum.hasUnverified).toBe(true);
  });
});
