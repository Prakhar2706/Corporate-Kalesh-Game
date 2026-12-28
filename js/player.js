// Player movement, collision, jumping and the third-person camera.
import { animate, makeCharacter } from './character.js';

const R = .36;
export class Player {
  constructor() {
    this.char = makeCharacter({ shirt: 0xff7a3d, pants: 0x25304a, style: 'spiky', skin: 0xd19570 });
    this.vx = 0; this.vz = 0; this.vy = 0; this.y = 0; this.ground = 0; this.seat = null; this.speed = 0; this.emote = ''; this.emoteT = 0;
  }
  get x() { return this.char.root.p[0]; }
  get z() { return this.char.root.p[2]; }
  place(x, z, rot) { this.char.root.p = [x, 0, z]; this.y = this.vy = this.vx = this.vz = 0; this.seat = null; if (rot !== undefined) this.char.root.r[1] = rot; }
  sit(seat) { this.seat = seat; this.char.root.p = [seat.x, 0, seat.z]; this.char.root.r[1] = seat.rot; this.y = this.vx = this.vz = this.vy = 0; }
  stand() { if (!this.seat) return; const s = this.seat; this.place(s.ax, s.az); }
  update(dt, input, yaw, game) {
    const floor = game.floors[game.floor], st = game.stats;
    let ix = 0, iz = 0;
    if (input.enabled) {
      iz = (input.down('KeyW', 'ArrowUp') ? 1 : 0) - (input.down('KeyS', 'ArrowDown') ? 1 : 0);
      ix = (input.down('KeyD', 'ArrowRight') ? 1 : 0) - (input.down('KeyA', 'ArrowLeft') ? 1 : 0);
    }
    const stick = input.stick;
    if (input.enabled && (stick.x || stick.y)) { ix = stick.x; iz = -stick.y; }
    const riding = game.fun.riding;
    if (this.seat) {
      if (ix || iz || (input.enabled && input.down('Space'))) this.stand();
      else { st.energy = Math.min(100, st.energy + 9 * dt); animate(this.char, dt, 'sit'); return; }
    }
    const moving = !!(ix || iz);
    if (st.energy <= 0) this.tired = true; if (st.energy > 18) this.tired = false;
    const sprint = moving && (input.down('ShiftLeft', 'ShiftRight') || input.runToggle || stick.run) && !this.tired;
    let max = sprint ? (st.shoes ? 9.6 : 8) : (st.energy < 15 ? 3 : 4.4);
    if (riding) max = sprint ? 12.5 : 9;
    let tx = 0, tz = 0;
    if (moving) {
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw), l = Math.max(1, Math.hypot(ix, iz));
      tx = (fx * iz - fz * ix) / l * max; tz = (fz * iz + fx * ix) / l * max;
    }
    const k = 1 - Math.exp(-(riding ? (moving ? 2.6 : 1.3) : moving ? 11 : 14) * dt);
    this.vx += (tx - this.vx) * k; this.vz += (tz - this.vz) * k;
    if (!riding && input.enabled && input.pressed('Space') && this.y <= this.ground + .02) { this.vy = 6.2; game.audio.sfx('jump'); }
    this.vy -= 17 * dt; this.y += this.vy * dt;

