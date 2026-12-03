import { useFrame } from '@react-three/fiber';
import { Line, Text } from '@react-three/drei';
import { IfInSessionMode } from '@react-three/xr';
import React, { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Euler, Float32BufferAttribute,
  MathUtils, Matrix4, Quaternion, Vector3,
} from 'three';
import { FONT_BOLD, WALK_TOP } from './config.js';
import { LAMPS, POSTERS } from './layout.js';
import { sfx } from './sfx.js';

/* ------------------------------------------------------------------ */
/*  Festival bunting strung between the street lamps                    */
/* ------------------------------------------------------------------ */
const FLAG_COLORS = ['#35d6c4', '#ffc857', '#ff7a7a', '#b79aff', '#7be495', '#ff9f5a'];
const FLAGS_PER_SPAN = 8;
const BUNTING_Y = 4.15;
const SAG = 0.65;

function buildSpans() {
  const spans = [];
  [-1, 1].forEach((side) => {
    const poles = LAMPS.filter((l) => Math.abs(l.x) === 3.9 && Math.sign(l.x) === side).sort((a, b) => b.z - a.z);
    for (let i = 0; i < poles.length - 1; i += 1) {
      if (Math.abs(poles[i].z - poles[i + 1].z) <= 15) {
        spans.push({ ax: poles[i].x, az: poles[i].z, bx: poles[i + 1].x, bz: poles[i + 1].z });
      }
    }
  });
  return spans;
}

const Bunting = memo(function Bunting() {
  const mesh = useRef(null);
  const spans = useMemo(buildSpans, []);
  const flags = useMemo(() => {
    const out = [];
    spans.forEach((s, si) => {
      for (let i = 0; i < FLAGS_PER_SPAN; i += 1) {
        const u = (i + 0.5) / FLAGS_PER_SPAN;
        out.push({
          x: MathUtils.lerp(s.ax, s.bx, u),
          z: MathUtils.lerp(s.az, s.bz, u),
          y: BUNTING_Y - SAG * 4 * u * (1 - u),
          ph: si * 1.3 + i * 0.7,
          color: new Color(FLAG_COLORS[(si + i) % FLAG_COLORS.length]),
        });
      }
    });
    return out;
  }, [spans]);
  const lines = useMemo(() => spans.map((s) => {
    const pts = [];
    for (let i = 0; i <= 10; i += 1) {
      const u = i / 10;
      pts.push([MathUtils.lerp(s.ax, s.bx, u), BUNTING_Y - SAG * 4 * u * (1 - u), MathUtils.lerp(s.az, s.bz, u)]);
    }
    return pts;
  }), [spans]);
  const geo = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute([0, 0, -0.2, 0, 0, 0.2, 0, -0.42, 0], 3));
    g.computeVertexNormals();
    return g;
  }, []);
  const tmp = useMemo(() => ({ m: new Matrix4(), q: new Quaternion(), e: new Euler(), p: new Vector3(), s: new Vector3(1, 1, 1) }), []);

  useLayoutEffect(() => {
    if (!mesh.current) return;
    flags.forEach((f, i) => mesh.current.setColorAt(i, f.color));
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [flags]);

  useFrame((state) => {
    const m = mesh.current;
    if (!m) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < flags.length; i += 1) {
      const f = flags[i];
      tmp.e.set(0, 0, Math.sin(t * 2.1 + f.ph) * 0.22 + Math.sin(t * 5.3 + f.ph * 2) * 0.05);
      tmp.q.setFromEuler(tmp.e);
      tmp.p.set(f.x, f.y, f.z);
      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      m.setMatrixAt(i, tmp.m);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      {lines.map((pts, i) => <Line key={i} points={pts} color="#2f3338" lineWidth={1.2} />)}
      <instancedMesh ref={mesh} args={[geo, null, flags.length]} frustumCulled={false} castShadow>
        <meshStandardMaterial side={DoubleSide} roughness={0.8} />
      </instancedMesh>
    </group>
  );
});

