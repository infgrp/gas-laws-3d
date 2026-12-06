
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
