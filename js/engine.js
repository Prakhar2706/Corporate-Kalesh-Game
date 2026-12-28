// Small WebGL2 renderer: batched static world, node-tree characters, one shadow map, sign textures.
export const M4 = {
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  // translate * rotY * rotX * rotZ * scale
  trs(p, r, s) {
    const cx = Math.cos(r[0]), sx = Math.sin(r[0]), cy = Math.cos(r[1]), sy = Math.sin(r[1]), cz = Math.cos(r[2]), sz = Math.sin(r[2]);
    return new Float32Array([
      (cy * cz + sy * sx * sz) * s[0], cx * sz * s[0], (-sy * cz + cy * sx * sz) * s[0], 0,
      (-cy * sz + sy * sx * cz) * s[1], cx * cz * s[1], (sy * sz + cy * sx * cz) * s[1], 0,
      sy * cx * s[2], -sx * s[2], cy * cx * s[2], 0,
      p[0], p[1], p[2], 1]);
  },
  persp(fov, asp, n, f) {
    const t = 1 / Math.tan(fov / 2);
    return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
  },
  ortho(h, n, f) {
    return new Float32Array([1 / h, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
  },
  look(e, t) {
    let zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2];
    let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    let xx = zz, xz = -zx; l = Math.hypot(xx, xz) || 1; xx /= l; xz /= l;
    const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
    return new Float32Array([xx, yx, zx, 0, 0, yy, zy, 0, xz, yz, zz, 0,
      -(xx * e[0] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
  }
};

export function rgb(h) { return [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]; }

function boxGeo() {
  const v = [];
  const faces = [[[1,0,0],[0,0,-1],[0,1,0]], [[-1,0,0],[0,0,1],[0,1,0]], [[0,1,0],[1,0,0],[0,0,-1]],
    [[0,-1,0],[1,0,0],[0,0,1]], [[0,0,1],[1,0,0],[0,1,0]], [[0,0,-1],[-1,0,0],[0,1,0]]];
  for (const [n, u, w] of faces)
    for (const [a, b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])
      v.push(...[0,1,2].map(i => (n[i] + u[i] * a + w[i] * b) / 2), ...n);
  return v;
}
function sphereGeo(seg = 14, ring = 10, top = Math.PI) {
  const v = [];
  const pt = (i, j) => {
    const th = j / ring * top, ph = i / seg * Math.PI * 2;
    const n = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
    return [n[0] / 2, n[1] / 2, n[2] / 2, ...n];
  };
  for (let j = 0; j < ring; j++) for (let i = 0; i < seg; i++) {
    v.push(...pt(i, j), ...pt(i + 1, j + 1), ...pt(i, j + 1), ...pt(i, j), ...pt(i + 1, j), ...pt(i + 1, j + 1));
  }
  return v;
}
function cylGeo(rt = .5, rb = .5, seg = 14) {
  const v = [];
  for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2;
    const p = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r, Math.cos(t), (rb - rt), Math.sin(t)];
    v.push(...p(a, rb, -.5), ...p(b, rt, .5), ...p(b, rb, -.5), ...p(a, rb, -.5), ...p(a, rt, .5), ...p(b, rt, .5));
    for (const [r, y, ny, A, B] of [[rt, .5, 1, b, a], [rb, -.5, -1, a, b]])
      v.push(0, y, 0, 0, ny, 0, Math.cos(A) * r, y, Math.sin(A) * r, 0, ny, 0, Math.cos(B) * r, y, Math.sin(B) * r, 0, ny, 0);
  }
  return v;
}
// surface of revolution from [radius, height] pairs; gives soft torsos and tapered limbs
function latheGeo(profile, seg = 16) {
  const v = [];
  const pt = (i, j) => {
    const [r, y] = profile[j], a = profile[Math.max(0, j - 1)], b = profile[Math.min(profile.length - 1, j + 1)];
    const ny = -(b[0] - a[0]) / ((b[1] - a[1]) || 1e-3), ph = i / seg * Math.PI * 2, l = Math.hypot(1, ny);
    return [Math.cos(ph) * r, y, Math.sin(ph) * r, Math.cos(ph) / l, ny / l, Math.sin(ph) / l];
  };
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++)
    v.push(...pt(i, j), ...pt(i + 1, j + 1), ...pt(i, j + 1), ...pt(i, j), ...pt(i + 1, j), ...pt(i + 1, j + 1));
  return v;
}
export const GEO = {
  torso: latheGeo([[0, -.5], [.36, -.49], [.39, -.3], [.37, -.12], [.43, .1], [.5, .28], [.47, .4], [.3, .47], [0, .5]]),
  limb: latheGeo([[0, -.5], [.33, -.49], [.39, -.45], [.41, -.1], [.49, .22], [.5, .42], [.4, .48], [0, .5]], 12),
  cap: latheGeo([[.5, -.04], [.5, .06], [.47, .22], [.39, .37], [.25, .46], [0, .5]], 18),
  skirt: latheGeo([[0, -.47], [.5, -.5], [.48, -.3], [.39, .2], [.33, .5], [0, .5]], 16),
  skull: latheGeo([[0, -.5], [.2, -.48], [.34, -.38], [.43, -.2], [.49, .05], [.5, .2], [.44, .36], [.29, .46], [0, .5]], 18),
  box: boxGeo(), sphere: sphereGeo(), dome: sphereGeo(14, 6, Math.PI * .52), cyl: cylGeo(), cone: cylGeo(.04, .5) };

export class Node {
  constructor(geo = null, color = 0xffffff, p = [0,0,0], s = [1,1,1]) {
    this.geo = geo; this.color = rgb(color); this.p = [...p]; this.r = [0,0,0]; this.s = [...s];
    this.children = []; this.visible = true; this.glow = 0; this.lod = false; this.vc = false;
  }
  add(...c) { this.children.push(...c); return c[0]; }
  part(geo, color, p, s) { return this.add(new Node(geo, color, p, s)); }
}

// Collects static shapes into one buffer so a whole floor is one or two draw calls.
export class Batch {
  constructor() { this.data = []; }
  add(geo, color, p, s, ry = 0, rz = 0, rx = 0) {
    const m = M4.trs(p, [rx, ry, rz], s), g = GEO[geo], c = rgb(color), n = M4.trs([0,0,0], [rx, ry, rz], s.map(v => 1 / (v || 1)));
    for (let i = 0; i < g.length; i += 6) {
      const x = g[i], y = g[i+1], z = g[i+2], a = g[i+3], b = g[i+4], d = g[i+5];
      this.data.push(
        m[0]*x + m[4]*y + m[8]*z + m[12], m[1]*x + m[5]*y + m[9]*z + m[13], m[2]*x + m[6]*y + m[10]*z + m[14],
        n[0]*a + n[4]*b + n[8]*d, n[1]*a + n[5]*b + n[9]*d, n[2]*a + n[6]*b + n[10]*d, c[0], c[1], c[2]);
    }
  }
}

const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC;
uniform mat4 uVP,uM,uL; out vec3 vN,vC,vW; out vec4 vL;
void main(){ vec4 w=uM*vec4(aP,1.); vW=w.xyz; mat3 K=mat3(uM); vN=K*(aN/vec3(dot(K[0],K[0]),dot(K[1],K[1]),dot(K[2],K[2]))); vC=aC; vL=uL*w; gl_Position=uVP*w; }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vN,vC,vW; in vec4 vL; out vec4 o;
uniform vec3 uTint,uEye,uSky,uSun; uniform float uVC,uAlpha,uGlow,uShadowOn; uniform sampler2DShadow uShadow;
void main(){
  vec3 base=mix(uTint,vC,uVC), n=normalize(vN);
  vec3 ld=normalize(vec3(-.45,.8,.38));
  float d=max(dot(n,ld),0.), toon=smoothstep(.02,.12,d)*.55+d*.45;
  float sh=1.; vec3 q=vL.xyz/vL.w*.5+.5;
  if(uShadowOn>.5 && q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&q.z<1.){
    sh=0.; for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) sh+=texture(uShadow,vec3(q.xy+vec2(i,j)/1600.,q.z-.0025));
    sh/=9.; }
  vec3 amb=mix(vec3(.38,.34,.36),vec3(.58,.62,.70),n.y*.5+.5);
  if(uVC<.5){ toon=clamp((dot(n,ld)+.35)/1.35,0.,1.); }
  vec3 col=base*(amb+uSun*toon*sh*.6)+base*uGlow;
  if(uVC<.5){ col+=vec3(.16,.17,.2)*pow(1.-max(dot(n,normalize(uEye-vW)),0.),3.);
    col+=uSun*pow(max(dot(reflect(-ld,n),normalize(uEye-vW)),0.),28.)*.1*sh; }
  float f=smoothstep(45.,95.,distance(uEye,vW));
  o=vec4(mix(col,uSky,f),uAlpha);
}`;
const DVS = `#version 300 es
layout(location=0) in vec3 aP; uniform mat4 uL,uM; void main(){ gl_Position=uL*uM*vec4(aP,1.); }`;
const DFS = `#version 300 es
precision highp float; void main(){}`;
const TVS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec2 aU; uniform mat4 uVP; out vec2 vU; void main(){ vU=aU; gl_Position=uVP*vec4(aP,1.); }`;
const TFS = `#version 300 es
precision highp float; in vec2 vU; uniform sampler2D uT; out vec4 o; void main(){ o=texture(uT,vU); if(o.a<.5) discard; }`;

