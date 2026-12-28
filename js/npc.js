// NPC behaviour: working, walking, talking, arguing, reacting, fleeing, following.
import { animate, makeCharacter } from './character.js';
import { ROSTER } from './data.js';

export const CHATTER = {
  work: ['Ye Excel kyun ro raha hai...', 'Reply All? Nahi nahi nahi.', '“As discussed” — kab discuss hua?', 'Deadline kal thi. Kal wala kal.', 'Jira, mujhe maaf karo.', 'Ek aur tab. Bas 47.'],
  idle: ['Chai?', 'Hmm.', 'Network slow hai.', 'Friday kab aayega?', 'Meeting thi kya?']
};
// little conversations two coworkers have when they meet; the player can listen in
export const GOSSIP = [
  ['Suna? Ankit ka “quick sync” do ghante chala.', 'Quick toh tha. Bas lunch ke baad wala quick.'],
  ['Appraisal ka form bhara?', 'Bhara. Strengths mein likha: survive karna.', 'Aur weakness?', 'Appraisal form.'],
  ['Canteen wale bhaiya ne aaj samosa garam diya.', 'Jhooth. Itihaas mein aaj tak nahi hua.'],
  ['Mera laptop phir restart ho gaya.', 'Raj ko ticket daal.', 'Daala. Usne bola restart karo.'],
  ['Kal Friday hai na?', 'Haan. Aur release bhi Friday ko hai.', 'Matlab weekend gaya.'],
  ['Vikram sir ne client ko phir kuch promise kiya.', 'Kya?', 'Ki hum time pe deliver karenge.', 'Bechara client.'],
  ['HR ne naya wellness program shuru kiya.', 'Kya hai usme?', 'Ek poster. Smile karo likha hai.'],
  ['Lift mein Director sir mile.', 'Phir?', 'Maine bola good morning. Shaam ke chaar baje.'],
  ['WFH ka kya hua?', 'Policy aayi hai. Ghar se kaam karo, par office mein.'],
  ['Tune hike ka letter dekha?', 'Dekha. Magnifying glass se.'],
  ['Meeting kis baare mein thi?', 'Ye decide karne ke liye ki meeting kyun hai.'],
  ['Teams pe green dot lagao, phir so jao.', 'Pro tip. Maine mouse jiggler bhi le liya.']
];
const pick = a => a[Math.floor(Math.random() * a.length)];

export class NPC {
  constructor(def, floor, i) {
    Object.assign(this, def);
    this.char = makeCharacter(def.look); this.floors = null; this.rel = 0; this.path = []; this.state = 'idle'; this.wait = 1 + Math.random() * 6;
    this.spotIndex = 0; this.bubble = ''; this.bubbleT = 0; this.mood = ''; this.seat = null; this.speed = 0; this.override = null;
  }
  get x() { return this.char.root.p[0]; }
  get z() { return this.char.root.p[2]; }
  place(x, z) { this.char.root.p = [x, 0, z]; }
  say(text, secs = 3) { this.bubble = text; this.bubbleT = secs; }
  start(floor) {
    const s = this.spots[0];
    if (typeof s === 'string') this.sitDown(floor.seats[s]); else { this.place(...s); this.state = 'idle'; }
  }
  sitDown(seat) {
    this.seat = seat; this.place(seat.x, seat.z); this.char.root.r[1] = seat.rot;
    this.state = /^(cafe|lounge|war|conf|meet|bean|nap|vip|bench)/.test(seat.id) ? 'relax' : 'work'; this.wait = 8 + Math.random() * 16; this.path = [];
  }
  standUp() { if (this.seat) { this.place(this.seat.ax, this.seat.az); this.seat = null; } }
  // Walk somewhere, then call done(). Used by events and the mission.
  go(floor, x, z, done, speed = 2) {
    this.standUp(); this.path = floor.path(this.x, this.z, x, z); this.state = 'walk'; this.speed = speed; this.done = done;
    if (!this.path.length) { this.state = 'idle'; done && done(); }
  }
  // Direct an NPC for a scripted moment; release() sends them back to routine.
  direct(state, extra = {}) { this.override = state; this.state = state; Object.assign(this, extra); this.path = []; }
  release() { this.override = null; this.mood = ''; this.state = 'idle'; this.wait = .5; this.done = null; this.path = []; }

