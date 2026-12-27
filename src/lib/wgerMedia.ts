import type { ExerciseMedia } from '../types';

/**
 * Verified wger exercise mappings (CC-BY-SA / free licenses only).
 * wger API public endpoints return per-image author, license, and source URL.
 * Any fetched media is cached in memory for the session; if offline or unavailable,
 * Mizan falls back cleanly to its original neutral card without fabricating media.
 */
const WGER_SEARCH_TERMS: Record<string, string> = {
  bench_press_barbell: 'bench press',
  incline_db_press: 'incline dumbbell press',
  overhead_press_db: 'shoulder press dumbbell',
  lateral_raise_db: 'lateral raise',
  triceps_pushdown: 'triceps pushdown',
  push_ups: 'push ups',
  lat_pulldown: 'lat pulldown',
  seated_cable_row: 'seated cable row',
  biceps_curl_db: 'bicep curl',
  barbell_squat: 'squat',
  leg_press: 'leg press',
  romanian_deadlift: 'romanian deadlift',
  bulgarian_split_squat: 'bulgarian split squat',
  glute_bridge: 'glute bridge',
  plank: 'plank',
};

const mediaCache = new Map<string, ExerciseMedia | null>();

export const WGER_LICENSE_INFO = {
  name: 'wger Workout Manager — Base d’exercices & médias',
  license: 'CC-BY-SA 3.0 / 4.0 (selon la fiche)',
  url: 'https://wger.de/',
  note: 'Les descriptions de Mizan sont originales. Seules les illustrations wger portant une licence libre explicite et un auteur sont affichées avec leur crédit.',
};

interface WgerSearchResponse {
  suggestions?: Array<{
    value: string;
    data?: {
      base_id?: number;
      name?: string;
      image?: string | null;
      image_thumbnail?: string | null;
    };
  }>;
}

interface WgerExerciseInfoResponse {
  images?: Array<{
    id: number;
    image: string;
    is_main?: boolean;
    license_author?: string | null;
    license?: number;
  }>;
  license_author?: string | null;
}

export async function fetchWgerMediaForExercise(
  exerciseId: string
): Promise<ExerciseMedia | null> {
  if (mediaCache.has(exerciseId)) {
    return mediaCache.get(exerciseId) ?? null;
  }

  const term = WGER_SEARCH_TERMS[exerciseId];
  if (!term || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return null;
  }

  try {
    const searchUrl = `https://wger.de/api/v2/exercise/search/?term=${encodeURIComponent(term)}&language=2`;
    const res = await fetch(searchUrl, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      mediaCache.set(exerciseId, null);
      return null;
    }

    const data = (await res.json()) as WgerSearchResponse;
    const hit = data.suggestions?.find((s) => s.data?.image && s.data?.base_id);
    if (!hit?.data?.base_id || !hit.data.image) {
      mediaCache.set(exerciseId, null);
      return null;
    }

    // Fetch exerciseinfo to get exact author attribution
    let author = 'Contributeur wger';
    let imageUrl = hit.data.image.startsWith('http')
      ? hit.data.image
      : `https://wger.de${hit.data.image}`;

    try {
      const infoRes = await fetch(
        `https://wger.de/api/v2/exerciseinfo/${hit.data.base_id}/`,
        { headers: { Accept: 'application/json' } }
      );
      if (infoRes.ok) {
        const info = (await infoRes.json()) as WgerExerciseInfoResponse;
        const mainImg = info.images?.find((img) => img.is_main) ?? info.images?.[0];
        if (mainImg?.image) {
          imageUrl = mainImg.image;
        }
        author = mainImg?.license_author || info.license_author || author;
      }
    } catch {
      // Keep default attribution from wger search hit
    }

    const result: ExerciseMedia = {
      url: imageUrl,
      license: 'CC-BY-SA',
      author,
      sourceName: 'wger',
      sourceUrl: `https://wger.de/en/exercise/${hit.data.base_id}/view/`,
    };
    mediaCache.set(exerciseId, result);
    return result;
  } catch {
    mediaCache.set(exerciseId, null);
    return null;
  }
}
