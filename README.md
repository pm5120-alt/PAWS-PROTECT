# PAWS PROTECT

<badge>FEATURED PROJECT #1</badge>

**Learn. Prevent. Protect.**

**Live demo:** https://pm5120-alt.github.io/PAWS-PROTECT/  
**Source code:** https://github.com/pm5120-alt/PAWS-PROTECT

PAWS PROTECT is a browser-based educational game created for the **Paws for Protection – Rabies Awareness Hackathon** under the topic **“Immersive Education using AR/VR and Gamification.”** The release combines an arcade care run with a judge-facing **WebXR Immersive Rescue** mode.

## Immersive XR (VR + AR) — v3.1

The WebXR mode is now fully playable, not just viewable. Details and test steps: **XR_TESTING.md**.

- **VR:** world-space HUD (timer, stability bar, actions, XP, paw tokens, objective), 3D quiz/fact cards with controller-ray + trigger or hand pinch (including the 3-pillar One Health multi-select), thumbstick move + snap turn, trigger/grip to open stations, hold-to-flush with haptics, original teleport behind a HUD toggle.
- **AR table view:** hit-test reticle, tap to place the town as a miniature, size/rotate/re-place controls, tap a station and the character runs there.
- **Cues:** haptics for pickups, answers, flushing and the stress heartbeat; spatial (HRTF) audio for the beacon ping, pickups, answers and heartbeat.
- **Performance:** postprocessing is off in XR, shadow map 1024 (none in AR), framebuffer scale 0.85 with foveation.
- **No headset?** An on-screen note explains what is missing; `?emulate=1` starts a built-in Quest 3 emulator.

Desktop play is unchanged.

## Current release

The project now ships as a **polished two-layer experience**: a retro 2D care game for fast onboarding, plus a 3D/WebXR rescue simulation for the main “immersive education” demonstration.

### Interactive game — “PAWS PROTECT: CARE RUN”

A short, arcade-style mission starts with a stylized dog-bite animation. The player then:

- moves a pixel-art character around a small top-down city map;
- finds **four care checkpoints** before a 55-second timer expires;
- earns **+25 XP** for each unique checkpoint;
- sees an educational fact card after each checkpoint;
- watches a fictional “decay” meter intensify as the timer falls;
- sees the avatar visually stabilize after a checkpoint;
- reaches a **MISSION COMPLETE / RESCUE** ending when all four checkpoints are collected;
- can retry the game after a timeout.

The decay effect is intentionally labelled as **fictional game mechanics**. It is not a model of how rabies symptoms progress.

### Important medical framing

The game uses **four checkpoints** because four-dose vaccine schedules exist in some clinical guidance. This is not presented as a universal prescription. Real post-exposure prophylaxis (PEP) varies according to previous vaccination, exposure category, immune status, route and local guidance.

The in-game lessons emphasize the broadly important actions supported by WHO and CDC guidance:

- wash and flush a possible exposure wound promptly and thoroughly with soap and water;
- seek urgent professional medical evaluation after a possible exposure;
- follow the PEP schedule given by the treating clinician/public-health service;
- dog vaccination and responsible animal care are major prevention measures;
- do not wait for symptoms.

### Learning core

- Five short rabies-learning cards
- Three safety decision scenarios
- Eight-question quiz
- Myth-busting content
- XP, levels and badges
- Local progress stored in `localStorage`
- One Health section
- Source links to WHO and CDC


## Immersive Rescue — judge-facing 3D/WebXR experience

The immersive mode is a real-time 3D rescue game built with React Three Fiber, Three.js and `@react-three/xr`. It is designed to look and behave like a compact game demo rather than a static 3D lesson.

### Experience flow

```text
CINEMATIC DOG ENCOUNTER
        ↓
BITE / POSSIBLE EXPOSURE
        ↓
START THE RESCUE CLOCK
        ↓
WOUND CARE → ANIMAL CARE → POST-EXPOSURE CARE → ONE HEALTH
        ↓
VICTIM STABILITY RECOVERS AFTER EACH ACTION
        ↓
RESCUE SECURED. · 4 / 4 · +100 XP
```

The desktop build supports WASD movement, Shift sprint, mouse look and click-based interactions. Compatible headsets can enter VR through WebXR, while compatible phones/headsets can attempt an AR session using surface hit testing. When XR is unavailable, the experience remains fully usable in Desktop 3D.

The dog encounter uses an animated GLB with fallback procedural geometry so the mission still has a playable path if a remote asset cannot be loaded. The world adds low-poly city, vegetation and ambulance assets as visual dressing, while the medical stations and rescue logic are authored specifically for PAWS PROTECT.

### Asset/runtime strategy

