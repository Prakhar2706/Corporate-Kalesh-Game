// The four floors: geometry, colliders, seats, interactable objects and pathfinding.
import { Batch, Node } from './engine.js';

export const FLOOR_NAMES = ['Reception & Cafeteria', 'Marketing & MarTech', 'Engineering & QA', 'Sales & Leadership'];
export const CAB = { x0: -2, x1: 2, z0: -20, z1: -16 };

class Floor {
  constructor(i) {
    this.i = i; this.batch = new Batch(); this.glassBatch = new Batch(); this.colliders = []; this.signDefs = [];
    this.seats = {}; this.objects = []; this.props = []; this.doors = []; this.spots = {};
    this.minZ = -16; this.maxZ = i === 0 ? 29 : 16;
  }
  box(color, x, y, z, w, h, d, ry = 0) { this.batch.add('box', color, [x, y, z], [w, h, d], ry); }
  cyl(color, x, y, z, r, h) { this.batch.add('cyl', color, [x, y, z], [r * 2, h, r * 2]); }
  ball(color, x, y, z, w, h = w, d = w) { this.batch.add('sphere', color, [x, y, z], [w, h, d]); }
  solid(x, z, w, d, h = 3.4, tag = '') { const c = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h, tag }; this.colliders.push(c); return c; }
  block(color, x, z, w, h, d, tag) { this.box(color, x, h / 2, z, w, h, d); return this.solid(x, z, w, d, h, tag); }
  sign(...a) { this.signDefs.push(a); }
  obj(id, x, z, label, kind, extra = {}) { const o = { id, x, z, label, kind, floor: this.i, r: 1.9, ...extra }; this.objects.push(o); return o; }
  seat(id, x, z, rot, ax, az) { this.seats[id] = { id, x, z, rot, ax, az, floor: this.i }; return this.seats[id]; }

  chair(x, z, rot, color = 0x3f5f9a, collide = true) {
    const bx = x - Math.sin(rot) * .33, bz = z - Math.cos(rot) * .33;
    this.box(color, x, .55, z, .68, .12, .68, rot);
    this.box(color, bx, .98, bz, .68, .72, .1, rot);
    this.cyl(0x2b3040, x, .28, z, .06, .5); this.cyl(0x2b3040, x, .05, z, .3, .08);
    if (collide) this.solid(x, z, .56, .56, .6, 'chair');
  }
  // facing: the direction the worker looks (+1 = toward +z)
  desk(x, z, facing, accent, seatId) {
    this.box(0xc99a6b, x, .98, z, 2.4, .1, 1.15);
    for (const dx of [-1.08, 1.08]) this.box(0x39435a, x + dx, .48, z, .08, .96, 1.0);
    this.box(accent, x, 1.3, z + facing * .55, 2.4, .55, .06);
    this.box(0x242a36, x, 1.42, z + facing * .3, .9, .56, .07);
    this.box(0x7fe0ee, x, 1.42, z + facing * .3 - facing * .04, .8, .46, .02);
    this.box(0x242a36, x, 1.08, z + facing * .3, .1, .14, .1);
    this.box(0xdfe3ea, x, 1.05, z - facing * .2, .7, .04, .24);
    this.cyl(0xe05a47, x + .85, 1.12, z - facing * .15, .08, .18);
    this.box(0xf6f1df, x - .8, 1.05, z - facing * .1, .35, .04, .45, .25);
    this.solid(x, z, 2.4, 1.15, 1.04, 'desk');
    const cz = z - facing * 1.0, rot = facing > 0 ? 0 : Math.PI;
    this.chair(x, cz, rot);
    if (seatId) this.seat(seatId, x, cz, rot, x, cz - facing * .95);
  }
  pod(name, cx, cz, accent) {
    this.box(accent, cx, .012, cz, 7.4, .02, 6.6);
    this.desk(cx - 1.7, cz - .6, -1, accent, `${name}a`);
    this.desk(cx + 1.7, cz - .6, -1, accent, `${name}b`);
    this.desk(cx - 1.7, cz + .6, 1, accent, `${name}c`);
    this.desk(cx + 1.7, cz + .6, 1, accent, `${name}d`);
    for (const [ry, off] of [[0, .01], [Math.PI, -.01]]) this.sign(name.toUpperCase(), cx, 2.75, cz + off, 2.8, .55, ry, '#' + accent.toString(16).padStart(6, '0'), '#ffffff');
    this.cyl(0x8a93a8, cx - 1.45, 2.1, cz, .025, .9); this.cyl(0x8a93a8, cx + 1.45, 2.1, cz, .025, .9);
  }
  plant(x, z) {
    this.cyl(0xb5653f, x, .35, z, .42, .7);
    for (const [dx, y, dz, s] of [[0, 1.15, 0, .95], [.25, .95, .15, .6], [-.25, .95, -.1, .65], [0, 1.6, .05, .6]])
      this.ball(dx ? 0x3f9860 : 0x4fb06c, x + dx, y, z + dz, s);
    this.solid(x, z, .8, .8, 1.6);
  }
  sofa(x, z, rot, color, seatId) {
    const s = Math.sin(rot), c = Math.cos(rot), w = Math.abs(c) > .5 ? 3 : 1.1, d = Math.abs(c) > .5 ? 1.1 : 3;
    this.box(color, x, .35, z, w, .5, d);
    this.box(color, x - s * .45, .85, z - c * .45, Math.abs(c) > .5 ? 3 : .25, .7, Math.abs(c) > .5 ? .25 : 3);
    this.solid(x, z, w, d, .62, 'chair');
    if (seatId) this.seat(seatId, x + s * .05, z + c * .05, rot, x + s * 1.2, z + c * 1.2);
  }
  table(x, z, w, d, color = 0xc99a6b) {
    this.box(color, x, .92, z, w, .1, d); this.cyl(0x39435a, x, .45, z, .14, .9); this.cyl(0x39435a, x, .04, z, Math.min(w, d) * .3, .06);
    this.solid(x, z, w, d, .97, 'desk');
  }
  // Glass room with one doorway on the given side and a door that opens with E.
  room(id, x0, z0, x1, z1, side, title) {
    const H = 2.6, T = .14;
    const wall = (ax, az, bx, bz) => {
      const w = Math.max(bx - ax, T), d = Math.max(bz - az, T), x = (ax + bx) / 2, z = (az + bz) / 2;
      this.glassBatch.add('box', 0x8fd8f0, [x, H / 2, z], [w, H, d]);
      this.box(0x39435a, x, H, z, w + .05, .1, d + .05); this.box(0x39435a, x, .06, z, w, .12, d);
      this.solid(x, z, w, d, H, 'glass');
    };
    const horiz = side === 'n' || side === 's', mid = horiz ? (x0 + x1) / 2 : (z0 + z1) / 2, g = 1.1;
    for (const [s, ax, az, bx, bz] of [['n', x0, z0, x1, z0], ['s', x0, z1, x1, z1], ['w', x0, z0, x0, z1], ['e', x1, z0, x1, z1]]) {
      if (s !== side) wall(ax, az, bx, bz);
      else if (horiz) { wall(ax, az, mid - g, bz); wall(mid + g, az, bx, bz); }
      else { wall(ax, az, bx, mid - g); wall(ax, mid + g, bx, bz); }
    }
    const dx = horiz ? mid : (side === 'w' ? x0 : x1), dz = horiz ? (side === 'n' ? z0 : z1) : mid;
    const node = new Node('box', 0x6fb7d6, [dx, 1.25, dz], horiz ? [2.2, 2.5, .1] : [.1, 2.5, 2.2]);
    node.part('box', 0xffd166, horiz ? [.36, 0, .0] : [0, 0, .36], horiz ? [.04, .12, 1.8] : [1.8, .12, .04]);
    this.props.push(node);
    const col = this.solid(dx, dz, horiz ? 2.2 : .14, horiz ? .14 : 2.2, H, 'door');
    this.doors.push({ id, node, col, x: dx, z: dz, horiz, open: 0, want: false, base: horiz ? dx : dz });
    this.obj(id, dx, dz, 'Door', 'door', { r: 1.8 });
    this.sign(title, dx + (side === 'w' ? -.12 : side === 'e' ? .12 : 0), 3.0, dz + (side === 'n' ? -.1 : side === 's' ? .1 : 0), 3, .55,
      side === 'w' ? -Math.PI / 2 : side === 'e' ? Math.PI / 2 : side === 'n' ? Math.PI : 0);
  }
  shell(floorColor, tile, accent) {
    this.box(tile, 0, -.2, 0, 44.6, .36, 32.6);
    for (let x = -21; x <= 21; x += 3) for (let z = -15; z <= 15; z += 3)
      if (((x + 21) / 3 + (z + 15) / 3) % 2 === 0) this.box(floorColor, x, -.015, z, 3, .02, 3);
    const wall = (x, z, w, d) => {
      this.box(0xf3ead9, x, 1.7, z, w, 3.4, d); this.box(accent, x, .2, z, w + .04, .4, d + .04); this.box(accent, x, 3.45, z, w + .06, .12, d + .06);
      this.solid(x, z, w, d, 3.4, 'wall');
    };
    wall(-12.1, -16.2, 19.8, .4); wall(12.1, -16.2, 19.8, .4);
    wall(-22.2, 0, .4, 32.8); wall(22.2, 0, .4, 32.8);
    if (this.i === 0) { wall(-12.6, 16.2, 18.8, .4); wall(12.6, 16.2, 18.8, .4); } else wall(0, 16.2, 44, .4);
    // windows
    for (let z = -12; z <= 12; z += 6) for (const x of [-21.97, 21.97]) {
      this.box(0x8fd3f4, x, 1.9, z, .06, 1.7, 3.6); this.box(0xffffff, x, 1.9, z, .08, 1.7, .08); this.box(0xffffff, x, 1.9, z, .08, .08, 3.6);
    }
    // elevator cabin; the back is glass so the city slides past while the lift travels
    this.box(0x8b93a7, 0, -.1, -18.2, 4.4, .22, 4.4);
    this.box(0xc9a44c, 0, .02, -18.1, 3.4, .02, 3.2);
    for (const [x, z, w, d] of [[-2.2, -18.2, .4, 4], [2.2, -18.2, .4, 4]]) {
      this.box(0x9aa3b8, x, 1.7, z, w, 3.4, d); this.solid(x, z, w, d, 3.4, 'wall');
    }
    this.glassBatch.add('box', 0x9fd8f0, [0, 1.75, -20.2], [4, 3.3, .08]); this.solid(0, -20.2, 4.8, .4, 3.4, 'glass');
    this.box(0x39435a, 0, .12, -20.2, 4.8, .24, .3); this.box(0x39435a, 0, 3.42, -20.2, 4.8, .2, .3);
    for (const x of [-.7, .7]) this.box(0x5b657d, x, 1.75, -20.2, .06, 3.3, .12);
    this.box(0xc9a44c, 0, 1.05, -20.0, 3.6, .06, .08);
    this.box(0xf4f6fb, 0, 3.32, -18.2, 3, .04, 2.6);
    this.box(0x222a3b, 1.95, 1.4, -17.3, .08, .9, .5);
    for (let k = 0; k < 4; k++) this.ball(0xffd166, 1.9, 1.11 + k * .2, -17.3, .1);
    this.box(0x39435a, 0, 3.25, -16.2, 4.4, .4, .45);
    this.box(0x39435a, 2.65, 1.3, -15.95, .4, .7, .12); this.ball(0x5ce1d0, 2.65, 1.45, -15.86, .14);
    this.sign(`LIFT  •  FLOOR ${this.i}`, 0, 3.75, -15.9, 3.6, .6, 0, '#1d2b45', '#ffd166');
    this.sign(`${this.i}  ${FLOOR_NAMES[this.i].toUpperCase()}`, -9, 2.6, -15.97, 8, .9, 0, '#' + accent.toString(16).padStart(6, '0'), '#ffffff');
    this.obj('lift', 0, -15.6, 'Elevator', 'lift', { r: 2.6 });
    for (const [x, z] of [[-21, -15], [21, -15], [-21, 15], [21, 15], [-4, -15], [4.4, -15]]) this.plant(x, z);
  }
  // ---- navigation grid ----
  buildGrid() {
    this.cs = .5; this.gx0 = -22; this.gz0 = -16; this.nx = 88; this.nz = Math.round((this.maxZ - this.gz0) / this.cs);
    this.grid = new Uint8Array(this.nx * this.nz);
    const pad = .32;
    for (const c of this.colliders) {
      if (c.tag === 'door') continue;
      for (let j = 0; j < this.nz; j++) {
        const z = this.gz0 + (j + .5) * this.cs; if (z < c.z0 - pad || z > c.z1 + pad) continue;
        for (let i = 0; i < this.nx; i++) {
          const x = this.gx0 + (i + .5) * this.cs;
          if (x > c.x0 - pad && x < c.x1 + pad) this.grid[j * this.nx + i] = 1;
        }
      }
    }
  }
  cell(x, z) {
    const i = Math.max(0, Math.min(this.nx - 1, Math.floor((x - this.gx0) / this.cs)));
    const j = Math.max(0, Math.min(this.nz - 1, Math.floor((z - this.gz0) / this.cs)));
    return j * this.nx + i;
  }
  nearestFree(c) {
    if (!this.grid[c]) return c;
    const seen = new Set([c]), q = [c];
    while (q.length) {
      const a = q.shift();
      for (const b of this.neigh(a)) if (!seen.has(b)) { if (!this.grid[b]) return b; seen.add(b); q.push(b); }
    }
    return c;
  }
  neigh(a) {
    const i = a % this.nx, out = [];
    if (i > 0) out.push(a - 1); if (i < this.nx - 1) out.push(a + 1);
    if (a >= this.nx) out.push(a - this.nx); if (a < this.nx * (this.nz - 1)) out.push(a + this.nx);
    return out;
  }
  free(x, z) { return !this.grid[this.cell(x, z)]; }
  clearLine(a, b) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .2);
    for (let k = 1; k < n; k++) if (!this.free(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)) return false;
    return true;
  }
  // Breadth-first path, then string-pulled. Returns [[x,z],...]
  path(x0, z0, x1, z1) {
    const s = this.nearestFree(this.cell(x0, z0)), g = this.nearestFree(this.cell(x1, z1));
    const prev = new Int32Array(this.grid.length).fill(-1); prev[s] = s;
    const q = [s];
    for (let h = 0; h < q.length && prev[g] < 0; h++) {
      for (const b of this.neigh(q[h])) if (prev[b] < 0 && !this.grid[b]) { prev[b] = q[h]; q.push(b); }
    }
    if (prev[g] < 0) return [];
    const pts = [];
    for (let c = g; c !== s; c = prev[c]) pts.push([this.gx0 + (c % this.nx + .5) * this.cs, this.gz0 + (Math.floor(c / this.nx) + .5) * this.cs]);
    pts.push([x0, z0]); pts.reverse();
    const out = []; let i = 0;
    while (i < pts.length - 1) {
      let j = pts.length - 1;
      while (j > i + 1 && !this.clearLine(pts[i], pts[j])) j--;
      out.push(pts[j]); i = j;
    }
    return out.length ? out : [[x1, z1]];
  }
}