    let x = this.x, z = this.z;
    const steps = Math.max(1, Math.ceil(Math.hypot(this.vx, this.vz) * dt / .15));
    for (let s = 0; s < steps; s++) {
      x += this.vx * dt / steps; z += this.vz * dt / steps;
      for (let pass = 0; pass < 2; pass++) {
        for (const c of floor.colliders) if (!c.off && this.y < c.h - .06) [x, z] = push(x, z, c);
        for (const n of game.npcs) if (n.floor === game.floor && this.y < 1.4) {
          const dx = x - n.x, dz = z - n.z, d = Math.hypot(dx, dz);
          if (d < .66 && d > .001) {
            const imp = Math.hypot(this.vx, this.vz);
            x += dx / d * (.66 - d); z += dz / d * (.66 - d);
            if (imp > (riding ? 4 : 5.5)) game.bump(n);
          }
        }
      }
    }
    // NPC pushes must never leave the player inside a wall
    for (const c of floor.colliders) if (!c.off && this.y < c.h - .06) [x, z] = push(x, z, c);
    x = Math.max(-21.6, Math.min(21.6, x)); z = Math.max(-19.6, Math.min(floor.maxZ - .4, z));
    // land on whatever is underneath
    this.ground = 0;
    for (const c of floor.colliders) if (!c.off && c.h < 2 && x > c.x0 - .15 && x < c.x1 + .15 && z > c.z0 - .15 && z < c.z1 + .15 && this.y >= c.h - .4) this.ground = Math.max(this.ground, c.h);
    if (this.y <= this.ground) { this.y = this.ground; this.vy = 0; }
    const moved = Math.hypot(x - this.x, z - this.z) / Math.max(dt, .001);
    this.char.root.p = [x, this.y, z];
    this.speed = moved;
    if (Math.hypot(this.vx, this.vz) > .5) {
      let d = Math.atan2(this.vx, this.vz) - this.char.root.r[1]; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.char.root.r[1] += d * Math.min(1, dt * 13);
    } else if (game.talking && !game.talking.object && game.talking.x !== undefined) {
      let d = Math.atan2(game.talking.x - x, game.talking.z - z) - this.char.root.r[1]; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.char.root.r[1] += d * Math.min(1, dt * 8);
    }
    if (sprint && moved > 5) st.energy = Math.max(0, st.energy - 7 * dt);
    else if (!moving) st.energy = Math.min(100, st.energy + 1.6 * dt);
    this.sprinting = sprint && moved > 5;
    this.emoteT -= dt;
    const airborne = this.y > this.ground + .04;
    const pose = riding ? 'sit' : airborne ? 'jump' : moved > .5 ? (game.carrying ? 'carry' : moved > 5.5 ? 'run' : 'walk') : this.emoteT > 0 ? this.emote : game.talking ? 'talk' : game.carrying ? 'carry' : 'idle';
    animate(this.char, dt, pose, moved, st.energy < 15 ? 'sad' : '');
  }
}

function push(x, z, c) {
  const nx = Math.max(c.x0, Math.min(x, c.x1)), nz = Math.max(c.z0, Math.min(z, c.z1)), dx = x - nx, dz = z - nz, d = Math.hypot(dx, dz);
  if (d >= R) return [x, z];
  if (d > 1e-6) return [nx + dx / d * R, nz + dz / d * R];
  const e = [[x - c.x0, c.x0 - R, z], [c.x1 - x, c.x1 + R, z], [z - c.z0, x, c.z0 - R], [c.z1 - z, x, c.z1 + R]].sort((a, b) => a[0] - b[0])[0];
  return [e[1], e[2]];
}

