// Jointed cartoon people built from primitives, with faces and procedural animation.
import { Node } from './engine.js';

const shade = (c, k) => (Math.min(255, (c >> 16 & 255) * k) << 16) | (Math.min(255, (c >> 8 & 255) * k) << 8) | Math.min(255, (c & 255) * k);
const FEMININE = ['long', 'bun', 'pony'];

export function makeCharacter(look) {
  const { skin = 0xc68a66, hair = 0x241c1a, shirt = 0x3f7fc0, pants = 0x2c3448, style = 'short', h = 1, w = 1,
    glasses = false, beard = false, tie = 0, skirt = false, dupatta = 0 } = look;
  const fem = skirt || FEMININE.includes(style);
  const root = new Node(), body = root.add(new Node()); body.s = [h, h, h];
  const small = (parent, geo, color, p, s) => { const n = parent.part(geo, color, p, s); n.lod = true; return n; };
  const hips = body.add(new Node(null, 0, [0, .98, 0]));
  hips.part('sphere', pants, [0, -.01, 0], [(fem ? .4 : .37) * w, .24, .26 * w]);
  const torso = hips.add(new Node(null, 0, [0, .02, 0]));
  torso.part('torso', shirt, [0, .3, 0], [(fem ? .42 : .47) * w, .64, .27 * w]);
  if (fem) torso.part('sphere', shirt, [0, .37, .045], [.31 * w, .2, .2 * w]);
  torso.part('cyl', shade(pants, .6), [0, .035, 0], [.352 * w, .05, .215 * w]);   // belt
  small(torso, 'box', 0xd9c27a, [0, .035, .11 * w], [.055, .042, .015]);
  if (tie) { torso.part('box', 0xf7f7f2, [0, .52, .122 * w], [.11, .16, .02]); torso.part('box', tie, [0, .37, .138 * w], [.05, .34, .018]); }
  else { small(torso, 'box', shade(shirt, .75), [0, .36, .136 * w], [.012, .38, .008]); for (let i = 0; i < 3; i++) small(torso, 'sphere', 0xf2f2ee, [0, .46 - i * .12, .14 * w], [.02, .02, .012]); }
  for (const s of [-1, 1]) { const c = torso.part('box', shade(shirt, 1.18), [s * .055, .59, .1 * w], [.085, .055, .045]); c.r[2] = s * -.5; }
  if (dupatta) { const d = torso.part('limb', dupatta, [0, .34, .14 * w], [.085, .72, .035]); d.r[2] = .62; torso.part('limb', dupatta, [-.19 * w, .34, .09], [.09, .55, .05]); }
  else { small(torso, 'box', 0x2b3040, [.07 * w, .45, .139 * w], [.012, .2, .008]); small(torso, 'box', 0xfff6df, [.07 * w, .31, .142 * w], [.07, .095, .012]); }
  if (skirt) hips.part('skirt', shade(shirt, .8), [0, -.2, 0], [.47 * w, .43, .37 * w]);
  torso.part('cyl', skin, [0, .69, 0], [.12, .17, .115]);

  // head: smaller than before for adult proportions (about six heads tall)
  const head = torso.add(new Node(null, 0, [0, .86, 0])); head.s = [.8, .8, .8];
  head.part('skull', skin, [0, 0, 0], [.37, .45, .38]);
  for (const s of [-1, 1]) { head.part('sphere', skin, [s * .186, -.015, -.005], [.045, .105, .065]); small(head, 'sphere', shade(skin, .8), [s * .2, -.015, .005], [.015, .055, .03]); }
  const nose = head.part('limb', shade(skin, .96), [0, -.03, .187], [.046, .11, .05]); nose.r[0] = -.22;
  small(head, 'sphere', shade(skin, .94), [0, -.072, .192], [.066, .042, .045]);
  const eyes = [], brows = [];
  for (const s of [-1, 1]) {
    const eye = head.add(new Node(null, 0, [s * .074, .022, .166]));
    eye.part('sphere', 0xf4f1ee, [0, 0, 0], [.062, .036, .03]);
    eye.part('sphere', 0x3a2416, [0, 0, .011], [.031, .032, .016]);
    small(eye, 'sphere', 0x0c0a0a, [0, 0, .017], [.016, .018, .008]);
    small(eye, 'sphere', 0xffffff, [.007, .007, .021], [.008, .008, .005]);
    small(eye, 'sphere', fem ? 0x1a1210 : shade(skin, .72), [0, .019, .008], [.068, .012, .028]);   // lid and lashes
    eyes.push(eye);
    brows.push(head.part('box', shade(hair, 1.1), [s * .076, .072, .186], [.07, fem ? .011 : .017, .016]));
    if (fem) small(head, 'sphere', shade(skin, 1.04), [s * .105, -.055, .14], [.06, .035, .02]);
  }
  const mouth = head.part('sphere', 0x5e2228, [0, -.122, .17], [.085, .018, .02]);
  small(head, 'sphere', fem ? 0xa8565c : shade(skin, .82), [0, -.111, .17], [.07, .012, .02]);
  small(head, 'sphere', fem ? 0xb0616a : shade(skin, .9), [0, -.136, .167], [.062, .015, .02]);
  if (beard) {
    head.part('sphere', hair, [0, -.165, .09], [.27, .15, .22]); head.part('sphere', hair, [0, -.098, .178], [.12, .025, .03]);
    for (const s of [-1, 1]) head.part('sphere', hair, [s * .145, -.085, .07], [.07, .17, .13]);
    mouth.p[2] = .2;
  }
  if (glasses) {
    for (const s of [-1, 1]) for (const [x, y, sx, sy] of [[0, .032, .098, .01], [0, -.032, .098, .01], [-.049, 0, .01, .07], [.049, 0, .01, .07]])
      head.part('box', 0x1c1d24, [s * .075 + x, .022 + y, .203], [sx, sy, .008]);
    head.part('box', 0x1c1d24, [0, .035, .203], [.05, .01, .008]);
    for (const s of [-1, 1]) small(head, 'box', 0x1c1d24, [s * .156, .03, .11], [.008, .01, .19]);
  }
  if (style !== 'bald' && style !== 'turban') {
    const cap = head.part('cap', hair, [0, .052, -.01], [.404, .385, .43]); cap.r[0] = -.34;
    head.part('sphere', hair, [0, .035, -.062], [.39, .37, .3]);
    const fringe = head.part('sphere', hair, [.035, .175, .11], [.27, .1, .16]); fringe.r[2] = -.18;
  }
  if (style === 'short') { head.part('sphere', hair, [-.02, .215, .03], [.3, .11, .28]); for (const s of [-1, 1]) head.part('sphere', hair, [s * .17, .07, -.01], [.055, .16, .17]); }
  if (style === 'bun') { head.part('sphere', hair, [0, .1, -.23], [.19, .18, .17]); for (const s of [-1, 1]) head.part('limb', hair, [s * .175, .02, .04], [.06, .24, .11]); }
  if (style === 'long') { head.part('torso', hair, [0, -.14, -.13], [.4, .48, .17]); for (const s of [-1, 1]) { head.part('limb', hair, [s * .185, -.1, .015], [.095, .4, .15]); } }
  if (style === 'pony') { head.part('sphere', hair, [0, .1, -.21], [.12, .12, .12]); const p = head.part('limb', hair, [0, -.1, -.27], [.13, .38, .11]); p.r[0] = .35; }
  if (style === 'spiky') for (let i = 0; i < 9; i++) { const c = head.part('cone', hair, [(i % 5 - 2) * .065, .23 - Math.abs(i % 5 - 2) * .018, i < 5 ? .07 : -.04], [.085, .12, .085]); c.r[2] = -(i % 5 - 2) * .25; c.r[0] = .3; }
  if (style === 'curly') for (let i = 0; i < 18; i++) head.part('sphere', hair, [Math.cos(i * 2.4) * .165, .12 + (i % 4) * .042, Math.sin(i * 2.4) * .15 - .045], [.125, .125, .125]);
  if (style === 'turban') {
    const c = look.turban || 0xe07a3f;
    head.part('sphere', c, [0, .15, -.02], [.43, .24, .42]); head.part('sphere', shade(c, 1.12), [0, .235, .02], [.3, .17, .32]);
    const f = head.part('sphere', shade(c, .88), [.03, .13, .12], [.34, .07, .16]); f.r[2] = .25;
  }

  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const a = torso.add(new Node(null, 0, [s * (fem ? .198 : .222) * w, .505, 0]));
    a.part('sphere', shirt, [-s * .012, -.012, 0], [.118 * w, .11, .122 * w]);
    a.part('limb', shirt, [s * .008, -.15, 0], [.115 * w, .34, .115 * w]);
    const f = a.add(new Node(null, 0, [s * .012, -.3, 0]));
    f.part('sphere', skin, [0, 0, 0], [.08, .085, .08]);
    f.part('limb', skin, [0, -.13, 0], [.088, .3, .088]);
    f.part('sphere', skin, [0, -.31, .004], [.062, .11, .088]);           // palm
    small(f, 'limb', skin, [-s * .038, -.3, .035], [.028, .075, .028]);   // thumb
    small(f, 'sphere', skin, [0, -.362, .006], [.056, .06, .08]);         // fingers
    if (s < 0) small(f, 'cyl', 0x1d1f27, [0, -.245, 0], [.084, .035, .084]);   // watch
    arms.push([a, f, s]);
    const l = hips.add(new Node(null, 0, [s * .105 * w, -.05, 0]));
    l.part('limb', pants, [0, -.21, 0], [.19 * w, .5, .2 * w]);
    const k = l.add(new Node(null, 0, [0, -.44, 0]));
    k.part('sphere', skirt ? skin : pants, [0, 0, 0], [.115, .12, .12]);
    k.part('limb', skirt ? skin : pants, [0, -.2, 0], [.135, .45, .145]);
    k.part('sphere', fem ? shade(shirt, .45) : 0x241a16, [0, -.43, .05], [.135, .1, .27]);
    small(k, 'box', 0x0f0d0c, [0, -.475, .05], [.125, .025, .25]);
    legs.push([l, k]);
  }
  return { root, body, hips, torso, head, eyes, brows, mouth, arms, legs, t: Math.random() * 10, walk: 0, speak: 0, gest: 0, saccT: 0, gaze: [0, 0] };
}