function ground(f) {
  f.shell(0xdcc9a8, 0xeadcc0, 0x2f6f8f);
  // reception
  f.box(0x2f6f8f, -9, .012, 9, 8, .02, 6);
  f.block(0x8a5a3c, -9, 8, 4.2, 1.15, 1.1, 'desk'); f.box(0xffd166, -9, 1.2, 8, 4.4, .08, 1.3);
  f.sign('KALESH TECHNOLOGIES\nwe are family (no refunds)', -9, .65, 8.57, 3.6, .9);
  f.chair(-9, 6.7, 0, 0xc0504d); f.seat('reception', -9, 6.7, 0, -12, 6.7);
  f.obj('bell', -7.6, 8, 'Ring reception bell', 'bell', { r: 1.8 });
  f.ball(0xffd166, -7.6, 1.34, 8.1, .28, .2);
  // security
  f.block(0x39435a, 6, 12.4, 2.4, 1.1, 1, 'desk'); f.sign('SECURITY', 6, .65, 12.92, 1.8, .45);
  f.chair(6, 11.2, 0); f.seat('security', 6, 11.2, 0, 8, 11.2);
  f.obj('register', 6, 12.4, 'Sign visitor register', 'register');
  for (const x of [-3.4, 3.4]) f.block(0xc9a44c, x, 11, .3, 1.1, 1.8);
  // lounge
  f.box(0x7b5ea7, -17.5, .012, 11, 8, .02, 6.5);
  f.sofa(-18, 14, Math.PI, 0xe07a5f, 'lounge1'); f.sofa(-20.5, 10.5, Math.PI / 2, 0xe07a5f, 'lounge2');
  f.table(-17.5, 11, 1.6, 1.0, 0x8a5a3c);
  f.obj('magazine', -17.5, 11, 'Read office magazine', 'magazine'); f.box(0xe85d75, -17.5, 1.0, 11, .5, .04, .65, .4);
  // cafeteria
  f.box(0xf2b84b, 13.5, .012, -5, 15, .02, 15);
  let n = 0;
  for (const x of [9.5, 16.5]) for (const z of [-9, -3, 2]) {
    f.table(x, z, 2.2, 1.5, 0xf6f1df);
    f.chair(x - 1.7, z, Math.PI / 2, 0xe07a5f); f.chair(x + 1.7, z, -Math.PI / 2, 0xe07a5f);
    f.seat(`cafe${n++}`, x - 1.7, z, Math.PI / 2, x - 2.7, z); f.seat(`cafe${n++}`, x + 1.7, z, -Math.PI / 2, x + 2.7, z);
    f.cyl(0xffffff, x - .4, 1.03, z, .25, .06); f.cyl(0xc0704d, x + .4, 1.08, z + .2, .1, .18);
  }
  f.block(0x8a5a3c, 14, -13.6, 9, 1.15, 1.2, 'desk'); f.sign('CANTEEN  •  samosa ₹30  •  chai ₹20', 14, 2.6, -15.97, 8, .8);
  for (let i = 0; i < 8; i++) f.ball(0xd89b3c, 11 + i * .4, 1.25, -13.4, .3, .25);
  f.obj('canteen', 14, -13.6, 'Order at canteen', 'canteen', { r: 2.6 });
  // pantry
  f.box(0x5aa58c, -16, .012, -12.5, 10, .02, 6);
  f.block(0x6d7890, -18.5, -15.4, 5, 1.1, .9, 'desk');
  f.box(0x222a3b, -19.5, 1.55, -15.45, .9, .9, .6); f.box(0xff5a47, -19.5, 1.75, -15.13, .5, .12, .03); f.cyl(0xffffff, -19.5, 1.2, -15.1, .12, .2);
  f.obj('coffee', -19.5, -14.9, 'Make chai', 'chai', { r: 1.8 });
  f.block(0xc0392b, -14.5, -15.4, 1.4, 2.4, .9); f.box(0xbfe8ff, -14.6, 1.6, -14.93, .9, 1.2, .03);
  f.obj('vending', -14.5, -14.9, 'Vending machine (₹40)', 'vending', { r: 1.8 });
  f.sign('PANTRY\nwash your own mug. yes, you.', -18.5, 2.5, -15.97, 4, 1.1);
  f.room('meet0', -21, -7, -12, 1, 'e', 'MEETING ROOM: AGILE');
  f.table(-16.5, -3, 5, 2.2);
  for (const x of [-18, -16.5, -15]) { f.chair(x, -4.8, 0); f.chair(x, -1.2, Math.PI); }
  f.seat('meet0a', -18, -4.8, 0, -18, -5.8); f.seat('meet0b', -15, -1.2, Math.PI, -15, -.1);
  f.obj('board0', -20.6, -3, 'Read whiteboard', 'whiteboard', { r: 1.8 });
  f.box(0xffffff, -20.85, 1.7, -3, .1, 1.3, 3);
  // delivery gig board and chair race desk
  f.block(0xff7a3d, -3.5, 4, 1.8, 2.2, .25); f.sign('DELIVERY GIGS\nrun it. don’t spill it.', -3.5, 1.45, 4.15, 1.7, 1.2);
  f.block(0x1d2b45, 4, 4, 1.6, 2.1, .25); f.sign('CHAIR RACE\nGrand Prix', 4, 1.4, 4.15, 1.5, 1.1, 0, '#1d2b45', '#ffd166');
  // notice board
  f.block(0x8a5a3c, 3.5, -5, 2.4, 2.4, .25); f.sign('NOTICE BOARD\nFun Friday cancelled.\nFun will resume Q4.', 3.5, 1.5, -4.85, 2.2, 1.6);
  f.obj('notice', 3.5, -4.6, 'Read notice board', 'notice');
  // outdoors
  f.box(0x8fbf6a, 0, -.3, 23.5, 52, .4, 14.4); f.box(0xb9bfca, 0, -.08, 20, 9, .04, 7.6);
  f.box(0x555c6b, 0, -.07, 27, 50, .04, 5);
  for (let x = -20; x <= 20; x += 5) f.box(0xffffff, x, -.04, 27, .12, .02, 4.4);
  const colors = [0xe85d75, 0x4f8fd9, 0xf2b84b, 0x6bbf73, 0x9b6fd1];
  [-17.5, -12.5, -7.5, 12.5, 17.5].forEach((x, k) => {
    f.box(colors[k], x, .65, 27, 2.2, .7, 3.6); f.box(0xbfe8ff, x, 1.25, 26.8, 1.9, .55, 1.8); f.box(colors[k], x, 1.58, 26.8, 2, .12, 1.9);
    for (const dx of [-1.1, 1.1]) for (const dz of [-1.2, 1.2]) f.batch.add('cyl', 0x222a3b, [x + dx, .38, 27 + dz], [.72, .3, .72], 0, Math.PI / 2);
    f.solid(x, 27, 2.4, 3.7, 1.3);
    f.obj('car' + k, x, 25, 'Honk car', 'car', { r: 1.6 });
  });
  for (const [x, z] of [[-19, 20], [-11, 20], [11, 20], [19, 20]]) {
    f.cyl(0x8a5a3c, x, 1, z, .25, 2); f.ball(0x4fb06c, x, 2.6, z, 2.4); f.ball(0x3f9860, x + .6, 2.2, z + .3, 1.5); f.solid(x, z, .6, .6, 3);
  }
  for (const x of [-7, 7]) { f.block(0x39435a, x, 22, 3, .5, .9, 'chair'); }
  f.seat('bench1', -7, 22, 0, -7, 23.2); f.seat('bench2', 7, 22, 0, 7, 23.2);
  f.block(0x1d2b45, -7.5, 17.6, 5.4, 1.5, .3); f.sign('KALESH TECHNOLOGIES\nTOWER', -7.5, .8, 17.77, 5.2, 1.3, 0, '#1d2b45', '#ffd166');
  f.solid(0, 30, 50, 1); f.solid(-22.7, 23, 1, 14); f.solid(22.7, 23, 1, 14);
}

