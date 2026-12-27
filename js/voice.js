// Spoken dialogue using the browser's built-in speech voices. Falls back to cartoon babble.
import { devanagari } from './hindi.js';
const FEMALE = new Set(['priya', 'sneha', 'riya', 'neha', 'meera', 'kavita', 'nehahr', 'pooja', 'simran']);
const F = /female|heera|neerja|swara|kalpana|veena|lekha|zira|samantha|susan|karen|moira|tessa|hazel/i;
const M = /\bmale|ravi|prabhat|hemant|madhur|rishi|david|mark|george|daniel|alex|fred/i;

export class Voice {
  constructor(audio) {
    this.audio = audio; this.on = true; this.vol = 1; this.who = null; this.until = 0; this.queue = null;
    this.synth = window.speechSynthesis || null; this.prefs = {};
    try { this.prefs = JSON.parse(localStorage.getItem('ck-voices')) || {}; } catch { /* storage can be blocked */ }
  }
  // must be called from a tap or click, or phones stay silent
  unlock() { if (this.synth) { this.synth.getVoices(); const u = new SpeechSynthesisUtterance(' '); u.volume = 0; this.synth.speak(u); } }
  get busy() { return performance.now() < this.until; }
  stop() { this.queue = null; this.who = null; this.until = 0; this.synth?.cancel(); }
  clean(t) {
    return t.replace(/\{\{FirstName\}\}/g, 'First Name').replace(/\*[^*]*\*/g, '').replace(/\(Phir se\)/g, '').replace(/₹\s?/g, 'rupees ')
      .replace(/[\p{Extended_Pictographic}✔✓◆●▲▼→_]/gu, ' ').replace(/[“”"]/g, '').trim();
  }
  // Higher is more human. Neural "Natural/Online" voices beat everything else; Hindi beats English for Hinglish.
  score(v, female) {
    const lang = v.lang.replace('_', '-'), name = v.name;
    if (!/^(hi|en)/i.test(lang)) return -1000;
    let n = /natural|neural|online/i.test(name) ? 100 : /premium|enhanced|siri/i.test(name) ? 70 : /google/i.test(name) ? 45 : 0;
    n += /^hi/i.test(lang) ? 35 : /^en-IN/i.test(lang) ? 30 : 0;
    if (/espeak|compact/i.test(name)) n -= 80;
    if (female !== undefined) {
      const f = F.test(name) || /हिन्दी/.test(name), m = M.test(name) && !F.test(name);
      n += (female ? f : m) ? 40 : (female ? m : f) ? -40 : 0;
    }
    return n;
  }
  list() { return (this.synth?.getVoices() || []).filter(v => this.score(v) > -100).sort((a, b) => this.score(b) - this.score(a)); }
  pick(female) {
    const all = this.synth.getVoices(), chosen = all.find(v => v.name === this.prefs[female ? 'f' : 'm']);
    const best = chosen || [...all].sort((a, b) => this.score(b, female) - this.score(a, female))[0] || null;
    return { voice: best, matched: !!best && (female ? F.test(best.name) || /हिन्दी/.test(best.name) : M.test(best.name) && !F.test(best.name)) };
  }
  choose(slot, name) {
    this.prefs[slot] = name;
    try { localStorage.setItem('ck-voices', JSON.stringify(this.prefs)); } catch { /* storage can be blocked */ }
  }
  // who: an NPC, 'you', or null for a narrator. queue: wait for the current line instead of cutting it.
  say(who, text, queue = false) {
    if (!this.on || this.vol <= 0) return;
    const line = this.clean(text); if (!line) return;
    if (queue && this.busy) { this.queue = [who, text]; return; }
    this.synth?.cancel(); this.queue = null;
    const id = who?.id || who || '', hash = [...String(id)].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7);
    const female = FEMALE.has(id), words = line.length;
    this.who = who; this.until = performance.now() + Math.min(14000, 900 + words * 85);
    if (this.synth && this.synth.getVoices().length) {
      const { voice, matched } = this.pick(female);
      const hindi = /^hi/i.test(voice?.lang || '');
      const u = new SpeechSynthesisUtterance(hindi ? devanagari(line) : line);
      if (voice) { u.voice = voice; u.lang = voice.lang; }
      // Big pitch shifts are what make speech sound robotic, so characters differ only slightly.
      let pitch = 1 + (hash % 7 - 3) * .025;
      if (!matched) pitch += female ? .15 : -.15;   // one voice has to cover both
      u.pitch = pitch; u.rate = .98 + (hash % 5) * .025; u.volume = this.vol;
      u.onend = u.onerror = () => { if (this.current === u) this.finish(); };
      this.current = u; this.synth.speak(u);
    } else {
      const base = (female ? 420 : 210) + hash % 90;
      for (let i = 0; i < Math.min(22, words / 4); i++) this.audio.tone(base + Math.random() * 130, .06, 'square', .05 * this.vol, i * .085);
      this.until = performance.now() + Math.min(2000, words * 22);
    }
  }
  finish() { this.until = 0; this.who = null; if (this.queue) { const q = this.queue; this.queue = null; this.say(...q); } }
  update() { if (this.until && !this.busy) this.finish(); }
}
