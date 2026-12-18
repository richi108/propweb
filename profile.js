/* =========================================================
   FIRM PROFILES — VERIDIAN / PROP HUB
   โหลด ./data/firms.json
   API: window.openFirmProfile(firmId)
   ========================================================= */
(function () {
  let PF_FIRMS = [];
  let DISCLAIMER = "";
  let state = {
    activeId: null,
    activeTab: "overview"
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

  function fmtTrust(n) {
    const v = Number(n) || 0;
    return v.toFixed(1);
  }

  async function loadFirms() {
    try {
      const res = await fetch("./data/firms.json", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      PF_FIRMS = Array.isArray(data) ? data : (data.firms || []);
      DISCLAIMER = data.disclaimer || "";
      renderFirmDirectory();
      if (state.activeId) renderProfile(state.activeId);
    } catch (err) {
      console.error("[profile.js] โหลด firms.json ไม่สำเร็จ:", err);
      renderLoadError();
    }
  }

  function renderLoadError() {
    const host = ensureProfileHost();
    host.innerHTML = `<div class="pf-wrap">
      <div class="pf-section"><div class="pf-section-body">
        ไม่พบ <code>data/firms.json</code> — กรุณาตรวจสอบว่าไฟล์อยู่ในโฟลเดอร์ <code>data/</code> และรันผ่าน <code>python -m http.server 8000</code>
      </div></div>
    </div>`;
  }

  function ensureProfileHost() {
    let host = $("#view-firm-profile");
    if (!host) {
      host = document.createElement("section");
      host.id = "view-firm-profile";
      host.className = "view-section hidden";
      const main = $("main") || document.body;
      main.appendChild(host);
    }
    return host;
  }

  function ensureDirectoryHost() {
    let host = $("#view-firm-directory");
    if (!host) {
      host = document.createElement("section");
      host.id = "view-firm-directory";
      host.className = "view-section hidden";
      const main = $("main") || document.body;
      main.appendChild(host);
    }
    return host;
  }

  /* ---------- Directory (รายชื่อ 12 ค่าย) ---------- */
  function renderFirmDirectory() {
    const host = ensureDirectoryHost();
    const sorted = [...PF_FIRMS].sort((a, b) => (b.trust_score || 0) - (a.trust_score || 0));

    host.innerHTML = `
      <div class="pf-wrap">
        <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-bottom:16px;">
          <div>
            <div style="font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--text-secondary,#666);margin-bottom:4px;">FIRM PROFILES / DIRECTORY</div>
            <h1 style="font-size:24px;font-weight:700;letter-spacing:-.02em;margin:0;">โปรไฟล์กองทุน &amp; Prop Firm (${PF_FIRMS.length} ค่าย)</h1>
            <p style="font-size:13px;color:var(--text-secondary,#666);margin-top:4px;">ประวัติ ความน่าเชื่อถือ แผนสอบ และกฎการสอบที่ตรวจสอบได้</p>
          </div>
        </div>

        <div class="pf-stat-strip" style="grid-template-columns:repeat(3,1fr);">
          <div class="pf-stat"><span>ค่ายทั้งหมด</span><strong>${PF_FIRMS.length}</strong></div>
          <div class="pf-stat"><span>ตรวจสอบแล้ว</span><strong>${PF_FIRMS.filter(f => f.verified).length}</strong></div>
          <div class="pf-stat"><span>อัปเดตล่าสุด</span><strong>2026-12-18</strong></div>
        </div>

        <div class="pf-section">
          <div class="pf-section-head"><h3>รายชื่อค่ายทั้งหมด (เรียงตาม Trust Score)</h3></div>
          <div class="pf-section-body" style="padding:0;overflow-x:auto;">
            <table class="pf-plans-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>ค่าย</th>
                  <th>ตลาด</th>
                  <th style="text-align:right;">Trust Score</th>
                  <th>Grade</th>
                  <th>สถานะข้อมูล</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${sorted.map((f, i) => `
                  <tr>
                    <td class="pf-num">${String(i + 1).padStart(2, "0")}</td>
                    <td>
                      <strong>${esc(f.name)}</strong>
                      <div style="font-size:11px;color:var(--text-secondary,#666);">${esc(f.hq || "")} · ก่อตั้ง ${esc(f.founded || "-")}</div>
                    </td>
                    <td><span class="pf-tag">${esc((f.market || "").toUpperCase())}</span></td>
                    <td class="pf-num" style="text-align:right;font-weight:700;">${fmtTrust(f.trust_score)}<span style="font-size:10px;color:var(--text-secondary,#666);font-weight:400;">/100</span></td>
                    <td class="pf-num">${esc(f.trust_grade || "-")}</td>
                    <td>
                      <span class="pf-tag ${f.verified ? "ok" : "warn"}">${f.verified ? "ตรวจแล้ว" : "รอตรวจสอบ"}</span>
                    </td>
                    <td style="text-align:right;">
                      <button class="pf-btn" style="white-space:nowrap;" onclick="openFirmProfile('${esc(f.id)}')">ดูโปรไฟล์ →</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
        ${DISCLAIMER ? `<div class="pf-disclaimer">${esc(DISCLAIMER)}</div>` : ""}
      </div>
    `;
  }

  /* ---------- Profile View ---------- */
  function openFirmProfile(id) {
    const firm = findFirmByAny(id);
    if (!firm) return;
    state.activeId = firm.id;
    state.activeTab = "overview";
    renderProfile(firm.id);

    $$(".view-section").forEach(s => s.classList.add("hidden"));
    const host = ensureProfileHost();
    host.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  window.openFirmProfile = openFirmProfile;

  function renderProfile(id) {
    const f = PF_FIRMS.find(x => x.id === id);
    if (!f) return;
    const host = ensureProfileHost();

    host.innerHTML = `
      <div class="pf-wrap">
        <div style="margin-bottom:12px;">
          <button class="pf-btn" onclick="openFirmDirectory()">← กลับรายชื่อค่าย</button>
        </div>

        <div class="pf-header">
          <div>
            <div class="pf-title-row">
              <span class="pf-abbr">${esc(f.abbr || f.name.slice(0, 2).toUpperCase())}</span>
              <div>
                <div class="pf-name">${esc(f.name)}</div>
                <div class="pf-sub">
                  <span class="pf-tag">${esc((f.market || "").toUpperCase())}</span>
                  <span class="pf-tag ${f.verified ? "ok" : "warn"}">${f.verified ? "ตรวจสอบแล้ว" : "รอตรวจสอบ"}</span>
                  <span>ก่อตั้ง: <strong class="pf-num">${esc(f.founded || "-")}</strong></span>
                  <span>·</span>
                  <span>${esc(f.hq || "-")}</span>
                </div>
              </div>
            </div>
          </div>
          <div class="pf-trust">
            <div class="pf-trust-score">${fmtTrust(f.trust_score)}</div>
            <div class="pf-trust-label">TRUST SCORE · เกรด ${esc(f.trust_grade || "-")} · อันดับ ${esc(f.trust_rank || "-")}</div>
          </div>
        </div>

        <div class="pf-stat-strip">
          <div class="pf-stat"><span>แผนสอบ</span><strong>${(f.plans || []).length} แผน</strong></div>
          <div class="pf-stat"><span>Profit Split สูงสุด</span><strong>${esc(extractMaxSplit(f.plans))}</strong></div>
          <div class="pf-stat"><span>Scaling สูงสุด</span><strong>${esc(extractMaxScaling(f.plans))}</strong></div>
          <div class="pf-stat"><span>อัปเดตล่าสุด</span><strong>${esc(f.updated_at || "-")}</strong></div>
        </div>

        <div style="display:flex;gap:4px;border-bottom:1px solid var(--border-hairline,#DDD);margin-bottom:16px;overflow-x:auto;">
          ${[
            ["overview", "ภาพรวม & ประวัติ"],
            ["plans", "แผนสอบ"],
            ["rules", "กฎการสอบ"],
            ["sources", "แหล่งอ้างอิง"]
          ].map(([k, label]) => `
            <button data-pf-tab="${k}" style="padding:9px 14px;background:transparent;border:none;border-bottom:2px solid ${state.activeTab === k ? "var(--text-primary,#111)" : "transparent"};color:${state.activeTab === k ? "var(--text-primary,#111)" : "var(--text-secondary,#666)"};font-size:13px;font-weight:${state.activeTab === k ? "600" : "500"};cursor:pointer;white-space:nowrap;">
              ${label}
            </button>
          `).join("")}
        </div>

        <div id="pfTabContent">${renderTabContent(f, state.activeTab)}</div>

        <div class="pf-actions" style="margin-top:16px;">
          <button class="pf-btn" onclick="openFirmDirectory()">← กลับรายชื่อค่าย</button>
          <button class="pf-btn primary" onclick="simulateFromFirm('${esc(f.id)}')">จำลองแผนแรกของค่ายนี้ →</button>
        </div>

        ${DISCLAIMER ? `<div class="pf-disclaimer">${esc(DISCLAIMER)}</div>` : ""}
      </div>
    `;

    $$("#view-firm-profile [data-pf-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.getAttribute("data-pf-tab");
        renderProfile(id);
      });
    });
  }

  function renderTabContent(f, tab) {
    if (tab === "overview") {
      return `
        <div class="pf-section">
          <div class="pf-section-head"><h3>ประวัติค่าย</h3></div>
          <div class="pf-section-body">${esc(f.history || "-")}</div>
        </div>
        <div class="pf-section">
          <div class="pf-section-head"><h3>ความน่าเชื่อถือ &amp; ใบอนุญาต</h3></div>
          <div class="pf-section-body">
            <p style="margin:0 0 10px;">${esc(f.reliability || "-")}</p>
            <p style="margin:0;"><strong>สถานะกำกับดูแล:</strong> ${esc(f.regulation || "-")}</p>
          </div>
        </div>
        <div class="pf-section">
          <div class="pf-section-head"><h3>ข้อดี / ข้อควรระวัง</h3></div>
          <div class="pf-section-body">
            <div class="pf-two-col">
              <div>
                <div style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-secondary,#666);margin-bottom:6px;">ข้อดี</div>
                <ul class="pf-list pros">${(f.pros || []).map(p => `<li>${esc(p)}</li>`).join("") || "<li>-</li>"}</ul>
              </div>
              <div>
                <div style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-secondary,#666);margin-bottom:6px;">ข้อควรระวัง</div>
                <ul class="pf-list cons">${(f.cons || []).map(c => `<li>${esc(c)}</li>`).join("") || "<li>-</li>"}</ul>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (tab === "plans") {
      return `
        <div class="pf-section">
          <div class="pf-section-head"><h3>แผนสอบทั้งหมด (${(f.plans || []).length} แผน)</h3></div>
          <div class="pf-section-body" style="padding:0;overflow-x:auto;">
            <table class="pf-plans-table">
              <thead>
                <tr>
                  <th>แผน</th>
                  <th>Step</th>
                  <th>Target</th>
                  <th>Max Loss</th>
                  <th>Daily Loss</th>
                  <th>DD Type</th>
                  <th>Profit Split</th>
                  <th>ราคาเริ่ม</th>
                  <th>Scaling</th>
                </tr>
              </thead>
              <tbody>
                ${(f.plans || []).map(p => `
                  <tr>
                    <td>
                      <div class="pf-plan-name">${esc(p.name)}</div>
                      ${p.notes ? `<div style="font-size:11px;color:var(--text-secondary,#666);margin-top:2px;">${esc(p.notes)}</div>` : ""}
                    </td>
                    <td class="pf-num">${p.steps === 0 ? "Instant" : p.steps + "-Step"}</td>
                    <td class="pf-num">${esc(p.target)}</td>
                    <td class="pf-num">${esc(p.max_loss)}</td>
                    <td class="pf-num">${esc(p.daily_loss)}</td>
                    <td class="pf-num">${esc(p.dd_type)}</td>
                    <td class="pf-num">${esc(p.profit_split)}</td>
                    <td class="pf-num">${esc(p.price_from)}</td>
                    <td class="pf-num">${esc(p.scaling)}</td>
                  </tr>
                `).join("") || `<tr><td colspan="9">ไม่พบข้อมูลแผนสอบ</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    if (tab === "rules") {
      const r = f.rules || {};
      return `
        <div class="pf-section">
          <div class="pf-section-head"><h3>กฎการสอบ &amp; เงื่อนไขสำคัญ</h3></div>
          <div class="pf-rules-grid">
            ${ruleItem("Consistency Rule", r.consistency)}
            ${ruleItem("News Trading", r.news_trading)}
            ${ruleItem("EA / Bot", r.ea_allowed ? "อนุญาต" : "ไม่อนุญาต")}
            ${ruleItem("ถือข้ามสุดสัปดาห์", r.weekend_holding)}
            ${ruleItem("Hedging", r.hedging)}
            ${ruleItem("VPN / VPS", r.vpn_vps)}
            ${ruleItem("รอบการถอน (Payout Cycle)", r.payout_cycle)}
            ${ruleItem("ยอดถอนขั้นต่ำ", r.min_payout)}
          </div>
        </div>
        ${r.special ? `
          <div class="pf-section">
            <div class="pf-section-head"><h3>หมายเหตุพิเศษ</h3></div>
            <div class="pf-section-body">${esc(r.special)}</div>
          </div>
        ` : ""}
      `;
    }

    if (tab === "sources") {
      return `
        <div class="pf-section">
          <div class="pf-section-head"><h3>แหล่งอ้างอิงทางการ</h3></div>
          <div class="pf-section-body">
            <ul class="pf-list" style="padding-left:18px;">
              ${(f.sources || []).map(s => `
                <li style="margin-bottom:6px;">
                  <a href="${esc(s.url)}" target="_blank" rel="noopener" style="color:var(--text-primary,#111);text-decoration:underline;">${esc(s.label)} ↗</a>
                  <div style="font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--text-secondary,#666);word-break:break-all;">${esc(s.url)}</div>
                </li>
              `).join("") || "<li>-</li>"}
            </ul>
            <div style="margin-top:12px;font-size:11.5px;color:var(--text-secondary,#666);">
              ข้อมูลอัปเดตล่าสุด: <strong class="pf-num">${esc(f.updated_at || "-")}</strong> · สถานะ: <strong>${f.verified ? "ตรวจสอบแล้ว" : "รอตรวจสอบ"}</strong>
            </div>
          </div>
        </div>
      `;
    }

    return "";
  }

  function ruleItem(label, val) {
    let display = val;
    if (val === true) display = "อนุญาต";
    if (val === false) display = "ไม่อนุญาต";
    if (val === undefined || val === null || val === "") display = "-";
    return `<div class="pf-rule"><span>${esc(label)}</span><strong>${esc(display)}</strong></div>`;
  }

  function extractMaxSplit(plans) {
    if (!plans || !plans.length) return "-";
    let best = "";
    plans.forEach(p => {
      const s = String(p.profit_split || "");
      const m = s.match(/(\d{2,3})%/g);
      if (m) best = m[m.length - 1];
    });
    return best || "-";
  }

  function extractMaxScaling(plans) {
    if (!plans || !plans.length) return "-";
    let best = "";
    plans.forEach(p => {
      if (p.scaling && p.scaling !== "ไม่มีการสเกล" && p.scaling !== "ไม่สามารถไป Live") best = p.scaling;
    });
    return best || "-";
  }

  function simulateFromFirm(firmId) {
    const f = PF_FIRMS.find(x => x.id === firmId);
    if (!f || !f.plans || !f.plans.length) return;
    const p = f.plans[0];
    const nums = String(p.target || "").match(/\d+(\.\d+)?/g) || [];
    const totalTarget = nums.slice(0, 2).reduce((s, n) => s + parseFloat(n), 0) || 10;
    const ddNum = parseFloat(String(p.max_loss || "").match(/\d+(\.\d+)?/)?.[0] || "10");

    const setVal = (sel, v) => {
      const el = $(sel);
      if (el) { el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); }
    };
    setVal("#simAccountSize", 100000);
    setVal("#simFee", 500);
    setVal("#simTarget", totalTarget);
    setVal("#simDD", ddNum);

    const simNav = $('[data-nav="simulator"], [data-tab="simulator"]');
    if (simNav) simNav.click();
    if (typeof window.runSimulation === "function") window.runSimulation();
  }
  window.simulateFromFirm = simulateFromFirm;

  window.openFirmDirectory = function () {
    $$(".view-section").forEach(s => s.classList.add("hidden"));
    const host = ensureDirectoryHost();
    host.classList.remove("hidden");
    if (!PF_FIRMS.length) loadFirms();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* ---------- Alias + Fuzzy lookup ---------- */
  const ALIASES = {
    "alpha capital": "alpha-capital",
    "alpha capital group": "alpha-capital",
    "goat funded": "goat-funded-trader",
    "goat funded trader": "goat-funded-trader",
    "my funded futures": "myfundedfutures",
    "myfundedfutures": "myfundedfutures",
    "apex trader funding": "apex",
    "take profit trader": "take-profit-trader",
    "tpt": "take-profit-trader",
    "earn2trade": "earn2trade",
    "e2t": "earn2trade",
    "the5ers": "the5ers",
    "the 5ers": "the5ers",
    "fundingpips": "funding-pips",
    "funding pips": "funding-pips",
    "blueberry funded": "blueberry-funded",
    "fundednext": "fundednext",
    "ftmo": "ftmo",
    "topstep": "topstep"
  };

  function findFirmByAny(input) {
    const key = String(input || "").trim().toLowerCase();
    if (!key) return null;

    let hit = PF_FIRMS.find(f => f.id === key);
    if (hit) return hit;

    hit = PF_FIRMS.find(f => (f.name || "").toLowerCase() === key);
    if (hit) return hit;

    if (ALIASES[key]) {
      hit = PF_FIRMS.find(f => f.id === ALIASES[key]);
      if (hit) return hit;
    }

    hit = PF_FIRMS.find(f => key.startsWith((f.name || "").toLowerCase() + " "));
    if (hit) return hit;

    hit = PF_FIRMS.find(f => (f.name || "").toLowerCase().startsWith(key + " "));
    if (hit) return hit;

    hit = PF_FIRMS.find(f => {
      const n = (f.name || "").toLowerCase();
      return key.includes(n) || n.includes(key);
    });
    return hit || null;
  }

  function injectDirectoryNav() {
    const nav = $("nav, .tab-nav, header nav");
    if (!nav || nav.querySelector('[data-pf-nav="directory"]')) return;
    const btn = document.createElement("button");
    btn.setAttribute("data-pf-nav", "directory");
    btn.textContent = "โปรไฟล์ค่าย";
    btn.style.cssText = "padding:8px 12px;background:transparent;border:none;cursor:pointer;font-size:13px;font-weight:500;color:var(--text-secondary,#666);white-space:nowrap;flex-shrink:0;";
    btn.addEventListener("click", window.openFirmDirectory);
    nav.appendChild(btn);
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-firm-profile]");
    if (btn) {
      e.preventDefault();
      e.stopPropagation();
      openFirmProfile(btn.getAttribute("data-firm-profile"));
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    loadFirms();
    injectDirectoryNav();
  });
})();