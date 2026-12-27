// Jointed cartoon people built from primitives, with faces and procedural animation.
import { Node } from './engine.js';

export function makeCharacter(look) {
  const { skin = 0xc68a66, hair = 0x241c1a, shirt = 0x3f7fc0, pants = 0x2c3448, style = 'short', h = 1, w = 1,
    glasses = false, beard = false, tie = 0, skirt = false, dupatta = 0 } = look;
  const root = new Node(), body = root.add(new Node()); body.s = [h, h, h];
  const hips = body.add(new Node(null, 0, [0, .86, 0]));
  hips.part('cyl', pants, [0, .02, 0], [.52 * w, .24, .34 * w]);
  const torso = hips.add(new Node(null, 0, [0, .1, 0]));
  torso.part('cyl', shirt, [0, .3, 0], [.56 * w, .6, .36 * w]);
  torso.part('sphere', shirt, [0, .58, 0], [.66 * w, .3, .38 * w]);
  if (tie) { torso.part('box', 0xffffff, [0, .56, .18 * w], [.18, .14, .03]); torso.part('box', tie, [0, .34, .19 * w], [.08, .38, .03]); }
  else { torso.part('box', 0x2b3040, [0, .48, .19 * w], [.03, .24, .02]); torso.part('box', 0xfff6df, [0, .3, .2 * w], [.13, .16, .03]); }
  if (skirt) hips.part('cone', shirt, [0, -.2, 0], [.8 * w, .55, .6 * w]);
  if (dupatta) { const d = torso.part('box', dupatta, [0, .33, .2 * w], [.13, .78, .03]); d.r[2] = .65; }
  torso.part('cyl', skin, [0, .72, 0], [.15, .14, .15]);
  const head = torso.add(new Node(null, 0, [0, 1.02, 0]));
  head.part('sphere', skin, [0, 0, 0], [.62, .64, .58]);
  for (const s of [-1, 1]) head.part('sphere', skin, [s * .31, -.02, 0], [.1, .15, .08]);
  head.part('sphere', skin, [0, -.05, .3], [.09, .1, .11]);
  const eyes = [], brows = [];
  for (const s of [-1, 1]) {
    const eye = head.add(new Node(null, 0, [s * .12, .04, .262]));
    eye.part('sphere', 0xffffff, [0, 0, 0], [.13, .15, .07]);
    eye.part('sphere', 0x1a1a22, [0, 0, .035], [.065, .085, .035]);
    eyes.push(eye);
    brows.push(head.part('box', hair, [s * .12, .15, .292], [.14, .032, .035]));
  }
  const mouth = head.part('sphere', 0x7a2e33, [0, -.16, .272], [.14, .035, .05]);
  if (beard) { head.part('sphere', hair, [0, -.21, .15], [.46, .24, .32]); mouth.p[2] = .315; }
  if (glasses) {
    for (const s of [-1, 1]) {
      for (const [x, y, sx, sy] of [[0, .085, .18, .022], [0, -.085, .18, .022], [-.09, 0, .022, .19], [.09, 0, .022, .19]])
        head.part('box', 0x23252e, [s * .125 + x, .04 + y, .315], [sx, sy, .022]);
    }
    head.part('box', 0x23252e, [0, .06, .315], [.07, .022, .022]);
  }
  if (style !== 'bald' && style !== 'turban') {
    const cap = head.part('dome', hair, [0, .03, -.02], [.67, .69, .64]); cap.r[0] = -.28;
  }
  if (style === 'short') head.part('sphere', hair, [.08, .28, .14], [.34, .13, .26]);
  if (style === 'bun') head.part('sphere', hair, [0, .25, -.27], [.28, .28, .28]);
  if (style === 'long') { head.part('box', hair, [0, -.17, -.21], [.56, .5, .16]); for (const s of [-1, 1]) head.part('sphere', hair, [s * .28, -.12, -.04], [.16, .46, .24]); }
  if (style === 'pony') { const p = head.part('sphere', hair, [0, -.06, -.38], [.18, .5, .18]); p.r[0] = .5; }
  if (style === 'spiky') for (let i = 0; i < 7; i++) { const c = head.part('cone', hair, [(i - 3) * .075, .34 - Math.abs(i - 3) * .025, .03], [.13, .22, .13]); c.r[2] = -(i - 3) * .2; }
  if (style === 'curly') for (let i = 0; i < 12; i++) head.part('sphere', hair, [Math.cos(i * 1.7) * .24, .2 + (i % 3) * .06, Math.sin(i * 1.7) * .2 - .05], [.21, .21, .21]);
  if (style === 'turban') { head.part('sphere', look.turban || 0xe07a3f, [0, .24, -.02], [.66, .38, .62]); head.part('sphere', look.turban || 0xe07a3f, [0, .36, .05], [.4, .24, .4]); }

  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const a = torso.add(new Node(null, 0, [s * .37 * w, .55, 0]));
    a.part('sphere', shirt, [0, 0, 0], [.19, .19, .19]);
    a.part('cyl', shirt, [0, -.16, 0], [.15, .34, .15]);
    const f = a.add(new Node(null, 0, [0, -.32, 0]));
    f.part('sphere', shirt, [0, 0, 0], [.14, .14, .14]);
    f.part('cyl', skin, [0, -.14, 0], [.11, .3, .11]);
    f.part('sphere', skin, [0, -.31, 0], [.14, .16, .13]);
    arms.push([a, f, s]);
    const l = hips.add(new Node(null, 0, [s * .14 * w, -.05, 0]));
    l.part('cyl', pants, [0, -.19, 0], [.22 * w, .42, .22 * w]);
    const k = l.add(new Node(null, 0, [0, -.4, 0]));
    k.part('sphere', pants, [0, 0, 0], [.19, .19, .19]);
    k.part('cyl', skirt ? skin : pants, [0, -.18, 0], [.17, .38, .17]);
    k.part('box', 0x1d1f27, [0, -.37, .08], [.2, .13, .36]);
    legs.push([l, k]);
  }
  return { root, body, hips, torso, head, eyes, brows, mouth, arms, legs, t: Math.random() * 10, walk: 0 };
}

