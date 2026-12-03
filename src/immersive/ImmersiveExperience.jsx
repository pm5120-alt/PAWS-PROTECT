import { Canvas } from '@react-three/fiber';
import { Preload } from '@react-three/drei';
import { TeleportTarget, XR, XROrigin, createXRStore, useXR } from '@react-three/xr';
import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { DoubleSide } from 'three';
import { preloadActors } from './actors.jsx';
import { IntroCinematic, RescueCinematic, INTRO_SPOT } from './Cinematics.jsx';
import {
  BOUNDS, DRIFT_PER_SECOND, MISSION_SECONDS, RECOVERY_PER_ACTION, START, STATIONS,
  WRONG_ANSWER_PENALTY, phaseFor,
} from './config.js';
import { PAW_COUNT, PawTokens } from './Ambience.jsx';
import { Effects } from './Effects.jsx';
import { ARPlacer, ARWorld, XRPanels, XRRig } from './xr/XRKit.jsx';
import { pulse } from './xr/xrUtil.js';
import { Player } from './Player.jsx';
import MobileControls from './MobileControls.jsx';
import { sfx, setMuted, unlock } from './sfx.js';
import { LANGUAGES, localizeDeep, translate } from '../i18n.js';
import { Stations, preloadStations } from './Stations.jsx';
import { Lighting, SkyAndFog, Town, preloadTown } from './Town.jsx';
import './immersive.css';

const xrStore = createXRStore({
  controller: { teleportPointer: true },
  hand: { teleportPointer: true },
  hitTest: true,
  domOverlay: true,
  // Quest-class performance: render the headset framebuffer a little below native, keep foveation on.
  frameBufferScaling: 0.85,
  foveation: 1,
  // ?emulate=1 -> in-page Meta Quest 3 emulator (IWER) when the browser has no WebXR. Off otherwise.
  ...(typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('emulate') ? { emulate: 'metaQuest3' } : {}),
});

preloadActors();
preloadTown();
preloadStations();

const FLUSH_SPOT = { pos: [14.4, -14.4], yaw: Math.PI / 2, anim: 'interact-right' };
const FLUSH_SECONDS = 4;
const NEAR = 4.2;

const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
const DEBUG_STAGE = params.get('stage');
const DEBUG_T = Number(params.get('t') || 0);
const DEBUG_DONE = (params.get('done') || '').split(',').filter(Boolean).map(Number);

const INTRO_CAPTIONS = [
  [0, '6:42 PM · An ordinary evening walk.'],
  [2.3, 'An unfamiliar stray dog watches from the alley.'],
  [4.7, 'It charges.'],
  [7.0, 'A bite. A possible rabies exposure.'],
  [9.6, 'Wash. Get care. Don’t wait.'],
];
const RESCUE_CAPTIONS = [
  [0, 'Help is on the way.'],
  [3.7, 'Paramedics reach you in time.'],
  [6.0, 'Wound cleaned. Care started. Community protected.'],
];
const captionFor = (list, t, language = 'en') => list.reduce((acc, [at, text]) => (t >= at ? translate(language, text) : acc), '');

function XRProbe({ onChange }) {
  const mode = useXR((s) => s.mode);
  useEffect(() => { onChange(mode || null); }, [mode, onChange]);
  return null;
}

const NO_XR_NOTE = 'WebXR is not available in this browser. Desktop play works as usual. For VR/AR use Quest Browser (VR) or Android Chrome (AR), or test with the Meta Immersive Web Emulator extension, or add ?emulate=1 to the URL (see XR_TESTING.md).';
const NO_DEVICE_NOTE = 'WebXR found, but no VR/AR device is reported. Use a headset, or enable the Meta Immersive Web Emulator extension (see XR_TESTING.md).';

