import { Html, Text } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useXR, useXRHitTest } from '@react-three/xr';
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';
import { BOUNDS, FONT, FONT_BOLD, STATIONS } from '../config.js';
import { groundY, resolveCollisions } from '../layout.js';
import { setListener, sfx } from '../sfx.js';
import { pulse, setXRSession } from './xrUtil.js';
import { localizeDeep, translate } from '../../i18n.js';

const XRLanguageContext = createContext('en');

/* ============================================================
   XR rig: thumbstick locomotion, snap turn, trigger/grip actions,
   flush hold + haptics, spatial beacon ping, audio listener.
   Mounted for any XR session; only VR moves the player.
   ============================================================ */
export function XRRig({ game, stateRef, originRef, spawn, onInteract, mode, stage }) {
  const { camera } = useThree();
  const session = useXR((s) => s.session);
  const storeOrigin = useXR((s) => s.origin);
  const isVR = mode === 'immersive-vr';
  const prev = useRef({});
  const timers = useRef({ snap: 0, ping: 0, hap: 0 });
  const v = useMemo(() => ({ pos: new Vector3(), dir: new Vector3(), tmp: { x: 0, z: 0 } }), []);

  useEffect(() => { setXRSession(session); return () => setXRSession(null); }, [session]);
  useEffect(() => () => { game.current.xrPos = null; game.current.holdE = false; }, [game]);

  // place the headset at the start of the mission, facing the first beacon
  useEffect(() => {
    if (!isVR || stage !== 'mission') return;
    const o = originRef.current || storeOrigin;
    if (!o) return;
    const st = STATIONS[0];
    o.position.set(spawn.x, 0, spawn.z);
    o.rotation.y = Math.atan2(-(st.stand[0] - spawn.x), -(st.stand[1] - spawn.z));
  }, [isVR, stage, originRef, storeOrigin, spawn]);

  useFrame((_, rawDt) => {
    if (!mode) return;
    const dt = Math.min(rawDt, 0.05);
    camera.getWorldPosition(v.pos);
    camera.getWorldDirection(v.dir);
    setListener(v.pos.x, v.pos.y, v.pos.z, v.dir.x, v.dir.y, v.dir.z);
    if (!isVR) { game.current.xrPos = null; return; }

    const g = game.current;
    const s = stateRef.current;
    if (!g.xrPos) g.xrPos = { x: 0, z: 0 };
    g.xrPos.x = v.pos.x; g.xrPos.z = v.pos.z;

    let rising = false; let held = false; let ax = 0; let ay = 0; let tx = 0;
    const sources = session ? Array.from(session.inputSources || []) : [];
    for (let i = 0; i < sources.length; i += 1) {
      const src = sources[i];
      const gp = src.gamepad;
      if (!gp) continue;
      const hand = src.handedness || String(i);
      const pressed = Boolean((gp.buttons[0] && gp.buttons[0].pressed) || (gp.buttons[1] && gp.buttons[1].pressed));
      if (pressed && !prev.current[hand]) rising = true;
      prev.current[hand] = pressed;
      if (pressed) held = true;
      const x = gp.axes[2] || 0; const y = gp.axes[3] || 0;
      if (hand === 'left') { ax = x; ay = y; } else if (hand === 'right') { tx = x; }
    }

    const live = s.stage === 'mission';
    if (rising && live) { onInteract(); pulse(0.4, 40); }
    g.holdE = Boolean(live && s.flush && held);

    const t = timers.current;
    if (live && s.flush && held) {
      t.hap -= dt;
      if (t.hap <= 0) { pulse(0.35, 60); t.hap = 0.14; }
    }

    const o = originRef.current || storeOrigin;
    const free = live && !s.challenge && !s.factStation && !s.flush;
    if (free && o) {
      const mag = Math.hypot(ax, ay);
      if (mag > 0.15) {
        let fx = v.dir.x; let fz = v.dir.z;
        const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
        const sick = MathUtils.smoothstep(g.condition, 16, 100);
        const speed = 3.4 * (1 - 0.4 * sick) * Math.min(1, (mag - 0.15) / 0.85);
        const dirX = (fx * -ay + -fz * ax) / mag;
        const dirZ = (fz * -ay + fx * ax) / mag;
        v.tmp.x = v.pos.x + dirX * speed * dt;
        v.tmp.z = v.pos.z + dirZ * speed * dt;
        resolveCollisions(v.tmp);
        v.tmp.x = MathUtils.clamp(v.tmp.x, BOUNDS.minX, BOUNDS.maxX);
        v.tmp.z = MathUtils.clamp(v.tmp.z, BOUNDS.minZ, BOUNDS.maxZ);
        o.position.x += v.tmp.x - v.pos.x;
        o.position.z += v.tmp.z - v.pos.z;
      }
      // snap turn (30 degrees) around the head so the view does not swing
      t.snap -= dt;
      if (Math.abs(tx) < 0.4) t.snap = Math.min(t.snap, 0);
      if (Math.abs(tx) > 0.7 && t.snap <= 0) {
        const ang = (tx > 0 ? -1 : 1) * (Math.PI / 6);
        const yaw0 = o.rotation.y;
        const lx = v.pos.x - o.position.x; const lz = v.pos.z - o.position.z;
        const c0 = Math.cos(-yaw0); const s0 = Math.sin(-yaw0);
        const hx = lx * c0 + lz * s0; const hz = -lx * s0 + lz * c0; // head in origin space
        const yaw1 = yaw0 + ang;
        const c1 = Math.cos(yaw1); const s1 = Math.sin(yaw1);
        const nx = hx * c1 + hz * s1; const nz = -hx * s1 + hz * c1;
        o.rotation.y = yaw1;
        o.position.x += lx - nx;
        o.position.z += lz - nz;
        t.snap = 0.28;
        pulse(0.15, 20);
      }
    }
    if (o && live) o.position.y = MathUtils.damp(o.position.y, groundY(v.pos.x, v.pos.z) - 0.05, 10, dt);

    // spatial beacon ping from the active station
    if (live && !s.challenge) {
      t.ping -= dt;
      if (t.ping <= 0) {
        const st = STATIONS.find((x) => x.id === s.objective);
        if (st) sfx.at('ding', st.stand[0], 1.6, st.stand[1], { rolloff: 0.35, ref: 3 });
        t.ping = 4;
      }
    }
  });
  return null;
}

