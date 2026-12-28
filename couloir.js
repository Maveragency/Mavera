/* MAVERA : le couloir de lumière (ouverture) et la salle des films */
(() => {
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, doux = (a, b, x) => { const k = borne((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const CALME = matchMedia('(prefers-reduced-motion: reduce)').matches, SOURIS = matchMedia('(pointer: fine)').matches, ECO = navigator.connection?.saveData;

/* =============== 1. Le couloir =============== */
const FILMS = [
  { f: 'flacon', c: [.98, .60, .27] },
  { f: 'nuit', c: [.36, .33, 1] },
  { f: 'chaise', c: [1, .80, .30] },
];
const MURS = ['chaise', 'nuit', 'flacon', 'photo', 'lisez', 'test', 'idee', 'secondes'];
const toile = $('#couloir'), hero = $('#hero'), idee = $('#idee'), choix = $$('.choix button');
const gl = toile.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float; out vec4 o;
uniform vec2 R, dec, PS, S; uniform float f, T, allume, front, bascule, fin, motA, px; uniform vec3 cam, tA, tB, regard; uniform vec4 P, M;
uniform sampler2D vA, vB, mot, murs;
const float D = 3.4, PENTE = .354;
float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 teinte(float z){ return mix(tA, tB, smoothstep(front - 2.5, front + 2.5, z)); }
float boite(vec2 q, vec2 b, float r){ vec2 d = abs(q) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
/* murs, plafond : barres de lumière inclinées comme le logo, affiches entre elles */
vec3 parois(vec3 ro, vec3 rd, float flou){
  float tx = (S.x - (rd.x > 0. ? ro.x : -ro.x)) / max(abs(rd.x), 1e-4), ty = rd.y > 1e-4 ? (S.y - ro.y) / rd.y : 1e4;
  float t = min(tx, ty); vec3 p = ro + rd * t; bool mur = tx < ty;
  vec3 c0 = teinte(p.z), c;
  float s = (mur ? p.z + p.y * PENTE : p.z + S.y * PENTE), u = s / D, d = abs(fract(u) - .5) * D;
  float pied = t * px / max(mur ? abs(rd.x) : abs(rd.y), .03) + flou * .02, r = .028;
  float coeur = smoothstep(r + pied, max(r - pied, 0.), d) * min(1., 1.3 * r / (pied + r * .3));
  c = vec3(.010, .011, .026) + c0 * (exp(-d * 5.5) * .40 + exp(-d * 1.5) * .15) * (mur ? 1. : .55) + mix(c0, vec3(1.), .62) * coeur * 1.5;
  if (mur) {
    float n = floor(u + .5), z0 = n * D - 1.55 * PENTE; vec2 q = vec2(p.z - z0, p.y - 1.55), b = vec2(.66, 1.17); float sd = boite(q, b, .08);
    if (n > 3.) {
      vec2 uv = vec2(rd.x > 0. ? .5 - q.x / b.x * .5 : .5 + q.x / b.x * .5, .5 - q.y / b.y * .5);
      float k = mod(n * 3. + (rd.x > 0. ? 4. : 0.), 8.), lod = log2(max(1., 210. * t * px / sqrt(max(abs(rd.x), .05)))) + flou;
      vec3 a = textureLod(murs, (vec2(mod(k, 4.), floor(k / 4.)) + clamp(uv, .012, .988)) * vec2(.25, .5), lod).rgb;
      c = mix(c, a * .92, smoothstep(pied, -pied, sd)); c += c0 * .16 * exp(-max(sd, 0.) * 5.);
    }
  }
  c *= smoothstep(p.z - 1.5, p.z + .5, allume);
  float dist = max(t * abs(rd.z), 0.); vec3 fond = teinte(ro.z + 30.) * (.085 + fin * .9 * exp(-length(rd.xy / rd.z) * 3.2)) * smoothstep(8., 30., allume);
  return mix(fond, c, exp(-dist * .050));
}
/* le mot et l'écran, au-dessus de ce qui est derrière eux */
vec3 objets(vec3 c, vec3 ro, vec3 rd, float tmax, float flou){
  float t = (M.w - ro.z) / rd.z;
  if (motA > 0. && t > 0. && t < tmax) {
    vec3 p = ro + rd * t; vec2 uv = vec2(p.x / M.z + .5, (p.y - M.x) / M.y);
    if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) {
      float a = textureLod(mot, vec2(uv.x, 1. - uv.y), flou + log2(max(1., 2048. / M.z * t * px))).r * motA * smoothstep(.2, 1.4, t) * smoothstep(2., 7., allume);
      vec3 c0 = teinte(M.w); c = mix(c, mix(vec3(.95, .95, 1.), c0, .16 + .34 * (1. - uv.y)) * (.62 + .38 * uv.y), a);
    }
  }
  vec3 a = ro - P.xyz, d = rd; float cs = cos(P.w), sn = sin(P.w); mat2 m = mat2(cs, sn, -sn, cs); a.xz = m * a.xz; d.xz = m * d.xz;
  t = -a.z / d.z; vec3 c0 = teinte(P.z); float vie = smoothstep(P.z - 1., P.z + 2., allume);
  if (t > 0. && t < tmax) {
    vec2 q = a.xy + d.xy * t; float sd = boite(q, PS, .11), pied = t * px + flou * .012, pres = smoothstep(.05, .55, t);
    c += c0 * (.30 * exp(-max(sd, 0.) * 3.2) + .10 * exp(-max(sd, 0.) * 1.1)) * vie * pres;
    float t2 = (.055 - a.z) / d.z; vec2 q2 = a.xy + d.xy * t2; float sd2 = boite(q2, PS, .11);     /* épaisseur */
    c = mix(c, mix(vec3(.05), c0, .5), smoothstep(pied, -pied, sd2) * vie * pres);
    vec2 uv = clamp(q / (PS - .022) * vec2(.5, -.5) + .5, 0., 1.); float lod = flou + log2(max(1., 540. / (2. * PS.x) * t * px));
    vec3 e = textureLod(vA, uv, lod).rgb;
    if (bascule > 0.) { float k = uv.x * .74 + (1. - uv.y) * .26, v = bascule * 1.3 - .15; e = mix(e, textureLod(vB, uv, lod).rgb, smoothstep(v + .012, v - .012, k)); e += mix(tB, vec3(1.), .5) * exp(-abs(k - v) * 38.) * .9; }
    vec3 bord = vec3(.02) + c0 * .55 * smoothstep(-.012, 0., sd);
    e = mix(e, bord, smoothstep(-.022 - pied, -.022 + pied, sd));
    c = mix(c, e, smoothstep(pied, -pied, sd) * vie * pres);
  }
  return c;
}
void main(){
  vec2 p = (gl_FragCoord.xy * 2. - R) / R.y - dec; vec3 rd = normalize(vec3(p, f));
  float c1 = cos(regard.x), s1 = sin(regard.x); rd.xz = mat2(c1, -s1, s1, c1) * rd.xz; rd.y += regard.y; rd = normalize(rd);
  vec3 c; float tm = 1e5; float ts = rd.y < 0. ? -cam.y / rd.y : 1e5; vec3 sol = cam + rd * ts;
  if (rd.y < 0. && abs(sol.x) < S.x) {
    tm = ts; vec3 rr = vec3(rd.x, -rd.y, rd.z); float fr = pow(1. - abs(rd.y), 3.5), flou = 1.1 + 1.6 * clamp(ts * .16, 0., 1.);
    vec3 re = objets(parois(sol, rr, flou), sol, rr, 1e5, flou + .6);
    vec3 c0 = teinte(sol.z); float mare = exp(-length((sol.xz - P.xz) * vec2(1., .8)) * 1.25), bords = exp(-(S.x - abs(sol.x)) * 1.5) * (.5 + .5 * cos(sol.z / D * 6.2832 + 3.1416));
    c = vec3(.006, .007, .018) + re * mix(.30, .74, fr) + c0 * (mare * .26 + bords * .15) * smoothstep(1., 5., allume);
    c = mix(teinte(cam.z + 30.) * (.085 + fin * .9 * exp(-length(rd.xy / rd.z) * 3.2)) * smoothstep(8., 30., allume), c, exp(-max(sol.z - cam.z, 0.) * .050));
  } else c = parois(cam, rd, 0.);
  c = objets(c, cam, rd, tm, 0.);
  vec2 e = gl_FragCoord.xy / R - .5; c *= 1. - dot(e, e) * .55; c += (h(gl_FragCoord.xy + fract(T) * 73.) - .5) / 110.;
  o = vec4(c, 1.);
}`;

let couloir = null;
function demarre() {
  const prg = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(prg, x); }
  gl.linkProgram(prg); if (!gl.getProgramParameter(prg, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prg), gl.getAttachedShaders(prg).map(x => gl.getShaderInfoLog(x)).join('\n')); return false; }
  gl.useProgram(prg); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const ap = gl.getAttribLocation(prg, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const n of ['R', 'dec', 'PS', 'S', 'f', 'T', 'allume', 'front', 'bascule', 'fin', 'motA', 'px', 'cam', 'tA', 'tB', 'regard', 'P', 'M', 'vA', 'vB', 'mot', 'murs']) U[n] = gl.getUniformLocation(prg, n);
  const texture = src => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (src) envoie(t, src); else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([4, 5, 14, 255])); gl.generateMipmap(gl.TEXTURE_2D); } return t; };
  const envoie = (t, src) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); };
  const image = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

  /* mot géant */
  const cm = document.createElement('canvas'); cm.width = 2048; cm.height = 400; const gm = cm.getContext('2d'); let ratio = 5.4; const tMot = texture();
  const ecritMot = () => { gm.fillStyle = '#000'; gm.fillRect(0, 0, 2048, 400); gm.fillStyle = '#fff'; gm.textAlign = 'center'; gm.font = '800 400px Bricolage'; const t = 400 * 2010 / gm.measureText('MAVERA').width; gm.font = `800 ${t}px Bricolage`; const m = gm.measureText('MAVERA'), hh = m.actualBoundingBoxAscent; cm._h = hh; const c2 = document.createElement('canvas'); c2.width = 2048; c2.height = Math.ceil(hh + 16); const g2 = c2.getContext('2d'); g2.fillStyle = '#000'; g2.fillRect(0, 0, 2048, c2.height); g2.fillStyle = '#fff'; g2.textAlign = 'center'; g2.font = gm.font; g2.fillText('MAVERA', 1024, hh + 8); ratio = 2048 / c2.height; envoie(tMot, c2); mesure(); };
  /* affiches des murs */
  const ca = document.createElement('canvas'); ca.width = 1080; ca.height = 960; const ga = ca.getContext('2d'); const tMurs = texture();
  const posters = () => Promise.all(MURS.map((n, i) => image(`media/${n}.jpg`).then(im => im && ga.drawImage(im, (i % 4) * 270, Math.floor(i / 4) * 480, 270, 480)))).then(() => envoie(tMurs, ca));

  FILMS.forEach((F, i) => { F.t = texture(); image(`media/${F.f}-debut.jpg`).then(im => { if (im && !F.vu) envoie(F.t, im); }); });
  const lance = i => { const F = FILMS[i]; if (CALME || ECO) return; if (!F.v) { const v = F.v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto', src: `media/${F.f}-boucle.mp4` }); v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); const n = () => { F.neuf = true; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(n); }; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(n); else F.sans = true; } F.v.play().catch(() => {}); };
  const rafraichit = i => { const F = FILMS[i], v = F.v; if (v && v.readyState >= 2 && (F.neuf || (F.sans && !v.paused))) { F.neuf = false; F.vu = true; envoie(F.t, v); } };

  /* cadrage calculé sur la mise en page réelle */
  let L, HH, ech = Math.min(devicePixelRatio || 1, innerWidth <= 820 ? 2 : 1.5), cadre = { f: 1.8, y: 0 }, bas = 1, finIdee = 3.3;
  const PS = [.62, 1.102], ZP = 3, YC = 1.16; let largMot = 8, demi = 4.4, mobile = false, basMot = 1.4;
  function mesure() {
    const l = toile.clientWidth, h = toile.clientHeight; mobile = innerWidth <= 820; const vh = innerHeight;
    if (!L || Math.abs(l - L) > 1 || Math.abs(h - HH) > 130 || !mobile) { L = l; HH = h; toile.width = Math.round(L * ech); toile.height = Math.round(HH * ech); }
    let haut, bass; if (mobile) { haut = 116; bass = $('.choix').offsetTop + 46; } else { haut = 92; bass = vh * .80; }
    const hp = Math.max(170, Math.min(bass - haut, mobile ? Math.min(620, L * 1.22) : 760)), cy = (haut + bass) / 2; cadre = { f: hp / HH * ZP / PS[1], y: 1 - 2 * cy / HH };
    const vis = 2 * 5 * (L / HH) / cadre.f; largMot = Math.min(vis * .93, 10.4); demi = mobile ? 1.72 : borne(largMot / 2 + .12, 2.4, 5.4); if (mobile) { const hm = largMot / ratio, ph = hm * cadre.f / 5 * HH / 2, y = cy - hp / 2 + ph * .30; basMot = YC + 5 / cadre.f * (1 - 2 * y / HH - cadre.y); } bas = hero.offsetHeight / vh; finIdee = (idee.offsetTop + idee.offsetHeight) / vh;
  }
  addEventListener('resize', mesure); mesure(); document.fonts.load('800 100px Bricolage').then(ecritMot, ecritMot); posters();
  new ResizeObserver(mesure).observe(document.body);

  /* changement de film : la couleur arrive du fond du couloir */
  let a = 0, b = 0, tBascule = -9, depuis = performance.now(), auto = true;
  function va(i, main) { if (main) auto = false; if (i === b) return; if (a !== b) a = b; b = i; tBascule = performance.now(); depuis = tBascule; if (FILMS[i].v) FILMS[i].v.currentTime = 0; lance(i); marque(); }
  const marque = () => choix.forEach((x, k) => { x.setAttribute('aria-pressed', k === b); x.classList.toggle('auto', auto && !CALME); });
  choix.forEach((x, k) => x.addEventListener('click', () => { va(k, true); marque(); })); marque(); lance(0);
  addEventListener('touchstart', () => lance(b), { once: true, passive: true });

  let mx = 0, my = 0, sx = 0, sy = 0, v = scrollY / innerHeight, prec = 0, t0 = performance.now(), op = -1, cumul = 0, n = 0, actif = true;
  if (SOURIS) addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  const chemin = v => v < 1 ? 2.9 * v ** 1.9 : 2.9 + 5.5 * (v - 1) + 2.0 * (v - 1) ** 2;
  function peint(maint) {
    const T = CALME ? 4 : (maint - t0) / 1000, va1 = mobile ? v * 1.9 : v, k = doux(0, .8, va1), ba = CALME ? borne((maint - tBascule) / 10) : borne((maint - tBascule) / 1300);
    if (a !== b && ba >= 1) { if (FILMS[a].v && a !== b) FILMS[a].v.pause(); a = b; }
    const enc = a !== b, e = ba * ba * (3 - 2 * ba); rafraichit(a); if (enc) rafraichit(b);
    const w = toile.width, h = toile.height; gl.viewport(0, 0, w, h);
    const f = mix(cadre.f, mobile ? 1.35 : 1.6, k), der = CALME ? 0 : 1, camx = (sx * .34 + Math.sin(T * .31) * .06 * der) * (1 - k), camz = chemin(va1) + (CALME ? 0 : Math.sin(T * .23) * .05 * (1 - k)) - (CALME ? 0 : 1.1 * Math.pow(1 - borne(T / 2.2), 3));
    gl.uniform2f(U.R, w, h); gl.uniform2f(U.dec, 0, mix(cadre.y, 0, k)); gl.uniform2f(U.PS, ...PS); gl.uniform2f(U.S, demi, mobile ? 4.2 : 3.9); gl.uniform1f(U.f, f); gl.uniform1f(U.px, 2 / h / f); gl.uniform1f(U.T, T % 100);
    gl.uniform1f(U.allume, CALME ? 99 : camz + Math.pow(T * 1.5, 2.1) * 1.6); gl.uniform1f(U.front, enc ? mix(camz + 24, camz - 3, e) : 99 + camz); gl.uniform1f(U.bascule, enc ? borne(e * 1.9 - .85) : 0); gl.uniform1f(U.fin, doux(finIdee - 2.2, finIdee - .7, v)); gl.uniform1f(U.motA, 1);
    gl.uniform3f(U.cam, camx, YC + sy * -.05 * (1 - k), camz); gl.uniform3f(U.regard, -camx * .16 + sx * .02, -sy * .012, 0); gl.uniform3f(U.tA, ...FILMS[a].c); gl.uniform3f(U.tB, ...FILMS[b].c);
    gl.uniform4f(U.P, 0, YC, ZP, ((mobile ? .16 : .20) * Math.sin(T * .5 + .6) * der - sx * .16) * (1 - doux(0, .55, va1))); const hm = largMot / ratio; gl.uniform4f(U.M, mobile ? basMot : YC + (.42) - hm / 2, hm, largMot, 5);
    [[U.vA, FILMS[a].t], [U.vB, FILMS[b].t], [U.mot, tMot], [U.murs, tMurs]].forEach(([u, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); }); gl.activeTexture(gl.TEXTURE0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function boucle(maint) {
    if (!actif) return; requestAnimationFrame(boucle); const dt = Math.min(.05, (maint - prec) / 1000 || 0), cible = scrollY / innerHeight; prec = maint;
    v = CALME || Math.abs(cible - v) > 2.5 ? cible : v + (cible - v) * (1 - Math.exp(-dt * 9)); sx += (mx - sx) * .05; sy += (my - sy) * .05;
    const o = 1 - doux(finIdee - .95, finIdee - .45, v); if (o !== op) { op = o; toile.style.opacity = o; toile.style.visibility = o ? 'visible' : 'hidden'; window.__couvert = o === 1; }
    if (!o) { FILMS.forEach(F => F.v && !F.v.paused && F.v.pause()); return; } if (FILMS[b].v?.paused && v < 1.2) lance(b); if (v > 1.2) FILMS.forEach(F => F.v && !F.v.paused && F.v.pause());
    if (auto && !CALME && v < .5 && maint - depuis > 6000) va((b + 1) % FILMS.length);
    if (document.readyState === 'complete' && T0 && maint - t0 > 2500) { T0 = false; lance(1); FILMS[1].v?.pause(); }
    peint(maint);
    if (maint - t0 > 2500 && n < 60) { cumul += dt; if (++n === 60 && cumul / 60 > .0225 && ech > .7) { ech *= .72; n = 0; cumul = 0; L = 0; mesure(); } }
  }
  let T0 = true;
  document.addEventListener('visibilitychange', () => { actif = !document.hidden; if (actif) { prec = performance.now(); requestAnimationFrame(boucle); } });
  requestAnimationFrame(boucle);
  toile.addEventListener('webglcontextlost', () => { document.documentElement.classList.add('sanscouloir'); window.__couvert = false; });
  return { peint: (vv, i) => { v = vv; a = b = i ?? b; t0 = performance.now() - 9000; peint(performance.now()); } };
}
if (gl) couloir = demarre();
if (!couloir) document.documentElement.classList.add('sanscouloir'); else window.__couloir = couloir;

/* =============== 2. La salle des films =============== */
const salle = $('.salle'); if (!salle) return;
const liens = $$('.bande a'), fonds = $$('.fond', salle), cadres = $$('.cadre', salle), geant = $('.geant', salle), nom = $('.fiche h3'), num = $('.num'), lire = $('.lire'), bande = $('.bande');
let ici = -1, k = 0, visible = false, son = false; const MOB = () => innerWidth <= 820, tel = l => l.getAttribute('href').replace('media/', 'media/tel/'), affiche = l => tel(l).replace('.mp4', '.jpg');
const vid = c => $('video', c), rgb = l => l.dataset.c.split(',').map(Number);
const PENTE = 'polygon(var(--g0) 0, var(--d0) 0, var(--d1) 100%, var(--g1) 100%)';
function ajuste() { /* le titre se partage de part et d'autre de l'écran : il reste toujours lisible */
  const m = innerWidth <= 820, [a, b] = geant.children; if (!b) return; geant.style.fontSize = '100px'; const la = a.getBoundingClientRect().width || 1, lb = b.getBoundingClientRect().width || 1, lp = $('.podium').offsetWidth;
  const place = (innerWidth - lp) / 2 - Math.max(22, innerWidth * .032); geant.style.fontSize = (m ? Math.min(100 * innerWidth * .88 / (la + lb + 26), Math.min(innerHeight * .125, 84)) : Math.min(100 * place / Math.max(la, lb), innerHeight * .30)) + 'px'; geant.style.setProperty('--trou', m ? (a.textContent.endsWith('-') ? '0em' : '.24em') : lp + innerWidth * .028 + 'px');
}
function arrete() { son = false; salle.classList.remove('joue'); for (const c of cadres) { const v = vid(c); v.pause(); v.controls = false; v.muted = true; } lire.lastElementChild.textContent = 'Lire avec le son'; }
function apercu() { if (son || !visible || CALME || ECO || !(SOURIS || MOB())) return; const v = vid(cadres[k]); if (v.dataset.plein) { delete v.dataset.plein; v.src = tel(liens[ici]); } v.muted = true; v.loop = true; v.preload = 'auto'; v.play().catch(() => {}); }
function montre(i, sens = 1, anime = true) {
  i = (i + liens.length) % liens.length; if (i === ici) return; arrete(); const l = liens[i], vieux = cadres[k], [r, g, b] = rgb(l); ici = i; k ^= 1; const neuf = cadres[k], v = vid(neuf), titre = l.dataset.nom;
  delete v.dataset.plein; v.poster = MOB() ? affiche(l) : $('img', l).getAttribute('src'); v.preload = 'none'; v.src = MOB() ? tel(l) : l.getAttribute('href'); if (MOB()) for (const s of [1, -1]) new Image().src = affiche(liens[(i + s + liens.length) % liens.length]); neuf.dataset.i = i; neuf.inert = false; vieux.inert = true; neuf.style.zIndex = 2; vieux.style.zIndex = 1;
  salle.style.setProperty('--c', `${r},${g},${b}`); const F = fonds[k], G = fonds[k ^ 1]; F.style.setProperty('--f', `${r},${g},${b}`); F.style.zIndex = 1; G.style.zIndex = 0;
  nom.textContent = titre; num.textContent = `${String(i + 1).padStart(2, '0')} / ${liens.length}`; const [ta, tb] = l.dataset.titre.split('|'); geant.innerHTML = ''; const sp = [ta, tb].map(t => { const s = document.createElement('span'); s.textContent = t; geant.append(s); return s; }); ajuste();
  liens.forEach((x, n) => x.toggleAttribute('aria-current', n === i)); const cx = l.offsetLeft - bande.clientWidth / 2 + l.offsetWidth / 2; bande.scrollTo({ left: cx, behavior: anime && !CALME ? 'smooth' : 'auto' });
  const o = { duration: anime && !CALME ? 950 : 1, easing: 'cubic-bezier(.16,.9,.16,1)', fill: 'both' }, d = sens > 0;
  neuf.animate([{ transform: `translateX(${sens * 62}vw) rotateY(${-sens * 58}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], o); vieux.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-sens * 62}vw) rotateY(${sens * 58}deg)`, opacity: 0 }], { ...o, duration: o.duration * .8 });
  F.animate(d ? [{ clipPath: 'polygon(140% 0,140% 0,100% 100%,100% 100%)' }, { clipPath: 'polygon(0% 0,140% 0,100% 100%,-40% 100%)' }] : [{ clipPath: 'polygon(0% 0,0% 0,-40% 100%,-40% 100%)' }, { clipPath: 'polygon(0% 0,140% 0,140% 100%,-40% 100%)' }], o);
  sp.forEach((s, n) => s.animate([{ transform: `translateX(${(n ? -1 : 1) * 9}vw)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { ...o, delay: anime && !CALME ? 160 : 0 })); reflet(true); if (anime) setTimeout(apercu, 700);
}
function joue() {
  const v = vid(cadres[k]); if (son && !v.paused) { v.pause(); return; } if (!son) { son = true; v.loop = false; if (MOB()) { v.dataset.plein = 1; v.src = liens[ici].getAttribute('href'); } try { v.currentTime = 0; } catch {} }
  salle.classList.add('joue'); v.muted = false; v.controls = !MOB(); v.preload = 'auto'; v.play().catch(() => {}); lire.lastElementChild.textContent = 'Pause';
}
cadres.forEach(c => { const v = vid(c); v.addEventListener('ended', () => { arrete(); v.load(); if (MOB()) setTimeout(apercu, 500); }); v.addEventListener('pause', () => { if (son) lire.lastElementChild.textContent = 'Reprendre'; }); v.addEventListener('play', () => { if (son) lire.lastElementChild.textContent = 'Pause'; }); $('.voile', c).addEventListener('click', joue); });
lire.addEventListener('click', joue); $('.prec').addEventListener('click', () => montre(ici - 1, -1)); $('.suiv').addEventListener('click', () => montre(ici + 1, 1));
liens.forEach((l, i) => l.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); montre(i, i > ici ? 1 : -1); }));
salle.addEventListener('keydown', e => { if (e.target.tagName === 'VIDEO') return; if (e.key === 'ArrowRight') { e.preventDefault(); montre(ici + 1, 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); montre(ici - 1, -1); } });
let x0 = null, y0 = 0; const podium = $('.podium'); podium.addEventListener('touchstart', e => { x0 = son && !MOB() ? null : e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
podium.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) { e.preventDefault(); montre(ici + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); } });
/* reflet au sol : la vraie image du film, retournée */
let dernier = 0;
function reflet(force) { if (MOB()) return; for (const c of cadres) { const r = $('canvas', c), g = r.getContext('2d'), v = vid(c), i = c.dataset.i; if (i === undefined) continue; const src = v.readyState >= 2 && (!v.paused || v.currentTime > 0) ? v : $('img', liens[i]); try { g.drawImage(src, 0, 0, r.width, r.height); } catch {} } }
function suit(t) { if (!visible) return; requestAnimationFrame(suit); if (t - dernier > 50) { dernier = t; reflet(); } }
if (SOURIS && !CALME) salle.addEventListener('pointermove', e => { podium.style.setProperty('--ry', ((e.clientX / innerWidth - .5) * 12).toFixed(2) + 'deg'); podium.style.setProperty('--rx', ((.5 - e.clientY / innerHeight) * 5).toFixed(2) + 'deg'); }, { passive: true });
new IntersectionObserver(([e]) => { const av = visible; visible = e.isIntersecting; if (visible && !av) { requestAnimationFrame(suit); apercu(); } if (!visible) { const v = vid(cadres[k]); v.pause(); if (son) arrete(); } }, { threshold: .35 }).observe(salle);
$$('.bande img').forEach(i => i.addEventListener('load', () => reflet()));
addEventListener('resize', ajuste); document.fonts.ready.then(ajuste); montre(0, 1, false);
})();
