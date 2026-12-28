// HUD, dialogue, panels, world labels, waypoint and minimap.
import { FLOOR_NAMES } from './world.js';
import { profileFor } from './cast.js';
import { spokenLabel } from './voicekey.js';

const $ = s => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

export class UI {
  constructor(game) {
    this.game = game; this.choices = []; this.panel = ''; this.toastT = 0; this.labels = new Map(); this.mapT = 0;
    $('#btnDir').onclick = () => this.open('directory');
    $('#btnPause').onclick = () => this.open('pause');
    document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => this.close());
    document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => this.open(b.dataset.open));
    document.querySelectorAll('#liftPanel [data-floor]').forEach(b => b.onclick = () => this.chooseFloor(+b.dataset.floor));
  }
  // --- dialogue ---
  // text is one line, or beats [[who, line], ...] for a back-and-forth (who: an NPC or 'you').
  // Subtitles follow the voice: each beat appears when its speaker starts talking.
  dialogue(npc, speaker, text, choices, limit = 0) {
    const g = this.game;
    this.close(); g.talking = npc || true; this.choices = choices; this.openedAt = performance.now();
    if (!npc) g.talking = { x: g.player.x + Math.sin(g.player.char.root.r[1]) * 1.6, z: g.player.z + Math.cos(g.player.char.root.r[1]) * 1.6, object: true };
    this.limit = this.left = limit; $('#timer').style.display = limit ? 'block' : 'none';
    const up = speaker.toUpperCase(), reading = /CHECKLIST|BOARD|THREAD|PRINTER/.test(up);
    const voiceOf = npc?.id ? npc : reading ? null : g.npcs.slice().sort((a, b) => b.name.length - a.name.length).find(n => up.startsWith(n.name.toUpperCase() + ' ')) || profileFor(up);
    if (/ON PHONE|ON SPEAKER/.test(up)) { g.player.emote = 'phone'; g.player.emoteT = 1e9; }
    const beats = Array.isArray(text) ? text : [[voiceOf, text]];
    const show = ([who, line]) => {
      if (!g.talking) return;
      // the header keeps the scene's title; your own words are marked in the line
      $('#speaker').textContent = who?.name && who !== npc && who !== 'you' ? `${who.name.toUpperCase()} · ${who.role}` : speaker;
      $('#line').textContent = who === 'you' ? `You: “${line}”` : line;
    };
    // a reply the player just chose is still being spoken: subtitle it, then the answer
    const after = g.voice.who === 'you' && g.voice.busy;
    if (after) show(['you', this.said || '']); else show(beats[0]);
    if (!g.voice.on || g.voice.vol <= 0) $('#line').textContent = beats.map(([w, l]) => beats.length > 1 && w?.name ? `${w.name}: “${l}”` : l).join('\n');
    beats.forEach((b, i) => g.voice.say(b[0], b[1], after || i > 0, { onstart: () => show(b) }));
    input_release(g);
    const box = $('#choices'); box.innerHTML = '';
    choices.forEach((c, i) => {
      const b = el('button', '', `${i + 1}. ${c.label}`);
      if (c.lock) { b.disabled = true; b.textContent += `  🔒 ${c.lock}`; }
      b.onclick = () => { if (performance.now() - this.openedAt > 250) this.choose(i); };
      box.appendChild(b);
    });
    $('#dialogue').classList.add('show'); g.releaseMouse(); g.audio.sfx('click');
  }
  choose(i) {
    const c = this.choices[i]; if (!c || c.lock) return;
    this.endDialogue(); this.said = spokenLabel(c.label);
    if (!c.silent) this.game.voice.say('you', this.said);
    c.run && c.run();
  }
  endDialogue() {
    const g = this.game, p = g.player;
    g.voice.stop(); g.fun.roast && (this.limit = 0); $('#dialogue').classList.remove('show'); g.talking = null; this.choices = [];
    if (p.emote === 'phone') p.emoteT = 0;
  }
  // --- panels ---
  open(name) {
    const g = this.game;
    if (g.talking) return;
    this.close(); this.panel = name; g.releaseMouse();
    const p = $(`#${name}Panel`); p.classList.add('show');
    if (name === 'directory') this.directory();
    if (name === 'shop') this.shop();
    if (name === 'lift') document.querySelectorAll('#liftPanel [data-floor]').forEach(b => b.classList.toggle('here', +b.dataset.floor === g.floor));
    if (name === 'pause') $('#pauseStats').textContent = `Incidents handled: ${g.events.count} · Mission: ${g.missions.done ? 'complete (' + g.missions.ending + ')' : 'step ' + (g.missions.step + 1) + ' of 9'}`;
  }
  close() { this.game.input.releaseTouch?.(); if (this.panel) $(`#${this.panel}Panel`).classList.remove('show'); this.panel = ''; }
  chooseFloor(i) { this.close(); this.game.lift.select(i); }
  directory() {
    const g = this.game, box = $('#dirList'); box.innerHTML = '';
    const canTrack = g.stats.network >= 3;
    $('#dirNote').textContent = canTrack ? 'Track puts a marker on anyone.' : 'Network 3 unlocks tracking people on other floors.';
    g.npcs.slice().sort((a, b) => a.floor - b.floor).forEach(n => {
      const row = el('div', 'row');
      const info = el('div'); info.append(el('b', '', n.name), el('small', '', `${n.role} · ${n.dept} · Floor ${n.floor} · relationship ${n.rel > 0 ? '+' : ''}${n.rel}`));
      const b = el('button', '', g.tracked === n ? 'Tracking' : 'Track');
      b.disabled = !canTrack && n.floor !== g.floor;
      b.onclick = () => { g.tracked = g.tracked === n ? null : n; this.close(); this.toast(g.tracked ? `Tracking ${n.name}` : 'Tracking off'); };
      row.append(info, b); box.appendChild(row);
    });
  }
  shop() {
    const g = this.game, box = $('#shopList'); box.innerHTML = '';
    const items = [
      ['shoes', 'Running shoes', 'Faster sprint', 400], ['headphones', 'Noise-cancelling headphones', 'No more “ek chhota sa task”', 600],
      ['shirt', 'New shirt colour', 'Look like a different blame target', 150], ['chai', 'VIP chai', 'Energy to 100', 60]];
    $('#shopMoney').textContent = `You have ₹${g.stats.money}`;
    for (const [id, name, desc, cost] of items) {
      const row = el('div', 'row'), info = el('div'); info.append(el('b', '', name), el('small', '', desc));
      const owned = (id === 'shoes' || id === 'headphones') && g.stats[id];
      const b = el('button', '', owned ? 'Owned' : `₹${cost}`); b.disabled = owned || g.stats.money < cost;
      b.onclick = () => { g.buy(id, cost); this.shop(); };
      row.append(info, b); box.appendChild(row);
    }
  }
  complete(title, text, reward) { $('#endTitle').textContent = title; $('#endText').textContent = text; $('#endReward').textContent = reward; this.open('complete'); }
  toast(text, secs = 2.8) { const t = $('#toast'); t.textContent = text; t.classList.add('show'); this.toastT = secs; }

  // --- per frame ---
  update(dt) {
    const g = this.game, s = g.stats;
    if ((this.toastT -= dt) <= 0) $('#toast').classList.remove('show');
    if (g.talking && this.limit) {
      if (!g.voice.busy) this.left -= dt;
      $('#timer i').style.width = `${Math.max(0, this.left / this.limit * 100)}%`;
      if (this.left <= 0) { this.limit = 0; this.endDialogue(); g.fun.next(0); }
    }
    document.body.classList.toggle('busy', !!(g.talking || this.panel));
    const stars = Math.ceil(g.fun.heat - .05);
    $('#wanted').classList.toggle('show', stars > 0); set('#wanted', 'HR WANTED ' + '★'.repeat(Math.max(0, stars)) + '☆'.repeat(Math.max(0, 3 - stars)));
    const [title, sub] = g.missions.objective();
    set('#mName', g.missions.done ? 'MISSION 1 COMPLETE' : 'MISSION 1 · THE MISSING CTA'); set('#obj', title); set('#sub', sub);
    set('#energy', Math.round(s.energy)); $('#energyBar').style.width = s.energy + '%';
    set('#kalesh', Math.round(s.kalesh)); $('#kaleshBar').style.width = s.kalesh + '%';
    set('#rep', s.rep); set('#network', s.network); set('#money', '₹' + s.money);
    set('#floor', `FLOOR ${g.floor} · ${FLOOR_NAMES[g.floor]}`);
    const e = g.events.current;
    $('#event').classList.toggle('show', !!e);
    if (e) { set('#evTitle', `⚠ ${e.title}`); set('#evHint', `${e.hint}  ·  ${Math.ceil(e.left)}s`); }
    const j = g.jobs.job;
    $('#job').classList.toggle('show', !!j);
    if (j) set('#jobText', `📦 ${j.item.name} → ${j.to.name} · ${j.picked ? 'condition ' + Math.ceil(j.stab) + '%' : 'go pick up'} · ${Math.ceil(j.left)}s`);
    const prompt = g.interaction;
    $('#prompt').classList.toggle('show', !!prompt && !g.talking && !this.panel);
    if (prompt) set('#prompt', `${g.touch ? 'TAP' : prompt.key || 'E'}  ·  ${prompt.label}`);
    const lift = g.lift, inCar = lift.inside();
    $('#liftInfo').classList.toggle('show', inCar || lift.state === 'travel');
    set('#liftInfo', lift.state === 'travel' ? `Going ${lift.target > lift.from ? '▲' : '▼'}  Floor ${lift.shown} → ${lift.target}` : lift.state === 'closing' ? `Doors closing → Floor ${lift.target}` : `Inside lift · ${g.touch ? 'tap LIFT' : 'press Q'} for floor buttons, or walk out`);
    this.world(dt);
    if ((this.mapT -= dt) <= 0) { this.mapT = .1; this.minimap(); }
  }
  label(key, cls) {
    let l = this.labels.get(key);
    if (!l) { l = el('div', cls); $('#labels').appendChild(l); this.labels.set(key, l); }
    return l;
  }
  world() {
    const g = this.game, p = g.player, R = g.renderer;
    for (const n of g.npcs) {
      const l = this.label(n, 'tag');
      const d = Math.hypot(n.x - p.x, n.z - p.z), q = n.floor === g.floor && d < 13 ? R.project(n.x, (n.seat ? 1.95 : 2.3) * n.char.body.s[1], n.z) : null;
      l.style.display = q ? 'block' : 'none';
      if (!q) continue;
      l.style.transform = `translate(${q[0]}px,${q[1]}px) translate(-50%,-100%)`;
      const showName = d < 6, html = `${n.bubble}|${showName}`;
      if (l.dataset.v !== html) {
        l.dataset.v = html; l.innerHTML = '';
        if (n.bubble) l.appendChild(el('span', 'bubble', n.bubble));
        if (showName) l.appendChild(el('span', 'name', n.name));
      }
    }
    // waypoint: event beats delivery beats tracked person beats mission
    const t = g.waypoint(), w = $('#way');
    if (!t || g.talking || g.lift.inside()) { w.style.display = 'none'; return; }
    let { x, z } = t, y = t.y || 2.4, note = '';
    if (t.floor !== g.floor) { x = 0; z = -15.8; y = 2.6; note = ` · Lift to floor ${t.floor}`; }
    const d = Math.hypot(x - p.x, z - p.z);
    let q = R.project(x, y + .5, z);
    const off = !q || q[0] < 40 || q[0] > innerWidth - 40 || q[1] < 90 || q[1] > innerHeight - 90;
    w.style.display = 'block';
    if (off) {
      const ang = Math.atan2(x - p.x, z - p.z) - (g.camera.yaw + Math.PI);
      q = [innerWidth / 2 - Math.sin(ang) * innerWidth * .32, innerHeight / 2 - Math.cos(ang) * innerHeight * .28];
    }
    w.style.transform = `translate(${q[0]}px,${q[1]}px) translate(-50%,-50%)`;
    set('#way', `◆ ${Math.round(d)} m${note}`);
  }
  minimap() {
    const g = this.game, c = $('#map'), q = c.getContext('2d'), f = g.floors[g.floor];
    const S = 4.2, X = x => c.width / 2 + x * S, Z = z => 100 + z * S * (g.floor === 0 ? .82 : 1);
    q.fillStyle = '#16233c'; q.fillRect(0, 0, c.width, c.height);
    q.fillStyle = '#54688f';
    for (const k of f.colliders) if (!k.off && k.tag !== 'chair') q.fillRect(X(k.x0), Z(k.z0), Math.max(1, X(k.x1) - X(k.x0)), Math.max(1, Z(k.z1) - Z(k.z0)));
    const dot = (x, z, color, r) => { q.fillStyle = color; q.beginPath(); q.arc(X(x), Z(z), r, 0, 7); q.fill(); };
    for (const n of g.npcs) if (n.floor === g.floor && (g.stats.network >= 5 || Math.hypot(n.x - g.player.x, n.z - g.player.z) < 14)) dot(n.x, n.z, n.override ? '#ff6a57' : '#ffd166', 3);
    dot(0, -17.8, '#5ce1d0', 5);
    const t = g.waypoint();
    if (t) { const same = t.floor === g.floor; dot(same ? t.x : 0, same ? t.z : -17.8, '#ff4fd8', 5); }
    const p = g.player, a = p.char.root.r[1];
    q.save(); q.translate(X(p.x), Z(p.z)); q.rotate(-a); q.fillStyle = '#fff'; q.beginPath(); q.moveTo(0, 8); q.lineTo(-5, -5); q.lineTo(5, -5); q.fill(); q.restore();
  }
}
function input_release(g) { g.input.releaseTouch?.(); }
function set(s, v) { const e = $(s); if (e.textContent !== String(v)) e.textContent = v; }
