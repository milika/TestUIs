// WebGL2 renderer adapted from Zoki's Lola Retro, MIT (LICENSE-lola.txt).
// https://github.com/zoran123456/lola-retro/blob/f18b4190d853ca2024430f0c57d03ef74c368bb6/web/lola-retro.html
// Image-only host. Retain the six original shader passes and filter design.
'use strict';
const $ = s => document.querySelector(s);
const canvas = $('#tv');
const gl = canvas.getContext('webgl2', { antialias:false, alpha:false, depth:false, stencil:false, premultipliedAlpha:false, powerPreference:'high-performance' });
if(!gl)throw Error('WebGL 2 is required. Enable hardware acceleration and reload.')
const frac = x => x - Math.floor(x);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// ===================================================================
// Console timing (NTSC / PAL)
// ===================================================================
const FSC = { ntsc: 3.579545, pal: 4.433619 };
const SYSTEMS = {
  snes: { name: 'SNES / NES', nominal: 256, pclk: { ntsc: 5.369318, pal: 5.320342 }, cpl: { ntsc: 227 + 1/3, pal: 284 + 1/6 }, lpf: { ntsc: 262, pal: 312 } },
  md40: { name: 'Mega Drive H40', nominal: 320, pclk: { ntsc: 6.711647, pal: 6.650428 }, cpl: { ntsc: 228, pal: 285 }, lpf: { ntsc: 262, pal: 313 } },
  md32: { name: 'Mega Drive H32', nominal: 256, pclk: { ntsc: 5.369318, pal: 5.320342 }, cpl: { ntsc: 228, pal: 285 }, lpf: { ntsc: 262, pal: 313 } },
  ps1:  { name: 'PlayStation', nominal: 320, pclk: { ntsc: 6.711647, pal: 6.652800 }, cpl: { ntsc: 227.5, pal: 283.75 }, lpf: { ntsc: 263, pal: 314 } },
  ps2:  { name: 'PlayStation 2', nominal: 640, pclk: { ntsc: 13.5, pal: 13.5 }, cpl: { ntsc: 227.5, pal: 283.75 }, lpf: { ntsc: 262.5, pal: 312.5 } },
  amiga: { name: 'Amiga', nominal: 320, pclk: { ntsc: 7.15909, pal: 7.09379 }, cpl: { ntsc: 227.5, pal: 283.75 }, lpf: { ntsc: 262.5, pal: 312.5 } },
  // Medium-res arcade (Sega Model 1/2: 496x384 progressive, 24 kHz)
  arcade24: { name: 'Arkada · 24 kHz', nominal: 496, scan: 'fill', pclk: { ntsc: 16.0, pal: 16.0 }, cpl: { ntsc: 227.5, pal: 283.75 }, lpf: { ntsc: 262.5, pal: 312.5 } },
  // VGA: 31.5 kHz, 200-line modes are scanned twice (400 lines at 70 Hz)
  vga:  { name: 'PC · VGA', nominal: 320, scan: 'vga', pclk: { ntsc: 12.5875, pal: 12.5875 }, cpl: { ntsc: 227.5, pal: 283.75 }, lpf: { ntsc: 262.5, pal: 312.5 } }
};

// ===================================================================
// GL helpers
// ===================================================================
let floatRT = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
function compile(type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(s); console.error(log + '\n' + src.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n')); throw new Error(log); }
  return s;
}
function program(vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, 'aPos'); gl.bindAttribLocation(p, 1, 'aUV'); gl.bindAttribLocation(p, 2, 'aCol');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  p.loc = {}; return p;
}
const L = (p, n) => (n in p.loc) ? p.loc[n] : (p.loc[n] = gl.getUniformLocation(p, n));
const u1 = (p, n, v) => gl.uniform1f(L(p, n), v);
const u2 = (p, n, a, b) => gl.uniform2f(L(p, n), a, b);
const u3 = (p, n, a) => gl.uniform3f(L(p, n), a[0], a[1], a[2]);
const u4 = (p, n, a, b, c, d) => gl.uniform4f(L(p, n), a, b, c, d);
const ui2 = (p, n, a, b) => gl.uniform2i(L(p, n), a, b);
const um4 = (p, n, m) => gl.uniformMatrix4fv(L(p, n), false, m);
const u1v = (p, n, a) => gl.uniform1fv(L(p, n), a);
function tex(p, n, unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(L(p, n), unit); }

function makeTarget(w, h, wantFloat) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  let isF = wantFloat && floatRT;
  const alloc = f => f ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null)
                       : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  alloc(isF);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  if (isF && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { floatRT = false; isF = false; alloc(false); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { tex: t, fb, w, h, isF };
}
function freeTarget(t) { if (!t) return; gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); if (t.rb) gl.deleteRenderbuffer(t.rb); }
function makeTexture(w, h, bytes, filter = gl.NEAREST, wrap = gl.CLAMP_TO_EDGE) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return t;
}

const quadVAO = gl.createVertexArray();
gl.bindVertexArray(quadVAO);
const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
gl.bindVertexArray(null);
function fullscreen(target) {
  if (target) { gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb); gl.viewport(0, 0, target.w, target.h); }
  else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); }
  gl.bindVertexArray(quadVAO); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// ===================================================================