/* ------------------------------------------------------------------ */
/*  Rabies-awareness poster boards                                      */
/* ------------------------------------------------------------------ */
function PosterBoard({ x, z, face, color, title, sub }) {
  return (
    <group position={[x, WALK_TOP, z]} rotation={[0, face, 0]}>
      {[-1.55, 1.55].map((px) => (
        <mesh key={px} position={[px, 1.45, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.07, 2.9, 8]} />
          <meshStandardMaterial color="#4a4f57" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 2.25, 0]} castShadow>
        <boxGeometry args={[3.7, 1.55, 0.12]} />
        <meshStandardMaterial color="#fffaf0" roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.88, 0.07]}>
        <boxGeometry args={[3.7, 0.3, 0.04]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
      <mesh position={[-1.5, 2.88, 0.1]}>
        <sphereGeometry args={[0.08, 10, 8]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <Text
        position={[0, 2.35, 0.08]}
        font={FONT_BOLD}
        fontSize={0.36}
        maxWidth={3.4}
        textAlign="center"
        anchorX="center"
        anchorY="middle"
        color="#1d2b36"
      >
        {title}
      </Text>
      <Text
        position={[0, 1.78, 0.08]}
        font={FONT_BOLD}
        fontSize={0.17}
        maxWidth={3.2}
        textAlign="center"
        anchorX="center"
        anchorY="middle"
        color="#4a5a66"
      >
        {sub}
      </Text>
    </group>
  );
}

const Posters = memo(function Posters() {
  return <group>{POSTERS.map((p, i) => <PosterBoard key={i} {...p} />)}</group>;
});

/* ------------------------------------------------------------------ */
/*  Butterflies and birds                                               */
/* ------------------------------------------------------------------ */
function Flapper({ color, wing = [0.2, 0.15], flap = 14, path }) {
  const root = useRef(null);
  const left = useRef(null);
  const right = useRef(null);
  const ph = useMemo(() => Math.random() * 6, []);
  useFrame((state) => {
    if (!root.current) return;
    const t = state.clock.elapsedTime;
    const p0 = path(t);
    const p1 = path(t + 0.05);
    root.current.position.set(p0[0], p0[1], p0[2]);
    root.current.rotation.y = Math.atan2(p1[0] - p0[0], p1[2] - p0[2]);
    const fl = Math.sin(t * flap + ph) * 0.95;
    if (left.current) left.current.rotation.z = fl;
    if (right.current) right.current.rotation.z = -fl;
  });
  return (
    <group ref={root}>
      <mesh>
        <sphereGeometry args={[wing[1] * 0.28, 8, 6]} />
        <meshBasicMaterial color="#2a2a2a" />
      </mesh>
      <group ref={left}>
        <mesh position={[wing[0] / 2, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[wing[0], wing[1]]} />
          <meshBasicMaterial color={color} side={DoubleSide} />
        </mesh>
      </group>
      <group ref={right}>
        <mesh position={[-wing[0] / 2, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[wing[0], wing[1]]} />
          <meshBasicMaterial color={color} side={DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

const BUTTERFLY_HOMES = [
  [-10.9, 17.5], [-10.9, 8.5], [10.9, 8], [10.9, 18], [10.9, -1], [-10.9, -7.5], [8, -70], [-8, -72], [10, -80], [-10, -82],
];
const BUTTERFLY_COLORS = ['#ffb347', '#ff6f91', '#7ad7f0', '#f6e05e', '#c792ea', '#ffffff'];

const Butterflies = memo(function Butterflies() {
  return (
    <group>
      {BUTTERFLY_HOMES.map(([cx, cz], i) => {
        const r = 1.6 + (i % 3) * 0.7;
        const ph = i * 1.7;
        const path = (t) => [
          cx + Math.sin(t * 0.45 + ph) * r + Math.sin(t * 1.3 + ph) * 0.5,
          1.3 + Math.sin(t * 0.9 + ph) * 0.45 + Math.abs(Math.sin(t * 3 + ph)) * 0.1,
          cz + Math.cos(t * 0.38 + ph) * r + Math.cos(t * 1.1 + ph) * 0.5,
        ];
        return <Flapper key={i} color={BUTTERFLY_COLORS[i % BUTTERFLY_COLORS.length]} wing={[0.2, 0.15]} flap={15 + (i % 3)} path={path} />;
      })}
    </group>
  );
});

const Birds = memo(function Birds() {
  return (
    <IfInSessionMode deny="immersive-ar">
      <group>
        {Array.from({ length: 7 }, (_, i) => {
          const dir = i % 2 ? 1 : -1;
          const R = 38 + (i % 3) * 9;
          const ph = i * 0.9;
          const path = (t) => {
            const a = t * 0.07 * dir + ph;
            return [Math.cos(a) * R, 21 + (i % 4) * 2.2 + Math.sin(t * 0.5 + ph) * 1.2, -30 + Math.sin(a) * R];
          };
          return <Flapper key={i} color="#2c3138" wing={[0.9, 0.38]} flap={5.5} path={path} />;
        })}
      </group>
    </IfInSessionMode>
  );
});

/* ------------------------------------------------------------------ */
/*  Drifting clouds                                                     */
/* ------------------------------------------------------------------ */
const CLOUDS = Array.from({ length: 9 }, (_, i) => ({
  x: -170 + i * 42 + ((i * 37) % 20),
  y: 60 + ((i * 13) % 26),
  z: -150 + ((i * 53) % 110),
  s: 9 + ((i * 7) % 8),
}));
const PUFFS = [[0, 0, 0, 1], [1.1, -0.1, 0.2, 0.8], [-1.1, -0.15, -0.1, 0.78], [0.45, 0.45, 0, 0.7], [-0.5, 0.4, 0.1, 0.62]];

const Clouds = memo(function Clouds() {
  const root = useRef(null);
  useFrame((state, delta) => {
    const g = root.current;
    if (!g) return;
    g.children.forEach((c) => {
      c.position.x += Math.min(delta, 0.05) * 0.9;
      if (c.position.x > 190) c.position.x = -190;
    });
  });
  return (
    <IfInSessionMode deny="immersive-ar">
      <group ref={root}>
        {CLOUDS.map((c, i) => (
          <group key={i} position={[c.x, c.y, c.z]} scale={c.s}>
            {PUFFS.map(([px, py, pz, ps], j) => (
              <mesh key={j} position={[px, py, pz]} scale={[ps * 1.25, ps * 0.7, ps]}>
                <sphereGeometry args={[1, 12, 8]} />
                <meshBasicMaterial color="#fff3e2" fog={false} transparent opacity={0.93} depthWrite={false} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </IfInSessionMode>
  );
});

/* ------------------------------------------------------------------ */
/*  Everything pretty that never needs to be interactive                */
/* ------------------------------------------------------------------ */
export function Decor() {
  return (
    <group>
      <Bunting />
      <Posters />
      <Butterflies />
      <Birds />
      <Clouds />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Collectible paw tokens (gamification)                               */
/* ------------------------------------------------------------------ */
export const PAW_SPOTS = [
  [7.4, 3], [7.6, -5], [7.4, -19], [4.9, -26.5], [-4.2, -30], [-12, -33.5], [-19, -33.5], [-24, -29.5],
  [12, -33.5], [19, -33.5], [26, -29.5], [6.6, -45], [-6.6, -52], [0, -61],
];
export const PAW_COUNT = PAW_SPOTS.length;
const TOES = [[-0.15, 0.1], [-0.055, 0.19], [0.055, 0.19], [0.15, 0.1]];

function PawCoin() {
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.34, 0.34, 0.07, 28]} />
        <meshStandardMaterial color="#ffcf4a" emissive="#ff9d1a" emissiveIntensity={0.75} roughness={0.35} metalness={0.15} />
      </mesh>
      <mesh position={[0, -0.07, 0.045]} scale={[1, 0.78, 0.4]}>
        <sphereGeometry args={[0.15, 14, 10]} />
        <meshStandardMaterial color="#8a4b00" roughness={0.5} />
      </mesh>
      {TOES.map(([tx, ty], i) => (
        <mesh key={i} position={[tx, ty, 0.045]} scale={[1, 1, 0.45]}>
          <sphereGeometry args={[0.068, 10, 8]} />
          <meshStandardMaterial color="#8a4b00" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0, -0.02]}>
        <ringGeometry args={[0.42, 0.56, 28]} />
        <meshBasicMaterial color="#ffd36a" transparent opacity={0.35} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
      </mesh>
    </group>
  );
}

/** Walk into a coin to collect it (+XP). Calls onCollect(index). */
export function PawTokens({ game, onCollect }) {
  const refs = useRef([]);
  const state = useRef(PAW_SPOTS.map(() => ({ got: false, pop: 0 })));
  const cb = useRef(onCollect);
  useEffect(() => { cb.current = onCollect; }, [onCollect]);

  useFrame((s, delta) => {
    const t = s.clock.elapsedTime;
    const p = game.current.pos;
    for (let i = 0; i < PAW_SPOTS.length; i += 1) {
      const g = refs.current[i];
      if (!g) continue;
      const st = state.current[i];
      if (st.got) {
        st.pop += delta;
        const k = st.pop / 0.35;
        if (k >= 1) { g.visible = false; continue; }
        g.scale.setScalar(1 + k * 0.9);
        g.position.y = 1.15 + k * 1.2;
        g.rotation.y += delta * 14;
        continue;
      }
      g.rotation.y = t * 1.8 + i;
      g.position.y = 1.15 + Math.sin(t * 2.2 + i) * 0.12;
      if (Math.hypot(p.x - PAW_SPOTS[i][0], p.z - PAW_SPOTS[i][1]) < 1.5) {
        st.got = true;
        if (game.current.xrPos) sfx.at('collect', PAW_SPOTS[i][0], 1.15, PAW_SPOTS[i][1]); else sfx.collect();
        if (cb.current) cb.current(i);
      }
    }
  });

  return (
    <group>
      {PAW_SPOTS.map(([x, z], i) => (
        <group key={i} ref={(el) => { refs.current[i] = el; }} position={[x, 1.15, z]}>
          <PawCoin />
        </group>
      ))}
    </group>
  );
}
