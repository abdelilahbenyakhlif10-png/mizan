import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Dumbbell, ExternalLink, Info, X } from 'lucide-react';
import type { Exercise, ExerciseMedia } from '../types';
import { fetchWgerMediaForExercise } from '../lib/wgerMedia';

interface ExerciseCardModalProps {
  exercise: Exercise;
  onClose: () => void;
}

const PATTERN_LABEL: Record<Exercise['movementPattern'], string> = {
  push: 'Poussée',
  pull: 'Tirage',
  legs: 'Jambes',
  hinge: 'Charnière hanches',
  core: 'Gainage',
  carry: 'Portage',
};

export const ExerciseCardModal: React.FC<ExerciseCardModalProps> = ({
  exercise,
  onClose,
}) => {
  const [media, setMedia] = useState<ExerciseMedia | null>(exercise.media ?? null);
  const [loadingMedia, setLoadingMedia] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (exercise.media) return;
    setLoadingMedia(true);
    fetchWgerMediaForExercise(exercise.id)
      .then((res) => {
        if (!cancelled && res) setMedia(res);
      })
      .finally(() => {
        if (!cancelled) setLoadingMedia(false);
      });
    return () => {
      cancelled = true;
    };
  }, [exercise.id, exercise.media]);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end md:items-center justify-center p-0 md:p-4">
      <div className="w-full md:max-w-lg max-h-[92vh] bg-[var(--surface)] rounded-t-3xl md:rounded-3xl overflow-hidden flex flex-col border border-[var(--border)]">
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold truncate">{exercise.nameFr}</h2>
            <div className="text-xs text-[var(--ink-soft)] mt-0.5">
              {PATTERN_LABEL[exercise.movementPattern]} ·{' '}
              {exercise.equipment === 'gym' ? 'Salle' : 'Maison / poids du corps'}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-9 h-9 rounded-full bg-[var(--surface-muted)] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto safe-pb">
          {/* Media Area: Verified wger CC-BY-SA image or original fallback badge */}
          {media ? (
            <div className="rounded-2xl overflow-hidden border border-[var(--border)] bg-white">
              <img
                src={media.url}
                alt={`Illustration ${exercise.nameFr}`}
                className="w-full h-56 object-contain bg-white"
                loading="lazy"
              />
              <div className="px-3 py-2 bg-[var(--surface-muted)] border-t border-[var(--border)] flex items-center justify-between gap-2 text-[10px] text-[var(--ink-soft)]">
                <span className="truncate">
                  Source : <strong>{media.sourceName}</strong> · Licence{' '}
                  <strong>{media.license}</strong> · Auteur : {media.author}
                </span>
                <a
                  href={media.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[var(--accent)] inline-flex items-center gap-0.5 shrink-0 font-semibold"
                >
                  Crédit <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl p-5 bg-[var(--surface-muted)] border border-[var(--border)] flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                <Dumbbell className="w-7 h-7" />
              </div>
              <div className="text-xs text-[var(--ink-muted)] space-y-1">
                <div className="font-bold text-[var(--ink)]">
                  {loadingMedia
                    ? 'Recherche d’illustration wger (CC-BY-SA)...'
                    : 'Illustration hors ligne / non chargée'}
                </div>
                <p>
                  Mizan affiche uniquement des images vérifiées sous licence libre{' '}
                  <strong>wger (CC-BY-SA)</strong> avec mention d’auteur.
                </p>
              </div>
            </div>
          )}

          {/* Muscles */}
          <div className="space-y-1.5">
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--ink-soft)]">
              Muscles travaillés
            </div>
            <div className="flex flex-wrap gap-1.5">
              {exercise.primaryMuscles.map((m) => (
                <span
                  key={m}
                  className="px-2.5 py-1 rounded-full text-xs font-bold bg-[var(--accent-soft)] text-[var(--accent)]"
                >
                  {m}
                </span>
              ))}
              {exercise.secondaryMuscles.map((m) => (
                <span
                  key={m}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--surface-muted)] text-[var(--ink-muted)]"
                >
                  {m}
                </span>
              ))}
            </div>
          </div>

          {/* Setup */}
          <div className="card-muted p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
              <Info className="w-4 h-4 text-[var(--accent)]" />
              Position de départ
            </div>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">{exercise.setup}</p>
          </div>

          {/* Execution */}
          <div className="card-muted p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
              <CheckCircle2 className="w-4 h-4 text-[var(--fat)]" />
              Exécution
            </div>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
              {exercise.execution}
            </p>
          </div>

          {/* Common Mistakes */}
          <div className="rounded-2xl p-3.5 bg-[var(--danger-soft)] space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--danger)]">
              <AlertTriangle className="w-4 h-4" />
              Erreurs à éviter
            </div>
            <ul className="space-y-1 text-sm text-[var(--ink)] list-disc list-inside">
              {exercise.commonMistakes.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