export class Camera {
  constructor() { this.yaw = 0; this.pitch = .42; this.dist = 6.5; this.sens = 1; this.eye = [0, 6, 10]; this.target = [0, 1, 0]; this.shake = 0; this.shot = null; this.shotT = 0; }
  rotate(dx, dy) { this.yaw -= dx * .0028 * this.sens; this.pitch = Math.max(-.05, Math.min(1.25, this.pitch + dy * .0024 * this.sens)); }
  cinematic(eye, target, secs) { this.shot = { eye, target }; this.shotT = secs; }
  // head of a person in the world, standing or seated
  head(n) { const c = n.char, h = c.body.s[1]; return [c.root.p[0], c.root.p[1] + (n.seat ? 1.6 : 1.86) * h, c.root.p[2]]; }
  // Film-style dialogue framing: over the listener's shoulder onto the speaker's face; cut when the speaker changes.
  conversation(game, floor) {
    const p = game.player, t = game.talking, v = game.voice;
    if (t.object) {
      const a = p.char.root.r[1], h = this.head(p);
      return { eye: this.collide(floor, h, [h[0] + Math.sin(a + .7) * 2.4, h[1] + .35, h[2] + Math.cos(a + .7) * 2.4]), target: [h[0], h[1] - .1, h[2]], key: 'obj' };
    }
    const sp = v.speaker === 'you' ? p : v.speaker?.char && v.speaker.floor === game.floor ? v.speaker : t;
    const listener = sp === p ? t : p;
    const s = this.head(sp), l = this.head(listener);
    let dx = l[0] - s[0], dz = l[2] - s[2], d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    // keep the side the camera is already on, so cuts do not cross the line
    let side = this.side || 1;
    const back = Math.max(.9, 1.5 - d * .15), off = .62;
    const eye = [l[0] + dx * back + -dz * off * side, Math.max(s[1], l[1]) + .12, l[2] + dz * back + dx * off * side];
    this.side = side;
    return { eye: this.collide(floor, s, eye), target: [s[0], s[1] - .08, s[2]], key: sp === p ? 'you' : sp.id };
  }
  update(dt, game) {
    const p = game.player, floor = game.floors[game.floor];
    let target = [p.x, p.y + 1.55, p.z], eye, cut = false;
    const inCab = game.lift.inside();
    if (this.shotT > 0) { this.shotT -= dt; eye = this.shot.eye; target = this.shot.target; }
    else if (game.talking) {
      if (!this.wasTalking) { const t = game.talking, a = Math.atan2(t.x - p.x, t.z - p.z); this.side = Math.sin(this.yaw - a) > 0 ? -1 : 1; }
      const shot = this.conversation(game, floor); eye = shot.eye; target = shot.target;
      cut = shot.key !== this.shotKey; this.shotKey = shot.key;
    } else if (inCab) {
      // inside the glass lift, looking out at the city through the back wall
      eye = [1.55, 2.7, -16.45]; target = [-.7, 1.65 + (game.lift.state === 'travel' ? .3 : 0), -20.5];
    }
    else {
      const c = Math.cos(this.pitch);
      eye = this.collide(floor, target, [target[0] + Math.sin(this.yaw) * c * this.dist, target[1] + Math.sin(this.pitch) * this.dist, target[2] + Math.cos(this.yaw) * c * this.dist]);
    }
    const k = cut ? 1 : 1 - Math.exp(-(this.shotT > 0 || game.talking ? 6 : inCab ? 10 : 16) * dt);
    if (!game.talking && this.wasTalking) this.shotKey = null;
    this.wasTalking = !!game.talking;
    for (let i = 0; i < 3; i++) { this.eye[i] += (eye[i] - this.eye[i]) * k; this.target[i] += (target[i] - this.target[i]) * Math.min(1, k * 1.4); }
    this.shake = Math.max(0, this.shake - dt);
    const s = this.shake * .25;
    return [[this.eye[0] + (Math.random() - .5) * s, this.eye[1] + (Math.random() - .5) * s, this.eye[2]], this.target];
  }
  snap(game) { this.shotT = 0; this.update(100, game); }
  // pull the camera in when a wall or tall object is between it and the player
  collide(floor, from, to) {
    let best = 1;
    const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    for (const c of floor.colliders) {
      if (c.off || c.tag === 'glass' || c.tag === 'door' || c.h < 1.5) continue;
      let t0 = 0, t1 = 1, hit = true;
      for (const [o, v, lo, hi] of [[from[0], d[0], c.x0 - .2, c.x1 + .2], [from[1], d[1], -1, c.h + .15], [from[2], d[2], c.z0 - .2, c.z1 + .2]]) {
        if (Math.abs(v) < 1e-6) { if (o < lo || o > hi) hit = false; continue; }
        let a = (lo - o) / v, b = (hi - o) / v; if (a > b) [a, b] = [b, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) hit = false;
      }
      if (hit && t0 > 0) best = Math.min(best, t0);
    }
    const t = Math.max(.12, best - .02);
    const out = [from[0] + d[0] * t, from[1] + d[1] * t, from[2] + d[2] * t];
    if (best < .5) out[1] += (.5 - best) * 4;
    return out;
  }
}
