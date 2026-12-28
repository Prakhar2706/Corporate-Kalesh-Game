# CORPORATE KALESH 0.6

## New in 0.6
- More natural voices: the game picks the most human voice your device has, barely changes its pitch, and gives Hindi voices Devanagari text. Choose and test voices in Settings.
- Rebuilt characters: adult proportions, smooth bodies, proper faces, hair and hands, breathing and weight shifts.

### Getting the best voices
Voices come from your device, not from the game. Desktop: Microsoft Edge has the most natural ones (marked "Natural": Swara, Madhur, Neerja, Prabhat). Android: install the Hindi voice in Google speech services. iPhone: the browser may not offer enhanced voices.

## New in 0.5
- Characters speak out loud (your browser's built-in voices; volume in Settings).
- A separate conversation set and goodbyes for each of the 24 coworkers, plus timed roast battles.
- Paper ball throwing (F), HR wanted stars, office chair riding (R) and Chair Grand Prix, dancing (B), total-office meltdown when Kalesh hits 100.
- Touch controls for phones and tablets: left thumb moves (push far to run), right side drags the camera.

## Run
1. Extract the ZIP.
2. Open a terminal / Command Prompt in the `corporate-kalesh-v04` folder.
3. `python -m http.server 8000`
4. Open http://localhost:8000/ in Chrome or Edge.

No internet, install or external library needed. Do not double-click `index.html`; browsers block the scripts that way.

## Controls
| Key | Action |
|---|---|
| W A S D / arrows | Move |
| Mouse | Click the game to lock and look, or drag |
| Wheel | Camera distance |
| Shift / Space | Sprint / Jump |
| E | Talk, use, sit, pick up, open door |
| Q | Call lift; inside, open floor buttons |
| 1–4 | Choose floor or dialogue reply |
| Tab | Employee directory |
| Esc | Pause / close |

After a dialogue, click the game once to lock the mouse again.

## What to do
- **Mission: The Missing CTA.** Starts with the ringing phone at Reception. Nine steps, four endings.
- **Incidents.** After the second mission step, something happens every so often: fights, a failed deployment, IT tickets, a salary sheet at the printer, a missing colleague, HR, your manager, a client call, an emergency meeting.
- **Delivery gigs.** Orange board near Reception. Sprinting, jumping and bumping people spill the load.
- **Admin store.** Talk to Manish (ground floor): shoes, headphones, shirt, VIP chai.

## What the stats do
- Energy: sprinting drains it; standing, sitting, chai and food restore it. Very low energy slows you.
- Reputation: 55+ unlocks the diplomatic ending; 65+ unlocks a Director spot award.
- Network: 3+ tracks anyone from the directory; 4+ gets a mission shortcut from Meera; 5+ shows the whole floor on the minimap.
- Kalesh: incidents come sooner as it rises; the deployment failure needs 30+.
- Money: earned from deliveries, incidents and the mission; spent on food and the store.

Progress saves in your browser (Continue Game).

## Code
`js/engine.js` renderer · `world.js` floors, collision, pathfinding · `character.js` rigs and animation · `npc.js` behaviour · `player.js` movement and camera · `elevator.js` · `missions.js` · `events.js` · `jobs.js` · `data.js` roster and dialogue · `ui.js` · `audio.js` · `game.js` · `main.js`

`backup/` holds your untouched Version 0.2.

## Not in this build
- Missions 2–5 (Friday escalation, appraisal, production, office politics). Some of their themes appear as short incidents.
- Stairs; the lift is the only way between floors.
- Recorded voice acting, imported 3D models. Characters and sound are generated in code.
- Camera cut-scenes, apart from dialogue framing and the lift view.
- Three.js: this build uses its own small WebGL2 renderer, so it runs offline.