function marketing(f) {
  f.shell(0xcdbfe3, 0xe6def2, 0x7b4fb0);
  f.pod('martech', -14, -9, 0x7b4fb0); f.pod('email', -14, 2, 0xd9668b); f.pod('campaign', 14, -9, 0xe07a3f);
  f.pod('ops', 14, 1, 0x3c8f8a); f.pod('content', -3, 6, 0x5873c9);
  f.room('meet1', 7, 8, 20, 15.6, 'n', 'WAR ROOM');
  f.table(13.5, 12, 6, 2);
  for (const x of [11.5, 13.5, 15.5]) { f.chair(x, 10.3, 0); f.chair(x, 13.7, Math.PI); }
  f.seat('war1', 11.5, 13.7, Math.PI, 11.5, 14.8); f.seat('war2', 15.5, 13.7, Math.PI, 15.5, 14.8);
  f.block(0xdfe3ea, 5, -11, 1.4, 1.2, 1, 'desk'); f.box(0x222a3b, 5, 1.32, -11, 1.1, .26, .8);
  f.obj('printer', 5, -11, 'Use printer', 'printer');
  f.block(0x8fd3f4, -21, -3.5, .8, 1.6, .8); f.obj('cooler1', -20.6, -3.5, 'Drink water', 'water');
  f.box(0xffffff, 0, 1.7, -2, 4, 1.5, .12); f.solid(0, -2, 4, .2, 2.5);
  for (const x of [-1.9, 1.9]) f.box(0x39435a, x, .5, -2, .1, 1, .6);
  f.sign('CAMPAIGN FUNNEL\nLeads → MQL → ??? → Cake', 0, 1.7, -1.92, 3.8, 1.3);
  f.obj('board1', 0, -1.4, 'Study campaign funnel', 'whiteboard');
  f.sofa(-19, 13.5, Math.PI, 0x5aa58c, 'nap1'); f.sofa(-14, 13.5, Math.PI, 0x5aa58c, 'nap2');
  f.sign('“Just one small change” jar  ₹₹₹', 21.95, 2.6, 4, 5, .7, -Math.PI / 2);
}