/* ============================================================
   World-space UI building blocks
   ============================================================ */
const _a = new Vector3();
const _b = new Vector3();
const stop = (e) => e.stopPropagation();

/** Keeps its children in front of the head (yaw only) with loose smoothing; faces the user. */
function Follower({ dist = 1.2, y = 0, lambda = 5, tilt = 0, scale = 1, track, children }) {
  const ref = useRef(null);
  const { camera } = useThree();
  const init = useRef(false);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    camera.getWorldPosition(_a);
    camera.getWorldDirection(_b);
    _b.y = 0;
    if (_b.lengthSq() < 1e-4) return;
    _b.normalize();
    const tx = _a.x + _b.x * dist; const ty = _a.y + y; const tz = _a.z + _b.z * dist;
    if (!init.current) { g.position.set(tx, ty, tz); init.current = true; }
    else {
      const k = 1 - Math.exp(-lambda * Math.min(dt, 0.05));
      g.position.x += (tx - g.position.x) * k;
      g.position.y += (ty - g.position.y) * k;
      g.position.z += (tz - g.position.z) * k;
    }
    g.rotation.y = Math.atan2(_a.x - g.position.x, _a.z - g.position.z);
    if (track) { track.x = g.position.x; track.y = g.position.y; track.z = g.position.z; }
  });
  return (
    <group ref={ref} scale={scale}>
      <group rotation-x={tilt}>{children}</group>
    </group>
  );
}

