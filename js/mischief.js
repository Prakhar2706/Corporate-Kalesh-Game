// GTA-style trouble: paper balls, HR wanted stars, rolling-chair rides and races, dancing, roast battles, meltdown.
import { Node } from './engine.js';
import { BANTER, PLAYER_HITS, ROASTS } from './banter.js';

const rnd = a => a[Math.floor(Math.random() * a.length)];
const mix = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const COPS = ['deepak', 'nehahr'];
const GATES = [[0, 2], [0, 13], [-13, 20], [0, 23.5], [13, 20], [4, 9], [0, -6]];

export class Mischief {
  constructor(game) {
    this.g = game; this.balls = []; this.heat = 0; this.calm = 0; this.chasing = []; this.riding = false; this.cooldown = 0;
    this.roast = null; this.race = null; this.best = 0; this.blast = 0; this.coins = []; this.sky = [...game.renderer.sky];
    this.chair = new Node(null, 0, [0, 0, 0]);
    this.chair.part('box', 0xe0453f, [0, .55, 0], [.7, .12, .7]); this.chair.part('box', 0xe0453f, [0, 1, -.34], [.7, .75, .1]);
    this.chair.part('cyl', 0x222a3b, [0, .3, 0], [.12, .45, .12]); this.chair.part('cyl', 0x222a3b, [0, .08, 0], [.75, .08, .75]);
    this.chair.visible = false; game.player.char.root.add(this.chair);
    const f = game.floors[0];
    f.obj('race', 4, 4.5, 'Start chair race', 'race', { r: 2 });
    this.gate = new Node('cyl', 0xffd166, [0, .1, 0], [2.6, .2, 2.6]); this.gate.glow = .9; this.gate.visible = false; f.props.push(this.gate);
  }
  toggleChair() {
    if (this.g.player.seat) this.g.player.stand();
    this.riding = !this.riding; this.chair.visible = this.riding; this.g.audio.sfx('click');
    if (this.riding) this.g.ui.toast('Office chair mode. No brakes. No HR approval.');
    else if (this.race) this.endRace('Race abandoned.');
  }
  throwBall() {
    const g = this.g, p = g.player;
    if (this.cooldown > 0) return;
    this.cooldown = .45;
    let a = p.char.root.r[1], best = null, score = 9;
    // gentle aim assist toward whoever is roughly in front
    for (const n of g.npcs) if (n.floor === g.floor) {
      const d = Math.hypot(n.x - p.x, n.z - p.z), off = Math.abs(Math.atan2(Math.sin(Math.atan2(n.x - p.x, n.z - p.z) - a), Math.cos(Math.atan2(n.x - p.x, n.z - p.z) - a)));
      if (d < 9 && off < .7 && d + off * 4 < score) { score = d + off * 4; best = n; }
    }
    if (best) a = Math.atan2(best.x - p.x, best.z - p.z);
    p.char.root.r[1] = a; p.emote = 'wave'; p.emoteT = .35;
    const node = new Node('sphere', 0xffffff, [p.x, p.y + 1.5, p.z], [.24, .24, .24]);
    this.balls.push({ node, vx: Math.sin(a) * 13, vy: 1.8, vz: Math.cos(a) * 13, floor: g.floor, life: 1.4 });
    g.audio.sfx('jump');
  }
  hit(n) {
    const g = this.g;
    n.say(BANTER[n.id]?.ouch || 'Aaah!', 3.5); n.mood = 'angry'; setTimeout(() => { if (!n.override) n.mood = ''; }, 3000);
    n.rel -= 4; g.voice.say(n, n.bubble); g.audio.sfx('bump');
    g.change({ kalesh: 4 }); g.ui.toast(rnd(PLAYER_HITS));
    this.wanted(n.id === 'ashish' || n.id === 'deepak' ? 2 : 1);
  }
  wanted(n) {
    const was = Math.ceil(this.heat);
    this.heat = Math.min(3, this.heat + n * .6); this.calm = 0;
    if (Math.ceil(this.heat) > was && this.heat > 1) { this.g.audio.sfx('alert'); this.g.ui.toast(`HR WANTED LEVEL ${'★'.repeat(Math.ceil(this.heat))}`); }
  }
  clearCops() {
    for (const n of this.chasing) { n.release(); this.g.goHome(n); }
    this.chasing = [];
  }
  police(dt) {
    const g = this.g, p = g.player;
    const want = this.heat > 2 ? 2 : this.heat > 1 ? 1 : 0;
    for (const id of COPS) {
      const n = g.npc(id);
      if (this.chasing.length < want && !n.override && !g.events.current?.def.cast.includes(id)) {
        g.bring(n, g.floor); n.direct('follow'); n.say(id === 'deepak' ? 'Ruk! Ruk wahi pe!' : 'Disciplinary action!', 4); g.voice.say(n, n.bubble); this.chasing.push(n);
      }
    }
    if ((this.calm += dt) > 6) this.heat = Math.max(0, this.heat - dt * .09);
    if (this.heat <= .05 && this.chasing.length) { this.clearCops(); g.ui.toast('You escaped. HR has forgotten. For now.'); return; }
    for (const n of this.chasing) if (n.floor === g.floor && !g.talking && Math.hypot(n.x - p.x, n.z - p.z) < 1.9 && !g.lift.moving) {
      const done = () => { this.heat = 0; this.clearCops(); };
      if (this.riding) this.toggleChair();
      g.ui.dialogue(n, `${n.name.toUpperCase()} · BUSTED`, n.id === 'deepak' ? 'Pakda gaya! Paper ball, chair racing... ye office hai ya mela?' : 'Tumhari file mere paas hai. Aur wo moti ho rahi hai.', [
        { label: 'Fine bhar deta hoon (₹50)', run: () => { done(); g.change({ money: -50, kalesh: -5 }); } },
        { label: 'Main nahi, intern tha!', run: () => { done(); if (Math.random() < .5) g.change({ kalesh: 6, rep: 1 }); else g.change({ rep: -6, money: -80 }); } },
        { label: 'Sorry. Dil se.', run: () => { done(); g.change({ rep: -2, energy: -10 }); g.ui.toast('One hour ethics training. Energy drained.'); } }]);
      break;
    }
  }
  startRace() {
    if (!this.riding) this.toggleChair();
    this.race = { i: 0, t: 0 }; this.gate.visible = true; this.g.audio.sfx('alert');
    this.g.ui.toast('CHAIR GRAND PRIX! Roll through every gold disc.', 4);
  }
  endRace(msg) { this.race = null; this.gate.visible = false; this.g.ui.toast(msg, 4.5); }
  dance() {
    const g = this.g, p = g.player;
    p.emote = 'dance'; p.emoteT = 3.5; g.audio.sfx('win');
    let joined = 0;
    for (const n of g.npcs) if (n.floor === g.floor && !n.override && !n.seat && Math.hypot(n.x - p.x, n.z - p.z) < 6) {
      n.direct('pose', { pose: 'dance' }); n.say(rnd(['Aye haye!', 'Kya moves hain!', 'DJ wale babu!', 'Appraisal dance!']), 3); joined++;
      setTimeout(() => n.state === 'pose' && n.pose === 'dance' && n.release(), 4000);
    }
    if (joined) g.once('dance', 40, { kalesh: -3, network: 1, energy: -5 }, `${joined} coworkers joined the dance. Productivity: zero.`);
  }
  roastBattle(n) {
    this.roast = { n, round: 0, score: 0, deck: mix(ROASTS).slice(0, 3) };
    this.round();
  }
  round() {
    const g = this.g, r = this.roast, [attack, ...answers] = r.deck[r.round];
    const options = mix(answers.map((label, i) => ({ label, pts: 2 - i })));
    g.ui.dialogue(r.n, `🔥 ROAST BATTLE ${r.round + 1}/3 · ${r.n.name.toUpperCase()}`, attack, options.map(o => ({
      label: o.label, run: () => { r.score += o.pts; g.camera.shake = o.pts === 2 ? .35 : 0; this.next(o.pts); }
    })), 12);
  }
  next(pts) {
    const g = this.g, r = this.roast;
    for (const n of g.npcs) if (n !== r.n && n.floor === g.floor && Math.hypot(n.x - r.n.x, n.z - r.n.z) < 8) n.say(pts === 2 ? rnd(['OHHHHH!', 'Burnol lao!', 'Destroyed!']) : pts ? 'Theek tha.' : 'Cringe.', 2);
    g.audio.sfx(pts === 2 ? 'win' : pts ? 'click' : 'bad');
    if (++r.round < 3) return this.round();
    const won = r.score >= 4; this.roast = null;
    g.ui.dialogue(r.n, `${r.n.name.toUpperCase()} · RESULT ${r.score}/6`, won ? 'Bas! Bas kar. Main washroom mein ro ke aata hoon. Ye lo tumhara inaam.' : 'Ha ha ha! Ye comeback tha ya leave application?', [
      { label: won ? 'Easy. Next!' : 'Rematch kabhi aur.', run: () => won ? g.change({ money: 100, rep: 4, kalesh: 8 }) : g.change({ rep: -3, kalesh: 4 }) }]);
  }
  meltdown() {
    const g = this.g;
    this.blast = 18; g.audio.sfx('alert'); g.ui.toast('🔥 TOTAL OFFICE KALESH! Grab the flying bonus money!', 5);
    g.voice.say(null, 'Total office kalesh! Bhaago!');
    this.runners = g.npcs.filter(n => n.floor === g.floor && !n.override);
    this.runners.forEach(n => { n.direct('flee'); n.say(rnd(['AAAAA!', 'Server jal gaya!', 'Appraisal cancel!', 'Mummy!', 'Bonus lootoo!']), 4); });
    const floor = g.floors[g.floor];
    for (let i = 0; i < 14; i++) {
      const c = floor.nearestFree(floor.cell(Math.random() * 30 - 15, Math.random() * 24 - 12));
      const node = new Node('cyl', 0xffc21a, [floor.gx0 + (c % floor.nx + .5) * floor.cs, .8, floor.gz0 + (Math.floor(c / floor.nx) + .5) * floor.cs], [.5, .08, .5]);
      node.r[0] = Math.PI / 2; node.glow = .7; this.coins.push({ node, floor: g.floor });
    }
  }
  endBlast() {
    this.blast = 0; this.coins = []; this.g.renderer.sky = [...this.sky]; this.runners?.forEach(n => { if (n.state === 'flee') n.release(); });
    this.g.stats.kalesh = 35; this.g.ui.toast('Kalesh settled. A “learnings” meeting has been scheduled.', 4);
  }
  nodes() { return [...this.balls, ...this.coins].filter(b => b.floor === this.g.floor).map(b => b.node); }
  update(dt) {
    const g = this.g, p = g.player;
    this.cooldown -= dt;
    this.balls = this.balls.filter(b => {
      b.vy -= 7 * dt; const q = b.node.p; q[0] += b.vx * dt; q[1] += b.vy * dt; q[2] += b.vz * dt;
      if (b.floor !== g.floor) return false;
      const n = g.npcs.find(n => n.floor === b.floor && q[1] < 2.3 && Math.hypot(n.x - q[0], n.z - q[2]) < .6);
      if (n) { this.hit(n); return false; }
      return (b.life -= dt) > 0 && q[1] > .1;
    });
    this.police(dt);
    if (this.race) {
      this.race.t += dt;
      const [x, z] = GATES[this.race.i];
      this.gate.p = [x, .1, z]; this.gate.r[1] += dt * 3;
      if (g.floor !== 0) this.endRace('Race abandoned: you left the floor.');
      else if (Math.hypot(p.x - x, p.z - z) < 1.8) {
        g.audio.sfx('good');
        if (++this.race.i === GATES.length) {
          const t = this.race.t, record = !this.best || t < this.best; if (record) this.best = t;
          g.change({ money: t < 20 ? 150 : 60, kalesh: 6 });
          this.endRace(`FINISH ${t.toFixed(1)}s ${record ? '· NEW RECORD! 🏆' : '· best ' + this.best.toFixed(1) + 's'}`);
          g.save();
        }
      }
    }
    if (this.blast > 0) {
      this.blast -= dt;
      const t = performance.now() / 180;
      g.renderer.sky = [.55 + .4 * Math.sin(t), .4 + .3 * Math.sin(t + 2), .55 + .4 * Math.sin(t + 4)];
      this.coins = this.coins.filter(c => {
        c.node.r[1] += dt * 5;
        if (c.floor === g.floor && Math.hypot(p.x - c.node.p[0], p.z - c.node.p[2]) < 1) { g.stats.money += 15; g.audio.sfx('good'); return false; }
        return true;
      });
      if (this.blast <= 0) this.endBlast();
    } else if (g.stats.kalesh >= 100 && !g.talking && !g.lift.moving) this.meltdown();
  }
}
