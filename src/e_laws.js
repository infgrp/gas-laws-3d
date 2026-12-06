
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
