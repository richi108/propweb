const APP_QUESTIONS = [
  { firm: 'Apex Trader', text: 'ถ้าพอร์ตบวกแล้ว Drawdown ขยับตาม หมายความว่าห้ามย่อเกินจุดนั้นใช่ไหม?', reply: 'ใช่ครับ แบบ Trailing จะขยับเพดานขาดทุนตามยอดสูงสุดที่ทำได้จนกว่าจะล็อก' },
  { firm: 'FTMO', text: 'เทรดช่วงข่าวแรงมีข้อห้ามอะไรที่คนชอบพลาดไหม?', reply: 'เช็กบัญชีให้ชัดว่าอนุญาตให้ถือข้ามข่าวไหม และระวังสเปรดหรือสลิปเพจช่วงข่าวออก' }
];

const SHUTDOWNS = [
  { name: 'My Forex Funds (อดีต)', status: 'ปิดตัว / ถูกระงับ', detail: 'เคยเป็นเจ้าใหญ่ แต่เจอกรณีถูกหน่วยงานกำกับดูแลสั่งระงับและหยุดดำเนินการ เป็นเคสตัวอย่างที่ทำให้คนระวังเรื่องความโปร่งใสมากขึ้น' },
  { name: 'ค่ายเล็กเปิดใหม่ปั่นโปรลด 90%', status: 'ความเสี่ยงสูง / หยุดจ่าย', detail: 'หลายค่ายเปิดมาขายพอร์ตถูกมากแต่จ่ายช้าหรือยกเลิกบัญชีโดยอ้างกฎคลุมเครือ ควรเช็กประวัติการจ่ายจริงก่อนเสมอ' }
];

const GUIDES = [
  { title: 'Max Drawdown สำคัญกว่าขนาดพอร์ต', body: 'พอร์ต $100,000 แต่ Max DD 5% แปลว่าพื้นที่เสียจริงคือ $5,000 ต้องดูทุนที่เสียได้จริงคู่กับค่าสอบเสมอ' },
  { title: 'ความเสี่ยงต่อไม้สัมพันธ์กับโอกาสผ่าน', body: 'ถ้าเสี่ยงไม้ละ 3–5% เจอแพ้ติดกัน 2–3 ไม้พอร์ตจะกดดันทันที หลายคนตกเพราะคุมความเสี่ยงต่อไม้ไม่ได้ มากกว่าเพราะกราฟไม่แม่น' },
  { title: 'อ่านกฎถอนเงินก่อนจ่ายค่าสอบ', body: 'ดูให้รู้ว่าถอนได้เมื่อไหร่ มีกฎสม่ำเสมอ (Consistency) ไหม และต้องทำกำไรขั้นต่ำกี่วันก่อนขอเบิก' }
];

const SIM_PRESETS = {
  'ftmo-100k': { balance: 100000, targetUsd: 10000, maxDdUsd: 10000, dailyLoss: 5000, days: 30, ddType: 'static' },
  'topstep-50k': { balance: 50000, targetUsd: 3000, maxDdUsd: 2000, dailyLoss: 1000, days: 30, ddType: 'trailing' },
  'apex-50k': { balance: 50000, targetUsd: 3000, maxDdUsd: 2500, dailyLoss: 0, days: 30, ddType: 'trailing' }
};

function sampleTradeAmount(baseAmount, variance) {
  if (!variance || variance <= 0) return baseAmount;
  const u1 = Math.max(1e-6, Math.random());
  const u2 = Math.random();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  const factor = Math.max(0.15, 1 + z * variance);
  return baseAmount * factor;
}