const lerp = (a, b, k) => a + (b - a) * k;
const moving = p => p === 'walk' || p === 'run';

// pose: idle walk run jump sit type talk argue angry laugh panic carry surprised wave
export function animate(c, dt, pose, speed = 0, mood = '') {
  c.t += dt;
  const t = c.t, k = 1 - Math.exp(-14 * dt);
  c.walk += dt * (2.6 + speed * 1.55);
  let hipY = .98, lean = 0, headX = 0, headY = 0, headZ = 0, bodyY = 0;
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
    if (pose === 'sittalk') { c.gest = lerp(c.gest, c.speak > .04 ? 1 : 0, Math.min(1, dt * 4)); E[1] = -.8 - c.gest * (.6 + Math.sin(t * 4) * .35); headY = 0; }
  } else if (pose === 'talk') {
    // gesture while the voice is actually playing; listen (small nods) while the other person talks
    c.gest = lerp(c.gest, c.speak > .04 ? 1 : 0, Math.min(1, dt * 4));
    const g = c.gest, e = .35 + c.speak;
    A[1] = [-.2 - g * (.35 + Math.sin(t * 2.7) * .25 * e), 0, -.08 - g * .1]; E[1] = -.25 - g * (.95 + Math.sin(t * 4.1) * .4 * e);
    A[0] = [-g * (.15 + Math.sin(t * 2.1 + 1) * .15 * e), 0, .08 + g * .08]; E[0] = -.2 - g * .4;
    headX = g ? Math.sin(t * 3) * .05 * e : Math.max(0, Math.sin(t * 2.2)) * .07; headZ = (1 - g) * .06;
    bodyY = Math.sin(t * 1.9) * .006;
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
  } else if (pose === 'phone') {
    A[1] = [-.35, 0, -.15]; E[1] = -2.55; headZ = -.12; headY = Math.sin(t * .7) * .15; A[0][0] = Math.sin(t * .9) * .04;
  } else {
    // breathing, a slow weight shift and unhurried glances
    bodyY = Math.sin(t * 1.9) * .007; headY = Math.sin(t * .43) * .3 * Math.sin(t * .17 + 1); headX = Math.sin(t * .31) * .05;
    A[0][0] = Math.sin(t * .9) * .045; A[1][0] = -A[0][0]; E[0] = E[1] = -.2;
  }
  if (mood === 'angry') { brow = .45; browY = .125; }
  if (mood === 'happy' && mh < .06) { mw = .2; mh = .06; }
  if (mood === 'sad') { brow = -.35; headZ = .08; }
  if (Math.sin(t * 1.1) > .985 || (c.blinkT > t && c.blinkT - t < .12)) eye = .1;
  // eyes: small saccades between points of interest, with a blink now and then on a gaze shift
  if (t > c.saccT) {
    c.saccT = t + .5 + Math.random() * 1.8; const talk = pose === 'talk' || pose === 'sittalk';
    c.gaze = [(Math.random() - .5) * (talk ? .1 : .3), (Math.random() - .5) * (talk ? .18 : .5)];
    if (Math.random() < .2) c.blinkT = t + .12;
  }
  c.eyes.forEach(e => { e.r[0] = lerp(e.r[0], c.gaze[0], k); e.r[1] = lerp(e.r[1], c.gaze[1], k); });
  // mouth and brows follow the loudness of the real voice
  if (c.speak > .01) { mh = Math.max(mh, .025 + c.speak * .12); mw = .13 + c.speak * .04; browY += c.speak * .035; }
  c.hips.p[1] = lerp(c.hips.p[1], hipY + bodyY, k);
  c.torso.r[0] = lerp(c.torso.r[0], lean, k);
  c.torso.r[1] = moving(pose) ? Math.sin(c.walk) * .09 : 0;
  c.torso.r[2] = lerp(c.torso.r[2], pose === 'idle' ? Math.sin(t * .55) * .025 : 0, k);
  c.head.r = [lerp(c.head.r[0], headX, k), lerp(c.head.r[1], headY, k), lerp(c.head.r[2], headZ, k)];
  c.arms.forEach(([a, f], i) => { for (let j = 0; j < 3; j++) a.r[j] = lerp(a.r[j], A[i][j], k); f.r[0] = lerp(f.r[0], E[i], k); });
  c.legs.forEach(([l, s], i) => { l.r[0] = lerp(l.r[0], L[i], k); s.r[0] = lerp(s.r[0], K[i], k); });
  c.brows.forEach((b, i) => { b.r[2] = lerp(b.r[2], (i ? 1 : -1) * brow, k); b.p[1] = lerp(b.p[1], .072 + (browY - .15) * .55, k); });
  c.mouth.s = [mw * .6, mh * .55 + .004, .02];
  c.eyes.forEach(e => e.s[1] = eye);
}
