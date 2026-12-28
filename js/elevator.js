// The lift: call, doors, floor selection, travel. Doors never close on the player.
// The lift: doors, floor selection, travel time, and the city view through its glass back wall.
import { CAB, FLOOR_NAMES } from './world.js';
import { Batch, Node } from './engine.js';

export const STOREY = 4.2;
// A city block behind the tower. It slides down while the lift goes up, so the ride is visible.
function skyline(renderer) {
  const b = new Batch(); let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  b.add('box', 0x7f9a6a, [0, -30, -60], [140, 1, 90]);                         // ground far below
  b.add('box', 0x59606e, [0, -29.4, -27], [140, .2, 6]);                       // road
  for (let row = 0; row < 3; row++) for (let i = -9; i <= 9; i++) {
    const w = 3 + r() * 4, d = 3 + r() * 4, h = 14 + r() * (row ? 46 : 26), x = i * 6.5 + r() * 2, z = -40 - row * 14 - r() * 4;
    const c = [0x8e9bb3, 0xa9b4c6, 0x6f7f9c, 0xc2b8a3, 0x9fb0a8][Math.floor(r() * 5)];
    b.add('box', c, [x, -30 + h / 2, z], [w, h, d]);
    for (let y = -27; y < -30 + h - 1; y += 2.1) b.add('box', r() < .3 ? 0xffe9a8 : 0x3d4a63, [x, y, z + d / 2 + .02], [w * .8, .9, .04]);
    if (r() < .25) b.add('box', 0xd9443a, [x, -30 + h + .5, z], [.15, 1, .15]);
  }
  renderer.meshes.skyline = renderer.upload(b.data);
  const n = new Node('skyline'); n.vc = true; return n;
}

export class Elevator {
  constructor(game) {
    this.game = game; this.state = 'closed'; this.open = 0; this.timer = 0; this.target = 0; this.shown = 0; this.level = 0;
    this.cols = game.floors.map(f => f.solid(0, -16.05, 4, .22, 3.4, 'liftdoor'));
    this.city = skyline(game.renderer);
  }
  get moving() { return this.state === 'closing' || this.state === 'travel'; }
  inside() { const p = this.game.player; return p.z < CAB.z1 - .25 && Math.abs(p.x) < 2; }
  inDoorway() { const p = this.game.player; return Math.abs(p.z - CAB.z1) < .55 && Math.abs(p.x) < 2.2; }
  near() { const p = this.game.player; return this.inside() || Math.hypot(p.x, p.z + 15.6) < 3.6; }
  call() {
    if (this.state === 'travel') return;
    this.game.audio.sfx('ding'); this.state = 'opening';
  }
  // choose floor i (0..3) from inside the car
  select(i) {
    const g = this.game;
    if (!this.inside() || this.state === 'travel') return false;
    if (i === g.floor) { g.ui.toast(`You are already on floor ${i}. Doors open.`); this.call(); return true; }
    this.target = i; this.shown = g.floor; this.state = 'closing'; g.audio.sfx('click');
    return true;
  }
  update(dt) {
    const g = this.game;
    if (this.state === 'opening') { this.open = Math.min(1, this.open + dt * 1.8); if (this.open === 1) { this.state = 'open'; this.timer = 7; } }
    else if (this.state === 'open') {
      if (this.inside() || this.inDoorway()) this.timer = 4; else if ((this.timer -= dt) <= 0) this.state = 'autoclose';
    } else if (this.state === 'autoclose' || this.state === 'closing') {
      if (this.inDoorway()) this.state = 'opening';
      else if (this.state === 'closing' && !this.inside()) { this.state = 'opening'; g.ui.toast('You stepped out. Trip cancelled.'); }
      else {
        this.open = Math.max(0, this.open - dt * 1.8);
        if (this.open === 0) {
          if (this.state === 'closing') { this.state = 'travel'; this.timer = 1.6 + 1.1 * Math.abs(this.target - g.floor); this.total = this.timer; this.from = g.floor; g.audio.sfx('liftgo'); }
          else this.state = 'closed';
        }
      }
    } else if (this.state === 'travel') {
      this.timer -= dt; g.camera.shake = Math.max(g.camera.shake, .025);
      const p = Math.min(1, 1 - this.timer / this.total), e = p * p * (3 - 2 * p);
      this.level = this.from + (this.target - this.from) * e;
      this.shown = Math.round(this.level);
      if (this.timer <= 0) {
        this.level = this.target; g.setFloor(this.target); this.state = 'opening'; g.audio.sfx('ding');
        g.ui.toast(`Floor ${this.target}: ${FLOOR_NAMES[this.target]}`);
      }
    }
    if (this.state !== 'travel') this.level = g.floor;
    // the city's ground is level with ours on the ground floor
    this.city.p[1] = 29.7 - this.level * STOREY;
    for (const f of g.floors) {
      const o = f.i === g.floor ? this.open : 0;
      f.liftDoors[0].p[0] = -1 - o * 1.95; f.liftDoors[1].p[0] = 1 + o * 1.95;
      this.cols[f.i].off = o > .7;
    }
  }
}
