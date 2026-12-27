import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Check,
  Download,
  Dumbbell,
  ExternalLink,
  Home,
  Info,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  ACTIVITY_OPTIONS,
  calculateNutritionTargets,
  GOAL_OPTIONS,
  validateProfile,
} from '../lib/nutrition';
import {
  exportDataToFile,
  importBundleIntoDB,
  validateImportBundle,
} from '../lib/exportImport';
import {
  getNotificationPermissionStatus,
  openAndroidExactAlarmSettings,
  requestNotificationPermission,
  type NotificationPermissionStatus,
} from '../lib/notifications';
import { WGER_LICENSE_INFO } from '../lib/wgerMedia';
import type { ExportBundle, UserProfile } from '../types';

interface ProfileViewProps {
  profile: UserProfile;
  isFirstSetup?: boolean;
  onSave: (profile: UserProfile) => Promise<void>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  isFirstSetup = false,
  onSave,
}) => {
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    bundle: ExportBundle;
    summary: {
      exportedAt: string;
      hasProfile: boolean;
      foods: number;
      recipes: number;
      mealEntries: number;
      workoutPlans: number;
      workoutSessions: number;
    };
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [notifStatus, setNotifStatus] = useState<NotificationPermissionStatus | null>(null);

  useEffect(() => {
    getNotificationPermissionStatus().then(setNotifStatus).catch(() => {});
  }, []);

  const targets = useMemo(() => calculateNutritionTargets(draft), [draft]);

  const update = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    setSavedMsg(null);
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateProfile(draft);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors([]);
    setSaving(true);
    try {
      await onSave({ ...draft, updatedAt: new Date().toISOString() });
      setSavedMsg(
        isFirstSetup
          ? 'Profil enregistré ! Bienvenue sur Mizan.'
          : 'Profil et objectifs enregistrés sur cet appareil.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    setExportMsg(null);
    try {
      const res = await exportDataToFile();
      setExportMsg(
        res.method === 'native'
          ? `Sauvegarde prête à partager : ${res.filename}`
          : `Fichier téléchargé : ${res.filename}`
      );
    } catch {
      setExportMsg("Impossible d'exporter la sauvegarde.");
    }
  };

  const handlePickImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportSuccess(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateImportBundle(parsed);
      if (!check.valid || !check.bundle || !check.summary) {
        setImportError(check.error ?? 'Fichier invalide.');
        return;
      }
      setPendingImport({ bundle: check.bundle, summary: check.summary });
    } catch {
      setImportError('Erreur de lecture : le fichier doit être au format JSON.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const confirmImport = async (mode: 'replace' | 'merge') => {
    if (!pendingImport) return;
    await importBundleIntoDB(pendingImport.bundle, mode);
    if (pendingImport.bundle.data.profile) {
      setDraft({ ...pendingImport.bundle.data.profile, id: 'default' });
    }
    setPendingImport(null);
    setImportSuccess(
      mode === 'replace'
        ? 'Sauvegarde restaurée avec succès.'
        : 'Données fusionnées avec succès.'
    );
  };

  const proteinPct = Math.round((targets.proteinCalories / targets.targetCalories) * 100);
  const carbsPct = Math.round((targets.carbsCalories / targets.targetCalories) * 100);
  const fatPct = Math.max(0, 100 - proteinPct - carbsPct);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">
          {isFirstSetup ? 'Configurons votre profil' : 'Profil & objectifs'}
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Calculs basés sur l'équation de <strong>Mifflin-St Jeor</strong>. Toutes vos données
          restent stockées sur cet appareil, sans compte.
        </p>
      </div>

      {/* Live Calorie & Macro Preview Card */}
      <section className="card p-5 space-y-4 zellige-strip">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-soft)]">
              Objectif calorique quotidien
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-4xl font-extrabold tabular-nums text-[var(--accent)]">
                {targets.targetCalories}
              </span>
              <span className="text-sm font-semibold text-[var(--ink-muted)]">kcal / jour</span>
            </div>
          </div>

          <div className="flex gap-4 text-sm">
            <div>
              <div className="text-xs text-[var(--ink-soft)]">Métabolisme de base</div>
              <div className="font-bold tabular-nums">{targets.bmr} kcal</div>
            </div>
            <div>
              <div className="text-xs text-[var(--ink-soft)]">Dépense totale</div>
              <div className="font-bold tabular-nums">{targets.tdee} kcal</div>
            </div>
            <div>
              <div className="text-xs text-[var(--ink-soft)]">Ajustement</div>
              <div className="font-bold tabular-nums">
                {targets.goalDelta > 0 ? `+${targets.goalDelta}` : targets.goalDelta} kcal
              </div>
            </div>
          </div>
        </div>

        {/* Stacked Macro Bar */}
        <div className="h-3 w-full rounded-full overflow-hidden flex bg-[var(--surface-muted)]">
          <div
            style={{ width: `${proteinPct}%`, backgroundColor: 'var(--protein)' }}
            title={`Protéines ${proteinPct}%`}
          />
          <div
            style={{ width: `${carbsPct}%`, backgroundColor: 'var(--carbs)' }}
            title={`Glucides ${carbsPct}%`}
          />
          <div
            style={{ width: `${fatPct}%`, backgroundColor: 'var(--fat)' }}
            title={`Lipides ${fatPct}%`}
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl p-3 bg-[var(--protein-soft)]">
            <div className="text-xs font-semibold text-[var(--protein)]">Protéines</div>
            <div className="text-xl font-bold tabular-nums mt-0.5">{targets.proteinG} g</div>
            <div className="text-[11px] text-[var(--ink-muted)] tabular-nums">
              {targets.proteinCalories} kcal · {proteinPct}%
            </div>
          </div>
          <div className="rounded-xl p-3 bg-[var(--carbs-soft)]">
            <div className="text-xs font-semibold text-[var(--carbs)]">Glucides</div>
            <div className="text-xl font-bold tabular-nums mt-0.5">{targets.carbsG} g</div>
            <div className="text-[11px] text-[var(--ink-muted)] tabular-nums">
              {targets.carbsCalories} kcal · {carbsPct}%
            </div>
          </div>
          <div className="rounded-xl p-3 bg-[var(--fat-soft)]">
            <div className="text-xs font-semibold text-[var(--fat)]">Lipides</div>
            <div className="text-xl font-bold tabular-nums mt-0.5">{targets.fatG} g</div>
            <div className="text-[11px] text-[var(--ink-muted)] tabular-nums">
              {targets.fatCalories} kcal · {fatPct}%
            </div>
          </div>
        </div>

        {targets.clampedToBmr && (
          <div className="flex items-start gap-2.5 rounded-xl p-3 bg-[var(--warning-soft)] text-[var(--warning)] text-xs font-medium">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Protection active : l'objectif calculé ({targets.rawTargetCalories} kcal) passait
              sous votre métabolisme de base ({targets.bmr} kcal). Il est maintenu à{' '}
              <strong>{targets.bmr} kcal</strong>.
            </span>
          </div>
        )}

        {!targets.clampedToBmr && targets.notes.length > 0 && (
          <div className="flex items-start gap-2 rounded-xl p-3 bg-[var(--surface-muted)] text-[var(--ink-muted)] text-xs">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{targets.notes.join(' ')}</span>
          </div>
        )}
      </section>

      {/* Profile Form */}
      <form onSubmit={handleSave} className="space-y-5">
        <section className="card p-5 space-y-4">
          <h2 className="text-base font-bold">Informations personnelles</h2>

          <div>
            <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1.5">
              Prénom (optionnel)
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="Ex. Yassine"
              value={draft.name}
              onChange={(e) => update('name', e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => update('sex', 'male')}
              className={`min-h-[46px] rounded-xl font-semibold text-sm border transition-colors cursor-pointer ${
                draft.sex === 'male'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]'
              }`}
            >
              Homme
            </button>
            <button
              type="button"
              onClick={() => update('sex', 'female')}
              className={`min-h-[46px] rounded-xl font-semibold text-sm border transition-colors cursor-pointer ${
                draft.sex === 'female'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]'
              }`}
            >
              Femme
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1.5">
                Âge (ans)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={14}
                max={100}
                className="input-field tabular-nums"
                value={draft.age}
                onChange={(e) => update('age', Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1.5">
                Taille (cm)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={120}
                max={240}
                className="input-field tabular-nums"
                value={draft.heightCm}
                onChange={(e) => update('heightCm', Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1.5">
                Poids (kg)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min={30}
                max={250}
                className="input-field tabular-nums"
                value={draft.weightKg}
                onChange={(e) => update('weightKg', Number(e.target.value))}
              />
            </div>
          </div>
        </section>

        <section className="card p-5 space-y-4">
          <h2 className="text-base font-bold">Activité &amp; objectif</h2>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[var(--ink-muted)]">
              Niveau d'activité
            </label>
            <div className="grid gap-2">
              {ACTIVITY_OPTIONS.map((opt) => {
                const selected = draft.activityLevel === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => update('activityLevel', opt.value)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]'
                    }`}
                  >
                    <div>
                      <div
                        className={`text-sm font-semibold ${
                          selected ? 'text-[var(--accent)]' : 'text-[var(--ink)]'
                        }`}
                      >
                        {opt.label}
                      </div>
                      <div className="text-xs text-[var(--ink-muted)] mt-0.5">
                        {opt.description}
                      </div>
                    </div>
                    <span className="text-xs font-bold tabular-nums text-[var(--ink-soft)]">
                      ×{opt.multiplier}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <label className="block text-xs font-semibold text-[var(--ink-muted)]">Objectif</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {GOAL_OPTIONS.map((opt) => {
                const selected = draft.goal === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => update('goal', opt.value)}
                    className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]'
                    }`}
                  >
                    <div
                      className={`text-sm font-semibold ${
                        selected ? 'text-[var(--accent)]' : 'text-[var(--ink)]'
                      }`}
                    >
                      {opt.label}
                    </div>
                    <div className="text-xs text-[var(--ink-muted)] mt-1">{opt.description}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="card p-5 space-y-5">
          <h2 className="text-base font-bold">Répartition des macros</h2>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-semibold">Protéines par kg</label>
              <span className="text-sm font-bold tabular-nums text-[var(--protein)]">
                {draft.proteinPerKg.toFixed(1).replace('.', ',')} g/kg ({targets.proteinG} g)
              </span>
            </div>
            <input
              type="range"
              min={1.6}
              max={2.2}
              step={0.1}
              value={draft.proteinPerKg}
              onChange={(e) => update('proteinPerKg', Number(e.target.value))}
              className="mizan-slider"
            />
            <div className="flex justify-between text-[11px] text-[var(--ink-soft)] mt-1 tabular-nums">
              <span>1,6 g/kg</span>
              <span>1,9 g/kg</span>
              <span>2,2 g/kg</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-semibold">Part de lipides</label>
              <span className="text-sm font-bold tabular-nums text-[var(--fat)]">
                {draft.fatPercentage}% ({targets.fatG} g)
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={35}
              step={1}
              value={draft.fatPercentage}
              onChange={(e) => update('fatPercentage', Number(e.target.value))}
              className="mizan-slider"
            />
            <div className="flex justify-between text-[11px] text-[var(--ink-soft)] mt-1">
              <span>20%</span>
              <span>Glucides calculés sur le reste ({targets.carbsG} g)</span>
              <span>35%</span>
            </div>
          </div>
        </section>

        <section className="card p-5 space-y-4">
          <h2 className="text-base font-bold">Entraînement &amp; préférences</h2>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-semibold">Jours d'entraînement par semaine</label>
              <span className="text-sm font-bold tabular-nums text-[var(--accent)]">
                {draft.trainingDaysPerWeek} j / sem
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => update('trainingDaysPerWeek', day)}
                  className={`min-h-[44px] rounded-xl text-sm font-bold tabular-nums border cursor-pointer ${
                    draft.trainingDaysPerWeek === day
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1.5">
              Matériel disponible
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => update('equipment', 'gym')}
                className={`min-h-[52px] px-4 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer ${
                  draft.equipment === 'gym'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]'
                }`}
              >
                <Dumbbell className="w-4 h-4" />
                Salle de sport
              </button>
              <button
                type="button"
                onClick={() => update('equipment', 'home')}
                className={`min-h-[52px] px-4 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer ${
                  draft.equipment === 'home'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]'
                }`}
              >
                <Home className="w-4 h-4" />
                Maison
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1.5">
                Objectif eau (ml / jour)
              </label>
              <input
                type="number"
                inputMode="numeric"
                step={100}
                min={1000}
                max={6000}
                className="input-field tabular-nums"
                value={draft.waterGoalMl}
                onChange={(e) => update('waterGoalMl', Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1.5">
                Repos par défaut (s)
              </label>
              <input
                type="number"
                inputMode="numeric"
                step={15}
                min={15}
                max={300}
                className="input-field tabular-nums"
                value={draft.defaultRestSeconds}
                onChange={(e) => update('defaultRestSeconds', Number(e.target.value))}
              />
            </div>
          </div>
        </section>

        {errors.length > 0 && (
          <div className="rounded-xl p-3.5 bg-[var(--danger-soft)] text-[var(--danger)] text-sm space-y-1">
            {errors.map((err) => (
              <div key={err} className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{err}</span>
              </div>
            ))}
          </div>
        )}

        {savedMsg && (
          <div className="rounded-xl p-3.5 bg-[var(--accent-soft)] text-[var(--accent)] text-sm font-semibold flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{savedMsg}</span>
          </div>
        )}

        <button type="submit" disabled={saving} className="btn-primary w-full px-5 cursor-pointer">
          {saving
            ? 'Enregistrement...'
            : isFirstSetup
              ? 'Enregistrer et commencer'
              : 'Enregistrer mon profil'}
        </button>
      </form>

      {/* Export / Import JSON Section */}
      <section className="card p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold">Sauvegarde &amp; transfert (iPhone ↔ PC)</h2>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            Vos données restent sur cet appareil. Exportez un fichier JSON pour sauvegarder ou
            transférer entre votre iPhone 11 et votre PC.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="btn-secondary flex items-center justify-center gap-2 px-4 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Exporter en JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary flex items-center justify-center gap-2 px-4 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Importer un fichier
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handlePickImport}
          />
        </div>

        {exportMsg && (
          <p className="text-xs font-medium text-[var(--accent)]">{exportMsg}</p>
        )}
        {importError && (
          <p className="text-xs font-medium text-[var(--danger)]">{importError}</p>
        )}
        {importSuccess && (
          <p className="text-xs font-medium text-[var(--accent)]">{importSuccess}</p>
        )}

        {pendingImport && (
          <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-muted)] p-4 space-y-3">
            <div className="text-sm font-bold">Sauvegarde détectée</div>
            <div className="text-xs text-[var(--ink-muted)] space-y-0.5 tabular-nums">
              <div>
                Date : {new Date(pendingImport.summary.exportedAt).toLocaleString('fr-FR')}
              </div>
              <div>
                Profil : {pendingImport.summary.hasProfile ? 'Oui' : 'Non'} · Aliments :{' '}
                {pendingImport.summary.foods} · Recettes : {pendingImport.summary.recipes}
              </div>
              <div>
                Repas : {pendingImport.summary.mealEntries} · Plans :{' '}
                {pendingImport.summary.workoutPlans} · Séances :{' '}
                {pendingImport.summary.workoutSessions}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => confirmImport('replace')}
                className="btn-primary px-4 text-sm cursor-pointer"
              >
                Remplacer tout
              </button>
              <button
                type="button"
                onClick={() => confirmImport('merge')}
                className="btn-secondary px-4 text-sm cursor-pointer"
              >
                Fusionner
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="btn-secondary px-4 text-sm cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </div>
        )}
      </section>
      {/* Permissions & Help Section */}
      <section className="card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-[var(--accent)]" />
          <h2 className="text-base font-bold">Autorisations (iPhone 11 &amp; Android)</h2>
        </div>

        <div className="space-y-2.5 text-xs">
          <div className="rounded-xl p-3 bg-[var(--surface-muted)] flex items-center justify-between gap-3">
            <div>
              <div className="font-bold text-[var(--ink)]">Notifications locales (repos)</div>
              <div className="text-[var(--ink-muted)] mt-0.5">
                Statut :{' '}
                <strong>
                  {notifStatus?.display === 'granted'
                    ? 'Autorisées'
                    : notifStatus?.display === 'denied'
                      ? 'Refusées'
                      : 'Non demandées'}
                </strong>
              </div>
            </div>
            {notifStatus?.display !== 'granted' && (
              <button
                type="button"
                onClick={async () => setNotifStatus(await requestNotificationPermission())}
                className="btn-primary px-3 text-xs min-h-[38px] cursor-pointer"
              >
                Autoriser
              </button>
            )}
          </div>

          {notifStatus?.platform === 'android' && (
            <div className="rounded-xl p-3 bg-[var(--surface-muted)] flex items-center justify-between gap-3">
              <div>
                <div className="font-bold text-[var(--ink)]">Alarmes précises (Android 12+)</div>
                <div className="text-[var(--ink-muted)] mt-0.5">
                  Statut :{' '}
                  <strong>
                    {notifStatus.exactAlarm === 'granted' ? 'Activées' : 'À activer'}
                  </strong>
                </div>
              </div>
              {notifStatus.exactAlarm !== 'granted' && (
                <button
                  type="button"
                  onClick={() => openAndroidExactAlarmSettings()}
                  className="btn-secondary px-3 text-xs min-h-[38px] cursor-pointer"
                >
                  Réglages
                </button>
              )}
            </div>
          )}

          <div className="rounded-xl p-3 border border-[var(--border)] text-[var(--ink-muted)] space-y-1">
            <div className="font-bold text-[var(--ink)]">En cas de refus :</div>
            <p>
              <strong>Sur iPhone 11 :</strong> Réglages → Mizan → Notifications (activer
              « Autoriser », « Écran verrouillé », « Sons ») et vérifier que le bouton latéral
              Silence n’est pas activé pour entendre la sonnerie. Pour la caméra : Réglages →
              Mizan → Appareil photo.
            </p>
            <p>
              <strong>Sur Android :</strong> Paramètres → Applications → Mizan → Autorisations
              (Notifications, Appareil photo) et « Alarmes et rappels » → Autoriser.
            </p>
          </div>
        </div>
      </section>

      {/* Sources & Licenses */}
      <section className="card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[var(--accent)]" />
          <h2 className="text-base font-bold">Sources &amp; licences</h2>
        </div>
        <ul className="space-y-2.5 text-xs text-[var(--ink-muted)]">
          <li>
            <strong className="text-[var(--ink)]">Anses Ciqual</strong> — Table de composition
            nutritionnelle des aliments (Licence Ouverte Etalab 2.0).{' '}
            <a
              href="https://ciqual.anses.fr/"
              target="_blank"
              rel="noreferrer"
              className="text-[var(--accent)] inline-flex items-center gap-0.5 font-semibold"
            >
              ciqual.anses.fr <ExternalLink className="w-3 h-3" />
            </a>
          </li>
          <li>
            <strong className="text-[var(--ink)]">USDA FoodData Central</strong> — Domaine public
            (CC0 1.0).{' '}
            <a
              href="https://fdc.nal.usda.gov/"
              target="_blank"
              rel="noreferrer"
              className="text-[var(--accent)] inline-flex items-center gap-0.5 font-semibold"
            >
              fdc.nal.usda.gov <ExternalLink className="w-3 h-3" />
            </a>
          </li>
          <li>
            <strong className="text-[var(--ink)]">Open Food Facts</strong> — Base de données
            collaborative (ODbL, photos CC-BY-SA).{' '}
            <a
              href="https://world.openfoodfacts.org/"
              target="_blank"
              rel="noreferrer"
              className="text-[var(--accent)] inline-flex items-center gap-0.5 font-semibold"
            >
              openfoodfacts.org <ExternalLink className="w-3 h-3" />
            </a>
          </li>
          <li>
            <strong className="text-[var(--ink)]">{WGER_LICENSE_INFO.name}</strong> —{' '}
            {WGER_LICENSE_INFO.license}. {WGER_LICENSE_INFO.note}{' '}
            <a
              href={WGER_LICENSE_INFO.url}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--accent)] inline-flex items-center gap-0.5 font-semibold"
            >
              wger.de <ExternalLink className="w-3 h-3" />
            </a>
          </li>
        </ul>
      </section>
    </div>
  );
};
