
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