/* --------------------------- DOM overlays -------------------------- */
function Minimap({ game, objective }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const W = canvas.width; const H = canvas.height;
    const sx = (x) => ((x - BOUNDS.minX) / (BOUNDS.maxX - BOUNDS.minX)) * (W - 16) + 8;
    const sz = (z) => ((z - BOUNDS.minZ) / (BOUNDS.maxZ - BOUNDS.minZ)) * (H - 16) + 8;
    let raf;
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(9,22,30,0.78)';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(190,210,220,0.55)';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(sx(0), sz(21)); ctx.lineTo(sx(0), sz(-66)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx(-35), sz(-28)); ctx.lineTo(sx(35), sz(-28)); ctx.stroke();
      STATIONS.forEach((s) => {
        const active = s.id === objective;
        ctx.fillStyle = active ? s.accent : 'rgba(255,255,255,0.35)';
        ctx.beginPath(); ctx.arc(sx(s.stand[0]), sz(s.stand[1]), active ? 6 : 4, 0, Math.PI * 2); ctx.fill();
        if (active) {
          ctx.strokeStyle = s.accent; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(sx(s.stand[0]), sz(s.stand[1]), 10 + Math.sin(performance.now() / 280) * 2, 0, Math.PI * 2); ctx.stroke();
        }
      });
      const p = game.current.pos;
      ctx.save();
      ctx.translate(sx(p.x), sz(p.z));
      ctx.rotate(Math.PI - (game.current.heading ?? Math.PI));
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 6); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
      ctx.restore();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [game, objective]);
  return <canvas ref={ref} className="minimap" width={110} height={210} />;
}

