import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { db, SCHEMA_VERSION } from '../db/database';
import type { ExportBundle } from '../types';

export async function buildExportBundle(): Promise<ExportBundle> {
  const [
    profile,
    bodyWeights,
    foods,
    recipes,
    mealEntries,
    favoriteMeals,
    waterLogs,
    customExercises,
    workoutPlans,
    workoutSessions,
  ] = await Promise.all([
    db.profile.get('default'),
    db.bodyWeights.toArray(),
    db.foods.toArray(),
    db.recipes.toArray(),
    db.mealEntries.toArray(),
    db.favoriteMeals.toArray(),
    db.waterLogs.toArray(),
    db.customExercises.toArray(),
    db.workoutPlans.toArray(),
    db.workoutSessions.toArray(),
  ]);

  return {
    app: 'Mizan',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      profile: profile ?? null,
      bodyWeights,
      foods,
      recipes,
      mealEntries,
      favoriteMeals,
      waterLogs,
      customExercises,
      workoutPlans,
      workoutSessions,
    },
  };
}

export async function exportDataToFile(): Promise<{ filename: string; method: 'native' | 'web' }> {
  const bundle = await buildExportBundle();
  const dateTag = new Date().toISOString().slice(0, 10);
  const filename = `mizan-sauvegarde-${dateTag}.json`;
  const json = JSON.stringify(bundle, null, 2);

  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({
      path: filename,
      data: json,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: 'Sauvegarde Mizan',
      text: `Export de mes données Mizan (${dateTag})`,
      url: written.uri,
      dialogTitle: 'Enregistrer ou partager la sauvegarde Mizan',
    });
    return { filename, method: 'native' };
  }

  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return { filename, method: 'web' };
}

export function validateImportBundle(raw: unknown): {
  valid: boolean;
  error?: string;
  bundle?: ExportBundle;
  summary?: {
    exportedAt: string;
    hasProfile: boolean;
    foods: number;
    recipes: number;
    mealEntries: number;
    workoutPlans: number;
    workoutSessions: number;
  };
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Le fichier ne contient pas de données JSON valides.' };
  }
  const obj = raw as Partial<ExportBundle>;
  if (obj.app !== 'Mizan' || !obj.data || typeof obj.data !== 'object') {
    return { valid: false, error: "Ce fichier n'est pas une sauvegarde Mizan valide." };
  }
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > SCHEMA_VERSION) {
    return {
      valid: false,
      error: 'Version de sauvegarde non prise en charge. Mettez à jour Mizan.',
    };
  }

  const d = obj.data;
  const bundle: ExportBundle = {
    app: 'Mizan',
    schemaVersion: obj.schemaVersion,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    data: {
      profile: d.profile ?? null,
      bodyWeights: Array.isArray(d.bodyWeights) ? d.bodyWeights : [],
      foods: Array.isArray(d.foods) ? d.foods : [],
      recipes: Array.isArray(d.recipes) ? d.recipes : [],
      mealEntries: Array.isArray(d.mealEntries) ? d.mealEntries : [],
      favoriteMeals: Array.isArray(d.favoriteMeals) ? d.favoriteMeals : [],
      waterLogs: Array.isArray(d.waterLogs) ? d.waterLogs : [],
      customExercises: Array.isArray(d.customExercises) ? d.customExercises : [],
      workoutPlans: Array.isArray(d.workoutPlans) ? d.workoutPlans : [],
      workoutSessions: Array.isArray(d.workoutSessions) ? d.workoutSessions : [],
    },
  };

  return {
    valid: true,
    bundle,
    summary: {
      exportedAt: bundle.exportedAt,
      hasProfile: Boolean(bundle.data.profile),
      foods: bundle.data.foods.length,
      recipes: bundle.data.recipes.length,
      mealEntries: bundle.data.mealEntries.length,
      workoutPlans: bundle.data.workoutPlans.length,
      workoutSessions: bundle.data.workoutSessions.length,
    },
  };
}

export async function importBundleIntoDB(bundle: ExportBundle, mode: 'replace' | 'merge' = 'replace'): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.profile,
      db.bodyWeights,
      db.foods,
      db.recipes,
      db.mealEntries,
      db.favoriteMeals,
      db.waterLogs,
      db.customExercises,
      db.workoutPlans,
      db.workoutSessions,
    ],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.profile.clear(),
          db.bodyWeights.clear(),
          db.foods.clear(),
          db.recipes.clear(),
          db.mealEntries.clear(),
          db.favoriteMeals.clear(),
          db.waterLogs.clear(),
          db.customExercises.clear(),
          db.workoutPlans.clear(),
          db.workoutSessions.clear(),
        ]);
      }

      if (bundle.data.profile) {
        await db.profile.put({ ...bundle.data.profile, id: 'default' });
      }
      if (bundle.data.bodyWeights.length) {
        await db.bodyWeights.bulkPut(
          bundle.data.bodyWeights.map(({ id: _id, ...rest }) => rest)
        );
      }
      if (bundle.data.foods.length) {
        await db.foods.bulkPut(bundle.data.foods);
      }
      if (bundle.data.recipes.length) {
        await db.recipes.bulkPut(bundle.data.recipes);
      }
      if (bundle.data.mealEntries.length) {
        await db.mealEntries.bulkPut(
          bundle.data.mealEntries.map(({ id: _id, ...rest }) => rest)
        );
      }
      if (bundle.data.favoriteMeals.length) {
        await db.favoriteMeals.bulkPut(
          bundle.data.favoriteMeals.map(({ id: _id, ...rest }) => rest)
        );
      }
      if (bundle.data.waterLogs.length) {
        await db.waterLogs.bulkPut(bundle.data.waterLogs);
      }
      if (bundle.data.customExercises.length) {
        await db.customExercises.bulkPut(bundle.data.customExercises);
      }
      if (bundle.data.workoutPlans.length) {
        await db.workoutPlans.bulkPut(bundle.data.workoutPlans);
      }
      if (bundle.data.workoutSessions.length) {
        await db.workoutSessions.bulkPut(bundle.data.workoutSessions);
      }
    }
  );
}
