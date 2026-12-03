import { CITY_S, ROAD_TOP, WALK_TOP, footprint } from './config.js';

const T = CITY_S;

/** Rotation (about Y) that makes a model whose front is +Z face a compass side. */
export const FACE = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 };

/* ----------------------------- roads ------------------------------ */
// Main street runs along Z at x = 0, cross street along X at z = -28.
export const CROSS_Z = -28;
export const ROAD_TILES = [];
for (let z = 21; z >= -63; z -= T) {
  ROAD_TILES.push({ key: z === CROSS_Z ? 'roads/road-crossroad' : 'roads/road-straight', x: 0, z, axis: 'z' });
}
for (let x = -35; x <= 35; x += T) {
  if (x !== 0) ROAD_TILES.push({ key: 'roads/road-straight', x, z: CROSS_Z, axis: 'x' });
}

/* --------------------------- buildings ---------------------------- */
// [model, x, z, faces, scaleMultiplier]
const RAW = [
  // --- suburban start of the street (west) ---
  ['suburb/building-type-a', -13.6, 17.5, 'E'],
  ['suburb/building-type-h', -13.2, 8.5, 'E'],
  ['suburb/building-type-e', -13.6, -7.5, 'E'],
  ['suburb/building-type-k', -13.5, -16.0, 'E'],
  // --- suburban start of the street (east) ---
  ['suburb/building-type-f', 14.9, 18.0, 'W'],
  ['suburb/building-type-i', 13.6, 8.0, 'W'],
  ['suburb/building-type-q', 13.1, -1.0, 'W'],
  // --- downtown, main street north (west) ---
  ['city/building-g', -13.2, -41.0, 'E'],
  ['city/building-a', -13.3, -48.5, 'E'],
  ['city/building-f', -13.6, -55.0, 'E'],
  ['city/building-d', -13.15, -62.0, 'E'],
  // --- downtown, main street north (east) ---
  ['city/building-i', 14.55, -41.5, 'W'],
  ['city/building-c', 13.8, -49.5, 'W'],
  ['city/building-g', 13.2, -56.5, 'W'],
  ['city/building-a', 13.3, -63.5, 'W'],
  // --- cross street, north side (faces south) ---
  ['city/building-a', -34.0, -40.0, 'S'],
  ['city/building-d', 36.0, -39.8, 'S'],
  // --- cross street, south side (faces north) ---
  ['city/building-l', -24.0, -14.6, 'N'],
  ['city/building-m', -34.5, -15.2, 'N'],
  ['city/building-n', 27.5, -13.2, 'N'],
  // --- far backdrop skyline ---
  ['city/building-skyscraper-b', -50, -34, 'E', 1.15],
  ['city/building-skyscraper-d', -52, -62, 'E', 1.1],
  ['city/building-skyscraper-a', 52, -26, 'W', 1.1],
  ['city/building-skyscraper-c', 54, -56, 'W', 1.15],
  ['city/building-skyscraper-e', -32, -98, 'S', 1.2],
  ['city/building-skyscraper-b', 30, -100, 'S', 1.25],
  ['city/building-skyscraper-d', 2, -108, 'S', 1.3],
  ['city/building-skyscraper-c', -52, 8, 'E', 1.0],
  ['city/building-skyscraper-a', 52, 12, 'W', 1.1],
  ['suburb/building-type-n', 0, 31, 'N'],
];

export const BUILDINGS = RAW.map(([key, x, z, face, mul = 1]) => ({
  key, x, z, ry: FACE[face], s: T * mul, face,
}));

/* --------------------------- colliders ---------------------------- */
// Axis-aligned boxes the player cannot walk into: { x, z, hx, hz }
export const COLLIDERS = [];
BUILDINGS.forEach((b) => {
  const [w, d] = footprint(b.key, b.s);
  const swap = b.face === 'E' || b.face === 'W';
  COLLIDERS.push({ x: b.x, z: b.z, hx: (swap ? d : w) / 2 - 0.1, hz: (swap ? w : d) / 2 - 0.1 });
});

// Station buildings (placed by Stations.jsx) are also solid.
export const STATION_BUILDINGS = {
  vet: { key: 'city/building-c', x: -24, z: -40.3, face: 'S' },
  clinic: { key: 'city/building-e', x: 26, z: -40.05, face: 'S' },
};
Object.values(STATION_BUILDINGS).forEach((b) => {
  const [w, d] = footprint(b.key, T);
  COLLIDERS.push({ x: b.x, z: b.z, hx: w / 2 - 0.1, hz: d / 2 - 0.1 });
});

// First-aid post back wall + sink counter, hub monument.
COLLIDERS.push({ x: 16.4, z: -13, hx: 0.5, hz: 3.2 });
COLLIDERS.push({ x: 0, z: -76, hx: 3.6, hz: 3.6 });
COLLIDERS.push({ x: -5.4, z: -67.4, hx: 0.5, hz: 0.5 }, { x: 5.4, z: -67.4, hx: 0.5, hz: 0.5 });
// Parked cars on the cross street (south lane)
export const PARKED = [
  { key: 'cars/sedan', x: -12.5, z: -25.6, ry: -Math.PI / 2 },
  { key: 'cars/suv', x: 11.0, z: -25.6, ry: -Math.PI / 2 },
  { key: 'cars/van', x: -30.5, z: -25.6, ry: -Math.PI / 2 },
];
PARKED.forEach((p) => COLLIDERS.push({ x: p.x, z: p.z, hx: 2.8, hz: 1.35 }));

