import type { FoodItem, MealEntry, MealType, PortionUnit, Recipe } from '../types';

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: 'Petit-déjeuner',
  lunch: 'Déjeuner',
  dinner: 'Dîner',
  snack: 'Collation',
};

export const UNIT_LABELS: Record<PortionUnit, string> = {
  g: 'g',
  verre: 'verre',
  cuillere_soupe: 'c. à s.',
  cuillere_cafe: 'c. à c.',
  khobz: '1/4 khobz',
  bol: 'bol',
  piece: 'portion',
};

/**
 * Normalizes French and Darija/Arabizi text so search is accent-insensitive
 * and tolerant to common transliteration variations.
 */
export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // strip accents
    .replace(/œ/g, 'oe')
    .replace(/7/g, 'h')
    .replace(/3/g, 'a')
    .replace(/9/g, 'q')
    .replace(/['’\-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function searchFoods(foods: FoodItem[], query: string): FoodItem[] {
  const q = normalizeSearchText(query);
  if (!q) return foods;

  const tokens = q.split(' ').filter(Boolean);
  return foods.filter((food) => {
    const haystack = normalizeSearchText(
      [food.nameFr, ...(food.nameDarija ?? []), food.barcode ?? '', food.sourceRef ?? ''].join(' ')
    );
    return tokens.every((tok) => haystack.includes(tok));
  });
}

export function resolveGrams(food: FoodItem, unit: PortionUnit, quantity: number): number {
  if (!Number.isFinite(quantity) || quantity <= 0) return 0;
  if (unit === 'g') return Math.round(quantity * 10) / 10;
  const preset = food.portions.find((p) => p.unit === unit);
  const perUnit = preset ? preset.grams : 100;
  return Math.round(quantity * perUnit * 10) / 10;
}

export interface ComputedMacros {
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  needsVerification: boolean;
}

export function computeMacrosForGrams(food: FoodItem, grams: number): ComputedMacros {
  if (
    food.caloriesPer100g === null ||
    food.proteinPer100g === null ||
    food.carbsPer100g === null ||
    food.fatPer100g === null
  ) {
    return {
      calories: null,
      proteinG: null,
      carbsG: null,
      fatG: null,
      needsVerification: true,
    };
  }
  const factor = Math.max(0, grams) / 100;
  return {
    calories: Math.round(food.caloriesPer100g * factor),
    proteinG: Math.round(food.proteinPer100g * factor * 10) / 10,
    carbsG: Math.round(food.carbsPer100g * factor * 10) / 10,
    fatG: Math.round(food.fatPer100g * factor * 10) / 10,
    needsVerification: food.needsVerification,
  };
}

/**
 * Computes total and per-serving nutritional values of a recipe strictly from its ingredients.
 * If ANY ingredient has missing ("à vérifier") data, the recipe carries `needsVerification: true`.
 */
export function computeRecipeNutrition(
  recipe: Recipe,
  foodMap: Map<string, FoodItem>
): {
  totalGrams: number;
  gramsPerServing: number;
  total: ComputedMacros;
  perServing: ComputedMacros;
  per100g: ComputedMacros;
  missingIngredients: string[];
} {
  let totalGrams = 0;
  let cal = 0;
  let prot = 0;
  let carbs = 0;
  let fat = 0;
  const missingIngredients: string[] = [];

  for (const ing of recipe.ingredients) {
    const food = foodMap.get(ing.foodId);
    totalGrams += ing.grams;
    if (
      !food ||
      food.caloriesPer100g === null ||
      food.proteinPer100g === null ||
      food.carbsPer100g === null ||
      food.fatPer100g === null
    ) {
      missingIngredients.push(ing.nameFr);
      continue;
    }
    const f = ing.grams / 100;
    cal += food.caloriesPer100g * f;
    prot += food.proteinPer100g * f;
    carbs += food.carbsPer100g * f;
    fat += food.fatPer100g * f;
  }

  const servings = Math.max(1, recipe.servings || 1);
  const needsVerification = missingIngredients.length > 0;
  const gramsPerServing = Math.round(totalGrams / servings);
  const per100Factor = totalGrams > 0 ? 100 / totalGrams : 0;

  return {
    totalGrams: Math.round(totalGrams),
    gramsPerServing,
    missingIngredients,
    total: {
      calories: Math.round(cal),
      proteinG: Math.round(prot * 10) / 10,
      carbsG: Math.round(carbs * 10) / 10,
      fatG: Math.round(fat * 10) / 10,
      needsVerification,
    },
    perServing: {
      calories: Math.round(cal / servings),
      proteinG: Math.round((prot / servings) * 10) / 10,
      carbsG: Math.round((carbs / servings) * 10) / 10,
      fatG: Math.round((fat / servings) * 10) / 10,
      needsVerification,
    },
    per100g: {
      calories: Math.round(cal * per100Factor),
      proteinG: Math.round(prot * per100Factor * 10) / 10,
      carbsG: Math.round(carbs * per100Factor * 10) / 10,
      fatG: Math.round(fat * per100Factor * 10) / 10,
      needsVerification,
    },
  };
}

export function sumMealEntries(entries: MealEntry[]): {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  hasUnverified: boolean;
} {
  let calories = 0;
  let proteinG = 0;
  let carbsG = 0;
  let fatG = 0;
  let hasUnverified = false;

  for (const e of entries) {
    if (e.needsVerification || e.calories === null) {
      hasUnverified = true;
    }
    calories += e.calories ?? 0;
    proteinG += e.proteinG ?? 0;
    carbsG += e.carbsG ?? 0;
    fatG += e.fatG ?? 0;
  }

  return {
    calories: Math.round(calories),
    proteinG: Math.round(proteinG * 10) / 10,
    carbsG: Math.round(carbsG * 10) / 10,
    fatG: Math.round(fatG * 10) / 10,
    hasUnverified,
  };
}

export function recipeToVirtualFood(recipe: Recipe, foodMap: Map<string, FoodItem>): FoodItem {
  const calc = computeRecipeNutrition(recipe, foodMap);
  return {
    id: `recipe_food_${recipe.id}`,
    nameFr: recipe.nameFr,
    nameDarija: recipe.nameDarija,
    category: 'plats_marocains',
    caloriesPer100g: calc.per100g.calories,
    proteinPer100g: calc.per100g.proteinG,
    carbsPer100g: calc.per100g.carbsG,
    fatPer100g: calc.per100g.fatG,
    source: 'recipe',
    sourceRef: `Recette calculée (${recipe.ingredients.length} ingrédients · ${recipe.servings} part${recipe.servings > 1 ? 's' : ''})`,
    needsVerification: calc.perServing.needsVerification,
    verificationNote:
      calc.missingIngredients.length > 0
        ? `Ingrédients à vérifier : ${calc.missingIngredients.join(', ')}`
        : undefined,
    portions: [
      { unit: 'piece', label: `1 part (~${calc.gramsPerServing} g)`, grams: calc.gramsPerServing || 100 },
      { unit: 'bol', label: '1 bol (~300 g)', grams: 300 },
      { unit: 'g', label: 'Grammes (g)', grams: 1 },
    ],
    isRecipe: true,
    recipeId: recipe.id,
    createdAt: recipe.updatedAt,
  };
}
