# Test report — v0.6

**Final code: 110 of 110 automated checks passed** (playtest 43, worldtest 35, funtest 32), headless Chrome with software WebGL.

New checks use stand-in voice lists: natural voices preferred by gender, Devanagari for Hindi voices, manual voice choice, pitch near normal. New character models were checked by screenshot.

**NOT tested:** how any real voice sounds, a real phone, frame rate on real hardware (the new characters have more polygons; small details are skipped beyond 11 m), a human playing, the live site after this update.

---
The 0.5 report follows.

# Test report — v0.5

**Environment:** Linux, headless Google Chrome, software WebGL (no GPU). Run: `python tests/playtest.py`, `tests/worldtest.py`, `tests/funtest.py`.

**Final code: 106 of 106 automated checks passed** (playtest 43, worldtest 35, funtest 28).

## New in 0.5 and covered by funtest
Spoken lines call the speech engine with a per-gender voice (stand-in engine; no real audio), distinct goodbyes, roast battle and its timer, paper ball hit, wanted chase and fine, chair ride, chair race (positions set by script), dance, meltdown, and emulated phone touch in landscape and portrait (joystick + camera drag together, buttons, tap to interact and reply).

## Bug found and fixed
The delivery gig board was an invisible obstacle in 0.4.

## NOT tested
Real voices and how Hinglish sounds, a real phone (iPhone or Android), frame rate on real hardware, a human playing for fun and difficulty, the live GitHub Pages site after this update.

---
The 0.4 report follows.

# Test report — v0.4

**Environment:** Linux, headless Google Chrome, software WebGL (no GPU), Python http.server.
**Method:** automated scripts in `tests/`. Keys are real browser key presses; the walking bot steers by setting the camera angle. Where noted, the script places the player or sets state to reach a case quickly.

**Result on final code: 78 of 78 automated checks passed** (`playtest.py` 43, `worldtest.py` 35).

## Passed
| Area | Covered |
|---|---|
| Player | W A S D directions, sprint speed and energy drain, jump, wall and desk collision, mouse drag rotation, pause and resume |
| Lift | All eight trips in your brief, six back-to-back trips, walking out after arrival, stepping out while doors close, doors staying open on a player in the doorway |
| Mission | All nine steps played on foot in one run, with diplomatic ending, reward and completion screen. Other three endings and the reputation lock: state set by script |
| Incidents | All 14 triggered and resolved; escort through the lift; ignored printer case; scheduler starting one by itself. Player mostly placed next to the target by script |
| Delivery | Accept, pick up, hand over, payment, spill on sprint |
| Interaction | 30 fixed objects, 79 seats (sit and stand), a room door |
| NPCs | All 24 open their own dialogue; all 24 moved during a 60-second watch; none seen inside furniture or walls |
| UI / save | Directory tracking, store purchase, settings, controls, return to menu, continue, new game |
| Browser | No JavaScript errors, no missing files, no requests outside localhost |

## Found and fixed during testing
- A sign blocked the camera at spawn.
- Dialogue box covered the characters; hanging signs read mirrored from behind.
- A delivery started while every coworker was busy crashed the HUD.
- One run failed at mission step 3, probably because Rahul moved as the bot pressed E. Mission targets now wait when you are close; later runs passed.

## Failed
None outstanding in the automated checks.

## NOT tested
- **Frame rate on a real computer.** Software rendering gave about 7 fps, which says nothing about a GPU. Performance is unverified.
- **A human playing it.** Feel, difficulty, humour and camera comfort are untested.
- Sound (not listened to).
- Pointer-lock mouse look (only drag was tested).
- Camera collision as a separate check.
- Edge, Firefox, Safari, Windows, macOS.