const lerp = (a, b, k) => a + (b - a) * k;

// pose: idle walk run jump sit type talk argue angry laugh panic carry surprised wave
export function animate(c, dt, pose, speed = 0, mood = '') {
  c.t += dt;
  const t = c.t, k = 1 - Math.exp(-14 * dt);
  c.walk += dt * (2.6 + speed * 1.55);
  let hipY = .86, lean = 0, headX = 0, headY = 0, headZ = 0, bodyY = 0;
  const A = [[0, 0, .08], [0, 0, -.08]], E = [-.15, -.15], L = [0, 0], K = [0, 0];
  let brow = 0, browY = .15, mw = .14, mh = .035, eye = 1;
  const sitting = pose === 'sit' || pose === 'type' || pose === 'sittalk';
  if (pose === 'walk' || pose === 'run' || pose === 'carry') {
    const run = speed > 5, amp = run ? 1.0 : .6, s = Math.sin(c.walk);
    L[0] = -s * amp; L[1] = s * amp;
    K[0] = Math.max(0, Math.cos(c.walk)) * amp * 1.3; K[1] = Math.max(0, -Math.cos(c.walk)) * amp * 1.3;
    A[0][0] = s * amp; A[1][0] = -s * amp; E[0] = E[1] = run ? -1.3 : -.35;
    bodyY = Math.abs(Math.cos(c.walk)) * (run ? .09 : .045); lean = run ? .22 : .05;
    if (pose === 'carry') { A[0][0] = A[1][0] = -.55; E[0] = E[1] = -1.0; lean = 0; }
  } else if (pose === 'jump') {
    L[0] = -.7; L[1] = .2; K[0] = 1.2; K[1] = .7; A[0] = [-2.4, 0, -.5]; A[1] = [-2.4, 0, .5]; mw = .1; mh = .1;
  } else if (sitting) {
    hipY = .68; L[0] = L[1] = -1.55; K[0] = K[1] = 1.55;
    if (pose === 'type') { A[0] = [-.5, 0, .1]; A[1] = [-.5, 0, -.1]; E[0] = -1.1 + Math.sin(t * 13) * .09; E[1] = -1.1 + Math.cos(t * 11) * .09; headX = .12; }
    else { A[0][0] = A[1][0] = -.35; E[0] = E[1] = -.8; headY = Math.sin(t * .6) * .35; }
    if (pose === 'sittalk') { E[1] = -1.4 + Math.sin(t * 4) * .35; mh = .03 + Math.abs(Math.sin(t * 11)) * .09; }
  } else if (pose === 'talk') {
    A[1][0] = -.45 + Math.sin(t * 2.7) * .25; E[1] = -1.2 + Math.sin(t * 4.1) * .4; E[0] = -.4;
    headX = Math.sin(t * 3) * .07; mh = .03 + Math.abs(Math.sin(t * 11)) * .1;
  } else if (pose === 'argue' || pose === 'angry') {
    A[0] = [-1.1 + Math.sin(t * 8) * .6, 0, -.35]; A[1] = [-1.0 + Math.cos(t * 7) * .7, 0, .35]; E[0] = E[1] = -.9 + Math.sin(t * 9) * .4;
    lean = .14; headY = Math.sin(t * 9) * .18; brow = .45; browY = .125; mw = .17; mh = .05 + Math.abs(Math.sin(t * 13)) * .13;
  } else if (pose === 'laugh') {
    lean = -.18; headX = -.25 + Math.sin(t * 14) * .08; A[0] = A[1] = [-.6, 0, 0]; A[0] = [-.6, 0, .2]; A[1] = [-.6, 0, -.2]; E[0] = E[1] = -1.5;
    bodyY = Math.abs(Math.sin(t * 12)) * .05; mw = .2; mh = .13; eye = .15;
  } else if (pose === 'panic') {
    A[0] = [-2.9 + Math.sin(t * 15) * .4, 0, -.45]; A[1] = [-2.9 + Math.cos(t * 15) * .4, 0, .45];
    const s = Math.sin(c.walk); if (speed > .2) { L[0] = -s; L[1] = s; K[0] = K[1] = .7; }
    brow = -.4; browY = .19; mw = .14; mh = .16; headY = Math.sin(t * 10) * .3;
  } else if (pose === 'surprised') {
    A[0] = [-.5, 0, -.5]; A[1] = [-.5, 0, .5]; browY = .2; mw = .11; mh = .13; lean = -.08; eye = 1.3;
  } else if (pose === 'dance') {
    const s = Math.sin(t * 9); A[0] = [0, 0, -2.3 - s * .5]; A[1] = [0, 0, 2.3 - s * .5]; E[0] = E[1] = -.8 + s * .4;
    bodyY = Math.abs(s) * .12; headZ = s * .2; L[0] = Math.max(0, s) * -.5; L[1] = Math.max(0, -s) * -.5; K[0] = Math.max(0, s); K[1] = Math.max(0, -s); mw = .2; mh = .1;
  } else if (pose === 'wave') {
    A[1] = [0, 0, 2.5 + Math.sin(t * 8) * .35]; mw = .18; mh = .07;
  } else {
    bodyY = Math.sin(t * 2) * .012; headY = Math.sin(t * .7) * .35; A[0][0] = Math.sin(t * 1.3) * .05; A[1][0] = -A[0][0];
  }
  if (mood === 'angry') { brow = .45; browY = .125; }
  if (mood === 'happy' && mh < .06) { mw = .2; mh = .06; }
  if (mood === 'sad') { brow = -.35; headZ = .08; }
  if (Math.sin(t * 1.1) > .985) eye = .1;
  c.hips.p[1] = lerp(c.hips.p[1], hipY + bodyY, k);
  c.torso.r[0] = lerp(c.torso.r[0], lean, k);
  c.head.r = [lerp(c.head.r[0], headX, k), lerp(c.head.r[1], headY, k), lerp(c.head.r[2], headZ, k)];
  c.arms.forEach(([a, f], i) => { for (let j = 0; j < 3; j++) a.r[j] = lerp(a.r[j], A[i][j], k); f.r[0] = lerp(f.r[0], E[i], k); });
  c.legs.forEach(([l, s], i) => { l.r[0] = lerp(l.r[0], L[i], k); s.r[0] = lerp(s.r[0], K[i], k); });
  c.brows.forEach((b, i) => { b.r[2] = lerp(b.r[2], (i ? 1 : -1) * brow, k); b.p[1] = lerp(b.p[1], browY, k); });
  c.mouth.s = [mw, mh, .05];
  c.eyes.forEach(e => e.s[1] = eye);
}
