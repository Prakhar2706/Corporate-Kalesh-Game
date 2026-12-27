// Boot, input and the frame loop.
import { Game, SAVE_KEY } from './game.js';
import { setupTouch } from './touch.js';

const $ = s => document.querySelector(s);
const canvas = $('#world');
const input = {
  held: new Set(), edges: new Set(), enabled: true,
  stick: { x: 0, y: 0, run: false }, runToggle: false,
  down(...k) { return k.some(c => this.held.has(c)); },
  pressed(...k) { return k.some(c => this.edges.has(c)); }
};

let game;
try { game = new Game(canvas, input); }
catch (err) { $('#fatal').textContent = 'Could not start: ' + err.message; $('#fatal').style.display = 'block'; throw err; }
window.__game = game; // debugging and automated tests
game.input = input;
setupTouch(game, input);

addEventListener('keydown', e => {
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (!e.repeat) input.edges.add(e.code);
  input.held.add(e.code);
});
addEventListener('keyup', e => input.held.delete(e.code));
addEventListener('blur', () => input.held.clear());

// mouse look: pointer lock when allowed, drag otherwise
let drag = false;
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse') return;
  drag = true;
  if (game.started && !game.talking && !game.ui.panel) canvas.requestPointerLock?.()?.catch?.(() => {});
});
addEventListener('pointerup', () => drag = false);
addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && game.started && !game.talking && !game.paused && (drag || document.pointerLockElement === canvas)) game.camera.rotate(e.movementX, e.movementY); });
addEventListener('wheel', e => { if (game.started && !game.ui.panel) game.camera.dist = Math.max(3, Math.min(11, game.camera.dist + Math.sign(e.deltaY) * .6)); }, { passive: true });
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement) return;
  // the browser swallows Esc while the pointer is locked, so treat an unexpected unlock as pause
  if (!game.expectUnlock && game.started && !game.talking && !game.ui.panel) game.ui.open('pause');
  game.expectUnlock = false;
});

let hasSave = false;
try { hasSave = !!localStorage.getItem(SAVE_KEY); } catch { /* blocked storage */ }
$('#btnContinue').style.display = hasSave ? '' : 'none';
function begin(load) {
  game.audio.unlock(); game.voice.unlock();
  if (load) game.load();
  else try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
  game.started = true; $('#menu').classList.remove('show'); $('#hud').classList.add('show');
  game.ui.close(); game.camera.snap(game);
  game.ui.toast(load ? 'Welcome back. Nothing got fixed while you were gone.' : 'CLOCKED IN. Your phone at Reception is ringing!', 4);
}
$('#btnStart').onclick = () => begin(false);
$('#btnContinue').onclick = () => begin(true);
// restarting from a finished or paused game needs a fresh world
$('#btnMenu').onclick = () => { game.save(); location.reload(); };

const bind = (id, fn) => $(id).oninput = e => fn(e.target.type === 'checkbox' ? e.target.checked : +e.target.value);
$('#btnRun').onclick = () => { input.runToggle = !input.runToggle; $('#btnRun').classList.toggle('on', input.runToggle); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { game.voice.stop(); input.releaseTouch?.(); input.held.clear(); } });
// voice pickers: browsers load their voice list late, so fill again whenever it changes
function fillVoices() {
  for (const [sel, slot] of [['#sVoiceF', 'f'], ['#sVoiceM', 'm']]) {
    const box = $(sel); box.length = 0; box.add(new Option('Automatic (best)', ''));
    for (const v of game.voice.list()) box.add(new Option(`${v.name} · ${v.lang}`, v.name));
    box.value = game.voice.prefs[slot] || ''; box.onchange = () => game.voice.choose(slot, box.value);
  }
}
fillVoices(); window.speechSynthesis?.addEventListener?.('voiceschanged', fillVoices);
$('#sTest').onclick = () => { game.voice.say(game.npc('priya'), 'Ek chhota sa task hai, bas das minute lagenge.'); game.voice.say(game.npc('rahul'), 'Sir, pichhle task ka post mortem abhi bhi chal raha hai.', true); };
bind('#sVoice', v => { game.voice.vol = v / 100; if (!v) game.voice.stop(); });
bind('#sMusic', v => game.audio.musicVol = v / 100);
bind('#sSfx', v => game.audio.sfxVol = v / 100);
bind('#sSens', v => game.camera.sens = v / 100);
bind('#sDist', v => game.camera.dist = v);
bind('#sShadow', v => game.renderer.shadows = v);

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  // slow machines still move at the right speed: run several small steps per frame
  let dt = Math.min((now - last) / 1000, .25); last = now;
  if (game.started) {
    do { const s = Math.min(dt, 1 / 30); game.update(s); input.edges.clear(); dt -= s; } while (dt > .001);
  } else {
    game.voice.update();
    for (const n of game.npcs) if (n.floor === 0) n.update(Math.min(dt, .05), game);
    input.edges.clear();
  }
  game.render(1 / 60);
}
requestAnimationFrame(frame);
