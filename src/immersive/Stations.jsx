import { useFrame } from '@react-three/fiber';
import { Float, Html, Sparkles, Text, useGLTF } from '@react-three/drei';
import React, { createContext, memo, useContext, useRef } from 'react';
import { AdditiveBlending, DoubleSide } from 'three';
import { Character, Model, Pet } from './actors.jsx';
import { CHAR_S, CITY_S, FONT, FONT_BOLD, M, STATIONS, WALK_TOP } from './config.js';
import { CarModel } from './Vehicles.jsx';
import { FACE, STATION_BUILDINGS } from './layout.js';
import { localizeDeep, translate } from '../i18n.js';

const StationLanguageContext = createContext("en");

/* ----------------------------- helpers ---------------------------- */
function Box({ p = [0, 0, 0], s = [1, 1, 1], c = '#ffffff', r = [0, 0, 0], rough = 0.78, e, ei = 1, cast = true }) {
  return (
    <mesh position={p} rotation={r} castShadow={cast} receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} roughness={rough} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0} />
    </mesh>
  );
}

function Cyl({ p = [0, 0, 0], r = 0.1, h = 1, c = '#ffffff', rot = [0, 0, 0], seg = 20, e, ei = 1, rough = 0.7, cast = true }) {
  return (
    <mesh position={p} rotation={rot} castShadow={cast} receiveShadow>
      <cylinderGeometry args={[r, r, h, seg]} />
      <meshStandardMaterial color={c} roughness={rough} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0} />
    </mesh>
  );
}

function Label({ p, size = 0.4, color = '#ffffff', children, bold = true, max = 6, rot = [0, 0, 0], outline }) {
  const language = useContext(StationLanguageContext);
  const text = translate(language, String(children));
  if (language !== "en") {
    return (
      <Html transform center position={p} rotation={rot} distanceFactor={7} zIndexRange={[1001, 0]}>
        <div className="station-html-label" style={{ color, fontSize: `${Math.max(11, size * 120)}px`, maxWidth: `${Math.max(120, max * 90)}px` }}>
          {text}
        </div>
      </Html>
    );
  }
  return (
    <Text
      position={p}
      rotation={rot}
      font={bold ? FONT_BOLD : FONT}
      fontSize={size}
      color={color}
      anchorX="center"
      anchorY="middle"
      maxWidth={max}
      textAlign="center"
      outlineWidth={outline ? size * 0.06 : 0}
      outlineColor={outline || '#000'}
    >
      {text}
    </Text>
  );
}

function Cross({ p, size = 1, color = '#e5343f', depth = 0.08, e, ei = 1.4 }) {
  return (
    <group position={p}>
      <Box s={[size, size * 0.32, depth]} c={color} e={e} ei={ei} cast={false} />
      <Box s={[size * 0.32, size, depth]} c={color} e={e} ei={ei} cast={false} />
    </group>
  );
}

function Paw({ p, size = 1, color = '#ffb62e', rot = [-Math.PI / 2, 0, 0], e }) {
  const dots = [[-0.52, 0.33, 0.2], [-0.18, 0.62, 0.2], [0.18, 0.62, 0.2], [0.52, 0.33, 0.2]];
  return (
    <group position={p} rotation={rot} scale={size}>
      <mesh><circleGeometry args={[0.38, 20]} /><meshStandardMaterial color={color} emissive={e || '#000'} emissiveIntensity={e ? 1 : 0} /></mesh>
      {dots.map(([x, y], i) => (
        <mesh key={i} position={[x, y - 0.1, 0]}>
          <circleGeometry args={[0.17, 14]} />
          <meshStandardMaterial color={color} emissive={e || '#000'} emissiveIntensity={e ? 1 : 0} />
        </mesh>
      ))}
    </group>
  );
}

