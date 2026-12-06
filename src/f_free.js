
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
