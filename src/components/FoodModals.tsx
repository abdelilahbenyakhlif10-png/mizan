import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ChefHat,
  Edit3,
  Plus,
  ScanBarcode,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  computeMacrosForGrams,
  computeRecipeNutrition,
  MEAL_TYPE_LABELS,
  resolveGrams,
  searchFoods,
} from '../lib/foodMath';
import type {
  FoodItem,
  MealType,
  PortionUnit,
  Recipe,
  RecipeIngredient,
} from '../types';

export const SourceBadge: React.FC<{ food: FoodItem }> = ({ food }) => {
  if (food.needsVerification) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--warning-soft)] text-[var(--warning)]">
        <AlertCircle className="w-3 h-3" />
        À vérifier
      </span>
    );
  }
  const map: Record<FoodItem['source'], { label: string; cls: string }> = {
    ciqual: { label: 'Ciqual', cls: 'bg-[var(--accent-soft)] text-[var(--accent)]' },
    usda: { label: 'USDA', cls: 'bg-[var(--water-soft)] text-[var(--water)]' },
    openfoodfacts: { label: 'OFF', cls: 'bg-[var(--fat-soft)] text-[var(--fat)]' },
    recipe: { label: 'Recette', cls: 'bg-[var(--carbs-soft)] text-[var(--carbs)]' },
    custom: { label: 'Perso', cls: 'bg-[var(--surface-muted)] text-[var(--ink-muted)]' },
  };
  const info = map[food.source];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${info.cls}`}>
      {info.label}
    </span>
  );
};

interface AddFoodModalProps {
  mealType: MealType;
  foods: FoodItem[];
  recipes: Recipe[];
  onClose: () => void;
  onAddEntry: (food: FoodItem, unit: PortionUnit, quantity: number, grams: number) => Promise<void>;
  onCreateCustomFood: () => void;
  onEditFood: (food: FoodItem) => void;
  onEditRecipe: (recipe: Recipe) => void;
  onOpenScanner?: () => void;
}

export const AddFoodModal: React.FC<AddFoodModalProps> = ({
  mealType,
  foods,
  onClose,
  onAddEntry,
  onCreateCustomFood,
  onEditFood,
  onEditRecipe,
  onOpenScanner,
  recipes,
}) => {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<FoodItem | null>(null);
  const [unit, setUnit] = useState<PortionUnit>('g');
  const [quantity, setQuantity] = useState<number>(100);
  const [filterMode, setFilterMode] = useState<'all' | 'recipes' | 'unverified'>('all');

  const filtered = useMemo(() => {
    let list = searchFoods(foods, query);
    if (filterMode === 'recipes') list = list.filter((f) => f.isRecipe);
    if (filterMode === 'unverified') list = list.filter((f) => f.needsVerification);
    return list;
  }, [foods, query, filterMode]);

  const handleSelectFood = (food: FoodItem) => {
    setSelected(food);
    const defaultPreset = food.portions.find((p) => p.unit !== 'g') ?? food.portions[0];
    if (defaultPreset && defaultPreset.unit !== 'g') {
      setUnit(defaultPreset.unit);
      setQuantity(1);
    } else {
      setUnit('g');
      setQuantity(100);
    }
  };

  const resolvedGrams = selected ? resolveGrams(selected, unit, quantity) : 0;
  const preview = selected ? computeMacrosForGrams(selected, resolvedGrams) : null;

  const handleConfirm = async () => {
    if (!selected || resolvedGrams <= 0) return;
    await onAddEntry(selected, unit, quantity, resolvedGrams);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-end md:items-center justify-center p-0 md:p-4">
      <div className="w-full md:max-w-lg max-h-[92vh] bg-[var(--surface)] rounded-t-3xl md:rounded-3xl flex flex-col overflow-hidden border border-[var(--border)]">
        {/* Header */}
        <div className="px-5 pt-4 pb-3 border-b border-[var(--border)] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">Ajouter · {MEAL_TYPE_LABELS[mealType]}</h2>
            <p className="text-xs text-[var(--ink-soft)]">
              Recherche en français ou en darija (ex. khobz, 3des, djaj, tmer)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-10 h-10 rounded-full flex items-center justify-center bg-[var(--surface-muted)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {selected ? (
          <div className="p-5 space-y-4 overflow-y-auto safe-pb">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="text-xs font-semibold text-[var(--accent)] cursor-pointer"
            >
              ← Choisir un autre aliment
            </button>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-bold">{selected.nameFr}</h3>
                <SourceBadge food={selected} />
              </div>
              {selected.sourceRef && (
                <p className="text-xs text-[var(--ink-soft)]">Source : {selected.sourceRef}</p>
              )}
              {selected.verificationNote && (
                <div className="rounded-xl p-3 text-xs bg-[var(--warning-soft)] text-[var(--warning)]">
                  {selected.verificationNote}
                </div>
              )}
            </div>

            {/* Portion & Quantity */}
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-[var(--ink-muted)]">
                Unité / portion
              </label>
              <div className="flex flex-wrap gap-2">
                {selected.portions.map((preset) => (
                  <button
                    key={preset.unit}
                    type="button"
                    onClick={() => {
                      setUnit(preset.unit);
                      setQuantity(preset.unit === 'g' ? 100 : 1);
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                      unit === preset.unit
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 items-end pt-1">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                    Quantité
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step={unit === 'g' ? 5 : 0.5}
                    min={0.1}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="input-field tabular-nums"
                  />
                </div>
                <div className="rounded-xl bg-[var(--surface-muted)] px-4 py-3 text-sm font-semibold tabular-nums">
                  = {resolvedGrams} g
                </div>
              </div>
            </div>

            {/* Macro Preview */}
            {preview && (
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-xl p-2.5 bg-[var(--surface-muted)]">
                  <div className="text-[10px] font-semibold text-[var(--ink-soft)]">kcal</div>
                  <div className="text-base font-bold tabular-nums">
                    {preview.calories ?? '—'}
                  </div>
                </div>
                <div className="rounded-xl p-2.5 bg-[var(--protein-soft)]">
                  <div className="text-[10px] font-semibold text-[var(--protein)]">Prot.</div>
                  <div className="text-base font-bold tabular-nums">
                    {preview.proteinG !== null ? `${preview.proteinG}g` : '—'}
                  </div>
                </div>
                <div className="rounded-xl p-2.5 bg-[var(--carbs-soft)]">
                  <div className="text-[10px] font-semibold text-[var(--carbs)]">Gluc.</div>
                  <div className="text-base font-bold tabular-nums">
                    {preview.carbsG !== null ? `${preview.carbsG}g` : '—'}
                  </div>
                </div>
                <div className="rounded-xl p-2.5 bg-[var(--fat-soft)]">
                  <div className="text-[10px] font-semibold text-[var(--fat)]">Lip.</div>
                  <div className="text-base font-bold tabular-nums">
                    {preview.fatG !== null ? `${preview.fatG}g` : '—'}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {selected.isRecipe && selected.recipeId && (
                <button
                  type="button"
                  onClick={() => {
                    const rec = recipes.find((r) => r.id === selected.recipeId);
                    if (rec) onEditRecipe(rec);
                  }}
                  className="btn-secondary flex-1 flex items-center justify-center gap-2 text-xs px-3 cursor-pointer"
                >
                  <ChefHat className="w-4 h-4" />
                  Modifier la recette
                </button>
              )}
              {!selected.isRecipe && (
                <button
                  type="button"
                  onClick={() => onEditFood(selected)}
                  className="btn-secondary flex-1 flex items-center justify-center gap-2 text-xs px-3 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                  Modifier / vérifier les valeurs
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleConfirm}
              disabled={resolvedGrams <= 0}
              className="btn-primary w-full cursor-pointer"
            >
              Ajouter au {MEAL_TYPE_LABELS[mealType].toLowerCase()}
            </button>
          </div>
        ) : (
          <>
            {/* Search & Action Bar */}
            <div className="p-4 space-y-3 border-b border-[var(--border)]">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[var(--ink-soft)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Rechercher (ex. lentilles, 3des, tajine...)"
                    className="input-field pl-10"
                    autoFocus
                  />
                </div>
                {onOpenScanner && (
                  <button
                    type="button"
                    onClick={onOpenScanner}
                    aria-label="Scanner un code-barres"
                    className="w-12 h-[46px] shrink-0 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center border border-[var(--accent)]/25 cursor-pointer"
                  >
                    <ScanBarcode className="w-5 h-5" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'Tous' },
                      { id: 'recipes', label: 'Plats' },
                      { id: 'unverified', label: 'À vérifier' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilterMode(f.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                        filterMode === f.id
                          ? 'bg-[var(--accent)] text-white'
                          : 'bg-[var(--surface-muted)] text-[var(--ink-muted)]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onCreateCustomFood}
                  className="text-xs font-bold text-[var(--accent)] flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Créer un aliment
                </button>
              </div>
            </div>

            {/* Results List */}
            <div className="flex-1 overflow-y-auto divide-y divide-[var(--border)] safe-pb">
              {filtered.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <p className="text-sm text-[var(--ink-muted)]">
                    Aucun aliment trouvé pour « {query} ».
                  </p>
                  <button
                    type="button"
                    onClick={onCreateCustomFood}
                    className="btn-secondary px-4 text-sm cursor-pointer"
                  >
                    Ajouter mon propre aliment
                  </button>
                </div>
              ) : (
                filtered.map((food) => (
                  <button
                    key={food.id}
                    type="button"
                    onClick={() => handleSelectFood(food)}
                    className="w-full px-5 py-3.5 text-left hover:bg-[var(--surface-muted)] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold truncate">{food.nameFr}</span>
                        <SourceBadge food={food} />
                      </div>
                      {food.nameDarija && food.nameDarija.length > 0 && (
                        <div className="text-[11px] text-[var(--ink-soft)] truncate mt-0.5">
                          {food.nameDarija.slice(0, 3).join(' · ')}
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-sm font-bold">
                        {food.caloriesPer100g !== null ? `${food.caloriesPer100g} kcal` : 'À vérifier'}
                      </div>
                      <div className="text-[10px] text-[var(--ink-soft)]">/ 100 g</div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

interface CustomFoodModalProps {
  existing?: FoodItem | null;
  onClose: () => void;
  onSave: (food: FoodItem) => Promise<void>;
}

export const CustomFoodModal: React.FC<CustomFoodModalProps> = ({
  existing,
  onClose,
  onSave,
}) => {
  const [nameFr, setNameFr] = useState(existing?.nameFr ?? '');
  const [darijaStr, setDarijaStr] = useState((existing?.nameDarija ?? []).join(', '));
  const [calories, setCalories] = useState<string>(
    existing?.caloriesPer100g !== null && existing?.caloriesPer100g !== undefined
      ? String(existing.caloriesPer100g)
      : ''
  );
  const [protein, setProtein] = useState<string>(
    existing?.proteinPer100g !== null && existing?.proteinPer100g !== undefined
      ? String(existing.proteinPer100g)
      : ''
  );
  const [carbs, setCarbs] = useState<string>(
    existing?.carbsPer100g !== null && existing?.carbsPer100g !== undefined
      ? String(existing.carbsPer100g)
      : ''
  );
  const [fat, setFat] = useState<string>(
    existing?.fatPer100g !== null && existing?.fatPer100g !== undefined
      ? String(existing.fatPer100g)
      : ''
  );
  const [portionLabel, setPortionLabel] = useState('1 portion');
  const [portionGrams, setPortionGrams] = useState<string>('100');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameFr.trim()) return;
    const parseNum = (v: string) => (v.trim() === '' ? null : Math.max(0, Number(v)));
    const cal = parseNum(calories);
    const p = parseNum(protein);
    const c = parseNum(carbs);
    const f = parseNum(fat);
    const missing = cal === null || p === null || c === null || f === null;
    const aliases = darijaStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const pGrams = Math.max(1, Number(portionGrams) || 100);
    const next: FoodItem = {
      id: existing?.id ?? `custom_${Date.now()}`,
      nameFr: nameFr.trim(),
      nameDarija: aliases.length ? aliases : undefined,
      category: existing?.category ?? 'autres',
      caloriesPer100g: cal,
      proteinPer100g: p,
      carbsPer100g: c,
      fatPer100g: f,
      source: existing?.source === 'openfoodfacts' ? 'openfoodfacts' : 'custom',
      sourceRef: missing ? 'Saisie incomplète — à vérifier' : 'Saisie personnelle (étiquette)',
      needsVerification: missing,
      verificationNote: missing
        ? 'Complétez les 4 valeurs pour 100 g pour retirer le badge « à vérifier ».'
        : undefined,
      barcode: existing?.barcode,
      portions: existing
        ? existing.portions
        : [
            { unit: 'piece', label: `${portionLabel} (~${pGrams} g)`, grams: pGrams },
            { unit: 'g', label: 'Grammes (g)', grams: 1 },
          ],
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    await onSave(next);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-end md:items-center justify-center p-0 md:p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full md:max-w-md max-h-[92vh] bg-[var(--surface)] rounded-t-3xl md:rounded-3xl flex flex-col overflow-hidden border border-[var(--border)]"
      >
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <h2 className="text-lg font-bold">
            {existing ? 'Modifier / vérifier l’aliment' : 'Nouvel aliment'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-9 h-9 rounded-full bg-[var(--surface-muted)] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5 overflow-y-auto safe-pb">
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
              Nom en français
            </label>
            <input
              type="text"
              required
              className="input-field"
              value={nameFr}
              onChange={(e) => setNameFr(e.target.value)}
              placeholder="Ex. Jben artisanal"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
              Noms en darija / alias (séparés par des virgules)
            </label>
            <input
              type="text"
              className="input-field"
              value={darijaStr}
              onChange={(e) => setDarijaStr(e.target.value)}
              placeholder="Ex. jben, jbna, fromage frais"
            />
          </div>

          <div className="text-xs font-semibold text-[var(--ink-muted)] pt-1">
            Valeurs pour 100 g (laissez vide si inconnu → « à vérifier »)
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--ink-soft)] mb-1">
                Calories (kcal)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                className="input-field tabular-nums"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--protein)] mb-1">
                Protéines (g)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                className="input-field tabular-nums"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--carbs)] mb-1">
                Glucides (g)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                className="input-field tabular-nums"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--fat)] mb-1">
                Lipides (g)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                className="input-field tabular-nums"
                value={fat}
                onChange={(e) => setFat(e.target.value)}
              />
            </div>
          </div>

          {!existing && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--ink-soft)] mb-1">
                  Portion habituelle
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={portionLabel}
                  onChange={(e) => setPortionLabel(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--ink-soft)] mb-1">
                  Poids portion (g)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  className="input-field tabular-nums"
                  value={portionGrams}
                  onChange={(e) => setPortionGrams(e.target.value)}
                />
              </div>
            </div>
          )}

          <button type="submit" className="btn-primary w-full mt-2 cursor-pointer">
            Enregistrer l’aliment
          </button>
        </div>
      </form>
    </div>
  );
};

interface RecipeEditorModalProps {
  recipe: Recipe;
  foods: FoodItem[];
  onClose: () => void;
  onSave: (recipe: Recipe) => Promise<void>;
}

export const RecipeEditorModal: React.FC<RecipeEditorModalProps> = ({
  recipe,
  foods,
  onClose,
  onSave,
}) => {
  const [nameFr, setNameFr] = useState(recipe.nameFr);
  const [servings, setServings] = useState(recipe.servings);
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>(recipe.ingredients);
  const [addSearch, setAddSearch] = useState('');

  const foodMap = useMemo(
    () => new Map<string, FoodItem>(foods.filter((f) => !f.isRecipe).map((f) => [f.id, f])),
    [foods]
  );

  const calc = useMemo(
    () =>
      computeRecipeNutrition(
        { ...recipe, nameFr, servings, ingredients },
        foodMap
      ),
    [recipe, nameFr, servings, ingredients, foodMap]
  );

  const candidateIngredients = useMemo(() => {
    if (!addSearch.trim()) return [];
    return searchFoods(
      foods.filter((f) => !f.isRecipe),
      addSearch
    ).slice(0, 6);
  }, [foods, addSearch]);

  const handleSave = async () => {
    await onSave({
      ...recipe,
      nameFr: nameFr.trim() || recipe.nameFr,
      servings: Math.max(1, servings),
      ingredients,
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-end md:items-center justify-center p-0 md:p-4">
      <div className="w-full md:max-w-lg max-h-[92vh] bg-[var(--surface)] rounded-t-3xl md:rounded-3xl flex flex-col overflow-hidden border border-[var(--border)]">
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-[var(--carbs)]" />
            <h2 className="text-lg font-bold">Modifier la recette</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-9 h-9 rounded-full bg-[var(--surface-muted)] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto safe-pb">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                Nom du plat
              </label>
              <input
                type="text"
                value={nameFr}
                onChange={(e) => setNameFr(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                Parts
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={servings}
                onChange={(e) => setServings(Math.max(1, Number(e.target.value)))}
                className="input-field tabular-nums"
              />
            </div>
          </div>

          <div className="rounded-xl p-3 bg-[var(--surface-muted)] space-y-1.5">
            <div className="text-xs font-semibold text-[var(--ink-soft)]">
              Par part (~{calc.gramsPerServing} g) — calculé depuis les ingrédients :
            </div>
            <div className="flex items-center gap-4 text-sm font-bold tabular-nums">
              <span>{calc.perServing.calories} kcal</span>
              <span className="text-[var(--protein)]">{calc.perServing.proteinG}g P</span>
              <span className="text-[var(--carbs)]">{calc.perServing.carbsG}g G</span>
              <span className="text-[var(--fat)]">{calc.perServing.fatG}g L</span>
            </div>
            {calc.missingIngredients.length > 0 && (
              <div className="text-[11px] text-[var(--warning)] font-medium">
                Ingrédients à vérifier exclus du calcul : {calc.missingIngredients.join(', ')}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-[var(--ink-muted)]">Ingrédients</div>
            {ingredients.map((ing, idx) => (
              <div key={`${ing.foodId}-${idx}`} className="flex items-center gap-2">
                <div className="flex-1 text-sm font-medium truncate">{ing.nameFr}</div>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={ing.grams}
                  onChange={(e) => {
                    const next = [...ingredients];
                    next[idx] = { ...ing, grams: Math.max(0, Number(e.target.value)) };
                    setIngredients(next);
                  }}
                  className="w-24 min-h-[40px] px-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-sm tabular-nums text-right"
                />
                <span className="text-xs text-[var(--ink-soft)] w-4">g</span>
                <button
                  type="button"
                  aria-label="Retirer"
                  onClick={() => setIngredients(ingredients.filter((_, i) => i !== idx))}
                  className="p-2 text-[var(--danger)] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-1">
            <input
              type="text"
              value={addSearch}
              onChange={(e) => setAddSearch(e.target.value)}
              placeholder="+ Ajouter un ingrédient (ex. huile, poulet, tomate)"
              className="input-field text-sm"
            />
            {candidateIngredients.length > 0 && (
              <div className="border border-[var(--border)] rounded-xl divide-y divide-[var(--border)] overflow-hidden">
                {candidateIngredients.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setIngredients([...ingredients, { foodId: f.id, nameFr: f.nameFr, grams: 100 }]);
                      setAddSearch('');
                    }}
                    className="w-full px-3 py-2 text-left text-sm hover:bg-[var(--surface-muted)] flex justify-between cursor-pointer"
                  >
                    <span>{f.nameFr}</span>
                    <span className="text-xs text-[var(--accent)] font-semibold">+ Ajouter</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button type="button" onClick={handleSave} className="btn-primary w-full cursor-pointer">
            Enregistrer la recette
          </button>
        </div>
      </div>
    </div>
  );
};
