import { FOOT } from './footprints.js';

const BASE = import.meta.env.BASE_URL || '/';

/** Local, offline model path helper: M('chars/character-male-a') */
export const M = (key) => `${BASE}models/${key}.glb`;
export const FONT = `${BASE}fonts/fredoka-600.woff`;
export const FONT_BOLD = `${BASE}fonts/fredoka-700.woff`;

/** City-kit pieces are authored on a 1-unit tile; one tile == one 7 m road tile. */
export const CITY_S = 7;
/** Car-kit models are authored ~1.5 wide; x1.7 makes a believable 2.5 m wide car. */
export const CAR_S = 1.7;
/** Road tiles are 0.02*7 tall on a group lifted 0.06 -> asphalt surface height. */
export const ROAD_TOP = 0.2;
/** Sidewalk slab top. */
export const WALK_TOP = 0.05;
/** Mini-character is 0.67 tall; x2.5 makes a ~1.7 m person. */
export const CHAR_S = 2.5;

export const footprint = (key, scale = 1) => {
  const f = FOOT[key] || [1, 1, 1];
  return [f[0] * scale, f[1] * scale, f[2] * scale];
};

/** Sun / mood palette (golden hour) */
export const MOOD = {
  sky: '#f6c48a',
  fog: '#f2c9a0',
  sun: '#ffd9a0',
  ground: '#8fc46b',
  sidewalk: '#d9d2c4',
};

export const START = { x: 6.3, z: 8.3 };
export const BOUNDS = { minX: -40, maxX: 40, minZ: -86, maxZ: 19 };

export const MISSION_SECONDS = 210;
/** Fictional stress meter: reaches 100 after ~150 s without any recovery. */
export const DRIFT_PER_SECOND = 100 / 150;
export const RECOVERY_PER_ACTION = 24;
export const WRONG_ANSWER_PENALTY = 10;

/**
 * Four care actions, each a physical place in the town.
 * `at` is the centre of the location, `stand` is where the player interacts.
 */
export const STATIONS = [
  {
    id: 1,
    short: 'ACTION 1',
    title: 'WASH THE WOUND',
    place: 'FIRST-AID POST',
    zone: 'Community First-Aid Post',
    at: [14, -13],
    stand: [9.6, -13],
    accent: '#35d6c4',
    prompt: 'Hold E to flush the wound',
    fact:
      'Wash and flush the wound thoroughly with soap and running water for at least 15 minutes, then go straight to professional medical care.',
    challenge: {
      question: 'A possible exposure just happened. What is the safest first action?',
      options: [
        { id: 'wash', label: 'WASH + FLUSH THE WOUND', correct: true },
        { id: 'wait', label: 'WAIT FOR SYMPTOMS', correct: false },
        { id: 'random', label: 'APPLY A RANDOM SUBSTANCE', correct: false },
      ],
    },
  },
  {
    id: 2,
    short: 'ACTION 2',
    title: 'ANIMAL SAFETY',
    place: 'VET CARE CLINIC',
    zone: 'Veterinary Prevention Clinic',
    at: [-24, -40.3],
    stand: [-24, -33.4],
    accent: '#ffc857',
    prompt: 'Press E to enter the clinic',
    fact:
      'Vaccinating dogs is the single most effective way to stop rabies at the source. Never approach or provoke unfamiliar animals.',
    challenge: {
      question: 'Which action helps reduce community rabies risk?',
      options: [
        { id: 'vaccinate', label: 'VACCINATE DOGS', correct: true },
        { id: 'provoke', label: 'PROVOKE UNFAMILIAR ANIMALS', correct: false },
        { id: 'ignore', label: 'IGNORE ANIMAL HEALTH', correct: false },
      ],
    },
  },
  {
    id: 3,
    short: 'ACTION 3',
    title: 'GET MEDICAL CARE',
    place: 'HEALTH CLINIC',
    zone: 'Post-Exposure Care Centre',
    at: [26, -40.05],
    stand: [26, -33.4],
    accent: '#7be495',
    prompt: 'Press E to check in',
    fact:
      'After any possible exposure, a clinician decides on post-exposure prophylaxis (PEP). Start promptly and follow the full schedule they give you.',
    challenge: {
      question: 'After washing a possible exposure, what should happen next?',
      options: [
        { id: 'care', label: 'SEEK PROFESSIONAL MEDICAL CARE', correct: true },
        { id: 'delay', label: 'DELAY FOR A WEEK', correct: false },
        { id: 'guess', label: 'GUESS YOUR OWN TREATMENT', correct: false },
      ],
    },
  },
  {
    id: 4,
    short: 'ACTION 4',
    title: 'ONE HEALTH',
    place: 'ONE HEALTH HUB',
    zone: 'Community One Health Hub',
    at: [0, -76],
    stand: [0, -68.6],
    accent: '#b79aff',
    prompt: 'Press E to join the hub',
    fact:
      'Rabies is stopped when human health, animal health and community action work together — the One Health approach.',
    challenge: {
      question: 'Select all three pillars that belong in a One Health response.',
      options: [
        { id: 'human', label: 'HUMAN HEALTH', correct: true },
        { id: 'animal', label: 'ANIMAL HEALTH', correct: true },
        { id: 'community', label: 'COMMUNITY ACTION', correct: true },
      ],
    },
  },
];

/** Stress-meter phases (purely fictional game mechanic). */
export const phaseFor = (c) =>
  c < 25 ? { key: 'stable', label: 'STABLE' } :
  c < 50 ? { key: 'unwell', label: 'FEELING UNWELL' } :
  c < 78 ? { key: 'risk', label: 'AT RISK' } :
  { key: 'critical', label: 'CRITICAL' };
