# PAWS Protect v3 — "Living Town" update

## Bugs fixed
| Symptom | Root cause | Fix |
|---|---|---|
| Cars drove **backwards** | Car-kit models face +Z, but the old `Cruiser` moved them toward -Z with rotation 0 (and the reverse for the other lane). The rescue ambulance had the same mistake. | Heading now follows travel direction. New `Cruiser` in `Vehicles.jsx`. Ambulance rotated to face its route. |
| Cars / ambulance **hovered** ("wheels flying") | Cars were placed at y = 0.5-0.51, but the model origin is already the ground line and the asphalt top is y = 0.2. | Cars sit on `ROAD_TOP` (0.2); parked ambulance on the kerb (`WALK_TOP`). |
| Wheels never turned | Cars were one rigid mesh | Wheels are split from the body and roll by *distance travelled* (`angle = distance / radius`). |
| Player's feet sank into asphalt | Player/walkers always at y = 0.05 | `groundY(x, z)` returns road or kerb height, smoothed over the curb. |
| Parked sedan/van faced the wrong way for left-hand traffic | layout | Re-oriented. |

## Physics & traffic (new)
- **Left-hand traffic** (India): lane x=+1.85 flows +Z, x=-1.85 flows -Z.
- **IDM car following**: cars accelerate, queue, brake and never overlap (headless sim: 10 min, 0 reversals, min bumper gap 2.2 m, hardest braking 3.7 m/s²).
- **Working traffic lights**: real signal heads with a 26 s cycle; cars stop on red, decide stop/go on amber.
- **Cars yield to the player** in their lane and **honk** if you stand in the road.
- Body **pitches** under braking/acceleration, tiny suspension bounce, **brake lights** glow when slowing, headlights, flashing police/ambulance light bars.

## Sound (all procedural WebAudio — no assets)
- Per-car **positional engine** (stereo pan, distance fade, speed pitch, doppler-ish bend).
- **Footsteps** tied to walking/sprinting pace, **car horn**, **birdsong + distant dog barks**.
- **Generative score**: warm major pads and plucks while calm → minor key, faster pulse as the stress meter rises (`sfx.setMood`).
- **Last-10-seconds countdown ticks**, paw-token collect chime.

## Look & gamification
- Festival **bunting** swaying between street lamps (instanced, colour-coded).
- 5 **awareness poster boards** (100% preventable, wash 15 min, don't wait, One Health, be a Paw Hero).
- **Butterflies** around flower beds, **birds** circling overhead, **drifting clouds**.
- **14 collectible paw tokens** on the route: +5 XP each, HUD counter, saved to the player profile (`addBonusXp`).
- Traffic is cleared during the rescue cutscene so the ambulance has a free road.

## Files
New: `src/immersive/Vehicles.jsx`, `Ambience.jsx`, `traffic.js`.
Edited: `actors.jsx`, `Town.jsx`, `Stations.jsx`, `Cinematics.jsx`, `Player.jsx`, `layout.js`, `config.js`, `sfx.js`, `ImmersiveExperience.jsx`, `immersive.css`, `hooks/useGameState.js`.

## Quick tuning knobs
- Traffic list: `TRAFFIC` in `Town.jsx` (model, lane, dir, cruise speed, offset).
- Signal timing: `mainSignal` / `SIGNAL_CYCLE` in `traffic.js`.
- Token positions: `PAW_SPOTS` in `Ambience.jsx`. Poster text: `POSTERS` in `layout.js`.
- Music mood threshold / chords: `CALM` / `TENSE` in `sfx.js`.

## 60-second smoke test
1. `npm install && npm run dev`, open the immersive mission.
2. Watch the main street: cars face forward, wheels spin, the stop at the red light and queue up.
3. Stand in the road: cars brake and honk.
4. Walk the route: footsteps, paw tokens chime and the HUD counter increments.
5. Let stress rise past ~45%: the music turns tense. Last 10 s: ticking.
6. Finish all 4 actions: the ambulance arrives facing the right way, wheels rolling, then stops.
