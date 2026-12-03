# XR changelog (v3.1)

## Added
- `src/immersive/xr/XRKit.jsx`: XRRig (locomotion, snap turn, trigger/grip, haptics), world-space HUD and cards, AR placement + `ARWorld`.
- `src/immersive/xr/xrUtil.js`: haptic helper (`pulse`).
- `sfx.at(name, x, y, z)` and `setListener` for spatial audio.
- `XR_TESTING.md`, on-screen WebXR availability note, `?emulate=1`.

## Changed
- `ImmersiveExperience.jsx`: XR mode tracking, AR state, wiring of cards/HUD, haptic + spatial cues, VR distance check uses headset position.
- `Player.jsx`: AR auto-run to tapped station, spatial heartbeat + haptics in VR.
- `Town.jsx`: lighter shadows in XR, no shadows and a diorama base in AR.
- `Ambience.jsx`: spatial pickup sound in VR.
- `immersive.css`: XR/AR overlay rules.

## Not changed
Desktop controls, game state, challenges, scoring.
