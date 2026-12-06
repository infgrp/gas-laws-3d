// ═════════════════════════ 보일·샤를 법칙과 이상 기체 실험실 ═════════════════════════
const H = String.raw;   // 수식(KaTeX)의 역슬래시를 그대로 둔다
const v3 = (x, y, z = 0) => new V(x, y, z);
camera.lowerRadiusLimit = 1; camera.upperRadiusLimit = 170;
let WT = 0;   // 멈춰 있어도 흐르는 시계

// ───────── KaTeX: 설명판·자막·이름표의 $…$ 를 수식으로 ─────────
const KX = { ok: false };
const MATH_OPT = { delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }], throwOnError: false };
function math(el) { if (KX.ok && el && el.textContent.indexOf("$") >= 0) { try { renderMathInElement(el, MATH_OPT); } catch (e) { /* 무시 */ } } }
(function loadKatex() {
  const base = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/";
  const l = document.createElement("link"); l.rel = "stylesheet"; l.href = base + "katex.min.css"; document.head.appendChild(l);
  const s1 = document.createElement("script"); s1.src = base + "katex.min.js";
  s1.onload = () => { const s2 = document.createElement("script"); s2.src = base + "contrib/auto-render.min.js"; s2.onload = () => { KX.ok = true; ["panel", "cap", "tags"].forEach((id) => math($(id))); }; document.head.appendChild(s2); };
  document.head.appendChild(s1);
})();
const mathObs = new MutationObserver((ms) => { if (!KX.ok) return; const seen = new Set(); for (const m of ms) { const el = m.target.nodeType === 1 ? m.target : m.target.parentElement; if (el && !seen.has(el)) { seen.add(el); math(el); } } });
["panel", "cap", "tags"].forEach((id) => mathObs.observe($(id), { childList: true, subtree: true }));

// ───────── 공용 도구 ─────────
const lg = (a) => `<div class="legend">${a.map(([c, n]) => `<span><i style="background:${c}"></i>${n}</span>`).join("")}</div>`;
function hlRows(id, i, map) { const el = $(id); if (!el) return; el.querySelectorAll("tr[data-s]").forEach((r) => { const m = map(+r.dataset.s); r.classList.toggle("hl", m === i || (m instanceof Array && m.includes(i))); }); }
const hsh = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + 0.5) * 43758.5453; return s - Math.floor(s); };
const fx = (x, d = 2) => x.toFixed(d).replace("-", "−");
let TRASH = [];
const keep = (x) => { TRASH.push(x); return x; };
function sweep() { TRASH.forEach((x) => { try { x.dispose(); } catch (e) { /* 무시 */ } }); TRASH = []; PTS.length = 0; stars(); }
function emat(hex, a = 1) { const m = keep(new B.StandardMaterial("em", scene)); m.disableLighting = true; m.emissiveColor = C3.FromHexString(hex); m.diffuseColor = C3.Black(); m.specularColor = C3.Black(); if (a < 1) m.alpha = a; m.backFaceCulling = false; return m; }
function ball(d, pos, mat, info, seg = 20) { const m = B.MeshBuilder.CreateSphere("b", { diameter: d, segments: seg }, scene); m.material = mat; m.position.copyFrom(pos); if (info) m.metadata = { info }; else m.isPickable = false; return m; }
function box(w, h, d, pos, mat, info) { const m = B.MeshBuilder.CreateBox("bx", { width: w, height: h, depth: d }, scene); m.position.copyFrom(pos); m.material = mat; if (info) m.metadata = { info }; else m.isPickable = false; return m; }
function cyl(d, h, pos, mat, info, o = {}) { const m = B.MeshBuilder.CreateCylinder("cy", { diameter: d, height: h, tessellation: o.tess ?? 40, diameterTop: o.dt, diameterBottom: o.db }, scene); m.position.copyFrom(pos); m.material = mat; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; if (info) m.metadata = { info }; else m.isPickable = false; return m; }
function vcMat(e = 0.25) { const m = keep(new B.StandardMaterial("vc", scene)); m.diffuseColor = C3.White(); m.emissiveColor = new C3(e, e, e); m.specularColor = new C3(0.25, 0.25, 0.25); return m; }   // 색 = 인스턴스 색(빛을 받는 재질)
function glassMat() { const m = keep(new B.StandardMaterial("gls", scene)); m.diffuseColor = C3.FromHexString("#9fc8e8"); m.emissiveColor = C3.FromHexString("#0b1a2a"); m.specularColor = new C3(0.9, 0.9, 0.9); m.specularPower = 90; m.alpha = 0.1; m.backFaceCulling = false; m.disableDepthWrite = true;
  const ef = new B.FresnelParameters(); ef.bias = 0.1; ef.power = 2.5; ef.leftColor = C3.FromHexString("#5d8fb8"); ef.rightColor = C3.Black(); m.emissiveFresnelParameters = ef;
  const of = new B.FresnelParameters(); of.bias = 0.15; of.power = 2.2; of.leftColor = new C3(0.75, 0.75, 0.75); of.rightColor = new C3(0.08, 0.08, 0.08); m.opacityFresnelParameters = of; return m; }
const noGlow = (m) => { if (glow) glow.addExcludedMesh(m); return m; };
function setGlow() { if (glow) { glow.intensity = 0.55; } }
const wire = (path, r, mat, info) => tube(path, () => r, mat, info, 10);
// 점 구름: 더해지며 빛나는 둥근 점
B.Effect.ShadersStore.ptsVertexShader = `precision highp float;
attribute vec3 position; attribute vec4 color;
uniform mat4 worldViewProjection; uniform float ps, size, alpha;
varying vec4 vC;
void main() { gl_Position = worldViewProjection * vec4(position, 1.0); gl_PointSize = clamp(size * ps / gl_Position.w, 1.5, 40.0); vC = vec4(color.rgb, color.a * alpha); }`;
B.Effect.ShadersStore.ptsFragmentShader = `precision highp float;
varying vec4 vC;
void main() { vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; float k = 1.0 - r; gl_FragColor = vec4(vC.rgb, vC.a * k * k); }`;
const PTS = [];
scene.onBeforeRenderObservable.add(() => { const pm = camera.getProjectionMatrix(); if (!pm) return; const ps = pm.m[5] * engine.getRenderHeight() * 0.5; for (const m of PTS) m.setFloat("ps", ps); });
function pts(pos, col, size, alpha = 1) {
  const n = pos.length / 3, m = new B.Mesh("pts", scene), idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i;
  m.setVerticesData(B.VertexBuffer.PositionKind, pos, false); m.setVerticesData(B.VertexBuffer.ColorKind, col, false, 4); m.setIndices(idx);
  const mat = new B.ShaderMaterial("ptsM", scene, "pts", { attributes: ["position", "color"], uniforms: ["worldViewProjection", "ps", "size", "alpha"], needAlphaBlending: true });
  mat.pointsCloud = true; mat.alphaMode = B.Engine.ALPHA_ADD; mat.backFaceCulling = false; mat.disableDepthWrite = true;
  mat.setFloat("size", size); mat.setFloat("alpha", alpha); mat.setFloat("ps", 500);
  m.material = mat; m.isPickable = false; m.alwaysSelectAsActiveMesh = true; PTS.push(mat); keep(mat);
  if (glow) glow.addExcludedMesh(m);
  return m;
}
function stars() {   // 먼 별빛 배경
  const N = 2200, P = new Float32Array(N * 3), C = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    const z = hsh(i, 1) * 2 - 1, a = hsh(i, 5) * 2 * Math.PI, q = Math.sqrt(1 - z * z), r = 300 + 120 * hsh(i, 2), w = hsh(i, 3), c = w < 0.15 ? [1, 0.85, 0.7] : w < 0.3 ? [0.7, 0.85, 1] : [0.9, 0.93, 1];
    P.set([q * Math.cos(a) * r, z * r, q * Math.sin(a) * r], i * 3); C.set([c[0], c[1], c[2], 0.3 + 0.6 * hsh(i, 4) ** 3], i * 4);
  }
  return pts(P, C, 1.3, 0.8);
}
// 좁은 화면(세로로 긴 3D 창)에서는 옆으로 넓은 장면이 잘리지 않도록 카메라를 뒤로 뺀다
function fitR(r) { const asp = canvas.clientWidth / Math.max(1, canvas.clientHeight); return r * Math.pow(Math.max(1, 1.35 / asp), 0.85); }
function camFit(c, ms) { camTo(c[0], fitR(c[1]), c[2], c[3], ms); }