function engineering(f) {
  f.shell(0xb6d3c4, 0xd8ebe0, 0x2f8f6b);
  f.pod('dev', -14, -9, 0x3f6fb5); f.pod('qa', 14, -9, 0x2f8f6b); f.pod('support', -12, 1, 0xc0823c); f.pod('product', 14, 2, 0x8a62b8);
  f.room('server', -21.6, 7, -12, 15.6, 'e', 'SERVER ROOM');
  [-19.6, -17.2, -14.8].forEach((x, k) => {
    f.block(0x1f2635, x, 14, 1.4, 2.6, 1.1);
    for (let y = .5; y < 2.4; y += .35) { f.box(0x39435a, x, y, 13.43, 1.2, .22, .04); f.ball(0x5ce1a0, x + .42, y, 13.4, .09); }
    f.obj('rack' + k, x, 13.2, `Restart server ${k + 1}`, 'rack', { r: 1.5 });
  });
  f.block(0x39435a, 2, -11, 3, 2.2, .3); f.sign('BUILD STATUS\nworks on my machine ✔', 2, 1.4, -10.82, 2.8, 1.3, 0, '#14241c', '#5ce1a0');
  f.obj('build', 2, -10.4, 'Check build status', 'build');
  for (const [x, z, c] of [[1, 10, 0xe85d75], [4.5, 11.5, 0xf2b84b], [2, 13.5, 0x4f8fd9]]) { f.ball(c, x, .35, z, 1.7, .9, 1.7); f.solid(x, z, 1.3, 1.3, .7, 'chair'); }
  f.seat('bean1', 1, 10, 0, 1, 8.6); f.seat('bean2', 4.5, 11.5, -Math.PI / 2, 3, 10.2);
  f.table(12, 12, 3.4, 1.8, 0x2f8f6b); f.ball(0xffffff, 12, 1.05, 12, .16);
  f.obj('tt', 12, 12, 'Play table tennis', 'tt', { r: 2.6 });
  f.block(0x8fd3f4, 21, -2, .8, 1.6, .8); f.obj('cooler2', 20.6, -2, 'Drink water', 'water');
}

