// All sound is synthesised with WebAudio, so there are no asset files.
export class Sound {
  constructor() { this.ctx = null; this.sfxVol = .6; this.musicVol = .25; this.beat = 0; this.next = 0; }
  unlock() {
    if (!this.ctx) { const A = window.AudioContext || window.webkitAudioContext; if (A) this.ctx = new A(); }
    this.ctx?.resume?.();
  }
  tone(freq, dur, type = 'sine', vol = .2, when = 0, slide = 0) {
    const c = this.ctx; if (!c || vol <= 0) return;
    const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur);
  }
  sfx(name) {
    const v = this.sfxVol * .35, T = (...a) => this.tone(...a);
    if (name === 'ding') { T(988, .5, 'sine', v); T(1319, .7, 'sine', v, .12); }
    if (name === 'click') T(600, .07, 'square', v * .4);
    if (name === 'jump') T(260, .18, 'triangle', v, 0, 520);
    if (name === 'step') T(90 + Math.random() * 30, .05, 'triangle', v * .5);
    if (name === 'good') { T(660, .12, 'triangle', v); T(880, .2, 'triangle', v, .1); }
    if (name === 'bad') T(220, .4, 'sawtooth', v * .6, 0, 90);
    if (name === 'alert') { T(740, .14, 'square', v * .5); T(740, .14, 'square', v * .5, .2); }
    if (name === 'bump') T(140, .15, 'square', v, 0, 70);
    if (name === 'win') [523, 659, 784, 1047].forEach((f, i) => T(f, .3, 'triangle', v, i * .13));
    if (name === 'horn') { T(330, .5, 'sawtooth', v); T(415, .5, 'sawtooth', v); }
    if (name === 'liftgo') { T(70, 1.4, 'sine', v * 1.4, 0, 55); T(140, .5, 'triangle', v * .3, .05, 110); }
  }
  // small looping office groove; gets busier with the Kalesh meter
  music(kalesh) {
    const c = this.ctx; if (!c || this.musicVol <= 0 || c.state !== 'running') return;
    if (c.currentTime < this.next - .1) return;
    const step = kalesh > 60 ? .2 : .27, i = this.beat++ % 16, v = this.musicVol * .12;
    const bass = [110, 0, 110, 0, 131, 0, 98, 0, 87, 0, 87, 0, 98, 0, 123, 0][i];
    if (bass) this.tone(bass, .24, 'triangle', v * 2);
    if (i % 4 === 2) this.tone(5200, .03, 'square', v * .25);
    if ([0, 3, 6, 11].includes(i)) this.tone([440, 523, 392, 494][(this.beat >> 4) % 4], .18, 'sine', v);
    this.next = Math.max(c.currentTime, this.next) + step;
  }
}
