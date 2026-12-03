import { useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AdditiveBlending, Color, MathUtils, Object3D, Vector3 } from 'three';
import { Character, StrayDog } from './actors.jsx';
import { ROAD_TOP } from './config.js';
import { CarModel } from './Vehicles.jsx';
import { sfx } from './sfx.js';
import { VICTIM, dampAngle } from './Player.jsx';

const seg = (t, a, b) => MathUtils.clamp((t - a) / (b - a), 0, 1);
const ease = (x) => x * x * (3 - 2 * x);
const mix = (a, b, x) => a + (b - a) * x;
const look = new Vector3();
const FREEZE = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('freeze');

/** Where the victim stands when the story starts / the game takes over. */
export const INTRO_SPOT = { x: 6.3, z: 8.3 };

export const INTRO_DURATION = 13.6;
export const RESCUE_DURATION = 13.5;

/* ================================================================== */
/*  1. THE BITE — opening cinematic                                    */
/* ================================================================== */
export function IntroCinematic({ fx, onTime, onBeat, startAt = 0 }) {
  const { camera } = useThree();
  const clock = useRef({ t: startAt, hit: 0, shake: 0 });
  const fired = useRef({});
  const victim = useRef(null);
  const dog = useRef(null);
  const [vAnim, setVAnim] = useState('walk');
  const [dAnim, setDAnim] = useState('walk');
  const [wound, setWound] = useState(startAt > 6.95);
  const [dogVisible, setDogVisible] = useState(true);
  const lastEmit = useRef(0);
  const yaw = useRef(Math.PI);

  const beat = (name, fn) => {
    if (fired.current[name]) return;
    fired.current[name] = true;
    fn?.();
    onBeat?.(name);
  };

  useFrame((state, delta) => {
    const dtReal = Math.min(delta, 0.05);
    const c = clock.current;
    if (c.hit > 0) c.hit -= dtReal;
    const warp = c.hit > 0 ? 0.2 : 1;
    const dt = dtReal * warp;
    if (!FREEZE) c.t += dt;
    const t = c.t;

    /* ---------------- choreography ---------------- */
    // Victim: strolls north on the east sidewalk, then stops and turns.
    const walkEnd = 4.55;
    const vz = t < walkEnd ? 17 - 1.9 * t : 17 - 1.9 * walkEnd;
    const vx = INTRO_SPOT.x;
    if (t < walkEnd) yaw.current = Math.PI;
    else if (t < 6.9) yaw.current = dampAngle(yaw.current, -Math.PI / 2 - 0.15, 6, dt);
    else yaw.current = dampAngle(yaw.current, t < 11 ? -Math.PI / 2 - 0.5 : Math.PI, t < 11 ? 4 : 3, dt);

    let vAnimNext = 'walk';
    if (t >= walkEnd) vAnimNext = 'idle';
    if (t >= 6.95) vAnimNext = 'fall';
    if (t >= 7.7) vAnimNext = 'crouch';
    if (t >= 10.9) vAnimNext = 'idle';
    if (vAnimNext !== lastEmit.current.v) {
      lastEmit.current = { ...lastEmit.current, v: vAnimNext };
      setVAnim(vAnimNext);
    }

    const stepBack = t > 6.45 && t < 6.95 ? seg(t, 6.45, 6.95) * 0.35 : 0;
    if (victim.current) {
      victim.current.position.set(vx + stepBack, 0.05, vz);
      victim.current.rotation.y = yaw.current;
    }

    // Dog: loiters in the alley, then charges, leaps, bites, flees.
    const dStart = { x: -10.2, z: 0.6 };
    const dEnd = { x: vx - 0.95, z: INTRO_SPOT.z - 0.1 };
    let dx = dStart.x; let dz = dStart.z; let dy = 0; let dYaw = Math.atan2(dEnd.x - dStart.x, dEnd.z - dStart.z);
    let dAnimNext = 'walk';
    if (t < 4.7) {
      dx = dStart.x + Math.sin(t * 0.8) * 0.5;
      dz = dStart.z + Math.cos(t * 0.6) * 0.3;
      dYaw = t < 2.3 ? 1.2 : Math.atan2(dEnd.x - dStart.x, dEnd.z - dStart.z) + (t < 3.9 ? 0.3 : 0);
    } else if (t < 7.0) {
      const u = seg(t, 4.7, 6.95);
      const run = ease(u * 0.3 + u * 0.7);
      dx = mix(dStart.x, dEnd.x, run);
      dz = mix(dStart.z, dEnd.z, run);
      dAnimNext = 'run';
      if (u > 0.82) dy = Math.sin(((u - 0.82) / 0.18) * Math.PI) * 0.75;
    } else if (t < 7.4) {
      dx = dEnd.x; dz = dEnd.z; dAnimNext = 'run'; dYaw = Math.atan2(dEnd.x - dStart.x, dEnd.z - dStart.z);
    } else {
      const u = seg(t, 7.4, 9.4);
      dx = mix(dEnd.x, -12.5, ease(u));
      dz = mix(dEnd.z, 1.2, ease(u));
      dYaw = Math.atan2(-12.5 - dEnd.x, 1.2 - dEnd.z);
      dAnimNext = 'run';
    }
    if (dAnimNext !== lastEmit.current.d) {
      lastEmit.current = { ...lastEmit.current, d: dAnimNext };
      setDAnim(dAnimNext);
    }
    if (dog.current) {
      dog.current.position.set(dx, 0.05 + dy, dz);
      dog.current.rotation.y = dYaw;
    }
    if (t > 9.6 && dogVisible) setDogVisible(false);

    /* ---------------- beats ---------------- */
    if (t > 2.3) beat('growl', () => sfx.growl());
    if (t > 4.5) beat('bark1', () => { sfx.bark(0); sfx.bark(0.32); sfx.drone(true); });
    if (t > 5.6) beat('bark2', () => { sfx.bark(0); sfx.bark(0.25); sfx.whoosh(); });
    if (t > 6.9) {
      beat('bite', () => {
        sfx.bite();
        c.hit = 0.5;
        c.shake = 0.5;
        fx.current.flash = 1;
        fx.current.ca = 1;
        setWound(true);
        sfx.drone(false);
      });
    }
    if (t > 9.9) beat('heart', () => sfx.heartbeat());
    if (t > INTRO_DURATION - 0.05) beat('done');

    /* ---------------- camera shots ---------------- */
    let cx; let cy; let cz; let lx; let ly; let lz;
    if (t < 2.3) {
      const u = seg(t, 0, 2.3);
      cx = mix(2.6, 3.4, u); cy = mix(1.3, 1.7, u); cz = vz + mix(8.6, 7.4, u);
      lx = 5.9; ly = 1.35; lz = vz - 2.5;
    } else if (t < 3.9) {
      const u = seg(t, 2.3, 3.9);
      cx = mix(-6.6, -7.3, u); cy = mix(0.65, 0.8, u); cz = mix(3.4, 2.9, u);
      lx = dx - 0.2; ly = 0.75; lz = dz;
    } else if (t < 4.7) {
      const u = seg(t, 3.9, 4.7);
      cx = mix(8.6, 8.0, u); cy = 1.55; cz = vz - mix(4.2, 3.6, u);
      lx = vx - 0.3; ly = 1.4; lz = vz;
    } else if (t < 6.9) {
      const ddx = dEnd.x - dStart.x; const ddz = dEnd.z - dStart.z; const dl = Math.hypot(ddx, ddz);
      const nx = ddx / dl; const nz = ddz / dl;
      cx = dx - nx * 3.4 - nz * 1.0; cy = 0.85; cz = dz - nz * 3.4 + nx * 1.0;
      lx = dx + nx * 4.5; ly = 1.0; lz = dz + nz * 4.5;
    } else if (t < 8.3) {
      const u = seg(t, 6.9, 8.3);
      cx = mix(2.5, 3.1, u); cy = mix(1.45, 1.25, u); cz = mix(11.0, 10.2, u);
      lx = vx - 0.3; ly = 1.05; lz = INTRO_SPOT.z;
    } else if (t < 11.2) {
      const u = seg(t, 8.3, 11.2);
      const ang = mix(0.35, 2.7, ease(u));
      const rad = mix(4.3, 2.8, ease(u));
      cx = vx + Math.sin(ang) * rad; cy = mix(1.65, 1.2, u); cz = INTRO_SPOT.z + Math.cos(ang) * rad;
      lx = vx; ly = mix(1.0, 1.1, u); lz = INTRO_SPOT.z;
    } else {
      const u = ease(seg(t, 11.2, INTRO_DURATION));
      const ang = 2.7;
      const sx = vx + Math.sin(ang) * 2.8; const sz = INTRO_SPOT.z + Math.cos(ang) * 2.8;
      cx = mix(sx, vx, u); cy = mix(1.2, 2.45, u); cz = mix(sz, INTRO_SPOT.z + 5.2, u);
      lx = vx; ly = mix(1.1, 1.3, u); lz = mix(INTRO_SPOT.z, INTRO_SPOT.z - 1, u);
    }
    // gentle handheld sway + impact shake
    cx += Math.sin(t * 1.3) * 0.03; cy += Math.cos(t * 1.7) * 0.02;
    if (c.shake > 0.002) {
      cx += (Math.random() - 0.5) * c.shake * 0.5;
      cy += (Math.random() - 0.5) * c.shake * 0.5;
      c.shake *= Math.exp(-5 * dtReal);
    }
    camera.position.set(cx, cy, cz);
    look.set(lx, ly, lz);
    camera.lookAt(look);
    const fov = t > 6.9 && t < 7.4 ? 40 : 52;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = MathUtils.damp(camera.fov, fov, 8, dtReal); camera.updateProjectionMatrix(); }

    fx.current.flash = Math.max(0, (fx.current.flash || 0) - dtReal * 2.2);
    fx.current.ca = Math.max(0, (fx.current.ca || 0) - dtReal * 1.6);
    fx.current.sat = t > 6.95 ? mix(0, -0.35, seg(t, 6.95, 9)) : 0;

    if (state.clock.elapsedTime - lastEmit.current.time > 0.1 || !lastEmit.current.time) {
      lastEmit.current = { ...lastEmit.current, time: state.clock.elapsedTime };
      onTime?.(t);
    }
  });

  useEffect(() => () => { sfx.drone(false); }, []);

  return (
    <group>
      <group ref={victim}>
        <Character variant={VICTIM} anim={vAnim} speed={vAnim === 'walk' ? 0.85 : 1} wound={wound} sick={wound ? 0.12 : 0} />
      </group>
      <group ref={dog} visible={dogVisible}>
        <StrayDog anim={dAnim} speed={dAnim === 'walk' ? 0.35 : 1.15} />
      </group>
      {wound && <Sparkles count={14} scale={[1.4, 1.2, 1.4]} position={[INTRO_SPOT.x, 1.0, INTRO_SPOT.z]} size={6} speed={0.9} color="#ff4d5a" opacity={0.5} />}
    </group>
  );
}