function UT({ children, size = 0.04, color = '#ffffff', bold = false, anchorX = 'center', anchorY = 'middle', position = [0, 0, 0], rotation = [0, 0, 0], maxWidth = 4, textAlign = 'center', ...rest }) {
  const language = useContext(XRLanguageContext);
  const text = translate(language, String(children));
  if (language !== 'en') {
    return (
      <Html transform center position={position} rotation={rotation} distanceFactor={8} zIndexRange={[1002, 0]}>
        <div className={`xr-html-text ${bold ? 'xr-html-bold' : ''}`} style={{ color, fontSize: `${Math.max(11, size * 280)}px`, maxWidth: `${Math.max(150, maxWidth * 220)}px`, textAlign, whiteSpace: 'normal' }}>
          {text}
        </div>
      </Html>
    );
  }
  return (
    <Text font={bold ? FONT_BOLD : FONT} fontSize={size} anchorX={anchorX} anchorY={anchorY} renderOrder={1002} position={position} rotation={rotation} maxWidth={maxWidth} textAlign={textAlign} {...rest}>
      {text}
      <meshBasicMaterial color={color} depthTest={false} transparent toneMapped={false} />
    </Text>
  );
}

function Panel({ w, h, children }) {
  return (
    <group>
      <mesh renderOrder={1000} onClick={stop} onPointerDown={stop}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color="#0a1820" transparent opacity={0.9} depthTest={false} toneMapped={false} />
      </mesh>
      <group position={[0, 0, 0.003]}>{children}</group>
    </group>
  );
}

/** Pointable button: controller ray + trigger, or hand pinch (both arrive as R3F pointer events). */
function Btn({ w = 1, h = 0.13, label, pos = [0, 0, 0], size = 0.042, color = '#1d4b54', flag = '', onClick, onDown, onUp }) {
  const language = useContext(XRLanguageContext);
  const displayLabel = translate(language, String(label));
  const [hover, setHover] = useState(false);
  const fill = flag === 'wrong' ? '#b3303c' : flag === 'sel' ? '#2a9d8f' : hover ? '#2f8f86' : color;
  return (
    <group position={pos}>
      <mesh
        renderOrder={1001}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
        onPointerOut={() => { setHover(false); if (onUp) onUp(); }}
        onPointerDown={(e) => { e.stopPropagation(); if (onDown) onDown(); }}
        onPointerUp={(e) => { e.stopPropagation(); if (onUp) onUp(); }}
        onClick={(e) => { e.stopPropagation(); pulse(0.5, 40); if (onClick) { sfx.ui(); onClick(); } }}
      >
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color={fill} depthTest={false} transparent toneMapped={false} />
      </mesh>
      <group position={[0, 0, 0.004]}><UT size={size} bold>{displayLabel}</UT></group>
    </group>
  );
}

const PHASE_COLOR = { stable: '#35d6c4', unwell: '#ffc857', risk: '#ff8a4c', critical: '#ff4d5e' };