function simulateSingleAttempt(cfg, winRateDecimal, recordCurve = false) {
  const startEq = cfg.balance;
  const targetEq = startEq + cfg.targetUsd;
  const fixedFloor = startEq - cfg.maxDdUsd;

  let equity = startEq;
  let peakEquity = startEq;
  let maxDdSeen = 0;
  const curve = recordCurve ? [{ day: 0, eq: startEq }] : null;

  const fullDays = Math.floor(cfg.days);
  const remFraction = cfg.days - fullDays;
  const totalDaySteps = fullDays + (remFraction > 0 ? 1 : 0);

  for (let d = 1; d <= totalDaySteps; d++) {
    const dayStartEq = equity;
    const tradesToday = d <= fullDays
      ? Math.max(1, Math.round(cfg.tradesPerDay))
      : Math.max(1, Math.round(cfg.tradesPerDay * remFraction));

    for (let t = 0; t < tradesToday; t++) {
      const isWin = Math.random() < winRateDecimal;
      const pnl = isWin
        ? sampleTradeAmount(cfg.avgWin, cfg.variance)
        : -sampleTradeAmount(cfg.avgLoss, cfg.variance);

      equity += pnl;
      if (equity > peakEquity) peakEquity = equity;

      const ddFloor = cfg.ddType === 'trailing'
        ? Math.max(fixedFloor, peakEquity - cfg.maxDdUsd)
        : fixedFloor;

      const currentDd = Math.max(0, peakEquity - equity);
      if (currentDd > maxDdSeen) maxDdSeen = currentDd;

      if (equity <= ddFloor) {
        if (recordCurve) curve.push({ day: d, eq: equity });
        return { outcome: 'fail', reason: 'max_dd', days: d, maxDd: maxDdSeen, pnl: equity - startEq, curve };
      }

      if (cfg.dailyLoss > 0 && (dayStartEq - equity) >= cfg.dailyLoss) {
        if (recordCurve) curve.push({ day: d, eq: equity });
        return { outcome: 'fail', reason: 'daily_loss', days: d, maxDd: maxDdSeen, pnl: equity - startEq, curve };
      }

      if (equity >= targetEq) {
        if (recordCurve) curve.push({ day: d, eq: equity });
        return { outcome: 'pass', reason: 'target', days: d, maxDd: maxDdSeen, pnl: equity - startEq, curve };
      }
    }

    if (recordCurve) curve.push({ day: d, eq: equity });
  }

  return { outcome: 'timeout', reason: 'timeout', days: cfg.days, maxDd: maxDdSeen, pnl: equity - startEq, curve };
}

function runMonteCarlo(cfg, winRatePct, iterations, collectCurves = false) {
  const wr = Math.min(0.99, Math.max(0.01, winRatePct / 100));
  let passCount = 0;
  let failCount = 0;
  let dailyLimitHits = 0;
  let timeoutCount = 0;
  let passDaysSum = 0;
  let passPnlSum = 0;
  const ddList = [];
  const sampleCurves = [];

  for (let i = 0; i < iterations; i++) {
    const keepCurve = collectCurves && sampleCurves.length < 50;
    const res = simulateSingleAttempt(cfg, wr, keepCurve);
    ddList.push(res.maxDd);
    if (keepCurve) sampleCurves.push({ outcome: res.outcome, points: res.curve });

    if (res.outcome === 'pass') {
      passCount++;
      passDaysSum += res.days;
      passPnlSum += res.pnl;
    } else if (res.outcome === 'fail') {
      failCount++;
      if (res.reason === 'daily_loss') dailyLimitHits++;
    } else {
      timeoutCount++;
    }
  }

  ddList.sort((a, b) => a - b);
  const medianDd = ddList[Math.floor(ddList.length / 2)] || 0;

  return {
    winRatePct,
    passRate: (passCount / iterations) * 100,
    failRate: (failCount / iterations) * 100,
    dailyLimitRate: (dailyLimitHits / iterations) * 100,
    timeoutRate: (timeoutCount / iterations) * 100,
    avgDaysToPass: passCount > 0 ? passDaysSum / passCount : null,
    avgPassPnl: passCount > 0 ? passPnlSum / passCount : 0,
    medianDd,
    sampleCurves
  };
}

let lastSimSnapshot = null;

