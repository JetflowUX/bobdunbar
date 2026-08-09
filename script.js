/* ============================================================
   BOB DUNBAR — interactions
   1) The hero: a raw-WebGL raymarched Flying V, floating (no libraries)
   2) Discography tabs + audio player
   3) tilt · reveals · counters · nav · menu · form
   Everything degrades: no WebGL, no JS, no audio, reduced motion.
   ============================================================ */
(function () {
  'use strict';

  var REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $  = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    eq:   '<span class="tl-eq" aria-hidden="true"><i></i><i></i><i></i></span>'
  };

  /* ---------------------------------------------------------
     1. THE HERO — a Flying V raymarched in a single fragment shader.
        Signed-distance geometry, lit in an ember room, floating. No model
        file and no 3D library: less code than the loader alone would be.
     --------------------------------------------------------- */
  var VERT =
    'attribute vec2 aPos;' +
    'void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }';

  /* The guitar is raymarched signed-distance geometry: a Flying V body,
     tapered neck, real fret spacing, six strings, chrome hardware. No model
     file, no loader, no library — ~6KB of GLSL that lights itself. */
  var FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2  uRes;
uniform float uTime;
uniform vec2  uMouse;
uniform float uScroll;
uniform vec2  uCenter;
uniform float uZoom;

#define M_LACQUER 1.0
#define M_NECK    2.0
#define M_BOARD   3.0
#define M_CHROME  4.0
#define M_STRING  5.0

const float NUT_Y  = 1.63;
const float SCALE  = 1.65;   /* nut to bridge */

float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }

