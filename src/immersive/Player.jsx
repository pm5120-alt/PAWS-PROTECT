import { useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { useXR } from '@react-three/xr';
import React, { useEffect, useRef, useState } from 'react';
import { MathUtils, Vector3 } from 'three';
import { Character } from './actors.jsx';
import { BOUNDS } from './config.js';
import { groundY, resolveCollisions } from './layout.js';
import { sfx } from './sfx.js';
import { pulse } from './xr/xrUtil.js';

export const VICTIM = 'male-b';
const PAVEMENT = 0.05;
const tmpTarget = new Vector3();
const tmpWorld = new Vector3();
const tmpDesired = new Vector3();

export function dampAngle(current, target, lambda, dt) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

/**
 * The bitten person you control. Movement, camera and the visible deterioration
 * (slower pace, sway, hunching, stumbles, sitting down) all live here.
 */
export function Player({ game, enabled, lock, wound, bandage, flushing, onInteract, input = null }) {
  const { camera, gl } = useThree();
  const mode = useXR((state) => state.mode);
  const root = useRef(null);
  const lean = useRef(null);
  const keys = useRef({});
  const cam = useRef({ yaw: Number(new URLSearchParams(window.location.search).get('camyaw') || 0), pitch: 0.2 });
  const motion = useRef({ yaw: Math.PI, stumble: 0, nextStumble: 7, idleFor: 0, heart: 0, lastAnim: 'idle', lastScale: 1, step: 0, y: PAVEMENT });
  const sickRef = useRef(0);
  const [anim, setAnim] = useState('idle');
  const [animSpeed, setAnimSpeed] = useState(1);
  const locked = useRef(false);
  const touchLook = useRef(null);

  useEffect(() => {
    const down = (e) => {
      const key = e.key.toLowerCase();
      keys.current[key] = true;
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault?.();
      if ((key === 'e' || key === 'enter' || key === ' ') && !e.repeat) onInteract?.();
      if (key === 'e') game.current.holdE = true;
    };
    const up = (e) => {
      const key = e.key.toLowerCase();
      keys.current[key] = false;
      if (key === 'e') game.current.holdE = false;
    };
    const blur = () => { keys.current = {}; game.current.holdE = false; touchLook.current = null; if (input?.current) { input.current.x = 0; input.current.z = 0; input.current.sprint = false; } };
    const lockChange = () => { locked.current = document.pointerLockElement === gl.domElement; };
    const move = (e) => {
      const drag = e.buttons & 1;
      if (!locked.current && !drag) return;
      cam.current.yaw -= e.movementX * 0.0034;
      cam.current.pitch = MathUtils.clamp(cam.current.pitch + e.movementY * 0.0028, -0.1, 0.75);
    };
    const click = () => {
      if (!enabled || mode || document.pointerLockElement === gl.domElement) return;
      gl.domElement.requestPointerLock?.()?.catch?.(() => {});
    };
    const touchDown = (e) => {
      if (!enabled || mode || e.pointerType !== 'touch') return;
      touchLook.current = { id: e.pointerId, x: e.clientX, y: e.clientY, active: false };
    };
    const touchMove = (e) => {
      const look = touchLook.current;
      if (!look || look.id !== e.pointerId || !enabled || mode) return;
      const dx = e.clientX - look.x;
      const dy = e.clientY - look.y;
      look.x = e.clientX;
      look.y = e.clientY;
      if (!look.active && Math.hypot(dx, dy) < 3) return;
      look.active = true;
      cam.current.yaw -= dx * 0.006;
      cam.current.pitch = MathUtils.clamp(cam.current.pitch + dy * 0.004, -0.12, 0.82);
    };
    const touchUp = (e) => {
      if (touchLook.current?.id === e.pointerId) touchLook.current = null;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    document.addEventListener('pointerlockchange', lockChange);
    document.addEventListener('mousemove', move);
    gl.domElement.addEventListener('dblclick', click);
    gl.domElement.addEventListener('pointerdown', touchDown);
    window.addEventListener('pointermove', touchMove);
    window.addEventListener('pointerup', touchUp);
    window.addEventListener('pointercancel', touchUp);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      document.removeEventListener('pointerlockchange', lockChange);
      document.removeEventListener('mousemove', move);
      gl.domElement.removeEventListener('dblclick', click);
      gl.domElement.removeEventListener('pointerdown', touchDown);
      window.removeEventListener('pointermove', touchMove);
      window.removeEventListener('pointerup', touchUp);
      window.removeEventListener('pointercancel', touchUp);
      touchLook.current = null;
    };
  }, [enabled, game, gl.domElement, input, mode, onInteract]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const g = game.current;
    const m = motion.current;
    const k = keys.current;
    const t = state.clock.elapsedTime;
    const cond = g.condition;
    const f = MathUtils.smoothstep(cond, 16, 100); // 0..1 how unwell
    sickRef.current = MathUtils.damp(sickRef.current, MathUtils.clamp(cond / 100, 0, 1), 3, dt);
    g.sick = sickRef.current;

    let nextAnim = 'idle';
    let moving = false;
    let speedNow = 0;

    if (mode === 'immersive-ar') {
      // AR table view: the character runs to whichever station was tapped.
      const tg = g.arTarget;
      if (tg) {
        const dx = tg.x - g.pos.x;
        const dz = tg.z - g.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.2) {
          const step = Math.min(dist, 9 * dt);
          g.pos.x += (dx / dist) * step;
          g.pos.z += (dz / dist) * step;
          m.yaw = dampAngle(m.yaw, Math.atan2(dx, dz), 10, dt);
          nextAnim = 'sprint';
          moving = true;
        }
      }
    } else if (mode) {
      // In a headset the victim trails the user so the deterioration stays visible.
      camera.getWorldPosition(tmpWorld);
      const dx = tmpWorld.x - g.pos.x;
      const dz = tmpWorld.z - g.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 3.6) {
        g.pos.x += (dx / dist) * 2.2 * dt;
        g.pos.z += (dz / dist) * 2.2 * dt;
        nextAnim = 'walk';
        moving = true;
      }
      m.yaw = dampAngle(m.yaw, Math.atan2(dx, dz), 6, dt);
    } else if (lock) {
      const dx = lock.pos[0] - g.pos.x;
      const dz = lock.pos[1] - g.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.08) {
        const step = Math.min(dist, 3.2 * dt);
        g.pos.x += (dx / dist) * step;
        g.pos.z += (dz / dist) * step;
        m.yaw = dampAngle(m.yaw, Math.atan2(dx, dz), 12, dt);
        nextAnim = 'walk';
        moving = true;
      } else {
        m.yaw = dampAngle(m.yaw, lock.yaw, 10, dt);
        nextAnim = lock.anim || 'idle';
      }
    } else {
      if (m.stumble > 0) {
        m.stumble -= dt;
        nextAnim = 'crouch';
      } else if (enabled) {
        let mx = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0) + (input?.current?.x || 0);
        let mz = (k.s || k.arrowdown ? 1 : 0) - (k.w || k.arrowup ? 1 : 0) + (input?.current?.z || 0);
        const len = Math.hypot(mx, mz);
        if (len > 0) {
          mx /= len; mz /= len;
          moving = true;
          const sy = Math.sin(cam.current.yaw);
          const cy = Math.cos(cam.current.yaw);
          let dx = -sy * -mz + cy * mx;
          let dz = -cy * -mz + -sy * mx;
          const wob = Math.sin(t * 2.1) * 0.5 * f * f;
          const cw = Math.cos(wob); const sw = Math.sin(wob);
          const rx = dx * cw + dz * sw;
          const rz = -dx * sw + dz * cw;
          dx = rx; dz = rz;
          const sprint = Boolean(k.shift || input?.current?.sprint) && cond < 68;
          speedNow = (sprint ? 5.7 : 3.6) * (1 - 0.46 * f);
          g.pos.x += dx * speedNow * dt;
          g.pos.z += dz * speedNow * dt;
          m.yaw = dampAngle(m.yaw, Math.atan2(dx, dz), 11, dt);
          nextAnim = sprint ? 'sprint' : 'walk';
          m.step -= dt * (speedNow / 3.6);
          if (m.step <= 0) {
            sfx.footstep(sprint);
            m.step = sprint ? 0.3 : 0.48;
          }
          m.nextStumble -= dt;
          if (cond > 52 && m.nextStumble <= 0) {
            m.stumble = 0.85;
            m.nextStumble = 10 - 5 * f + Math.random() * 3;
            g.shake = Math.max(g.shake || 0, 0.07);
            sfx.thump();
          }
        }
      }
      resolveCollisions(g.pos);
      g.pos.x = MathUtils.clamp(g.pos.x, BOUNDS.minX, BOUNDS.maxX);
      g.pos.z = MathUtils.clamp(g.pos.z, BOUNDS.minZ, BOUNDS.maxZ);
    }

    m.idleFor = moving ? 0 : m.idleFor + dt;
    if (!moving && !lock && nextAnim === 'idle' && cond >= 80 && m.idleFor > 1.1) nextAnim = 'sit';
    if (!moving && !lock && nextAnim === 'idle' && cond >= 55 && cond < 80 && m.idleFor > 1.6) nextAnim = 'crouch';
    g.moving = moving;
    g.heading = m.yaw;

    if (nextAnim !== m.lastAnim) {
      m.lastAnim = nextAnim;
      setAnim(nextAnim);
    }
    const baseSpeed = nextAnim === 'sprint' ? 5.7 : 3.6;
    const scale = moving ? MathUtils.clamp(Math.round((speedNow / baseSpeed) * 10) / 10 || 1, 0.5, 1.2) : 1;
    if (Math.abs(scale - m.lastScale) > 0.05) {
      m.lastScale = scale;
      setAnimSpeed(scale);
    }

    if (root.current) {
      m.y = MathUtils.damp(m.y, groundY(g.pos.x, g.pos.z), 18, dt);
      root.current.position.set(g.pos.x, m.y, g.pos.z);
      root.current.rotation.y = m.yaw;
    }
    if (lean.current) {
      const sitting = nextAnim === 'sit' || nextAnim === 'crouch';
      const targetX = sitting ? 0 : 0.03 + f * 0.17;
      lean.current.rotation.x = MathUtils.damp(lean.current.rotation.x, targetX, 4, dt);
      lean.current.rotation.z = Math.sin(t * 1.8) * 0.05 * f + (moving ? Math.sin(t * 4.4) * 0.015 : 0);
    }

    // heartbeat gets faster and louder as the stress meter climbs
    if (g.heartbeat && cond > 30) {
      m.heart -= dt;
      if (m.heart <= 0) {
        if (mode === 'immersive-vr') { sfx.at('heartbeat', g.pos.x, 1.2, g.pos.z, { ref: 2 }); pulse(0.2 + 0.5 * f, 70); } else sfx.heartbeat();
        m.heart = 1.25 - 0.62 * f;
      }
    }


    // ---- chase camera ----
    if (!mode) {
      const c = cam.current;
      const dist = 5.1 + f * 0.5 + (nextAnim === 'sprint' ? 0.5 : 0);
      const cp = c.pitch;
      tmpTarget.set(g.pos.x, 1.28 - f * 0.12, g.pos.z);
      tmpDesired.set(
        tmpTarget.x + Math.sin(c.yaw) * Math.cos(cp) * dist,
        Math.max(0.7, tmpTarget.y + 1.0 + Math.sin(cp) * dist),
        tmpTarget.z + Math.cos(c.yaw) * Math.cos(cp) * dist
      );
      tmpDesired.x = MathUtils.clamp(tmpDesired.x, BOUNDS.minX - 4, BOUNDS.maxX + 4);
      tmpDesired.z = MathUtils.clamp(tmpDesired.z, BOUNDS.minZ - 4, BOUNDS.maxZ + 6);
      if (camera.position.distanceTo(tmpDesired) > 9) camera.position.copy(tmpDesired);
      else camera.position.lerp(tmpDesired, 1 - Math.exp(-8 * dt));
      const shake = g.shake || 0;
      if (shake > 0.001) {
        camera.position.x += (Math.random() - 0.5) * shake;
        camera.position.y += (Math.random() - 0.5) * shake;
        g.shake = shake * Math.exp(-6 * dt);
      }
      camera.lookAt(tmpTarget);
      camera.rotateZ(Math.sin(t * 0.8) * 0.04 * f + (shake > 0.001 ? (Math.random() - 0.5) * shake * 0.6 : 0));
      const fov = 58 + (nextAnim === 'sprint' ? 5 : 0) + f * 3;
      if (Math.abs(camera.fov - fov) > 0.05) {
        camera.fov = MathUtils.damp(camera.fov, fov, 5, dt);
        camera.updateProjectionMatrix();
      }
    }
  });

  return (
    <group ref={root}>
      <group ref={lean}>
        <Character
          variant={VICTIM}
          anim={anim}
          speed={animSpeed}
          sick={sickRef}
          wound={wound}
          bandage={bandage}
        />
        {flushing && (
          <Sparkles count={22} scale={[0.7, 0.8, 0.7]} position={[-0.45, 1.0, 0.25]} size={5} speed={1.8} color="#bff4ff" />
        )}
      </group>
    </group>
  );
}

/** Reset helper used when a run (re)starts. */
export function resetGame(game, start) {
  game.current.pos.x = start.x;
  game.current.pos.z = start.z;
  game.current.condition = 0;
  game.current.sick = 0;
  game.current.shake = 0;
  game.current.holdE = false;
}