/* ----------------------------- trees ------------------------------ */
export const TREES = [];
// Street trees along the main street (sidewalk edge) and cross street.
[17, 6, -5, -14, -22].forEach((z, i) => {
  TREES.push({ key: i % 2 ? 'nature/tree-oak' : 'nature/tree-detailed', x: -9.0, z: z + 2.2, s: 3.7 });
});
[11, 0, -9, -21].forEach((z, i) => {
  TREES.push({ key: i % 2 ? 'nature/tree-detailed' : 'nature/tree-oak', x: 9.1, z, s: 3.6 });
});
[-39, -47, -55, -63].forEach((z, i) => {
  TREES.push({ key: i % 2 ? 'nature/tree-oak' : 'nature/tree-detailed', x: i % 2 ? -8.9 : 8.9, z, s: 3.4 });
});
// Garden trees behind the houses and around the first-aid park
TREES.push(
  { key: 'nature/tree-fat', x: -22, z: 12, s: 4.2 },
  { key: 'nature/tree-oak', x: -24, z: -4, s: 4.4 },
  { key: 'nature/tree-detailed', x: 23, z: 11, s: 4.4 },
  { key: 'nature/tree-fat', x: 21, z: 1, s: 4.0 },
  { key: 'nature/tree-oak', x: 19.5, z: -18.5, s: 3.8 },
  { key: 'nature/tree-detailed', x: 12.5, z: -19.2, s: 3.4 },
  { key: 'nature/tree-oak', x: 12.2, z: -6.4, s: 3.3 },
  { key: 'nature/tree-tall', x: -38, z: -2, s: 4.5 },
  { key: 'nature/tree-tall', x: 36, z: 4, s: 4.5 },
);
// Plaza ring
for (let i = 0; i < 9; i += 1) {
  const a = (i / 9) * Math.PI * 2 + 0.3;
  const r = 14.5;
  const x = Math.sin(a) * r;
  const z = -76 + Math.cos(a) * r;
  if (z > -68) continue;
  TREES.push({ key: i % 2 ? 'nature/tree-oak' : 'nature/tree-detailed', x, z, s: 4.2 });
}
TREES.forEach((t) => {
  COLLIDERS.push({ x: t.x, z: t.z, hx: 0.55, hz: 0.55 });
});

/* ----------------------------- lights ----------------------------- */
export const LAMPS = [];
for (let z = 15; z >= -63; z -= 14) {
  if (Math.abs(z - CROSS_Z) < 6) continue;
  LAMPS.push({ x: -3.9, z, ry: -Math.PI / 2 });
  LAMPS.push({ x: 3.9, z: z - 7, ry: Math.PI / 2 });
}
for (let x = -28; x <= 28; x += 14) {
  if (Math.abs(x) < 6) continue;
  LAMPS.push({ x, z: CROSS_Z - 3.9, ry: 0 });
  LAMPS.push({ x: x + 7, z: CROSS_Z + 3.9, ry: Math.PI });
}

/* --------------------- awareness poster boards -------------------- */
// Free-standing community boards on the kerb side of each sidewalk.
export const POSTERS = [
  { x: -4.7, z: 9, face: FACE.E, color: '#35d6c4', title: '100% PREVENTABLE', sub: 'Vaccinate dogs · save lives' },
  { x: 4.7, z: -14, face: FACE.W, color: '#ffc857', title: 'WASH 15 MINUTES', sub: 'Soap + running water, then a doctor' },
  { x: -4.7, z: -20, face: FACE.E, color: '#ff7a7a', title: 'DON\u2019T WAIT', sub: 'Any bite or scratch needs care today' },
  { x: 4.7, z: -54, face: FACE.W, color: '#b79aff', title: 'ONE HEALTH', sub: 'People · animals · community' },
  { x: -4.7, z: -60, face: FACE.E, color: '#7be495', title: 'BE A PAW HERO', sub: 'Share what you learned today' },
];
POSTERS.forEach((p) => COLLIDERS.push({ x: p.x, z: p.z, hx: 0.3, hz: 1.8 }));

/* ------------------------------ ground ---------------------------- */
/** Height of the walkable surface (asphalt is a little higher than the kerb). */
export function groundY(x, z) {
  const onMain = Math.abs(x) < 3.5 && z < 24.5 && z > -66.5;
  const onCross = Math.abs(z - CROSS_Z) < 3.5 && Math.abs(x) < 38.5;
  return onMain || onCross ? ROAD_TOP : WALK_TOP;
}

/* ------------------------- walkable limits ------------------------ */
export function resolveCollisions(pos, radius = 0.45) {
  for (let i = 0; i < COLLIDERS.length; i += 1) {
    const c = COLLIDERS[i];
    const dx = pos.x - c.x;
    const dz = pos.z - c.z;
    const px = c.hx + radius - Math.abs(dx);
    const pz = c.hz + radius - Math.abs(dz);
    if (px > 0 && pz > 0) {
      if (px < pz) pos.x += dx > 0 ? px : -px;
      else pos.z += dz > 0 ? pz : -pz;
    }
  }
}

/* ----------------------- pedestrians (ambient) -------------------- */
export const WALKERS = [
  { variant: 'female-b', path: [[7.9, -4], [7.9, -14], [7.9, -22]], speed: 1.25, offset: 0.1 },
  { variant: 'male-c', path: [[-7.2, -20], [-7.2, -4], [-7.2, 2]], speed: 1.4, offset: 0.5 },
  { variant: 'female-d', path: [[-30, -34], [-12, -34], [-6.5, -34]], speed: 1.2, offset: 0.2 },
  { variant: 'male-a', path: [[34, -34.2], [14, -34.2], [6.5, -34.2]], speed: 1.35, offset: 0.7 },
  { variant: 'female-f', path: [[6.3, -38], [6.3, -52], [6.3, -62]], speed: 1.15, offset: 0.4 },
  { variant: 'male-e', path: [[-6.4, -62], [-6.4, -46], [-6.4, -37]], speed: 1.3, offset: 0.8 },
];