// Shaders
// ===================================================================
const HDR = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
const VS = HDR + `in vec2 aPos; void main(){ gl_Position = vec4(aPos, 0., 1.); }`;
const COMMON = `
const float TAU = 6.28318530718;
float hash13(vec3 p3){ p3 = fract(p3 * .1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
`;
// Subcarrier phase model shared by encoder and decoder
const PHASE = `
uniform float uCPS, uLineFrac, uFramePhase, uFieldPhase, uPAL, uVSwitch, uStepSig;
float physLine(int y){ return uStepSig > 1.5 ? floor(float(y) * .5) : float(y); }
bool oddField(int y){ return uStepSig > 1.5 && (y & 1) == 1; }
float phaseAt(float n, int y){
  float fo = oddField(y) ? uFieldPhase : 0.;
  return TAU * fract(fract(uCPS * n) + fract(uLineFrac * physLine(y)) + fo + uFramePhase);
}
float vSign(int y){
  if (uPAL < .5) return 1.;
  float pl = physLine(y) + uVSwitch + (oddField(y) ? 1. : 0.);
  return mod(pl, 2.) < .5 ? 1. : -1.;
}
`;
const SRCPIX = `
uniform sampler2D uSrc; uniform ivec2 uSrcSize; uniform float uFlip; uniform float uSPP;
vec3 srcPix(float xs, int y){
  int x = int(floor(xs));
  if (x < 0 || x >= uSrcSize.x || y < 0 || y >= uSrcSize.y) return vec3(0.);
  int yy = uFlip > .5 ? uSrcSize.y - 1 - y : y;
  return texelFetch(uSrc, ivec2(x, yy), 0).rgb;
}
`;

// Pass 1: console encoder. RGB -> YUV, chroma band-limited and QAM-modulated onto the subcarrier.
const ENC_FS = HDR + COMMON + PHASE + SRCPIX + `
uniform float uChromaSigma, uMode, uNoise, uGhost, uGhostDelay, uSeed, uSigFloat;
out vec4 o;
vec2 enc(float n, int y){
  vec3 c = srcPix((n + .5) / uSPP, y);
  float Y = dot(c, vec3(.299, .587, .114));
  vec2 uv = vec2(0.); float ws = 0.;
  for (int k = -8; k <= 8; k++){
    float fk = float(k);
    float w = exp(-.5 * fk * fk / (uChromaSigma * uChromaSigma));
    vec3 cc = srcPix((n + fk + .5) / uSPP, y);
    float yy = dot(cc, vec3(.299, .587, .114));
    uv += w * vec2(.492 * (cc.b - yy), .877 * (cc.r - yy));
    ws += w;
  }
  uv /= ws;
  float ph = phaseAt(n, y);
  return vec2(Y, uv.x * sin(ph) + vSign(y) * uv.y * cos(ph));
}
void main(){
  int y = int(gl_FragCoord.y);
  float n = floor(gl_FragCoord.x);
  vec2 r;
  if (uMode < .5){            // RF: composite + echo + snow
    vec2 a = enc(n, y);
    float comp = a.x + a.y;
    vec2 g = enc(n - uGhostDelay, y);
    comp += uGhost * (g.x + g.y);
    comp += (hash13(vec3(n, float(y), uSeed)) - .5) * uNoise;
    comp += (hash13(vec3(floor(n / 7.), float(y), uSeed + 3.)) - .5) * uNoise * .8;
    comp += sin(float(y) * .045 + uSeed * .37) * uNoise * .12;
    r = vec2(comp, 0.);
  } else if (uMode < 1.5){    // composite
    vec2 a = enc(n, y); r = vec2(a.x + a.y, 0.);
  } else {                    // S-Video: luma and chroma on separate wires
    r = enc(n, y);
  }
  if (uSigFloat < .5) r = r * .4 + .3;
  o = vec4(r, 0., 1.);
}`;

// Pass 2: TV decoder. Luma notch/low-pass (or comb), synchronous chroma demodulation, PAL delay line, TV knobs.
const DEC_FS = HDR + COMMON + PHASE + SRCPIX + `
uniform sampler2D uSig; uniform ivec2 uSigSize;
uniform float uKY[41]; uniform float uKC[41];
uniform float uMode, uComb, uSigFloat, uRGBSigma;
uniform float uNotch, uKYfsc;
uniform float uTint, uSat, uBright, uContrast;
out vec4 o;
vec2 sig(int n, int y){
  if (n < 0 || n >= uSigSize.x || y < 0 || y >= uSigSize.y) return vec2(0.);
  vec2 v = texelFetch(uSig, ivec2(n, y), 0).rg;
  return uSigFloat > .5 ? v : (v - .3) / .4;
}
void main(){
  int n = int(gl_FragCoord.x), y = int(gl_FragCoord.y);
  int st = uStepSig > 1.5 ? 2 : 1;
  float Y = 0.; vec2 uv = vec2(0.);
  if (uMode > 2.5){           // RGB: no NTSC/PAL at all, only amplifier bandwidth
    float xs = (float(n) + .5) / uSPP;
    vec3 acc = vec3(0.); float ws = 0.;
    for (int k = -6; k <= 6; k++){ float fk = float(k); float w = exp(-.5 * fk * fk / (uRGBSigma * uRGBSigma)); acc += w * srcPix(xs + fk / uSPP, y); ws += w; }
    vec3 c = acc / ws;
    Y = dot(c, vec3(.299, .587, .114)); uv = vec2(.492 * (c.b - Y), .877 * (c.r - Y));
  } else {
    bool sv = uMode > 1.5;
    bool comb = uComb > .5 && !sv;
    vec2 uvp = vec2(0.);
    float vs = vSign(y), vsp = vSign(y - st);
    for (int k = 0; k < 41; k++){
      int nn = n + k - 20;
      vec2 s0 = sig(nn, y);
      float ph = phaseAt(float(nn), y) + uTint;
      vec2 car = vec2(2. * sin(ph), 2. * vs * cos(ph));
      if (sv){
        Y += uKY[k] * s0.x;
        uv += uKC[k] * s0.y * car;
      } else if (comb){
        float s1 = sig(nn, y - st).x;
        Y += uKY[k] * .5 * (s0.x + s1);
        uv += uKC[k] * .5 * (s0.x - s1) * car;
      } else {
        Y += uKY[k] * s0.x;
        uv += uKC[k] * s0.x * car;
      }
      if (uPAL > .5){
        vec2 sp = sig(nn, y - st);
        float php = phaseAt(float(nn), y - st) + uTint;
        uvp += uKC[k] * (sv ? sp.y : sp.x) * vec2(2. * sin(php), 2. * vsp * cos(php));
      }
    }
    if (!sv && !comb && uNotch > 0.){
      // Trap filter: take the chroma band back out of luma by re-modulating the decoded chroma
      float phn = phaseAt(float(n), y) + uTint;
      Y -= uNotch * uKYfsc * (uv.x * sin(phn) + vs * uv.y * cos(phn));
    }
    if (uPAL > .5) uv = .5 * (uv + uvp);
  }
  uv *= uSat * uContrast;
  Y = Y * uContrast + uBright;
  vec3 rgb = vec3(Y + 1.13983 * uv.y, Y - .39465 * uv.x - .58060 * uv.y, Y + 2.03211 * uv.x);
  o = vec4(clamp(rgb, 0., 1.), 1.);
}`;

