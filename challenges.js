/* =========================================================
   CHALLENGES — เทียบแผนสอบ (Prop Hub)
   โหลด ./data/challenges.json
   ========================================================= */
(function () {
  let PLANS = [];
  let state = {
    tab: "all",            // all | promo | bookmark
    q: "",
    market: "all",
    size: "all",
    steps: "all",
    ddType: "all",
    maxPrice: "",
    minSplit: "",
    showDiscount: true,
    sortKey: "firm",
    sortDir: 1,
    page: 1,
    perPage: 10,
    expandedId: null,
    cols: {
      firm: true, size: true, steps: true, target: true,
      daily: true, maxLoss: true, ddType: true, ptDD: true,
      split: true, price: true,
      payoutDays: false, per1k: false
    }
  };

  const BOOKMARK_KEY = "prophub_ch_books_v1";

  function getBookmarks() {
    try { return JSON.parse(localStorage.getItem(BOOKMARK_KEY) || "[]"); }
    catch { return []; }
  }
  function setBookmarks(arr) {
    localStorage.setItem(BOOKMARK_KEY, JSON.stringify(arr));
  }
  function isBookmarked(id) {
    return getBookmarks().includes(id);
  }
  function toggleBookmark(id) {
    const bm = getBookmarks();
    const i = bm.indexOf(id);
    if (i >= 0) bm.splice(i, 1); else bm.push(id);
    setBookmarks(bm);
    render();
  }

  function uniqueValues(key) {
    return [...new Set(PLANS.map(p => p[key]))].sort((a, b) =>
      typeof a === "number" ? a - b : String(a).localeCompare(String(b))
    );
  }

  function filteredSorted() {
    const bm = getBookmarks();
    let rows = PLANS.filter(p => {
      if (state.tab === "promo" && !p.promo_code) return false;
      if (state.tab === "bookmark" && !bm.includes(p.id)) return false;
      if (state.q) {
        const hay = `${p.firm} ${p.plan} ${p.platforms.join(" ")}`.toLowerCase();
        if (!hay.includes(state.q.toLowerCase())) return false;
      }
      if (state.market !== "all" && p.market !== state.market) return false;
      if (state.size !== "all" && String(p.account_size) !== String(state.size)) return false;
      if (state.steps !== "all" && String(p.steps) !== String(state.steps)) return false;
      if (state.ddType !== "all" && p.dd_type !== state.ddType) return false;
      const shownPrice = state.showDiscount ? p.discount_price : p.price;
      if (state.maxPrice !== "" && shownPrice > Number(state.maxPrice)) return false;
      if (state.minSplit !== "" && p.profit_split < Number(state.minSplit)) return false;
      return true;
    });

    rows.sort((a, b) => {
      const k = state.sortKey;
      let va, vb;
      switch (k) {
        case "firm": va = `${a.firm} ${a.plan}`; vb = `${b.firm} ${b.plan}`; break;
        case "size": va = a.account_size; vb = b.account_size; break;
        case "price": va = state.showDiscount ? a.discount_price : a.price; vb = state.showDiscount ? b.discount_price : b.price; break;
        case "target": va = a.target_total_pct; vb = b.target_total_pct; break;
        case "daily": va = a.daily_loss_pct; vb = b.daily_loss_pct; break;
        case "maxLoss": va = a.max_loss_pct; vb = b.max_loss_pct; break;
        case "ptDD": va = a.pt_dd_ratio; vb = b.pt_dd_ratio; break;
        case "split": va = a.profit_split; vb = b.profit_split; break;
        default: va = a[k] ?? ""; vb = b[k] ?? "";
      }
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * state.sortDir;
      return String(va).localeCompare(String(vb)) * state.sortDir;
    });
    return rows;
  }

  function fmtMoney(n) {
    return "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });
  }

  function render() {
    const rows = filteredSorted();
    const totalPages = Math.max(1, Math.ceil(rows.length / state.perPage));
    if (state.page > totalPages) state.page = totalPages;
    const pageRows = rows.slice((state.page - 1) * state.perPage, state.page * state.perPage);
    const bm = getBookmarks();

    // Filters values
    const markets = uniqueValues("market");
    const sizes = uniqueValues("account_size").sort((a, b) => a - b);
    const stepsList = uniqueValues("steps").sort((a, b) => a - b);
    const ddTypes = uniqueValues("dd_type");

    const html = `
      <div class="ch-wrap">
        <div class="ch-topbar">
          <div>
            <h1 style="font-size:22px;font-weight:700;letter-spacing:-.02em;">เทียบแผนสอบ</h1>
            <p style="font-size:13px;color:var(--text-secondary,#666);margin-top:2px;">
              ${rows.length} แผนจาก ${new Set(PLANS.map(p => p.firm)).size} ค่าย · คลิกหัวคอลัมน์เพื่อเรียง · คลิกแถวเพื่อขยาย
            </p>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <div class="ch-colmenu">
              <button id="chColBtn" style="padding:6px 10px;border:1px solid var(--border-hairline,#ddd);background:transparent;border-radius:3px;font-size:12px;cursor:pointer;">
                ปรับคอลัมน์
              </button>
              <div id="chColPanel" class="ch-colmenu-panel" style="display:none;">
                ${Object.entries(state.cols).map(([k, v]) => `
                  <label><input type="checkbox" data-col="${k}" ${v ? "checked" : ""}> ${colLabel(k)}</label>
                `).join("")}
              </div>
            </div>
          </div>
        </div>

        <div class="ch-tabs">
          <button class="ch-tab ${state.tab === "all" ? "active" : ""}" data-ch-tab="all">ทั้งหมด (${PLANS.length})</button>
          <button class="ch-tab ${state.tab === "promo" ? "active" : ""}" data-ch-tab="promo">มีโปรโมชั่น (${PLANS.filter(p => p.promo_code).length})</button>
          <button class="ch-tab ${state.tab === "bookmark" ? "active" : ""}" data-ch-tab="bookmark">บุ๊กมาร์ก (${bm.length})</button>
        </div>

        <div class="ch-filters" style="margin-top:12px;">
          <div class="ch-field col-4">
            <label>ค้นหา</label>
            <input id="chQ" type="search" value="${state.q}" placeholder="ค่าย / ชื่อแผน / แพลตฟอร์ม...">
          </div>
          <div class="ch-field col-2">
            <label>ตลาด</label>
            <select id="chMarket">
              <option value="all">ทั้งหมด</option>
              ${markets.map(m => `<option value="${m}" ${state.market === m ? "selected" : ""}>${m}</option>`).join("")}
            </select>
          </div>
          <div class="ch-field col-2">
            <label>ขนาดพอร์ต</label>
            <select id="chSize">
              <option value="all">ทั้งหมด</option>
              ${sizes.map(s => `<option value="${s}" ${String(state.size) === String(s) ? "selected" : ""}>$${(s / 1000)}K</option>`).join("")}
            </select>
          </div>
          <div class="ch-field col-2">
            <label>จำนวน Step</label>
            <select id="chSteps">
              <option value="all">ทั้งหมด</option>
              ${stepsList.map(s => `<option value="${s}" ${String(state.steps) === String(s) ? "selected" : ""}>${s === 0 ? "Instant" : s + "-Step"}</option>`).join("")}
            </select>
          </div>
          <div class="ch-field col-2">
            <label>ประเภท DD</label>
            <select id="chDD">
              <option value="all">ทั้งหมด</option>
              ${ddTypes.map(d => `<option value="${d}" ${state.ddType === d ? "selected" : ""}>${d}</option>`).join("")}
            </select>
          </div>
          <div class="ch-field col-2">
            <label>ราคาสูงสุด ($)</label>
            <input id="chMaxPrice" type="number" value="${state.maxPrice}" placeholder="เช่น 300">
          </div>
          <div class="ch-field col-2">
            <label>Profit Split ขั้นต่ำ (%)</label>
            <input id="chMinSplit" type="number" value="${state.minSplit}" placeholder="เช่น 80">
          </div>
          <div class="ch-field col-4" style="justify-content:flex-end;">
            <label class="ch-switch" style="margin-top:18px;">
              <input id="chShowDiscount" type="checkbox" ${state.showDiscount ? "checked" : ""}>
              แสดงราคาหลังโค้ดโปรโมชั่น
            </label>
          </div>
        </div>

        <div class="ch-table-wrap">
          <table class="ch-table">
            <thead>
              <tr>
                <th style="width:32px;"></th>
                ${state.cols.firm ? th("firm", "กองทุน / แผน") : ""}
                ${state.cols.size ? th("size", "ขนาดพอร์ต", true) : ""}
                ${state.cols.steps ? th("steps", "Step", true) : ""}
                ${state.cols.target ? th("target", "Target (%)", true) : ""}
                ${state.cols.daily ? th("daily", "Daily (%)", true) : ""}
                ${state.cols.maxLoss ? th("maxLoss", "Max Loss (%)", true) : ""}
                ${state.cols.ddType ? th("ddType", "ประเภท DD") : ""}
                ${state.cols.ptDD ? th("ptDD", "PT:DD", true) : ""}
                ${state.cols.split ? th("split", "Split", true) : ""}
                ${state.cols.price ? th("price", "ราคา", true) : ""}
                ${state.cols.payoutDays ? th("payout_days", "รอบถอน", true) : ""}
                ${state.cols.per1k ? th("price_per_1k", "ราคา / 1K", true) : ""}
              </tr>
            </thead>
            <tbody>
              ${pageRows.length === 0
                ? `<tr><td colspan="13" style="padding:24px;text-align:center;color:var(--text-secondary,#666);">ไม่พบแผนที่ตรงเงื่อนไข</td></tr>`
                : pageRows.map(rowHtml).join("")
              }
            </tbody>
          </table>
        </div>

        <div class="ch-pager">
          <span>หน้า ${state.page} / ${totalPages} (แสดง ${pageRows.length} จาก ${rows.length} แผน)</span>
          <div class="ch-pager-btns">
            <button id="chPrev" ${state.page <= 1 ? "disabled" : ""}>ก่อนหน้า</button>
            <button id="chNext" ${state.page >= totalPages ? "disabled" : ""}>ถัดไป</button>
          </div>
        </div>
      </div>
    `;

    let host = document.getElementById("view-challenges");
    if (!host) {
      host = document.createElement("section");
      host.id = "view-challenges";
      host.className = "view-section hidden";
      document.querySelector("main")?.appendChild(host);
    }
    host.innerHTML = html;
    bindEvents();
  }

  function colLabel(k) {
    return {
      firm: "กองทุน / แผน",
      size: "ขนาดพอร์ต",
      steps: "Step",
      target: "Target (%)",
      daily: "Daily (%)",
      maxLoss: "Max Loss (%)",
      ddType: "ประเภท DD",
      ptDD: "PT:DD",
      split: "Profit Split",
      price: "ราคา",
      payoutDays: "รอบถอนเงิน",
      per1k: "ราคา / 1K พอร์ต"
    }[k] || k;
  }

  function th(key, label, isNum = false) {
    const active = state.sortKey === key;
    const ind = active ? (state.sortDir === 1 ? "▲" : "▼") : "↕";
    return `<th data-sort="${key}" class="${isNum ? "ch-num" : ""}">${label}<span class="sort-ind">${ind}</span></th>`;
  }

  function rowHtml(p) {
    const expanded = state.expandedId === p.id;
    const price = state.showDiscount ? p.discount_price : p.price;
    const sizeDollars = p.account_size;
    const targetDollars = sizeDollars * p.target_total_pct / 100;
    const dailyDollars = sizeDollars * p.daily_loss_pct / 100;
    const maxLossDollars = sizeDollars * p.max_loss_pct / 100;
    const bm = isBookmarked(p.id);

    const tr = `
      <tr data-row="${p.id}">
        <td>
          <button data-bm="${p.id}" title="บุ๊กมาร์ก" style="border:none;background:transparent;cursor:pointer;font-size:14px;color:${bm ? "var(--text-primary,#111)" : "var(--text-secondary,#999)"};">
            ${bm ? "★" : "☆"}
          </button>
        </td>
        ${state.cols.firm ? `<td>
          <div style="font-weight:600;">${p.firm}</div>
          <div style="font-size:11px;color:var(--text-secondary,#666);">${p.plan} · ${p.market}</div>
        </td>` : ""}
        ${state.cols.size ? `<td class="ch-num">${p.size_label}</td>` : ""}
        ${state.cols.steps ? `<td class="ch-num">${p.steps === 0 ? "Instant" : p.steps + "-Step"}</td>` : ""}
        ${state.cols.target ? `<td class="ch-num">${p.target_1_pct}%${p.steps >= 2 && p.target_2_pct ? " + " + p.target_2_pct + "%" : ""}</td>` : ""}
        ${state.cols.daily ? `<td class="ch-num">${p.daily_loss_pct ? p.daily_loss_pct + "%" : "—"}</td>` : ""}
        ${state.cols.maxLoss ? `<td class="ch-num">${p.max_loss_pct}%</td>` : ""}
        ${state.cols.ddType ? `<td>${p.dd_type}</td>` : ""}
        ${state.cols.ptDD ? `<td class="ch-num">1:${p.pt_dd_ratio.toFixed(2)}</td>` : ""}
        ${state.cols.split ? `<td class="ch-num">${p.profit_split}%</td>` : ""}
        ${state.cols.price ? `<td class="ch-num">
          ${state.showDiscount && p.discount_price < p.price
            ? `<strong>${fmtMoney(p.discount_price)}</strong> <span style="text-decoration:line-through;color:var(--text-secondary,#999);font-size:11px;">${fmtMoney(p.price)}</span>`
            : fmtMoney(price)}
        </td>` : ""}
        ${state.cols.payoutDays ? `<td class="ch-num">${p.payout_days} วัน</td>` : ""}
        ${state.cols.per1k ? `<td class="ch-num">${fmtMoney(state.showDiscount ? p.discount_per_1k : p.price_per_1k)}</td>` : ""}
      </tr>
    `;

    if (!expanded) return tr;

    return tr + `
      <tr class="ch-expand">
        <td colspan="13">
          <div class="ch-expand-grid">
            <div class="ch-expand-item"><span>Target ($)</span><strong>${fmtMoney(targetDollars)}</strong></div>
            <div class="ch-expand-item"><span>Daily Loss ($)</span><strong>${p.daily_loss_pct ? fmtMoney(dailyDollars) : "—"}</strong></div>
            <div class="ch-expand-item"><span>Max Loss ($)</span><strong>${fmtMoney(maxLossDollars)}</strong></div>
            <div class="ch-expand-item"><span>ราคา / 1K</span><strong>${fmtMoney(state.showDiscount ? p.discount_per_1k : p.price_per_1k)}</strong></div>
            <div class="ch-expand-item"><span>Target ÷ Max Loss</span><strong>${p.max_loss_pct ? (p.target_total_pct / p.max_loss_pct).toFixed(2) : "—"}</strong></div>
            <div class="ch-expand-item"><span>Profit Split</span><strong>${p.profit_split}%</strong></div>
            <div class="ch-expand-item"><span>แพลตฟอร์ม</span><strong style="font-size:12px;">${p.platforms.join(", ") || "—"}</strong></div>
            <div class="ch-expand-item"><span>EA / News</span><strong style="font-size:12px;">${p.ea_allowed ? "EA ✓" : "EA ✕"} · ${p.news_allowed ? "News ✓" : "News ✕"}</strong></div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">
            <div style="font-size:12px;color:var(--text-secondary,#666);display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
              <span class="ch-badge ${p.verified ? "ok" : "warn"}">${p.verified ? "ตรวจแล้ว" : "รอตรวจสอบ"}</span>
              <span>อัปเดต: <strong style="font-family:'IBM Plex Mono',monospace;">${p.updated}</strong></span>
              <a href="${p.source}" target="_blank" rel="noopener" style="color:var(--text-primary,#111);text-decoration:underline;">แหล่งที่มา ↗</a>
              ${p.promo_code ? `<button data-copy="${p.promo_code}" style="padding:3px 8px;border:1px dashed var(--border-hairline,#ddd);background:transparent;border-radius:3px;font-size:11px;cursor:pointer;">คัดลอกโค้ด: ${p.promo_code}</button>` : ""}
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button data-profile="${p.firm}" style="padding:6px 12px;background:transparent;color:var(--text-primary,#111);border:1px solid var(--border-strong,#111);border-radius:3px;font-size:12px;font-weight:600;cursor:pointer;">
                ดูโปรไฟล์ค่ายนี้ →
              </button>
              <button data-sim="${p.id}" style="padding:6px 12px;background:var(--accent-bg,#111);color:var(--accent-text,#fff);border:none;border-radius:3px;font-size:12px;font-weight:600;cursor:pointer;">
                จำลองแผนนี้ →
              </button>
            </div>
            <button data-sim="${p.id}" style="padding:6px 12px;background:var(--accent-bg,#111);color:var(--accent-text,#fff);border:none;border-radius:3px;font-size:12px;font-weight:600;cursor:pointer;">
              จำลองแผนนี้ →
            </button>
          </div>
          ${p.steps >= 2 ? `<div style="margin-top:8px;font-size:11px;color:var(--text-secondary,#666);">*Simulator ปัจจุบันจำลองได้เฟสเดียว (โหลดเป้าเฟส 1)</div>` : ""}
        </td>
      </tr>
    `;
  }

  function bindEvents() {
    const host = document.getElementById("view-challenges");
    if (!host) return;

     host.querySelectorAll("[data-profile]").forEach(btn => {
      btn.addEventListener("click", e => {
        e.stopPropagation();
        const firm = btn.getAttribute("data-profile");
        if (typeof window.openFirmProfile === "function") window.openFirmProfile(firm);
      });
    });

    const q = host.querySelector("#chQ");
    if (q) q.addEventListener("input", e => { state.q = e.target.value; state.page = 1; render(); });

    const bindSelect = (id, key) => {
      const el = host.querySelector(id);
      if (el) el.addEventListener("change", e => { state[key] = e.target.value; state.page = 1; render(); });
    };
    bindSelect("#chMarket", "market");
    bindSelect("#chSize", "size");
    bindSelect("#chSteps", "steps");
    bindSelect("#chDD", "ddType");

    const mp = host.querySelector("#chMaxPrice");
    if (mp) mp.addEventListener("input", e => { state.maxPrice = e.target.value; state.page = 1; render(); });
    const ms = host.querySelector("#chMinSplit");
    if (ms) ms.addEventListener("input", e => { state.minSplit = e.target.value; state.page = 1; render(); });
    const sd = host.querySelector("#chShowDiscount");
    if (sd) sd.addEventListener("change", e => { state.showDiscount = e.target.checked; render(); });

    host.querySelectorAll("th[data-sort]").forEach(th => {
      th.addEventListener("click", () => {
        const k = th.getAttribute("data-sort");
        if (state.sortKey === k) state.sortDir *= -1;
        else { state.sortKey = k; state.sortDir = 1; }
        render();
      });
    });

    const prev = host.querySelector("#chPrev");
    if (prev) prev.addEventListener("click", () => { state.page--; render(); });
    const next = host.querySelector("#chNext");
    if (next) next.addEventListener("click", () => { state.page++; render(); });

    host.querySelectorAll("[data-bm]").forEach(btn => {
      btn.addEventListener("click", e => {
        e.stopPropagation();
        toggleBookmark(btn.getAttribute("data-bm"));
      });
    });

    host.querySelectorAll("tr[data-row]").forEach(tr => {
      tr.addEventListener("click", () => {
        const id = tr.getAttribute("data-row");
        state.expandedId = state.expandedId === id ? null : id;
        render();
      });
    });

    host.querySelectorAll("[data-copy]").forEach(btn => {
      btn.addEventListener("click", e => {
        e.stopPropagation();
        const code = btn.getAttribute("data-copy");
        navigator.clipboard?.writeText(code);
        btn.textContent = "คัดลอกแล้ว ✓";
        setTimeout(() => { btn.textContent = "คัดลอกโค้ด: " + code; }, 1400);
      });
    });

    host.querySelectorAll("[data-sim]").forEach(btn => {
      btn.addEventListener("click", e => {
        e.stopPropagation();
        simulatePlan(btn.getAttribute("data-sim"));
      });
    });

    const colBtn = host.querySelector("#chColBtn");
    const colPanel = host.querySelector("#chColPanel");
    if (colBtn && colPanel) {
      colBtn.addEventListener("click", e => {
        e.stopPropagation();
        colPanel.style.display = colPanel.style.display === "none" ? "block" : "none";
      });
      colPanel.querySelectorAll("input[data-col]").forEach(cb => {
        cb.addEventListener("change", () => {
          state.cols[cb.getAttribute("data-col")] = cb.checked;
          render();
        });
      });
    }
  }

  function simulatePlan(id) {
    const p = PLANS.find(x => x.id === id);
    if (!p) return;

    // พยายามโหลดค่าเข้า Simulator เดิม (ถ้ามี element อยู่ใน DOM)
    const setVal = (sel, v) => { const el = document.querySelector(sel); if (el) { el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); } };
    setVal("#simAccountSize", p.account_size);
    setVal("#simFee", state.showDiscount ? p.discount_price : p.price);
    setVal("#simTarget", p.target_total_pct);
    setVal("#simDD", p.max_loss_pct);

    // สลับไปแท็บ simulator ถ้ามีปุ่ม nav
    const simNav = document.querySelector('[data-nav="simulator"], [data-tab="simulator"]');
    if (simNav) simNav.click();

    // ถ้ามีฟังก์ชัน global ให้เรียก
    if (typeof window.runSimulation === "function") window.runSimulation();
  }

  async function loadPlans() {
    try {
      const res = await fetch("./data/challenges.json", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      PLANS = Array.isArray(data) ? data : (data.plans || []);
      render();
    } catch (err) {
      console.error("โหลด challenges.json ไม่สำเร็จ:", err);
      const host = document.getElementById("view-challenges") || document.createElement("section");
      host.id = "view-challenges";
      host.className = "view-section";
      host.innerHTML = `<div class="ch-wrap"><p style="padding:24px;border:1px solid #ddd;border-radius:4px;">ไม่พบไฟล์ <code>data/challenges.json</code> — กรุณารัน <code>python build_challenges.py plans.csv data/challenges.json</code> แล้วกด Ctrl+F5</p></div>`;
      if (!host.parentElement) document.querySelector("main")?.appendChild(host);
    }
  }

  function injectNavTab() {
    const nav = document.querySelector("nav, .tab-nav, header nav");
    if (!nav) return;
    if (nav.querySelector('[data-ch-nav="challenges"]')) return;
    const btn = document.createElement("button");
    btn.setAttribute("data-ch-nav", "challenges");
    btn.textContent = "เทียบแผนสอบ";
    btn.style.cssText = "padding:8px 12px;background:transparent;border:none;cursor:pointer;font-size:13px;font-weight:500;color:var(--text-secondary,#666);";
    btn.addEventListener("click", () => {
      document.querySelectorAll(".view-section").forEach(s => s.classList.add("hidden"));
      const host = document.getElementById("view-challenges");
      if (host) host.classList.remove("hidden");
    });
    // แทรกก่อนปุ่มสุดท้ายถ้ามี
    nav.appendChild(btn);
  }

  document.addEventListener("DOMContentLoaded", () => {
    loadPlans();
    injectNavTab();
  });
})();