// ═════════════════════════ 기체 분자 엔진 ═════════════════════════
// 분자의 중심은 반지름 RC, 높이 0 ~ h 인 원기둥 안에서 움직인다(벽·바닥·피스톤에서 탄성 충돌).
// 부피 V = 넓이 × h 를 L로, 분자 300개를 1 mol 로 놓고, 압력은 벽이 받은 충격량에서 잰다.
const RC = 4, HMIN = 1.6, HMAX = 15.5, RM = 0.07, RD = 0.17;   // RM: 충돌 반지름(작게), RD: 그린 반지름
const NMAX = 450, N0 = 300, R_GAS = 0.082, HZ = 120, DT = 1 / HZ;
const AREA = Math.PI * RC * RC, LPU = 24.6 / (AREA * 8);   // 1 mol · 300 K · 1 atm → V = 24.6 L → h = 8
const CV = 64 / (3 * 300);                                  // 300 K 에서 v_rms = 8 (장면 단위/초)
const KAP = R_GAS / (N0 * LPU * CV);                         // 장면의 압력 → atm
const vrmsOf = (T) => Math.sqrt(3 * CV * T);
const VofH = (h) => AREA * h * LPU, HofV = (v) => v / (AREA * LPU);
const PW = HZ;   // 압력은 최근 1초 동안의 충격량으로 잰다
const INL = [-0.8, -0.6];   // 밸브(분자를 넣고 빼는 곳)의 방향 (x, z)
class Gas {
  constructor(seedv) {
    this.x = new Float32Array(NMAX); this.y = new Float32Array(NMAX); this.z = new Float32Array(NMAX);
    this.vx = new Float32Array(NMAX); this.vy = new Float32Array(NMAX); this.vz = new Float32Array(NMAX);
    this.ri = new Float32Array(PW); this.ra = new Float32Array(PW); this.rh = new Float32Array(PW);   // 충격량, 넓이×시간, 피스톤 충돌 수
    this.head = new Int32Array(8 * 8 * 16); this.next = new Int32Array(NMAX);
    this.seed0 = seedv; this.fl = []; this.trk = -1; this.trail = []; this.cps = new Map(); this.rec = [];
  }
  rnd() { let t = (this.s += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  gauss() { const u = Math.max(1e-9, this.rnd()), v = this.rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  mbv(i, T) { const s = Math.sqrt(CV * T); this.vx[i] = s * this.gauss(); this.vy[i] = s * this.gauss(); this.vz[i] = s * this.gauss(); }
  // 처음 상태: 평형 부피, 맥스웰 분포의 속력
  init(pr) {
    this.s = this.seed0 >>> 0; this.k = 0; this.N = pr.N; this.Tg = pr.T; this.inj = 0;
    this.h = this.heq(pr); this.u = 0; this.ri.fill(0); this.ra.fill(0); this.rh.fill(0); this.rec = [];
    for (let i = 0; i < this.N; i++) this.place(i, pr.T);
    this.scaleT(pr.T, 1);
    for (let j = 0; j < PW; j++) this.step(pr, false);   // 1초 동안 미리 돌려 압력계를 채운다
    this.k = 0; this.rec = []; this.fl.length = 0; this.cps.clear(); this.cps.set(0, this.snap());
  }
  place(i, T) { let r, a; r = RC * Math.sqrt(this.rnd()); a = 2 * Math.PI * this.rnd(); this.x[i] = r * Math.cos(a); this.z[i] = r * Math.sin(a); this.y[i] = this.h * this.rnd(); this.mbv(i, T); }
  heq(pr) { if (pr.lock) return clamp(pr.lock, HMIN, HMAX); return clamp(HofV(((this.N / N0) * R_GAS * this.Tg) / pr.P), HMIN, HMAX); }
  ke() { let s = 0; for (let i = 0; i < this.N; i++) s += this.vx[i] ** 2 + this.vy[i] ** 2 + this.vz[i] ** 2; return s; }
  temp() { return this.N ? this.ke() / (3 * this.N * CV) : 0; }
  // 열원과 닿아 있는 기체: 평균 운동 에너지를 목표 온도 쪽으로(k=1 이면 바로).
  // 위아래(y)와 옆(x, z) 방향을 따로 맞춘다 — 피스톤이 움직이면 y 방향 속도만 바뀌는데, 실제 기체에서는 분자끼리의 충돌이 이를 곧바로 고르게 섞는다.
  scaleT(T, k) {
    const N = this.N; if (!N) return; let sy = 0, sh = 0;
    for (let i = 0; i < N; i++) { sy += this.vy[i] ** 2; sh += this.vx[i] ** 2 + this.vz[i] ** 2; }
    const Ty = sy / (N * CV), Th = sh / (2 * N * CV); if (Ty <= 0 || Th <= 0) return;
    const ly = Math.sqrt(Math.max(0.2, 1 + k * (T / Ty - 1))), lh = Math.sqrt(Math.max(0.2, 1 + k * (T / Th - 1)));
    for (let i = 0; i < N; i++) { this.vx[i] *= lh; this.vy[i] *= ly; this.vz[i] *= lh; }
  }
  snap() { const o = { k: this.k, N: this.N, Tg: this.Tg, inj: this.inj, h: this.h, u: this.u, s: this.s, rec: this.rec.slice() };
    for (const a of ["x", "y", "z", "vx", "vy", "vz", "ri", "ra", "rh"]) o[a] = this[a].slice(); return o; }
  load(o) { for (const a of ["k", "N", "Tg", "inj", "h", "u", "s"]) this[a] = o[a]; this.rec = o.rec.slice();
    for (const a of ["x", "y", "z", "vx", "vy", "vz", "ri", "ra", "rh"]) this[a].set(o[a]); this.fl.length = 0; this.trail.length = 0; }
  // 한 걸음(1/120 s)
  step(pr, vis) {
    const dt = DT;
    // 분자 넣기·빼기(밸브): 1초에 많아야 60개
    if (this.N !== pr.N) { this.inj += dt * 60; while (this.inj >= 1 && this.N !== pr.N) { this.inj -= 1; if (this.N < pr.N) this.inject(); else this.remove(); } } else this.inj = 0;
    // 열원과 닿은 기체의 온도는 천천히(약 0.8초) 따라간다
    this.Tg += (pr.T - this.Tg) * (1 - Math.exp(-dt / 0.8));
    // 피스톤: 바깥 압력과 기체의 압력이 같아지는 자리로(멈춤쇠·핀 사이에서)
    const he = this.heq(pr), hn = this.h + (he - this.h) * (1 - Math.exp(-dt / 1.0));
    this.u = (hn - this.h) / dt; this.h = hn;
    const h = this.h, u = this.u, R2 = RC * RC, N = this.N, X = this.x, Y = this.y, Z = this.z, VX = this.vx, VY = this.vy, VZ = this.vz;
    let imp = 0, hp = 0;
    for (let i = 0; i < N; i++) {
      X[i] += VX[i] * dt; Y[i] += VY[i] * dt; Z[i] += VZ[i] * dt;
      if (Y[i] < 0) { Y[i] = -Y[i]; if (VY[i] < 0) { imp -= 2 * VY[i]; VY[i] = -VY[i]; if (vis) this.flash(X[i], 0, Z[i], 0, -1, 0, i); } }
      if (Y[i] > h) { const rel = VY[i] - u; if (rel > 0) { imp += 2 * rel; hp++; VY[i] = 2 * u - VY[i]; if (vis) this.flash(X[i], h, Z[i], 0, 1, 0, i); } Y[i] = Math.max(0, 2 * h - Y[i]); }
      const r2 = X[i] * X[i] + Z[i] * Z[i];
      if (r2 > R2) { const r = Math.sqrt(r2), nx = X[i] / r, nz = Z[i] / r, vn = VX[i] * nx + VZ[i] * nz;
        if (vn > 0) { imp += 2 * vn; VX[i] -= 2 * vn * nx; VZ[i] -= 2 * vn * nz; if (vis) this.flash(nx * RC, Y[i], nz * RC, nx, 0, nz, i); }
        const k = Math.max(0, 2 * RC - r) / r; X[i] *= k; Z[i] *= k; }
    }
    this.collide();
    this.scaleT(this.Tg, dt / 0.1);
    const j = this.k % PW; this.ri[j] = imp; this.ra[j] = (2 * AREA + 2 * Math.PI * RC * h) * dt; this.rh[j] = hp;
    this.k++;
    if (this.k % 15 === 0) { this.rec.push([this.k / HZ, this.pm(), VofH(h), this.temp(), N, this.pIdeal()]); if (this.free && this.rec.length > 400) this.rec.shift(); }   // 0.125초마다 기록(그래프)
  }
  collide() {   // 분자끼리의 탄성 충돌(격자로 이웃만 살핀다)
    const H = this.head, NX = this.next, X = this.x, Y = this.y, Z = this.z, VX = this.vx, VY = this.vy, VZ = this.vz, d2 = (2 * RM) ** 2;
    H.fill(-1); const cell = (i) => { const a = clamp(Math.floor(X[i] + 4), 0, 7), b = clamp(Math.floor(Z[i] + 4), 0, 7), c = clamp(Math.floor(Y[i]), 0, 15); return (c * 8 + b) * 8 + a; };
    for (let i = 0; i < this.N; i++) { const c = cell(i); NX[i] = H[c]; H[c] = i; }
    for (let i = 0; i < this.N; i++) {
      const a0 = clamp(Math.floor(X[i] + 4), 0, 7), b0 = clamp(Math.floor(Z[i] + 4), 0, 7), c0 = clamp(Math.floor(Y[i]), 0, 15);
      for (let c = Math.max(0, c0 - 1); c <= Math.min(15, c0 + 1); c++) for (let b = Math.max(0, b0 - 1); b <= Math.min(7, b0 + 1); b++) for (let a = Math.max(0, a0 - 1); a <= Math.min(7, a0 + 1); a++) {
        for (let j = H[(c * 8 + b) * 8 + a]; j >= 0; j = NX[j]) {
          if (j <= i) continue; const dx = X[j] - X[i], dy = Y[j] - Y[i], dz = Z[j] - Z[i], r2 = dx * dx + dy * dy + dz * dz; if (r2 > d2 || r2 < 1e-12) continue;
          const vn = (VX[j] - VX[i]) * dx + (VY[j] - VY[i]) * dy + (VZ[j] - VZ[i]) * dz; if (vn >= 0) continue;   // 멀어지는 중이면 그냥 둔다
          const q = vn / r2; VX[i] += q * dx; VY[i] += q * dy; VZ[i] += q * dz; VX[j] -= q * dx; VY[j] -= q * dy; VZ[j] -= q * dz;   // 같은 질량: 중심을 잇는 방향의 속도를 맞바꾼다
        }
      }
    }
  }
  inject() { const i = this.N++, w = 0.3 * (this.rnd() - 0.5); this.x[i] = INL[0] * (RC - 0.15) - INL[1] * w; this.z[i] = INL[1] * (RC - 0.15) + INL[0] * w; this.y[i] = 0.75 + 0.3 * this.rnd(); this.mbv(i, this.Tg);
    const vn = this.vx[i] * INL[0] + this.vz[i] * INL[1]; if (vn > 0) { this.vx[i] -= 2 * vn * INL[0]; this.vz[i] -= 2 * vn * INL[1]; } }   // 안쪽으로 들어오게
  remove() {   // 밸브에서 가장 가까운 분자를 빼낸다
    let b = 0, bd = 1e9; for (let i = 0; i < this.N; i++) { const d = (this.x[i] - INL[0] * RC) ** 2 + (this.y[i] - 0.9) ** 2 + (this.z[i] - INL[1] * RC) ** 2; if (d < bd) { bd = d; b = i; } }
    const l = --this.N; for (const a of ["x", "y", "z", "vx", "vy", "vz"]) this[a][b] = this[a][l];
    if (this.trk === l) this.trk = b; else if (this.trk === b) this.trk = -1;
  }
  pm() { let I = 0, A = 0; for (let j = 0; j < PW; j++) { I += this.ri[j]; A += this.ra[j]; } return A > 0 ? (KAP * I) / A : 0; }   // 잰 압력(atm), 최근 1초
  hits() { const n = Math.min(this.k, PW); let s = 0; for (let j = 0; j < PW; j++) s += this.rh[j]; return n ? (s * HZ) / n : 0; }   // 피스톤 충돌 / 초
  pIdeal() { return ((this.N / N0) * R_GAS * this.temp()) / VofH(this.h); }   // 온도계가 가리키는 온도(분자의 평균 운동 에너지)로 계산
  flash(x, y, z, nx, ny, nz, i) { if (this.fl.length > 90) this.fl.shift(); this.fl.push({ x, y, z, nx, ny, nz, a: 1, big: i === this.trk }); }
  // 시간 t 까지 정해진 걸음으로 시뮬레이션한다: 재생해도, 시간 막대를 옮겨도 같은 결과
  drive(t, prog, budgetMs = 14) {
    const tg = Math.round(t * HZ);
    if (tg < this.k) { let best = null; for (const [k, o] of this.cps) if (k <= tg && (!best || k > best.k)) best = o; this.load(best); }
    const t0 = performance.now(), far = tg - this.k > 6;
    while (this.k < tg) {
      const vis = tg - this.k <= 6; this.step(prog(this.k * DT), vis && !far);
      if (!this.free && this.k % (5 * HZ) === 0 && !this.cps.has(this.k)) this.cps.set(this.k, this.snap());
      if (this.k % 16 === 0 && performance.now() - t0 > budgetMs) break;
    }
    return this.k >= tg;
  }
}

// ═════════════════════════ 실험 장치: 실린더, 피스톤, 추, 압력계, 온도계, 버너, 기체 통 ═════════════════════════
const COL = { slow: "#3d7bff", mid: "#e9f1ff", fast: "#ff8a3d", hot: "#ff3b3b", trk: "#ffd24a", P: "#7fe7ff", Pi: "#ffd24a", V: "#66e09a", T: "#ff7a6a", n: "#c49bff" };
const SPD = [[0, rgbOf("#2f5cff")], [0.55, rgbOf("#4fa8ff")], [1, rgbOf("#e9f1ff")], [1.6, rgbOf("#ffb347")], [2.3, rgbOf("#ff3b3b")]];
function spdCol(v) {   // 속력(300 K 의 v_rms 를 1로) → 색
  if (v <= 0) return SPD[0][1]; for (let i = 0; i < SPD.length - 1; i++) { const [a, ca] = SPD[i], [b, cb] = SPD[i + 1]; if (v <= b) { const t = (v - a) / (b - a); return [lerp(ca[0], cb[0], t), lerp(ca[1], cb[1], t), lerp(ca[2], cb[2], t)]; } }
  return SPD[SPD.length - 1][1];
}
const PMAX_G = 8;   // 압력계 눈금 끝(atm)
const YB = -RD, YT = HMAX + RD + 0.9 + 0.6;   // 유리관 아래·위
const AP = {};
function solidMat(hex, o = {}) { const m = keep(new B.StandardMaterial("sd", scene)), c = C3.FromHexString(hex); m.diffuseColor = c; m.emissiveColor = c.scale(o.e ?? 0.1); const s = o.s ?? 0.6; m.specularColor = new C3(s, s, s); m.specularPower = o.p ?? 70; if (o.a !== undefined && o.a < 1) { m.alpha = o.a; m.backFaceCulling = false; } m._base = c; m._e = o.e ?? 0.1; return m; }
function addMat(hex) { const m = keep(new B.StandardMaterial("add", scene)); m.disableLighting = true; m.diffuseColor = C3.White(); m.emissiveColor = C3.Black(); m.alpha = 0.99; m.alphaMode = B.Engine.ALPHA_ADD; m.backFaceCulling = false; m.disableDepthWrite = true; return m; }
function dialTex() {   // 압력계 눈금판
  const S = 512, dt = keep(new B.DynamicTexture("dial", { width: S, height: S }, scene, true)), g = dt.getContext(), c = S / 2;
  g.fillStyle = "#f3f0e6"; g.beginPath(); g.arc(c, c, c - 4, 0, 2 * Math.PI); g.fill();
  g.strokeStyle = "#2a3340"; g.lineWidth = 10; g.stroke();
  for (let p = 0; p <= PMAX_G + 1e-6; p += 0.25) {
    const a = ((225 - (270 * p) / PMAX_G) * Math.PI) / 180, big = Math.abs(p - Math.round(p)) < 1e-6, half = Math.abs(p * 2 - Math.round(p * 2)) < 1e-6, r1 = c - 22, r0 = r1 - (big ? 42 : half ? 26 : 14);
    g.strokeStyle = p > 5 + 1e-6 ? "#c0392b" : "#1f2730"; g.lineWidth = big ? 7 : 3; g.beginPath(); g.moveTo(c + r0 * Math.cos(a), c - r0 * Math.sin(a)); g.lineTo(c + r1 * Math.cos(a), c - r1 * Math.sin(a)); g.stroke();
    if (big) { g.fillStyle = "#1f2730"; g.font = "bold 46px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; const rr = r0 - 34; g.fillText(String(p), c + rr * Math.cos(a), c - rr * Math.sin(a)); }
  }
  g.fillStyle = "#1f2730"; g.font = "bold 50px Arial"; g.textAlign = "center"; g.fillText("atm", c, c + 120);
  g.font = "30px 'Noto Sans KR', sans-serif"; g.fillText("압력계", c, c + 168);
  dt.hasAlpha = true; dt.update(); return dt;
}
// o: { pins, tank, burner, scale }
function buildApp(o = {}) {
  for (const k in AP) delete AP[k];
  const steel = solidMat("#aeb8c6", { e: 0.12, s: 0.9, p: 90 }), dark = solidMat("#3a4454", { e: 0.08, s: 0.5 }), brass = solidMat("#d4a640", { e: 0.12, s: 0.9, p: 60 }), wood = solidMat("#5a4030", { e: 0.12, s: 0.15 });
  // 받침대와 탁자
  box(26, 0.5, 13, v3(0, -5.85, 1.5), wood);
  AP.base = cyl(2 * (RC + RD) + 0.9, 0.6, v3(0, YB - 0.3, 0), solidMat("#5d6878", { e: 0.1, s: 0.7 }), INFO.base); AP.baseM = AP.base.material;
  for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + (i * 2 * Math.PI) / 3, p = v3(4.6 * Math.cos(a), -3.2, 4.6 * Math.sin(a)); cyl(0.32, 5.1, p, dark); }
  // 유리 실린더
  const gl = cyl(2 * (RC + RD) + 0.12, YT - YB, v3(0, (YT + YB) / 2, 0), glassMat(), null, { tess: 72 }); AP.glass = gl;   // 유리는 누르지 않는다(속의 분자·피스톤을 누를 수 있게)
  for (const y of [YB + 0.08, YT]) { const t = B.MeshBuilder.CreateTorus("rim", { diameter: 2 * (RC + RD) + 0.2, thickness: 0.16, tessellation: 64 }, scene); t.position.y = y; t.material = steel; t.metadata = { info: INFO.cyl }; }
  // 멈춤쇠(피스톤이 오르내릴 수 있는 끝)
  for (const y of [HMIN + RD - 0.05, HMAX + RD + 0.9 + 0.1]) { const t = B.MeshBuilder.CreateTorus("stop", { diameter: 2 * (RC + RD) - 0.1, thickness: 0.14, tessellation: 64 }, scene); t.position.y = y; t.material = dark; t.metadata = { info: INFO.stop }; }
  // 부피 눈금(L)
  AP.ticks = [];
  for (let L = 5; L <= 45; L += 5) { const y = HofV(L) + RD, a = -Math.PI / 2 + 0.5, r = RC + RD + 0.08, big = L % 10 === 0;
    const m = box(big ? 0.7 : 0.4, 0.06, 0.05, v3(r * Math.cos(a), y, r * Math.sin(a)), emat("#cfe8ff", 0.9)); m.rotation.y = -a + Math.PI / 2; noGlow(m);
    if (big) tag(`${L} L`, v3((r + 0.9) * Math.cos(a), y, (r + 0.9) * Math.sin(a)), "dim val"); }
  // 피스톤
  AP.piston = cyl(2 * (RC + RD) - 0.02, 0.9, v3(0, 8, 0), steel, INFO.piston, { tess: 72 });
  AP.knob = cyl(1.2, 0.5, v3(0, 8, 0), dark, INFO.piston);
  // 추
  AP.w = []; for (let i = 0; i < 3; i++) { const m = cyl(4.6, 0.92, v3(0, 10, 0), brass, INFO.weight, { tess: 48 }); m.setEnabled(false); AP.w.push(m); }
  AP.wTag = tag("", () => (AP.kOn > 0 ? v3(0, AP.wTop + 0.6, 0) : null), "val");
  // 고정 핀
  AP.pins = [-1, 1].map((s) => { const m = cyl(0.34, 2.0, v3(s * (RC + RD + 0.25), 9, 0), solidMat("#e0533e", { e: 0.25 }), INFO.pin, { rz: Math.PI / 2, tess: 20 }); m.setEnabled(false); return m; });
  // 압력계(오른쪽)
  const gx = 8.8, gy = 3.2;
  cyl(0.3, gx - (RC + RD) - 1.3, v3((RC + RD + gx - 1.3) / 2, 0.55, 0), dark, INFO.gauge, { rz: Math.PI / 2, tess: 16 });
  cyl(0.3, gy - 2.1 - 0.55, v3(gx, (gy - 2.1 + 0.55) / 2, 0), dark, null, { tess: 16 });
  cyl(4.4, 0.5, v3(gx, gy, 0.15), steel, INFO.gauge, { rx: Math.PI / 2, tess: 64 });
  const face = B.MeshBuilder.CreatePlane("dial", { size: 3.9 }, scene); face.position.set(gx, gy, -0.13); const fm = keep(new B.StandardMaterial("dialM", scene)); fm.diffuseTexture = dialTex(); fm.emissiveColor = new C3(0.55, 0.55, 0.55); fm.specularColor = C3.Black(); fm.backFaceCulling = false; face.material = fm; face.metadata = { info: INFO.gauge }; noGlow(face);
  AP.pv = new B.TransformNode("pv", scene); AP.pv.position.set(gx, gy, -0.2);
  const nd = box(0.1, 1.55, 0.05, v3(0, 0.62, 0), solidMat("#d23b2b", { e: 0.3 })); nd.parent = AP.pv; noGlow(nd);
  const hub = cyl(0.3, 0.1, v3(gx, gy, -0.24), dark, null, { rx: Math.PI / 2 }); noGlow(hub);
  AP.gTag = tag("", v3(gx, gy - 2.85, 0), "val");
  // 온도계(왼쪽): 관 끝이 실린더 바닥 근처의 기체에 닿아 있다
  const tx = -10.4, tz = 1.0;
  cyl(0.18, -tx - 4.05 - 0.3, v3((tx + 0.3 - 4.05) / 2, 0.35, tz), dark, null, { rz: Math.PI / 2, tess: 12 });
  const tube = cyl(0.62, 10.4, v3(tx, 5.9, tz), glassMat(), INFO.thermo, { tess: 32 }); tube.isPickable = true;
  ball(0.95, v3(tx, 0.45, tz), solidMat("#e0453a", { e: 0.35 }), INFO.thermo);
  AP.col = cyl(0.26, 1, v3(tx, 1, tz), solidMat("#e0453a", { e: 0.35 }), INFO.thermo, { tess: 16 });
  for (let T = 100; T <= 700; T += 100) { const m = box(0.5, 0.05, 0.05, v3(tx + 0.42, thY(T), tz - 0.1), emat("#cfe8ff", 0.9)); noGlow(m); }
  {   // 눈금 숫자판(왼쪽): 100 K ~ 700 K
    const y0 = 0.5, y1 = 11.5, Wp = 1.5, Hp = y1 - y0, TW = 160, TH = Math.round((TW * Hp) / Wp);
    const dt = keep(new B.DynamicTexture("thS", { width: TW, height: TH }, scene, true)), g = dt.getContext();
    g.clearRect(0, 0, TW, TH); g.textAlign = "right"; g.textBaseline = "middle";
    for (let T = 100; T <= 700; T += 100) { const yy = ((y1 - thY(T)) / Hp) * TH; g.fillStyle = "#e6f2ff"; g.font = "bold 54px Arial"; g.fillText(String(T), TW - 14, yy); }
    g.font = "bold 46px Arial"; g.fillStyle = "#9fd0ff"; g.fillText("K", TW - 14, ((y1 - thY(745)) / Hp) * TH);
    dt.hasAlpha = true; dt.update();
    const pl = B.MeshBuilder.CreatePlane("thScale", { width: Wp, height: Hp }, scene); pl.position.set(tx - 0.62 - Wp / 2, (y0 + y1) / 2, tz - 0.2);
    const pm = keep(new B.StandardMaterial("thSM", scene)); pm.diffuseTexture = dt; pm.useAlphaFromDiffuseTexture = true; pm.emissiveColor = C3.White(); pm.disableLighting = true; pm.backFaceCulling = false; pl.material = pm; pl.metadata = { info: INFO.thermo }; noGlow(pl);
  }
  AP.tTag = tag("", () => v3(tx, 13.0, tz), "val");   // 눈금판 꼭대기의 단위 K 보다 위
  // 버너와 불꽃, 냉각
  AP.burnB = cyl(1.5, 1.2, v3(0, -5.0, 0), dark, INFO.burner); cyl(0.8, 0.6, v3(0, -4.1, 0), steel, INFO.burner);
  AP.fl = [["#ff9a3a", 1.7, 3.4], ["#5fb8ff", 0.9, 1.7]].map(([c, d, h]) => { const m = B.MeshBuilder.CreateCylinder("fl", { diameterTop: 0, diameterBottom: d, height: h, tessellation: 24 }, scene); m.material = emat(c, 0.85); m.isPickable = false; m._h = h; return m; });
  AP.cold = tag("❄ 냉각판", () => (AP.coldOn ? v3(-3.2, YB - 1.4, -4) : null), "hot");
  // 기체 통과 밸브(분자를 넣고 뺀다)
  if (o.tank) {
    const ix = INL[0] * (RC + RD), iz = INL[1] * (RC + RD), tx2 = INL[0] * 7.2, tz2 = INL[1] * 7.2, tkM = solidMat("#6f8fb0", { e: 0.14, s: 0.8 });
    cyl(1.9, 3.4, v3(tx2, -3.9, tz2), tkM, INFO.tank);
    const dm = B.MeshBuilder.CreateSphere("tk", { diameter: 1.9, slice: 0.5 }, scene); dm.position.set(tx2, -2.2, tz2); dm.material = tkM; dm.metadata = { info: INFO.tank };
    cyl(0.26, 3.1, v3(tx2, -0.8, tz2), solidMat("#3a4454"), INFO.tank, { tess: 12 });
    const p = cyl(0.26, 7.2 - RC - RD, v3((ix + tx2) / 2, 0.9, (iz + tz2) / 2), dark, INFO.tank, { tess: 12, rz: Math.PI / 2 }); p.rotation.y = Math.atan2(INL[1], INL[0]) * -1; p.rotation.z = Math.PI / 2;
    AP.valve = cyl(0.7, 0.5, v3(INL[0] * 5.7, 1.25, INL[1] * 5.7), solidMat("#e0533e", { e: 0.25 }), INFO.tank);
    AP.vTag = tag("", () => (AP.vOn ? v3(INL[0] * 7.2, -1.2, INL[1] * 7.2) : null), "hot");
  }
  // 분자
  AP.molM = keep(new B.StandardMaterial("mol", scene)); AP.molM.diffuseColor = C3.White(); AP.molM.emissiveColor = new C3(0.22, 0.22, 0.22); AP.molM.specularColor = new C3(0.5, 0.5, 0.5); AP.molM.specularPower = 50;
  AP.mol = new Dyn(sphereM(10), NMAX, "#ffffff", INFO.mol, AP.molM); noGlow(AP.mol.m);
  AP.mol.m.setBoundingInfo(new B.BoundingInfo(v3(-RC - 1, -1, -RC - 1), v3(RC + 1, HMAX + 1, RC + 1)));   // 처음 행렬이 모두 0이라 경계 상자가 비어 분자를 누를 수 없었다 — 실린더 전체로 고정
  AP.fla = new Dyn(cylM(18), 96, "#ffffff", null, addMat()); for (let i = 0; i < 96; i++) AP.fla.hide(i); AP.fla.flush(true);
  AP.trk = ball(2 * RD * 1.7, v3(0, -50, 0), emat(COL.trk), INFO.trk, 16); glowMesh(AP.trk);
  AP.trail = null; AP.trP = [];
  // 이름표
  AP.vTag2 = tag("", () => v3(-(RC + RD) - 0.35, Math.max(2.2, AP.h * 0.5 + 0.6), -RC * 0.3), "val rt");   // 오른쪽 끝을 실린더 벽에 붙여 온도계와 겹치지 않게
}
const thY = (T) => 1 + (9.6 * (T - 100)) / 600;   // 온도계 기둥 높이
// 매 프레임: 기체 상태를 장치에 옮긴다. x: { k(추 수, 소수면 내려오는 중), burn(0~1), cold, valve, lock }
function updApp(G, pr, x = {}) {
  const h = G.h; AP.h = h;
  const pY = h + RD + 0.45; AP.piston.position.y = pY; AP.knob.position.y = pY + 0.7;
  // 추
  const k = x.k ?? 0; AP.kOn = Math.ceil(k - 1e-3); let top = pY + 0.45 + 0.5;
  AP.w.forEach((m, i) => { const f = clamp(k - i); m.setEnabled(f > 0); if (f > 0) { m.position.y = top + 0.46 + (1 - smooth(0, 1, f)) * 7; top += 0.98; } });
  AP.wTop = top; AP.wTag.el.textContent = x.ext ? x.ext : `추 ${AP.kOn}개 (+${AP.kOn} atm)`; if (x.ext) AP.kOn = 1;
  AP.pins.forEach((m) => { m.setEnabled(!!pr.lock); m.position.y = pY + 0.62; });
  // 압력계: 잰 압력(최근 1초 평균)
  const pm = G.pm(), pi = G.pIdeal(); AP.pv.rotation.z = ((225 - (270 * clamp(pm, 0, PMAX_G + 0.15)) / PMAX_G - 90) * Math.PI) / 180;
  AP.gTag.el.innerHTML = `잰 압력 <b>${pm.toFixed(2)} atm</b>` + (x.hits ? `<br>피스톤 충돌: 초당 ${Math.round(G.hits())}번` : "");
  // 온도계
  const T = G.temp(), ty = thY(T); AP.col.scaling.y = ty - 0.45; AP.col.position.y = (ty + 0.45) / 2;
  AP.tTag.el.textContent = `${Math.round(T)} K (${Math.round(T - 273)} °C)`;
  AP.vTag2.el.innerHTML = `V = ${VofH(h).toFixed(1)} L<br>n = ${(G.N / N0).toFixed(2)} mol<br>(분자 ${G.N}개)`;
  // 열원
  const burn = x.burn ?? 0; AP.fl.forEach((m, i) => { const fk = 1 + 0.08 * Math.sin(WT * 23 + i * 2) + 0.05 * Math.sin(WT * 37); const s = burn * fk; m.setEnabled(burn > 0.01); m.scaling.set(0.6 + 0.4 * burn, Math.max(0.01, s), 0.6 + 0.4 * burn); m.position.y = -3.8 + (m._h * s) / 2; });
  AP.coldOn = !!x.cold; const bm = AP.baseM, b0 = bm._base; bm.emissiveColor.copyFrom(b0.scale(0.1)); if (burn > 0) bm.emissiveColor.addInPlace(new C3(0.32, 0.1, 0.0).scale(burn)); if (x.cold) bm.emissiveColor.addInPlace(new C3(0.1, 0.35, 0.6));
  if (AP.valve) { AP.vOn = G.N !== pr.N; AP.vTag.el.textContent = G.N < pr.N ? "밸브 열림: 분자를 넣는다" : "밸브 열림: 분자를 뺀다"; AP.valve.rotation.y = AP.vOn ? Math.PI / 2 : 0; }
  // 분자: 위치와 속력 색
  const D = AP.mol, vr = vrmsOf(300), d = 2 * RD;
  for (let i = 0; i < NMAX; i++) {
    if (i >= G.N || (i === G.trk && x.trk)) { D.hide(i); continue; }
    const o = i * 16; D.mat.fill(0, o, o + 16); D.mat[o] = D.mat[o + 5] = D.mat[o + 10] = d; D.mat[o + 15] = 1; D.mat[o + 12] = G.x[i]; D.mat[o + 13] = G.y[i]; D.mat[o + 14] = G.z[i];
    D.setCol(i, spdCol(Math.hypot(G.vx[i], G.vy[i], G.vz[i]) / vr));
  }
  D.flush(true);
  // 벽에 부딪힌 자리의 반짝임
  const F = AP.fla; let j = 0;
  const fm0 = x.flash ?? 2; if (fm0) for (const f of G.fl) { if (fm0 === 1 && !f.big) continue; if (j >= 96) break; const s = f.big ? 1.3 : 0.55; F.set(j, v3(f.x + f.nx * 0.02, f.y + f.ny * 0.02, f.z + f.nz * 0.02), v3(f.nx, f.ny, f.nz), s * (1.4 - 0.6 * f.a), 0.02); const c = f.big ? [1, 0.82, 0.3] : [0.5, 0.85, 1]; F.setCol(j, c.map((q) => q * f.a * (f.big ? 1 : 0.8))); j++; }
  for (; j < 96; j++) F.hide(j); F.flush(true);
  const fade = Math.exp(-(x.dt ?? 0.016) / 0.12); for (const f of G.fl) f.a *= fade; while (G.fl.length && G.fl[0].a < 0.05) G.fl.shift();
  // 따라가는 분자
  if (x.trk && G.trk >= 0 && G.trk < G.N) {
    const p = v3(G.x[G.trk], G.y[G.trk], G.z[G.trk]); AP.trk.position.copyFrom(p); AP.trk.setEnabled(true);
    const L = AP.trP; if (!L.length || V.Distance(L[L.length - 1], p) > 0.05) { L.push(p); if (L.length > 70) L.shift(); }
    if (L.length > 1) { const pts0 = L.slice(); while (pts0.length < 70) pts0.unshift(pts0[0]); AP.trail = B.MeshBuilder.CreateLines("trail", { points: pts0, instance: AP.trail || undefined, updatable: true }, scene); if (!AP.trail.color || AP.trail._c !== 1) { AP.trail.color = C3.FromHexString(COL.trk); AP.trail.isPickable = false; AP.trail._c = 1; } }
  } else { AP.trk.setEnabled(false); AP.trP.length = 0; if (AP.trail) AP.trail.setEnabled(false); }
  if (AP.trail && x.trk) AP.trail.setEnabled(true);
}
// 속력 분포(지금 기체) — 막대
function spdHist(G, nb, vmax) { const h = new Float32Array(nb), vr = vrmsOf(300); for (let i = 0; i < G.N; i++) { const v = Math.hypot(G.vx[i], G.vy[i], G.vz[i]) / vr, b = Math.floor((v / vmax) * nb); if (b >= 0 && b < nb) h[b]++; } return h; }
// 맥스웰–볼츠만 분포(속력 u = v / v_rms(300 K)) 의 확률 밀도
function mbPdf(u, T) { const sg = T / 900;   /* u 의 성분 분산 */ return 4 * Math.PI * u * u * Math.pow(2 * Math.PI * sg, -1.5) * Math.exp((-u * u) / (2 * sg)); }

// ═════════════════════════ 탭 공용: 기체 하나를 시간에 맞춰 돌린다 ═════════════════════════
const GS = { g: null, prog: null, fx: null };
const ramp = (t, t0, a, b, d = 3) => a + (b - a) * smooth(t0, t0 + d, t);
function gasBuild(prog, seedv, appOpt, fxf) {
  sweep(); setGlow(); buildApp(appOpt);
  GS.g = new Gas(seedv); GS.prog = prog; GS.fx = fxf; GS.g.trk = 0; GS.g.init(prog(0)); GS.pts = null;
}
function gasUpd(t, dt) {
  WT += dt; const G = GS.g, done = G.drive(t, GS.prog);
  if (!done || GS.lag) lastT = -1; GS.lag = !done;   // 따라잡는 동안에는 그래프도 다시 그린다
  const tt = Math.min(t, G.k * DT); updApp(G, GS.prog(tt), Object.assign({ dt }, GS.fx ? GS.fx(tt) : {}));
}
function statsHtml() { return `<div class="stats" id="gst">${[["P", "잰 압력"], ["Pi", "nRT/V"], ["V", "부피 V"], ["T", "온도 T"], ["n", "분자 수 n"], ["h", "피스톤 충돌"]].map(([k, n]) => `<div><small>${n}</small><b id="gs${k}">–</b></div>`).join("")}</div>`; }
function statsUpd() {
  const G = GS.g; if (!G || !$("gsP")) return;
  $("gsP").textContent = G.pm().toFixed(2) + " atm"; $("gsPi").textContent = G.pIdeal().toFixed(2) + " atm"; $("gsV").textContent = VofH(G.h).toFixed(1) + " L";
  $("gsT").textContent = Math.round(G.temp()) + " K"; $("gsn").textContent = (G.N / N0).toFixed(2) + " mol"; $("gsh").textContent = "초당 " + Math.round(G.hits());
}
const gMeter = () => { const G = GS.g; return ["압력: 잰 값 / 이론값(nRT/V)", `${G.pm().toFixed(2)} / ${G.pIdeal().toFixed(2)} atm`]; };
// 기록에서 시각 t 에 가장 가까운 값(그래프의 측정점)
function recAt(G, t) { let b = null; for (const r of G.rec) if (r[0] <= t + 1e-6) b = r; else break; return b; }
// 그래프 글자
const GF = "'Noto Sans KR', sans-serif";
function gHead(g, title, items) {
  g.font = `bold 23px ${GF}`; g.fillStyle = "#dfe8f5"; g.textAlign = "left"; g.fillText(title, 14, 28);
  g.font = `19px ${GF}`; let x = 14; for (const [c, n, dash] of items || []) { g.fillStyle = c; const s = (dash ? "┅ " : "━ ") + n; g.fillText(s, x, 56); x += g.measureText(s).width + 18; }
}
function dot(g, x, y, c, r = 7, ring) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fill(); if (ring) { g.strokeStyle = "#0d1828"; g.lineWidth = 2; g.stroke(); } }
function cvs(id) { const cv = $(id); if (!cv) return null; const g = cv.getContext("2d"); g.clearRect(0, 0, cv.width, cv.height); return { g, W: cv.width, H: cv.height }; }
// 속력 분포 그래프: 지금 분자들(막대)과 맥스웰 분포(곡선)
function histGraph(id, G, Tref) {
  const c = cvs(id); if (!c) return; const { g, W, H } = c, nb = 24, um = 3, h = spdHist(G, nb, um), du = um / nb;
  const Tk = G.temp(); let ymax = 0; for (const T of [Tk, Tref]) for (let i = 0; i <= 60; i++) ymax = Math.max(ymax, mbPdf((i / 60) * um, T)); ymax *= 1.15;
  const A = axes(g, W, H, 60, W - 16, 78, H - 62, 0, um, 0, ymax, [[0, "0"], [1, "1"], [2, "2"], [3, "3"]], [], "속력 (300 K 의 평균 제곱근 속력 = 1)", null);
  for (let i = 0; i < nb; i++) { const f = G.N ? h[i] / (G.N * du) : 0, x0 = A.X(i * du), x1 = A.X((i + 1) * du); const cc = spdCol((i + 0.5) * du); g.fillStyle = `rgba(${cc.map((q) => Math.round(q * 255)).join(",")},.55)`; g.fillRect(x0 + 1, A.Y(f), x1 - x0 - 2, A.Y(0) - A.Y(f)); }
  if (Tref && Math.abs(Tref - Tk) > 5) { g.setLineDash([7, 6]); curve(g, (u) => mbPdf(u, Tref), 0, um, A.X, A.Y, "#9fb0c6", 2.5, 120); g.setLineDash([]); }
  curve(g, (u) => mbPdf(u, Tk), 0, um, A.X, A.Y, "#ffffff", 3.5, 120);
  gHead(g, "분자의 속력 분포", [["#dfe8f5", `맥스웰 분포 ${Math.round(Tk)} K`], ...(Tref && Math.abs(Tref - Tk) > 5 ? [["#9fb0c6", `${Tref} K`, 1]] : [])]);
  g.font = `17px ${GF}`; g.fillStyle = "#7c8ea4"; g.fillText("막대: 지금 분자들", W - 170, 92);
}
// 압력 기록: 잰 값(점) · 이론값(선)
function presGraph(id, G, t0, t1, ymax) {
  const c = cvs(id); if (!c) return; const { g, W, H } = c, yt = []; for (let y = 0; y <= ymax + 1e-6; y += ymax > 4 ? 1 : 0.5) yt.push([y, fx(y, ymax > 4 ? 0 : 1)]);
  const xt = []; const st = t1 - t0 > 30 ? 10 : 5; for (let x = Math.ceil(t0 / st) * st; x <= t1; x += st) xt.push([x, String(Math.round(x))]);
  const A = axes(g, W, H, 60, W - 16, 78, H - 62, t0, t1, 0, ymax, xt, yt, "시간 (s)", null);
  const R = G.rec.filter((r) => r[0] >= t0 && r[0] <= t1);
  g.strokeStyle = COL.Pi; g.lineWidth = 3; g.beginPath(); R.forEach((r, i) => (i ? g.lineTo(A.X(r[0]), A.Y(Math.min(ymax, r[5]))) : g.moveTo(A.X(r[0]), A.Y(Math.min(ymax, r[5]))))); g.stroke();
  R.forEach((r, i) => { if (i % 2 === 0) dot(g, A.X(r[0]), A.Y(Math.min(ymax, r[1])), COL.P, 2.6); });
  gHead(g, "압력 (atm)", [[COL.P, "잰 값 (최근 1초 평균)"], [COL.Pi, "이론값 nRT/V"]]);
}

// ═════════════════════════ ① 분자 운동과 압력 ═════════════════════════
const ST_K = [
  { n: "분자는 쉬지 않고 움직인다", t0: 0, d: H`실린더 속 공 하나하나가 기체 분자이다(300개 = 1 mol 로 나타냈다). 피스톤은 빨간 핀으로 고정해 부피가 24.6 L로 일정하다. 분자는 제멋대로 날아다니며 서로, 그리고 벽과 부딪힌다. 색은 <b>속력</b>이다 — 파랑은 느리고 흰색은 평균, 주황·빨강은 빠르다. 같은 온도에서도 속력은 제각각이다.` },
  { n: "벽에 부딪히는 분자 하나", t0: 10, d: H`노란 분자 하나를 따라가 보자. 벽에 부딪힐 때마다 튕겨 나오며, 벽에 수직인 속도만 뒤집힌다. 이때 벽이 받는 충격량은 $2mv_\perp$ 이다. 부딪힌 자리가 반짝인다.` },
  { n: "압력 = 수많은 충돌의 평균 힘", t0: 20, d: H`분자 하나의 충돌은 아주 작은 톡 두드림이지만, 수많은 분자가 쉬지 않고 부딪히면 벽은 고르게 미는 힘을 받는다. 이 힘을 넓이로 나눈 것이 <b>압력</b>이다. 압력계는 벽이 받은 충격량을 1초 동안 모아 잰 값이다.` },
  { n: "온도를 올리면", t0: 30, d: H`피스톤을 고정하고 가열한다. 절대 온도가 300 K에서 600 K로 두 배가 되면 분자의 평균 운동 에너지가 두 배가 되고, 속력 분포가 오른쪽(빠른 쪽)으로 퍼진다. 더 자주, 더 세게 부딪히므로 압력이 두 배가 된다.` },
  { n: "정리: 기체 분자 운동론", t0: 40, d: H`기체의 압력은 분자 충돌에서, 온도는 분자의 평균 운동 에너지에서 나온다: $\overline{E_k} = \tfrac32 kT$. 분자 자신의 부피와 분자 사이의 힘을 무시한 기체를 <b>이상 기체</b>라 한다.` }];
const CAM_K = [[v3(0.5, 5.4, 0), 37, -Math.PI / 2 - 0.1, 1.4], [v3(0, 6.2, 0), 31, -Math.PI / 2 - 0.2, 1.34], [v3(0.5, 5.4, 0), 37, -Math.PI / 2 - 0.1, 1.4], [v3(0.5, 5.4, 0), 37, -Math.PI / 2 - 0.1, 1.4], [v3(0.5, 5.4, 0), 37, -Math.PI / 2 - 0.1, 1.4]];
const progK = (t) => ({ N: 300, T: t < 30 ? 300 : ramp(t, 30.5, 300, 600, 4), P: 1, lock: 8 });
function buildKin() {
  gasBuild(progK, 11, {}, (t) => ({ hits: t >= 20, trk: t >= 10 && t < 30, flash: t < 10 ? 0 : t < 20 ? 1 : 2, burn: t >= 30 && t < 36 ? 1 : t >= 36 ? 0.35 : 0 }));
  tag("따라가는 분자", win(10, 20, () => { const G = GS.g; return v3(G.x[G.trk], G.y[G.trk] + 0.9, G.z[G.trk]); }), "hot");
}
function updKin(t, dt) { gasUpd(t, dt); }
function graphKin(t) { histGraph("graph", GS.g, 300); presGraph("graph2", GS.g, 0, 50, 2.5); }

// ═════════════════════════ ② 보일 법칙 ═════════════════════════
const ST_B = [
  { n: "추 없음: 1 atm", t0: 0, d: H`피스톤 위에는 대기압만 누르고 있다(피스톤의 무게는 무시). 기체 1 mol, 300 K에서 부피는 $V = \frac{nRT}{P} = 24.6$ L 이다. 온도는 계속 300 K로 유지된다.` },
  { n: "추 1개: 2 atm", t0: 10, d: H`추 하나가 피스톤을 1 atm만큼 더 누른다. 피스톤이 내려가 부피가 줄면, 같은 수의 분자가 좁은 곳에서 더 자주 벽에 부딪혀 압력이 커진다. 기체의 압력이 2 atm이 되는 곳 — 부피가 <b>절반</b>인 곳에서 멈춘다.` },
  { n: "추 2개: 3 atm", t0: 20, d: H`압력이 3배이면 부피는 $\tfrac13$ (8.2 L). 피스톤에 부딪히는 횟수(초당)가 처음의 약 3배가 된다 — 분자의 속력(온도)은 그대로이고 <b>밀도</b>만 3배가 되었기 때문이다.` },
  { n: "추 3개: 4 atm", t0: 30, d: H`압력 4 atm, 부피 6.15 L. 네 상태 모두 $PV = 24.6$ atm·L 로 같다. 그래프의 측정점(잰 압력)이 쌍곡선 위에 놓인다.` },
  { n: "정리: PV = 일정", t0: 40, d: H`온도와 기체의 양이 일정할 때, 기체의 부피는 압력에 <b>반비례</b>한다: $PV = k$ (보일 법칙). $P$ 와 $\frac1V$ 를 그리면 원점을 지나는 직선이 된다.` }];
const CAM_B = [[v3(0.5, 5.4, 0), 37, -Math.PI / 2 - 0.1, 1.4]];
const kB = (t) => smooth(10.5, 11.5, t) + smooth(20.5, 21.5, t) + smooth(30.5, 31.5, t);
const progB = (t) => ({ N: 300, T: 300, P: 1 + Math.floor(kB(t) + 1e-6) });
function buildBoyle() { gasBuild(progB, 21, {}, (t) => ({ k: kB(t), flash: 2, hits: true })); }
function updBoyle(t, dt) { gasUpd(t, dt); }
const TB = [9.5, 19.5, 29.5, 39.5];
function graphBoyle(t) {
  const G = GS.g, pts0 = TB.filter((x) => x <= t).map((x) => recAt(G, x)).filter(Boolean);
  let c = cvs("graph");
  if (c) { const { g, W, H } = c; const A = axes(g, W, H, 60, W - 16, 78, H - 62, 0, 30, 0, 5, [[0, "0"], [10, "10"], [20, "20"], [30, "30"]], [[0, "0"], [1, "1"], [2, "2"], [3, "3"], [4, "4"], [5, "5"]], "부피 V (L)", null);
    curve(g, (v) => Math.min(5.3, 24.6 / Math.max(v, 0.1)), 4.6, 30, A.X, A.Y, COL.Pi, 3, 200);
    pts0.forEach((r) => dot(g, A.X(r[2]), A.Y(r[1]), COL.P, 8, 1)); dot(g, A.X(VofH(G.h)), A.Y(Math.min(5, G.pm())), "#fff", 6);
    gHead(g, "압력 P (atm) – 부피 V", [[COL.Pi, "PV = 24.6"], [COL.P, "잰 압력"]]); }
  c = cvs("graph2");
  if (c) { const { g, W, H } = c; const A = axes(g, W, H, 60, W - 34, 78, H - 62, 0, 0.2, 0, 5, [[0, "0"], [0.05, "0.05"], [0.1, "0.10"], [0.15, "0.15"], [0.2, "0.20"]], [[0, "0"], [1, "1"], [2, "2"], [3, "3"], [4, "4"], [5, "5"]], "1/V (1/L)", null);
    curve(g, (x) => 24.6 * x, 0, 0.2, A.X, A.Y, COL.Pi, 3, 20);
    pts0.forEach((r) => dot(g, A.X(1 / r[2]), A.Y(r[1]), COL.P, 8, 1)); dot(g, A.X(1 / VofH(G.h)), A.Y(Math.min(5, G.pm())), "#fff", 6);
    gHead(g, "압력 P – 1/V : 원점을 지나는 직선", [[COL.Pi, "P = 24.6 × (1/V)"], [COL.P, "잰 압력"]]); }
}

// ═════════════════════════ ③ 샤를 법칙 ═════════════════════════
const ST_C = [
  { n: "0 °C (273 K)", t0: 0, d: H`바깥 압력은 1 atm으로 일정하고, 피스톤은 자유롭게 오르내린다. 냉각판으로 기체를 0 °C(273 K)로 식혔다. 부피는 22.4 L — 0 °C, 1 atm에서 기체 1 mol의 부피이다.` },
  { n: "27 °C (300 K)", t0: 10, d: H`기체가 실온(300 K)으로 데워진다. 분자가 빨라져 피스톤을 더 세게 밀므로 피스톤이 올라간다. 부피가 커져 압력이 다시 1 atm이 되는 곳에서 멈춘다.` },
  { n: "100 °C (373 K)", t0: 20, d: H`버너로 100 °C까지 가열한다. 온도가 1 °C 오를 때마다 부피는 0 °C 때 부피의 약 $\tfrac{1}{273}$ 씩 커진다.` },
  { n: "177 °C (450 K)", t0: 30, d: H`더 가열하여 450 K. 부피는 36.9 L. 섭씨온도(°C)에 대해서는 직선이지만 원점을 지나지 않고, 절대 온도(K)에 대해서는 <b>원점을 지나는 직선</b>이다.` },
  { n: "정리: 절대 영도", t0: 40, d: H`부피–섭씨온도 직선을 늘이면 $-273.15$ °C에서 부피가 0이 된다. 이 온도를 <b>절대 영도</b>(0 K)라 한다. 압력이 일정할 때 $\frac{V}{T} = k$ (샤를 법칙). 실제 기체는 0 K에 이르기 전에 액체가 된다.` }];
const CAM_C = [[v3(0.5, 6.2, 0), 39, -Math.PI / 2 - 0.1, 1.4]];
const TC = (t) => (t < 10 ? 273 : t < 20 ? ramp(t, 10.5, 273, 300, 2.5) : t < 30 ? ramp(t, 20.5, 300, 373, 3.5) : ramp(t, 30.5, 373, 450, 3.5));
const progC = (t) => ({ N: 300, T: TC(t), P: 1 });
function buildCharles() { gasBuild(progC, 31, {}, (t) => ({ cold: t < 10, burn: t < 20 ? 0 : t < 30 ? 0.55 : t < 40 ? 1 : 0.45, flash: 2 })); }
function updCharles(t, dt) { gasUpd(t, dt); }
const TCs = [9.5, 19.5, 29.5, 39.5];
function graphCharles(t) {
  const G = GS.g, pts0 = TCs.filter((x) => x <= t).map((x) => recAt(G, x)).filter(Boolean), Vl = (T) => 0.082 * T;
  let c = cvs("graph");
  if (c) { const { g, W, H } = c; const A = axes(g, W, H, 60, W - 16, 78, H - 62, -300, 200, 0, 40, [[-300, "−300"], [-200, "−200"], [-100, "−100"], [0, "0"], [100, "100"], [200, "200"]], [[0, "0"], [10, "10"], [20, "20"], [30, "30"], [40, "40"]], "온도 t (°C)", null);
    const ex = t >= 40 ? smooth(40, 43, t) : 0;
    curve(g, (x) => Vl(x + 273.15), 0, 200, A.X, A.Y, COL.V, 3, 100);
    if (ex > 0) { g.setLineDash([7, 6]); curve(g, (x) => Vl(x + 273.15), -273.15 * ex, 0, A.X, A.Y, "#a9b9cc", 2.5, 40); g.setLineDash([]); }
    if (ex > 0.98) { dot(g, A.X(-273.15), A.Y(0), COL.Pi, 8); g.strokeStyle = COL.Pi; g.lineWidth = 1.5; g.beginPath(); g.moveTo(A.X(-273.15), A.Y(0) - 8); g.lineTo(A.X(-273.15), A.Y(24) + 8); g.stroke();
      g.font = `bold 19px ${GF}`; g.fillStyle = COL.Pi; g.fillText("절대 영도 −273.15 °C", A.X(-273.15) - 6, A.Y(24)); }
    pts0.forEach((r) => dot(g, A.X(r[3] - 273.15), A.Y(r[2]), COL.P, 8, 1)); dot(g, A.X(G.temp() - 273.15), A.Y(VofH(G.h)), "#fff", 6);
    gHead(g, "부피 V (L) – 섭씨온도", [[COL.V, "V = V₀(1 + t/273)"], [COL.P, "잰 부피"], ["#a9b9cc", "늘인 선", 1]]); }
  c = cvs("graph2");
  if (c) { const { g, W, H } = c; const A = axes(g, W, H, 60, W - 16, 78, H - 62, 0, 500, 0, 40, [[0, "0"], [100, "100"], [200, "200"], [300, "300"], [400, "400"], [500, "500"]], [[0, "0"], [10, "10"], [20, "20"], [30, "30"], [40, "40"]], "절대 온도 T (K)", null);
    curve(g, Vl, 273, 500, A.X, A.Y, COL.V, 3, 20); g.setLineDash([7, 6]); curve(g, Vl, 0, 273, A.X, A.Y, "#a9b9cc", 2.5, 20); g.setLineDash([]);
    pts0.forEach((r) => dot(g, A.X(r[3]), A.Y(r[2]), COL.P, 8, 1)); dot(g, A.X(G.temp()), A.Y(VofH(G.h)), "#fff", 6);
    gHead(g, "부피 V – 절대 온도 T : 원점을 지난다", [[COL.V, "V/T = 0.082 L/K"], ["#a9b9cc", "늘인 선", 1]]); }
}

// ═════════════════════════ ④ 부피를 고정하면 · 아보가드로 법칙 ═════════════════════════
const ST_G = [
  { n: "핀으로 피스톤 고정 (300 K)", t0: 0, d: H`이번에는 핀으로 피스톤을 고정해 부피를 24.6 L로 묶었다. 기체 1 mol, 300 K, 압력 1 atm.` },
  { n: "가열: 450 K", t0: 9, d: H`부피가 변하지 않으므로 분자가 빨라진 만큼 벽을 더 자주, 더 세게 친다. 절대 온도가 1.5배이면 압력도 <b>1.5배</b>(1.5 atm).` },
  { n: "가열: 600 K", t0: 18, d: H`절대 온도 2배 → 압력 2배. 부피가 일정할 때 $\frac{P}{T} = k$ 이다. 여름에 타이어 압력이 높아지고, 스프레이 통을 불에 가까이 두면 위험한 까닭이다.` },
  { n: "식히고 핀을 뺀다", t0: 27, d: H`냉각판으로 300 K까지 식혀 압력이 1 atm으로 돌아오면 핀을 뺀다. 이제 바깥 압력 1 atm, 온도 300 K로 일정하다.` },
  { n: "분자를 더 넣으면 (1.5 mol)", t0: 36, d: H`밸브를 열어 같은 기체 분자 150개(0.5 mol)를 더 넣는다. 분자가 많아지면 벽에 더 자주 부딪혀 피스톤이 올라가고, 부피가 <b>1.5배</b>(36.9 L)가 된 곳에서 멈춘다.` },
  { n: "분자를 빼면 (0.5 mol)", t0: 45, d: H`이번에는 분자 300개를 빼내 0.5 mol만 남긴다. 부피는 12.3 L — 처음(1 mol)의 절반이다.` },
  { n: "정리: 아보가드로 법칙", t0: 54, d: H`온도와 압력이 같으면, 기체의 부피는 분자 수(몰수)에 <b>비례</b>한다: $\frac{V}{n} = k$ (아보가드로 법칙). 기체의 종류와 상관없이 0 °C, 1 atm에서 기체 1 mol의 부피는 22.4 L이다.` }];
const CAM_G = [[v3(0, 6, 0), 39, -Math.PI / 2 - 0.12, 1.38]];
const TG = (t) => (t < 9 ? 300 : t < 18 ? ramp(t, 9.5, 300, 450, 3.5) : t < 27 ? ramp(t, 18.5, 450, 600, 3.5) : ramp(t, 27.3, 600, 300, 3));
const NG = (t) => (t < 36.5 ? 300 : t < 45.5 ? 450 : 150);
const progG = (t) => ({ N: NG(t), T: TG(t), P: 1, lock: t < 32 ? 8 : 0 });
function buildGL() { gasBuild(progG, 41, { tank: true }, (t) => ({ burn: t >= 9 && t < 18 ? 0.6 : t >= 18 && t < 27 ? 1 : 0, cold: t >= 27 && t < 32, flash: 2 })); }
function updGL(t, dt) { gasUpd(t, dt); }
const TGp = [8.5, 17.5, 26.5], TGn = [35.5, 44.5, 53.5];
function graphGL(t) {
  const G = GS.g; let c = cvs("graph");
  if (c) { const { g, W, H } = c; const A = axes(g, W, H, 60, W - 16, 78, H - 62, 0, 700, 0, 2.5, [[0, "0"], [100, "100"], [200, "200"], [300, "300"], [400, "400"], [500, "500"], [600, "600"], [700, "700"]], [[0, "0"], [0.5, "0.5"], [1, "1.0"], [1.5, "1.5"], [2, "2.0"], [2.5, "2.5"]], "절대 온도 T (K)", null);
    curve(g, (T) => T / 300, 0, 700, A.X, A.Y, COL.T, 3, 20);
    TGp.filter((x) => x <= t).map((x) => recAt(G, x)).filter(Boolean).forEach((r) => dot(g, A.X(r[3]), A.Y(r[1]), COL.P, 8, 1));
    if (t < 32) dot(g, A.X(G.temp()), A.Y(Math.min(2.5, G.pm())), "#fff", 6);
    gHead(g, "압력 P (atm) – 절대 온도 (V 일정)", [[COL.T, "P/T 일정"], [COL.P, "잰 압력"]]); }
  c = cvs("graph2");
  if (c) { const { g, W, H } = c; const A = axes(g, W, H, 60, W - 16, 78, H - 62, 0, 2, 0, 45, [[0, "0"], [0.5, "0.5"], [1, "1.0"], [1.5, "1.5"], [2, "2.0"]], [[0, "0"], [10, "10"], [20, "20"], [30, "30"], [40, "40"]], "몰수 n (mol)", null);
    curve(g, (n) => 24.6 * n, 0, 2, A.X, A.Y, COL.n, 3, 10);
    TGn.filter((x) => x <= t).map((x) => recAt(G, x)).filter(Boolean).forEach((r) => dot(g, A.X(r[4] / N0), A.Y(r[2]), COL.P, 8, 1));
    if (t >= 32) dot(g, A.X(G.N / N0), A.Y(VofH(G.h)), "#fff", 6);
    gHead(g, "부피 V (L) – 몰수 n (T, P 일정)", [[COL.n, "V = 24.6 n"], [COL.P, "잰 부피"]]); }
}

// ═════════════════════════ ⑤ PV = nRT 직접 해 보기 ═════════════════════════
const PF = { T: 300, n: 1, mode: "P", P: 1, V: 24.6 };
const ST_F = [
  { n: "과제 1: 압력을 두 배로", t0: 0, p: { T: 300, n: 1, mode: "P", P: 1, V: 24.6 }, d: H`<b>바깥 압력</b> 밀대를 1 atm에서 2 atm으로 올려 보자. 부피는 몇 L가 되는가? 잰 압력과 $\frac{nRT}{V}$ 가 같은지도 확인하자.` },
  { n: "과제 2: 절대 온도를 두 배로", t0: 15, p: { T: 200, n: 1, mode: "P", P: 1, V: 24.6 }, d: H`압력 1 atm에서 온도를 200 K에서 400 K로 올려 보자. 부피가 두 배가 되는가? 섭씨온도로는 −73 °C → 127 °C로, 두 배가 아니다.` },
  { n: "과제 3: 부피를 묶고 가열", t0: 30, p: { T: 300, n: 1, mode: "V", P: 1, V: 24.6 }, d: H`<b>부피 고정</b>으로 바꾸었다. 온도를 올리면 압력계 바늘은? 분자 수를 늘려도 보자. $P = \frac{nRT}{V}$ 에서 무엇이 바뀌는지 생각하자.` },
  { n: "과제 4: 세 가지를 한꺼번에", t0: 45, p: { T: 250, n: 0.5, mode: "P", P: 2, V: 24.6 }, d: H`지금은 0.5 mol, 250 K, 2 atm이다. $n$ 을 두 배(1 mol), $T$ 를 두 배(500 K)로 하고 $P$ 를 반(1 atm)으로 하면 부피는 몇 배가 될까? 먼저 식으로 예상한 다음 밀대로 확인하자.` }];
const CAM_F = [[v3(0, 6, 0), 39, -Math.PI / 2 - 0.12, 1.38]];
const progF = () => ({ N: Math.round(PF.n * N0), T: PF.T, P: PF.P, lock: PF.mode === "V" ? HofV(PF.V) : 0 });
function buildFree() { sweep(); setGlow(); buildApp({ tank: true }); GS.g = new Gas(51); GS.g.free = true; GS.prog = progF; GS.fx = null; GS.g.trk = 0; GS.g.init(progF()); GS.key = ""; }
function updFree(t, dt) {
  WT += dt; const G = GS.g; G.drive(G.k * DT + Math.min(dt, 0.05), progF, 10);
  updApp(G, progF(), { dt, ext: PF.mode === "V" ? `핀 고정: 부피 ${PF.V.toFixed(1)} L` : `↓ 바깥 압력 ${PF.P.toFixed(2)} atm`, burn: PF.T > 320 ? clamp((PF.T - 300) / 300) : 0, cold: PF.T < 280, flash: 2 });
  graphFree(); statsUpd(); const m = gMeter(); $("meterL").textContent = m[0]; $("meterV").textContent = m[1];
}
function applyF(i) { Object.assign(PF, ST_F[i].p); syncFree(true); }
function syncFree(sl) {
  if (!$("tSl")) return;
  if (sl) { $("tSl").value = PF.T; $("nSl").value = PF.n; $("pSl").value = PF.P; $("vSl").value = PF.V; }
  $("tOut").textContent = `${PF.T} K (${PF.T - 273} °C)`; $("nOut").textContent = `${PF.n.toFixed(2)} mol`; $("pOut").textContent = `${PF.P.toFixed(2)} atm`; $("vOut").textContent = `${PF.V.toFixed(1)} L`;
  $("panel").querySelectorAll("[data-gm]").forEach((b) => b.classList.toggle("on", b.dataset.gm === PF.mode));
  $("pRow").style.opacity = PF.mode === "P" ? 1 : 0.35; $("pSl").disabled = PF.mode !== "P"; $("vRow").style.opacity = PF.mode === "V" ? 1 : 0.35; $("vSl").disabled = PF.mode !== "V";
}
function freeStatus() {
  const G = GS.g; if (!$("fOut")) return; const veq = (PF.n * R_GAS * PF.T) / PF.P, v = VofH(G.h);
  let s;
  if (PF.mode === "V") { const pe = (PF.n * R_GAS * PF.T) / PF.V; s = `부피 고정 — 예상 압력 $P = \\frac{nRT}{V} = \\frac{${PF.n.toFixed(2)} \\times 0.082 \\times ${PF.T}}{${PF.V.toFixed(1)}} = ${((PF.n * R_GAS * PF.T) / PF.V).toFixed(2)}$ atm` + (pe > PMAX_G ? `<br><b style="color:#ffb347">압력계 눈금(${PMAX_G} atm)을 넘었다</b> — 바늘은 끝에 멈추므로 숫자로 읽는다.` : ""); }
  else if (veq > VofH(HMAX) + 0.05) s = `<b style="color:#ffb347">피스톤이 위 멈춤쇠에 걸렸다</b> — 필요한 부피 ${veq.toFixed(1)} L가 실린더(${VofH(HMAX).toFixed(1)} L)보다 커서, 기체의 압력이 바깥 압력보다 크다.`;
  else if (veq < VofH(HMIN) - 0.05) s = `<b style="color:#ffb347">피스톤이 아래 멈춤쇠에 얹혔다</b> — 필요한 부피 ${veq.toFixed(1)} L가 너무 작아, 기체의 압력이 바깥 압력보다 작다.`;
  else s = `압력 고정 — 예상 부피 $V = \\frac{nRT}{P} = \\frac{${PF.n.toFixed(2)} \\times 0.082 \\times ${PF.T}}{${PF.P.toFixed(2)}} = ${veq.toFixed(1)}$ L`;
  const key = s; if (key !== GS.key) { GS.key = key; $("fOut").innerHTML = s; math($("fOut")); }
}
function graphFree() {
  const G = GS.g, tn = G.k * DT; presGraph("graph", G, Math.max(0, tn - 30), Math.max(30, tn), Math.max(2.5, Math.ceil(Math.max(...G.rec.slice(-240).map((r) => Math.max(r[1], r[5])), 1) + 0.3)));
  histGraph("graph2", G, 300); freeStatus();
}
function bindFree() {
  $("tSl").oninput = (e) => { PF.T = +e.target.value; syncFree(); };
  $("nSl").oninput = (e) => { PF.n = +e.target.value; syncFree(); };
  $("pSl").oninput = (e) => { PF.P = +e.target.value; syncFree(); };
  $("vSl").oninput = (e) => { PF.V = +e.target.value; syncFree(); };
  $("panel").querySelectorAll("[data-gm]").forEach((b) => (b.onclick = () => { PF.mode = b.dataset.gm; if (PF.mode === "V") { PF.V = Math.round(clamp(VofH(GS.g.h), 5, 45) * 2) / 2; } else { PF.P = Math.round(clamp(GS.g.pIdeal(), 0.5, 4) * 20) / 20; } syncFree(true); }));
  syncFree(true); GS.key = ""; setPlay(false);
}

// ═════════════════════════ 설명(누른 것) ═════════════════════════
const INFO = {
  cyl: H`<b>실린더</b> — 기체를 가둔 투명한 원통. 분자는 벽에 부딪혀 튕겨 나오며(탄성 충돌), 그때마다 벽을 바깥쪽으로 민다.`,
  piston: H`<b>피스톤</b> — 위아래로 미끄러지는 마개. 기체가 아래에서 미는 압력과 대기압·추가 위에서 누르는 압력이 같아지는 곳에서 멈춘다(마찰과 무게는 무시).`,
  weight: H`<b>추</b> — 하나가 피스톤을 1 atm만큼 더 누르도록 무게를 맞춘 추. 추가 많을수록 기체에 걸리는 바깥 압력이 커진다.`,
  pin: H`<b>고정 핀</b> — 피스톤이 움직이지 못하게 막아 부피를 일정하게 묶는다. 이때 기체의 압력은 바깥 압력과 달라질 수 있다.`,
  stop: H`<b>멈춤쇠</b> — 피스톤이 더 내려가거나 더 올라가지 못하게 막는 고리.`,
  gauge: H`<b>압력계</b> — 기체가 벽에 준 충격량을 1초 동안 모아, 벽의 넓이와 시간으로 나눈 값(압력)을 가리킨다. 분자 수가 적어서 바늘이 조금씩 떨린다.`,
  thermo: H`<b>온도계</b> — 기체의 절대 온도. 온도는 분자의 평균 운동 에너지에 비례한다: $\overline{E_k} = \tfrac32 kT$.`,
  burner: H`<b>버너</b> — 받침판을 데워 기체에 열을 준다. 기체 분자가 뜨거운 바닥에 부딪히며 빨라진다.`,
  base: H`<b>받침판</b> — 버너로 데우거나 냉각판으로 식혀 기체의 온도를 맞춘다.`,
  tank: H`<b>기체 통과 밸브</b> — 같은 기체를 실린더에 넣거나 빼내 분자 수(몰수)를 바꾼다. 넣고 빼는 동안에도 온도는 그대로 유지된다.`,
  mol: H`<b>기체 분자</b> — 색은 속력(파랑: 느림, 흰색: 300 K의 평균, 주황·빨강: 빠름). 실제 공기 분자는 25 °C에서 평균 약 470 m/s로 날아가지만, 여기서는 아주 느리게 보여 준다. 공은 보기 좋게 크게 그렸고, 계산에서는 크기가 거의 없는 점처럼 다룬다(이상 기체).`,
  trk: H`<b>따라가는 분자</b> — 벽에 부딪힐 때마다 벽에 수직인 속도 성분만 뒤집힌다. 그때 벽이 받는 충격량은 $2mv_\perp$ 이다.`,
};

// ═════════════════════════ 탭 ═════════════════════════
const fact = (q, a) => `<details class="fact"><summary>${q}</summary><p>${a}</p></details>`;
const eqCard = (title, list) => `<section class="card"><h3>${title}</h3>${list.map(([e, d]) => `<div class="eq">$$${e}$$${d ? `<small>${d}</small>` : ""}</div>`).join("")}</section>`;
const LEG = lg([["#2f5cff", "느린 분자"], ["#e9f1ff", "평균"], ["#ffb347", "빠른 분자"], ["#ff3b3b", "아주 빠른 분자"]]);
const GR2 = `<section class="card"><h3>그래프</h3><canvas id="graph" class="gr" width="500" height="400"></canvas><canvas id="graph2" class="gr" width="500" height="400" style="margin-top:8px"></canvas></section>`;
const STC = `<section class="card"><h3>지금 기체</h3>${"__ST__"}<p style="font-size:12.5px;margin-top:8px">잰 압력: 벽이 받은 충격량에서 잰 값(분자 수가 적어 조금씩 흔들린다) · nRT/V: 이상 기체 방정식으로 계산한 값</p></section>`;
const stCard = () => STC.replace("__ST__", statsHtml());
const TABS = {
  kin: { name: "① 분자 운동과 압력", unit: "s", build: buildKin, update: updKin, dur: 50, stages: ST_K, cam: CAM_K[0], onStage: (i) => camFit(CAM_K[i], 1200), graph: graphKin, meter: gMeter,
    ui: (t, i) => { hlRows("ktab", i, (s) => s); statsUpd(); },
    panel: () => `<section class="card"><h2>기체 분자 운동과 압력</h2>
      <p>기체는 쉬지 않고 제멋대로 움직이는 수많은 분자로 되어 있다. 분자가 벽에 부딪히는 것이 <b>압력</b>이고, 분자의 평균 운동 에너지가 <b>온도</b>이다.</p>${LEG}</section>
      ${GR2}${stagesCard()}${stCard()}
      <section class="card"><h3>이상 기체의 가정</h3><table class="cmp" id="ktab"><tr><th>가정</th><th>뜻</th></tr>
        <tr data-s="0"><td>끊임없는 무작위 운동</td><td>분자는 모든 방향으로 제멋대로 곧게 날아간다</td></tr>
        <tr data-s="1"><td>완전 탄성 충돌</td><td>부딪혀도 운동 에너지의 합이 줄지 않는다</td></tr>
        <tr data-s="4"><td>분자의 부피 무시</td><td>분자 자신의 크기는 그릇에 비해 아주 작다</td></tr>
        <tr data-s="4"><td>분자 사이 힘 무시</td><td>충돌할 때 말고는 서로 끌거나 밀지 않는다</td></tr>
        <tr data-s="3"><td>온도 ∝ 평균 운동 에너지</td><td>절대 온도가 2배이면 평균 운동 에너지도 2배</td></tr></table></section>
      ${eqCard("식", [[H`P = \frac{F}{A}`, "압력 = 벽을 미는 힘 ÷ 넓이"], [H`P = \frac{N m\,\overline{v^2}}{3V}`, "분자 N개, 질량 m, 속력 제곱의 평균 → 압력 (기체 분자 운동론)"], [H`\overline{E_k} = \tfrac12 m\overline{v^2} = \tfrac32 kT`, H`분자 하나의 평균 운동 에너지 ($k$: 볼츠만 상수 $1.38\times10^{-23}$ J/K)`]])}
      <section class="card"><h3>관련된 사실</h3>
        ${fact("공기 분자는 얼마나 빠를까", "25 °C에서 질소 분자의 평균 속력은 약 470 m/s로, 소리(약 340 m/s)보다 빠르다. 그래도 냄새가 천천히 퍼지는 것은 분자가 1초에 수십억 번 다른 분자와 부딪혀 방향을 바꾸기 때문이다.")}
        ${fact("1 cm²에 1초 동안 부딪히는 수", "1 atm, 25 °C의 공기에서는 벽 1 cm²에 1초 동안 약 3×10²³번 분자가 부딪힌다. 이 실험실의 분자 300개는 1 mol(6.02×10²³개)을 대신 나타낸 것이다.")}
        ${fact("맥스웰과 볼츠만", "1860년 맥스웰은 기체 분자의 속력이 제각각이며 일정한 모양의 분포를 따른다는 것을 계산으로 보였다. 볼츠만은 이를 온도와 에너지로 일반화했다. 그래프의 곡선이 맥스웰–볼츠만 분포이다.")}
        ${fact("브라운 운동", "1827년 브라운은 물에 뜬 꽃가루에서 나온 작은 입자가 쉬지 않고 떨리는 것을 보았다. 1905년 아인슈타인이 이를 물 분자의 충돌로 설명했고, 페랭이 실험으로 확인하여 분자가 실제로 있다는 것을 보였다(1926 노벨상).")}
      </section>${selCard}` },
  boyle: { name: "② 보일 법칙", unit: "s", build: buildBoyle, update: updBoyle, dur: 50, stages: ST_B, cam: CAM_B[0], onStage: () => camFit(CAM_B[0], 1200), graph: graphBoyle, meter: gMeter,
    ui: (t, i) => { hlRows("btab", i, (s) => s); statsUpd(); },
    panel: () => `<section class="card"><h2>보일 법칙 — 압력과 부피</h2>
      <p>온도와 기체의 양을 일정하게 두고 피스톤에 추를 하나씩 올린다. 바깥 압력이 커지면 부피가 줄고, 줄어든 만큼 분자가 더 자주 부딪혀 기체의 압력이 바깥 압력과 같아진다.</p>${LEG}</section>
      ${GR2}${stagesCard()}${stCard()}
      <section class="card"><h3>1 mol, 300 K</h3><table class="cmp" id="btab"><tr><th>추</th><th>P (atm)</th><th>V (L)</th><th>PV</th></tr>
        <tr data-s="0"><td>0</td><td>1</td><td>24.6</td><td>24.6</td></tr><tr data-s="1"><td>1</td><td>2</td><td>12.3</td><td>24.6</td></tr>
        <tr data-s="2"><td>2</td><td>3</td><td>8.2</td><td>24.6</td></tr><tr data-s="3"><td>3</td><td>4</td><td>6.15</td><td>24.6</td></tr></table></section>
      ${eqCard("식", [[H`PV = k \quad (n,\ T \text{ 일정})`, "보일 법칙"], [H`P_1V_1 = P_2V_2`, H`예: 1 atm, 24.6 L → 4 atm이면 $V_2 = \frac{1 \times 24.6}{4} = 6.15$ L`]])}
      <section class="card"><h3>관련된 사실</h3>
        ${fact("보일의 J자 관 (1662)", "보일은 한쪽이 막힌 J자 유리관에 수은을 부어 공기를 가두고, 수은을 더 부을수록 갇힌 공기의 부피가 압력에 반비례하여 줄어드는 것을 측정했다. 프랑스의 마리오트도 1676년 같은 법칙을 따로 발표해 ‘보일–마리오트 법칙’이라고도 한다.")}
        ${fact("잠수와 폐", "물속으로 10 m 내려갈 때마다 압력이 약 1 atm씩 커진다. 수심 30 m(4 atm)에서 들이마신 공기는 수면에서 부피가 4배가 되려 하므로, 스쿠버 다이버는 숨을 참은 채로 빨리 올라오면 안 된다.")}
        ${fact("높은 산의 과자 봉지", "높은 산에서는 대기압이 낮아 봉지 속 공기의 부피가 커진다. 그래서 산 위에서 과자 봉지가 빵빵하게 부푼다.")}
      </section>${selCard}` },
  charles: { name: "③ 샤를 법칙", unit: "s", build: buildCharles, update: updCharles, dur: 50, stages: ST_C, cam: CAM_C[0], onStage: () => camFit(CAM_C[0], 1200), graph: graphCharles, meter: gMeter,
    ui: (t, i) => { hlRows("ctab", i, (s) => s); statsUpd(); },
    panel: () => `<section class="card"><h2>샤를 법칙 — 온도와 부피</h2>
      <p>바깥 압력(1 atm)과 기체의 양을 일정하게 두고 기체를 데운다. 분자가 빨라져 피스톤을 더 세게 밀므로, 압력이 다시 1 atm이 될 때까지 부피가 커진다.</p>${LEG}</section>
      ${GR2}${stagesCard()}${stCard()}
      <section class="card"><h3>1 mol, 1 atm</h3><table class="cmp" id="ctab"><tr><th>t (°C)</th><th>T (K)</th><th>V (L)</th><th>V/T</th></tr>
        <tr data-s="0"><td>0</td><td>273</td><td>22.4</td><td>0.082</td></tr><tr data-s="1"><td>27</td><td>300</td><td>24.6</td><td>0.082</td></tr>
        <tr data-s="2"><td>100</td><td>373</td><td>30.6</td><td>0.082</td></tr><tr data-s="3"><td>177</td><td>450</td><td>36.9</td><td>0.082</td></tr></table></section>
      ${eqCard("식", [[H`V = V_0\left(1 + \frac{t}{273}\right)`, "t: 섭씨온도, V₀: 0 °C일 때의 부피"], [H`\frac{V}{T} = k \quad (n,\ P \text{ 일정})`, "T = t + 273 (절대 온도, K)"], [H`\frac{V_1}{T_1} = \frac{V_2}{T_2}`, ""]])}
      <section class="card"><h3>관련된 사실</h3>
        ${fact("샤를과 게이뤼삭", "샤를은 1787년 무렵 이 관계를 알아냈지만 발표하지 않았다. 1802년 게이뤼삭이 여러 기체로 정밀하게 측정해 발표하면서 샤를의 이름을 붙였다. 샤를은 1783년 사람을 태운 첫 수소 기구를 직접 타고 하늘을 날기도 했다.")}
        ${fact("절대 온도 (켈빈, 1848)", "켈빈(윌리엄 톰슨)은 기체의 성질과 상관없는 온도 눈금을 제안했다. 그 0점이 −273.15 °C인 절대 영도이다. 실제로 0 K에 이를 수는 없지만, 실험실에서는 10억분의 1 K보다 낮은 온도까지 내렸다.")}
        ${fact("열기구", "열기구 속 공기를 데우면 부피가 커지려 하므로 일부가 아래 입구로 빠져나간다. 기구 속 공기가 바깥 공기보다 가벼워져(밀도가 작아져) 뜬다.")}
        ${fact("찌그러진 탁구공", "찌그러진 탁구공을 뜨거운 물에 넣으면 속의 공기가 팽창하여 다시 둥글게 펴진다.")}
      </section>${selCard}` },
  gl: { name: "④ 부피 고정 · 아보가드로", unit: "s", build: buildGL, update: updGL, dur: 62, stages: ST_G, cam: CAM_G[0], onStage: () => camFit(CAM_G[0], 1200), graph: graphGL, meter: gMeter,
    ui: (t, i) => { hlRows("gtab", i, (s) => (s === 2 ? [0, 1, 2] : s === 3 ? [4, 5, 6] : -1)); statsUpd(); },
    panel: () => `<section class="card"><h2>부피를 고정하면 · 아보가드로 법칙</h2>
      <p>앞부분은 핀으로 부피를 묶고 가열해 <b>압력과 온도</b>의 관계를, 뒷부분은 온도와 압력을 일정하게 두고 분자를 넣고 빼서 <b>부피와 몰수</b>의 관계를 본다.</p>${LEG}</section>
      ${GR2}${stagesCard()}${stCard()}
      <section class="card"><h3>네 가지 관계</h3><table class="cmp" id="gtab"><tr><th>일정</th><th>바꾸는 것</th><th>관계</th></tr>
        <tr data-s="0"><td>n, T</td><td>P</td><td>$PV = k$ (보일, ②)</td></tr><tr data-s="1"><td>n, P</td><td>T</td><td>$V/T = k$ (샤를, ③)</td></tr>
        <tr data-s="2"><td>n, V</td><td>T</td><td>$P/T = k$ (압력–온도)</td></tr>
        <tr data-s="3"><td>T, P</td><td>n</td><td>$V/n = k$ (아보가드로)</td></tr></table></section>
      ${eqCard("식", [[H`\frac{P}{T} = k \quad (n,\ V \text{ 일정})`, "압력–온도 관계"], [H`\frac{V}{n} = k \quad (T,\ P \text{ 일정})`, "아보가드로 법칙"], [H`V_m = 22.4\ \text{L/mol} \quad (0\ ^\circ\text{C},\ 1\ \text{atm})`, "기체의 종류와 상관없다"]])}
      <section class="card"><h3>관련된 사실</h3>
        ${fact("아보가드로의 가설 (1811)", "아보가드로는 ‘같은 온도, 같은 압력에서 같은 부피의 기체 속에는 같은 수의 분자가 있다’고 주장했다. 기체가 반응할 때 부피가 간단한 정수비를 이루는 까닭(게이뤼삭의 기체 반응 법칙)이 이것으로 설명된다. 이 가설은 약 50년 뒤에야 널리 받아들여졌다.")}
        ${fact("타이어와 스프레이 통", "부피가 거의 변하지 않는 그릇 속 기체는 데우면 압력이 커진다. 한여름 뙤약볕 아래 타이어의 압력이 높아지고, 스프레이 통을 불 가까이 두면 터질 수 있는 까닭이다.")}
        ${fact("압력 밥솥", "뚜껑을 꽉 닫은 압력 밥솥은 부피가 일정해 가열하면 압력이 커지고, 압력이 높아지면 물의 끓는점이 약 120 °C로 올라가 밥이 빨리 익는다.")}
      </section>${selCard}` },
  free: { name: "⑤ PV = nRT 직접 해 보기", unit: "s", build: buildFree, update: updFree, dur: 60, stages: ST_F, cam: CAM_F[0], onStage: (i) => { applyF(i); camFit(CAM_F[0], 1200); }, bind: bindFree, meter: gMeter,
    ui: () => {},
    panel: () => `<section class="card"><h2>이상 기체 방정식 직접 해 보기</h2>
      <p>온도, 분자 수, 그리고 바깥 압력(또는 부피)을 바꾸어 보자. 기체가 자리를 잡으면 언제나 $PV = nRT$ 가 성립한다.</p>
      <div class="man"><span style="min-width:78px">피스톤</span><button type="button" data-gm="P">자유 (압력 고정)</button><button type="button" data-gm="V">핀 고정 (부피 고정)</button></div>
      <div class="man"><span style="min-width:78px">온도 T</span><input id="tSl" type="range" min="150" max="600" step="10"><span id="tOut" style="min-width:92px;text-align:right"></span></div>
      <div class="man"><span style="min-width:78px">몰수 n</span><input id="nSl" type="range" min="0.5" max="1.5" step="0.05"><span id="nOut" style="min-width:92px;text-align:right"></span></div>
      <div class="man" id="pRow"><span style="min-width:78px">바깥 압력 P</span><input id="pSl" type="range" min="0.5" max="4" step="0.05"><span id="pOut" style="min-width:92px;text-align:right"></span></div>
      <div class="man" id="vRow"><span style="min-width:78px">부피 V</span><input id="vSl" type="range" min="5" max="45" step="0.5"><span id="vOut" style="min-width:92px;text-align:right"></span></div>
      <p id="fOut" style="font-size:13.5px"></p>${LEG}</section>
      ${GR2}${stagesCard()}${stCard()}
      ${eqCard("식", [[H`PV = nRT`, "이상 기체 방정식"], [H`R = 0.082\ \text{atm·L/(mol·K)} = 8.31\ \text{J/(mol·K)}`, "기체 상수"], [H`\frac{P_1V_1}{n_1T_1} = \frac{P_2V_2}{n_2T_2}`, "두 상태를 견줄 때"]])}
      <section class="card"><h3>이상 기체와 실제 기체</h3><p>실제 기체 분자는 크기가 있고 서로 약하게 끌어당긴다. 그래서 <b>압력이 높거나 온도가 낮으면</b> 이상 기체 방정식에서 벗어난다. 압력이 낮고 온도가 높을수록 실제 기체도 이상 기체처럼 행동한다.</p>
        ${fact("판데르발스 방정식 (1873)", "판데르발스는 분자의 크기(b)와 분자 사이의 인력(a)을 넣어 $\\left(P + \\frac{an^2}{V^2}\\right)(V - nb) = nRT$ 를 세웠다. 이 공로로 1910년 노벨 물리학상을 받았다.")}
        ${fact("이 실험실의 분자", "분자 300개를 1 mol로 나타냈다. 계산에서는 분자의 크기를 아주 작게 두고 분자 사이의 힘은 넣지 않아 이상 기체에 가깝다. 압력계의 값이 조금씩 흔들리는 것은 분자 수가 적기 때문이며, 실제 기체(약 10²³개)에서는 흔들림이 느껴지지 않는다.")}
      </section>${selCard}` },
};
