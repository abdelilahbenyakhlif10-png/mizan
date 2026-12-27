import type { Exercise, Equipment } from '../types';

export const EXERCISE_LIBRARY: Exercise[] = [
  // === PUSH / PECTORAUX / ÉPAULES / TRICEPS ===
  {
    id: 'bench_press_barbell',
    nameFr: 'Développé couché barre',
    primaryMuscles: ['Pectoraux'],
    secondaryMuscles: ['Triceps', 'Deltoïdes antérieurs'],
    equipment: 'gym',
    movementPattern: 'push',
    setup:
      'Allongez-vous sur le banc, yeux sous la barre, pieds bien ancrés au sol, omoplates serrées et abaissées. Prise un peu plus large que les épaules.',
    execution:
      'Descendez la barre sous contrôle jusqu’au bas des pectoraux en gardant les coudes à ~45° du buste, puis poussez verticalement en expirant.',
    commonMistakes: [
      'Écarter les coudes à 90° (surcharge les épaules).',
      'Faire rebondir la barre sur la poitrine.',
      'Décoller les fesses ou les pieds du banc.',
    ],
    defaultSets: 4,
    defaultReps: '6-10',
    defaultRestSeconds: 120,
  },
  {
    id: 'incline_db_press',
    nameFr: 'Développé incliné haltères',
    primaryMuscles: ['Pectoraux supérieurs'],
    secondaryMuscles: ['Deltoïdes antérieurs', 'Triceps'],
    equipment: 'gym',
    movementPattern: 'push',
    setup:
      'Réglez le banc à 30° d’inclinaison, omoplates serrées contre le dossier, haltères au-dessus de la poitrine.',
    execution:
      'Descendez lentement les haltères de chaque côté du haut des pectoraux puis pressez vers le haut sans cogner les haltères.',
    commonMistakes: [
      'Banc trop redressé (sollicite surtout les épaules).',
      'Amplitude tronquée en bas du mouvement.',
      'Cambrer excessivement le bas du dos.',
    ],
    defaultSets: 3,
    defaultReps: '8-12',
    defaultRestSeconds: 90,
  },
  {
    id: 'overhead_press_db',
    nameFr: 'Développé militaire haltères',
    primaryMuscles: ['Deltoïdes antérieurs', 'Deltoïdes moyens'],
    secondaryMuscles: ['Triceps', 'Gainage'],
    equipment: 'gym',
    movementPattern: 'push',
    setup:
      'Assis ou debout, abdos gainés, fessiers contractés, haltères à hauteur d’oreilles avec les avant-bras verticaux.',
    execution:
      'Poussez les haltères au-dessus de la tête jusqu’à l’extension complète sans verrouiller brutalement les coudes, puis redescendez sous contrôle.',
    commonMistakes: [
      'Cambrer fortement le bas du dos pour compenser.',
      'Pousser les bras trop en avant.',
      'Rentrer la tête ou hausser excessivement les épaules.',
    ],
    defaultSets: 3,
    defaultReps: '8-12',
    defaultRestSeconds: 90,
  },
  {
    id: 'lateral_raise_db',
    nameFr: 'Élévations latérales haltères',
    primaryMuscles: ['Deltoïdes moyens'],
    secondaryMuscles: ['Trapèzes supérieurs'],
    equipment: 'gym',
    movementPattern: 'push',
    setup:
      'Debout, buste très légèrement penché vers l’avant, haltères le long des cuisses, coudes légèrement fléchis.',
    execution:
      'Levez les bras sur les côtés dans le plan des omoplates jusqu’à hauteur d’épaules, marquez une micro-pause, puis freinez la descente.',
    commonMistakes: [
      'Prendre de l’élan avec le dos ou les hanches.',
      'Monter plus haut que nécessaire en haussant les trapèzes.',
      'Utiliser une charge trop lourde qui dégrade le contrôle.',
    ],
    defaultSets: 3,
    defaultReps: '12-15',
    defaultRestSeconds: 60,
  },
  {
    id: 'triceps_pushdown',
    nameFr: 'Extension triceps à la poulie',
    primaryMuscles: ['Triceps'],
    secondaryMuscles: [],
    equipment: 'gym',
    movementPattern: 'push',
    setup:
      'Debout face à la poulie haute, buste légèrement penché, coudes collés le long des côtes.',
    execution:
      'Tendez uniquement les avant-bras vers le bas jusqu’à contracter fort les triceps, puis remontez doucement à 90°.',
    commonMistakes: [
      'Laisser les coudes avancer et reculer pendant la série.',
      'Utiliser le poids du buste pour pousser.',
      'Relâcher la charge brutalement en remontant.',
    ],
    defaultSets: 3,
    defaultReps: '10-15',
    defaultRestSeconds: 60,
  },
  {
    id: 'push_ups',
    nameFr: 'Pompes classiques',
    primaryMuscles: ['Pectoraux'],
    secondaryMuscles: ['Triceps', 'Deltoïdes antérieurs', 'Gainage'],
    equipment: 'home',
    movementPattern: 'push',
    setup:
      'Mains placées légèrement plus larges que les épaules, corps gainé bien droit des chevilles aux épaules.',
    execution:
      'Descendez la poitrine proche du sol avec les coudes à ~45°, puis repoussez fort jusqu’en haut en gardant le bassin aligné.',
    commonMistakes: [
      'Laisser les hanches s’affaisser ou monter en pyramide.',
      'Écarter les coudes complètement sur les côtés.',
      'Ne faire que des demi-répétitions.',
    ],
    defaultSets: 3,
    defaultReps: '8-15',
    defaultRestSeconds: 75,
  },
  {
    id: 'pike_push_ups',
    nameFr: 'Pompes piquées (épaules)',
    primaryMuscles: ['Deltoïdes'],
    secondaryMuscles: ['Triceps', 'Pectoraux supérieurs'],
    equipment: 'home',
    movementPattern: 'push',
    setup:
      'Position en V inversé (hanches hautes, mains au sol devant les épaules), regard vers les pieds.',
    execution:
      'Fléchissez les coudes pour amener le sommet de la tête juste devant les mains, puis repoussez vers le haut.',
    commonMistakes: [
      'Écarter trop les coudes vers l’extérieur.',
      'Descendre vers l’arrière au lieu d’avancer légèrement la tête.',
    ],
    defaultSets: 3,
    defaultReps: '6-12',
    defaultRestSeconds: 90,
  },
  {
    id: 'chair_dips',
    nameFr: 'Dips sur chaise / banc',
    primaryMuscles: ['Triceps'],
    secondaryMuscles: ['Deltoïdes antérieurs', 'Pectoraux'],
    equipment: 'home',
    movementPattern: 'push',
    setup:
      'Mains posées sur un support stable derrière vous, épaules abaissées, dos proche du bord du banc.',
    execution:
      'Descendez jusqu’à ~90° aux coudes (sans forcer sur l’épaule), puis poussez pour revenir en haut.',
    commonMistakes: [
      'Descendre trop bas avec les épaules enroulées vers l’avant.',
      'Éloigner le dos du support.',
    ],
    defaultSets: 3,
    defaultReps: '10-15',
    defaultRestSeconds: 75,
  },

  // === PULL / DOS / BICEPS ===
  {
    id: 'lat_pulldown',
    nameFr: 'Tirage vertical à la poulie',
    primaryMuscles: ['Grand dorsal'],
    secondaryMuscles: ['Biceps', 'Trapèzes inférieurs'],
    equipment: 'gym',
    movementPattern: 'pull',
    setup:
      'Assis genoux calés, prise un peu plus large que les épaules, buste droit très légèrement incliné en arrière.',
    execution:
      'Amenez la barre vers le haut de la poitrine en tirant les coudes vers le bas, puis contrôlez la remontée jusqu’à l’étirement.',
    commonMistakes: [
      'Se balancer fortement en arrière.',
      'Tirer la barre derrière la nuque.',
      'Ne tirer qu’avec les bras sans abaisser les omoplates.',
    ],
    defaultSets: 4,
    defaultReps: '8-12',
    defaultRestSeconds: 90,
  },
  {
    id: 'seated_cable_row',
    nameFr: 'Rowing assis à la poulie basse',
    primaryMuscles: ['Dos moyen', 'Rhomboïdes'],
    secondaryMuscles: ['Grand dorsal', 'Biceps'],
    equipment: 'gym',
    movementPattern: 'pull',
    setup:
      'Assis dos droit, poitrine fière, genoux légèrement fléchis, bras tendus devant vous.',
    execution:
      'Tirez la poignée vers le bas du sternum en serrant les omoplates, marquez une seconde, puis laissez revenir sous contrôle.',
    commonMistakes: [
      'Arrondir le bas du dos en fin d’étirement.',
      'Donner de gros à-coups avec le buste.',
    ],
    defaultSets: 3,
    defaultReps: '10-12',
    defaultRestSeconds: 90,
  },
  {
    id: 'biceps_curl_db',
    nameFr: 'Curl biceps haltères',
    primaryMuscles: ['Biceps'],
    secondaryMuscles: ['Avant-bras'],
    equipment: 'gym',
    movementPattern: 'pull',
    setup:
      'Debout, pieds largeur des hanches, haltères le long du corps, coudes proches des côtes.',
    execution:
      'Fléchissez les coudes en tournant légèrement les paumes vers le haut, contractez puis freinez la descente.',
    commonMistakes: [
      'Balancer le dos pour monter les haltères.',
      'Monter les coudes vers l’avant.',
    ],
    defaultSets: 3,
    defaultReps: '10-12',
    defaultRestSeconds: 60,
  },
  {
    id: 'pull_ups_or_inverted_row',
    nameFr: 'Tractions / rowing inversé',
    primaryMuscles: ['Grand dorsal', 'Dos moyen'],
    secondaryMuscles: ['Biceps', 'Avant-bras'],
    equipment: 'home',
    movementPattern: 'pull',
    setup:
      'Suspendu à une barre (tractions) ou sous une table/barre basse solide (rowing inversé), corps gainé.',
    execution:
      'Initiez le tirage en abaissant les omoplates puis amenez la poitrine vers la barre sans donner d’élan.',
    commonMistakes: [
      'Donner un coup de jambes (kipping) involontaire.',
      'Ne pas tendre les bras en bas.',
    ],
    defaultSets: 4,
    defaultReps: '6-12',
    defaultRestSeconds: 90,
  },
  {
    id: 'backpack_row',
    nameFr: 'Rowing unilatéral (haltère ou sac lesté)',
    primaryMuscles: ['Grand dorsal', 'Rhomboïdes'],
    secondaryMuscles: ['Biceps'],
    equipment: 'home',
    movementPattern: 'pull',
    setup:
      'Une main en appui sur une chaise ou un banc, dos plat parallèle au sol, charge dans l’autre main.',
    execution:
      'Tirez le coude vers la hanche en gardant les épaules stables, puis descendez lentement.',
    commonMistakes: [
      'Tourner le buste pour soulever plus lourd.',
      'Tirer la charge vers l’épaule plutôt que vers la hanche.',
    ],
    defaultSets: 3,
    defaultReps: '10-12',
    defaultRestSeconds: 75,
  },

  // === LEGS / HINGE / GAINAGE ===
  {
    id: 'barbell_squat',
    nameFr: 'Squat barre arrière',
    primaryMuscles: ['Quadriceps', 'Fessiers'],
    secondaryMuscles: ['Ischio-jambiers', 'Lombaires', 'Gainage'],
    equipment: 'gym',
    movementPattern: 'legs',
    setup:
      'Barre posée sur le haut des trapèzes, pieds largeur des épaules légèrement ouverts, poitrine haute et abdos engagés.',
    execution:
      'Fléchissez hanches et genoux ensemble en gardant les genoux alignés avec les pointes de pieds, descendez au moins à la parallèle si la mobilité le permet, puis poussez fort au sol.',
    commonMistakes: [
      'Genoux qui rentrent vers l’intérieur.',
      'Talons qui décollent du sol.',
      'Dos qui s’arrondit en bas du squat.',
    ],
    defaultSets: 4,
    defaultReps: '6-10',
    defaultRestSeconds: 150,
  },
  {
    id: 'leg_press',
    nameFr: 'Presse à cuisses',
    primaryMuscles: ['Quadriceps', 'Fessiers'],
    secondaryMuscles: ['Ischio-jambiers'],
    equipment: 'gym',
    movementPattern: 'legs',
    setup:
      'Dos et bassin bien collés au dossier, pieds à largeur d’épaules au milieu du plateau.',
    execution:
      'Descendez le plateau jusqu’à ~90° aux genoux sans décoller le bassin, puis poussez sans verrouiller violemment les genoux.',
    commonMistakes: [
      'Verrouiller complètement les genoux en haut.',
      'Laisser le bas du dos se décoller du siège.',
    ],
    defaultSets: 3,
    defaultReps: '10-12',
    defaultRestSeconds: 90,
  },
  {
    id: 'romanian_deadlift',
    nameFr: 'Soulevé de terre roumain',
    primaryMuscles: ['Ischio-jambiers', 'Fessiers'],
    secondaryMuscles: ['Lombaires', 'Avant-bras'],
    equipment: 'gym',
    movementPattern: 'hinge',
    setup:
      'Debout barre ou haltères devant les cuisses, genoux très légèrement déverrouillés, épaules en arrière.',
    execution:
      'Poussez les hanches loin vers l’arrière en gardant le dos strictement neutre et la charge collée aux jambes jusqu’à sentir un fort étirement des ischios, puis remontez en serrant les fessiers.',
    commonMistakes: [
      'Arrondir le bas du dos.',
      'Éloigner la barre des tibias.',
      'Transformer le mouvement en squat.',
    ],
    defaultSets: 3,
    defaultReps: '8-12',
    defaultRestSeconds: 120,
  },
  {
    id: 'bulgarian_split_squat',
    nameFr: 'Fentes bulgares',
    primaryMuscles: ['Quadriceps', 'Fessiers'],
    secondaryMuscles: ['Stabilisateurs de hanche', 'Gainage'],
    equipment: 'home',
    movementPattern: 'legs',
    setup:
      'Pied arrière posé sur une chaise/banc derrière vous, pied avant avancé pour garder le tibia stable.',
    execution:
      'Descendez le genou arrière vers le sol sous contrôle, buste légèrement penché, puis poussez dans le talon avant.',
    commonMistakes: [
      'Se placer trop près du support arrière.',
      'Perdre l’alignement du genou avant.',
    ],
    defaultSets: 3,
    defaultReps: '8-12',
    defaultRestSeconds: 90,
  },
  {
    id: 'bodyweight_squat',
    nameFr: 'Squat au poids du corps / goblet',
    primaryMuscles: ['Quadriceps', 'Fessiers'],
    secondaryMuscles: ['Gainage'],
    equipment: 'home',
    movementPattern: 'legs',
    setup:
      'Pieds largeur d’épaules, pointes légèrement ouvertes, regard droit devant.',
    execution:
      'Descendez avec contrôle en gardant les talons au sol et le buste fier, puis remontez dynamiquement.',
    commonMistakes: [
      'Décoller les talons.',
      'Genoux qui s’effondrent vers l’intérieur.',
    ],
    defaultSets: 4,
    defaultReps: '12-20',
    defaultRestSeconds: 75,
  },
  {
    id: 'glute_bridge',
    nameFr: 'Pont fessier (glute bridge)',
    primaryMuscles: ['Fessiers'],
    secondaryMuscles: ['Ischio-jambiers', 'Gainage'],
    equipment: 'home',
    movementPattern: 'hinge',
    setup:
      'Allongé sur le dos, genoux fléchis, pieds à plat proches des fessiers.',
    execution:
      'Poussez dans les talons pour lever les hanches jusqu’à aligner épaules, hanches et genoux. Contractez 1 seconde en haut.',
    commonMistakes: [
      'Cambrer excessivement les lombaires en haut.',
      'Pousser sur la pointe des pieds.',
    ],
    defaultSets: 3,
    defaultReps: '12-15',
    defaultRestSeconds: 60,
  },
  {
    id: 'plank',
    nameFr: 'Gainage planche',
    primaryMuscles: ['Abdominaux', 'Transverse'],
    secondaryMuscles: ['Épaules', 'Fessiers'],
    equipment: 'home',
    movementPattern: 'core',
    setup:
      'Appui sur les avant-bras sous les épaules, pointes de pieds au sol, bassin neutre et fessiers serrés.',
    execution:
      'Maintenez une ligne droite de la tête aux talons en respirant calmement sans creuser le bas du dos.',
    commonMistakes: [
      'Creuser les lombaires (bassin qui tombe).',
      'Bloquer sa respiration.',
    ],
    defaultSets: 3,
    defaultReps: '30-60s',
    defaultRestSeconds: 45,
  },
];

export function getExerciseById(
  id: string,
  customExercises: Exercise[] = []
): Exercise | undefined {
  return (
    customExercises.find((e) => e.id === id) ??
    EXERCISE_LIBRARY.find((e) => e.id === id)
  );
}

export function getExercisesForEquipment(
  equipment: Equipment,
  customExercises: Exercise[] = []
): Exercise[] {
  const all = [...EXERCISE_LIBRARY, ...customExercises];
  if (equipment === 'gym') return all;
  return all.filter((e) => e.equipment === 'home' || e.equipment === 'bodyweight');
}
