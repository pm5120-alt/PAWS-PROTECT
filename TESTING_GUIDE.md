# PAWS PROTECT testing guide

## 1. Install and build

```bash
npm install
npm run lint
npm run build
```

The current release should produce no ESLint errors and a successful Vite production build.

## 2. Home

Confirm the home page opens and these destinations work:

- Game
- Learn
- Missions
- Quiz
- Progress
- One Health
- About

Confirm the three front-page categories are visible:

**Know It · Act Fast · Prevent It**

and that the prevention grid contains small dog/safety symbols.

## 3. Interactive game

Click **PLAY THE INTERACTIVE GAME**.

Confirm:

1. The bite animation loads.
2. The retro dog and person are visible.
3. The mission changes to the playable map automatically after the intro.
4. The timer starts at 55 seconds.
5. Four dose/checkpoint tokens are visible.
6. WASD and arrow keys move the player.
7. Clicking a token also collects it.
8. A collected token disappears.
9. Each unique token gives +25 XP.
10. The educational checkpoint panel appears after collection.
11. The fictional decay meter rises as time passes.
12. The avatar visibly becomes more glitched/aged as decay rises.
13. Collecting a checkpoint drops the fictional decay meter back toward safe.
14. The fourth checkpoint ends the round in **MISSION COMPLETE**.
15. The completion bonus is awarded once.
16. Reset / replay starts a fresh round.
17. Letting the timer reach zero produces **MISSION FAILED** and a retry button.
18. The failure screen clearly labels the death/decay behavior as fictional game mechanics.

## 4. Learning

Complete all five cards.

Confirm:

- each unique card awards +20 XP only once;
- progress bar moves;
- navigation works;
- refresh keeps completed cards.

## 5. Missions

Complete the bite, scratch and myth scenarios.

Confirm:

- correct choices award XP once;
- incorrect choices provide feedback;
- all three can be completed;
- the completion bonus is applied on the third completed scenario.

## 6. Quiz

Answer all eight questions.

Confirm:

- final answer is counted;
- score is correct;
- first completion gives +100 XP;
- replay does not farm the completion bonus;
- best score is stored.

## 7. Progress

Verify:

- level changes with XP;
- learning count;
- mission count;
- game checkpoint history;
- game completion;
- best time;
- badge unlock state;
- refresh persistence;
- Reset demo progress.

## 8. One Health / About

Confirm both pages load, links open, team information is present, and the WHO / CDC source links work.

## 9. Medical-content sanity check

The interface must not claim that individual vaccine doses literally remove clinical rabies symptoms. The visible decay meter is labelled as a **fictional gameplay effect**. The educational text should consistently emphasize prompt wound washing, urgent professional care, completing the recommended PEP schedule, and animal vaccination.


## Immersive Rescue — WebXR smoke test

1. Run `npm install`, `npm run lint`, and `npm run build`.
2. Run `npm run dev`.
3. Open the app and choose **Immersive Experience**.
4. Watch the short dog-encounter intro. The dog approaches, the bite moment flashes, and the rescue mission begins automatically after the intro; **START RESCUE** is also available as a manual skip.
5. Confirm the mission HUD is compact and the large intro card is gone once the mission starts.
6. In Desktop 3D, use **WASD / arrow keys**. Sprint with **Shift**. Click a glowing checkpoint to open its learning challenge.
7. Complete the four checkpoints in order: **DOSE 01 Wound Care → DOSE 02 Animal Prevention → DOSE 03 Health Clinic → DOSE 04 One Health**.
8. Each first-time checkpoint awards +25 XP and opens an educational fact card. The visible “stability” deterioration is a fictional game mechanic, not a model of rabies symptoms.
9. Complete DOSE 04 to reach **RESCUE SECURED**. Confirm the Immersive Guardian badge/progress update.
10. Let the timer expire once and confirm **SIMULATION OVER** and **RETRY SIMULATION** appear.
11. Refresh the app and open Progress. Confirm immersive checkpoint history, XP and badge state persist.
12. On a WebXR-capable secure-origin device, test **Enter VR**. Controllers provide pointer interaction and teleport support through `@react-three/xr`.
13. On a compatible AR device, test **Enter AR** and place the scene on a detected surface. If XR is unavailable, the app remains fully usable in Desktop 3D.

WebXR headset testing normally needs HTTPS/secure origin. The normal local laptop demo intentionally stays on HTTP; use an HTTPS deployment for actual headset/phone testing.
