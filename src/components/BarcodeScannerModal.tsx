import React, { useEffect, useRef, useState } from 'react';
import { Camera, Loader2, Search, ShieldAlert, X } from 'lucide-react';
import { lookupBarcode } from '../lib/openFoodFacts';
import { computeMacrosForGrams, MEAL_TYPE_LABELS } from '../lib/foodMath';
import { SourceBadge } from './FoodModals';
import type { FoodItem, MealType } from '../types';

interface BarcodeScannerModalProps {
  mealType: MealType;
  onClose: () => void;
  onAddScannedFood: (food: FoodItem, grams: number) => Promise<void>;
}

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  mealType,
  onClose,
  onAddScannedFood,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [cameraState, setCameraState] = useState<'idle' | 'active' | 'denied' | 'unsupported'>('idle');
  const [detectorSupported, setDetectorSupported] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ food: FoodItem; fromCache: boolean } | null>(null);
  const [grams, setGrams] = useState(100);

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const handleLookup = async (code: string) => {
    stopCamera();
    setCameraState('idle');
    setError(null);
    setLoading(true);
    try {
      const res = await lookupBarcode(code);
      if (!res.found || !res.food) {
        setError(res.error ?? 'Produit introuvable.');
        return;
      }
      setResult({ food: res.food, fromCache: res.fromCache });
      const preset = res.food.portions.find((p) => p.unit !== 'g');
      setGrams(preset ? preset.grams : 100);
    } finally {
      setLoading(false);
    }
  };

  const startCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraState('unsupported');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraState('active');
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const BD = (window as unknown as {
        BarcodeDetector?: new (opts?: { formats: string[] }) => BarcodeDetectorLike;
      }).BarcodeDetector;
      if (BD) {
        setDetectorSupported(true);
        const detector = new BD({
          formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'],
        });
        const tick = async () => {
          if (!videoRef.current || !streamRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            const raw = codes[0]?.rawValue;
            if (raw) {
              setManualCode(raw);
              await handleLookup(raw);
              return;
            }
          } catch {
            // ignore transient frame error
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setDetectorSupported(false);
      }
    } catch {
      setCameraState('denied');
    }
  };

  const preview = result ? computeMacrosForGrams(result.food, grams) : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-end md:items-center justify-center p-0 md:p-4">
      <div className="w-full md:max-w-md max-h-[92vh] bg-[var(--surface)] rounded-t-3xl md:rounded-3xl overflow-hidden flex flex-col border border-[var(--border)]">
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">Scan code-barres</h2>
            <p className="text-xs text-[var(--ink-soft)]">
              Open Food Facts · {MEAL_TYPE_LABELS[mealType]}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Fermer"
            className="w-9 h-9 rounded-full bg-[var(--surface-muted)] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto safe-pb">
          {result ? (
            <div className="space-y-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold">{result.food.nameFr}</h3>
                  <SourceBadge food={result.food} />
                </div>
                <p className="text-xs text-[var(--ink-soft)]">
                  {result.fromCache
                    ? 'Chargé depuis le cache hors ligne'
                    : 'Récupéré depuis Open Food Facts et mis en cache localement'}
                </p>
                {result.food.verificationNote && (
                  <div className="rounded-xl p-3 text-xs bg-[var(--warning-soft)] text-[var(--warning)]">
                    {result.food.verificationNote}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Quantité (grammes)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={grams}
                  onChange={(e) => setGrams(Math.max(0, Number(e.target.value)))}
                  className="input-field tabular-nums"
                />
              </div>

              {preview && (
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="rounded-xl p-2.5 bg-[var(--surface-muted)]">
                    <div className="text-[10px] font-semibold text-[var(--ink-soft)]">kcal</div>
                    <div className="text-base font-bold tabular-nums">{preview.calories ?? '—'}</div>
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

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setResult(null)}
                  className="btn-secondary px-4 cursor-pointer"
                >
                  Rescanner
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onAddScannedFood(result.food, grams);
                    onClose();
                  }}
                  className="btn-primary flex-1 cursor-pointer"
                >
                  Ajouter au repas
                </button>
              </div>
            </div>
          ) : (
            <>
              {cameraState === 'active' ? (
                <div className="space-y-2">
                  <div className="relative rounded-2xl overflow-hidden bg-black aspect-[4/3]">
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-8 border-2 border-white/75 rounded-xl pointer-events-none" />
                  </div>
                  {!detectorSupported && (
                    <p className="text-xs text-[var(--ink-muted)]">
                      La lecture automatique caméra n’est pas activée sur ce moteur WebView iOS.
                      Lisez les chiffres du code-barres ci-dessous et tapez-les directement.
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      setCameraState('idle');
                    }}
                    className="btn-secondary w-full text-xs cursor-pointer"
                  >
                    Arrêter la caméra
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={startCamera}
                  className="btn-primary w-full flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera className="w-5 h-5" />
                  Ouvrir la caméra
                </button>
              )}

              {cameraState === 'denied' && (
                <div className="rounded-xl p-3.5 bg-[var(--danger-soft)] text-[var(--danger)] text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    Autorisation caméra refusée
                  </div>
                  <p>
                    <strong>iPhone :</strong> Réglages → Mizan → Appareil photo → Activer.
                    <br />
                    <strong>Android :</strong> Paramètres → Applications → Mizan → Autorisations →
                    Appareil photo.
                  </p>
                </div>
              )}

              {cameraState === 'unsupported' && (
                <p className="text-xs text-[var(--ink-muted)]">
                  Caméra indisponible sur cet appareil — saisissez le code-barres ci-dessous.
                </p>
              )}

              <div className="space-y-2 pt-1">
                <label className="block text-xs font-semibold text-[var(--ink-muted)]">
                  Saisie manuelle du code-barres (ex. 6111242100992)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    placeholder="EAN-8 / EAN-13"
                    className="input-field tabular-nums"
                  />
                  <button
                    type="button"
                    disabled={loading || manualCode.trim().length < 8}
                    onClick={() => handleLookup(manualCode)}
                    className="btn-primary px-4 flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Search className="w-4 h-4" />
                    )}
                    Chercher
                  </button>
                </div>
                <p className="text-[11px] text-[var(--ink-soft)]">
                  Le premier scan d’un produit nécessite Internet. Ensuite il est sauvegardé sur
                  l’appareil pour être réutilisé hors ligne.
                </p>
              </div>

              {error && (
                <div className="rounded-xl p-3 bg-[var(--warning-soft)] text-[var(--warning)] text-xs font-medium">
                  {error}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
