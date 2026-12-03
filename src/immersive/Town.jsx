import { useFrame } from '@react-three/fiber';
import { Sparkles, useGLTF } from '@react-three/drei';
import { IfInSessionMode, useXR } from '@react-three/xr';
import React, { memo, useMemo, useRef } from 'react';
import { BackSide, Color, Object3D, Vector3 } from 'three';
import { CITY_S, M, MOOD, ROAD_TOP } from './config.js';
import { BUILDINGS, CROSS_Z, LAMPS, PARKED, ROAD_TILES, TREES, WALKERS } from './layout.js';
import { Model, Walker } from './actors.jsx';
import { Decor } from './Ambience.jsx';
import { STOP_LINE } from './traffic.js';
import { CarModel, Cruiser, SignalHead } from './Vehicles.jsx';

const SIDEWALK_Y = 0.05;

/* ---------------------- sun, sky, fog, ambient -------------------- */
export function Lighting({ focus, intensity = 1 }) {
  const light = useRef(null);
  const target = useMemo(() => new Object3D(), []);
  const xrMode = useXR((st) => st.mode);
  const shadowSize = xrMode ? 1024 : 2048; // lighter shadow map in headsets
  useFrame(() => {
    if (!light.current) return;
    const f = focus?.current ?? { x: 0, z: 0 };
    target.position.set(f.x, 0, f.z);
    light.current.position.set(f.x - 26, 22, f.z + 16);
    target.updateMatrixWorld();
  });
  return (
    <>
      <hemisphereLight args={['#ffeccf', '#9bb585', 1.5 * intensity]} />
      <ambientLight intensity={0.5 * intensity} color="#ffe3c4" />
      <directionalLight
        key={shadowSize}
        ref={light}
        target={target}
        color={MOOD.sun}
        intensity={2.7 * intensity}
        castShadow={xrMode !== 'immersive-ar'}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-camera-near={1}
        shadow-camera-far={90}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />
      <directionalLight position={[22, 10, -18]} intensity={0.55 * intensity} color="#9cc4ff" />
      <primitive object={target} />
    </>
  );
}

const SKY_VERT = `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * p;
  gl_Position.z = gl_Position.w; // always at the far plane
}`;
const SKY_FRAG = `
varying vec3 vDir;
uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHorizon; uniform vec3 uSun; uniform vec3 uSunDir;
void main() {
  float h = clamp(vDir.y, -0.2, 1.0);
  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
  col = mix(col, uTop, smoothstep(0.22, 0.85, h));
  float s = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
  col += uSun * (pow(s, 6.0) * 0.28 + pow(s, 90.0) * 0.5);
  col = min(col, vec3(0.97));
  gl_FragColor = vec4(col, 1.0);
}`;