/* ------------------------------ HUD ------------------------------ */
function Hud({ ui }) {
  const { timeLeft, stability, phase, completed, sessionXp, paws, pawMax, station, mode } = ui;
  const isAR = mode === 'immersive-ar';
  const col = PHASE_COLOR[phase.key] || '#35d6c4';
  const barW = 0.72;
  const fill = Math.max(0.001, (stability / 100) * barW);
  const mm = `${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, '0')}`;
  return (
    <group>
      <group position={[0, -0.05, 0]}>
        <Panel w={0.8} h={0.5}>
          <UT size={0.09} bold anchorX="left" position={[-0.37, 0.15, 0]}>{mm}</UT>
          <UT size={0.034} bold color={col} anchorX="right" position={[0.37, 0.16, 0]}>{phase.label}</UT>
          <mesh position={[0, 0.05, 0]} renderOrder={1001}>
            <planeGeometry args={[barW, 0.03]} />
            <meshBasicMaterial color="#26414a" depthTest={false} transparent toneMapped={false} />
          </mesh>
          <mesh position={[-barW / 2 + fill / 2, 0.05, 0.002]} renderOrder={1001}>
            <planeGeometry args={[fill, 0.03]} />
            <meshBasicMaterial color={col} depthTest={false} transparent toneMapped={false} />
          </mesh>
          <UT size={0.026} color="#9fb7bf" anchorX="left" position={[-0.37, 0.095, 0]}>{`${translate(ui.language, "STABILITY")} ${stability}%`}</UT>
          <UT size={0.032} bold anchorX="left" position={[-0.37, -0.02, 0]}>{`${translate(ui.language, "ACTIONS")} ${completed.length}/4    XP +${sessionXp}    ${translate(ui.language, "🐾 PAW TOKENS")} ${paws}/${pawMax}`}</UT>
          <UT size={0.031} bold color={station?.accent || '#fff'} anchorX="left" position={[-0.37, -0.09, 0]}>{station ? `${translate(ui.language, "NEXT")}: ${station.title} · ${station.place}` : ''}</UT>
          <UT size={0.025} color="#cfe4ea" anchorX="left" position={[-0.37, -0.145, 0]}>
            {isAR ? translate(ui.language, 'Tap the glowing station on the table') : translate(ui.language, 'Walk to the beacon, then press TRIGGER or GRIP')}
          </UT>
        </Panel>
      </group>
      <group position={[0, -0.36, 0]}>
        {isAR && (
          <>
            <Btn w={0.14} h={0.07} size={0.03} pos={[-0.33, 0, 0]} label="SIZE −" onClick={ui.onArSmaller} />
            <Btn w={0.14} h={0.07} size={0.03} pos={[-0.18, 0, 0]} label="SIZE +" onClick={ui.onArBigger} />
            <Btn w={0.14} h={0.07} size={0.03} pos={[-0.03, 0, 0]} label="ROTATE" onClick={ui.onArRotate} />
            <Btn w={0.16} h={0.07} size={0.03} pos={[0.13, 0, 0]} label="RE-PLACE" onClick={ui.onArReplace} />
          </>
        )}
        {!isAR && <Btn w={0.2} h={0.07} size={0.028} pos={[0.09, 0, 0]} label={ui.teleportOn ? 'TELEPORT: ON' : 'TELEPORT: OFF'} flag={ui.teleportOn ? 'sel' : ''} onClick={ui.onToggleTeleport} />}
        <Btn w={0.16} h={0.07} size={0.03} pos={[0.31, 0, 0]} label={isAR ? 'EXIT AR' : 'EXIT VR'} color="#5a2530" onClick={ui.onExitXR} />
      </group>
    </group>
  );
}

/* ------------------------------ cards ----------------------------- */
function ChallengeCard({ ui }) {
  const { challenge, feedback: fb, selected } = ui;
  const ch = localizeDeep(challenge, ui.language);
  return (
    <Panel w={1.3} h={1.15}>
      <UT size={0.032} bold color="#35d6c4" position={[0, 0.5, 0]}>{`${ch.short} · ${translate(ui.language, 'FIELD DECISION')}`}</UT>
      <UT size={0.05} bold maxWidth={1.12} textAlign="center" anchorY="top" position={[0, 0.42, 0]}>{ch.question}</UT>
      {ch.options.map((o, i) => (
        <Btn
          key={o.id}
          w={1.1}
          h={0.15}
          pos={[0, 0.02 - i * 0.19, 0]}
          label={o.label}
          flag={fb && fb.wrong === o.id ? 'wrong' : (selected && selected.includes(o.id) ? 'sel' : '')}
          onClick={() => ui.onChoice(o)}
        />
      ))}
      {fb && (
        <UT size={0.036} color={fb.ok ? '#7be495' : '#ff7a86'} maxWidth={1.12} textAlign="center" position={[0, -0.5, 0]}>{fb.message}</UT>
      )}
    </Panel>
  );
}

function FactCard({ ui }) {
  const f = localizeDeep(ui.factStation, ui.language);
  return (
    <Panel w={1.3} h={0.95}>
      <UT size={0.03} bold color={f.accent} position={[0, 0.39, 0]}>{`${f.short} SECURED · ${f.zone}  ·  +25 XP`}</UT>
      <UT size={0.06} bold position={[0, 0.29, 0]}>{f.title}</UT>
      <UT size={0.042} maxWidth={1.1} textAlign="center" anchorY="top" position={[0, 0.2, 0]}>{f.fact}</UT>
      <Btn w={0.6} h={0.12} pos={[0, -0.36, 0]} label="CONTINUE →" onClick={ui.onContinue} />
    </Panel>
  );
}