mat2 r2(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
mat3 rotX(float a){ float c = cos(a), s = sin(a); return mat3(1.0,0.0,0.0, 0.0,c,s, 0.0,-s,c); }
mat3 rotY(float a){ float c = cos(a), s = sin(a); return mat3(c,0.0,-s, 0.0,1.0,0.0, s,0.0,c); }
mat3 rotZ(float a){ float c = cos(a), s = sin(a); return mat3(c,s,0.0, -s,c,0.0, 0.0,0.0,1.0); }
mat3 tpose(mat3 m){ return mat3(m[0][0],m[1][0],m[2][0], m[0][1],m[1][1],m[2][1], m[0][2],m[1][2],m[2][2]); }

float sdRoundBox(vec3 p, vec3 b, float r){
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}
float sdCapY(vec3 p, float h, float r){ p.y -= clamp(p.y, -h, h); return length(p) - r; }
float sdCylZ(vec3 p, float h, float r){
  vec2 d = vec2(length(p.xy) - r, abs(p.z) - h);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}
float sdCylX(vec3 p, float h, float r){
  vec2 d = vec2(length(p.yz) - r, abs(p.x) - h);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}

/* Flying V wing: a convex quad as the max of its four half-planes.
   Mirrored on x, the two wings meet as one solid body. */
float wing(vec2 p){
  float d = p.y - 0.46;
  d = max(d,  0.9250 * (p.x - 0.28) + 0.3799 * (p.y - 0.46));
  d = max(d, -0.4961 * (p.x - 0.74) - 0.8682 * (p.y + 0.66));
  d = max(d, -p.x - 0.10);
  return d;
}

vec2 opU(vec2 a, vec2 b){ return a.x < b.x ? a : b; }

vec2 map(vec3 p){
  vec2 res = vec2(1e9, 0.0);

  /* body */
  vec3 b = p; b.x = abs(b.x);
  float d2 = wing(b.xy) - 0.020;
  float arch = 0.076 - 0.044 * clamp(dot(b.xy, b.xy) * 0.80, 0.0, 1.0);
  float dz = abs(b.z) - arch;
  res = opU(res, vec2((min(max(d2, dz), 0.0) + length(max(vec2(d2, dz), 0.0)) - 0.022) * 0.9, M_LACQUER));

  /* neck — tapers toward the nut */
  {
    vec3 q = p - vec3(0.0, 1.03, -0.005);
    float t = clamp((q.y + 0.60) / 1.20, 0.0, 1.0);
    res = opU(res, vec2(sdRoundBox(q, vec3(mix(0.062, 0.049, t), 0.60, 0.024), 0.026) * 0.85, M_NECK));
  }
  /* fretboard */
  {
    vec3 q = p - vec3(0.0, 1.03, 0.028);
    float t = clamp((q.y + 0.60) / 1.20, 0.0, 1.0);
    res = opU(res, vec2(sdRoundBox(q, vec3(mix(0.065, 0.052, t), 0.60, 0.011), 0.005) * 0.88, M_BOARD));
  }
  /* headstock — angled back off the nut */
  {
    vec3 q = p - vec3(0.0, NUT_Y, 0.014);
    q.yz = r2(-0.26) * q.yz;
    q -= vec3(0.0, 0.16, 0.0);
    float t = clamp((q.y + 0.16) / 0.32, 0.0, 1.0);
    res = opU(res, vec2(sdRoundBox(q, vec3(mix(0.050, 0.086, t), 0.16, 0.017), 0.016) * 0.9, M_LACQUER));
  }
  /* tuners — three a side */
  {
    vec3 q = p - vec3(0.0, NUT_Y, 0.014);
    q.yz = r2(-0.26) * q.yz;
    q -= vec3(0.0, 0.16, 0.0);
    q.x = abs(q.x) - 0.098;
    q.y -= clamp(floor(q.y / 0.098 + 0.5), -1.0, 1.0) * 0.098;
    res = opU(res, vec2(sdCylX(q, 0.034, 0.013), M_CHROME));
  }
  /* two humbuckers */
  {
    vec3 q = p - vec3(0.0, 0.205, 0.082);
    q.y = abs(q.y) - 0.095;
    res = opU(res, vec2(sdRoundBox(q, vec3(0.086, 0.030, 0.018), 0.006), M_CHROME));
  }
  /* bridge + tailpiece */
  {
    vec3 q = p - vec3(0.0, -0.02, 0.086);
    res = opU(res, vec2(sdRoundBox(q, vec3(0.112, 0.020, 0.026), 0.007), M_CHROME));
    vec3 r = p - vec3(0.0, -0.185, 0.080);
    res = opU(res, vec2(sdRoundBox(r, vec3(0.098, 0.017, 0.019), 0.006), M_CHROME));
  }
  /* six strings, thick to thin, riding above the board */
  {
    vec3 q = p;
    float t  = clamp((q.y + 0.02) / SCALE, 0.0, 1.0);
    float sp = mix(0.0180, 0.0126, t);
    q.z -= mix(0.120, 0.050, t);
    q.y -= 0.805;
    float id = clamp(floor(q.x / sp) + 0.5, -2.5, 2.5);
    q.x -= id * sp;
    res = opU(res, vec2(sdCapY(q, 0.825, mix(0.0040, 0.0017, (id + 2.5) / 5.0)), M_STRING));
  }
  /* control knobs on the lower wing */
  {
    float dk = min(sdCylZ(p - vec3(0.268, -0.290, 0.082), 0.021, 0.033),
                   sdCylZ(p - vec3(0.358, -0.455, 0.082), 0.021, 0.033));
    res = opU(res, vec2(dk, M_CHROME));
  }
  return res;
}

/* tight slab test — background pixels cost one intersection, not a march */
vec2 hitBox(vec3 ro, vec3 rd, vec3 rad){
  vec3 m = 1.0 / rd, n = m * ro, k = abs(m) * rad;
  vec3 t1 = -n - k, t2 = -n + k;
  float tN = max(max(t1.x, t1.y), t1.z);
  float tF = min(min(t2.x, t2.y), t2.z);
  if (tN > tF || tF < 0.0) return vec2(-1.0);
  return vec2(tN, tF);
}

vec3 normalAt(vec3 p){
  vec2 e = vec2(1.0, -1.0) * 0.0016;
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x +
                   e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}

float ao(vec3 p, vec3 n){
  float o = 0.0, s = 1.0;
  for (int i = 0; i < 3; i++){
    float h = 0.016 + 0.062 * float(i);
    o += (h - map(p + n * h).x) * s;
    s *= 0.72;
  }
  return clamp(1.0 - 1.9 * o, 0.0, 1.0);
}

/* the room it floats in: near-black, one ember hotspot, one amber kicker */
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.020, 0.019, 0.024), vec3(0.105, 0.100, 0.112), smoothstep(-0.7, 0.9, d.y));
  c += vec3(1.00, 0.46, 0.15) * pow(max(dot(d, normalize(vec3( 0.55, 0.34, 0.76))), 0.0), 4.0) * 3.4;
  c += vec3(1.00, 0.76, 0.34) * pow(max(dot(d, normalize(vec3(-0.72, 0.26, -0.48))), 0.0), 6.0) * 2.0;
  c += vec3(0.90, 0.13, 0.19) * pow(max(dot(d, normalize(vec3(-0.30,-0.72, 0.30))), 0.0), 4.0) * 0.70;
  c += vec3(0.42, 0.48, 0.60) * pow(max(d.y, 0.0), 2.0) * 0.55;   /* cool overhead */
  return c;
}