/** Invisible, generous click target (desktop click and XR pointer). */
function HitZone({ station, onSelect, radius = 3.2, height = 4, position = [0, 2, 0] }) {
  return (
    <mesh
      position={position}
      onClick={(e) => { e.stopPropagation(); onSelect?.(station.id); }}
    >
      <cylinderGeometry args={[radius, radius, height, 16]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

/* ------------------------ 1. FIRST-AID POST ----------------------- */
function WaterStream({ active, position }) {
  const ref = useRef(null);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.visible = active;
    if (active) {
      ref.current.material.opacity = 0.5 + Math.sin(state.clock.elapsedTime * 28) * 0.12;
      ref.current.scale.x = 1 + Math.sin(state.clock.elapsedTime * 19) * 0.2;
    }
  });
  return (
    <group position={position}>
      <mesh ref={ref} visible={false}>
        <cylinderGeometry args={[0.03, 0.05, 0.62, 10]} />
        <meshBasicMaterial color="#8fe9ff" transparent opacity={0.55} />
      </mesh>
      {active && <Sparkles count={26} scale={[0.5, 0.7, 0.5]} position={[0, -0.25, 0]} size={5} speed={2.4} color="#bff4ff" />}
    </group>
  );
}

function FirstAidPost({ flushing }) {
  const red = '#e5343f';
  return (
    <group>
      <Box p={[0, 0.07, 0]} s={[7.4, 0.14, 5.4]} c="#cfdde0" cast={false} />
      {[[-3.2, -2.1], [3.2, -2.1], [-3.2, 2.1], [3.2, 2.1]].map(([x, z], i) => (
        <Cyl key={i} p={[x, 1.65, z]} r={0.09} h={3.1} c="#f1f4f4" />
      ))}
      <Box p={[0, 3.25, 0]} s={[7.2, 0.22, 5.2]} c="#f7f8f8" />
      {[-2.7, -1.35, 0, 1.35, 2.7].map((x) => (
        <Box key={x} p={[x, 3.38, 0]} s={[0.68, 0.06, 5.22]} c={red} cast={false} />
      ))}
      <Box p={[0, 2.9, 2.62]} s={[7.2, 0.52, 0.12]} c={red} />
      <Label p={[0, 2.9, 2.7]} size={0.34} color="#ffffff">FIRST-AID POST</Label>
      <Cross p={[-3.05, 2.9, 2.7]} size={0.42} color="#ffffff" depth={0.04} />
      <Cross p={[3.05, 2.9, 2.7]} size={0.42} color="#ffffff" depth={0.04} />

      {/* back wall + red cross */}
      <Box p={[0, 1.6, -2.3]} s={[6.8, 2.9, 0.16]} c="#def3ef" />
      <Cross p={[1.6, 2.15, -2.2]} size={1.25} />
      {/* poster */}
      <Box p={[-1.5, 2.45, -2.2]} s={[2.6, 1.05, 0.06]} c="#ffffff" cast={false} />
      <Label p={[-1.5, 2.65, -2.16]} size={0.2} color="#b0141f" max={2.4}>WASH 15+ MIN</Label>
      <Label p={[-1.5, 2.3, -2.16]} size={0.14} color="#27444a" bold={false} max={2.4}>SOAP + RUNNING WATER</Label>

      {/* sink counter, tap and water */}
      <Box p={[-1.5, 0.62, -1.78]} s={[3.2, 0.96, 0.8]} c="#ffffff" />
      <Box p={[-1.5, 1.12, -1.78]} s={[1.3, 0.06, 0.55]} c="#7bb6c9" cast={false} rough={0.2} />
      <Cyl p={[-1.5, 1.45, -2.1]} r={0.05} h={0.62} c="#c5d4d8" />
      <Box p={[-1.5, 1.74, -1.95]} s={[0.09, 0.09, 0.42]} c="#c5d4d8" />
      <WaterStream active={flushing} position={[-1.5, 1.46, -1.78]} />
      {/* supplies */}
      <Box p={[0.9, 0.95, -1.85]} s={[0.85, 0.4, 0.5]} c="#ffffff" />
      <Cross p={[0.9, 0.95, -1.59]} size={0.3} color="#2fbf71" depth={0.03} />
      <Box p={[2.5, 1.0, -1.9]} s={[1.2, 1.86, 0.5]} c="#ffffff" />
      <Cross p={[2.5, 1.35, -1.64]} size={0.55} color="#2fbf71" depth={0.04} />
      <Model url={M('chars/aid-defibrillator-green')} position={[2.5, 0.3, -1.3]} scale={3.1} />
      <Model url={M('props/benchcushion')} position={[0.4, 0.14, 1.65]} rotation={[0, Math.PI, 0]} scale={2.1} />

      <Character variant="female-e" anim="idle" position={[-0.5, 0.14, 0.2]} rotation={[0, 2.3, 0]} />
      {/* flags & planters */}
      {[-3.4, 3.4].map((x) => (
        <group key={x} position={[x, 0, 2.9]}>
          <Cyl p={[0, 2.0, 0]} r={0.04} h={4} c="#c9d3d6" />
          <Box p={[0.45, 3.5, 0]} s={[0.9, 0.55, 0.03]} c={red} cast={false} />
        </group>
      ))}
      <Model url={M('suburb/planter')} position={[-4.2, 0.05, 1.2]} rotation={[0, Math.PI / 2, 0]} scale={2.1} />
      <Model url={M('suburb/planter')} position={[4.2, 0.05, 1.2]} rotation={[0, Math.PI / 2, 0]} scale={2.1} />
    </group>
  );
}

/* --------------------------- 2. VET CLINIC ------------------------ */
function VetClinic() {
  const b = STATION_BUILDINGS.vet;
  return (
    <group>
      <Model url={M(b.key)} scale={CITY_S} />
      <Model url={M('city/detail-awning-wide')} position={[0, 0.0, 3.0]} scale={CITY_S} />
      {/* fascia sign */}
      <Box p={[0, 3.55, 4.0]} s={[5.6, 1.0, 0.22]} c="#2b8c88" />
      <Box p={[0, 3.55, 4.13]} s={[5.4, 0.86, 0.04]} c="#37a9a2" cast={false} />
      <Label p={[0.35, 3.58, 4.2]} size={0.46} color="#ffffff" outline="#14504d">VET CARE CLINIC</Label>
      <Paw p={[-2.25, 3.56, 4.2]} size={0.58} color="#ffc247" rot={[0, 0, 0]} />
      {/* A-frame vaccine board */}
      <group position={[2.9, 0, 5.6]} rotation={[0, -0.35, 0]}>
        <Box p={[0, 0.72, 0.18]} s={[1.5, 1.45, 0.07]} c="#fff7e0" r={[-0.14, 0, 0]} />
        <Box p={[0, 0.72, -0.18]} s={[1.5, 1.45, 0.07]} c="#ece1c1" r={[0.14, 0, 0]} />
        <Label p={[0, 1.08, 0.27]} size={0.17} color="#b0141f" max={1.3} rot={[-0.14, 0, 0]}>FREE RABIES</Label>
        <Label p={[0, 0.82, 0.275]} size={0.17} color="#b0141f" max={1.3} rot={[-0.14, 0, 0]}>VACCINE</Label>
        <Label p={[0, 0.5, 0.28]} size={0.12} color="#2c4a4f" bold={false} max={1.3} rot={[-0.14, 0, 0]}>DOGS + CATS · TODAY</Label>
      </group>
      <Model url={M('suburb/planter')} position={[-3.2, 0.05, 4.9]} rotation={[0, 0, 0]} scale={2.3} />
      <Model url={M('suburb/planter')} position={[3.2, 0.05, 4.6]} rotation={[0, 0, 0]} scale={2.3} />
      {/* pawprints leading to the door */}
      {[[-0.5, 4.7], [0.1, 5.4], [-0.45, 6.1], [0.15, 6.8]].map(([x, z], i) => (
        <Paw key={i} p={[x, 0.07, z]} size={0.34} color="#9c8f7b" rot={[-Math.PI / 2, 0, i % 2 ? 0.4 : -0.2]} />
      ))}
      {/* patients, owner and vet */}
      <Pet kind="dog" anim="idle" position={[-1.5, 0.05, 5.6]} rotation={[0, 0.5, 0]} scale={0.58} />
      <Pet kind="cat" anim="idle" position={[1.1, 0.05, 6.4]} rotation={[0, -0.4, 0]} scale={0.55} />
      <Character variant="female-b" anim="idle" position={[-2.6, 0.05, 6.4]} rotation={[0, 0.7, 0]} />
      <Character variant="male-e" anim="interact-right" position={[-0.2, 0.05, 6.5]} rotation={[0, -2.5, 0]} />
    </group>
  );
}

/* ------------------------- 3. HEALTH CLINIC ----------------------- */
export function Strobe({ position }) {
  const red = useRef(null);
  const blue = useRef(null);
  useFrame((state) => {
    const t = Math.floor(state.clock.elapsedTime * 4) % 2;
    if (red.current) red.current.intensity = t ? 7 : 0.4;
    if (blue.current) blue.current.intensity = t ? 0.4 : 7;
  });
  return (
    <group position={position}>
      <pointLight ref={red} position={[0.5, 0, 0]} color="#ff3040" distance={9} intensity={6} />
      <pointLight ref={blue} position={[-0.5, 0, 0]} color="#3070ff" distance={9} intensity={6} />
    </group>
  );
}

function HealthClinic() {
  const b = STATION_BUILDINGS.clinic;
  return (
    <group>
      <Model url={M(b.key)} scale={CITY_S} />
      <Model url={M('city/detail-overhang-wide')} position={[0, 0, 3.0]} scale={CITY_S} />
      {/* facade sign + rooftop cross */}
      <Box p={[0, 4.55, 3.7]} s={[6.4, 1.0, 0.2]} c="#ffffff" />
      <Label p={[0.4, 4.58, 3.82]} size={0.5} color="#17794a" outline="#ffffff">HEALTH CLINIC</Label>
      <Cross p={[-2.5, 4.57, 3.82]} size={0.7} color="#2fbf71" depth={0.06} />
      <Float speed={1.4} floatIntensity={0.25} rotationIntensity={0.1}>
        <Cross p={[0, 7.8, 0.5]} size={2.2} color="#2fe08a" depth={0.55} e="#2fe08a" ei={1.4} />
      </Float>
      <Box p={[0, 6.5, 3.2]} s={[9, 0.5, 0.3]} c="#e8f4ef" cast={false} />
      {/* ambulance parked in front */}
      <group position={[-9.5, WALK_TOP, 6.8]} rotation={[0, Math.PI / 2 + 0.1, 0]}>
        <CarModel model="cars/ambulance" siren />
      </group>
      {/* staff and patient */}
      <Character variant="female-e" anim="idle" position={[-2.3, 0.05, 5.2]} rotation={[0, 0.3, 0]} />
      <Character variant="male-d" anim="interact-left" position={[-0.9, 0.05, 5.4]} rotation={[0, -0.6, 0]} />
      <Model url={M('chars/wheelchair')} position={[2.6, 0.05, 5.4]} rotation={[0, -0.4, 0]} scale={CHAR_S} />
      <Character variant="male-a" anim="wheelchair-sit" position={[2.6, 0.05, 5.4]} rotation={[0, -0.4, 0]} />
      <Model url={M('chars/aid-defibrillator-green')} position={[4.4, 1.6, 3.62]} scale={3.2} />
      <Model url={M('props/benchcushion')} position={[-4.6, 0.05, 4.6]} rotation={[0, 0.0, 0]} scale={2.1} />
      <Model url={M('props/pottedplant')} position={[4.8, 0.05, 4.7]} scale={2.2} />
      <Model url={M('suburb/planter')} position={[-5.6, 0.05, 4.2]} scale={2.1} />
    </group>
  );
}

/* ------------------------ 4. ONE HEALTH HUB ----------------------- */
function Pillar({ position, color, label, children }) {
  return (
    <group position={position}>
      <Cyl p={[0, 0.5, 0]} r={1.0} h={1.0} c={color} />
      <Cyl p={[0, 1.04, 0]} r={1.08} h={0.12} c="#ffffff" />
      <Label p={[0, 0.58, 1.02]} size={0.22} color="#ffffff" max={2} outline="#222222">{label}</Label>
      {children}
    </group>
  );
}

function Flag({ position, color }) {
  const ref = useRef(null);
  useFrame((state) => { if (ref.current) ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 2.2 + position[0]) * 0.18; });
  return (
    <group position={position}>
      <Cyl p={[0, 2.6, 0]} r={0.05} h={5.2} c="#cfd6d8" />
      <group ref={ref} position={[0, 4.5, 0]}>
        <Box p={[0.65, 0, 0]} s={[1.3, 0.8, 0.03]} c={color} cast={false} />
      </group>
    </group>
  );
}