function FlushPanel({ ui }) {
  const { flush } = ui;
  const w = 0.8;
  const fill = Math.max(0.001, flush.progress * w);
  return (
    <Panel w={1.0} h={0.62}>
      <UT size={0.045} bold color="#35d6c4" position={[0, 0.23, 0]}>{translate(ui.language, 'FLUSH THE WOUND')}</UT>
      <mesh position={[0, 0.12, 0]} renderOrder={1001}>
        <planeGeometry args={[w, 0.04]} />
        <meshBasicMaterial color="#26414a" depthTest={false} transparent toneMapped={false} />
      </mesh>
      <mesh position={[-w / 2 + fill / 2, 0.12, 0.002]} renderOrder={1001}>
        <planeGeometry args={[fill, 0.04]} />
        <meshBasicMaterial color="#8fe9ff" depthTest={false} transparent toneMapped={false} />
      </mesh>
      <Btn
        w={0.8}
        h={0.2}
        size={0.045}
        pos={[0, -0.05, 0]}
        label="HOLD TO RUN WATER"
        flag={flush.holding ? 'sel' : ''}
        onDown={() => ui.onHold(true)}
        onUp={() => ui.onHold(false)}
      />
      <UT size={0.026} color="#cfe4ea" maxWidth={0.9} textAlign="center" position={[0, -0.22, 0]}>
        {translate(ui.language, 'Point + hold this button, or hold TRIGGER / GRIP. Real care: soap and running water for 15+ minutes.')}
      </UT>
    </Panel>
  );
}

function EndCard({ ui }) {
  const ok = ui.stage === 'complete';
  const t = ui.bestTime;
  return (
    <Panel w={1.3} h={0.95}>
      <UT size={0.03} bold color={ok ? '#35d6c4' : '#ff7a86'} position={[0, 0.39, 0]}>{ok ? translate(ui.language, 'PAWS PROTECT · MISSION COMPLETE') : translate(ui.language, 'SIMULATION OVER')}</UT>
      <UT size={0.09} bold position={[0, 0.27, 0]}>{ok ? translate(ui.language, 'RESCUE SECURED') : translate(ui.language, 'TOO SLOW')}</UT>
      <UT size={0.037} maxWidth={1.1} textAlign="center" anchorY="top" position={[0, 0.16, 0]}>
        {ok
          ? translate(ui.language, 'You washed the wound, protected animals, reached medical care and joined One Health. {timeText}In real life: act promptly after any possible exposure.', { timeText: t !== null && t !== undefined ? `Time left ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}. ` : '' })
          : translate(ui.language, 'The stress meter filled first. A possible rabies exposure is never wait and see: wash the wound and get medical care immediately.')}
      </UT>
      <Btn w={0.55} h={0.12} pos={[-0.3, -0.34, 0]} label={ok ? 'PLAY AGAIN' : 'TRY AGAIN'} onClick={ui.onReset} />
      <Btn w={0.55} h={0.12} pos={[0.3, -0.34, 0]} label={ui.mode === 'immersive-ar' ? 'EXIT AR' : 'EXIT VR'} color="#5a2530" onClick={ui.onExitXR} />
    </Panel>
  );
}

function IntroCard({ ui }) {
  return (
    <Panel w={1.3} h={0.62}>
      <UT size={0.028} bold color="#ff7a86" position={[0, 0.23, 0]}>{translate(ui.language, 'CASE FILE 04 · POSSIBLE RABIES EXPOSURE')}</UT>
      <UT size={0.05} bold maxWidth={1.15} textAlign="center" position={[0, 0.08, 0]}>{ui.caption || '...'}</UT>
      <Btn w={0.6} h={0.12} pos={[0, -0.2, 0]} label="START MISSION" onClick={ui.onStart} />
    </Panel>
  );
}

