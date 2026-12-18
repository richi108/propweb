let FIRMS = [];
const $ = id => document.getElementById(id);
const st = { tab: 'best', sort: 'trust', q: '', platform: 'all', promoOnly: false, cmp: [], open: null, favs: [] };
try { st.favs = JSON.parse(localStorage.getItem('ph_favs') || '[]'); } catch (e) {}
const usd = n => n == null ? '—' : '$' + Number(n).toLocaleString();
const compact = n => n == null ? '—' : n >= 1e6 ? '$' + +(n / 1e6).toFixed(2) + 'M' : '$' + Math.round(n / 1000) + 'K';
const minFee = f => f.plans.length ? Math.min(...f.plans.map(p => p.fee)) : null;
// Trust Score (beta): อายุแบรนด์ 0-50 + ตรวจกับแหล่งทางการแล้ว 10/30 + รายงานการถอนจากชุมชน 0-20
const trust = f => Math.round(Math.min(f.brandYears || 0, 10) * 5 + (f.verified ? 30 : 10) + Math.min(f.payoutReports || 0, 20));
const flash = msg => { const t = $('toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 1800); };

function visibleFirms() {
  const maxFee = +$('maxFeeInput').value || Infinity, minSize = +$('minSizeInput').value || 0;
  const minDd = +$('minDdInput').value || 0, kind = $('ddKindFilter').value;
  const list = FIRMS.filter(f => {
    if (st.tab === 'favs' && !st.favs.includes(f.id)) return false;
    if (st.tab === 'new' && !f.isNew) return false;
    if (st.q && !f.name.toLowerCase().includes(st.q)) return false;
    if (st.platform !== 'all' && !f.platforms.includes(st.platform)) return false;
    if (st.promoOnly && !f.promo) return false;
    if (!f.plans.length) return true; // ยังไม่มีข้อมูลแผน: แสดงไว้ ไม่ตัดทิ้ง
    return f.plans.some(p => p.fee <= maxFee && p.size >= minSize &&
      (p.maxDdUsd == null || p.maxDdUsd / p.size * 100 >= minDd) && (kind === 'all' || !p.ddType || p.ddType === kind));
  });
  const by = {
    trust: (a, b) => trust(b) - trust(a),
    fee: (a, b) => (minFee(a) ?? 1e9) - (minFee(b) ?? 1e9),
    alloc: (a, b) => (b.maxAlloc || 0) - (a.maxAlloc || 0),
    years: (a, b) => (b.brandYears || 0) - (a.brandYears || 0),
    name: (a, b) => a.name.localeCompare(b.name)
  };
  return list.sort(by[st.sort]);
}

function detailRow(f) {
  const plans = f.plans.length
    ? `<table class="plan-table"><thead><tr><th>แผน</th><th class="num">พอร์ต</th><th class="num">ค่าสอบ</th><th class="num">Target</th><th class="num">Max DD</th><th>DD</th></tr></thead><tbody>${f.plans.map(p =>
      `<tr><td>${p.name}</td><td class="num">${usd(p.size)}</td><td class="num">${usd(p.fee)}</td><td class="num">${usd(p.targetUsd)}</td><td class="num">${usd(p.maxDdUsd)}</td><td>${(p.ddType || '—').toUpperCase()}</td></tr>`).join('')}</tbody></table>`
    : '<p class="muted">ยังไม่มีข้อมูลแผนสอบของค่ายนี้ในระบบ</p>';
  return `<tr class="drow"><td colspan="11">
    <div class="detail">
      <div><div class="meta-label">สินทรัพย์</div>${f.assets.join(', ')}</div>
      <div><div class="meta-label">แพลตฟอร์มทั้งหมด</div>${f.platforms.join(', ')}</div>
      <div><div class="meta-label">อัปเดตล่าสุด / แหล่งที่มา</div>${f.updated} · ${f.source ? `<a href="${f.source}" target="_blank" rel="noopener">เว็บทางการ</a>` : 'ยังไม่ได้ตรวจกับเว็บทางการ'}</div>
    </div>${plans}
    <div class="acts-row">
      ${f.profile ? `<button class="solid" data-open-profile="${f.profile}">ดูโปรไฟล์ & โปรโมชั่น</button>` : ''}
      ${f.plans.length ? `<button class="outline-btn" data-act="sim" data-id="${f.id}">จำลองกองทุนนี้</button>` : ''}
    </div></td></tr>`;
}

function firmRow(f, i) {
  const fav = st.favs.includes(f.id), kinds = [...new Set(f.plans.map(p => p.ddType).filter(Boolean))].map(k => k.toUpperCase()).join(' / ') || '—';
  const pl = f.platforms;
  return `<tr class="frow ${st.open === f.id ? 'is-open' : ''}">
    <td class="num">${i + 1}</td>
    <td><button class="fav ${fav ? 'on' : ''}" data-act="fav" data-id="${f.id}" aria-label="บันทึกเป็นรายการโปรด">${fav ? '♥' : '♡'}</button>
      <strong>${f.name}</strong> ${f.isNew ? '<span class="pill">NEW</span>' : ''}
      <div class="muted sm">${f.market}${f.verified ? '' : ' · รอตรวจสอบ'}</div></td>
    <td class="num"><strong>${trust(f)}</strong></td>
    <td>${f.country}</td>
    <td>${f.brandYears ? f.brandYears + '+ ปี' : '—'}${f.futuresNote ? `<div class="muted sm">${f.futuresNote}</div>` : ''}</td>
    <td class="sm">${pl.slice(0, 3).join(', ')}${pl.length > 3 ? ' +' + (pl.length - 3) : ''}</td>
    <td class="num">${compact(f.maxAlloc)}</td>
    <td class="num">${usd(minFee(f))}</td>
    <td class="sm">${kinds}</td>
    <td>${f.promo ? `<button class="code-badge" data-act="copy" data-code="${f.promo.code}">${f.promo.off} · ${f.promo.code}</button>` : '—'}</td>
    <td class="acts"><label class="cmp"><input type="checkbox" data-act="cmp" data-id="${f.id}" ${st.cmp.includes(f.id) ? 'checked' : ''}> เทียบ</label>
      <button class="outline-btn" data-act="open" data-id="${f.id}">${st.open === f.id ? 'ย่อ' : 'รายละเอียด'}</button></td>
  </tr>${st.open === f.id ? detailRow(f) : ''}`;
}

function renderComparePanel() {
  const el = $('comparePanel'), sel = st.cmp.map(id => FIRMS.find(f => f.id === id)).filter(Boolean);
  if (sel.length < 2) { el.innerHTML = sel.length ? '<div class="box muted">เลือกอีกอย่างน้อย 1 ค่ายเพื่อเทียบข้างกัน (สูงสุด 4)</div>' : ''; return; }
  const rows = [
    ['Trust Score (beta)', f => trust(f)], ['ตลาด', f => f.market], ['ประเทศ', f => f.country],
    ['อายุแบรนด์', f => f.brandYears ? f.brandYears + '+ ปี' : '—'], ['แพลตฟอร์ม', f => f.platforms.join(', ')],
    ['Max allocation', f => compact(f.maxAlloc)], ['ค่าสอบเริ่มต้น', f => usd(minFee(f))],
    ['จำนวนแผนในระบบ', f => f.plans.length || '—'], ['ประเภท DD', f => [...new Set(f.plans.map(p => p.ddType).filter(Boolean))].join(', ').toUpperCase() || '—'],
    ['โปรโมชั่น', f => f.promo ? `${f.promo.off} (${f.promo.code})` : '—'], ['อัปเดตล่าสุด', f => f.updated]
  ];
  el.innerHTML = `<div class="box table-wrap"><div class="row-top"><strong>เปรียบเทียบ ${sel.length} ค่าย</strong><button class="outline-btn" data-act="clearcmp">ล้าง</button></div>
    <table class="firm-table"><thead><tr><th></th>${sel.map(f => `<th>${f.name}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([l, fn]) => `<tr><td class="muted">${l}</td>${sel.map(f => `<td>${fn(f)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function renderFinder() {
  if (!FIRMS.length) return;
  const list = visibleFirms();
  $('firmBody').innerHTML = list.length ? list.map(firmRow).join('') :
    `<tr><td colspan="11" class="muted" style="padding:20px;">ไม่เจอกองทุนที่ตรงเงื่อนไข ลองผ่อนตัวกรอง หรือดูแท็บ "ทั้งหมด"</td></tr>`;
  $('resultCount').textContent = `${list.length} ค่าย`;
  document.querySelectorAll('[data-ftab]').forEach(b => b.classList.toggle('active', b.dataset.ftab === st.tab));
  const fav = document.querySelector('[data-ftab="favs"]'); if (fav) fav.textContent = `รายการโปรด (${st.favs.length})`;
  renderComparePanel();
}

function simulateFirm(id) {
  const f = FIRMS.find(x => x.id === id); if (!f || !f.plans.length) return;
  const p = f.plans.find(x => x.targetUsd != null) || f.plans[0];
  const set = (el, v) => { if (v != null) $(el).value = v; };
  set('simBalance', p.size); set('simTargetUsd', p.targetUsd); set('simMaxDdUsd', p.maxDdUsd);
  set('simDailyLoss', p.dailyLoss); set('simFee', p.fee);
  if (p.ddType) $('simDdType').value = p.ddType === 'static' ? 'static' : 'trailing';
  $('simPreset').value = 'custom';
  switchMainTab('simulator'); runSimulator();
  flash(p.targetUsd == null ? `โหลด ${f.name} แล้ว (ยังไม่มีค่า Target/DD ของแผนนี้ กรอกเองได้)` : `โหลดแผน ${p.name} ของ ${f.name} แล้ว`);
}

function renderStatic() {
  const plans = FIRMS.reduce((s, f) => s + f.plans.length, 0), ver = FIRMS.filter(f => f.verified).length;
  $('heroStats').innerHTML = [[FIRMS.length, 'ค่ายในระบบ'], [plans, 'แผนสอบที่มีราคา'], [ver, 'ตรวจกับเว็บทางการแล้ว'], [FIRMS.reduce((m, f) => (f.updated || f.updated_at || '') > m ? (f.updated || f.updated_at || '') : m, ''), 'อัปเดตข้อมูลล่าสุด']]
    .map(([n, l]) => `<div><div class="stat-n">${n}</div><div class="muted sm">${l}</div></div>`).join('');
  const offers = FIRMS.filter(f => f.promo);
  $('offerStrip').innerHTML = offers.length ? offers.map(f => `<div class="offer"><strong>${f.name}</strong><div>${f.promo.off}</div>
    <div class="muted sm">${f.promo.ends ? 'ถึง ' + f.promo.ends : 'ไม่ระบุวันหมดเขต'}</div>
    <button class="code-badge" data-act="copy" data-code="${f.promo.code}">${f.promo.code} · คัดลอก</button></div>`).join('') : '<span class="muted">ยังไม่มีโปรโมชั่น</span>';
  const plats = [...new Set(FIRMS.flatMap(f => f.platforms || []))].sort();
  $('platformFilter').innerHTML = '<option value="all">ทุกแพลตฟอร์ม</option>' + plats.map(p => `<option>${p}</option>`).join('');
}

function initFinder() {
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-act]'); if (!a) return;
    const id = a.dataset.id, act = a.dataset.act;
    if (act === 'fav') { st.favs = st.favs.includes(id) ? st.favs.filter(x => x !== id) : [...st.favs, id]; try { localStorage.setItem('ph_favs', JSON.stringify(st.favs)); } catch (x) {} }
    else if (act === 'cmp') {
      if (st.cmp.includes(id)) st.cmp = st.cmp.filter(x => x !== id);
      else if (st.cmp.length >= 4) flash('เทียบได้สูงสุด 4 ค่าย'); else st.cmp.push(id);
    } else if (act === 'open') st.open = st.open === id ? null : id;
    else if (act === 'clearcmp') st.cmp = [];
    else if (act === 'sim') return simulateFirm(id);
    else if (act === 'copy') { navigator.clipboard?.writeText(a.dataset.code); return flash('คัดลอกโค้ด ' + a.dataset.code + ' แล้ว'); }
    renderFinder();
  });
  document.querySelectorAll('[data-ftab]').forEach(b => b.addEventListener('click', () => { st.tab = b.dataset.ftab; renderFinder(); }));
  ['maxFeeInput', 'minSizeInput', 'minDdInput', 'ddKindFilter'].forEach(id => $(id).addEventListener('input', renderFinder));
  $('searchInput').addEventListener('input', e => { st.q = e.target.value.trim().toLowerCase(); renderFinder(); });
  $('platformFilter').addEventListener('change', e => { st.platform = e.target.value; renderFinder(); });
  $('sortSelect').addEventListener('change', e => { st.sort = e.target.value; renderFinder(); });
  $('promoOnly').addEventListener('change', e => { st.promoOnly = e.target.checked; renderFinder(); });
  fetch('./data/firms.json').then(r => r.json()).then(d => { FIRMS = d.firms; renderStatic(); renderFinder(); })
    .catch(() => { $('firmBody').innerHTML = '<tr><td colspan="11" class="muted" style="padding:20px;">โหลด data/firms.json ไม่ได้ — เปิดผ่านเซิร์ฟเวอร์ (python -m http.server 8000) ไม่ใช่ดับเบิลคลิกไฟล์</td></tr>'; });
}