// Halation: light scattered inside the thick glass
const GLOWH_FS = HDR + `
uniform sampler2D uDec; uniform vec2 uGSize; uniform float uGamma;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / uGSize;
  vec3 acc = vec3(0.); float ws = 0.;
  for (int k = -6; k <= 6; k++){
    float w = exp(-.5 * float(k * k) / 9.);
    vec2 p = uv + vec2(float(k) / uGSize.x, 0.);
    vec3 c = .5 * (texture(uDec, p - vec2(.25 / uGSize.x, 0.)).rgb + texture(uDec, p + vec2(.25 / uGSize.x, 0.)).rgb);
    acc += w * pow(c, vec3(uGamma)); ws += w;
  }
  o = vec4(acc / ws, 1.);
}`;
const GLOWV_FS = HDR + `
uniform sampler2D uTex; uniform vec2 uGSize;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / uGSize;
  vec3 acc = vec3(0.); float ws = 0.;
  for (int k = -6; k <= 6; k++){ float w = exp(-.5 * float(k * k) / 9.); acc += w * texture(uTex, uv + vec2(0., float(k) / uGSize.y)).rgb; ws += w; }
  o = vec4(acc / ws, 1.);
}`;

// Tube geometry shared by the CRT and present passes
const GEO = `
uniform vec2 uRes; uniform float uZoom; uniform vec2 uPan; uniform vec4 uTube; uniform vec2 uCurv; uniform float uCorner;
uniform float uDbl;   // beam lines per source line: 2 for VGA line doubling
vec2 screenQ(){ vec2 q = gl_FragCoord.xy / uRes; q.y = 1. - q.y; return q; }
vec2 zoomQ(vec2 q){ return (q - .5) / uZoom + .5 + uPan; }
vec3 tubeMap(vec2 qz){
  vec2 c = (qz - uTube.xy) / uTube.zw * 2. - 1.;
  c *= 1. + uCurv * (c.yx * c.yx);
  vec2 q = abs(c) - 1. + uCorner;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uCorner;
  return vec3(c * .5 + .5, d);
}
float tubePx(){ return 2. / (uTube.z * uRes.x * uZoom); }
`;