/* ------------------------ all panels for a mode ------------------------ */
function XRPanelsInner({ ui }) {
  const { mode, ar, stage } = ui;
  const isAR = mode === 'immersive-ar';
  const s = isAR ? 0.7 : 1;
  if (isAR && !ar.placed) {
    return (
      <Follower dist={0.9} y={-0.05} scale={s}>
        <Panel w={1.0} h={0.3}>
          <UT size={0.045} bold color="#35d6c4" position={[0, 0.06, 0]}>{translate(ui.language, 'FIND A TABLE OR FLOOR')}</UT>
          <UT size={0.03} maxWidth={0.9} textAlign="center" position={[0, -0.05, 0]}>{translate(ui.language, 'Move the phone slowly. When the ring appears, TAP to place the town.')}</UT>
        </Panel>
      </Follower>
    );
  }
  let card = null;
  if (stage === 'intro') card = <IntroCard ui={ui} />;
  else if (stage === 'mission') {
    if (ui.challenge) card = <ChallengeCard ui={ui} />;
    else if (ui.factStation) card = <FactCard ui={ui} />;
    else if (ui.flush) card = <FlushPanel ui={ui} />;
  } else if (ui.showCard) card = <EndCard ui={ui} />;
  else {
    card = (
      <Panel w={1.2} h={0.2}>
        <UT size={0.04} bold maxWidth={1.1} textAlign="center">{ui.caption || '...'}</UT>
      </Panel>
    );
  }
  return (
    <>
      {stage === 'mission' && (
        <Follower dist={isAR ? 0.9 : 1.1} y={isAR ? -0.38 : -0.5} lambda={4} tilt={-0.45} scale={s}>
          <Hud ui={ui} />
        </Follower>
      )}
      {card && (
        <Follower key={`${stage}-${ui.challenge ? 'c' : ''}${ui.factStation ? 'f' : ''}${ui.flush ? 'w' : ''}${ui.showCard ? 's' : ''}`} dist={isAR ? 1.0 : 1.45} y={0.08} lambda={3} scale={s} track={ui.game.current.uiPos}>
          {card}
        </Follower>
      )}
    </>
  );
}

export function XRPanels({ ui }) {
  return <XRLanguageContext.Provider value={ui.language || 'en'}><XRPanelsInner ui={ui} /></XRLanguageContext.Provider>;
}

/* ============================================================
   AR: tabletop placement
   ============================================================ */
/** Hit-test reticle. Tap (XR "select") places the miniature town on the detected surface. */
export function ARPlacer({ placed, onPlace }) {
  const ret = useRef(null);
  const { camera } = useThree();
  const session = useXR((s) => s.session);
  const placedRef = useRef(placed);
  placedRef.current = placed;
  const hit = useRef(false);
  const m = useMemo(() => new Matrix4(), []);
  const p = useMemo(() => new Vector3(), []);
  const q = useMemo(() => new Quaternion(), []);
  const sc = useMemo(() => new Vector3(), []);

  useXRHitTest((results, getWorldMatrix) => {
    if (placedRef.current || !results.length) {
      hit.current = false;
      if (ret.current) ret.current.visible = false;
      return;
    }
    getWorldMatrix(m, results[0]);
    m.decompose(p, q, sc);
    hit.current = true;
    if (ret.current) { ret.current.visible = true; ret.current.position.copy(p); ret.current.quaternion.copy(q); }
  }, 'viewer');

  useEffect(() => {
    if (!session) return undefined;
    const onSelect = () => {
      if (placedRef.current || !hit.current) return;
      camera.getWorldPosition(_a);
      const yaw = Math.atan2(_a.x - p.x, _a.z - p.z);
      pulse(0.6, 80);
      sfx.select();
      onPlace([p.x, p.y, p.z], yaw);
    };
    session.addEventListener('select', onSelect);
    return () => session.removeEventListener('select', onSelect);
  }, [session, camera, onPlace, p]);

  return (
    <group ref={ret} visible={false}>
      <mesh rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.07, 0.09, 40]} />
        <meshBasicMaterial color="#35d6c4" toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.012, 16]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
    </group>
  );
}

/**
 * Wraps the whole game world. Desktop / VR: identity transform (nothing changes).
 * AR: the town becomes a miniature on the surface the user chose; hidden until placed.
 * The inner offset recentres the town (centre z = -33) on the placement point.
 */
export function ARWorld({ mode, ar, children }) {
  const isAR = mode === 'immersive-ar';
  return (
    <group
      visible={!isAR || ar.placed}
      position={isAR ? ar.pos : [0, 0, 0]}
      rotation-y={isAR ? ar.yaw : 0}
      scale={isAR ? ar.scale : 1}
    >
      <group position={isAR ? [0, 0, 33] : [0, 0, 0]}>{children}</group>
    </group>
  );
}
