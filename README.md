# PAWS PROTECT

**FEATURED PROJECT #1**

**Learn. Prevent. Protect.**

**Live demo:** https://pm5120-alt.github.io/PAWS-PROTECT/  
**Source code:** https://github.com/pm5120-alt/PAWS-PROTECT

PAWS PROTECT is a browser-based educational game created for the **Paws for Protection – Rabies Awareness Hackathon** under the topic **“Immersive Education using AR/VR and Gamification.”** It now presents one game only: **Immersive Rescue**, a 3D world playable with desktop controls, phone touch controls, and compatible AR/VR devices.

## Immersive XR (VR + AR) — v3.1

The WebXR mode is now fully playable, not just viewable. Details and test steps: **XR_TESTING.md**.

- **VR:** world-space HUD (timer, stability bar, actions, XP, paw tokens, objective), 3D quiz/fact cards with controller-ray + trigger or hand pinch (including the 3-pillar One Health multi-select), thumbstick move + snap turn, trigger/grip to open stations, hold-to-flush with haptics, original teleport behind a HUD toggle.
- **AR table view:** hit-test reticle, tap to place the town as a miniature, size/rotate/re-place controls, tap a station and the character runs there.
- **Cues:** haptics for pickups, answers, flushing and the stress heartbeat; spatial (HRTF) audio for the beacon ping, pickups, answers and heartbeat.
- **Performance:** postprocessing is off in XR, shadow map 1024 (none in AR), framebuffer scale 0.85 with foveation.
- **No headset?** An on-screen note explains what is missing; `?emulate=1` starts a built-in Quest 3 emulator.

Desktop controls: WASD to move, Shift to sprint, mouse drag or double-click to look, and E to interact. Phone controls: use the on-screen virtual joystick to move, hold the sprint button to run, and drag across the 3D world to look around. Touch prompts and choices work directly on the screen.

## Current release

The public game is now **one immersive 3D rescue experience**. The former 2D CARE RUN / pixel-art game has been removed from the app and its navigation. After choosing a language, players enter the 3D experience directly; there is no separate 2D game to select.

The mission opens with a cinematic dog encounter and guides the player through four educational checkpoints: immediate wound care, responsible animal care, professional post-exposure care, and One Health community prevention. The in-game stability/stress effect is fictional gameplay and is not a model of rabies symptoms.

### Important medical framing

The mission uses **four educational checkpoints**, not a universal vaccine schedule or medical prescription. Real post-exposure prophylaxis (PEP) varies according to previous vaccination, exposure category, immune status, route and local guidance.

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


## Immersive Rescue — the 3D game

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

The desktop build supports WASD movement, Shift sprint, mouse look and click-based interactions. On Android phones, the on-screen joystick moves the character, a hold button sprints, and dragging the 3D scene moves the camera. Compatible Android devices and browsers can enter AR through WebXR when their browser and AR services support it; compatible headsets can enter VR. Standard touch gameplay remains available without a headset.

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
OPEN WEBSITE
  ↓
SELECT LANGUAGE
  ↓
ENTER THE 3D IMMERSIVE WORLD
  ↓
CINEMATIC DOG ENCOUNTER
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

PAWS PROTECT is built around the `Immersive Rescue` 3D game using React Three Fiber and `@react-three/xr`. Desktop and phone touch controls work in the browser; VR and AR sessions are available where a compatible secure-origin WebXR environment and supported device are present. The immersive architecture was informed by Meta Quest's `webxr-first-steps-react` reference project; required MIT attribution is retained under `third_party/meta-webxr-first-steps/` and in `THIRD_PARTY_NOTICES.md`.

## Immersive Rescue — the 3D game details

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

The desktop build supports WASD movement, Shift sprint, mouse look and click-based interactions. On Android phones, the on-screen joystick moves the character, a hold button sprints, and dragging the 3D scene moves the camera. Compatible Android devices and browsers can enter AR through WebXR when their browser and AR services support it; compatible headsets can enter VR. Standard touch gameplay remains available without a headset.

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

The immersive flow is designed around four educational checkpoints: immediate wound-care action, animal vaccination / responsible care, healthcare / PEP follow-up, and One Health community prevention. Mobile-browser play uses the virtual joystick and touch-drag camera controls; AR placement is an optional device capability, not a requirement for playing.


## Live demo

[Play PAWS PROTECT](https://pm5120-alt.github.io/PAWS-PROTECT/) — multilingual rabies-awareness experience with an interactive 3D/WebXR mode. This is an educational prototype; use the desktop experience or a supported headset/browser for XR.

The GitHub Actions workflow builds the static app from the main branch and republishes it to GitHub Pages on each push.