// Pass 3: electron beam + phosphor mask + glass, at screen resolution
const CRT_FS = HDR + COMMON + GEO + `
uniform sampler2D uDec, uGlow, uPrev;
uniform float uSrcW, uSrcH, uVisLines, uStep, uOffset, uOverscan;
uniform vec2 uSigma; uniform float uHSigma, uGamma, uGlowAmt, uVignette, uPersist, uAmbient, uAccumF, uJitter, uSeed;
uniform float uMaskType, uMaskStr, uMaskPitch, uMaskAvg;
uniform vec3 uWhite; uniform float uConv;
out vec4 o;
vec3 lineColor(float i, float x, float conv){
  if (i < 0. || i >= uSrcH) return vec3(0.);
  float jit = uJitter > 0. ? (hash13(vec3(i, uSeed, 5.)) - .5) * uJitter / uSrcW : 0.;
  vec2 tc = vec2(x + jit, (i + .5) / uSrcH);
  float h = max(uHSigma, .05) / uSrcW;
  vec3 cm = texture(uDec, tc - vec2(h, 0.)).rgb, c0 = texture(uDec, tc).rgb, cp = texture(uDec, tc + vec2(h, 0.)).rgb;
  vec3 c = .25 * cm + .5 * c0 + .25 * cp;
  // misconvergence: the red and blue beams land a fraction of a pixel off the green one.
  // First-order shift over a one-pixel baseline, so single-pixel detail is not turned into colour bars.
  if (abs(conv) > .01){
    float H1 = 1. / uSrcW;
    vec3 g = .5 * (texture(uDec, tc + vec2(H1, 0.)).rgb - texture(uDec, tc - vec2(H1, 0.)).rgb);
    c.r -= g.r * conv; c.b += g.b * conv;
  }
  return pow(clamp(c, 0., 1.), vec3(uGamma));
}
vec3 maskAt(vec2 mp){
  if (uMaskType > 3.5){                     // rear-projection screen: lenticular sheet with thin black stripes, no RGB
    float f = fract(mp.x);
    return vec3(smoothstep(0., .18, f) * smoothstep(1., .82, f));
  }
  float s = mp.x * 3.;
  if (uMaskType > 2.5){                     // shadow mask: staggered round dots
    float ci = floor(s), fx = fract(s);
    float fy = fract(mp.y * 1.732 + mod(ci, 2.) * .5);
    float dt = smoothstep(.52, .30, length(vec2(fx - .5, fy - .5)));
    float chn = mod(ci, 3.);
    return vec3(chn < .5 ? dt : 0., (chn > .5 && chn < 1.5) ? dt : 0., chn > 1.5 ? dt : 0.);
  }
  vec3 m;
  for (int ch = 0; ch < 3; ch++){
    float d = abs(fract((s - (float(ch) + .5)) / 3. + .5) - .5) * 3.;
    m[ch] = smoothstep(.75, .35, d);
  }
  if (uMaskType > 1.5){                     // slot mask: horizontal breaks, staggered per triad column
    float col = floor(mp.x);
    float yy = fract(mp.y * .5 + mod(col, 2.) * .5);
    m *= smoothstep(0., .12, yy) * smoothstep(1., .88, yy);
  }
  return m;
}
vec3 shoulder(vec3 x){ const float k = .8; vec3 e = max(x - k, 0.); return min(x, vec3(k)) + (1. - k) * (1. - exp(-e / (1. - k))); }
void main(){
  vec2 q = screenQ(); vec2 qz = zoomQ(q);
  vec3 tm = tubeMap(qz);
  float px = tubePx();
  float inside = 1. - smoothstep(-px, px, tm.z);
  vec3 col = vec3(0.);
  if (inside > 0.){
    vec2 ut = tm.xy;
    vec2 ua = (ut - .5) * (1. - uOverscan) + .5;
    float BH = uSrcH * uDbl;
    float Lf = ua.y * uVisLines - (uVisLines - BH) * .5;
    float u = (Lf - uOffset - .5) / uStep;
    float j0 = floor(u);
    vec2 cc = ut * 2. - 1.;
    // convergence error grows toward the edges, as on a real tube
    float convH = clamp(uConv * (.35 + .65 * cc.x * abs(cc.x)) * uSrcW / 320., -1., 1.);
    float convV = uConv * .5 * (.3 + .7 * cc.y * abs(cc.y));
    for (int k = -1; k <= 2; k++){
      float j = j0 + float(k);
      float i = j * uStep + uOffset;
      vec3 lc = lineColor(floor(i / uDbl), ua.x, convH);
      vec3 sg = mix(vec3(uSigma.x), vec3(uSigma.y), sqrt(lc));
      vec3 d = vec3(u - j) + vec3(convV, 0., -convV);
      col += lc * exp(-.5 * d * d / (sg * sg)) / (sg * 2.5066283);
    }
    col *= smoothstep(-.002, .002, ua.x) * smoothstep(1.002, .998, ua.x);
    // phosphor mask, supersampled 2x2 to keep moire down
    float pitchPx = uMaskPitch * uZoom;
    float str = uMaskStr * smoothstep(1.6, 2.6, pitchPx);
    if (uMaskType > .5 && str > 0.){
      vec2 mp = ut * uTube.zw * uRes / uMaskPitch;
      float dp = .25 / pitchPx;
      vec3 m = .25 * (maskAt(mp + vec2(-dp, -dp)) + maskAt(mp + vec2(dp, -dp)) + maskAt(mp + vec2(-dp, dp)) + maskAt(mp + vec2(dp, dp)));
      col *= mix(vec3(1. - str), vec3(1.), m) / mix(1. - str, 1., uMaskAvg);
    }
    if (uMaskType > .5 && uMaskType < 1.5){   // aperture grille: the two horizontal damper wires
      float hp = uTube.w * uRes.y * uZoom;
      float sw = max(.45, hp / 4000.);
      float d1 = (ut.y - 1. / 3.) * hp, d2 = (ut.y - 2. / 3.) * hp;
      col *= 1. - .2 * (exp(-.5 * d1 * d1 / (sw * sw)) + exp(-.5 * d2 * d2 / (sw * sw)));
    }
    col *= uWhite;
    // halation: light diffused in the glass. Energy-conserving, so it spreads light instead of adding a veil.
    float gy = Lf / BH;
    float gin = smoothstep(-.03, .03, gy) * smoothstep(1.03, .97, gy) * smoothstep(-.03, .03, ua.x) * smoothstep(1.03, .97, ua.x);
    col = mix(col, texture(uGlow, vec2(ua.x, gy)).rgb * uWhite, uGlowAmt * gin);
    col = shoulder(col);
    float r2 = clamp(dot(cc, cc) * .5, 0., 1.);
    col *= 1. - uVignette * pow(r2, 1.6);
    col += uAmbient * vec3(.80, .92, .87);
    col *= inside;
  }
  vec3 prev = texelFetch(uPrev, ivec2(gl_FragCoord.xy), 0).rgb;
  if (uAccumF < .5) prev *= prev;
  col = max(col, prev * uPersist);
  o = vec4(uAccumF > .5 ? col : sqrt(col), 1.);
}`;