/* ================================================================== */
/*  2. RESCUE SECURED — finale cinematic                               */
/* ================================================================== */
function Confetti({ trigger, origin }) {
  const COUNT = 220;
  const mesh = useRef(null);
  const dummy = useMemo(() => new Object3D(), []);
  const data = useMemo(() => Array.from({ length: COUNT }, () => ({
    p: new Vector3(), v: new Vector3(), r: Math.random() * 6, s: (Math.random() - 0.5) * 9, size: 0.1 + Math.random() * 0.12,
  })), []);
  const started = useRef(false);
  const age = useRef(0);
  useEffect(() => {
    if (!trigger || started.current || !mesh.current) return;
    started.current = true;
    age.current = 0;
    const palette = ['#35d6c4', '#ffc857', '#ff6b81', '#8b73d9', '#7be495', '#ffffff'].map((c) => new Color(c));
    data.forEach((d, i) => {
      d.p.set(origin[0] + (Math.random() - 0.5) * 1.5, origin[1] + 0.5, origin[2] + (Math.random() - 0.5) * 1.5);
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 5.5;
      d.v.set(Math.cos(a) * sp, 6 + Math.random() * 6, Math.sin(a) * sp);
      mesh.current.setColorAt(i, palette[i % palette.length]);
    });
    mesh.current.instanceColor.needsUpdate = true;
  }, [trigger, origin, data]);
  useFrame((_, delta) => {
    if (!started.current || !mesh.current) return;
    const dt = Math.min(delta, 0.05);
    age.current += dt;
    data.forEach((d, i) => {
      d.v.y -= 9.5 * dt;
      d.v.multiplyScalar(1 - 0.35 * dt);
      d.p.addScaledVector(d.v, dt);
      if (d.p.y < 0.08) { d.p.y = 0.08; d.v.set(0, 0, 0); d.s *= 0.9; }
      d.r += d.s * dt;
      dummy.position.copy(d.p);
      dummy.rotation.set(d.r, d.r * 0.7, d.r * 1.3);
      const fade = age.current > 9 ? Math.max(0, 1 - (age.current - 9)) : 1;
      dummy.scale.set(d.size * fade, d.size * 0.12 * fade, d.size * 0.6 * fade);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[null, null, COUNT]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

export function RescueCinematic({ success, fx, game, onTime, onBeat, startAt = 0 }) {
  const { camera } = useThree();
  const clock = useRef({ t: startAt });
  const fired = useRef({});
  const victim = useRef(null);
  const ambulance = useRef(null);
  const ambSpeed = useRef(0);
  const ambAccel = useRef(0);
  const ambLast = useRef({ z: -26, v: 0 });
  const medicA = useRef(null);
  const medicB = useRef(null);
  const [vAnim, setVAnim] = useState(success ? 'sit' : 'die');
  const [medicsOn, setMedicsOn] = useState(false);
  const [mAnim, setMAnim] = useState('sprint');
  const [bandage, setBandage] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [lightsOn, setLightsOn] = useState(true);
  const sickRef = useRef(game.current.sick ?? 0.6);
  const lastEmit = useRef({ time: 0 });
  const VX = 0; const VZ = -69.2;

  const beat = (name, fn) => {
    if (fired.current[name]) return;
    fired.current[name] = true;
    fn?.();
    onBeat?.(name);
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const c = clock.current;
    if (!FREEZE) c.t += dt;
    const t = c.t;

    if (success) {
      /* ---- ambulance arrives ---- */
      const au = seg(t, 0.2, 3.7);
      const az = mix(-26, -63.4, 1 - (1 - au) ** 2.4);
      if (ambulance.current) {
        ambulance.current.position.set(1.7, ROAD_TOP, az);
        ambulance.current.visible = t > 0.15;
        const v = Math.abs(az - ambLast.current.z) / Math.max(dt, 0.001);
        ambAccel.current = (v - ambLast.current.v) / Math.max(dt, 0.001);
        ambSpeed.current = v;
        ambLast.current = { z: az, v };
      }
      if (t > 0.5) beat('siren', () => sfx.siren(true));
      if (t > 2.7) beat('whoosh', () => sfx.whoosh());
      if (t > 3.7) beat('doors', () => setMedicsOn(true));

      /* ---- medics run, treat, victim recovers ---- */
      const mu = ease(seg(t, 3.8, 5.2));
      if (medicA.current) {
        medicA.current.position.set(mix(-1.6, -1.3, mu), 0.05, mix(-63.2, VZ + 0.3, mu));
        medicA.current.rotation.y = mu < 1 ? Math.atan2(0.3, VZ + 0.3 + 63.2) : Math.PI * 0.5;
      }
      if (medicB.current) {
        medicB.current.position.set(mix(1.9, 1.3, mu), 0.05, mix(-63.2, VZ + 0.3, mu));
        medicB.current.rotation.y = mu < 1 ? Math.atan2(-0.6, VZ + 0.3 + 63.2) : -Math.PI * 0.5;
      }
      if (t > 5.2) beat('treat', () => setMAnim('interact-right'));
      if (t > 5.5) beat('stand', () => setVAnim('idle'));
      if (t > 5.7) beat('bandage', () => { setBandage(true); sfx.success(); });
      if (t > 6.0) beat('confetti', () => { setConfetti(true); sfx.fanfare(); setLightsOn(false); });
      if (t > 7.4) beat('siren-off', () => sfx.siren(false));
      if (t > 9.2) beat('card');
      if (t > RESCUE_DURATION) beat('done');
      const target = t > 5.5 ? 0 : 0.78;
      sickRef.current = MathUtils.damp(sickRef.current, target, t > 5.5 ? 1.6 : 8, dt);
      fx.current.sat = mix(-0.3, 0.12, seg(t, 5.3, 8));
      fx.current.warm = seg(t, 5.5, 9);
    } else {
      if (t > 0.1) beat('fall', () => { sfx.thump(); sfx.warn(); });
      if (t > 3.0) beat('card');
      sickRef.current = MathUtils.damp(sickRef.current, 0.95, 2, dt);
      fx.current.sat = -0.55;
    }

    if (victim.current) victim.current.position.set(VX, 0.05, VZ);
    if (victim.current) victim.current.rotation.y = success ? dampAngle(victim.current.rotation.y, t > 5.5 ? 0 : 0.3, 3, dt) : 0.4;

    /* ---------------- cameras ---------------- */
    let cx; let cy; let cz; let lx; let ly; let lz;
    if (!success) {
      const ang = 0.4 + t * 0.12;
      cx = VX + Math.sin(ang) * mix(5.5, 3.6, seg(t, 0, 6)); cy = mix(2.2, 1.0, seg(t, 0, 5)); cz = VZ + Math.cos(ang) * 5.5;
      lx = VX; ly = 0.35; lz = VZ;
    } else if (t < 3.7) {
      const u = seg(t, 0, 3.7);
      cx = mix(6.4, 5.6, u); cy = mix(1.2, 1.5, u); cz = mix(-55.5, -57.5, u);
      lx = mix(1.5, 0.8, u); ly = 1.4; lz = mix(-66.5, -64.5, u);
    } else if (t < 6.3) {
      const u = seg(t, 3.7, 6.3);
      cx = mix(-4.6, -3.7, u); cy = mix(1.4, 1.6, u); cz = mix(-65.3, -65.8, u);
      lx = mix(0.5, 0.2, u); ly = 1.15; lz = mix(-67.0, -68.6, u);
    } else if (t < 10.0) {
      const u = ease(seg(t, 6.3, 10.0));
      const ang = mix(-0.9, 2.5, u);
      const rad = mix(6.2, 5.0, u);
      cx = VX + Math.sin(ang) * rad; cy = mix(1.9, 3.0, u); cz = VZ + 0.4 + Math.cos(ang) * rad;
      lx = VX; ly = 1.2; lz = VZ;
    } else {
      const u = ease(seg(t, 10.0, 13.5));
      const ang = 2.5 + (t - 10) * 0.05;
      const sx = VX + Math.sin(2.5) * 3.9; const sz = VZ + 0.4 + Math.cos(2.5) * 3.9;
      cx = mix(sx, -10.5 + Math.sin(ang), u); cy = mix(2.3, 9.5, u); cz = mix(sz, -55, u);
      lx = 0; ly = mix(1.2, 2.2, u); lz = mix(VZ, -72, u);
    }
    if (success && t > 13.5) {
      const ang = 2.5 + (t - 13.5) * 0.08;
      cx = -10.5 + Math.sin(ang) * 1.2; cy = 9.5 + Math.sin(t * 0.4) * 0.4; cz = -55 + Math.cos(ang) * 1.2;
    }
    camera.position.set(cx, cy, cz);
    look.set(lx, ly, lz);
    camera.lookAt(look);
    const fov = success && t > 10 ? 46 : 50;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = MathUtils.damp(camera.fov, fov, 3, dt); camera.updateProjectionMatrix(); }

    if (state.clock.elapsedTime - lastEmit.current.time > 0.1) {
      lastEmit.current.time = state.clock.elapsedTime;
      onTime?.(t);
    }
  });

  useEffect(() => () => { sfx.siren(false); }, []);

  return (
    <group>
      <group ref={victim}>
        <Character variant={VICTIM} anim={vAnim} sick={sickRef} wound bandage={bandage} />
      </group>
      {success && (
        <>
          {/* the ambulance drives toward -Z, so its nose (+Z in the model) is turned half a circle */}
          <group ref={ambulance} position={[1.7, ROAD_TOP, -26]} rotation={[0, Math.PI, 0]}>
            <CarModel model="cars/ambulance" speed={ambSpeed} accel={ambAccel} siren={lightsOn} />
          </group>
          {medicsOn && (
            <>
              <group ref={medicA}><Character variant="female-e" anim={mAnim} /></group>
              <group ref={medicB}><Character variant="male-d" anim={mAnim === 'interact-right' ? 'interact-left' : mAnim} /></group>
            </>
          )}
          <Confetti trigger={confetti} origin={[0, 2.4, VZ]} />
          {confetti && (
            <>
              <Sparkles count={120} scale={[10, 7, 10]} position={[0, 3.2, VZ]} size={7} speed={0.5} color="#fff2b8" />
              <mesh position={[0, 1.2, VZ]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[1.3, 1.55, 48]} />
                <meshBasicMaterial color="#7be495" transparent opacity={0.8} blending={AdditiveBlending} />
              </mesh>
            </>
          )}
        </>
      )}
    </group>
  );
}
