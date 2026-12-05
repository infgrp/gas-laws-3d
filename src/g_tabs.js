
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
        ${fact("샤를과 게이뤼삭", "샤를은 1787년 무렵 이 관계를 알아냈지만 발표하지 않았다. 1802년 게이뤼삭이 여러 기체로 정밀하게 측정해 발표하면서 샤를의 이름을 붙였다. 샤를은 1783년 수소 기구를 타고 처음 하늘을 난 사람이기도 하다.")}
        ${fact("절대 온도 (켈빈, 1848)", "켈빈(윌리엄 톰슨)은 기체의 성질과 상관없는 온도 눈금을 제안했다. 그 0점이 −273.15 °C인 절대 영도이다. 실제로 0 K에 이를 수는 없지만, 실험실에서는 10억분의 1 K보다 낮은 온도까지 내렸다.")}
        ${fact("열기구", "열기구 속 공기를 데우면 부피가 커지려 하므로 일부가 아래 입구로 빠져나간다. 기구 속 공기가 바깥 공기보다 가벼워져(밀도가 작아져) 뜬다.")}
        ${fact("찌그러진 탁구공", "찌그러진 탁구공을 뜨거운 물에 넣으면 속의 공기가 팽창하여 다시 둥글게 펴진다.")}
      </section>${selCard}` },
  gl: { name: "④ 부피 고정 · 아보가드로", unit: "s", build: buildGL, update: updGL, dur: 62, stages: ST_G, cam: CAM_G[0], onStage: () => camFit(CAM_G[0], 1200), graph: graphGL, meter: gMeter,
    ui: (t, i) => { hlRows("gtab", i, (s) => s); statsUpd(); },
    panel: () => `<section class="card"><h2>부피를 고정하면 · 아보가드로 법칙</h2>
      <p>앞부분은 핀으로 부피를 묶고 가열해 <b>압력과 온도</b>의 관계를, 뒷부분은 온도와 압력을 일정하게 두고 분자를 넣고 빼서 <b>부피와 몰수</b>의 관계를 본다.</p>${LEG}</section>
      ${GR2}${stagesCard()}${stCard()}
      <section class="card"><h3>네 가지 관계</h3><table class="cmp" id="gtab"><tr><th>일정</th><th>바꾸는 것</th><th>관계</th></tr>
        <tr data-s="9"><td>n, T</td><td>P</td><td>$PV = k$ (보일)</td></tr><tr data-s="9"><td>n, P</td><td>T</td><td>$V/T = k$ (샤를)</td></tr>
        <tr data-s="1"><td>n, V</td><td>T</td><td>$P/T = k$</td></tr><tr data-s="2"><td>n, V</td><td>T</td><td>$P/T = k$</td></tr>
        <tr data-s="4"><td>T, P</td><td>n</td><td>$V/n = k$ (아보가드로)</td></tr><tr data-s="5"><td>T, P</td><td>n</td><td>$V/n = k$ (아보가드로)</td></tr></table></section>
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
      <div class="man" id="vRow"><span style="min-width:78px">부피 V</span><input id="vSl" type="range" min="10" max="45" step="0.5"><span id="vOut" style="min-width:92px;text-align:right"></span></div>
      <p id="fOut" style="font-size:13.5px"></p>${LEG}</section>
      ${GR2}${stagesCard()}${stCard()}
      ${eqCard("식", [[H`PV = nRT`, "이상 기체 방정식"], [H`R = 0.082\ \text{atm·L/(mol·K)} = 8.31\ \text{J/(mol·K)}`, "기체 상수"], [H`\frac{P_1V_1}{n_1T_1} = \frac{P_2V_2}{n_2T_2}`, "두 상태를 견줄 때"]])}
      <section class="card"><h3>이상 기체와 실제 기체</h3><p>실제 기체 분자는 크기가 있고 서로 약하게 끌어당긴다. 그래서 <b>압력이 높거나 온도가 낮으면</b> 이상 기체 방정식에서 벗어난다. 압력이 낮고 온도가 높을수록 실제 기체도 이상 기체처럼 행동한다.</p>
        ${fact("판데르발스 방정식 (1873)", "판데르발스는 분자의 크기(b)와 분자 사이의 인력(a)을 넣어 $\\left(P + \\frac{an^2}{V^2}\\right)(V - nb) = nRT$ 를 세웠다. 이 공로로 1910년 노벨 물리학상을 받았다.")}
        ${fact("이 실험실의 분자", "분자 300개를 1 mol로 나타냈다. 계산에서는 분자의 크기를 아주 작게 두고 분자 사이의 힘은 넣지 않아 이상 기체에 가깝다. 압력계의 값이 조금씩 흔들리는 것은 분자 수가 적기 때문이며, 실제 기체(약 10²³개)에서는 흔들림이 느껴지지 않는다.")}
      </section>${selCard}` },
};