// Pass 4: present. Bezel with screen reflection, LCD comparison, linear -> display.
const PRES_FS = HDR + COMMON + GEO + `
uniform sampler2D uAccum, uSrc, uGlow;
uniform ivec2 uSrcSize; uniform float uFlip, uAccumF, uCompare, uSplit, uSrcW, uSrcH, uVisLines, uOverscan;
uniform vec3 uBezel;
out vec4 o;
void main(){
  vec2 q = screenQ(); vec2 qz = zoomQ(q);
  vec3 tm = tubeMap(qz);
  float px = tubePx();
  vec3 col = texelFetch(uAccum, ivec2(gl_FragCoord.xy), 0).rgb;
  if (uAccumF < .5) col *= col;
  float outside = smoothstep(-px, px, tm.z);
  if (outside > 0.){
    float dEdge = max(tm.z, 0.);
    vec3 bez = uBezel * (.75 + .5 * (1. - q.y));
    bez *= .55 + .45 * smoothstep(0., .05, dEdge);
    vec2 ut = tm.xy; vec2 cl = clamp(ut, 0., 1.); vec2 mir = cl - (ut - cl);
    vec2 ua = (mir - .5) * (1. - uOverscan) + .5;
    float Lf = ua.y * uVisLines - (uVisLines - uSrcH * uDbl) * .5;
    bez += texture(uGlow, vec2(ua.x, Lf / (uSrcH * uDbl))).rgb * .30 * exp(-dEdge * 34.);
    col = mix(col, bez, outside);
  }
  if (uCompare > .5){
    if (q.x < uSplit){
      vec2 uf = (qz - uTube.xy) / uTube.zw;
      vec3 raw = uBezel;
      if (all(greaterThanEqual(uf, vec2(0.))) && all(lessThanEqual(uf, vec2(1.)))){
        raw = vec3(0.);
        vec2 ua = (uf - .5) * (1. - uOverscan) + .5;
        float Lf = ua.y * uVisLines - (uVisLines - uSrcH * uDbl) * .5;
        if (ua.x >= 0. && ua.x < 1. && Lf >= 0. && Lf < uSrcH * uDbl){
          int x = int(ua.x * uSrcW); int y = int(Lf / uDbl);
          int yy = uFlip > .5 ? uSrcSize.y - 1 - y : y;
          raw = pow(texelFetch(uSrc, ivec2(x, yy), 0).rgb, vec3(2.2));
        }
      }
      col = raw;
    }
    float dl = abs(q.x - uSplit) * uRes.x;
    col = mix(col, vec3(.70, .58, .10), smoothstep(1.6, .6, dl));
  }
  vec3 c = pow(max(col, 0.), vec3(1. / 2.2));
  c += (hash12(gl_FragCoord.xy) - .5) / 255.;
  o = vec4(c, 1.);
}`;
const P = {
  enc: program(VS, ENC_FS), dec: program(VS, DEC_FS),
  gh: program(VS, GLOWH_FS), gv: program(VS, GLOWV_FS),
  crt: program(VS, CRT_FS), pres: program(VS, PRES_FS),
};
// ===================================================================
// FIR design for the TV's filters (frequency sampling + Blackman window)
// ===================================================================
const NTAP = 41;
function designFIR(H, fs) {
  const M = (NTAP - 1) / 2, h = new Float32Array(NTAP), G = 512, df = (fs / 2) / G;
  for (let k = 0; k < NTAP; k++) {
    const n = k - M; let s = 0;
    for (let i = 0; i <= G; i++) { const f = i * df; const w = (i === 0 || i === G) ? .5 : 1; s += w * H(f) * Math.cos(2 * Math.PI * f * n / fs); }
    s *= 2 * df / fs;
    const win = bessel0(3 * Math.sqrt(1 - (n / (M + 1)) ** 2)) / bessel0(3);   // Kaiser, beta 3
    h[k] = s * win;
  }
  let dc = 0; for (const v of h) dc += v;
  const t = H(0) / dc; for (let k = 0; k < NTAP; k++) h[k] *= t;
  return h;
}
function bessel0(x) { let s = 1, t = 1; for (let k = 1; k < 30; k++) { t *= (x / (2 * k)) ** 2; s += t; } return s; }
function firResp(h, f, fs) { const M = (h.length - 1) / 2; let s = 0; for (let k = 0; k < h.length; k++) s += h[k] * Math.cos(2 * Math.PI * f * (k - M) / fs); return s; }
const lp = (f, fc, n) => 1 / Math.sqrt(1 + Math.pow(f / fc, 2 * n));