function OneHealthHub() {
  return (
    <group>
      {/* plaza paving */}
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[13, 13, 0.1, 64]} />
        <meshStandardMaterial color="#eadfc9" roughness={1} />
      </mesh>
      <mesh position={[0, 0.11, 0]} receiveShadow>
        <cylinderGeometry args={[7.2, 7.2, 0.06, 64]} />
        <meshStandardMaterial color="#d3ead9" roughness={1} />
      </mesh>
      <mesh position={[0, 0.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[6.6, 6.9, 64]} />
        <meshBasicMaterial color="#b79aff" transparent opacity={0.8} />
      </mesh>

      {/* three pillars of One Health */}
      <Pillar position={[0, 0.1, 2.8]} color="#29a7a0" label="HUMAN">
        <Character variant="female-b" anim="emote-yes" position={[0, 1.1, 0]} rotation={[0, Math.PI, 0]} scale={1.9} />
      </Pillar>
      <Pillar position={[-2.7, 0.1, -1.6]} color="#e6a23a" label="ANIMAL">
        <Pet kind="dog" anim="dance" position={[0, 1.1, 0]} rotation={[0, 0.9, 0]} scale={0.62} />
      </Pillar>
      <Pillar position={[2.7, 0.1, -1.6]} color="#4aa35c" label="ENVIRONMENT">
        <Model url={M('nature/tree-small')} position={[0, 1.1, 0]} scale={1.5} />
      </Pillar>
      <Float speed={1.5} floatIntensity={0.35} rotationIntensity={0.4}>
        <mesh position={[0, 3.3, 0]}>
          <icosahedronGeometry args={[0.55, 1]} />
          <meshStandardMaterial color="#d9c8ff" emissive="#9b72ff" emissiveIntensity={2.2} roughness={0.25} />
        </mesh>
      </Float>
      <mesh position={[0, 3.3, 0]} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[1.0, 0.04, 10, 48]} />
        <meshBasicMaterial color="#c3a8ff" transparent opacity={0.8} blending={AdditiveBlending} />
      </mesh>
      <Label p={[0, 4.4, 0]} size={0.34} color="#ffffff" outline="#3a2672">ONE HEALTH</Label>

      {/* entry arch */}
      <group position={[0, 0, 8.6]}>
        <Box p={[-5.4, 2.7, 0]} s={[0.9, 5.4, 0.9]} c="#6c5aa8" />
        <Box p={[5.4, 2.7, 0]} s={[0.9, 5.4, 0.9]} c="#6c5aa8" />
        <Box p={[0, 5.55, 0]} s={[11.7, 1.3, 0.9]} c="#8b73d9" />
        <Box p={[0, 5.55, 0.48]} s={[11.2, 1.05, 0.05]} c="#f3eeff" cast={false} />
        <Label p={[0.4, 5.58, 0.54]} size={0.52} color="#4b2e95">ONE HEALTH HUB</Label>
        <Paw p={[-4.2, 5.58, 0.54]} size={0.62} color="#8b73d9" rot={[0, 0, 0]} />
        <Cross p={[4.4, 5.58, 0.54]} size={0.7} color="#2fbf71" depth={0.04} />
      </group>

      <Flag position={[-7.6, 0.1, 6.6]} color="#29a7a0" />
      <Flag position={[7.6, 0.1, 6.6]} color="#e6a23a" />
      <Flag position={[-9.2, 0.1, -3]} color="#4aa35c" />
      <Flag position={[9.2, 0.1, -3]} color="#b79aff" />

      {/* benches, flowers, community */}
      {[0.6, 2.1, 4.1, 5.6].map((a, i) => (
        <Model key={i} url={M('props/benchcushion')} position={[Math.sin(a + 3.3) * 10.2, 0.1, Math.cos(a + 3.3) * 10.2]} rotation={[0, a + 3.3 + Math.PI, 0]} scale={2.1} />
      ))}
      {[[-5.5, 5.5], [5.5, 5.5], [-8, 1], [8, 1]].map(([x, z], i) => (
        <group key={i} position={[x, 0.1, z]}>
          <Model url={M('nature/plant-bushlarge')} scale={1.2} />
          <Model url={M('nature/flower-redc')} position={[0.9, 0, 0.5]} scale={3.2} />
          <Model url={M('nature/flower-yellowa')} position={[-0.8, 0, 0.9]} scale={3.2} />
          <Model url={M('nature/flower-purplea')} position={[0.2, 0, -0.9]} scale={3.2} />
        </group>
      ))}
      <Character variant="male-c" anim="emote-yes" position={[-4.4, 0.1, 5.0]} rotation={[0, 2.6, 0]} />
      <Character variant="female-d" anim="idle" position={[-3.3, 0.1, 5.7]} rotation={[0, 3.4, 0]} />
      <Character variant="male-f" anim="idle" position={[4.6, 0.1, 5.0]} rotation={[0, -2.6, 0]} />
      <Character variant="female-f" anim="emote-yes" position={[3.5, 0.1, 5.8]} rotation={[0, -3.4, 0]} />
      <Character variant="female-a" anim="idle" position={[-6.8, 0.1, -1.4]} rotation={[0, 1.4, 0]} scale={1.8} />
      <Character variant="male-b" anim="idle" position={[6.8, 0.1, -1.0]} rotation={[0, -1.4, 0]} />
      <Pet kind="cat" anim="idle" position={[-5.6, 0.1, -3.6]} scale={0.5} />
    </group>
  );
}

