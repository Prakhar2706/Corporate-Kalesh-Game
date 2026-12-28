// Spoken dialogue. Every line is pre-recorded with neural voices (voices/, made by tools/voices.py), one voice per
// person. Mouths move with the real loudness of the audio. A line with no recording falls back to browser speech.
import { devanagari } from './hindi.js';
import { CAST, FEMALE } from './cast.js';
import { sentences, clipKey } from './voicekey.js';

// pause after a sentence, by how it ends; people breathe longer after a trailing "..."
const GAP = { '?': .28, '!': .24, '.': .32, '…': .55 };
const F = /female|heera|neerja|swara|kalpana|veena|lekha|zira|samantha|susan|karen|moira|tessa|hazel/i;

export class Voice {
  constructor(audio) {
    this.audio = audio; this.vol = 1; this.on = true; this.level = 0; this.speaker = null; this.item = null; this.queue = [];
    this.token = 0; this.cache = new Map(); this.timers = new Set(); this.clips = null;
    this.synth = window.speechSynthesis || null;
    this.ready = fetch('voices/manifest.json').then(r => r.ok ? r.json() : { clips: [] }).then(m => { this.clips = new Set(m.clips); })
      .catch(() => { this.clips = new Set(); });
  }
  // must be called from a tap or click, or phones stay silent
  unlock() { this.audio.unlock(); if (this.synth) { this.synth.getVoices(); const u = new SpeechSynthesisUtterance(' '); u.volume = 0; this.synth.speak(u); } }
  get busy() { return !!this.item; }
  get who() { return this.item?.who ?? null; }
  profile(who) {
    if (who === 'you') return 'you';
    if (typeof who === 'string') return CAST[who] ? who : 'narrator';
    if (who?.id && CAST[who.id]) return who.id;
    return who ? null : 'narrator';
  }
  stop() {
    this.token++; this.queue = []; this.item = null; this.speaker = null;
    for (const t of this.timers) clearTimeout(t); this.timers.clear();
    try { this.src?.stop(); } catch { /* already stopped */ }
    this.src = null; this.synth?.cancel();
  }
  // who: an NPC, 'you', a cast profile ('canteen', 'client') or null for the narrator.
  // queue: wait for the current line instead of cutting it. vol and pan place background chatter in the room.
  say(who, text, queue = false, { vol = 1, pan = 0, onend, onstart } = {}) {
    if (!this.on || this.vol <= 0) return;
    const prof = this.profile(who), parts = sentences(text);
    if (!prof || !parts.length) return;
    const item = { who, prof, parts, vol, pan, onend, onstart };
    this.prefetch(who, text);
    if (queue && this.busy) { this.queue.push(item); return; }
    this.stop(); this.play(item);
  }
  // start downloading a line's clips before it is needed, so speech starts the moment the dialogue opens
  prefetch(who, text) {
    const prof = this.profile(who); if (!prof || !this.clips) return;
    for (const s of sentences(text)) { const k = clipKey(prof, s); if (this.clips.has(k)) this.load(k).catch(() => {}); }
  }
  load(key) {
    let p = this.cache.get(key);
    if (p) { this.cache.delete(key); this.cache.set(key, p); return p; }
    const ctx = this.audio.ctx;
    if (!ctx) return Promise.reject(new Error('audio locked'));
    p = fetch(`voices/${key}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(b => ctx.decodeAudioData(b)).then(trim);
    p.catch(() => this.cache.delete(key));
    this.cache.set(key, p);
    if (this.cache.size > 400) this.cache.delete(this.cache.keys().next().value);
    return p;
  }
  graph() {
    const ctx = this.audio.ctx;
    if (this.out || !ctx) return this.out;
    this.out = ctx.createGain(); this.pan = ctx.createStereoPanner?.() || null; this.meter = ctx.createAnalyser();
    this.meter.fftSize = 512; this.buf = new Float32Array(this.meter.fftSize);
    (this.pan ? this.out.connect(this.pan) : this.out).connect(this.meter); this.meter.connect(ctx.destination);
    return this.out;
  }
  wait(s, tok) {
    return new Promise(res => { const t = setTimeout(() => { this.timers.delete(t); res(); }, s * 1000); this.timers.add(t); if (tok !== this.token) res(); });
  }
  async play(item) {
    const tok = this.token; this.item = item;
    await this.ready;
    if (tok !== this.token) return;
    const out = this.graph();
    if (out) { out.gain.value = this.vol * item.vol; if (this.pan) this.pan.pan.value = item.pan; }
    // ask for every sentence at once so there is no loading gap between them
    const clips = item.parts.map(s => { const k = clipKey(item.prof, s); return out && this.clips.has(k) ? this.load(k).catch(() => null) : Promise.resolve(null); });
    for (let i = 0; i < item.parts.length; i++) {
      const clip = await clips[i];
      if (tok !== this.token) return;
      this.speaker = item.who;
      if (i === 0) item.onstart?.();
      if (clip) await this.clip(clip, tok); else await this.speak(item, item.parts[i], tok);
      if (tok !== this.token) return;
      if (i < item.parts.length - 1) await this.wait(pause(item.parts[i]), tok);
    }
    if (tok !== this.token) return;
    this.speaker = null; this.item = null; item.onend?.();
    const next = this.queue.shift();
    if (next) { await this.wait(.22, tok); if (tok === this.token) this.play(next); }
  }
  clip(c, tok) {
    return new Promise(res => {
      const src = this.audio.ctx.createBufferSource(); src.buffer = c.buf; src.connect(this.out);
      src.onended = () => { if (this.src === src) this.src = null; res(); };
      this.src = src; src.start(0, c.a, c.b - c.a);
      if (tok !== this.token) { try { src.stop(); } catch { /* */ } res(); }
    });
  }
  // browser voice for anything not recorded; word boundaries drive the mouth
  speak(item, text, tok) {
    if (!this.synth) return this.wait(Math.min(4, .5 + text.length * .06), tok);
    return new Promise(res => {
      const female = FEMALE.has(item.prof), voices = this.synth.getVoices().filter(v => /^(hi|en-IN)/i.test(v.lang));
      const voice = voices.find(v => female === F.test(v.name)) || voices[0];
      const u = new SpeechSynthesisUtterance(voice && /^hi/i.test(voice.lang) ? devanagari(text) : text);
      if (voice) { u.voice = voice; u.lang = voice.lang; }
      u.volume = this.vol * item.vol; u.rate = 1 + (CAST[item.prof]?.rate || 0) / 100;
      u.onboundary = () => { this.pulse = 1; };
      u.onend = u.onerror = () => res();
      this.synth.speak(u);
      if (tok !== this.token) { this.synth.cancel(); res(); }
    });
  }
  // loudness of whoever is speaking, 0..1, smoothed like a jaw: opens fast, closes a little slower
  update(dt = 1 / 60) {
    let target = 0;
    if (this.speaker && this.src && this.meter) {
      this.meter.getFloatTimeDomainData(this.buf);
      let e = 0; for (const v of this.buf) e += v * v;
      target = Math.min(1, Math.sqrt(e / this.buf.length) * 7 / Math.max(.2, this.vol * (this.item?.vol || 1)));
    } else if (this.speaker && this.synth?.speaking) {
      this.pulse = Math.max(0, (this.pulse || 0) - dt * 5); target = .25 + this.pulse * .6 * (.6 + Math.random() * .4);
    }
    this.level += (target - this.level) * Math.min(1, dt * (target > this.level ? 28 : 14));
  }
}
function pause(s) { const end = s.endsWith('...') || s.endsWith('…') ? '…' : s.slice(-1); return (GAP[end] ?? .2) + Math.random() * .08; }
// neural clips start and end with silence; cut it so the pauses between sentences are ours
function trim(buf) {
  const d = buf.getChannelData(0), th = .012, pad = Math.round(buf.sampleRate * .035);
  let a = 0, b = d.length - 1;
  while (a < b && Math.abs(d[a]) < th) a++;
  while (b > a && Math.abs(d[b]) < th) b--;
  return { buf, a: Math.max(0, a - pad) / buf.sampleRate, b: Math.min(d.length, b + pad * 2) / buf.sampleRate };
}
