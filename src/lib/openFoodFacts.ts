import { db } from '../db/database';
import type { FoodItem } from '../types';

export interface BarcodeLookupResult {
  found: boolean;
  fromCache: boolean;
  food?: FoodItem;
  error?: string;
}

interface OffApiResponse {
  status?: number;
  product?: {
    product_name?: string;
    product_name_fr?: string;
    brands?: string;
    serving_quantity?: number | string;
    nutriments?: {
      'energy-kcal_100g'?: number;
      'energy-kcal'?: number;
      proteins_100g?: number;
      carbohydrates_100g?: number;
      fat_100g?: number;
      fiber_100g?: number;
    };
  };
}

/**
 * Looks up a barcode locally first (offline IndexedDB cache), then queries
 * Open Food Facts API v2 if online. Never invents missing nutritional data.
 */
export async function lookupBarcode(rawCode: string): Promise<BarcodeLookupResult> {
  const code = rawCode.replace(/\D/g, '').trim();
  if (!code || code.length < 8) {
    return {
      found: false,
      fromCache: false,
      error: 'Code-barres invalide (au moins 8 chiffres requis).',
    };
  }

  // 1. Check local cache (works 100% offline)
  const cached = await db.foods.where('barcode').equals(code).first();
  if (cached) {
    return { found: true, fromCache: true, food: cached };
  }

  // 2. Online query to Open Food Facts
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      found: false,
      fromCache: false,
      error:
        'Hors ligne : ce produit n’est pas encore en cache. Connectez-vous à Internet pour le scanner une première fois.',
    };
  }

  try {
    const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_fr,brands,serving_quantity,nutriments`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        // Custom User-Agent per Open Food Facts policy (enforced in native HTTP clients)
        'X-Mizan-Client': 'Mizan/1.0 (https://openfoodfacts.org)',
      },
    });

    if (res.status === 429) {
      return {
        found: false,
        fromCache: false,
        error: 'Trop de requêtes vers Open Food Facts. Patientez quelques secondes.',
      };
    }
    if (!res.ok) {
      return {
        found: false,
        fromCache: false,
        error: `Erreur réseau Open Food Facts (${res.status}).`,
      };
    }

    const data = (await res.json()) as OffApiResponse;
    if (data.status !== 1 || !data.product) {
      return {
        found: false,
        fromCache: false,
        error: `Produit ${code} introuvable dans Open Food Facts. Vous pouvez l’ajouter manuellement.`,
      };
    }

    const p = data.product;
    const n = p.nutriments ?? {};
    const toNum = (v: unknown): number | null => {
      const num = Number(v);
      return Number.isFinite(num) && num >= 0 ? Math.round(num * 10) / 10 : null;
    };

    const cal = toNum(n['energy-kcal_100g'] ?? n['energy-kcal']);
    const prot = toNum(n.proteins_100g);
    const carbs = toNum(n.carbohydrates_100g);
    const fat = toNum(n.fat_100g);
    const fiber = toNum(n.fiber_100g);
    const missing = cal === null || prot === null || carbs === null || fat === null;

    const rawName = (p.product_name_fr || p.product_name || `Produit ${code}`).trim();
    const displayName = p.brands ? `${rawName} (${p.brands.split(',')[0].trim()})` : rawName;
    const servingG = Number(p.serving_quantity);

    const food: FoodItem = {
      id: `off_${code}`,
      nameFr: displayName,
      category: 'autres',
      caloriesPer100g: cal !== null ? Math.round(cal) : null,
      proteinPer100g: prot,
      carbsPer100g: carbs,
      fatPer100g: fat,
      fiberPer100g: fiber,
      source: 'openfoodfacts',
      sourceRef: `Open Food Facts (ODbL) — code ${code}`,
      needsVerification: missing,
      verificationNote: missing
        ? 'Certaines valeurs manquent sur Open Food Facts : vérifiez l’étiquette du produit.'
        : undefined,
      barcode: code,
      portions: [
        ...(Number.isFinite(servingG) && servingG > 0
          ? [{ unit: 'piece' as const, label: `1 portion (${servingG} g)`, grams: servingG }]
          : []),
        { unit: 'g', label: 'Grammes (g)', grams: 1 },
      ],
      createdAt: new Date().toISOString(),
    };

    await db.foods.put(food);
    return { found: true, fromCache: false, food };
  } catch {
    return {
      found: false,
      fromCache: false,
      error: 'Impossible de contacter Open Food Facts. Vérifiez votre connexion Internet.',
    };
  }
}