  nextSpot(floor) {
    this.spotIndex = (this.spotIndex + 1) % this.spots.length;
    const s = this.spots[this.spotIndex];
    if (typeof s === 'string') { const seat = floor.seats[s]; this.go(floor, seat.ax, seat.az, () => this.sitDown(seat), 1.7); }
    else this.go(floor, s[0], s[1], () => { this.state = 'idle'; this.wait = 4 + Math.random() * 6; }, 1.7);
  }
  step(dt, floor, speed) {
    if (!this.path.length) return false;
    const [tx, tz] = this.path[0], dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz), m = speed * dt;
    if (d <= m) { this.place(tx, tz); this.path.shift(); } else {
      this.place(this.x + dx / d * m, this.z + dz / d * m); this.face(tx, tz, dt);
    }
    return true;
  }
  face(x, z, dt = 1) {
    const want = Math.atan2(x - this.x, z - this.z); let d = want - this.char.root.r[1];
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.char.root.r[1] += d * Math.min(1, dt * 12);
  }
  update(dt, game) {
    const floor = game.floors[this.floor], player = game.player;
    const here = this.floor === game.floor, dist = here ? Math.hypot(player.x - this.x, player.z - this.z) : 99;
    this.bubbleT -= dt; if (this.bubbleT <= 0) this.bubble = '';
    let pose = 'idle', moving = 0;
    if (game.talking === this) { this.face(player.x, player.z, dt); pose = this.seat ? 'sittalk' : 'talk'; }
    else if (dist < 2.8 && !this.override && game.wanted(this)) { this.face(player.x, player.z, dt); pose = this.seat ? 'sit' : 'wave'; }
    else if (this.state === 'walk') {
      // wait politely rather than walking through the player
      const ahead = this.path[0] && dist < .85 && (this.path[0][0] - this.x) * (player.x - this.x) + (this.path[0][1] - this.z) * (player.z - this.z) > 0;
      if (ahead) { pose = 'surprised'; if (!this.bubble) this.say(pick(['Side please!', 'Excuse me, deadline!', 'Arre dekh ke!']), 1.5); }
      else { this.step(dt, floor, this.speed); moving = this.speed; pose = this.override === 'walk' && this.mood === 'angry' ? 'walk' : 'walk'; }
      if (!this.path.length) { const d = this.done; this.done = null; this.state = 'idle'; this.wait = 3; d && d(); }
    } else if (this.state === 'flee') {
      if (!this.path.length) {
        for (let n = 0; n < 12; n++) {
          const x = Math.random() * 40 - 20, z = Math.random() * 28 - 14;
          if (floor.free(x, z)) { this.standUp(); this.path = floor.path(this.x, this.z, x, z); break; }
        }
      }
      this.step(dt, floor, 4.5); moving = 4.5; pose = 'panic';
    } else if (this.state === 'follow') {
      if (this.floor !== game.floor && !game.lift.moving) { this.floor = game.floor; this.standUp(); this.place(player.x, Math.max(player.z, -19.4)); this.path = []; }
      this.repath = (this.repath || 0) - dt;
      if (dist > 1.8) {
        const f = game.floors[this.floor];
        if (this.repath <= 0) { this.path = f.path(this.x, this.z, player.x, player.z); this.repath = .4; }
        this.step(dt, f, dist > 5 ? 7 : 4); moving = dist > 5 ? 7 : 4; pose = 'walk';
      } else { this.face(player.x, player.z, dt); this.path = []; }
    } else if (this.state === 'argue') { pose = 'argue'; if (this.foe) this.face(this.foe.x, this.foe.z, dt); }
    else if (this.state === 'pose') { pose = this.pose; }
    else if (this.state === 'work') { pose = 'type'; if ((this.wait -= dt) <= 0) this.nextSpot(floor); }
    else if (this.state === 'relax') { pose = 'sit'; if ((this.wait -= dt) <= 0) this.nextSpot(floor); }
    else if (this.state === 'chat') {
      const m = this.mate; this.face(m.x, m.z, dt);
      pose = game.voice.speaker === this ? 'talk' : 'idle';
      const gs = this.gossip;
      if (gs) {
        // the next line waits until the last one has been spoken, then a short beat
        const v = game.voice;
        if (v.busy && (v.who === this || v.who === m)) gs.t = .35;
        else if ((gs.t -= dt) <= 0) {
          if (gs.i >= gs.lines.length) {
            this.gossip = null; this.state = m.state = 'idle'; this.wait = m.wait = 2; this.chatCool = m.chatCool = performance.now() + 30000;
            if (gs.near) game.overheard(this, m);
          } else {
            const sp = gs.i % 2 ? m : this; sp.say(gs.lines[gs.i++], 3.5); gs.t = 2.6;
            gs.near = gs.near && here && dist < 7;
          }
        }
      } else if (m.state !== 'chat' || m.mate !== this) { this.state = 'idle'; this.wait = 1; }
    } else {
      // idle: start a chat with a neighbour, or move on
      const now = performance.now(), mate = !(this.chatCool > now) && game.npcs.find(o => o !== this && o.floor === this.floor && o.state === 'idle' && !o.override && !(o.chatCool > now) && Math.hypot(o.x - this.x, o.z - this.z) < 2.6);
      if (mate && !this.override && Math.random() < dt * .8) {
        Object.assign(this, { state: 'chat', mate, gossip: { lines: pick(GOSSIP), i: 0, t: .2, near: true } }); Object.assign(mate, { state: 'chat', mate: this, gossip: null });
      } else if (!this.override && (this.wait -= dt) <= 0) this.nextSpot(floor);
    }
    if (here && !this.bubble && !this.override && this.state !== 'chat' && Math.random() < dt * .022 && dist < 12)
      this.say(pick(this.state === 'work' ? CHATTER.work : CHATTER.idle), 2.6);
    animate(this.char, dt, pose, moving, this.mood);
  }
}

export function createNPCs(floors) {
  return ROSTER.map((d, i) => { const n = new NPC(d, null, i); n.start(floors[n.floor]); n.home = n.floor; return n; });
}
