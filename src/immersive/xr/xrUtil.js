/**
 * Tiny XR helpers shared by the game code (no React, no three).
 * `pulse` buzzes every controller that has a haptic actuator; on a phone in AR it falls back to navigator.vibrate.
 * It does nothing outside an XR session, so desktop behaviour is unchanged.
 */
let session = null;

export const setXRSession = (s) => { session = s; };

export function pulse(intensity = 0.5, ms = 60) {
  if (!session) return;
  let done = false;
  try {
    Array.from(session.inputSources || []).forEach((src) => {
      const gp = src.gamepad;
      if (!gp) return;
      const act = gp.hapticActuators && gp.hapticActuators[0];
      if (act && act.pulse) { act.pulse(intensity, ms); done = true; }
      else if (gp.vibrationActuator && gp.vibrationActuator.playEffect) {
        gp.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: intensity, weakMagnitude: intensity });
        done = true;
      }
    });
  } catch { /* haptics are best-effort */ }
  if (!done && typeof navigator !== 'undefined' && navigator.vibrate) {
    try { navigator.vibrate(ms); } catch { /* ignore */ }
  }
}
