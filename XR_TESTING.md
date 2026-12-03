# XR testing guide (VR + AR)

Controls in VR (Quest-style controllers or hands)

| Action | Input |
|---|---|
| Move | Left thumbstick (relative to where you look) |
| Snap turn 30° | Right thumbstick left/right |
| Open the active station | Walk within ~4 m of the glowing beacon, press **trigger or grip** (or point at the station and click) |
| Quiz / fact buttons | Point the ray at a button, **trigger** (hands: **pinch**) |
| Flush the wound | Hold **trigger/grip**, or point and hold the "HOLD TO RUN WATER" button. Haptic pulses while held |
| Teleport (original feature) | HUD button `TELEPORT: OFF/ON`, then push the thumbstick forward and release. Off by default so it does not fight smooth movement |
| Leave | HUD `EXIT VR` button |

AR (table view): move the phone until a ring appears, **tap** to place the miniature town. Use SIZE -/+ , ROTATE, RE-PLACE (on-screen buttons and 3D buttons). **Tap the glowing station** and your character runs there and opens its challenge.

## Phone browser controls (no headset required)

Open the live site in Android Chrome and enter the 3D mission. You do **not** need to start an AR session to play on a phone.

| Action | Phone input |
|---|---|
| Move | Drag the left virtual joystick |
| Sprint | Hold **HOLD TO SPRINT** on the right |
| Look around | Drag across the 3D world with a finger |
| Interact | Tap the on-screen action prompt or a glowing station |
| Choose an answer / continue | Tap the on-screen card buttons |
| Flush the wound | Press and hold **HOLD TO RUN WATER** |

The touch controls appear during free movement and disappear while a quiz, fact card, or hold-to-flush panel is active. If the joystick does not appear, use a current mobile browser and reload the page. AR remains optional and requires a compatible Android ARCore device/browser and a secure HTTPS origin.

## 1. Desktop Chrome with the Meta Immersive Web Emulator
1. Install "Immersive Web Emulator" (Meta) from the Chrome Web Store.
2. `npm install` then `npm run dev`, open `http://localhost:5173` (localhost counts as secure).
3. Open DevTools, tab **Immersive Web Emulator**, choose Quest 3.
4. In the game press **VR READY** (or **AR READY**). Drag the emulated controllers in the emulator panel; trigger = left click on the controller, thumbsticks have on-screen controls.
5. No extension? Open `http://localhost:5173/?emulate=1` for the built-in in-page Quest 3 emulator.
6. Fast jump to the mission: `?stage=mission` (existing debug params still work).

## 2. Quest Browser over HTTPS
1. Phone/PC and Quest on the same Wi-Fi.
2. `VITE_HTTPS=true npm run dev` (Windows PowerShell: `$env:VITE_HTTPS="true"; npm run dev`). Vite prints a `https://192.168.x.x:5173` URL.
3. Open that URL in Quest Browser, accept the self-signed certificate warning (Advanced, Proceed).
4. Press **VR READY**. For passthrough AR on Quest 3 press **AR READY** (surface detection depends on your room scan).

## 3. Android Chrome for AR
1. Install Google Play Services for AR (ARCore) if prompted.
2. Run `VITE_HTTPS=true npm run dev`, open the HTTPS LAN URL in Chrome on the phone, accept the certificate.
3. Press **AR READY**, scan the floor/table, tap to place. Tap stations to play; quizzes appear as 3D cards in front of the camera. The phone vibrates on correct/wrong answers.

## Troubleshooting
- Buttons say `—`: the browser reports no WebXR device. Use the emulator or a headset.
- Black screen in AR: use Chrome on Android, not an in-app browser.
- Nothing happens on trigger: you are too far (~4 m limit) from the glowing station.
- Sound silent: tap the page once (audio needs a user gesture) and check the sound button.
