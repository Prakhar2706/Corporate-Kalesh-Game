// The lift: call, doors, floor selection, travel. Doors never close on the player.
import { CAB, FLOOR_NAMES } from './world.js';

export class Elevator {
  constructor(game) {
    this.game = game; this.state = 'closed'; this.open = 0; this.timer = 0; this.target = 0; this.shown = 0;
    this.cols = game.floors.map(f => f.solid(0, -16.05, 4, .22, 3.4, 'liftdoor'));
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
          if (this.state === 'closing') { this.state = 'travel'; this.timer = .9 + .7 * Math.abs(this.target - g.floor); this.total = this.timer; this.from = g.floor; }
          else this.state = 'closed';
        }
      }
    } else if (this.state === 'travel') {
      this.timer -= dt; g.camera.shake = .08;
      this.shown = Math.round(this.from + (this.target - this.from) * Math.min(1, 1 - this.timer / this.total));
      if (this.timer <= 0) {
        g.setFloor(this.target); this.state = 'opening'; g.audio.sfx('ding');
        g.ui.toast(`Floor ${this.target}: ${FLOOR_NAMES[this.target]}`);
      }
    }
    for (const f of g.floors) {
      const o = f.i === g.floor ? this.open : 0;
      f.liftDoors[0].p[0] = -1 - o * 1.95; f.liftDoors[1].p[0] = 1 + o * 1.95;
      this.cols[f.i].off = o > .7;
    }
  }
}
