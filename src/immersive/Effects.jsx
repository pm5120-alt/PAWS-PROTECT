import { useFrame } from '@react-three/fiber';
import { useXR } from '@react-three/xr';
import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  HueSaturation,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import React, { useMemo, useRef } from 'react';
import { MathUtils, Vector2 } from 'three';

/**
 * Cinematic grading. Disabled inside XR sessions (headsets render directly).
 * `fx` carries one-shot spikes (flash/ca) and `sat`; `game` carries the stress meter.
 */
export function Effects({ fx, game, mission = false }) {
  const mode = useXR((s) => s.mode);
  const hue = useRef(null);
  const vig = useRef(null);
  const ca = useRef(null);
  const offset = useMemo(() => new Vector2(0.0004, 0.0004), []);

  useFrame(() => {
    const f = mission ? MathUtils.smoothstep(game.current.condition, 16, 100) : 0;
    const spike = fx.current.ca || 0;
    if (hue.current) hue.current.saturation = MathUtils.clamp((fx.current.sat || 0) - f * 0.55 + (fx.current.warm || 0) * 0.08, -1, 1);
    if (vig.current) vig.current.darkness = 0.55 + f * 0.45 + (fx.current.flash || 0) * 0.3;
    if (ca.current) ca.current.offset.set(0.0004 + spike * 0.012 + f * 0.0018, 0.0004 + spike * 0.008 + f * 0.0012);
  });

  if (mode) return null;
  return (
    <EffectComposer multisampling={4} disableNormalPass>
      <Bloom intensity={0.42} luminanceThreshold={0.88} luminanceSmoothing={0.2} mipmapBlur />
      <HueSaturation ref={hue} hue={0} saturation={0} />
      <ChromaticAberration ref={ca} offset={offset} radialModulation={false} modulationOffset={0} />
      <Vignette ref={vig} offset={0.25} darkness={0.55} blendFunction={BlendFunction.NORMAL} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