export function SkyAndFog({ dusk = 0 }) {
  const uniforms = useMemo(() => ({
    uTop: { value: new Color('#6fa6e6') },
    uMid: { value: new Color('#b9d6f0') },
    uHorizon: { value: new Color('#ffd7a3') },
    uSun: { value: new Color('#ffb36b') },
    uSunDir: { value: new Vector3(-0.8, 0.22, -0.5) },
  }), []);
  useFrame(() => {
    const k = dusk;
    uniforms.uTop.value.set(k ? '#5b7bc9' : '#6fa6e6');
    uniforms.uMid.value.set(k ? '#e8b3a0' : '#b9d6f0');
    uniforms.uHorizon.value.set(k ? '#ffb27a' : '#ffd7a3');
  });
  return (
    <IfInSessionMode deny="immersive-ar">
      <mesh renderOrder={-10} frustumCulled={false} scale={300}>
        <sphereGeometry args={[1, 32, 20]} />
        <shaderMaterial
          vertexShader={SKY_VERT}
          fragmentShader={SKY_FRAG}
          uniforms={uniforms}
          side={BackSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>
      <fog attach="fog" args={[MOOD.fog, 60, 210]} />
    </IfInSessionMode>
  );
}

/* ------------------------------ ground ---------------------------- */
function Ground() {
  return (
    <group>
      <IfInSessionMode deny="immersive-ar">
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, -30]} receiveShadow>
          <planeGeometry args={[420, 420]} />
          <meshStandardMaterial color={MOOD.ground} roughness={1} />
        </mesh>
      </IfInSessionMode>
      {/* AR table view: a diorama base instead of the endless ground plane */}
      <IfInSessionMode allow="immersive-ar">
        <mesh position={[0, -0.6, -33]}>
          <boxGeometry args={[86, 1.1, 112]} />
          <meshStandardMaterial color={MOOD.ground} roughness={1} />
        </mesh>
      </IfInSessionMode>
      {/* sidewalks */}
      {[-1, 1].map((side) => (
        <mesh key={`m${side}`} position={[side * 6.25, SIDEWALK_Y / 2, -22.5]} receiveShadow>
          <boxGeometry args={[5.5, SIDEWALK_Y, 88]} />
          <meshStandardMaterial color={MOOD.sidewalk} roughness={1} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={`c${side}`} position={[0, SIDEWALK_Y / 2, CROSS_Z + side * 6.0]} receiveShadow>
          <boxGeometry args={[84, SIDEWALK_Y, 5.0]} />
          <meshStandardMaterial color={MOOD.sidewalk} roughness={1} />
        </mesh>
      ))}
      {/* the road surface covers the sidewalk where they cross */}
    </group>
  );
}

/* ------------------------------ roads ----------------------------- */
const Roads = memo(function Roads() {
  return (
    <group position={[0, 0.06, 0]}>
      {ROAD_TILES.map((tile, i) => (
        <Model
          key={i}
          url={M(tile.key)}
          position={[tile.x, 0, tile.z]}
          rotation={[0, tile.axis === 'x' ? Math.PI / 2 : 0, 0]}
          scale={CITY_S}
          cast={false}
        />
      ))}
    </group>
  );
});

/* ---------------------------- buildings --------------------------- */
const Buildings = memo(function Buildings() {
  return (
    <group>
      {BUILDINGS.map((b, i) => (
        <Model key={i} url={M(b.key)} position={[b.x, 0, b.z]} rotation={[0, b.ry, 0]} scale={b.s} />
      ))}
    </group>
  );
});

const Trees = memo(function Trees() {
  return (
    <group>
      {TREES.map((t, i) => (
        <Model key={i} url={M(t.key)} position={[t.x, SIDEWALK_Y, t.z]} rotation={[0, (i * 1.7) % 6.28, 0]} scale={t.s} />
      ))}
    </group>
  );
});

const Lamps = memo(function Lamps() {
  return (
    <group>
      {LAMPS.map((l, i) => (
        <Model key={i} url={M('roads/light-curved')} position={[l.x, SIDEWALK_Y, l.z]} rotation={[0, l.ry, 0]} scale={CITY_S} />
      ))}
    </group>
  );
});