// ===================================================================
// State, presets, controls
// ===================================================================
const DPR_PITCH = (window.devicePixelRatio || 1) >= 2.5 ? 4 : 3;
const state = {
  scene: 'upload', system: 'md40', pal: false, preset: 'consumer',
  cable: 'composite', decoder: 'notch', sharp: .35, sat: 1.25, tint: 0, bright: 0, contrast: 1.05, noise: 0,
  sigLo: .2, sigHi: .44, hfocus: .5, gamma: 2.4, persist: .08, conv: .4,
  maskType: 'slot', maskStr: .5, maskPitch: DPR_PITCH, white: 8500,
  curvX: .045, curvY: .06, glow: .06, vignette: .3, overscan: .05, ambient: .002,
  compare: false, split: .5, paused: false, steady: false, palUser: false
};
const PRESETS = {
  consumer:  { label: 'Obični TV · composite', v: { cable: 'composite', decoder: 'notch', sharp: .35, noise: 0, sigLo: .2, sigHi: .44, hfocus: .5, persist: .08, conv: .4, maskType: 'slot', maskStr: .5, maskPitch: DPR_PITCH, curvX: .045, curvY: .06, glow: .06, vignette: .3, overscan: .05, ambient: .002, sat: 1.25, contrast: 1.05, white: 8500 } },
  trinitron: { label: 'Trinitron · S-Video', v: { cable: 'svideo', decoder: 'notch', sharp: .3, noise: 0, sigLo: .18, sigHi: .4, hfocus: .4, persist: .06, conv: .18, maskType: 'aperture', maskStr: .5, maskPitch: DPR_PITCH, curvX: .04, curvY: 0, glow: .05, vignette: .22, overscan: .05, ambient: .001, sat: 1.15, contrast: 1.05, white: 9300 } },
  pvm:       { label: 'Studijski monitor · RGB', v: { cable: 'rgb', decoder: 'notch', sharp: 0, noise: 0, sigLo: .14, sigHi: .32, hfocus: .3, persist: .04, conv: .05, maskType: 'aperture', maskStr: .6, maskPitch: DPR_PITCH, curvX: .02, curvY: .02, glow: .03, vignette: .15, overscan: .03, ambient: 0, sat: 1.0, contrast: 1.0, white: 6500 } },
  rf:        { label: 'Stari TV · antenski ulaz', v: { cable: 'rf', decoder: 'notch', sharp: .5, noise: .09, sigLo: .24, sigHi: .5, hfocus: .7, persist: .12, conv: .6, maskType: 'shadow', maskStr: .45, maskPitch: DPR_PITCH, curvX: .07, curvY: .09, glow: .1, vignette: .4, overscan: .06, ambient: .005, sat: 1.15, contrast: 1.05, white: 7500 } },
  // Arcade CRT projector (three tubes onto a flat screen): no mask, big convergence error, soft focus, grey blacks, hot centre
  proj:      { label: 'CRT projektor · arkada', v: { cable: 'rgb', decoder: 'notch', sharp: 0, noise: 0, sigLo: .24, sigHi: .46, hfocus: .6, persist: .05, conv: .85, maskType: 'lenticular', maskStr: .4, maskPitch: DPR_PITCH, curvX: 0, curvY: 0, glow: .08, vignette: .45, overscan: .02, ambient: .006, sat: 1.18, contrast: 1.0, white: 7500 } },
  // PC VGA monitor: fine dot mask, sharp RGB, black border around the picture
  vga:       { label: 'PC monitor · VGA', v: { cable: 'rgb', decoder: 'notch', sharp: 0, noise: 0, sigLo: .3, sigHi: .5, hfocus: .3, persist: .03, conv: .12, maskType: 'shadow', maskStr: .45, maskPitch: Math.max(2.25, DPR_PITCH - .75), curvX: .035, curvY: .045, glow: .04, vignette: .15, overscan: -.06, ambient: .002, sat: 1.08, contrast: 1.05, white: 9300 } },
  // Commodore 1084S on RGB: 15 kHz like a TV, so scanlines show, but no composite artefacts
  amiga1084: { label: 'Amiga 1084S · RGB', v: { cable: 'rgb', decoder: 'notch', sharp: .1, noise: 0, sigLo: .2, sigHi: .42, hfocus: .45, persist: .05, conv: .25, maskType: 'slot', maskStr: .5, maskPitch: DPR_PITCH, curvX: .05, curvY: .06, glow: .06, vignette: .25, overscan: .02, ambient: .002, sat: 1.12, contrast: 1.05, white: 8000 } }
};
const CABLES = [['rf', 'RF'], ['composite', 'Composite'], ['svideo', 'S-Video'], ['rgb', 'RGB']];
const CABLE_MODE = { rf: 0, composite: 1, svideo: 2, rgb: 3 };
const MASKS = [['aperture', 'Aperture grille'], ['slot', 'Slot mask'], ['shadow', 'Shadow mask'], ['lenticular', 'Projekcijsko platno'], ['none', 'Bez maske']];
const MASK_TYPE = { none: 0, aperture: 1, slot: 2, shadow: 3, lenticular: 4 };
const MASK_AVG = { none: 1, aperture: .367, slot: .31, shadow: .19, lenticular: .84 };

let kernDirty=true,pipeDirty=true
const scenes={}
let src = { tex: null, w: 0, h: 0, flip: 0 };
const srcTex2D = makeTexture(1, 1, new Uint8Array([0, 0, 0, 255]));
let pipe = {}, T = {};
let accum = [null, null], accIdx = 0;
let KY = new Float32Array(NTAP), KC = new Float32Array(NTAP);