function drawEquityCurves(cfg, sampleCurves) {
  const canvas = document.getElementById('mcCanvas');
  if (!canvas || !sampleCurves || !sampleCurves.length) return;
  lastSimSnapshot = { cfg, sampleCurves };

  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth || 680;
  const cssH = canvas.clientHeight || 290;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);

  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);

  const pad = { top: 22, right: 18, bottom: 28, left: 58 };
  const plotW = cssW - pad.left - pad.right;
  const plotH = cssH - pad.top - pad.bottom;

  const isDark = document.documentElement.dataset.theme === 'dark';
  const bg = isDark ? '#0b0b0b' : '#ffffff';
  const gridColor = isDark ? '#222222' : '#ececec';
  const labelColor = isDark ? '#a0a0a0' : '#555555';
  const passStroke = isDark ? 'rgba(245, 245, 245, 0.78)' : 'rgba(20, 20, 20, 0.78)';
  const timeoutStroke = isDark ? 'rgba(160, 160, 160, 0.24)' : 'rgba(120, 120, 120, 0.25)';
  const failStroke = isDark ? 'rgba(248, 113, 113, 0.34)' : 'rgba(185, 28, 28, 0.28)';
  const targetLine = isDark ? '#4ade80' : '#15803d';
  const ddLine = isDark ? '#f87171' : '#b91c1c';
  const medianLine = isDark ? '#ffffff' : '#111111';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cssW, cssH);

  const targetEq = cfg.balance + cfg.targetUsd;
  const ddFloor = cfg.balance - cfg.maxDdUsd;
  let minEq = Math.min(cfg.balance, ddFloor) - cfg.maxDdUsd * 0.25;
  let maxEq = Math.max(cfg.balance, targetEq) + cfg.targetUsd * 0.25;
  let maxDay = Math.max(1, cfg.days);

  sampleCurves.forEach(s => {
    s.points.forEach(pt => {
      if (pt.eq < minEq) minEq = pt.eq;
      if (pt.eq > maxEq) maxEq = pt.eq;
      if (pt.day > maxDay) maxDay = pt.day;
    });
  });

  const xOf = d => pad.left + (d / maxDay) * plotW;
  const yOf = eq => pad.top + ((maxEq - eq) / Math.max(1, maxEq - minEq)) * plotH;

  // Grid & Y labels
  ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.lineWidth = 1;
  const steps = 4;
  for (let i = 0; i <= steps; i++) {
    const val = minEq + ((maxEq - minEq) / steps) * i;
    const y = yOf(val);
    ctx.strokeStyle = gridColor;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(cssW - pad.right, y);
    ctx.stroke();

    ctx.fillStyle = labelColor;
    const kVal = Math.abs(val) >= 1000 ? `$${(val / 1000).toFixed(1).replace(/\.0$/, '')}k` : `$${Math.round(val)}`;
    ctx.fillText(kVal, 6, y + 4);
  }

  // X labels
  const xTicks = 6;
  for (let i = 0; i <= xTicks; i++) {
    const d = Math.round((maxDay / xTicks) * i);
    const x = xOf(d);
    ctx.fillStyle = labelColor;
    ctx.fillText(`D${d}`, x - 8, cssH - 8);
  }

  // Target & Max DD dashed lines
  ctx.save();
  ctx.setLineDash([5, 4]);

  const yTarget = yOf(targetEq);
  ctx.strokeStyle = targetLine;
  ctx.beginPath();
  ctx.moveTo(pad.left, yTarget);
  ctx.lineTo(cssW - pad.right, yTarget);
  ctx.stroke();
  ctx.fillStyle = targetLine;
  ctx.fillText(`Target ($${Math.round(targetEq / 1000)}k)`, pad.left + 6, yTarget - 5);

  const yDd = yOf(ddFloor);
  ctx.strokeStyle = ddLine;
  ctx.beginPath();
  ctx.moveTo(pad.left, yDd);
  ctx.lineTo(cssW - pad.right, yDd);
  ctx.stroke();
  ctx.fillStyle = ddLine;
  ctx.fillText(`Max DD ($${Math.round(ddFloor / 1000)}k)`, pad.left + 6, yDd - 5);
  ctx.restore();

  // Draw curves by outcome: timeout -> fail -> pass
  const renderSeries = (list, stroke, width) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    list.forEach(s => {
      if (!s.points || s.points.length < 2) return;
      ctx.beginPath();
      s.points.forEach((pt, idx) => {
        const px = xOf(pt.day);
        const py = yOf(pt.eq);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    });
  };

  renderSeries(sampleCurves.filter(s => s.outcome === 'timeout'), timeoutStroke, 1);
  renderSeries(sampleCurves.filter(s => s.outcome === 'fail'), failStroke, 1.15);
  renderSeries(sampleCurves.filter(s => s.outcome === 'pass'), passStroke, 1.5);

  // Median trajectory across sample curves
  const medianPts = [];
  for (let d = 0; d <= maxDay; d++) {
    const vals = sampleCurves.map(s => {
      const exact = s.points.find(p => p.day === d);
      if (exact) return exact.eq;
      const last = s.points[s.points.length - 1];
      return last ? last.eq : cfg.balance;
    }).sort((a, b) => a - b);
    if (vals.length) {
      medianPts.push({ day: d, eq: vals[Math.floor(vals.length / 2)] });
    }
  }
  if (medianPts.length > 1) {
    ctx.save();
    ctx.strokeStyle = medianLine;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    medianPts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(xOf(pt.day), yOf(pt.eq));
      else ctx.lineTo(xOf(pt.day), yOf(pt.eq));
    });
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
function getSimulatorConfig() {
  return {
    balance: Number(document.getElementById('simBalance').value) || 100000,
    targetUsd: Number(document.getElementById('simTargetUsd').value) || 10000,
    maxDdUsd: Number(document.getElementById('simMaxDdUsd').value) || 10000,
    dailyLoss: Number(document.getElementById('simDailyLoss').value) || 0,
    days: Number(document.getElementById('simDays').value) || 30,
    ddType: document.getElementById('simDdType').value,
    winRate: Number(document.getElementById('simWinRate').value) || 50,
    avgWin: Number(document.getElementById('simAvgWin').value) || 600,
    avgLoss: Number(document.getElementById('simAvgLoss').value) || 400,
    tradesPerDay: Number(document.getElementById('simTradesPerDay').value) || 3,
    variance: Number(document.getElementById('simVariance').value) || 0,
    fee: Number(document.getElementById('simFee').value) || 0,
    payout: Number(document.getElementById('simPayout').value) || 0,
    iterations: Math.min(10000, Math.max(200, Number(document.getElementById('simIterations').value) || 3000))
  };
}
function runSimulator() {
  const cfg = getSimulatorConfig();
  const p = cfg.winRate / 100;
  const evPerTrade = p * cfg.avgWin - (1 - p) * cfg.avgLoss;
  const totalLossVol = (1 - p) * cfg.avgLoss;
  const profitFactor = totalLossVol > 0 ? (p * cfg.avgWin) / totalLossVol : 0;

  const main = runMonteCarlo(cfg, cfg.winRate, cfg.iterations, true);
  document.getElementById('curveTotalLabel').textContent = cfg.iterations.toLocaleString();
  drawEquityCurves(cfg, main.sampleCurves);

  const shifts = [-10, -5, 0, 5, 10];
  const sensRows = shifts.map(delta => {
    const rate = Math.min(99, Math.max(1, cfg.winRate + delta));
    const r = delta === 0 ? main : runMonteCarlo(cfg, rate, Math.min(2000, cfg.iterations), false);
    const activeCls = delta === 0 ? 'class="sens-row-active"' : '';
    return `
      <tr ${activeCls}>
        <td>${rate}% ${delta === 0 ? '←' : ''}</td>
        <td>${r.passRate.toFixed(1)}%</td>
        <td>${r.avgDaysToPass ? r.avgDaysToPass.toFixed(1) + 'd' : '-'}</td>
        <td>${r.failRate.toFixed(1)}%</td>
      </tr>
    `;
  }).join('');

  document.getElementById('simOutput').innerHTML = `
    <div class="row-top" style="align-items: baseline;">
      <div class="muted">Pass Probability (${cfg.iterations.toLocaleString()} รอบ)</div>
      <div class="big-num" style="margin:0;">${main.passRate.toFixed(1)}%</div>
    </div>
    <hr />
    <div class="two-col" style="font-size: 0.9rem;">
      <div>
        <div>Avg P&L (passing): <strong>+$${Math.round(main.avgPassPnl).toLocaleString()}</strong></div>
        <div>Avg Days to Pass: <strong>${main.avgDaysToPass ? main.avgDaysToPass.toFixed(1) + ' วัน' : '-'}</strong></div>
        <div>Daily Limit Hits: <strong>${main.dailyLimitRate.toFixed(1)}%</strong></div>
      </div>
      <div>
        <div>Timed Out: <strong>${main.timeoutRate.toFixed(1)}%</strong></div>
        <div>Median Max DD: <strong>$${Math.round(main.medianDd).toLocaleString()}</strong></div>
        <div>EV / Trade: <strong>${evPerTrade >= 0 ? '+' : ''}$${evPerTrade.toFixed(2)}</strong> · PF: <strong>${profitFactor.toFixed(2)}</strong></div>
      </div>
    </div>
  `;

  const pr = main.passRate / 100;
  const ev = pr * cfg.payout - cfg.fee;
  document.getElementById('simOutput').insertAdjacentHTML('beforeend', `
    <hr />
    <strong style="font-size:0.9rem;">EXPECTED VALUE (คุ้มไหม?)</strong>
    <div style="font-size:0.9rem; margin-top:6px;">
      <div>EV ต่อ 1 ครั้งสอบ: <strong>${ev >= 0 ? '+' : '-'}$${Math.abs(ev).toFixed(0)}</strong> <span class="muted">(โอกาสผ่าน × รายได้คาดหวัง − ค่าสอบ)</span></div>
      <div>ค่าสอบเฉลี่ยกว่าจะผ่าน: <strong>${pr > 0 ? '$' + Math.round(cfg.fee / pr).toLocaleString() : '—'}</strong></div>
      <div>Break-even Pass Rate: <strong>${cfg.payout > 0 ? (cfg.fee / cfg.payout * 100).toFixed(1) + '%' : '—'}</strong></div>
    </div>`);

  document.getElementById('simSensitivity').innerHTML = `
    <strong style="font-size: 0.9rem;">SENSITIVITY ANALYSIS</strong>
    <table class="sens-table">
      <thead>
        <tr>
          <th>Win Rate</th>
          <th>Pass Rate</th>
          <th>Avg Days</th>
          <th>Fail Rate</th>
        </tr>
      </thead>
      <tbody>${sensRows}</tbody>
    </table>
  `;
}

