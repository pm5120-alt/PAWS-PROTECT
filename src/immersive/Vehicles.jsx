import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import React, { useEffect, useMemo, useRef } from 'react';
import {
  Box3, BoxGeometry, Color, Group, MathUtils, Mesh, MeshBasicMaterial, Vector3,
} from 'three';
import { CAR_S, M, ROAD_TOP, WALK_TOP } from './config.js';
import { FOOT } from './footprints.js';
import { sfx } from './sfx.js';
import {
  A_MAX, B_COMF, STOP_LINE, Z_NORTH, Z_SOUTH, crossSignal, fleet, idm, mainSignal,
} from './traffic.js';

const WHEEL = /^wheel-(front|back)-(left|right)$/;
const TAU = Math.PI * 2;
const tmpDir = new Vector3();
const tmpPos = new Vector3();

/* ------------------------------------------------------------------ */
/*  CarModel: a kit car with a real rig                                 */
/*   - the four wheels are split from the body and spin by distance     */
/*   - the body pitches under braking / acceleration (suspension)       */
/*   - brake lights glow when slowing, headlights always on             */
/*   - optional flashing roof bar (police / ambulance)                  */
/*  The model's local forward is +Z (front wheels have +z).             */
/* ------------------------------------------------------------------ */
export function CarModel({ model = 'cars/taxi', speed, accel, scale = CAR_S, siren = false, ...rest }) {
  const { scene } = useGLTF(M(model));
  const phase = useMemo(() => Math.random() * 10, []);

  const rig = useMemo(() => {
    const root = scene.clone(true);
    root.traverse((n) => {
      if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; }
    });
    const chassis = new Group();
    const wheels = [];
    root.children.slice().forEach((child) => {
      if (WHEEL.test(child.name)) {
        child.rotation.order = 'YXZ';
        const box = new Box3().setFromObject(child);
        wheels.push({ node: child, r: Math.max(0.08, (box.max.y - box.min.y) / 2), roll: 0 });
      } else {
        chassis.add(child);
      }
    });
    root.add(chassis);

    const f = FOOT[model] || [1.5, 2.75, 1.2];
    const half = f[1] / 2;
    const headMat = new MeshBasicMaterial({ color: new Color(1.7, 1.5, 1.05), toneMapped: false });
    const tailMat = new MeshBasicMaterial({ color: new Color(0.35, 0.02, 0.02), toneMapped: false });
    const lampGeo = new BoxGeometry(0.24, 0.11, 0.05);
    [
      [-0.5, 0.5, half - 0.01, headMat], [0.5, 0.5, half - 0.01, headMat],
      [-0.5, 0.62, -half + 0.01, tailMat], [0.5, 0.62, -half + 0.01, tailMat],
    ].forEach(([x, y, z, mat]) => {
      const lamp = new Mesh(lampGeo, mat);
      lamp.position.set(x, y, z);
      chassis.add(lamp);
    });

    let sirenA = null;
    let sirenB = null;
    if (siren) {
      const barGeo = new BoxGeometry(0.32, 0.1, 0.18);
      sirenA = new Mesh(barGeo, new MeshBasicMaterial({ color: new Color(0.2, 0.02, 0.02), toneMapped: false }));
      sirenB = new Mesh(barGeo, new MeshBasicMaterial({ color: new Color(0.02, 0.05, 0.2), toneMapped: false }));
      sirenA.position.set(-0.2, f[2] + 0.03, -0.1);
      sirenB.position.set(0.2, f[2] + 0.03, -0.1);
      chassis.add(sirenA, sirenB);
    }
    return { root, chassis, wheels, tailMat, sirenA, sirenB, brake: 0 };
  }, [scene, model, siren]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const v = speed ? speed.current : 0;
    const a = accel ? accel.current : 0;
    const { wheels, chassis, tailMat, sirenA, sirenB } = rig;

    if (v > 0.001) {
      for (let i = 0; i < wheels.length; i += 1) {
        const w = wheels[i];
        w.roll = (w.roll + (v * dt) / (w.r * scale)) % TAU;
        w.node.rotation.x = w.roll;
      }
    }

    if (speed) {
      const k = Math.min(1, v / 7);
      chassis.rotation.x = MathUtils.damp(chassis.rotation.x, MathUtils.clamp(-a * 0.007, -0.045, 0.045), 6, dt);
      chassis.rotation.z = Math.sin(t * 1.7 + phase) * 0.006 * k;
      chassis.position.y = Math.sin(t * 13 + phase) * 0.004 * k + (v < 0.2 ? Math.sin(t * 38 + phase) * 0.0012 : 0);
      const braking = a < -0.8 || v < 0.15;
      rig.brake = MathUtils.damp(rig.brake, braking ? 1 : 0, 20, dt);
      tailMat.color.setRGB(0.35 + rig.brake * 2.8, 0.02 + rig.brake * 0.12, 0.02 + rig.brake * 0.1);
    }

    if (sirenA) {
      const on = Math.floor(t * 7) % 2 === 0;
      sirenA.material.color.setRGB(on ? 3.2 : 0.2, on ? 0.12 : 0.02, on ? 0.12 : 0.02);
      sirenB.material.color.setRGB(on ? 0.02 : 0.15, on ? 0.05 : 0.5, on ? 0.2 : 3.2);
    }
  });

  return (
    <group scale={scale} {...rest}>
      <primitive object={rig.root} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Cruiser: an AI driver                                               */
/*   - drives FORWARD (heading follows travel direction)                */
/*   - keeps the left lane (India), follows leaders (IDM)               */
/*   - stops at the red light, slows for anyone on the road             */
/*   - honks at pedestrians and has a positional engine sound           */
/* ------------------------------------------------------------------ */
let nextId = 1;

export function Cruiser({ model = 'cars/taxi', lane = 1.85, dir = 1, cruise = 8, offset = 0, game, siren = false }) {
  const group = useRef(null);
  const speedRef = useRef(0);
  const accelRef = useRef(0);
  const voice = useRef(null);

  const st = useMemo(() => {
    const f = FOOT[model] || [1.5, 2.75, 1.2];
    const start = dir > 0 ? Z_NORTH : Z_SOUTH;
    const end = dir > 0 ? Z_SOUTH : Z_NORTH;
    return {
      id: nextId++, lane, dir, start, end, cruise,
      z: start + (end - start) * offset,
      v: cruise * 0.85, acc: 0, len: f[1] * CAR_S, hornAt: 0, age: 1, tick: 0,
    };
  }, [model, lane, dir, cruise, offset]);

  useEffect(() => {
    fleet.push(st);
    return () => {
      const i = fleet.indexOf(st);
      if (i >= 0) fleet.splice(i, 1);
    };
  }, [st]);

  useEffect(() => {
    const v = sfx.engine();
    voice.current = v;
    return () => { if (v) v.stop(); voice.current = null; };
  }, []);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    /* ---- who is in front of me? ---- */
    let gap = Infinity;
    let vLead = 0;
    for (let i = 0; i < fleet.length; i += 1) {
      const o = fleet[i];
      if (o === st || o.lane !== st.lane) continue;
      const d = (o.z - st.z) * st.dir;
      if (d > 0) {
        const gg = d - (st.len + o.len) / 2;
        if (gg < gap) { gap = gg; vLead = o.v; }
      }
    }

    /* ---- pedestrians (the player) in my lane ---- */
    const p = game?.current?.pos;
    if (p && Math.abs(p.x - st.lane) < 1.9) {
      const d = (p.z - st.z) * st.dir;
      if (d > 0 && d < 24) {
        const gg = d - st.len / 2 - 0.9;
        if (gg < gap) { gap = gg; vLead = 0; }
        if (gg < 10 && st.v > 3.5 && t > st.hornAt) {
          st.hornAt = t + 7;
          sfx.horn();
        }
      }
    }

    /* ---- the traffic light ---- */
    const stopZ = st.dir > 0 ? STOP_LINE.fwd : STOP_LINE.back;
    const dStop = (stopZ - st.z) * st.dir;
    if (dStop > -0.3) {
      const s = mainSignal(t);
      const canStop = (st.v * st.v) / (2 * B_COMF) < dStop - 1.5;
      if (s === 'red' || (s === 'yellow' && canStop)) {
        const gg = dStop - st.len / 2;
        if (gg < gap) { gap = gg; vLead = 0; }
      }
    }

    /* ---- integrate ---- */
    const a = MathUtils.clamp(idm(st.v, st.cruise, gap, vLead), -9, A_MAX);
    st.acc += (a - st.acc) * Math.min(1, dt * 8);
    st.v = Math.max(0, st.v + a * dt);
    st.z += st.dir * st.v * dt;
    if ((st.z - st.end) * st.dir > 0) {
      st.z = st.start;
      st.v = Math.min(st.v, st.cruise * 0.6);
      st.age = 0;
    }
    if (st.age < 1) st.age = Math.min(1, st.age + dt / 0.7);

    g.position.set(st.lane, ROAD_TOP, st.z);
    g.rotation.y = st.dir > 0 ? 0 : Math.PI; // model forward is +Z
    g.scale.setScalar(MathUtils.smoothstep(st.age, 0, 1) * 0.999 + 0.001);
    speedRef.current = st.v;
    accelRef.current = st.acc;

    /* ---- engine sound: nearer = louder, pitched with speed ---- */
    st.tick = (st.tick + 1) % 3;
    if (voice.current && st.tick === 0) {
      const cam = state.camera;
      tmpPos.set(st.lane, 1, st.z).sub(cam.position);
      const dist = tmpPos.length();
      cam.getWorldDirection(tmpDir);
      const pan = MathUtils.clamp((tmpPos.x * -tmpDir.z + tmpPos.z * tmpDir.x) / 18, -1, 1);
      const closing = -(tmpPos.dot(tmpDir.set(0, 0, st.dir)) / Math.max(dist, 1)) * st.v;
      const gain = (1 - MathUtils.clamp(dist / 60, 0, 1)) ** 2 * (st.v > 0.3 ? 0.05 : 0.02);
      voice.current.set(st.v, gain, pan, closing);
    }
  });

  return (
    <group ref={group} position={[lane, ROAD_TOP, st.z]} rotation={[0, dir > 0 ? 0 : Math.PI, 0]}>
      <CarModel model={model} speed={speedRef} accel={accelRef} siren={siren} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Traffic signal head (colour follows the shared signal clock)        */
/* ------------------------------------------------------------------ */
const ON = { red: new Color(3, 0.25, 0.2), yellow: new Color(3, 2.1, 0.2), green: new Color(0.25, 3, 0.9) };
const OFF = { red: new Color(0.18, 0.02, 0.02), yellow: new Color(0.18, 0.12, 0.02), green: new Color(0.02, 0.15, 0.05) };

export function SignalHead({ position = [0, 0, 0], ry = 0, kind = 'main' }) {
  const lamps = useRef({});
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const s = kind === 'main' ? mainSignal(t) : crossSignal(t);
    ['red', 'yellow', 'green'].forEach((name) => {
      const m = lamps.current[name];
      if (m) m.color.copy(name === s ? ON[name] : OFF[name]);
    });
  });
  const lamp = (name, y) => (
    <mesh key={name} position={[0, y, 0.2]}>
      <sphereGeometry args={[0.13, 14, 10]} />
      <meshBasicMaterial ref={(m) => { lamps.current[name] = m; }} color={OFF[name]} toneMapped={false} />
    </mesh>
  );
  return (
    <group position={[position[0], WALK_TOP, position[2]]} rotation={[0, ry, 0]}>
      <mesh position={[0, 1.8, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 3.6, 10]} />
        <meshStandardMaterial color="#3a4048" roughness={0.6} />
      </mesh>
      <mesh position={[0, 3.4, 0]} castShadow>
        <boxGeometry args={[0.42, 1.2, 0.34]} />
        <meshStandardMaterial color="#1c2026" roughness={0.5} />
      </mesh>
      {lamp('red', 3.75)}
      {lamp('yellow', 3.4)}
      {lamp('green', 3.05)}
    </group>
  );
}