export class Renderer {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: true });
    if (!gl) throw new Error('WebGL2 is not available in this browser.');
    this.gl = gl; this.canvas = canvas; this.shadows = true; this.sky = rgb(0xa9d4ee); this.sun = [1.0, .93, .82];
    this.main = this.program(VS, FS); this.depth = this.program(DVS, DFS); this.tex = this.program(TVS, TFS);
    this.meshes = {};
    for (const k in GEO) {
      const d = [];
      for (let i = 0; i < GEO[k].length; i += 6) d.push(...GEO[k].slice(i, i + 6), 1, 1, 1);
      this.meshes[k] = this.upload(d);
    }
    this.size = 2048;
    this.shadowTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.size, this.size);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadowTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.DEPTH_TEST);
    this.identity = M4.trs([0,0,0], [0,0,0], [1,1,1]);
  }
  program(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n);
    }
    return { p, u };
  }
  upload(data, layout = [3, 3, 3]) {
    const gl = this.gl, vao = gl.createVertexArray(), b = gl.createBuffer(), stride = layout.reduce((a, c) => a + c, 0);
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    let off = 0;
    layout.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4); off += n; });
    gl.bindVertexArray(null);
    return { vao, count: data.length / stride };
  }
  // A flat sign in the world, facing +z after rotating by ry.
  sign(text, x, y, z, w, h, ry = 0, bg = '#fff6df', fg = '#1d2b45') {
    const gl = this.gl, c = document.createElement('canvas'); c.width = 512; c.height = Math.max(64, Math.round(512 * h / w));
    const q = c.getContext('2d');
    q.fillStyle = bg; q.beginPath(); q.roundRect(3, 3, c.width - 6, c.height - 6, 18); q.fill();
    q.strokeStyle = fg; q.lineWidth = 8; q.stroke();
    const lines = text.split('\n'); let fs = Math.min(c.height / (lines.length + .7), 64);
    q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = fg;
    do { q.font = `900 ${fs}px system-ui,Arial`; fs -= 2; } while (lines.some(l => q.measureText(l).width > c.width - 40) && fs > 12);
    lines.forEach((l, i) => q.fillText(l, c.width / 2, c.height * (i + 1) / (lines.length + 1)));
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    const dx = Math.cos(ry) * w / 2, dz = -Math.sin(ry) * w / 2;
    const v = (s, t2) => [x + dx * s, y + h / 2 * t2, z + dz * s, (s + 1) / 2, (1 - t2) / 2];
    const mesh = this.upload([...v(-1,-1), ...v(1,-1), ...v(1,1), ...v(-1,-1), ...v(1,1), ...v(-1,1)], [3, 2]);
    return { mesh, t };
  }
  resize() {
    const r = Math.min(devicePixelRatio || 1, this.maxRatio || 1.5), w = Math.round(innerWidth * r), h = Math.round(innerHeight * r);
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
  }
  collect(node, parent, out) {
    if (!node.visible || (node.lod && this.far)) return;
    const m = M4.mul(parent, M4.trs(node.p, node.r, node.s));
    if (node.geo) out.push([node, m]);
    for (const c of node.children) this.collect(c, m, out);
  }
  render(floor, nodes, eye, target, focus) {
    const gl = this.gl; this.resize();
    const list = [];
    for (const n of nodes) { this.far = Math.hypot(n.p[0] - eye[0], n.p[2] - eye[2]) > 11; this.collect(n, this.identity, list); }
    this.drawCalls = list.length;
    const light = M4.mul(M4.ortho(22, 1, 80), M4.look([focus[0] - 16, 30, focus[2] + 13.5], [focus[0], 0, focus[2]]));
    const draw = (mesh, prog, model) => { gl.uniformMatrix4fv(prog.u.uM, false, model); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); };
    if (this.shadows) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.size, this.size); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.depth.p); gl.uniformMatrix4fv(this.depth.u.uL, false, light);
      draw(floor.solid, this.depth, this.identity);
      for (const [n, m] of list) if (n.s[0] > .12 || n.s[1] > .2) draw(this.meshes[n.geo], this.depth, m);  // tiny parts cast no visible shadow
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(...this.sky, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.vp = M4.mul(M4.persp(this.canvas.width < this.canvas.height ? 1.18 : .95, this.canvas.width / this.canvas.height, .1, 160), M4.look(eye, target));
    const P = this.main; gl.useProgram(P.p);
    gl.uniformMatrix4fv(P.u.uVP, false, this.vp); gl.uniformMatrix4fv(P.u.uL, false, light);
    gl.uniform3fv(P.u.uEye, eye); gl.uniform3fv(P.u.uSky, this.sky); gl.uniform3fv(P.u.uSun, this.sun);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.shadowTex); gl.uniform1i(P.u.uShadow, 1); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1f(P.u.uShadowOn, this.shadows ? 1 : 0);
    gl.uniform1f(P.u.uVC, 1); gl.uniform1f(P.u.uAlpha, 1); gl.uniform1f(P.u.uGlow, 0);
    draw(floor.solid, P, this.identity);
    gl.uniform1f(P.u.uVC, 0);
    for (const [n, m] of list) { gl.uniform1f(P.u.uVC, n.vc ? 1 : 0); gl.uniform3fv(P.u.uTint, n.color); gl.uniform1f(P.u.uGlow, n.glow); draw(this.meshes[n.geo], P, m); }
    gl.uniform1f(P.u.uVC, 0);
    gl.enable(gl.CULL_FACE); gl.useProgram(this.tex.p); gl.uniformMatrix4fv(this.tex.u.uVP, false, this.vp);
    for (const s of floor.signs) { gl.bindTexture(gl.TEXTURE_2D, s.t); gl.bindVertexArray(s.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, 6); }
    gl.disable(gl.CULL_FACE);
    if (floor.glass) {
      gl.useProgram(P.p); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.uniform1f(P.u.uVC, 1); gl.uniform1f(P.u.uAlpha, .24); gl.uniform1f(P.u.uGlow, .15);
      draw(floor.glass, P, this.identity);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
  }
  // World point to CSS pixel position, or null when behind the camera.
  project(x, y, z) {
    const m = this.vp; if (!m) return null;
    const w = m[3]*x + m[7]*y + m[11]*z + m[15];
    if (w <= .1) return null;
    return [((m[0]*x + m[4]*y + m[8]*z + m[12]) / w * .5 + .5) * innerWidth, (.5 - (m[1]*x + m[5]*y + m[9]*z + m[13]) / w * .5) * innerHeight];
  }
}