const Props = memo(function Props() {
  return (
    <group>
      {PARKED.map((p, i) => (
        <CarModel key={i} model={p.key} position={[p.x, ROAD_TOP, p.z]} rotation={[0, p.ry, 0]} />
      ))}
      {/* traffic lights at the crossroad */}
      <Model url={M('roads/traffic-light')} position={[3.9, SIDEWALK_Y, CROSS_Z + 3.9]} rotation={[0, Math.PI, 0]} scale={CITY_S * 0.8} />
      <Model url={M('roads/traffic-light')} position={[-3.9, SIDEWALK_Y, CROSS_Z - 3.9]} rotation={[0, 0, 0]} scale={CITY_S * 0.8} />
      <Model url={M('roads/road-sign-warning')} position={[4.6, SIDEWALK_Y, 3.0]} rotation={[0, Math.PI, 0]} scale={CITY_S * 0.9} />
      <Model url={M('roads/dumpster')} position={[-13.5, 0.05, -2.2]} rotation={[0, 0.3, 0]} scale={CITY_S * 0.7} />
      {/* cones around a pretend roadworks patch on the cross street */}
      {[[-18.5, CROSS_Z + 1.2], [-17.2, CROSS_Z + 2.4], [-16.0, CROSS_Z + 1.2]].map(([x, z], i) => (
        <Model key={i} url={M('roads/construction-cone')} position={[x, 0.06, z]} scale={CITY_S * 0.7} />
      ))}
      {/* benches along the sidewalk */}
      <Model url={M('props/benchcushion')} position={[7.7, SIDEWALK_Y, 11]} rotation={[0, -Math.PI / 2, 0]} scale={1.9} />
      <Model url={M('props/benchcushion')} position={[-7.7, SIDEWALK_Y, -33]} rotation={[0, Math.PI / 2, 0]} scale={1.9} />
      <Model url={M('props/benchcushion')} position={[7.7, SIDEWALK_Y, -45]} rotation={[0, -Math.PI / 2, 0]} scale={1.9} />
      {/* hedges and flowers in front of the suburban houses */}
      {[[-10.9, 17.5], [-10.9, 8.5], [-10.9, -7.5], [10.9, 8], [10.9, -1], [10.9, 18]].map(([x, z], i) => (
        <group key={i} position={[x, SIDEWALK_Y, z]}>
          <Model url={M('nature/plant-bush')} position={[0, 0, -2]} scale={1.1} />
          <Model url={M('nature/flower-redc')} position={[0, 0, 0]} scale={3.2} />
          <Model url={M('nature/flower-yellowc')} position={[0.7, 0, 0.8]} scale={3.4} />
          <Model url={M('nature/flower-purplec')} position={[-0.6, 0, 1.2]} scale={3.0} />
        </group>
      ))}
    </group>
  );
});

/* ------------------------------ town ------------------------------ */
/**
 * Traffic keeps LEFT (India). Lane x=+1.85 flows toward +z, lane x=-1.85 toward -z.
 * Cars follow each other (IDM), stop at the red light and slow down for pedestrians.
 */
const TRAFFIC = [
  { model: 'cars/taxi', lane: 1.85, dir: 1, cruise: 8, offset: 0.05 },
  { model: 'cars/police', lane: 1.85, dir: 1, cruise: 9.5, offset: 0.42, siren: true },
  { model: 'cars/sedan', lane: 1.85, dir: 1, cruise: 7.5, offset: 0.78 },
  { model: 'cars/delivery', lane: -1.85, dir: -1, cruise: 7, offset: 0.12 },
  { model: 'cars/suv', lane: -1.85, dir: -1, cruise: 8.5, offset: 0.5 },
  { model: 'cars/van', lane: -1.85, dir: -1, cruise: 7.8, offset: 0.85 },
];

export function Town({ ambient = true, traffic = true, game }) {
  return (
    <group>
      <Ground />
      <Roads />
      <Buildings />
      <Trees />
      <Lamps />
      <Props />
      <Decor />
      <SignalHead position={[3.9, 0, STOP_LINE.fwd]} ry={Math.PI} kind="main" />
      <SignalHead position={[-3.9, 0, STOP_LINE.back]} ry={0} kind="main" />
      {ambient && WALKERS.map((w, i) => <Walker key={i} {...w} />)}
      {traffic && TRAFFIC.map((c, i) => <Cruiser key={i} {...c} game={game} />)}
      <Sparkles count={70} scale={[40, 9, 60]} position={[0, 4, -26]} size={2.2} speed={0.12} color="#ffe2b0" opacity={0.55} />
    </group>
  );
}

export function preloadTown() {
  const keys = new Set();
  BUILDINGS.forEach((b) => keys.add(b.key));
  TREES.forEach((t) => keys.add(t.key));
  ROAD_TILES.forEach((t) => keys.add(t.key));
  PARKED.forEach((p) => keys.add(p.key));
  ['roads/light-curved', 'roads/traffic-light', 'cars/taxi', 'cars/delivery', 'cars/police', 'cars/ambulance', 'cars/sedan', 'cars/suv', 'cars/van',
    'nature/plant-bush', 'props/benchcushion'].forEach((k) => keys.add(k));
  keys.forEach((k) => useGLTF.preload(M(k)));
}