function sales(f) {
  f.shell(0xd9b8a8, 0xeed9cf, 0xb4473f);
  f.pod('sales', -14, -9, 0xb4473f); f.pod('accounts', -14, 3, 0xc77d2e); f.pod('projects', -2, 5, 0x3f7f9f);
  f.room('cabin1', 10, -15.6, 21.6, -6, 'w', 'DIRECTOR: ASHISH');
  f.room('cabin2', 10, -3.5, 21.6, 4.5, 'w', 'OPERATIONS: KAVITA');
  for (const [z, id] of [[-11, 'director'], [.5, 'opshead']]) {
    f.desk(17, z, -1, 0x8a5a3c, id); f.box(0x8a5a3c, 21.3, 1, z, .8, 2, 3); f.solid(21.3, z, .8, 3, 2);
    for (let k = 0; k < 3; k++) { f.cyl(0xffd166, 20.85, 2.2, z - .8 + k * .8, .12, .35); }
    f.chair(14, z, Math.PI / 2, 0x8a5a3c);
  }
  f.room('conf', 6, 8, 21.6, 15.6, 'n', 'CONFERENCE: SYNERGY');
  f.table(14, 12, 9, 2.2, 0x6b4330);
  for (let x = 10.5; x <= 17.5; x += 2.33) { f.chair(x, 10.2, 0); f.chair(x, 13.8, Math.PI); }
  f.seat('conf1', 10.5, 13.8, Math.PI, 10.5, 14.9); f.seat('conf2', 17.5, 13.8, Math.PI, 17.5, 14.9);
  f.box(0x222a3b, 21.9, 2, 12, .1, 1.6, 3.6);
  f.block(0xc9a44c, 3, -11, .25, 1.6, .25); f.ball(0xffd166, 3, 1.85, -11, .55);
  f.obj('gong', 3, -11, 'Hit the sales gong', 'gong');
  f.sofa(-19, 13.5, Math.PI, 0x3f5f9a, 'vip1');
  f.sign('TARGET: 140%\nMorale: see HR', -21.95, 2.3, -2, 4, 1.3, Math.PI / 2);
}

export function buildWorld(renderer) {
  return [ground, marketing, engineering, sales].map((make, i) => {
    const f = new Floor(i); make(f); f.buildGrid();
    f.mesh = { solid: renderer.upload(f.batch.data), glass: f.glassBatch.data.length ? renderer.upload(f.glassBatch.data) : null, signs: f.signDefs.map(a => renderer.sign(...a)) };
    const l = new Node('box', 0xb9c2d6, [-1, 1.5, -16.05], [2, 3, .12]), r = new Node('box', 0xb9c2d6, [1, 1.5, -16.05], [2, 3, .12]);
    l.part('box', 0x5b657d, [.47, 0, 0], [.03, .96, 1.2]); r.part('box', 0x5b657d, [-.47, 0, 0], [.03, .96, 1.2]);
    f.liftDoors = [l, r]; f.props.push(l, r);
    return f;
  });
}
