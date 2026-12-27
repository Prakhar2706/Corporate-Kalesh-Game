// Game state, interactions and the main update.
import { Renderer, Node, rgb } from './engine.js';
import { buildWorld } from './world.js';
import { createNPCs } from './npc.js';
import { Player, Camera } from './player.js';
import { Elevator } from './elevator.js';
import { Missions } from './missions.js';
import { Events } from './events.js';
import { Jobs } from './jobs.js';
import { Sound } from './audio.js';
import { UI } from './ui.js';

export const SAVE_KEY = 'corporate-kalesh-v04';
const pick = a => a[Math.floor(Math.random() * a.length)];

export class Game {
  constructor(canvas, input) {
    this.input = input; this.renderer = new Renderer(canvas); this.floors = buildWorld(this.renderer); this.floor = 0;
    this.stats = { energy: 100, rep: 50, network: 0, kalesh: 15, money: 100, shoes: false, headphones: false };
    this.audio = new Sound(); this.npcs = createNPCs(this.floors); this.player = new Player(); this.camera = new Camera();
    this.player.place(0, 12, Math.PI);
    this.talking = null; this.paused = true; this.started = false; this.interaction = null; this.tracked = null; this.lineNo = {}; this.cool = {};
    this.lift = new Elevator(this); this.missions = new Missions(this); this.jobs = new Jobs(this); this.events = new Events(this); this.ui = new UI(this);
    // people coming in from the parking lot
    this.visitors = [0x6b7fd1, 0x7fbf9a, 0xd18f6b].map((shirt, i) => {
      const n = new this.npcs[0].constructor({ id: 'v' + i, name: 'Visitor', role: 'Visitor', dept: '', floor: 0, spots: [[0, 25]], look: { shirt, style: ['short', 'long', 'curly'][i] }, lines: [] }, null, i);
      n.place(-12 + i * 10, 24.5); n.route = [[0, 24], [0, 13.5], [4, 11], [-5, 9], [0, 17.5], [-12 + i * 10, 24.5]]; n.leg = i * 2; n.override = 'walk';
      return n;
    });
  }
  npc(id) { return this.npcs.find(n => n.id === id); }
  get carrying() { return this.jobs.carrying; }
  releaseMouse() { if (document.pointerLockElement) { this.expectUnlock = true; document.exitPointerLock(); } }
  setFloor(i) { this.floor = i; this.save(); }
  // move someone to a floor for an incident; arrivals on the player's floor step out of the lift
  bring(n, floor, x, z) {
    n.standUp();
    if (x !== undefined) { n.floor = floor; n.place(x, z); }
    else if (n.floor !== floor) { n.floor = floor; n.place(floor === this.floor ? 0 : -1 + Math.random() * 2, floor === this.floor ? -14.6 : -13); }
    n.path = [];
  }
  goHome(n) {
    if (n.floor === n.home) return;
    if (n.floor !== this.floor) { n.floor = n.home; n.start(this.floors[n.floor]); return; }
    n.override = 'walk';
    n.go(this.floors[n.floor], 0, -15.2, () => { n.floor = n.home; n.override = null; n.start(this.floors[n.floor]); }, 2.4);
  }
  // people you are looking for wait when you get close
  wanted(n) {
    const s = this.missions.step, target = s === 1 || s === 2 || s === 8 ? 'rahul' : s === 6 ? 'priya' : '';
    return n.id === target || this.jobs.job?.to === n;
  }
  missionCast() {
    const s = this.missions.step;
    if (this.missions.done) return [];
    return s >= 7 ? ['rahul', 'priya', 'aman'] : s <= 2 ? ['rahul'] : s >= 5 ? ['priya', 'meera'] : ['aman'];
  }
  change(fx = {}, npc) {
    const s = this.stats, parts = [];
    const names = { rep: 'Reputation', network: 'Network', kalesh: 'Kalesh', energy: 'Energy', money: '₹' };
    for (const [k, v] of Object.entries(fx)) {
      if (!v) continue;
      if (k === 'rel') { if (npc) { npc.rel += v; parts.push(`${npc.name} ${v > 0 ? '♥' : '💢'}`); } continue; }
      s[k] += v; parts.push(k === 'money' ? `${v > 0 ? '+' : '−'}₹${Math.abs(v)}` : `${names[k]} ${v > 0 ? '+' : ''}${v}`);
    }
    s.energy = Math.max(0, Math.min(100, s.energy)); s.kalesh = Math.max(0, Math.min(100, s.kalesh));
    s.rep = Math.max(0, Math.min(100, s.rep)); s.network = Math.max(0, s.network); s.money = Math.max(0, s.money);
    if (parts.length && this.ui) this.ui.toast(parts.join('  ·  '));
  }
  buy(id, cost) {
    const s = this.stats; if (s.money < cost) return;
    s.money -= cost; this.audio.sfx('good');
    if (id === 'chai') s.energy = 100;
    else if (id === 'shirt') { this.shirtNo = ((this.shirtNo || 0) + 1) % 5; this.paint([0xff7a3d, 0x2fbf71, 0xb64fd8, 0x2d9cdb, 0xf2c94c][this.shirtNo]); }
    else s[id] = true;
    this.save();
  }
  paint(color) {
    const old = rgb(this.shirtColor || 0xff7a3d), next = rgb(color);
    const walk = n => { if (n.geo && n.color.every((v, i) => Math.abs(v - old[i]) < .001)) n.color = next; n.children.forEach(walk); };
    walk(this.player.char.root); this.shirtColor = color;
  }
  bump(n) {
    const now = performance.now();
    if ((this.cool[n.id] || 0) > now) return;
    this.cool[n.id] = now + 2500;
    this.audio.sfx('bump'); n.say(pick(['Arre! Andha hai kya?', 'Meri chai!', 'HR ko bolun?', 'Itni jaldi kis baat ki?', 'Sprint planning idhar nahi!']), 2.5);
    n.mood = 'angry'; setTimeout(() => { if (!n.override) n.mood = ''; }, 2500);
    this.stats.kalesh = Math.min(100, this.stats.kalesh + 2); this.jobs.spill(25);
  }
  waypoint() {
    const e = this.events.current;
    if (e && e.marker && e.floor !== null) return { floor: e.floor, x: e.marker.x, z: e.marker.z, y: 2.6 };
    const j = this.jobs.target(); if (j) return j;
    if (this.tracked) return { floor: this.tracked.floor, x: this.tracked.x, z: this.tracked.z, y: 2.6 };
    return this.missions.target();
  }