function currentScene() { return scenes[state.scene]; }
function setupPipe() {
  const sc = currentScene(), sys = SYSTEMS[state.system], std = state.pal ? 'pal' : 'ntsc';
  const pclk = sys.pclk[std] * sc.w / sys.nominal;
  const spp = Math.max(2, Math.round(27 / pclk)), fs = pclk * spp, cpl = sys.cpl[std];
  pipe = { spp, fs, pclk, cps: FSC[std] / fs, cpl, lineFrac: frac(cpl), frameStep: frac(sys.lpf[std] * cpl), fsc: FSC[std], lpf: sys.lpf[std], interlace: !!sc.interlace };
  const SW = sc.w * spp;
  if (!T.sig || T.sig.w !== SW || T.sig.h !== sc.h) {
    ['sig', 'dec', 'gA', 'gB'].forEach(k => freeTarget(T[k]));
    T.sig = makeTarget(SW, sc.h, true);
    T.dec = makeTarget(SW, sc.h, false);
    const gw = Math.max(32, Math.round(sc.w / 2)), gh = Math.max(32, Math.round(sc.h / 2));
    T.gA = makeTarget(gw, gh, true); T.gB = makeTarget(gw, gh, true);
  }
  kernDirty = true; pipeDirty = false;
  clearAccum();

}
function combActive() { return state.decoder === 'comb' && !state.pal && (state.cable === 'composite') && Math.abs(pipe.lineFrac - .5) < .05; }
function rebuildKernels() {
  const fsc = pipe.fsc, fs = pipe.fs, pal = state.pal;
  let fcY = 3.3, notch = 0, fcC = 1;
  // Consumer decoders: luma trap around the subcarrier, chroma roughly 0.5-1 MHz wide
  if (state.cable === 'rf') { fcY = pal ? 3.6 : 2.8; notch = .95; fcC = .5; }
  else if (state.cable === 'composite') { if (combActive()) { fcY = 4.2; notch = 0; } else { fcY = pal ? 4.2 : 3.3; notch = .92; } fcC = pal ? .8 : .6; }
  else if (state.cable === 'svideo') { fcY = pal ? 5.0 : 4.6; fcC = pal ? 1.0 : .9; }
  const sg = state.sharp * 1.4;
  KY = designFIR(f => lp(f, fcY, 3) * (1 + sg * Math.exp(-(((f - 2.4) / 1.3) ** 2))), fs);
  KC = designFIR(f => lp(f, fcC, 2), fs);
  pipe.notch = notch; pipe.kyfsc = firResp(KY, fsc, fs);
  kernDirty = false;
}
function resize() {
  const r = canvas.getBoundingClientRect();
  let dpr = Math.min(window.devicePixelRatio || 1, 3);
  let w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  const maxPx = 8294400; if (w * h > maxPx) { const s = Math.sqrt(maxPx / (w * h)); w = Math.round(w * s); h = Math.round(h * s); }
  if (w < 2 || h < 2) return;
  if (canvas.width !== w || canvas.height !== h || !accum[0]) {
    canvas.width = w; canvas.height = h;
    accum.forEach(freeTarget);
    accum = [makeTarget(w, h, true), makeTarget(w, h, true)];
    clearAccum(); dirty = true;
  }
}
function clearAccum() { for (const a of accum) if (a) { gl.bindFramebuffer(gl.FRAMEBUFFER, a.fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); }


const view = { zoom: 1, panX: 0, panY: 0 };
const TUBE = [0, 0, 1, 1];
let simT = 0, fieldCount = 0, lastTick = -1, dirty = true, lastUploaded = null;

function updateSource() {
  const sc = currentScene();
  const pb = sc.draw ? sc.draw(simT) : null;
  if (!pb) return;
  if (!sc.static || lastUploaded !== pb || sc.dirty) {
    gl.bindTexture(gl.TEXTURE_2D, srcTex2D);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, pb.w, pb.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, pb.bytes());
    lastUploaded = pb; sc.dirty = false;
  }
  src = { tex: srcTex2D, w: pb.w, h: pb.h, flip: 0 };
}

function setPhase(p) {
  // "Bez titranja": hold the subcarrier phase still from field to field, so dot crawl stands still
  const fc = state.steady ? 0 : fieldCount;
  u1(p, 'uCPS', pipe.cps); u1(p, 'uLineFrac', pipe.lineFrac);
  u1(p, 'uFramePhase', frac(fc * pipe.frameStep)); u1(p, 'uFieldPhase', pipe.frameStep);
  u1(p, 'uPAL', state.pal ? 1 : 0); u1(p, 'uVSwitch', (fc * Math.floor(pipe.lpf)) % 2);
  u1(p, 'uStepSig', pipe.interlace ? 2 : 1);
}
function setSrc(p, unit) { tex(p, 'uSrc', unit, src.tex); ui2(p, 'uSrcSize', src.w, src.h); u1(p, 'uFlip', src.flip); u1(p, 'uSPP', pipe.spp); }

