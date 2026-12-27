// Spoken dialogue using the browser's built-in speech voices. Falls back to cartoon babble.
const FEMALE = new Set(['priya', 'sneha', 'riya', 'neha', 'meera', 'kavita', 'nehahr', 'pooja', 'simran']);
const F = /female|heera|neerja|swara|kalpana|veena|lekha|zira|samantha|susan|karen|moira|tessa|hazel/i;
const M = /\bmale|ravi|prabhat|hemant|madhur|rishi|david|mark|george|daniel|alex|fred/i;

export class Voice {
  constructor(audio) {
    this.audio = audio; this.on = true; this.vol = 1; this.who = null; this.until = 0; this.queue = null;
    this.synth = window.speechSynthesis || null;
  }
  // must be called from a tap or click, or phones stay silent
  unlock() { if (this.synth) { this.synth.getVoices(); const u = new SpeechSynthesisUtterance(' '); u.volume = 0; this.synth.speak(u); } }
  get busy() { return performance.now() < this.until; }
  stop() { this.queue = null; this.who = null; this.until = 0; this.synth?.cancel(); }
  clean(t) {
    return t.replace(/\{\{FirstName\}\}/g, 'First Name').replace(/\*[^*]*\*/g, '').replace(/\(Phir se\)/g, '').replace(/₹\s?/g, 'rupees ')
      .replace(/[\p{Extended_Pictographic}✔✓◆●▲▼→_]/gu, ' ').replace(/[“”"]/g, '').trim();
  }
  pick(female) {
    const all = this.synth.getVoices();
    const ranked = ['en-IN', 'hi-IN', 'en'].map(l => all.filter(v => v.lang.replace('_', '-').startsWith(l))).find(a => a.length) || all;
    const match = ranked.filter(v => female ? F.test(v.name) : M.test(v.name) && !F.test(v.name));
    return { voice: match[0] || ranked[0] || null, matched: !!match.length };
  }
  // who: an NPC, 'you', or null for a narrator. queue: wait for the current line instead of cutting it.
  say(who, text, queue = false) {
    if (!this.on || this.vol <= 0) return;
    const line = this.clean(text); if (!line) return;
    if (queue && this.busy) { this.queue = [who, text]; return; }
    this.synth?.cancel(); this.queue = null;
    const id = who?.id || who || '', hash = [...String(id)].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7);
    const female = FEMALE.has(id), words = line.length;
    this.who = who; this.until = performance.now() + Math.min(12000, 500 + words * 75);
    if (this.synth && this.synth.getVoices().length) {
      const u = new SpeechSynthesisUtterance(line), { voice, matched } = this.pick(female);
      if (voice) { u.voice = voice; u.lang = voice.lang; }
      const jitter = (hash % 9 - 4) * .05;
      u.pitch = Math.max(.5, Math.min(1.8, (female ? (matched ? 1.1 : 1.45) : (matched ? .95 : .75)) + jitter));
      u.rate = 1.04 + (hash % 5) * .05; u.volume = this.vol;
      u.onend = () => { if (this.current === u) this.finish(); };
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