Third-party runtime models are CC0 assets from Kenney packs, accessed through the public `Hidencod/tge-assets` mirror. See `THIRD_PARTY_NOTICES.md` for exact runtime URLs, original sources and license notes. The app also keeps an error boundary around remote assets so a model/network failure does not take down the mission.

## Run locally

Requirements: Node.js 20.19+ and a modern browser such as Chrome or Edge.

```bash
npm install
npm run dev
```

Then open the local URL shown by Vite.

## Checks

```bash
npm run lint
npm run build
```

## Suggested judge flow

```text
HOME
  ↓
PLAY INTERACTIVE GAME
  ↓
BITE ANIMATION
  ↓
COLLECT 4 CHECKPOINTS
  ↓
DOSE FACT POPUPS
  ↓
MISSION COMPLETE
  ↓
LEARN / MISSIONS
  ↓
QUIZ
  ↓
PROGRESS + BADGES
  ↓
ONE HEALTH
```

## Medical sources

World Health Organization:
https://www.who.int/news-room/fact-sheets/detail/rabies

WHO rabies vaccination / immunization guidance:
https://www.who.int/teams/control-of-neglected-tropical-diseases/rabies/vaccinations-and-immunization

CDC post-exposure prophylaxis guidance:
https://www.cdc.gov/rabies/hcp/clinical-care/post-exposure-prophylaxis.html

## Safety

PAWS PROTECT is an **educational awareness game**, not a diagnostic or treatment service. The game mechanics are simplified and fictional for learning purposes. Real exposure decisions should be made with qualified healthcare/public-health professionals.

## Attribution

The current prototype no longer ships or runs the earlier marker-based AR runtime. The original AR project is retained in `THIRD_PARTY_NOTICES.md` as historical development provenance.

## Immersive Experience (WebXR)

PAWS PROTECT now includes an optional `Immersive Rescue` 3D learning mode built with React Three Fiber and `@react-three/xr`. The experience supports desktop interaction and, when a compatible secure-origin WebXR environment is available, VR and AR session entry. The immersive architecture was informed by Meta Quest's `webxr-first-steps-react` reference project; required MIT attribution is retained under `third_party/meta-webxr-first-steps/` and in `THIRD_PARTY_NOTICES.md`.

#
## Immersive Rescue — judge-facing 3D/WebXR experience

The immersive mode is a real-time 3D rescue game built with React Three Fiber, Three.js and `@react-three/xr`. It is designed to look and behave like a compact game demo rather than a static 3D lesson.

### Experience flow

```text
CINEMATIC DOG ENCOUNTER
        ↓
BITE / POSSIBLE EXPOSURE
        ↓
START THE RESCUE CLOCK
        ↓
WOUND CARE → ANIMAL CARE → POST-EXPOSURE CARE → ONE HEALTH
        ↓
VICTIM STABILITY RECOVERS AFTER EACH ACTION
        ↓
RESCUE SECURED. · 4 / 4 · +100 XP
```

The desktop build supports WASD movement, Shift sprint, mouse look and click-based interactions. Compatible headsets can enter VR through WebXR, while compatible phones/headsets can attempt an AR session using surface hit testing. When XR is unavailable, the experience remains fully usable in Desktop 3D.

The dog encounter uses an animated GLB with fallback procedural geometry so the mission still has a playable path if a remote asset cannot be loaded. The world adds low-poly city, vegetation and ambulance assets as visual dressing, while the medical stations and rescue logic are authored specifically for PAWS PROTECT.

### Asset/runtime strategy

Third-party runtime models are CC0 assets from Kenney packs, accessed through the public `Hidencod/tge-assets` mirror. See `THIRD_PARTY_NOTICES.md` for exact runtime URLs, original sources and license notes. The app also keeps an error boundary around remote assets so a model/network failure does not take down the mission.

## Run locally

```bash
npm install
npm run dev
```

### WebXR / headset testing

WebXR immersive sessions generally require a secure context. For local development, the project keeps normal `npm run dev` on HTTP for a simple laptop demo. For headset/phone testing, run the project from an HTTPS deployment or enable Vite's basic SSL option in a controlled development environment. The app always provides a Desktop 3D fallback when WebXR is unavailable.

The immersive flow is designed around four educational checkpoints: immediate wound-care action, animal vaccination / responsible care, healthcare / PEP follow-up, and One Health community prevention.


## Live demo

[Play PAWS PROTECT](https://pm5120-alt.github.io/PAWS-PROTECT/) — multilingual rabies-awareness experience with an interactive 3D/WebXR mode. This is an educational prototype; use the desktop experience or a supported headset/browser for XR.

The GitHub Actions workflow builds the static app from the main branch and republishes it to GitHub Pages on each push.