function renderFrame() {
  if (pipeDirty) setupPipe();
  if (kernDirty) rebuildKernels();
  updateSource();
  const sc = currentScene(), mode = CABLE_MODE[state.cable], seed = fieldCount % 997;
  // 1. encode
  if (mode < 3) {
    const p = P.enc; gl.useProgram(p); setSrc(p, 0); setPhase(p);
    u1(p, 'uChromaSigma', clamp(.1325 * pipe.fs / 1.5, .5, 3)); u1(p, 'uMode', mode);
    u1(p, 'uNoise', state.noise); u1(p, 'uGhost', mode === 0 ? .12 : 0); u1(p, 'uGhostDelay', Math.round(.8 * pipe.fs)); u1(p, 'uSeed', seed);
    u1(p, 'uSigFloat', T.sig.isF ? 1 : 0);
    fullscreen(T.sig);
  }
  // 2. decode
  {
    const p = P.dec; gl.useProgram(p); setSrc(p, 0); setPhase(p);
    tex(p, 'uSig', 1, T.sig.tex); ui2(p, 'uSigSize', T.sig.w, T.sig.h);
    u1v(p, 'uKY[0]', KY); u1v(p, 'uKC[0]', KC);
    u1(p, 'uMode', mode); u1(p, 'uComb', combActive() ? 1 : 0); u1(p, 'uSigFloat', T.sig.isF ? 1 : 0); u1(p, 'uRGBSigma', .1325 * pipe.fs / 6.5);
    u1(p, 'uNotch', pipe.notch || 0); u1(p, 'uKYfsc', pipe.kyfsc || 0);
    u1(p, 'uTint', state.pal ? 0 : state.tint * Math.PI / 180); u1(p, 'uSat', state.sat); u1(p, 'uBright', state.bright); u1(p, 'uContrast', state.contrast);
    fullscreen(T.dec);
  }
  // 3. glow
  { const p = P.gh; gl.useProgram(p); tex(p, 'uDec', 0, T.dec.tex); u2(p, 'uGSize', T.gA.w, T.gA.h); u1(p, 'uGamma', state.gamma); fullscreen(T.gA); }
  { const p = P.gv; gl.useProgram(p); tex(p, 'uTex', 0, T.gA.tex); u2(p, 'uGSize', T.gB.w, T.gB.h); fullscreen(T.gB); }
  // 4. CRT
  // VGA and medium-res arcade fill the screen with their own line count; TV modes sit in a 240/288-line raster
  const scan = SYSTEMS[state.system].scan, vga = scan === 'vga', fill = vga || scan === 'fill';
  const dbl = (vga && sc.h <= 300) ? 2 : 1;
  const visLines = sc.h * dbl;
  const prev = accum[accIdx], next = accum[1 - accIdx];
  const geo = p => {
    u2(p, 'uRes', canvas.width, canvas.height); u1(p, 'uZoom', view.zoom); u2(p, 'uPan', view.panX, view.panY);
    u4(p, 'uTube', TUBE[0], TUBE[1], TUBE[2], TUBE[3]); u2(p, 'uCurv', state.curvX, state.curvY); u1(p, 'uCorner', state.corner);
    u1(p, 'uSrcW', sc.w); u1(p, 'uSrcH', sc.h); u1(p, 'uVisLines', visLines); u1(p, 'uOverscan', state.overscan); u1(p, 'uDbl', dbl);
  };
  {
    const p = P.crt; gl.useProgram(p); geo(p);
    tex(p, 'uDec', 0, T.dec.tex); tex(p, 'uGlow', 1, T.gB.tex); tex(p, 'uPrev', 2, prev.tex);
    // interlaced sources: alternate fields, or with "Bez titranja" draw both fields every frame (same beam size)
    const il = sc.interlace && !state.steady, sgk = (sc.interlace && state.steady) ? 2 : 1;
    u1(p, 'uStep', il ? 2 : 1); u1(p, 'uOffset', il ? (fieldCount & 1) : 0);
    // horizontal spot in physical units: the same beam covers more source pixels on a 640-wide mode
    u2(p, 'uSigma', state.sigLo * sgk, Math.max(state.sigLo, state.sigHi) * sgk); u1(p, 'uHSigma', state.hfocus * sc.w / 320); u1(p, 'uGamma', state.gamma);
    u1(p, 'uConv', state.conv);
    u1(p, 'uGlowAmt', state.glow); u1(p, 'uVignette', state.vignette); u1(p, 'uPersist', state.persist); u1(p, 'uAmbient', state.ambient);
    u1(p, 'uAccumF', next.isF ? 1 : 0); u1(p, 'uJitter', mode === 0 ? .5 + state.noise * 4 : 0); u1(p, 'uSeed', seed);
    u1(p, 'uMaskType', MASK_TYPE[state.maskType]); u1(p, 'uMaskStr', state.maskStr); u1(p, 'uMaskPitch', state.maskPitch); u1(p, 'uMaskAvg', MASK_AVG[state.maskType]);
    u3(p, 'uWhite', whitePoint(state.white));
    fullscreen(next);
  }
  // 5. present
  {
    const p = P.pres; gl.useProgram(p); geo(p);
    tex(p, 'uAccum', 0, next.tex); setSrc(p, 1); tex(p, 'uGlow', 2, T.gB.tex);
    u1(p, 'uAccumF', next.isF ? 1 : 0); u1(p, 'uCompare', state.compare ? 1 : 0); u1(p, 'uSplit', state.split);
    u3(p, 'uBezel', [0, 0, 0]);
    fullscreen(null);
  }
  accIdx = 1 - accIdx;
}

// Colour temperature of the TV's white, relative to D65, in linear light (blackbody approximation)
function kelvinRGB(T) {
  const t = T / 100;
  const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
  const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
  const b = t >= 66 ? 255 : (t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307);
  return [r, g, b].map(v => clamp(v, 0, 255) / 255);
}
const D65 = kelvinRGB(6500);
let wpCache = { k: -1, v: [1, 1, 1] };
function whitePoint(K) {
  if (wpCache.k === K) return wpCache.v;
  // keep white at the same brightness and only shift its tint; blue may go above 1, the shoulder absorbs it
  const c = kelvinRGB(K).map((v, i) => Math.pow(v / D65[i], 2.2));
  const Y = .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
  wpCache = { k: K, v: c.map(v => v / Y) };
  return wpCache.v;
}

function fieldRate() {
  if (SYSTEMS[state.system].scan === 'vga') return currentScene().h <= 300 ? 70.09 : 59.94;
  if (SYSTEMS[state.system].scan === 'fill') return 57.5;
  return state.pal ? 50 : 59.94;
}
