# PAWS PROTECT — Judge-Ready Immersive Upgrade

This release upgrades the immersive mode from a proof-of-concept 3D scene into a compact game-style WebXR experience.

## What changed

- Cinematic 8.2s dog-encounter opening with approach → possible exposure → response beats.
- Animated dog GLB with a procedural fallback and a proper `SkeletonUtils` clone path for animation clips.
- Cinematic bite/recoil motion, red impact FX and urgency treatment.
- Desktop first-person controls: WASD, Shift sprint, mouse look and pointer lock.
- Four physical 3D care locations with smaller world labels instead of giant UI text.
- Added remote CC0 city/vegetation dressing plus a rescue ambulance in the completion scene, with error boundaries so network/asset failures do not break gameplay.
- Victim condition is visualized with fictional fatigue/wobble, posture changes, stress lighting and a red screen vignette.
- Checkpoints restore stability and award +25 session XP each run.
- Final rescue presentation explicitly shows `RESCUE SECURED.`, `4 / 4`, and `+100 XP` rescue bonus.
- WebXR VR/AR session entry remains available through `@react-three/xr`; AR uses surface hit testing instead of marker/barcode tracking.
- ACES filmic tone mapping and tightened HUD/overlay styling improve contrast and presentation.

## Research-backed technical stack

The immersive architecture uses React Three Fiber + `@react-three/xr`. The current `pmndrs/xr` project documents `createXRStore()`, `store.enterAR()`, `<XR>`, interactions, teleport, hit testing, hands/controllers and DOM overlays. Meta's WebXR First Steps React project is retained as a reference for the staged WebXR game approach.

The asset choices favor CC0 libraries that are practical for a web demo:

- Kenney Prototype Kit — dog model / animation-friendly prototype asset.
- Kenney Car Kit — ambulance for the rescue payoff.
- Kenney Nature Kit — tree dressing.
- Kenney City Kit (Commercial) — low-detail building dressing.

Exact source URLs and runtime file paths are recorded in `THIRD_PARTY_NOTICES.md`.

## Validation

- JSX/JavaScript syntax was parsed successfully with the installed TypeScript compiler's JSX parser for every project `.js/.jsx/.mjs` source file.
- The uploaded `package-lock.json` remains unchanged from the source archive.
- A full `npm install` could not be completed in this build environment because external registry DNS/network access is unavailable. Run `npm install`, `npm run lint`, and `npm run build` on the development machine before submission.


## Post-install hotfix — October 2026
- Fixed Three.js `SkeletonUtils` import for the installed Three.js module format (`import * as SkeletonUtils ...`).
- Fixed ESLint's `react-hooks/immutability` false positives around intentional imperative Three.js camera control.
- Added Node globals for `vite.config.js` so ESLint accepts Vite's `process.env.VITE_HTTPS` usage.
- This hotfix addresses the blank-page/build errors observed during local verification.