/* ---------------------- objective beacon & pin -------------------- */
function Beacon({ station }) {
  const ring = useRef(null);
  const beam = useRef(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ring.current) {
      const s = 1 + Math.sin(t * 2.4) * 0.06;
      ring.current.scale.set(s, s, s);
    }
    if (beam.current) beam.current.material.opacity = 0.2 + Math.sin(t * 2) * 0.05;
  });
  return (
    <group position={[station.stand[0], 0, station.stand[1]]}>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}>
        <ringGeometry args={[1.5, 1.8, 48]} />
        <meshBasicMaterial color={station.accent} transparent opacity={0.9} side={DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
        <circleGeometry args={[1.5, 40]} />
        <meshBasicMaterial color={station.accent} transparent opacity={0.22} />
      </mesh>
      <mesh ref={beam} position={[0, 9, 0]}>
        <cylinderGeometry args={[0.9, 1.5, 18, 24, 1, true]} />
        <meshBasicMaterial color={station.accent} transparent opacity={0.22} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
      </mesh>
      <Sparkles count={26} scale={[2.6, 5, 2.6]} position={[0, 2.4, 0]} size={4} speed={0.8} color={station.accent} />
    </group>
  );
}

export function ObjectivePin({ station, focus }) {
  const label = useRef(null);
  useFrame(() => {
    if (!label.current || !focus?.current) return;
    const dx = station.stand[0] - focus.current.x;
    const dz = station.stand[1] - focus.current.z;
    label.current.textContent = `${Math.round(Math.hypot(dx, dz))} m`;
  });
  return (
    <Html position={[station.stand[0], 5.2, station.stand[1]]} center zIndexRange={[8, 0]} style={{ pointerEvents: 'none' }}>
      <div className="world-pin" style={{ '--pin': station.accent }}>
        <span className="pin-dot" />
        <span className="pin-text"><b>{station.place}</b><i ref={label}>—</i></span>
      </div>
    </Html>
  );
}