float embers(vec2 p, float t){
  float s = 0.0;
  for (int i = 0; i < 3; i++){
    float fi = float(i);
    float sc = 2.4 + fi * 1.9;
    vec2 q = p * sc; q.y -= t * (0.20 + fi * 0.11);
    vec2 id = floor(q), f = fract(q);
    float h = hash2(id + fi * 31.7);
    vec2 c = vec2(fract(h * 41.3), fract(h * 97.1));
    float d = length((f - c) * vec2(1.7, 0.75));
    float tw = 0.55 + 0.45 * sin(t * 2.6 + h * 90.0);
    s += step(0.905, h) * smoothstep(0.11, 0.0, d) * tw / (1.0 + fi * 0.95);
  }
  return s;
}

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;

  /* ---- the ember field it hangs in ---- */
  float dc = length(uv - uCenter);
  vec3 col = vec3(0.039, 0.039, 0.043);
  col += vec3(0.62, 0.19, 0.05) * exp(-dc * 2.6) * 0.17;
  col += vec3(0.34, 0.08, 0.02) * exp(-dc * 1.05) * 0.18;
  col += vec3(1.0, 0.46, 0.14) * embers(uv, uTime) * 0.85;
  col *= 1.0 - 0.32 * smoothstep(0.34, 1.05, length(uv * vec2(0.82, 1.0)));

  /* ---- camera ---- */
  vec3 ro = vec3(0.0, 0.62, 4.6);
  vec3 rd = normalize(vec3((uv - uCenter) / uZoom, -1.6));

  /* ---- the float: a slow drift, never a full spin ---- */
  float bob = sin(uTime * 0.55) * 0.055;
  mat3 R = rotZ(-0.15 + sin(uTime * 0.42) * 0.050)
         * rotY(-0.42 + sin(uTime * 0.32) * 0.34 + uMouse.x * 0.60 + uScroll * 0.45)
         * rotX( 0.06 + sin(uTime * 0.33) * 0.040 - uMouse.y * 0.24);
  mat3 Ri = tpose(R);
  vec3 pivot = vec3(0.0, 0.62 + bob, 0.0);
  vec3 rol = Ri * (ro - pivot);
  vec3 rdl = Ri * rd;

  vec2 bounds = hitBox(rol - vec3(0.0, 0.64, 0.0), rdl, vec3(0.84, 1.40, 0.19));
  if (bounds.x > -0.5) {
    float t = max(bounds.x, 0.0);
    float mat = 0.0;
    for (int i = 0; i < 64; i++){
      vec2 h = map(rol + rdl * t);
      if (h.x < 0.0009 * t) { mat = h.y; break; }
      t += h.x * 0.82;
      if (t > bounds.y) break;
    }

    if (mat > 0.5) {
      vec3 pl  = rol + rdl * t;          /* hit, guitar space */
      vec3 nl  = normalAt(pl);
      vec3 nor = R * nl;
      vec3 ref = reflect(rd, nor);
      float occ = ao(pl, nl);
      float fre = pow(1.0 - max(dot(nor, -rd), 0.0), 5.0);

      vec3  alb = vec3(0.016);
      float gloss = 0.90, spec = 0.55, metal = 0.0;

      if (mat < 1.5) {                                  /* black lacquer */
        alb = vec3(0.017, 0.016, 0.019); gloss = 0.94; spec = 1.55;
      } else if (mat < 2.5) {                           /* mahogany neck */
        alb = vec3(0.062, 0.036, 0.024); gloss = 0.46; spec = 0.34;
      } else if (mat < 3.5) {                           /* ebony board */
        alb = vec3(0.020, 0.017, 0.016); gloss = 0.55; spec = 0.34;
        /* real fret spacing: fret n sits at 1 - 2^(-n/12) of the scale */
        float u  = clamp((NUT_Y - pl.y) / SCALE, 0.0, 0.986);
        float nf = -12.0 * log2(1.0 - u);
#ifdef DERIV
        float fw = max(fwidth(nf) * 0.85, 0.02);
#else
        float fw = 0.06;
#endif
        float fret = 1.0 - smoothstep(0.0, fw, abs(fract(nf + 0.5) - 0.5));
        fret *= step(0.6, nf) * step(nf, 22.0);
        /* position inlays: 3 5 7 9, doubled at the 12th */
        float sp2 = floor(nf);
        float yc  = NUT_Y - SCALE * (1.0 - exp2(-(sp2 + 0.5) / 12.0));
        float single = (1.0 - mod(sp2, 2.0)) * step(1.5, sp2) * step(sp2, 8.5);
        float twelve = step(10.5, sp2) * step(sp2, 11.5);
        float dd = mix(length(vec2(pl.x, pl.y - yc)),
                       length(vec2(abs(pl.x) - 0.030, pl.y - yc)), twelve);
        float inlay = (1.0 - smoothstep(0.011, 0.015, dd)) * max(single, twelve);
        alb   = mix(alb, vec3(0.62, 0.60, 0.55), max(fret, inlay));
        gloss = mix(gloss, 0.92, fret);
        spec  = mix(spec, 0.80, max(fret, inlay));
        metal = fret;
      } else if (mat < 4.5) {                           /* chrome */
        alb = vec3(0.150, 0.152, 0.162); gloss = 0.97; spec = 1.9; metal = 1.0;
      } else {                                          /* strings */
        alb = vec3(0.165, 0.168, 0.180); gloss = 0.92; spec = 1.5; metal = 1.0;
      }

      vec3 key  = normalize(vec3( 0.58, 0.46, 0.72));
      vec3 rim  = normalize(vec3(-0.74, 0.30, -0.34));
      vec3 fill = normalize(vec3(-0.25, -0.65, 0.42));
      vec3 cool = normalize(vec3(-0.50, 0.68, 0.54));

      float dif  = max(dot(nor, key), 0.0);
      float back = max(dot(nor, rim), 0.0);
      float bot  = max(dot(nor, fill), 0.0);
      float sh   = mix(24.0, 900.0, gloss);

      float rk = max(dot(ref, key), 0.0);
      vec3 c = alb * (0.10 + 1.35 * dif) * occ;
      c += mix(vec3(1.00, 0.50, 0.17), vec3(1.00, 0.90, 0.78), metal * 0.7)
             * pow(rk, sh) * spec * 2.2;                                       /* tight glint */
      c += vec3(1.00, 0.44, 0.14) * pow(rk, 26.0) * spec * 0.55 * occ;        /* softbox streak */
      c += vec3(1.00, 0.78, 0.36) * pow(max(dot(ref, rim), 0.0), sh * 0.4) * spec * 1.5;
      c += vec3(1.00, 0.64, 0.24) * back * 0.22 * occ;
      c += vec3(0.78, 0.12, 0.18) * bot * 0.16 * occ;
      c += vec3(1.00, 0.46, 0.16) * fre * 0.30 * occ;                         /* edge catch */
      c += vec3(0.30, 0.38, 0.54) * max(dot(nor, cool), 0.0) * 0.20 * occ;    /* cool fill */
      c += vec3(0.70, 0.80, 1.00) * pow(max(dot(ref, cool), 0.0), sh * 0.55)
             * spec * 1.35;                                                    /* cool spec */
      /* the polish: what the room leaves on the finish */
      c += env(ref) * mix(0.09 + 0.95 * fre, 1.0, metal) * occ * (0.35 + 0.65 * gloss);

      col = c;
    }
  }

  col += (hash2(gl_FragCoord.xy) - 0.5) * 0.006;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;

  function initForge() {
    var hero = $('.hero'), canvas = $('#forge');
    if (!hero || !canvas) return;
    function bail() { hero.classList.add('no-webgl'); }

    var gl;
    try {
      var opts = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' };
      gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
    } catch (e) { /* falls through to bail */ }
    if (!gl) { bail(); return; }

    var deriv = !!gl.getExtension('OES_standard_derivatives');
    var src = (deriv ? '#extension GL_OES_standard_derivatives : enable\n#define DERIV 1\n' : '') + FRAG;

    function compile(type, code) {
      var s = gl.createShader(type);
      gl.shaderSource(s, code); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; }
      return s;
    }
    var vs = compile(gl.VERTEX_SHADER, VERT), fs = compile(gl.FRAGMENT_SHADER, src);
    if (!vs || !fs) { bail(); return; }
    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { bail(); return; }
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    var U = {};
    ['uRes', 'uTime', 'uMouse', 'uScroll', 'uCenter', 'uZoom'].forEach(function (n) {
      U[n] = gl.getUniformLocation(prog, n);
    });

    var scale = 0.9, W = 0, H = 0;
    function layout() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 1.4) * scale;
      W = Math.max(1, Math.round(w * dpr)); H = Math.max(1, Math.round(h * dpr));
      canvas.width = W; canvas.height = H;
      gl.viewport(0, 0, W, H);
      gl.uniform2f(U.uRes, W, H);
      // portrait: small, high and right, so the copy below it stays on black.
      // landscape: stand it beside the wordmark at close to full hero height.
      var a = w / h;
      if (a < 0.95) { gl.uniform2f(U.uCenter, Math.min(a * 0.23, 0.115), 0.255); gl.uniform1f(U.uZoom, 0.26); }
      else { gl.uniform2f(U.uCenter, Math.min(0.32, a * 0.205), -0.03); gl.uniform1f(U.uZoom, 0.58); }
    }
    layout();

    var mx = 0, my = 0, tmx = 0, tmy = 0, scrollF = 0, t0 = 0;
    function draw(ms) {
      gl.uniform1f(U.uTime, ms * 0.001);
      gl.uniform2f(U.uMouse, mx, my);
      gl.uniform1f(U.uScroll, scrollF);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    var ro;
    if ('ResizeObserver' in window) { ro = new ResizeObserver(function () { layout(); if (REDUCE) draw(0); }); ro.observe(canvas); }
    else { window.addEventListener('resize', function () { layout(); if (REDUCE) draw(0); }); }

    if (REDUCE) { draw(2400); return; }   // one composed frame, no loop

    window.addEventListener('pointermove', function (ev) {
      tmx = ev.clientX / window.innerWidth - 0.5;
      tmy = ev.clientY / window.innerHeight - 0.5;
    }, { passive: true });

    // adaptive resolution: if we can't hold frame budget, render smaller
    var samples = 0, acc = 0, raf = 0, running = false, last = 0;
    function loop(ms) {
      raf = requestAnimationFrame(loop);
      if (!t0) t0 = ms;
      if (last) {
        acc += ms - last; samples++;
        if (samples === 45) {
          if (acc / samples > 20 && scale > 0.5) { scale = Math.max(0.5, scale - 0.22); layout(); }
          samples = 0; acc = 0;
        }
      }
      last = ms;
      var r = hero.getBoundingClientRect();
      scrollF = Math.min(Math.max(-r.top / (r.height || 1), 0), 1);
      draw(ms - t0);
    }
    function start() { if (!running) { running = true; last = 0; raf = requestAnimationFrame(loop); } }
    function stop() { if (running) { running = false; cancelAnimationFrame(raf); } }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (x) { x.isIntersecting && !document.hidden ? start() : stop(); });
      }, { threshold: 0 }).observe(hero);
    } else { start(); }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else if (hero.getBoundingClientRect().bottom > 0) start();
    });
    window.addEventListener('pagehide', stop);
  }

  /* ---------------------------------------------------------
     2. DISCOGRAPHY TABS
     --------------------------------------------------------- */
  function initTabs() {
    var tabs = $$('.disc[role="tab"]');
    if (!tabs.length) return;

    function select(i, focus) {
      tabs.forEach(function (tab, n) {
        var on = n === i;
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(tab.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tabs[i].focus();
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(i, false); });
      tab.addEventListener('keydown', function (ev) {
        var k = ev.key, n = -1;
        if (k === 'ArrowRight' || k === 'ArrowDown') n = (i + 1) % tabs.length;
        else if (k === 'ArrowLeft' || k === 'ArrowUp') n = (i - 1 + tabs.length) % tabs.length;
        else if (k === 'Home') n = 0;
        else if (k === 'End') n = tabs.length - 1;
        if (n < 0) return;
        ev.preventDefault(); select(n, true);
      });
    });
  }

  /* ---------------------------------------------------------
     3. AUDIO PLAYER
        Reads whatever <li data-src> rows exist in the markup.
        None present → nothing renders, nothing breaks.
     --------------------------------------------------------- */
  function initPlayer() {
    var bar = $('#player');
    var rows = $$('.tracklist li[data-src]');
    if (!bar || !rows.length) return;

    var audio = new Audio();
    audio.preload = 'none';

    var tracks = rows.map(function (li, i) {
      var record = li.closest('.tracklist').dataset.record || '';
      var title = (li.textContent || '').trim() || 'Track ' + (i + 1);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tl-row';
      btn.setAttribute('aria-current', 'false');
      btn.innerHTML =
        '<span class="tl-ico"><span class="tl-n">' + String(i + 1).padStart(2, '0') + '</span>' + ICON.play + ICON.eq + '</span>' +
        '<span class="tl-name"></span>' +
        '<span class="tl-len">' + (li.dataset.len || '') + '</span>';
      $('.tl-name', btn).textContent = title;
      li.textContent = '';
      li.appendChild(btn);
      return { src: li.dataset.src, title: title, record: record, btn: btn };
    });

    var el = {
      toggle: $('#plToggle'), prev: $('#plPrev'), next: $('#plNext'), close: $('#plClose'),
      title: $('#plTitle'), rec: $('#plRec'), seek: $('#plSeek'), now: $('#plNow'), dur: $('#plDur')
    };
    var cur = -1, seeking = false;

    function clock(s) {
      if (!isFinite(s) || s < 0) s = 0;
      var m = Math.floor(s / 60);
      return m + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    }

    function paint() {
      tracks.forEach(function (t, i) {
        t.btn.setAttribute('aria-current', i === cur ? 'true' : 'false');
        var eq = $('.tl-eq', t.btn);
        if (eq) eq.classList.toggle('paused', i === cur && audio.paused);
      });
      bar.classList.toggle('is-playing', !audio.paused);
      el.toggle.setAttribute('aria-label', audio.paused ? 'Play' : 'Pause');
    }

    function open() {
      if (bar.hidden) {
        bar.hidden = false;
        document.body.classList.add('playing');
        requestAnimationFrame(function () { bar.classList.add('up'); });
      }
    }

    function load(i, autoplay) {
      if (i < 0 || i >= tracks.length) return;
      cur = i;
      var t = tracks[i];
      audio.src = t.src;
      el.title.textContent = t.title;
      el.rec.textContent = t.record;
      el.seek.value = 0; el.seek.style.setProperty('--p', 0);
      el.now.textContent = '0:00'; el.dur.textContent = t.btn.querySelector('.tl-len').textContent || '0:00';
      open();
      if ('mediaSession' in navigator && window.MediaMetadata) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: 'Bob Dunbar', album: t.record });
      }
      if (autoplay) play();
      paint();
    }

    function play() {
      var p = audio.play();
      if (p && p.catch) p.catch(function () {
        el.title.textContent = 'Could not play this track';
        el.rec.textContent = 'Check the file in /audio';
        paint();
      });
    }
    function step(dir) { load((cur + dir + tracks.length) % tracks.length, true); }

    tracks.forEach(function (t, i) {
      t.btn.addEventListener('click', function () {
        if (i === cur) { audio.paused ? play() : audio.pause(); }
        else load(i, true);
      });
    });

    el.toggle.addEventListener('click', function () {
      if (cur < 0) { load(0, true); return; }
      audio.paused ? play() : audio.pause();
    });
    el.prev.addEventListener('click', function () {
      if (audio.currentTime > 3) { audio.currentTime = 0; return; }
      step(-1);
    });
    el.next.addEventListener('click', function () { step(1); });
    el.close.addEventListener('click', function () {
      audio.pause(); bar.classList.remove('up');
      document.body.classList.remove('playing');
      window.setTimeout(function () { bar.hidden = true; }, REDUCE ? 0 : 450);
      cur = -1; paint();
    });

    audio.addEventListener('play', paint);
    audio.addEventListener('pause', paint);
    audio.addEventListener('ended', function () { step(1); });
    audio.addEventListener('loadedmetadata', function () { el.dur.textContent = clock(audio.duration); });
    audio.addEventListener('error', function () {
      el.title.textContent = 'Track unavailable';
      el.rec.textContent = tracks[cur] ? tracks[cur].src : '';
      paint();
    });
    audio.addEventListener('timeupdate', function () {
      if (seeking || !audio.duration) return;
      var q = audio.currentTime / audio.duration;
      el.seek.value = Math.round(q * 1000);
      el.seek.style.setProperty('--p', q.toFixed(4));
      el.seek.setAttribute('aria-valuetext', clock(audio.currentTime) + ' of ' + clock(audio.duration));
      el.now.textContent = clock(audio.currentTime);
    });

    el.seek.addEventListener('input', function () {
      var q = el.seek.value / 1000;
      el.seek.style.setProperty('--p', q.toFixed(4));
      if (audio.duration) {
        el.now.textContent = clock(q * audio.duration);
        el.seek.setAttribute('aria-valuetext', clock(q * audio.duration) + ' of ' + clock(audio.duration));
      }
      seeking = true;
    });
    el.seek.addEventListener('change', function () {
      if (audio.duration) audio.currentTime = (el.seek.value / 1000) * audio.duration;
      seeking = false;
    });

    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler('play', play);
        navigator.mediaSession.setActionHandler('pause', function () { audio.pause(); });
        navigator.mediaSession.setActionHandler('previoustrack', function () { step(-1); });
        navigator.mediaSession.setActionHandler('nexttrack', function () { step(1); });
      } catch (e) { /* older browsers ignore unknown actions */ }
    }
  }

  /* ---------------------------------------------------------
     4. tilt · reveals · counters
     --------------------------------------------------------- */
  function initTilt() {
    if (REDUCE || !window.matchMedia || !window.matchMedia('(hover: hover)').matches) return;
    $$('[data-tilt]').forEach(function (card) {
      var art = $('.disc-art', card);
      if (!art) return;
      card.addEventListener('pointermove', function (ev) {
        var r = card.getBoundingClientRect();
        var px = (ev.clientX - r.left) / r.width - 0.5;
        var py = (ev.clientY - r.top) / r.height - 0.5;
        art.style.transform = 'rotateY(' + (px * 14) + 'deg) rotateX(' + (-py * 14) + 'deg)';
      });
      card.addEventListener('pointerleave', function () { art.style.transform = ''; });
    });
  }

  function reveal(scope, stagger) {
    $$('[data-a]', scope).forEach(function (el, i) {
      if (!REDUCE && stagger) el.style.transitionDelay = Math.min(i * 70, 420) + 'ms';
      el.classList.add('in');
    });
  }

  function count(scope) {
    $$('[data-count]', scope).forEach(function (el) {
      if (el.dataset.done) return;
      el.dataset.done = '1';
      var to = parseFloat(el.dataset.count);
      if (REDUCE) { el.textContent = to; return; }
      var start = null;
      requestAnimationFrame(function step(ts) {
        if (start === null) start = ts;
        var q = Math.min((ts - start) / 1100, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - q, 3)));
        if (q < 1) requestAnimationFrame(step);
      });
    });
  }

  function initReveals() {
    var hero = $('.hero');
    if (hero) reveal(hero, true);
    var sections = $$('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      sections.forEach(function (s) { reveal(s, false); count(s); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        reveal(en.target, true); count(en.target); io.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    sections.forEach(function (s) { io.observe(s); });
  }

  /* ---------------------------------------------------------
     5. nav · progress · menu · scroll-spy
     --------------------------------------------------------- */
  function initNav() {
    var nav = $('#nav'), progress = $('[data-progress]'), doc = document.documentElement;

    function onScroll() {
      if (nav) nav.classList.toggle('scrolled', window.scrollY > 10);
      if (progress) {
        var max = doc.scrollHeight - doc.clientHeight;
        progress.style.transform = 'scaleX(' + (max > 0 ? window.scrollY / max : 0) + ')';
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    var toggle = $('#navToggle'), menu = $('#mobileMenu');
    if (toggle && menu) {
      var setOpen = function (open) {
        menu.classList.toggle('open', open);
        menu.inert = !open;
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      };
      toggle.addEventListener('click', function () { setOpen(!menu.classList.contains('open')); });
      menu.addEventListener('click', function (ev) { if (ev.target.closest('a')) setOpen(false); });
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && menu.classList.contains('open')) { setOpen(false); toggle.focus(); }
      });
      document.addEventListener('click', function (ev) {
        if (!menu.classList.contains('open')) return;
        if (!menu.contains(ev.target) && !toggle.contains(ev.target)) setOpen(false);
      });
      window.addEventListener('resize', function () {
        if (window.innerWidth >= 1000 && menu.classList.contains('open')) setOpen(false);
      });
    }

    // scroll-spy: mark the section you are actually in
    var links = $$('.nav-links a, .mobile-menu a[href^="#"]');
    var byHash = {};
    links.forEach(function (a) {
      var id = a.getAttribute('href');
      if (id && id.length > 1) (byHash[id] = byHash[id] || []).push(a);
    });
    var targets = Object.keys(byHash).map(function (h) { return $(h); }).filter(Boolean);
    if (!targets.length || !('IntersectionObserver' in window)) return;

    var seen = {};
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        seen['#' + en.target.id] = en.isIntersecting ? en.intersectionRatio : 0;
      });
      var best = null, top = 0;
      Object.keys(seen).forEach(function (h) { if (seen[h] > top) { top = seen[h]; best = h; } });
      links.forEach(function (a) { a.removeAttribute('aria-current'); });
      if (best && byHash[best]) byHash[best].forEach(function (a) { a.setAttribute('aria-current', 'true'); });
    }, { threshold: [0, 0.2, 0.45, 0.7], rootMargin: '-15% 0px -45% 0px' });
    targets.forEach(function (t) { spy.observe(t); });
  }

  /* ---------------------------------------------------------
     6. form · copy · year
     --------------------------------------------------------- */
  function initForm() {
    var form = $('#quoteForm');
    if (form) {
      var status = $('[data-status]', form);
      var rules = {
        name: { el: $('#f-name'), err: $('#e-name'), test: function (v) { return v.length > 0; }, msg: 'Add your name so I know who I am talking to.' },
        email: { el: $('#f-email'), err: $('#e-email'), test: function (v) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v); }, msg: 'That email does not look right — check it and try again.' }
      };

      Object.keys(rules).forEach(function (k) {
        var r = rules[k];
        r.el.addEventListener('input', function () {
          if (r.el.getAttribute('aria-invalid') !== 'true') return;
          if (r.test(r.el.value.trim())) { r.el.removeAttribute('aria-invalid'); r.err.textContent = ''; }
        });
      });

      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var bad = null;
        Object.keys(rules).forEach(function (k) {
          var r = rules[k], ok = r.test(r.el.value.trim());
          r.el.setAttribute('aria-invalid', ok ? 'false' : 'true');
          r.err.textContent = ok ? '' : r.msg;
          if (!ok && !bad) bad = r.el;
        });
        if (bad) {
          status.textContent = 'Two things left to fix.';
          status.classList.add('is-error');
          bad.focus();
          return;
        }
        status.classList.remove('is-error');
        status.textContent = 'Opening your email app…';
        var need = form.need.value;
        var body = 'Name: ' + form.name.value.trim() +
                   '\nEmail: ' + form.email.value.trim() +
                   '\nNeed: ' + need +
                   '\n\n' + (form.details.value.trim() || 'The project: ');
        window.location.href = 'mailto:bob@bobdunbarmusic.com?subject=' +
          encodeURIComponent('Project — ' + need) + '&body=' + encodeURIComponent(body);
        window.setTimeout(function () {
          status.textContent = 'No email app? Write to bob@bobdunbarmusic.com directly.';
        }, 2500);
      });
    }

    $$('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var text = btn.dataset.copy, done = function () {
          btn.classList.add('done');
          window.setTimeout(function () { btn.classList.remove('done'); }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () {});
        } else {
          var ta = document.createElement('textarea');
          ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); done(); } catch (e) { /* nothing to do */ }
          document.body.removeChild(ta);
        }
      });
    });

    var year = $('[data-year]');
    if (year) year.textContent = new Date().getFullYear();
  }

  function boot() {
    initNav(); initForge(); initTabs(); initPlayer(); initTilt(); initReveals(); initForm();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
