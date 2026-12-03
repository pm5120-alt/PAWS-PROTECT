# Third-Party Notices

## Historical source references

PAWS PROTECT was developed from earlier open-source WebAR/WebXR examples. The current release does not use the earlier marker-based AR runtime.

- AR-TREASURE-HUNT: https://github.com/IEEE-CIS-MJCET-26/AR-TREASURE-HUNT
- Meta Quest WebXR First Steps React: https://github.com/meta-quest/webxr-first-steps-react (MIT reference; license retained at `third_party/meta-webxr-first-steps/LICENSE`)

## Runtime libraries

- React / React DOM
- Vite
- Three.js
- React Three Fiber
- React Three Drei
- @react-three/xr

## CC0 runtime asset sources

The immersive scene uses a small number of CC0 Kenney assets through the public `Hidencod/tge-assets` mirror. The mirror is used only as a delivery path for the original CC0 packs; PAWS PROTECT's authored gameplay, station designs, UI, educational text and environment composition are project-specific.

### Dog

- Source pack: Kenney **Prototype Kit**
- Original source: https://kenney.nl/assets/prototype-kit
- License: Creative Commons CC0
- Runtime mirror: `https://github.com/Hidencod/tge-assets`
- Runtime file: `packs/prototype-kit/animal-dog.glb`
- Runtime URL: `https://raw.githubusercontent.com/Hidencod/tge-assets/main/packs/prototype-kit/animal-dog.glb`

### City dressing

- Source pack: Kenney **City Kit (Commercial)**
- Original source: https://kenney.nl/assets/city-kit-commercial
- License: Creative Commons CC0
- Runtime mirror: `https://github.com/Hidencod/tge-assets`
- Runtime file used by the immersive scene: `packs/city-kit-commercial/low-detail-building-i.glb`
- Runtime URL: `https://raw.githubusercontent.com/Hidencod/tge-assets/main/packs/city-kit-commercial/low-detail-building-i.glb`

### Nature dressing

- Source pack: Kenney **Nature Kit**
- Original source: https://kenney.nl/assets/nature-kit
- License: Creative Commons CC0
- Runtime mirror: `https://github.com/Hidencod/tge-assets`
- Runtime file used by the immersive scene: `packs/nature-kit/tree-detailed.glb`
- Runtime URL: `https://raw.githubusercontent.com/Hidencod/tge-assets/main/packs/nature-kit/tree-detailed.glb`

### Rescue vehicle

- Source pack: Kenney **Car Kit**
- Original source: https://kenney.nl/assets/car-kit
- License: Creative Commons CC0
- Runtime mirror: `https://github.com/Hidencod/tge-assets`
- Runtime file used by the completion scene: `packs/car-kit/ambulance.glb`
- Runtime URL: `https://raw.githubusercontent.com/Hidencod/tge-assets/main/packs/car-kit/ambulance.glb`

## Project-created art and gameplay

The following are created specifically for PAWS PROTECT:

- PAWS PROTECT identity and Pawsentinals presentation
- immersive city composition and lighting setup
- dog-bite sequence choreography
- procedural victim and medic characters
- medical station models and checkpoint layout
- game rules, timer, fictional stability mechanic and XP flow
- WebXR session integration and AR surface-placement logic
- UI / CSS / HUD / overlays / completion sequence
- rabies-awareness educational copy and quiz content

## Medical-content sources

Medical-awareness claims are based on:

- World Health Organization (WHO): https://www.who.int/news-room/fact-sheets/detail/rabies
- WHO vaccination / immunization guidance: https://www.who.int/teams/control-of-neglected-tropical-diseases/rabies/vaccinations-and-immunization
- CDC post-exposure prophylaxis guidance: https://www.cdc.gov/rabies/hcp/clinical-care/post-exposure-prophylaxis.html

The game does not prescribe a universal vaccine schedule. The four checkpoints are a game structure and educational pathway, not individualized medical advice.

## Immersive Rescue v2 assets (bundled locally in public/models)

All 3D models are by Kenney (https://kenney.nl), CC0 1.0 (public domain): Mini Characters, Prototype Kit (dog), Cube Pets, City Kit (Commercial / Suburban / Roads), Car Kit, Nature Kit, Furniture Kit. Obtained via the CC0 mirror https://github.com/Hidencod/tge-assets.
Font: Fredoka (SIL OFL) via @fontsource/fredoka. Sound effects are synthesised in code (src/immersive/sfx.js).
Debug URL flags: ?stage=mission|complete|failed, &t=, &freeze=1, &x=, &z=, &camyaw=, &cond=, &done=1,2.
