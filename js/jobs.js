// Office delivery runs: pick up, carry without spilling, hand over before the timer ends.
import { Node } from './engine.js';

const ITEMS = [
  { name: 'Adrak chai (brimming)', pick: 'coffee', color: 0xc0704d, size: [.3, .3, .3], line: 'Thandi toh nahi hui?' },
  { name: 'Samosa plate', pick: 'canteen', color: 0xd89b3c, size: [.55, .18, .4], line: 'Chutney kahan hai? ... Theek hai.' },
  { name: 'Printout: 200 pages, unstapled', pick: 'printer', color: 0xffffff, size: [.5, .35, .4], line: 'Ab soft copy bhi bhej do.' },
  { name: 'Birthday cake (surprise)', pick: 'canteen', color: 0xff9ec0, size: [.6, .4, .6], line: 'Mera birthday next month hai. Par rakh lo.' },
  { name: 'Courier: “URGENT” mystery box', pick: 'register', color: 0xb78a55, size: [.55, .45, .5], line: 'Ye toh mera Amazon order hai.' }
];

export class Jobs {
  constructor(game) {
    this.game = game; this.job = null; this.n = 0;
    this.node = new Node('box', 0xffffff, [0, .28, .55], [.4, .3, .3]); this.node.visible = false;
    game.player.char.root.add(this.node);
    game.floors[0].obj('gigs', -3.5, 4.5, 'Delivery gig board', 'gigs', { r: 2.2 });
    const f = game.floors[0];
    f.block(0xff7a3d, -3.5, 4, 1.8, 2.2, .25); f.sign('DELIVERY GIGS\nrun it. don’t spill it.', -3.5, 1.45, 4.15, 1.7, 1.2);
  }
  get carrying() { return !!(this.job && this.job.picked); }
  start() {
    if (this.job) return this.game.ui.toast('Finish the current delivery first.');
    const g = this.game, item = ITEMS[this.n % ITEMS.length];
    const free = g.npcs.filter(n => !n.override), pool = free.length ? free : g.npcs;
    const to = pool[(this.n * 7 + 3 + Math.floor(Math.random() * 4)) % pool.length];
    this.n++;
    this.job = { item, to, picked: false, stab: 100, left: 150 };
    g.ui.toast(`DELIVERY: ${item.name} for ${to.name}. First pick it up.`, 4);
  }
  cancel(message) { this.job = null; this.node.visible = false; if (message) this.game.ui.toast(message, 4); }
  target() {
    if (!this.job) return null;
    const { picked, to, item } = this.job;
    if (picked) return { floor: to.floor, x: to.x, z: to.z, y: 2.6 };
    for (const f of this.game.floors) { const o = f.objects.find(o => o.id === item.pick); if (o) return { floor: f.i, x: o.x, z: o.z, y: 2.4 }; }
  }
  onObject(o) {
    const j = this.job;
    if (!j || j.picked || o.id !== j.item.pick) return false;
    j.picked = true; this.node.visible = true; this.node.color = [(j.item.color >> 16) / 255, (j.item.color >> 8 & 255) / 255, (j.item.color & 255) / 255]; this.node.s = [...j.item.size]; this.node.p = [0, 1.05, .52];
    this.game.audio.sfx('good');
    this.game.ui.toast(`Picked up. Take it to ${j.to.name} (Floor ${j.to.floor}). Sprinting, jumping and bumping spill it!`, 5);
    return true;
  }
  onTalk(n) {
    const j = this.job;
    if (!j || !j.picked || n !== j.to) return false;
    const g = this.game, pay = Math.round(60 + j.stab * .8 + j.left * .4), perfect = j.stab > 90;
    g.ui.dialogue(n, `${n.name.toUpperCase()} · ${n.role}`, perfect ? 'Ek boond nahi giri?! Tum insaan ho ya Swiggy?' : j.stab > 50 ? j.item.line : 'Ye... aadha hai. Baaki tumne pee liya?', [
      { label: 'Delivery complete.', run: () => { g.change({ money: pay, rep: perfect ? 5 : 2, network: 1, rel: perfect ? 12 : 5 }, n); this.cancel(`Earned ₹${pay} (condition ${Math.round(j.stab)}%)`); g.audio.sfx('win'); g.save(); } }]);
    return true;
  }
  spill(amount) { if (this.carrying) this.job.stab = Math.max(0, this.job.stab - amount); }
  update(dt) {
    const j = this.job; if (!j) return;
    if (!this.game.talking) j.left -= dt;
    const p = this.game.player;
    if (j.picked) {
      if (p.sprinting) this.spill(7 * dt);
      if (p.y > p.ground + .25) this.spill(22 * dt);
      this.node.r[2] = Math.sin(performance.now() / 90) * Math.min(.35, p.speed * .03);
    }
    if (j.stab <= 0) { this.game.change({ rep: -4, kalesh: 8 }); this.cancel('SPILLED! Delivery failed. Housekeeping is judging you.'); }
    else if (j.left <= 0) { this.game.change({ rep: -3, kalesh: 5 }); this.cancel('Too late. They ordered from outside.'); }
  }
}
