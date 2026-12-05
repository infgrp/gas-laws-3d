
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
    const he = this.heq(pr), hn = this.h + (he - this.h) * (1 - Math.exp(-dt / 0.6));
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
    this.scaleT(this.Tg, dt / 0.25);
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
