import { CROSS_Z } from './layout.js';

/**
 * Tiny traffic model shared by every Cruiser.
 *  - a repeating signal cycle for the main street (India: drive on the LEFT)
 *  - a registry of live cars so each one can see its leader
 *  - Intelligent-Driver-Model (IDM) car following, so cars queue, brake and
 *    pull away smoothly instead of ghosting through each other.
 */
export const SIGNAL_CYCLE = 26;
export const STOP_LINE = { fwd: CROSS_Z - 6.4, back: CROSS_Z + 6.4 };
export const Z_NORTH = -66;
export const Z_SOUTH = 24;

const wrap = (t) => ((t % SIGNAL_CYCLE) + SIGNAL_CYCLE) % SIGNAL_CYCLE;
export const mainSignal = (t) => { const p = wrap(t); return p < 12 ? 'green' : p < 14 ? 'yellow' : 'red'; };
export const crossSignal = (t) => { const p = wrap(t); return p < 15 ? 'red' : p < 24 ? 'green' : 'yellow'; };

/** Live cars: { id, lane, dir, z, v, len } */
export const fleet = [];

export const A_MAX = 2.4; // comfortable acceleration  (m/s^2)
export const B_COMF = 4.0; // comfortable braking       (m/s^2)
const T_HEAD = 1.1; // desired time headway (s)
const S_MIN = 2.2; // standstill gap (m)

export function idm(v, v0, gap, vLead) {
  const free = 1 - (v / v0) ** 4;
  if (!Number.isFinite(gap)) return A_MAX * free;
  const dv = v - vLead;
  const sStar = S_MIN + Math.max(0, v * T_HEAD + (v * dv) / (2 * Math.sqrt(A_MAX * B_COMF)));
  return A_MAX * (free - (sStar / Math.max(gap, 0.1)) ** 2);
}