function renderQuestions() {
  document.getElementById('askList').innerHTML = APP_QUESTIONS.map(q => `
    <div class="box">
      <div class="pill">${q.firm}</div>
      <div style="margin: 6px 0;"><strong>ถาม:</strong> ${q.text}</div>
      <div class="muted"><strong>ตอบ:</strong> ${q.reply}</div>
    </div>
  `).join('');
}

function renderShutdowns() {
  document.getElementById('shutdownList').innerHTML = SHUTDOWNS.map(s => `
    <div class="box">
      <div class="row-top">
        <strong>${s.name}</strong>
        <span class="pill">${s.status}</span>
      </div>
      <p style="margin: 6px 0 0;">${s.detail}</p>
    </div>
  `).join('');
}

function renderGuides() {
  document.getElementById('guideList').innerHTML = GUIDES.map(g => `
    <div class="box">
      <strong>${g.title}</strong>
      <p class="muted" style="margin-top: 4px;">${g.body}</p>
    </div>
  `).join('');
}

function bindEvents() {
  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', e => {
      if (btn.tagName === 'A') e.preventDefault();
      const targetTab = btn.dataset.tab;
      document.querySelectorAll('.nav-link').forEach(b => {
        b.classList.toggle('active', b.dataset.tab === targetTab);
      });
      document.querySelectorAll('.panel').forEach(p => {
        p.classList.toggle('active', p.id === `tab-${targetTab}`);
      });
    });
  });

  document.getElementById('themeBtn').addEventListener('click', e => {
    const root = document.documentElement;
    const isDark = root.dataset.theme === 'dark';
    root.dataset.theme = isDark ? 'light' : 'dark';
    e.target.textContent = isDark ? 'BLACK MODE' : 'LIGHT MODE';
    if (lastSimSnapshot) drawEquityCurves(lastSimSnapshot.cfg, lastSimSnapshot.sampleCurves);
  });

  document.getElementById('simPreset').addEventListener('change', e => {
    const preset = SIM_PRESETS[e.target.value];
    if (!preset) return;
    document.getElementById('simBalance').value = preset.balance;
    document.getElementById('simTargetUsd').value = preset.targetUsd;
    document.getElementById('simMaxDdUsd').value = preset.maxDdUsd;
    document.getElementById('simDailyLoss').value = preset.dailyLoss;
    document.getElementById('simDays').value = preset.days;
    document.getElementById('simDdType').value = preset.ddType;
    runSimulator();
  });

  document.getElementById('simForm').addEventListener('submit', e => {
    e.preventDefault();
    runSimulator();
  });

  document.getElementById('askForm').addEventListener('submit', e => {
    e.preventDefault();
    const firm = document.getElementById('askFirm').value.trim();
    const text = document.getElementById('askText').value.trim();
    if (!firm || !text) return;
    APP_QUESTIONS.unshift({
      firm,
      text,
      reply: 'รับคำถามไว้แล้วครับ รออัปเดตคำตอบจากทีมข้อมูลและคนใช้งาน'
    });
    e.target.reset();
    renderQuestions();
  });
}
let currentProfileName = 'FTMO';
let currentProfileSubTab = 'overview';