/* ------------------------------ export ---------------------------- */
const place = (station) => ({ position: [station.at[0], 0, station.at[1]] });

export const Stations = memo(function Stations({ objective, completed, flushing, onSelect, focus, showPins = true, language = "en" }) {
  const localized = localizeDeep(STATIONS, language);
  const [s1, s2, s3, s4] = localized;
  const active = localized.find((s) => s.id === objective);
  return (
    <StationLanguageContext.Provider value={language}>
    <group>
      <group {...place(s1)} rotation={[0, FACE.W, 0]}>
        <FirstAidPost flushing={flushing} />
        <HitZone station={s1} onSelect={onSelect} radius={4} position={[0, 2, 1.5]} />
      </group>
      <group {...place(s2)}>
        <VetClinic />
        <HitZone station={s2} onSelect={onSelect} radius={3.5} position={[0, 2, 5.5]} />
      </group>
      <group {...place(s3)}>
        <HealthClinic />
        <HitZone station={s3} onSelect={onSelect} radius={3.5} position={[0, 2, 5.5]} />
      </group>
      <group {...place(s4)}>
        <OneHealthHub />
        <HitZone station={s4} onSelect={onSelect} radius={5} position={[0, 2, 0]} />
      </group>
      {/* tiny green ticks on completed locations */}
      {STATIONS.filter((s) => completed.includes(s.id)).map((s) => (
        <group key={s.id} position={[s.stand[0], 0.14, s.stand[1]]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.3, 1.5, 40]} />
            <meshBasicMaterial color="#59e39a" transparent opacity={0.8} />
          </mesh>
        </group>
      ))}
      {active && <Beacon station={active} />}
      {active && showPins && <ObjectivePin station={active} focus={focus} />}
    </group>
    </StationLanguageContext.Provider>
  );
});

export function preloadStations() {
  ['city/building-c', 'city/building-e', 'city/detail-awning-wide', 'city/detail-overhang-wide',
    'cars/ambulance', 'chars/wheelchair', 'chars/aid-defibrillator-green', 'nature/tree-small',
    'suburb/planter', 'props/pottedplant'].forEach((k) => useGLTF.preload(M(k)));
}
