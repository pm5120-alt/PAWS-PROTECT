import { useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import React, { forwardRef, useEffect, useMemo, useRef } from 'react';
import {
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  Group,
  LoopOnce,
  LoopRepeat,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  BoxGeometry,
} from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CHAR_S, M, WALK_TOP } from './config.js';

export const VARIANTS = [
  'male-a', 'male-b', 'male-c', 'male-d', 'male-e', 'male-f',
  'female-a', 'female-b', 'female-c', 'female-d', 'female-e', 'female-f',
];

/** Clips that should hold their final pose instead of looping. */
const HOLD = new Set(['fall', 'die', 'crouch', 'sit', 'pick-up', 'jump']);

const WHITE = new Color('#ffffff');
const SICK = new Color('#8aa397');
const tmp = new Color();

/* ------------------------------------------------------------------ */
/*  Static model (shares geometry + materials between instances)       */
/* ------------------------------------------------------------------ */
export function Model({ url, cast = true, receive = true, children, ...props }) {
  const { scene } = useGLTF(url);
  const obj = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((n) => {
      if (n.isMesh) {
        n.castShadow = cast;
        n.receiveShadow = receive;
        if (n.material && n.material.metalness > 0) n.material.metalness = 0;
      }
    });
    return clone;
  }, [scene, cast, receive]);
  return (
    <group {...props}>
      <primitive object={obj} />
      {children}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Rigged mini character                                              */
/* ------------------------------------------------------------------ */
function buildWoundKit() {
  const kit = new Group();
  const blood = new MeshStandardMaterial({ color: '#c4111f', roughness: 0.55, emissive: '#5a0008', emissiveIntensity: 0.6 });
  const dark = new MeshStandardMaterial({ color: '#7a0a14', roughness: 0.8 });
  const wound = new Group();
  const bite = new Mesh(new SphereGeometry(0.034, 12, 8), blood);
  bite.scale.set(1.5, 0.55, 1.2);
  bite.position.set(-0.16, 0.0, 0.0);
  const ring = new Mesh(new CylinderGeometry(0.052, 0.052, 0.012, 16), dark);
  ring.position.set(-0.16, 0.0, 0.0);
  ring.rotation.x = Math.PI / 2;
  wound.add(ring, bite);
  const drip = new Mesh(new CapsuleGeometry(0.009, 0.05, 3, 6), blood);
  drip.position.set(-0.16, -0.045, 0.012);
  wound.add(drip);

  const bandage = new Group();
  const wrapMat = new MeshStandardMaterial({ color: '#f5f2ea', roughness: 0.85 });
  const wrap = new Mesh(new CylinderGeometry(0.06, 0.06, 0.1, 18), wrapMat);
  wrap.rotation.z = Math.PI / 2;
  wrap.position.set(-0.17, 0, 0);
  const crossMat = new MeshStandardMaterial({ color: '#e0343f', roughness: 0.6 });
  const c1 = new Mesh(new BoxGeometry(0.03, 0.008, 0.009), crossMat);
  const c2 = new Mesh(new BoxGeometry(0.009, 0.008, 0.03), crossMat);
  c1.position.set(-0.17, 0.062, 0);
  c2.position.set(-0.17, 0.062, 0);
  bandage.add(wrap, c1, c2);

  kit.add(wound, bandage);
  kit.userData = { wound, bandage };
  return kit;
}

export const Character = forwardRef(function Character(
  {
    variant = 'male-b',
    anim = 'idle',
    position = [0, 0, 0],
    rotation = [0, 0, 0],
    scale = CHAR_S,
    speed = 1,
    sick = 0,
    wound = false,
    bandage = false,
    cast = true,
    fade = 0.22,
    children,
  },
  ref
) {
  const gltf = useGLTF(M(`chars/character-${variant}`));
  const root = useMemo(() => {
    const clone = SkeletonUtils.clone(gltf.scene);
    clone.traverse((n) => {
      if (n.isMesh) {
        n.castShadow = cast;
        n.frustumCulled = false;
        n.material = n.material.clone();
      }
    });
    return clone;
  }, [gltf.scene, cast]);

  const { actions } = useAnimations(gltf.animations, root);
  const kit = useMemo(() => buildWoundKit(), []);

  useEffect(() => {
    const arm = root.getObjectByName('arm-right');
    if (!arm) return undefined;
    arm.add(kit);
    return () => { arm.remove(kit); };
  }, [root, kit]);

  useEffect(() => {
    kit.userData.wound.visible = wound && !bandage;
    kit.userData.bandage.visible = bandage;
    kit.visible = wound || bandage;
  }, [kit, wound, bandage]);

  useEffect(() => {
    const action = actions[anim] || actions.idle;
    if (!action) return undefined;
    const holds = HOLD.has(anim);
    action.reset();
    action.setLoop(holds ? LoopOnce : LoopRepeat, holds ? 1 : Infinity);
    action.clampWhenFinished = holds;
    action.setEffectiveTimeScale(speed);
    action.fadeIn(fade).play();
    return () => { action.fadeOut(fade); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anim, actions, fade]);

  useEffect(() => {
    const action = actions[anim];
    if (action) action.setEffectiveTimeScale(speed);
  }, [speed, anim, actions]);

  const lastSick = useRef(-1);
  useFrame(() => {
    const s = typeof sick === 'object' && sick !== null ? sick.current : sick;
    if (Math.abs(s - lastSick.current) < 0.004) return;
    lastSick.current = s;
    root.traverse((n) => {
      if (n.isMesh && n.material?.color) {
        tmp.copy(WHITE).lerp(SICK, MathUtils.clamp(s, 0, 1) * 0.85);
        n.material.color.copy(tmp);
      }
    });
  });

  return (
    <group ref={ref} position={position} rotation={rotation} scale={scale}>
      <primitive object={root} />
      {children}
    </group>
  );
});

/* ------------------------------------------------------------------ */
/*  Dogs & cats                                                        */
/* ------------------------------------------------------------------ */
export const StrayDog = forwardRef(function StrayDog(
  { anim = 'walk', speed = 1, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1.7, children },
  ref
) {
  const gltf = useGLTF(M('pets/stray-animal-dog'));
  const root = useMemo(() => {
    const clone = SkeletonUtils.clone(gltf.scene);
    clone.traverse((n) => { if (n.isMesh) { n.castShadow = true; n.frustumCulled = false; } });
    return clone;
  }, [gltf.scene]);
  const { actions } = useAnimations(gltf.animations, root);
  useEffect(() => {
    const action = actions[anim] || actions.walk;
    if (!action) return undefined;
    action.reset().fadeIn(0.15).play();
    return () => { action.fadeOut(0.15); };
  }, [anim, actions]);
  useEffect(() => {
    const action = actions[anim];
    if (action) action.setEffectiveTimeScale(speed);
  }, [speed, anim, actions]);
  return (
    <group ref={ref} position={position} rotation={rotation} scale={scale}>
      {/* model head points to -x; rotate so forward is +z. Feet sit 0.21 below origin */}
      <group position={[0, 0.21, 0]} rotation={[0, Math.PI / 2, 0]}>
        <primitive object={root} />
      </group>
      {children}
    </group>
  );
});

export function Pet({ kind = 'dog', anim = 'idle', position = [0, 0, 0], rotation = [0, 0, 0], scale = 0.42 }) {
  const gltf = useGLTF(M(`pets/cube-animal-${kind}`));
  const root = useMemo(() => {
    const clone = SkeletonUtils.clone(gltf.scene);
    clone.traverse((n) => { if (n.isMesh) { n.castShadow = true; n.frustumCulled = false; } });
    return clone;
  }, [gltf.scene]);
  const { actions } = useAnimations(gltf.animations, root);
  useEffect(() => {
    const action = actions[anim] || actions.idle;
    if (!action) return undefined;
    action.reset().fadeIn(0.2).play();
    return () => { action.fadeOut(0.2); };
  }, [anim, actions]);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group position={[0, 0.3, 0]}>
        <primitive object={root} />
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Ambient life                                                       */
/* ------------------------------------------------------------------ */
/** A pedestrian that strolls between waypoints (ping-pong) on the sidewalks. */
export function Walker({ variant, path, speed = 1.35, offset = 0 }) {
  const group = useRef(null);
  const state = useRef({ i: 0, dir: 1, t: offset, wait: 0 });
  const pts = path;
  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const s = state.current;
    const dt = Math.min(delta, 0.05);
    const a = pts[s.i];
    const bIndex = MathUtils.clamp(s.i + s.dir, 0, pts.length - 1);
    const b = pts[bIndex];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    s.t += (speed * dt) / len;
    if (s.t >= 1) {
      s.t = 0;
      s.i = bIndex;
      if (s.i === pts.length - 1) s.dir = -1;
      if (s.i === 0) s.dir = 1;
    }
    const nx = MathUtils.lerp(a[0], b[0], s.t);
    const nz = MathUtils.lerp(a[1], b[1], s.t);
    const heading = Math.atan2(b[0] - a[0], b[1] - a[1]);
    g.position.set(nx, WALK_TOP, nz);
    g.rotation.y = heading;
  });
  return (
    <group ref={group} position={[pts[0][0], WALK_TOP, pts[0][1]]}>
      <Character variant={variant} anim="walk" speed={speed / 1.35} cast={false} />
    </group>
  );
}

export function preloadActors() {
  VARIANTS.forEach((v) => useGLTF.preload(M(`chars/character-${v}`)));
  useGLTF.preload(M('pets/stray-animal-dog'));
  useGLTF.preload(M('pets/cube-animal-dog'));
  useGLTF.preload(M('pets/cube-animal-cat'));
}

