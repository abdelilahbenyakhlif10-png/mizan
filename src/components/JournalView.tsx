import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  Copy,
  Droplets,
  Minus,
  Plus,
  ScanBarcode,
  Star,
  Trash2,
} from 'lucide-react';
import { db } from '../db/database';
import {
  computeMacrosForGrams,
  MEAL_TYPE_LABELS,
  recipeToVirtualFood,
  sumMealEntries,
  UNIT_LABELS,
} from '../lib/foodMath';
import { formatDateFr, getTodayISO, shiftDateISO } from '../lib/nutrition';
import { AddFoodModal, CustomFoodModal, RecipeEditorModal } from './FoodModals';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import type {
  FavoriteMeal,
  FoodItem,
  MealEntry,
  MealType,
  NutritionTargets,
  PortionUnit,
  Recipe,
  UserProfile,
} from '../types';

const MEAL_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

interface JournalViewProps {
  profile: UserProfile;
  targets: NutritionTargets;
}

export const JournalView: React.FC<JournalViewProps> = ({
  profile,
  targets,
}) => {
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const yesterdayISO = shiftDateISO(selectedDate, -1);

  const [addModalMeal, setAddModalMeal] = useState<MealType | null>(null);
  const [scannerMeal, setScannerMeal] = useState<MealType | null>(null);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const [creatingFood, setCreatingFood] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [showFavoritesFor, setShowFavoritesFor] = useState<MealType | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const baseFoods = useLiveQuery(() => db.foods.toArray(), []) ?? [];
  const recipes = useLiveQuery(() => db.recipes.toArray(), []) ?? [];
  const entries =
    useLiveQuery(
      () => db.mealEntries.where('date').equals(selectedDate).toArray(),
      [selectedDate]
    ) ?? [];
  const yesterdayEntries =
    useLiveQuery(
      () => db.mealEntries.where('date').equals(yesterdayISO).toArray(),
      [yesterdayISO]
    ) ?? [];
  const favorites = useLiveQuery(() => db.favoriteMeals.toArray(), []) ?? [];
  const waterLog = useLiveQuery(() => db.waterLogs.get(selectedDate), [selectedDate]);
  const waterMl = waterLog?.ml ?? 0;

  const foodMap = useMemo(() => new Map(baseFoods.map((f) => [f.id, f])), [baseFoods]);

  const allFoods = useMemo(() => {
    const virtualRecipes = recipes.map((r) => recipeToVirtualFood(r, foodMap));
    return [...virtualRecipes, ...baseFoods];
  }, [baseFoods, recipes, foodMap]);

  const totals = useMemo(() => sumMealEntries(entries), [entries]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleAddEntry = async (
    mealType: MealType,
    food: FoodItem,
    unit: PortionUnit,
    quantity: number,
    grams: number
  ) => {
    const macros = computeMacrosForGrams(food, grams);
    await db.mealEntries.add({
      date: selectedDate,
      mealType,
      foodId: food.id,
      foodName: food.nameFr,
      unit,
      quantity,
      grams,
      calories: macros.calories,
      proteinG: macros.proteinG,
      carbsG: macros.carbsG,
      fatG: macros.fatG,
      needsVerification: macros.needsVerification,
      createdAt: new Date().toISOString(),
    });
    showToast(`${food.nameFr} ajouté`);
  };

  const handleCopyMealFromYesterday = async (mealType: MealType) => {
    const items = yesterdayEntries.filter((e) => e.mealType === mealType);
    if (items.length === 0) {
      showToast('Aucun aliment hier pour ce repas.');
      return;
    }
    await db.mealEntries.bulkAdd(
      items.map(({ id: _id, ...rest }) => ({
        ...rest,
        date: selectedDate,
        createdAt: new Date().toISOString(),
      }))
    );
    showToast(`${items.length} aliment(s) copié(s) depuis hier`);
  };

  const handleSaveAsFavorite = async (mealType: MealType, mealEntries: MealEntry[]) => {
    if (mealEntries.length === 0) return;
    const label = `${MEAL_TYPE_LABELS[mealType]} (${mealEntries
      .slice(0, 2)
      .map((e) => e.foodName.split(' (')[0])
      .join(' + ')})`;
    await db.favoriteMeals.add({
      name: label,
      mealType,
      items: mealEntries.map((e) => ({
        foodId: e.foodId,
        foodName: e.foodName,
        unit: e.unit,
        quantity: e.quantity,
        grams: e.grams,
      })),
      createdAt: new Date().toISOString(),
    });
    showToast('Repas enregistré dans les favoris');
  };

  const handleApplyFavorite = async (fav: FavoriteMeal, targetMealType: MealType) => {
    const allMap = new Map(allFoods.map((f) => [f.id, f]));
    const newEntries: MealEntry[] = fav.items.map((item) => {
      const food = allMap.get(item.foodId);
      const macros = food
        ? computeMacrosForGrams(food, item.grams)
        : { calories: null, proteinG: null, carbsG: null, fatG: null, needsVerification: true };
      return {
        date: selectedDate,
        mealType: targetMealType,
        foodId: item.foodId,
        foodName: food?.nameFr ?? item.foodName,
        unit: item.unit,
        quantity: item.quantity,
        grams: item.grams,
        calories: macros.calories,
        proteinG: macros.proteinG,
        carbsG: macros.carbsG,
        fatG: macros.fatG,
        needsVerification: macros.needsVerification,
        createdAt: new Date().toISOString(),
      };
    });
    await db.mealEntries.bulkAdd(newEntries);
    setShowFavoritesFor(null);
    showToast(`Favori « ${fav.name} » ajouté`);
  };

  const adjustWater = async (deltaMl: number) => {
    const next = Math.max(0, waterMl + deltaMl);
    await db.waterLogs.put({
      date: selectedDate,
      ml: next,
      updatedAt: new Date().toISOString(),
    });
  };

  const calPct = Math.min(100, Math.round((totals.calories / targets.targetCalories) * 100));
  const waterPct = Math.min(100, Math.round((waterMl / profile.waterGoalMl) * 100));
  const remainingCal = targets.targetCalories - totals.calories;

  return (
    <div className="space-y-5">
      {/* Header & Date Selector */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Journal</h1>
        <div className="flex items-center gap-1.5 bg-[var(--surface)] border border-[var(--border)] rounded-xl p-1">
          <button
            type="button"
            aria-label="Jour précédent"
            onClick={() => setSelectedDate(shiftDateISO(selectedDate, -1))}
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold px-2 min-w-[100px] text-center">
            {formatDateFr(selectedDate)}
          </span>
          <button
            type="button"
            aria-label="Jour suivant"
            onClick={() => setSelectedDate(shiftDateISO(selectedDate, 1))}
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {toast && (
        <div className="fixed top-16 md:top-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-[var(--ink)] text-[var(--bg)] text-xs font-semibold shadow-lg">
          {toast}
        </div>
      )}

      {/* Daily Summary Card */}
      <section className="card p-5 space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[var(--ink-soft)] uppercase tracking-wider">
              Consommé / Objectif
            </div>
            <div className="flex items-baseline gap-1.5 mt-0.5 tabular-nums">
              <span className="text-3xl font-extrabold text-[var(--accent)]">
                {totals.calories}
              </span>
              <span className="text-sm font-semibold text-[var(--ink-soft)]">
                / {targets.targetCalories} kcal
              </span>
            </div>
          </div>
          <div className="text-right text-xs tabular-nums">
            <div className="text-[var(--ink-soft)]">
              {remainingCal >= 0 ? 'Restant' : 'Au-dessus'}
            </div>
            <div
              className={`text-sm font-bold ${
                remainingCal >= 0 ? 'text-[var(--ink)]' : 'text-[var(--warning)]'
              }`}
            >
              {Math.abs(remainingCal)} kcal
            </div>
          </div>
        </div>

        <div className="h-2.5 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${calPct}%`,
              backgroundColor: remainingCal < 0 ? 'var(--warning)' : 'var(--accent)',
            }}
          />
        </div>

        <div className="grid grid-cols-3 gap-3 text-xs tabular-nums">
          <MacroBar label="Protéines" value={totals.proteinG} target={targets.proteinG} color="var(--protein)" />
          <MacroBar label="Glucides" value={totals.carbsG} target={targets.carbsG} color="var(--carbs)" />
          <MacroBar label="Lipides" value={totals.fatG} target={targets.fatG} color="var(--fat)" />
        </div>

        {totals.hasUnverified && (
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--warning)] bg-[var(--warning-soft)] rounded-xl px-3 py-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              Un ou plusieurs aliments ajoutés sont marqués « à vérifier » et ne sont pas encore
              totalisés.
            </span>
          </div>
        )}
      </section>

      {/* Water Tracker */}
      <section className="card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Droplets className="w-4 h-4 text-[var(--water)]" />
            <span className="text-sm font-bold">Eau</span>
            <span className="text-xs text-[var(--ink-soft)] tabular-nums">
              {(waterMl / 1000).toFixed(2).replace('.', ',')} /{' '}
              {(profile.waterGoalMl / 1000).toFixed(1).replace('.', ',')} L
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => adjustWater(-250)}
              aria-label="Retirer 250 ml"
              className="w-9 h-9 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] flex items-center justify-center cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => adjustWater(250)}
              className="px-3 h-9 rounded-xl bg-[var(--water-soft)] text-[var(--water)] text-xs font-bold cursor-pointer"
            >
              +250 ml
            </button>
            <button
              type="button"
              onClick={() => adjustWater(500)}
              className="px-3 h-9 rounded-xl bg-[var(--water)] text-white text-xs font-bold cursor-pointer"
            >
              +500 ml
            </button>
          </div>
        </div>
        <div className="h-2 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${waterPct}%`, backgroundColor: 'var(--water)' }}
          />
        </div>
      </section>

      {/* Meal Sections */}
      <div className="space-y-4">
        {MEAL_ORDER.map((mealType) => {
          const mealEntries = entries.filter((e) => e.mealType === mealType);
          const mealSum = sumMealEntries(mealEntries);
          const hasYesterday = yesterdayEntries.some((e) => e.mealType === mealType);

          return (
            <section key={mealType} className="card overflow-hidden">
              <div className="px-4 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold">{MEAL_TYPE_LABELS[mealType]}</h2>
                  <p className="text-[11px] text-[var(--ink-soft)] tabular-nums">
                    {mealSum.calories} kcal · {mealSum.proteinG}g P · {mealSum.carbsG}g G ·{' '}
                    {mealSum.fatG}g L
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {hasYesterday && (
                    <button
                      type="button"
                      onClick={() => handleCopyMealFromYesterday(mealType)}
                      title="Copier ce repas d'hier"
                      className="w-9 h-9 rounded-xl border border-[var(--border)] flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  )}
                  {favorites.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowFavoritesFor(mealType)}
                      title="Ajouter un favori"
                      className="w-9 h-9 rounded-xl border border-[var(--border)] flex items-center justify-center text-[var(--carbs)] hover:bg-[var(--carbs-soft)] cursor-pointer"
                    >
                      <Star className="w-4 h-4" />
                    </button>
                  )}
                  {mealEntries.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleSaveAsFavorite(mealType, mealEntries)}
                      title="Sauvegarder en favori"
                      className="w-9 h-9 rounded-xl border border-[var(--border)] flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
                    >
                      <BookmarkPlus className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setScannerMeal(mealType)}
                    title="Scanner un code-barres"
                    className="w-9 h-9 rounded-xl border border-[var(--border)] flex items-center justify-center text-[var(--accent)] hover:bg-[var(--accent-soft)] cursor-pointer"
                  >
                    <ScanBarcode className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddModalMeal(mealType)}
                    className="h-9 px-3 rounded-xl bg-[var(--accent)] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Ajouter
                  </button>
                </div>
              </div>

              {mealEntries.length === 0 ? (
                <div className="px-4 py-4 text-xs text-[var(--ink-soft)]">
                  Aucun aliment enregistré.
                </div>
              ) : (
                <div className="divide-y divide-[var(--border)]">
                  {mealEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate flex items-center gap-1.5">
                          <span>{entry.foodName}</span>
                          {entry.needsVerification && (
                            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-[var(--warning-soft)] text-[var(--warning)]">
                              À vérifier
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[var(--ink-soft)] tabular-nums">
                          {entry.unit === 'g'
                            ? `${entry.grams} g`
                            : `${entry.quantity} × ${UNIT_LABELS[entry.unit]} (${entry.grams} g)`}
                          {entry.proteinG !== null &&
                            ` · ${entry.proteinG}g P · ${entry.carbsG}g G · ${entry.fatG}g L`}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-bold tabular-nums">
                          {entry.calories !== null ? `${entry.calories} kcal` : '—'}
                        </span>
                        <button
                          type="button"
                          aria-label="Supprimer"
                          onClick={() => entry.id && db.mealEntries.delete(entry.id)}
                          className="p-2 text-[var(--ink-soft)] hover:text-[var(--danger)] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Add Food Modal */}
      {addModalMeal && (
        <AddFoodModal
          mealType={addModalMeal}
          foods={allFoods}
          recipes={recipes}
          onClose={() => setAddModalMeal(null)}
          onAddEntry={(food, unit, qty, grams) =>
            handleAddEntry(addModalMeal, food, unit, qty, grams)
          }
          onCreateCustomFood={() => {
            setCreatingFood(true);
            setEditingFood(null);
          }}
          onEditFood={(food) => setEditingFood(food)}
          onEditRecipe={(recipe) => setEditingRecipe(recipe)}
          onOpenScanner={() => {
            const mt = addModalMeal;
            setAddModalMeal(null);
            setScannerMeal(mt);
          }}
        />
      )}

      {/* Custom / Edit Food Modal */}
      {(creatingFood || editingFood) && (
        <CustomFoodModal
          existing={editingFood}
          onClose={() => {
            setCreatingFood(false);
            setEditingFood(null);
          }}
          onSave={async (food) => {
            await db.foods.put(food);
            showToast(`${food.nameFr} enregistré`);
          }}
        />
      )}

      {/* Recipe Editor Modal */}
      {editingRecipe && (
        <RecipeEditorModal
          recipe={editingRecipe}
          foods={baseFoods}
          onClose={() => setEditingRecipe(null)}
          onSave={async (next) => {
            await db.recipes.put(next);
            showToast(`Recette « ${next.nameFr} » mise à jour`);
          }}
        />
      )}

      {/* Barcode Scanner Modal */}
      {scannerMeal && (
        <BarcodeScannerModal
          mealType={scannerMeal}
          onClose={() => setScannerMeal(null)}
          onAddScannedFood={(food, grams) =>
            handleAddEntry(scannerMeal, food, 'g', grams, grams)
          }
        />
      )}

      {/* Favorites Picker Modal */}
      {showFavoritesFor && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end md:items-center justify-center p-0 md:p-4">
          <div className="w-full md:max-w-md max-h-[80vh] bg-[var(--surface)] rounded-t-3xl md:rounded-3xl overflow-hidden flex flex-col border border-[var(--border)]">
            <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
              <h2 className="text-lg font-bold">
                Favoris · {MEAL_TYPE_LABELS[showFavoritesFor]}
              </h2>
              <button
                type="button"
                onClick={() => setShowFavoritesFor(null)}
                className="text-sm font-semibold text-[var(--ink-muted)] cursor-pointer"
              >
                Fermer
              </button>
            </div>
            <div className="divide-y divide-[var(--border)] overflow-y-auto safe-pb">
              {favorites.map((fav) => (
                <div key={fav.id} className="px-5 py-3.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleApplyFavorite(fav, showFavoritesFor)}
                    className="flex-1 text-left cursor-pointer"
                  >
                    <div className="text-sm font-semibold">{fav.name}</div>
                    <div className="text-xs text-[var(--ink-soft)]">
                      {fav.items.length} aliment(s)
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label="Supprimer le favori"
                    onClick={() => fav.id && db.favoriteMeals.delete(fav.id)}
                    className="p-2 text-[var(--ink-soft)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const MacroBar: React.FC<{
  label: string;
  value: number;
  target: number;
  color: string;
}> = ({ label, value, target, color }) => {
  const pct = Math.min(100, target > 0 ? Math.round((value / target) * 100) : 0);
  return (
    <div className="space-y-1">
      <div className="flex justify-between">
        <span className="font-semibold text-[var(--ink-muted)]">{label}</span>
        <span className="font-bold">
          {Math.round(value)}/{target}g
        </span>
      </div>
      <div className="h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
};