function FlashLayer({ fx }) {
  const ref = useRef(null);
  useEffect(() => {
    let raf;
    const tick = () => {
      if (ref.current) ref.current.style.opacity = String(Math.min(1, fx.current.flash || 0));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [fx]);
  return <div ref={ref} className="impact-flash" />;
}

function ChallengeCard({ challenge, feedback, onChoice, selected, language = 'en' }) {
  return (
    <div className="immersive-modal">
      <div className="modal-kicker">{challenge.short} · {translate(language, "FIELD DECISION")}</div>
      <h2>{challenge.question}</h2>
      <div className="choice-grid">
        {challenge.options.map((option) => (
          <button
            key={option.id}
            className={`${feedback?.wrong === option.id ? 'wrong' : ''} ${selected?.includes(option.id) ? 'selected' : ''}`}
            onClick={() => onChoice(option)}
          >
            <strong>{option.label}</strong>
          </button>
        ))}
      </div>
      {feedback && <div className={`feedback ${feedback.ok ? 'ok' : 'bad'}`}>{feedback.message}</div>}
    </div>
  );
}

/* ------------------------------ main ------------------------------ */
export default function ImmersiveExperience({ model, onExit }) {
  const language = model.language || 'en';
  const tx = (text, vars) => translate(language, text, vars);
  const stations = localizeDeep(STATIONS, language);
  const initialStage = ['mission', 'complete', 'failed'].includes(DEBUG_STAGE) ? DEBUG_STAGE : 'intro';
  const debugCond = Number(params.get('cond') || 0);
  const [stage, setStage] = useState(initialStage);
  const [runId, setRunId] = useState(0);
  const [introT, setIntroT] = useState(0);
  const [rescueT, setRescueT] = useState(0);
  const [showCard, setShowCard] = useState(false);
  const [timeLeft, setTimeLeft] = useState(MISSION_SECONDS);
  const [condition, setCondition] = useState(initialStage === 'mission' ? debugCond : 0);
  const [completed, setCompleted] = useState(initialStage === 'mission' ? DEBUG_DONE : []);
  const [objective, setObjective] = useState(initialStage === 'mission' && DEBUG_DONE.length ? Math.max(...DEBUG_DONE) + 1 : 1);
  const [challenge, setChallenge] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [selectedOneHealth, setSelectedOneHealth] = useState([]);
  const [factStation, setFactStation] = useState(null);
  const [notice, setNotice] = useState('');
  const [sessionXp, setSessionXp] = useState(0);
  const [paws, setPaws] = useState(0);
  const [near, setNear] = useState(false);
  const [flush, setFlush] = useState(null);
  const [muted, setMutedState] = useState(false);
  const [vrSupported, setVrSupported] = useState(false);
  const [arSupported, setArSupported] = useState(false);
  const [xrActive, setXrActive] = useState(false);
  const [xrMode, setXrMode] = useState(null);
  const [xrChecked, setXrChecked] = useState(false);
  const [ar, setAr] = useState({ placed: false, pos: [0, 0, 0], yaw: 0, scale: 0.012 });
  const [bestTime, setBestTime] = useState(null);
  const [bandaged, setBandaged] = useState(initialStage === 'mission' && DEBUG_DONE.includes(1));

  const game = useRef({
    pos: { x: START.x, z: START.z },
    condition: initialStage === 'mission' ? debugCond : 0,
    sick: 0, shake: 0, holdE: false, heartbeat: true, heading: Math.PI, moving: false, uiPos: { x: 0, y: 1.5, z: 0 }, xrPos: null, arTarget: null,
  });
  const originRef = useRef(null);
  const [teleportOn, setTeleportOn] = useState(false);
  const focus = useRef(game.current.pos);
  const fx = useRef({ flash: 0, ca: 0, sat: 0, warm: 0 });
  const stateRef = useRef({});
  const holdBtn = useRef(false);
  const mobileInput = useRef({ x: 0, z: 0, sprint: false });
  const startedAt = useRef(performance.now());
  const flushRef = useRef(null);

  stateRef.current = { stage, objective, challenge, factStation, completed, near, flush, xrActive, xrMode };

  useEffect(() => {
    if (initialStage === 'mission') {
      game.current.pos.x = Number(params.get('x') || START.x);
      game.current.pos.z = Number(params.get('z') || START.z);
    }
  }, [initialStage]);

  /* -------- capabilities + sound -------- */
  useEffect(() => {
    let active = true;
    const xr = navigator.xr;
    if (!xr?.isSessionSupported) return undefined;
    Promise.all([
      xr.isSessionSupported('immersive-vr').catch(() => false),
      xr.isSessionSupported('immersive-ar').catch(() => false),
    ]).then(([vr, arOk]) => { if (active) { setVrSupported(Boolean(vr)); setArSupported(Boolean(arOk)); setXrChecked(true); } });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    unlock();
    sfx.ambience(true);
    sfx.birds(true);
    return () => sfx.stopAll();
  }, []);

  /* generative score only plays while the mission is live */
  useEffect(() => {
    sfx.music(stage === 'mission');
  }, [stage]);

  /** Feedback cue: spatial at the floating card in VR, plain otherwise. */
  const cue = useCallback((name) => {
    const cp = game.current.uiPos;
    if (stateRef.current.xrMode === 'immersive-vr' && cp) sfx.at(name, cp.x, cp.y, cp.z);
    else sfx[name]();
  }, []);

  const onXrMode = useCallback((m) => {
    setXrMode(m);
    setXrActive(Boolean(m));
    if (m !== 'immersive-ar') setAr((a) => (a.placed ? { ...a, placed: false } : a));
  }, []);
  const onArPlace = useCallback((pos, yaw) => setAr((a) => ({ ...a, placed: true, pos, yaw })), []);
  const arScale = useCallback((f) => setAr((a) => ({ ...a, scale: Math.min(0.06, Math.max(0.003, a.scale * f)) })), []);
  const arRotate = useCallback(() => setAr((a) => ({ ...a, yaw: a.yaw + Math.PI / 6 })), []);
  const arReplace = useCallback(() => setAr((a) => ({ ...a, placed: false })), []);
  const exitXR = useCallback(() => { const sess = xrStore.getState().session; if (sess) sess.end().catch(() => {}); }, []);

  const onPaw = useCallback(() => {
    pulse(0.6, 80);
    setPaws((n) => n + 1);
    setSessionXp((x) => x + 5);
    if (model.addBonusXp) model.addBonusXp(5);
  }, [model]);

  /* -------- stage transitions -------- */
  const startMission = useCallback(() => {
    sfx.drone(false);
    game.current.pos.x = INTRO_SPOT.x;
    game.current.pos.z = INTRO_SPOT.z;
    game.current.condition = 4;
    game.current.shake = 0;
    game.current.arTarget = null;
    startedAt.current = performance.now();
    setStage('mission');
    setTimeLeft(MISSION_SECONDS);
    setCondition(4);
    setCompleted([]);
    setObjective(1);
    setChallenge(null);
    setFeedback(null);
    setFactStation(null);
    setSessionXp(0);
    setPaws(0);
    setBandaged(false);
    setFlush(null);
    setNotice(tx('Follow the glowing beacon — reach all 4 care locations.'));
    fx.current.sat = 0;
    sfx.ui();
  }, [language]);

  const fail = useCallback(() => {
    setChallenge(null); setFactStation(null); setFlush(null); setShowCard(false); setRescueT(0);
    sfx.water(false);
    setStage('failed');
  }, []);

  /* -------- the mission clock -------- */
  useEffect(() => {
    if (stage !== 'mission') return undefined;
    let last = performance.now();
    let lastTick = -1;
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.5, (now - last) / 1000);
      last = now;
      const s = stateRef.current;
      const paused = Boolean(s.challenge || s.factStation);
      if (!paused) game.current.condition = Math.min(100, game.current.condition + DRIFT_PER_SECOND * dt * (s.flush ? 0.4 : 1));
      const left = Math.max(0, Math.ceil(MISSION_SECONDS - (now - startedAt.current) / 1000));
      setTimeLeft(left);
      setCondition(Math.round(game.current.condition));
      sfx.setMood(game.current.condition / 100);
      if (left <= 10 && left > 0 && left !== lastTick) { lastTick = left; sfx.tick(); }
      const target = STATIONS.find((st) => st.id === s.objective);
      if (target) {
        const ref = s.xrMode === 'immersive-vr' && game.current.xrPos ? game.current.xrPos : game.current.pos;
        const d = Math.hypot(target.stand[0] - ref.x, target.stand[1] - ref.z);
        const isNear = d < NEAR;
        if (isNear !== s.near) setNear(isNear);
      }
      if (game.current.condition >= 100 || left <= 0) {
        window.clearInterval(timer);
        fail();
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [stage, fail]);

  /* -------- flush mini-game loop -------- */
  const flushOn = Boolean(flush);
  useEffect(() => {
    if (!flushOn) { sfx.water(false); return undefined; }
    let last = performance.now();
    let progress = flushRef.current ?? 0;
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      const holding = game.current.holdE || holdBtn.current;
      progress = holding ? Math.min(1, progress + dt / FLUSH_SECONDS) : Math.max(0, progress - dt * 0.15);
      flushRef.current = progress;
      sfx.water(holding);
      setFlush({ progress, holding });
      if (progress >= 1) {
        window.clearInterval(timer);
        sfx.water(false);
        flushRef.current = null;
        setFlush(null);
        setChallenge({ id: 1, short: STATIONS[0].short, ...STATIONS[0].challenge });
        setFeedback(null);
        sfx.success();
      }
    }, 80);
    return () => { window.clearInterval(timer); sfx.water(false); };
  }, [flushOn]);

  /* -------- interaction -------- */
  const openStation = useCallback((id) => {
    const s = stateRef.current;
    if (s.stage !== 'mission' || s.challenge || s.flush) return;
    const station = STATIONS.find((st) => st.id === id);
    if (!station) return;
    if (s.completed.includes(id)) { setFactStation(station); return; }
    if (id !== s.objective) {
      setNotice(tx('Locked — secure {short} first.', { short: stations[s.objective - 1]?.short }));
      sfx.warn();
      return;
    }
    const ref = s.xrMode === 'immersive-vr' && game.current.xrPos ? game.current.xrPos : game.current.pos;
    const d = Math.hypot(station.stand[0] - ref.x, station.stand[1] - ref.z);
    if (d > NEAR + 6 && s.xrMode !== 'immersive-ar') {
      setNotice(tx('Walk to the glowing marker — {distance} m away.', { distance: Math.round(d) }));
      sfx.warn();
      return;
    }
    document.exitPointerLock?.();
    sfx.select();
    pulse(0.4, 50);
    // AR table view: the character runs to the station you tapped
    if (s.xrMode === 'immersive-ar') {
      const at = id === 1 ? FLUSH_SPOT.pos : station.stand;
      game.current.arTarget = { x: at[0], z: at[1] };
    }
    if (id === 1) {
      flushRef.current = 0;
      setFlush({ progress: 0, holding: false });
      return;
    }
    setChallenge({ id, short: station.short, ...station.challenge });
    setFeedback(null);
    setSelectedOneHealth([]);
  }, [language, stations]);

  const onInteract = useCallback(() => {
    const s = stateRef.current;
    if (s.stage !== 'mission' || s.challenge || s.factStation || s.flush) return;
    if (s.near) openStation(s.objective);
  }, [openStation]);

  const finishCheckpoint = useCallback((id) => {
    const s = stateRef.current;
    if (s.completed.includes(id)) return;
    const station = STATIONS.find((st) => st.id === id);
    document.exitPointerLock?.();
    if (!model.state.immersiveCheckpoints.includes(id)) model.recordImmersiveCheckpoint(id);
    setSessionXp((p) => p + 25);
    setCompleted((prev) => [...prev, id]);
    game.current.condition = Math.max(0, game.current.condition - RECOVERY_PER_ACTION);
    setCondition(Math.round(game.current.condition));
    if (id === 1) setBandaged(true);
    setChallenge(null);
    setFeedback(null);
    cue('success');
    pulse(0.8, 180);
    if (id === 4) {
      const remaining = Math.max(0, Math.ceil(MISSION_SECONDS - (performance.now() - startedAt.current) / 1000));
      setBestTime(remaining);
      model.completeImmersive(remaining);
      setFactStation(null);
      setShowCard(false);
      setRescueT(0);
      window.setTimeout(() => setStage('complete'), 600);
      return;
    }
    setFactStation(station);
    setObjective(id + 1);
    setNotice(tx('{short} secured · +25 XP', { short: localizeDeep(station, language).short }));
  }, [model, cue, language]);

  const choose = useCallback((option) => {
    const ch = stateRef.current.challenge;
    if (!ch) return;
    if (ch.id === 4) {
      setSelectedOneHealth((cur) => {
        const next = cur.includes(option.id) ? cur.filter((x) => x !== option.id) : [...cur, option.id];
        if (next.length === 3) {
          setFeedback({ ok: true, message: tx('Human health + animal health + community action = One Health.') });
          window.setTimeout(() => finishCheckpoint(4), 450);
        } else {
          setFeedback({ ok: false, message: tx('Select all three pillars · {count}/3 selected.', { count: next.length }) });
        }
        return next;
      });
      sfx.select();
      return;
    }
    if (option.correct) { finishCheckpoint(ch.id); return; }
    setFeedback({ ok: false, wrong: option.id, message: tx('Not the safest action — that raises the risk. Try again.') });
    game.current.condition = Math.min(99, game.current.condition + WRONG_ANSWER_PENALTY);
    game.current.shake = 0.12;
    cue('warn');
    pulse(1, 260);
  }, [finishCheckpoint, cue, language]);

  const reset = useCallback(() => {
    sfx.stopAll();
    sfx.ambience(true);
    sfx.birds(true);
    setPaws(0);
    setRunId((n) => n + 1);
    setStage('intro');
    setIntroT(0);
    setShowCard(false);
    setCondition(0);
    game.current.condition = 0;
    game.current.pos.x = START.x;
    game.current.pos.z = START.z;
    setCompleted([]);
    setObjective(1);
    setChallenge(null);
    setFactStation(null);
    setFlush(null);
    setSessionXp(0);
    setBandaged(false);
    fx.current.sat = 0;
    fx.current.warm = 0;
  }, []);

  const enterVR = useCallback(async () => { unlock(); try { await xrStore.enterVR(); } catch { setNotice(tx('VR unavailable here.')); } }, [language]);
  const enterAR = useCallback(async () => { unlock(); try { await xrStore.enterAR(); } catch { setNotice(tx('AR unavailable here.')); } }, [language]);
  const toggleMute = () => { const v = !muted; setMutedState(v); setMuted(v); };

  const onIntroBeat = useCallback((name) => { if (name === 'done') startMission(); }, [startMission]);
  const onRescueBeat = useCallback((name) => { if (name === 'card') setShowCard(true); }, []);

  const phaseBase = phaseFor(condition);
  const phase = { ...phaseBase, label: tx(phaseBase.label) };
  const stability = Math.max(0, 100 - condition);
  const currentStation = stations[objective - 1];
  const currentPromptAction = STATIONS[objective - 1]?.prompt?.replace(/^(Press|Hold) E to /, '');
  const factStationView = factStation ? localizeDeep(factStation, language) : null;
  const exit = () => { sfx.stopAll(); onExit(); };

  const xrUi = {
    game, mode: xrMode, ar, stage, timeLeft, stability, phase, completed, sessionXp, paws, pawMax: PAW_COUNT,
    station: currentStation, challenge, feedback, selected: selectedOneHealth, factStation, flush, showCard, bestTime,
    language,
    caption: stage === 'intro' ? captionFor(INTRO_CAPTIONS, introT, language) : captionFor(RESCUE_CAPTIONS, rescueT, language),
    onChoice: choose,
    onContinue: () => { setFactStation(null); sfx.ui(); },
    onHold: (down) => { holdBtn.current = down; },
    onStart: startMission,
    onReset: reset,
    onExitXR: exitXR,
    teleportOn,
    onToggleTeleport: () => setTeleportOn((v) => !v),
    onArBigger: () => arScale(1.3),
    onArSmaller: () => arScale(1 / 1.3),
    onArRotate: arRotate,
    onArReplace: arReplace,
  };
  const xrNote = typeof navigator !== 'undefined' && !navigator.xr ? tx(NO_XR_NOTE) : (xrChecked && !vrSupported && !arSupported ? tx(NO_DEVICE_NOTE) : '');

  return (
    <div className={`immersive-page${xrMode ? ' xr-on' : ''}${xrMode === 'immersive-ar' ? ' xr-ar' : ''}`}>
      <Canvas
        key={runId}
        flat
        shadows="percentage"
        camera={{ position: [11, 1.6, 17], fov: 52, near: 0.1, far: 400 }}
        gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
        dpr={[1, 1.6]}
      >
        <XR store={xrStore}>
          <XRProbe onChange={onXrMode} />
          <SkyAndFog dusk={stage === 'complete' ? 1 : 0} />
          <Lighting focus={focus} />
          <ARWorld mode={xrMode} ar={ar}>
            <Suspense fallback={null}>
              <Town ambient={stage !== 'intro'} traffic={stage === 'mission'} game={game} />
              <Stations
                language={language}
                objective={stage === 'mission' ? objective : null}
                completed={completed}
                flushing={Boolean(flush?.holding)}
                onSelect={(id) => openStation(id)}
                focus={focus}
                showPins={stage === 'mission'}
              />
              {stage === 'intro' && (
                <IntroCinematic key={`i${runId}`} fx={fx} startAt={DEBUG_STAGE === 'intro' ? DEBUG_T : 0} onTime={setIntroT} onBeat={onIntroBeat} />
              )}
              {stage === 'mission' && <PawTokens key={`p${runId}`} game={game} onCollect={onPaw} />}
              {stage === 'mission' && (
                <Player
                  game={game}
                  enabled={!challenge && !factStation && !flush}
                  lock={flush ? FLUSH_SPOT : null}
                  wound
                  bandage={bandaged}
                  flushing={Boolean(flush?.holding)}
                  onInteract={onInteract}
                  input={mobileInput}
                />
              )}
              {(stage === 'complete' || stage === 'failed') && (
                <RescueCinematic
                  key={`r${stage}${runId}`}
                  success={stage === 'complete'}
                  fx={fx}
                  game={game}
                  startAt={DEBUG_STAGE === stage ? DEBUG_T : 0}
                  onTime={setRescueT}
                  onBeat={onRescueBeat}
                />
              )}
              <Preload all />
            </Suspense>
          </ARWorld>
          {xrMode && (
            <XRRig game={game} stateRef={stateRef} originRef={originRef} spawn={INTRO_SPOT} onInteract={onInteract} mode={xrMode} stage={stage} />
          )}
          {xrMode === 'immersive-ar' && <ARPlacer placed={ar.placed} onPlace={onArPlace} />}
          {xrMode && <XRPanels ui={xrUi} />}
          <Effects fx={fx} game={game} mission={stage === 'mission'} />
          <XROrigin ref={originRef} position={[0, 0, 14]} />
          {(xrMode !== 'immersive-vr' || teleportOn) && (
          <TeleportTarget>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -30]}>
              <planeGeometry args={[80, 110]} />
              <meshBasicMaterial transparent opacity={0.001} side={DoubleSide} depthWrite={false} />
            </mesh>
          </TeleportTarget>
          )}
        </XR>
      </Canvas>

      <div className="immersive-overlay">
        <header className="immersive-header">
          <div className="immersive-brand">
            <span className="brand-paw">🐾</span>
            <span><strong>PAWS PROTECT</strong><small>{tx("Pawsentinals · Immersive Rescue")}</small></span>
          </div>
          <div className="immersive-actions">
            <label className="immersive-language"><span>{tx("Language")}</span><select value={language} onChange={(e) => model.setLanguage(e.target.value)} aria-label={tx("Language")}>{LANGUAGES.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label><button className="immersive-mini" onClick={toggleMute} aria-label={tx("toggle sound")}>{muted ? '🔇' : '🔊'}</button>
            <button className="immersive-mini" disabled={!arSupported} onClick={enterAR}>AR {arSupported ? tx("READY") : '—'}</button>
            <button className="immersive-mini" disabled={!vrSupported} onClick={enterVR}>VR {vrSupported ? tx("READY") : '—'}</button>
            <button className="immersive-exit" onClick={exit}>{tx("EXIT")}</button>
          </div>
        </header>

        {xrNote && !xrMode && <div className="xr-note">{xrNote}</div>}
        {stage === 'mission' && !xrMode && !challenge && !factStation && !flush && <MobileControls input={mobileInput} />}
        {xrMode === 'immersive-ar' && (
          <div className="ar-toolbar">
            <button onClick={() => arScale(1 / 1.3)}>{tx("SIZE −")}</button>
            <button onClick={() => arScale(1.3)}>{tx("SIZE +")}</button>
            <button onClick={arRotate}>{tx("ROTATE")}</button>
            <button onClick={arReplace}>{tx("RE-PLACE")}</button>
          </div>
        )}

        <FlashLayer fx={fx} />

        {stage === 'intro' && (
          <>
            <div className="letterbox top" /><div className="letterbox bottom" />
            <div className="caption-bar" key={captionFor(INTRO_CAPTIONS, introT, language)}>{captionFor(INTRO_CAPTIONS, introT, language)}</div>
            <div className="case-tag">{tx("CASE FILE 04 · POSSIBLE RABIES EXPOSURE")}</div>
            <button className="cinematic-skip" onClick={startMission}>{tx("SKIP ▸")}</button>
          </>
        )}

        {stage === 'mission' && (
          <>
            <div className="stress-vignette" style={{ opacity: Math.pow(condition / 100, 2.2) * 0.85 }} />
            <div className="vitals">
              <div className="vitals-top">
                <div className={`vitals-state ${phase.key}`}><i />{phase.label}</div>
                <div className="hud-timer">{Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}</div>
              </div>
              <div className="hud-bar"><i className={phase.key} style={{ width: `${stability}%` }} /></div>
              <div className="vitals-row">
                <span>{tx("STABILITY")}</span><b>{stability}%</b>
                <span>{tx("ACTIONS")}</span><b>{completed.length}/4</b>
                <span>XP</span><b>+{sessionXp}</b>
              </div>
              <div className="paw-line"><span>{tx("🐾 PAW TOKENS")}</span><b>{paws}/{PAW_COUNT}</b><small>{tx("+5 XP each")}</small></div>
            </div>
            <Minimap game={game} objective={objective} />
            <div className="objective-chip" style={{ '--pin': currentStation?.accent }}>
              <span>{currentStation && tx("{short} · NEXT", { short: currentStation.short })}</span>
              <b>{currentStation?.title}</b>
              <small>{currentStation?.place}</small>
            </div>
            {near && !challenge && !flush && !factStation && (
              <button className="interact-prompt" onClick={() => openStation(objective)}>
                <kbd>E</kbd> {currentPromptAction ? tx(currentPromptAction).replace(/^./, (c) => c.toUpperCase()) : ''}
              </button>
            )}
            {flush && (
              <div className="flush-panel">
                <div className="flush-title">{tx("FLUSH THE WOUND")}</div>
                <div className="flush-bar"><i style={{ width: `${Math.round(flush.progress * 100)}%` }} /></div>
                <button
                  className="flush-hold"
                  onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture?.(event.pointerId); holdBtn.current = true; }}
                  onPointerUp={() => { holdBtn.current = false; }}
                  onPointerCancel={() => { holdBtn.current = false; }}
                  onLostPointerCapture={() => { holdBtn.current = false; }}
                >
                  {tx("HOLD")} <kbd>E</kbd> {tx("TO RUN WATER").toUpperCase()}
                </button>
                <small>{tx("Real guidance: soap + running water for at least 15 minutes (sped up here).")}</small>
              </div>
            )}
            <div className="controls-chip">{tx("WASD")} {tx("move")} · <b>SHIFT</b> {tx("sprint")} · <b>{tx("DRAG / DOUBLE-CLICK")}</b> {tx("look")} · <b>E</b> {tx("interact")}</div>
            {notice && <div className="immersive-notice" key={notice}>{notice}</div>}
          </>
        )}

        {stage === 'mission' && challenge && (
          <ChallengeCard language={language} challenge={localizeDeep(challenge, language)} feedback={feedback ? { ...feedback, message: tx(feedback.message) } : feedback} selected={selectedOneHealth} onChoice={choose} />
        )}

        {stage === 'mission' && factStation && (
          <div className="immersive-fact" style={{ '--pin': factStationView?.accent }}>
            <div className="fact-top"><span>{factStationView && tx("{short} SECURED · {zone}", { short: factStationView.short, zone: factStationView.zone })}</span><b>+25 XP</b></div>
            <h3>{factStationView?.title}</h3>
            <p>{factStationView?.fact}</p>
            <div className="fact-bottom">
              <span>XP {model.state.xp + sessionXp}</span>
              <button onClick={() => { setFactStation(null); sfx.ui(); }}>{tx("CONTINUE →")}</button>
            </div>
          </div>
        )}

        {(stage === 'complete' || stage === 'failed') && (
          <>
            <div className="letterbox top" /><div className="letterbox bottom" />
            {!showCard && (
              <div className="caption-bar" key={stage + captionFor(RESCUE_CAPTIONS, rescueT, language)}>
                {stage === 'complete' ? captionFor(RESCUE_CAPTIONS, rescueT, language) : tx('The simulation ended too late — real care cannot wait.') }
              </div>
            )}
          </>
        )}

        {stage === 'complete' && showCard && (
          <div className="end-card success">
            <div className="end-kicker">{tx("PAWS PROTECT · MISSION COMPLETE")}</div>
            <h1>{tx("RESCUE SECURED")}</h1>
            <div className="end-stats">
              <div><b>4/4</b><span>{tx("ACTIONS COMPLETED")}</span></div>
              <div><b>+100 XP</b><span>{tx("RESCUE BONUS")}</span></div>
              <div><b>{bestTime !== null ? `${Math.floor(bestTime / 60)}:${String(bestTime % 60).padStart(2, '0')}` : '--'}</b><span>{tx("TIME LEFT")}</span></div>
            </div>
            <p>{tx("You washed the wound, protected animals, reached medical care and joined the One Health community. In real life: act promptly after any possible exposure and follow professional guidance.")}</p>
            <div className="end-actions">
              <button className="immersive-primary" onClick={reset}>{tx("PLAY AGAIN")}</button>
              <button className="immersive-mini" onClick={exit}>{tx("BACK TO PAWS PROTECT")}</button>
            </div>
            <small>{tx("Session total {xp} XP · Visual deterioration is fictional gameplay, not a model of rabies symptoms.", { xp: sessionXp + 100 })}</small>
          </div>
        )}

        {stage === 'failed' && showCard && (
          <div className="end-card failed">
            <div className="end-kicker">{tx("SIMULATION OVER")}</div>
            <h1>{tx("TOO SLOW")}</h1>
            <p>{tx("The stress meter filled before all four actions were done. A possible rabies exposure is never wait and see — wash the wound and get medical care immediately.")}</p>
            <div className="end-actions">
              <button className="immersive-primary" onClick={reset}>{tx("TRY AGAIN")}</button>
              <button className="immersive-mini" onClick={exit}>{tx("BACK TO PAWS PROTECT")}</button>
            </div>
          </div>
        )}

        {stage === 'mission' && (
          <div className="immersive-disclaimer">{tx("Educational simulation · stress meter is fictional game mechanics · not medical advice")}</div>
        )}
      </div>
    </div>
  );
}