  // What would E do right now?
  findInteraction() {
    const p = this.player, floor = this.floors[this.floor], lift = this.lift;
    if (p.seat) return /^(cafe|lounge|bean|nap|vip|bench|war|conf|meet|reception|security)/.test(p.seat.id)
      ? { label: 'Stand up', run: () => p.stand() } : { label: 'Use computer (move to stand up)', run: () => this.computer() };
    if (lift.inside()) return { label: 'Floor buttons', key: 'Q', run: () => this.ui.open('lift') };
    let best = null, score = 1e9;
    const consider = (d, max, prio, label, run) => { const s = d - prio; if (d <= max && s < score) { score = s; best = { label, run }; } };
    for (const n of this.npcs) if (n.floor === this.floor) {
      const d = Math.hypot(n.x - p.x, n.z - p.z), wanted = this.events.current?.def.cast.includes(n.id) || this.jobs.job?.to === n;
      consider(d, n.seat ? 2.5 : 2.2, wanted ? 1.6 : 1, `Talk to ${n.name}`, () => this.talk(n));
    }
    for (const o of floor.objects) {
      if (o.gone || (o.when && !o.when())) continue;
      const d = Math.hypot(o.x - p.x, o.z - p.z);
      if (o.kind === 'lift') { if (lift.state === 'closed' || lift.state === 'autoclose') consider(d, o.r, .5, 'Call lift (Q)', () => lift.call()); continue; }
      const door = o.kind === 'door' && floor.doors.find(x => x.id === o.id);
      const wantedPrio = o.kind === 'mission' ? 2 : o.prio || (this.jobs.job && !this.jobs.job.picked && this.jobs.job.item.pick === o.id ? 2 : 0);
      consider(d, o.r, wantedPrio, door ? (door.want ? 'Close door' : 'Open door') : o.label, () => this.use(o));
    }
    for (const s of Object.values(floor.seats)) {
      const d = Math.min(Math.hypot(s.x - p.x, s.z - p.z), Math.hypot(s.ax - p.x, s.az - p.z));
      if (!this.npcs.some(n => n.floor === this.floor && n.seat === s)) consider(d, 1.1, -.4, 'Sit down', () => { p.sit(s); this.audio.sfx('click'); });
    }
    return best;
  }
  talk(n) {
    if (n.override === 'walk' && n.state === 'walk' && !this.events.current) n.path = [];
    if (this.events.current?.talk?.(n)) return;
    if (!this.missions.done && this.missions.onTalk(n)) return;
    if (this.jobs.onTalk(n)) return;
    if (n.lines.length === 0) return;
    const i = this.lineNo[n.id] = ((this.lineNo[n.id] ?? -1) + 1);
    const [text, ...choices] = n.lines[i % n.lines.length];
    const fresh = i < n.lines.length;  // rewards only the first time you hear a line
    let line = text;
    if (i >= n.lines.length) line = `(Phir se) ${text}`;
    if (n.rel <= -15) line = `*${n.name} is still annoyed with you* ${line}`;
    if (n.id === 'ashish' && this.stats.rep >= 65 && !this.bonus) {
      this.ui.dialogue(n, 'ASHISH · Director', 'Tumhara naam sun raha hoon. Achha wala. Ye lo spot award — kisi ko batana mat, sabko dena padega.', [{ label: 'Thank you, sir!', run: () => { this.bonus = true; this.change({ money: 300 }); } }]);
      return;
    }
    this.ui.dialogue(n, `${n.name.toUpperCase()} · ${n.role}`, line, choices.map(([label, reply, fx]) => ({
      label, run: () => {
        if (reply === '__shop__') return this.ui.open('shop');
        if (fresh) this.change(fx, n);
        this.ui.dialogue(n, `${n.name.toUpperCase()} · ${n.role}`, reply, [{ label: 'Chalo, phir milte hain.', run: () => {} }]);
      }
    })));
  }
  computer() {
    const lines = ['Inbox: 312 unread. You select all. You mark as read. Peace.', 'You open the timesheet and write “meetings” in all 8 boxes. Accurate.', 'Slack status set to “In a meeting”. Nobody will ever disturb you again.', 'You watch a training video at 2x. You have learned nothing at double speed.'];
    const ready = !(this.cool.pc > performance.now());
    if (ready) { this.cool.pc = performance.now() + 20000; this.change({ rep: 1, energy: -3 }); }
    this.ui.toast(pick(lines) + (ready ? '  (Reputation +1)' : ''), 4);
    this.player.emote = 'type';
  }
  // one-off rewards are rate limited so they cannot be farmed
  once(key, secs, fx, message) {
    const ready = !(this.cool[key] > performance.now());
    if (ready) { this.cool[key] = performance.now() + secs * 1000; this.change(fx); }
    this.ui.toast(message, 4);
  }
  use(o) {
    if (this.events.current?.object?.(o)) return;
    if (o.kind === 'mission') return this.missions.onObject(o);
    if (this.jobs.onObject(o)) return;
    const p = this.player, emote = (e, t = 1.5) => { p.emote = e; p.emoteT = t; };
    const pay = (cost, energy, message) => {
      if (this.stats.money < cost) return this.ui.toast(`You need ₹${cost}. Do a delivery.`);
      this.stats.money -= cost; this.stats.energy = Math.min(100, this.stats.energy + energy); this.audio.sfx('good'); emote('laugh', 1); this.ui.toast(message);
    };
    switch (o.kind) {
      case 'door': { const d = this.floors[this.floor].doors.find(x => x.id === o.id); d.want = !d.want; this.audio.sfx('click'); break; }
      case 'gigs': this.jobs.start(); break;
      case 'chai': this.once('chai', 30, { energy: 20 }, 'Chai ready. Energy +20. The machine is now “under maintenance” for a bit.'); break;
      case 'vending': pay(40, 30, 'Chips! 60% air, 40% hope. Energy +30'); break;
      case 'canteen': this.ui.dialogue(null, 'CANTEEN BHAIYA', 'Kya chahiye? Samosa garam hai. Kal se.', [
        { label: 'Samosa (₹30, energy +25)', run: () => pay(30, 25, 'Samosa acquired. Energy +25') },
        { label: 'Thali (₹80, full energy)', run: () => pay(80, 100, 'Thali! Food coma incoming.') },
        { label: 'Bas dekh raha tha.', run: () => {} }]); break;
      case 'water': this.once('water', 15, { energy: 8 }, 'Hydrated. HR counts this as a wellness initiative.'); break;
      case 'bell': this.audio.sfx('ding'); for (const n of this.npcs) if (n.floor === 0 && Math.hypot(n.x - o.x, n.z - o.z) < 12) n.say(pick(['Kaun hai?!', 'Ek baar bajao!', 'Reception khaali hai, bhai.']), 2); this.once('bell', 25, { kalesh: 3 }, 'DING. Everyone is irritated.'); break;
      case 'register': this.once('register', 90, { rep: 2 }, 'Signed in. Security is pleasantly surprised.'); break;
      case 'magazine': this.once('mag', 60, { network: 1 }, '“Employee of the Month: the Coffee Machine.” You now have small talk.'); break;
      case 'whiteboard': emote('surprised', 1); this.once(o.id, 60, { rep: 1 }, 'Someone wrote “Sprint goal: survive”. You underline it.'); break;
      case 'notice': this.ui.dialogue(null, 'NOTICE BOARD', 'NEW POLICY: Leaving on time will be considered “half day”.\nLost: motivation. If found, do not return.', [
        { label: 'Tear it down.', run: () => this.once('tear', 120, { kalesh: 12, rep: -3, network: 2 }, 'A crowd cheers. CCTV also saw.') },
        { label: 'Walk away quietly.', run: () => {} }]); break;
      case 'printer': this.once('printer', 30, { kalesh: 2 }, 'PC LOAD LETTER. Nobody on Earth knows what it means.'); break;
      case 'build': this.once('build', 30, { network: 1 }, 'Build #4012: passing. Suspicious.'); break;
      case 'tt': emote('laugh', 2); this.once('tt', 30, { energy: -8, network: 1, rep: -1 }, 'You won 21–19. A manager saw you being happy.'); break;
      case 'gong': emote('laugh', 2); this.audio.sfx('win'); this.camera.shake = .5;
        for (const n of this.npcs) if (n.floor === this.floor) { n.say(pick(['DEAL CLOSED?!', 'Party!', 'Jhootha gong!']), 3); if (!n.override && !n.seat) { n.direct('pose', { pose: 'surprised' }); setTimeout(() => n.state === 'pose' && n.release(), 2000); } }
        this.once('gong', 45, { kalesh: 8 }, 'GONNNG! No deal was closed.'); break;
      case 'car': this.audio.sfx('horn'); this.once('horn', 20, { kalesh: 2 }, 'PEEEP. Deepak is writing your name down.'); break;
      case 'rack': this.ui.toast('This server is fine. Do not touch a fine server.'); break;
    }
  }
  update(dt) {
    const floor = this.floors[this.floor], input = this.input, ui = this.ui;
    // keys
    if (input.pressed('Escape')) {
      if (this.talking) ui.endDialogue(); else if (ui.panel) ui.close(); else ui.open('pause');
    }
    if (this.talking && performance.now() - ui.openedAt > 150) for (let i = 0; i < 4; i++) if (input.pressed('Digit' + (i + 1), 'Numpad' + (i + 1))) { ui.choose(i); break; }
    if (ui.panel === 'lift') { for (let i = 0; i < 4; i++) if (input.pressed('Digit' + (i + 1), 'Numpad' + (i + 1))) ui.chooseFloor(i); if (input.pressed('KeyQ')) ui.close(); }
    else if (!this.talking && !ui.panel) {
      if (input.pressed('Tab')) ui.open('directory');
      if (input.pressed('KeyQ')) { if (this.lift.inside()) ui.open('lift'); else if (this.lift.near()) this.lift.call(); else ui.toast('Walk to the lift (north wall) to call it.'); }
      if (input.pressed('KeyE') && this.interaction) this.interaction.run();
    }
    this.paused = ['pause', 'settings', 'controls', 'complete', 'directory', 'shop'].includes(ui.panel);
    if (!this.paused) {
      input.enabled = !this.talking && !ui.panel;
      this.player.update(dt, input, this.camera.yaw, this);
      for (const n of this.npcs) n.update(dt, this);
      for (const v of this.visitors) {
        if (v.state !== 'walk') { const to = v.route[v.leg++ % v.route.length]; v.go(this.floors[0], to[0], to[1], () => { if (Math.hypot(v.x - 4, v.z - 11) < 1) this.npc('deepak').say('ID card dikhao!', 3); }, 1.6); v.override = 'walk'; }
        if (this.floor === 0) v.update(dt, this); else v.update(dt, { ...this, floors: this.floors, floor: this.floor, player: this.player, npcs: [] });
      }
      this.lift.update(dt); this.missions.update(dt); this.jobs.update(dt); this.events.update(dt);
      for (const d of floor.doors) {
        const occupied = Math.hypot(this.player.x - d.x, this.player.z - d.z) < 1.4;
        const npcNear = this.npcs.some(n => n.floor === this.floor && n.state !== 'work' && Math.hypot(n.x - d.x, n.z - d.z) < 1.5);
        const target = d.want || npcNear || (occupied && d.open > .5) ? 1 : 0;
        d.open += Math.max(-dt * 2.5, Math.min(dt * 2.5, target - d.open));
        d.node.p[d.horiz ? 0 : 2] = d.base + d.open * 2.1; d.col.off = d.open > .6;
      }
      if (this.player.speed > 1 && this.player.y <= this.player.ground + .02 && (this.stepT = (this.stepT || 0) - dt * this.player.speed) <= 0) { this.stepT = 2.1; this.audio.sfx('step'); }
    }
    this.interaction = this.findInteraction();
    ui.update(this.paused ? 0 : dt);
    this.audio.music(this.stats.kalesh);
  }
  render(dt) {
    let eye, target;
    if (!this.started) { const t = performance.now() / 9000; eye = [Math.sin(t) * 24, 17, Math.cos(t) * 12 + 22]; target = [0, 1, 0]; }
    else [eye, target] = this.camera.update(dt, this);
    const floor = this.floors[this.floor];
    const nodes = [this.player.char.root, ...floor.props, ...this.npcs.filter(n => n.floor === this.floor).map(n => n.char.root)];
    if (this.floor === 0) nodes.push(...this.visitors.map(v => v.char.root));
    this.renderer.render(floor.mesh, nodes, eye, target, [this.player.x, 0, this.player.z]);
  }
  save() {
    if (!this.started) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ stats: this.stats, step: this.missions.step, ending: this.missions.ending, floor: this.floor,
        shirt: this.shirtColor || null, bonus: !!this.bonus, events: this.events.count, rel: Object.fromEntries(this.npcs.map(n => [n.id, n.rel])) }));
    } catch { /* storage can be blocked; the game still runs */ }
  }
  load() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY)); if (!d) return false;
      Object.assign(this.stats, d.stats); this.missions.step = d.step; this.missions.ending = d.ending; this.missions.apply();
      this.floor = d.floor; this.events.count = d.events || 0; this.bonus = d.bonus; if (d.shirt) this.paint(d.shirt);
      for (const n of this.npcs) n.rel = d.rel?.[n.id] || 0;
      if (d.step === 8) this.missions.stageFinale();
      this.player.place(0, d.floor === 0 ? 12 : -13.5, d.floor === 0 ? Math.PI : 0); this.camera.yaw = d.floor === 0 ? 0 : Math.PI;
      return true;
    } catch { return false; }
  }
}