function switchMainTab(tabName) {
  document.querySelectorAll('.nav-link').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === tabName);
  });
  document.querySelectorAll('.panel').forEach(p => {
    p.classList.toggle('active', p.id === `tab-${tabName}`);
  });
}

function populateProfileSelect() {
  const sel = document.getElementById('profileFirmSelect');
  if (!sel) return;
  const keys = Object.keys(FIRM_PROFILES);
  sel.innerHTML = keys.map(k => `<option value="${k}" ${k === currentProfileName ? 'selected' : ''}>${FIRM_PROFILES[k].name}</option>`).join('');
}

function renderFirmProfile(firmKey = currentProfileName, subTab = currentProfileSubTab) {
  const container = document.getElementById('profileContainer');
  if (!container) return;
  const p = FIRM_PROFILES[firmKey] || FIRM_PROFILES['FTMO'];
  currentProfileName = firmKey in FIRM_PROFILES ? firmKey : 'FTMO';
  currentProfileSubTab = subTab;

  const promoHtml = p.promotions.map(promo => `
    <div class="promo-card">
      <div>
        <span class="pill">PROMOTION</span>
        <div style="margin-top: 6px;"><strong>${promo.title}</strong></div>
        <div class="muted">${promo.detail} · หมดเขต: ${promo.ends}</div>
      </div>
      <div class="promo-code-box">
        <span class="code-badge">${promo.code}</span>
        <button type="button" class="outline-btn" data-copy-code="${promo.code}">คัดลอกโค้ด</button>
      </div>
    </div>
  `).join('');

  let tabBody = '';
  if (subTab === 'overview') {
    tabBody = `
      <div class="box stack-sm">
        <strong>สรุปภาพรวม (Overview)</strong>
        <p class="muted">${p.summary}</p>
        <hr />
        <div><strong>แพลตฟอร์มที่รองรับ:</strong> ${p.platforms.join(', ')}</div>
        <div><strong>ช่องทางชำระเงิน:</strong> ${p.paymentMethods.join(', ')}</div>
        <div><strong>ช่องทางถอนเงิน:</strong> ${p.payoutMethods.join(', ')}</div>
        <div><strong>Leverage / Contract Limit:</strong> ${p.leverage.join(' · ')}</div>
        <div><strong>Consistency Rules:</strong> ${p.consistency.join(' · ')}</div>
      </div>
    `;
  } else if (subTab === 'plans') {
    const rows = p.plans.map(pl => `
      <tr>
        <td><strong>${pl.name}</strong></td>
        <td class="num">${pl.size}</td>
        <td class="num">${pl.fee}</td>
        <td class="num"><strong>${pl.discount}</strong></td>
      </tr>
    `).join('');
    tabBody = `
      <div class="box" style="overflow-x:auto;">
        <strong>แผนสอบและราคา (Challenges)</strong>
        <table class="plan-table" style="margin-top:8px;">
          <thead>
            <tr><th>แพ็กเกจ</th><th class="num">ขนาดพอร์ต</th><th class="num">ราคาปกติ</th><th class="num">ราคาหลังลด</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  } else if (subTab === 'rules') {
    tabBody = `
      <div class="rule-list">
        ${p.rules.map(r => `
          <div class="box">
            <strong>${r.title}</strong>
            <p class="muted" style="margin-top:4px;">${r.desc}</p>
          </div>
        `).join('')}
      </div>
    `;
  } else if (subTab === 'payouts') {
    tabBody = `
      <div class="box stack-sm">
        <strong>นโยบายการถอนเงิน (Payout Policy)</strong>
        <ul style="margin:6px 0 0; padding-left:18px;">
          ${p.payoutPolicy.map(line => `<li style="margin-bottom:4px;">${line}</li>`).join('')}
        </ul>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="box">
      <div class="profile-hero">
        <div>
          <span class="pill">${p.market.toUpperCase()}</span>
          <h1 style="margin:8px 0 4px;">${p.name}</h1>
          <p class="muted">${p.summary}</p>
        </div>
        <div style="text-align:right;">
          <div class="muted">รีวิว / Trustpilot</div>
          <div class="big-num" style="margin:2px 0;">${p.trustpilot}</div>
          <div class="muted">${p.rating}</div>
        </div>
      </div>

      <div class="meta-grid">
        <div class="meta-item"><div class="meta-label">CEO</div><div class="meta-value">${p.ceo}</div></div>
        <div class="meta-item"><div class="meta-label">ประเทศที่ตั้ง</div><div class="meta-value">${p.country}</div></div>
        <div class="meta-item"><div class="meta-label">ก่อตั้งเมื่อ</div><div class="meta-value">${p.founded}</div></div>
        <div class="meta-item"><div class="meta-label">อายุการดำเนินงาน</div><div class="meta-value">${p.yearsActive}</div></div>
      </div>
    </div>

    <div class="stack-sm">
      <strong style="font-size:0.95rem;">โปรโมชั่นและโค้ดส่วนลดล่าสุด</strong>
      ${promoHtml}
    </div>

    <div class="sub-tabs">
      <button type="button" class="sub-tab-btn ${subTab === 'overview' ? 'active' : ''}" data-subtab="overview">แนะนำ & ข้อมูลหลัก</button>
      <button type="button" class="sub-tab-btn ${subTab === 'plans' ? 'active' : ''}" data-subtab="plans">แผนสอบ (${p.plans.length})</button>
      <button type="button" class="sub-tab-btn ${subTab === 'rules' ? 'active' : ''}" data-subtab="rules">กฎการเทรด</button>
      <button type="button" class="sub-tab-btn ${subTab === 'payouts' ? 'active' : ''}" data-subtab="payouts">เงื่อนไขถอนเงิน</button>
    </div>

    ${tabBody}
  `;

  container.querySelectorAll('[data-subtab]').forEach(btn => {
    btn.addEventListener('click', () => renderFirmProfile(currentProfileName, btn.dataset.subtab));
  });

  container.querySelectorAll('[data-copy-code]').forEach(btn => {
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(btn.dataset.copyCode);
      const old = btn.textContent;
      btn.textContent = 'คัดลอกแล้ว!';
      setTimeout(() => { btn.textContent = old; }, 1200);
    });
  });
}
document.getElementById('backToFinderBtn')?.addEventListener('click', () => {
    switchMainTab('finder');
  });

  document.getElementById('profileFirmSelect')?.addEventListener('change', e => {
    renderFirmProfile(e.target.value, 'overview');
  });

  document.addEventListener('click', e => {
    const openBtn = e.target.closest('[data-open-profile]');
    if (!openBtn) return;
    const firmName = openBtn.dataset.openProfile;
    currentProfileName = firmName in FIRM_PROFILES ? firmName : 'FTMO';
    populateProfileSelect();
    renderFirmProfile(currentProfileName, 'overview');
    switchMainTab('profile');
  });
const FIRM_PROFILES = {
  'FTMO': {
    id: 'ftmo-futures',
    name: 'FTMO Futures',
    market: 'Futures',
    ceo: 'Otakar Šuffner',
    country: 'Czechia',
    founded: 'Aug 2026 (เครือ FTMO ก่อตั้งมานานกว่า 11 ปี)',
    yearsActive: '< 1 ปี (สาย Futures) / 11 ปี (แบรนด์หลัก)',
    trustpilot: '4.4 / 5',
    rating: '5.0 (2 รีวิว)',
    website: 'https://ftmo.com/en/futures/',
    summary: 'กองทุนสาย Futures จากสาธารณรัฐเช็กในเครือ FTMO เน้นแผนสอบแบบ 1-Step รองรับแพลตฟอร์ม TradingView, Tradovate และ NinjaTrader',
    platforms: ['NinjaTrader', 'TradingView', 'Tradovate'],
    paymentMethods: ['Credit/Debit Card', 'Apple Pay', 'Google Pay', 'PayPal', 'Revolut Pay'],
    payoutMethods: ['Visa Direct', 'Mastercard', 'Wise', 'Revolut'],
    leverage: ['$50K: 5 minis', '$100K: 10 minis', '$150K: 15 minis'],
    consistency: ['Growth Accounts: 40% ช่วงสอบ', 'Pro Accounts: 50% ช่วงสอบ'],
    promotions: [
      {
        title: '20% OFF แผน 50K Growth และ Pro',
        detail: 'ลด 20% สำหรับแพ็กเกจ 50K Growth และ Pro (จำกัดสูงสุด 3 ครั้งต่อผู้ใช้)',
        code: 'MATCH',
        ends: '27 Dec 2026'
      }
    ],
    plans: [
      { name: 'Pro - 1 Step 150K', size: '$150,000', fee: '$269.00', discount: '-' },
      { name: 'Pro - 1 Step 100K', size: '$100,000', fee: '$199.00', discount: '-' },
      { name: 'Pro - 1 Step 50K', size: '$50,000', fee: '$139.00', discount: '$111.20' },
      { name: 'Growth - 1 Step 150K', size: '$150,000', fee: '$229.00', discount: '-' },
      { name: 'Growth - 1 Step 100K', size: '$100,000', fee: '$169.00', discount: '-' },
      { name: 'Growth - 1 Step 50K', size: '$50,000', fee: '$119.00', discount: '$95.20' }
    ],
    rules: [
      { title: 'News Trading', desc: 'อนุญาตให้เทรดช่วงข่าวได้ทุกเฟส ไม่มีข้อจำกัดพิเศษ (ต้องไม่ผิดกฎ Forbidden Trading Practices)' },
      { title: 'VPN / VPS', desc: 'อนุญาตให้ใช้ VPN/VPS หรือเทรดขณะเดินทางได้ ตราบใดที่ไม่ได้พักอาศัยอยู่ในประเทศที่ถูกจำกัด' },
      { title: 'Trading Hours', desc: 'ไม่อนุญาตให้ถือออเดอร์ข้ามปิดตลาด ต้องปิดสถานะและยกเลิกคำสั่งทั้งหมดก่อน 4:10 p.m. ET ของทุกวัน' },
      { title: 'Expert Advisors (EA)', desc: 'ใช้ระบบเทรดอัตโนมัติได้ แต่ห้ามใช้ HFT, Latency Arbitrage หรือซอฟต์แวร์ที่เอาเปรียบระบบ' }
    ],
    payoutPolicy: [
      'Growth: ขั้นต่ำ 4 วันเทรด (กำไรวันละ $150+/$300+/$450+) ถอนได้ 50% ของกำไร สูงสุด $2,500–$4,000',
      'Pro: ขั้นต่ำ 5 วันเทรด (กำไรวันละ $200+/$300+/$500+) ถอนได้ 100% ของกำไร สูงสุด $5,000–$8,000',
      'ยอดถอนขั้นต่ำ: $20 และต้องมีกำไรใหม่ขั้นต่ำ 50% ของยอดที่ขอถอนในแต่ละรอบ'
    ]
  },
  'The5ers': {
    id: 'the5ers',
    name: 'The5ers',
    market: 'Forex',
    ceo: 'Gil Ben Hur',
    country: 'Israel',
    founded: '2016',
    yearsActive: '10 ปี',
    trustpilot: '4.8 / 5',
    rating: '4.8',
    website: 'https://the5ers.com/',
    summary: 'กองทุนสาย Forex และสเกลพอร์ตระยะยาว เน้นกติกานิ่งและแผน Scaling ไปจนถึงพอร์ตขนาดใหญ่',
    platforms: ['MT5'],
    paymentMethods: ['Credit/Debit Card', 'Crypto', 'Apple Pay'],
    payoutMethods: ['Rise', 'Wise', 'Bank Transfer'],
    leverage: ['สูงสุด 1:100 (ขึ้นกับแผน)'],
    consistency: ['ไม่มีกฎ Consistency แข็งในแผนหลัก'],
    promotions: [
      {
        title: 'ส่วนลดพิเศษ 5% สำหรับสมาชิกใหม่',
        detail: 'ใช้ได้กับแพ็กเกจ Bootcamp และ High Stakes',
        code: 'PROPHUB5',
        ends: 'ไม่ระบุวันหมดอายุ'
      }
    ],
    plans: [
      { name: 'High Stakes - 100K', size: '$100,000', fee: '$495.00', discount: '-' }
    ],
    rules: [
      { title: 'News Trading', desc: 'ตรวจสอบเงื่อนไขช่วงข่าวแรงตามประเภทแผนที่เลือก' },
      { title: 'Holding Overnight / Weekend', desc: 'รองรับการถือข้ามคืนและข้ามสัปดาห์ในแผนส่วนใหญ่' }
    ],
    payoutPolicy: ['ขอถอนกำไรได้ตามรอบหลังจากผ่านเงื่อนไขวันเทรดขั้นต่ำของแผน']
  }
};
bindEvents();
initFinder();
runSimulator();
renderQuestions();
renderShutdowns();
renderGuides();
populateProfileSelect();
renderFirmProfile('FTMO', 'overview');