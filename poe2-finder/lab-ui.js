"use strict";
/* Phase 5D: PoB Doctor & Lab Workspace, 4-Tab Lab Panel & Node Power Heatmap */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = u => (typeof window !== "undefined" && window.safeUrl)
    ? window.safeUrl(u)
    : (typeof u === "string" && /^https?:\/\//i.test(u.trim()) ? u.trim() : "");
  const arr = v => Array.isArray(v) ? v : [];
  const cleanAsc = v => {
    const s = String(v == null ? "" : v).trim();
    return /^(?:|none|open|null|undefined)$/i.test(s) ? "" : s;
  };
  const pct = v => {
    const n = Number(v);
    if (!Number.isFinite(n)) return "—";
    return `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`;
  };
  const LEAGUES = (window.POE2_LAB_TABS && window.POE2_LAB_TABS.LEAGUES)
    || ["Conquerors of Wraeclast", "HC Conquerors of Wraeclast", "Standard", "Hardcore"];

  const labState = {
    pobCode: "",
    calcRequest: null,
    sourceLabel: "",
    objective: "balanced",
    audit: null,
    auditTreeFor: null,
    auditBusy: false,
    auditStatus: "",
    auditStatusKind: "",
    selectedSlot: "Weapon 1",
    labTab: "upgrades",
    upgMetric: "balanced",
    upgKind: "all",
    scaleMode: "roll",
    scaleMetric: "ehp",
    heatmapOn: true,
    checker: { slot: "Auto-Detect", itemText: "", busy: false, error: "", result: null },
    market: { league: LEAGUES[0], budgetDiv: 5, slots: [], busy: false, error: "", result: null },
  };

  /* Node Power Heatmap overlay drawn inside tree.js Viewer.draw() */
  const heatmap = {
    enabled: true,
    upgrades: new Map(),
    paths: new Set(),
    weakest: new Map(),
    maxPerPt: 1,
    setData(d) {
      this.upgrades.clear();
      this.paths.clear();
      this.weakest.clear();
      this.enabled = !!(d && d.enabled !== false);
      if (!d) return;
      let mx = 0.5;
      for (const u of arr(d.upgrades)) {
        if (!u || u.nodeId == null) continue;
        const val = Math.abs(Number(u.perPointGainPct ?? u.perPointBalancedPct ?? u.score ?? u.balancedGainPct) || 1);
        if (val > mx) mx = val;
        this.upgrades.set(+u.nodeId, val);
        for (const pid of arr(u.pathNodeIds)) this.paths.add(+pid);
      }
      for (const w of arr(d.weakest)) {
        if (w && w.nodeId != null) this.weakest.set(+w.nodeId, w);
      }
      this.maxPerPt = mx;
    },
    drawOverlay(c, viewer, rect, nodeRadiusFn) {
      if (!this.enabled || (!this.upgrades.size && !this.weakest.size)) return;
      c.save();
      for (const pid of this.paths) {
        if (this.upgrades.has(pid)) continue;
        const n = viewer.nodes.get(pid);
        if (!n) continue;
        const [x, y] = viewer.toScreen(n, rect);
        const rad = nodeRadiusFn(n.t, viewer.scale, true);
        c.beginPath();
        c.arc(x, y, rad + 4, 0, Math.PI * 2);
        c.strokeStyle = "#57d7e8";
        c.globalAlpha = 0.55;
        c.lineWidth = 1.6;
        c.stroke();
      }
      for (const [id, val] of this.upgrades) {
        const n = viewer.nodes.get(id);
        if (!n) continue;
        const [x, y] = viewer.toScreen(n, rect);
        const rad = nodeRadiusFn(n.t, viewer.scale, true);
        const intensity = Math.max(0.35, Math.min(1, val / this.maxPerPt));
        c.beginPath();
        c.arc(x, y, rad + 5 + intensity * 6, 0, Math.PI * 2);
        c.strokeStyle = intensity > 0.65 ? "#42f59b" : "#57d7e8";
        c.shadowColor = "#42f59b";
        c.shadowBlur = 10 * intensity;
        c.globalAlpha = 0.9;
        c.lineWidth = 2.4 + intensity * 1.4;
        c.stroke();
      }
      for (const id of this.weakest.keys()) {
        const n = viewer.nodes.get(id);
        if (!n) continue;
        const [x, y] = viewer.toScreen(n, rect);
        const rad = nodeRadiusFn(n.t, viewer.scale, true);
        c.beginPath();
        c.arc(x, y, rad + 6, 0, Math.PI * 2);
        c.strokeStyle = "#f08a7a";
        c.shadowColor = "#e8a35c";
        c.shadowBlur = 8;
        c.globalAlpha = 0.9;
        c.lineWidth = 2.4;
        c.stroke();
      }
      c.restore();
    },
  };
  window.POE2_LAB_HEATMAP = heatmap;

  function activeSourcePayload() {
    if (labState.pobCode && labState.pobCode.trim())
      return { pobCode: labState.pobCode.trim() };
    if (labState.calcRequest && typeof labState.calcRequest === "object")
      return { calcRequest: labState.calcRequest };
    return null;
  }

  function toTreeRow(audit) {
    if (!audit || !audit.inspector) return null;
    const ins = audit.inspector;
    const sum = audit.summary || {};
    const ta = ins.treeAlloc || {};
    const alloc = arr(ins.allocatedNodeIds).length ? ins.allocatedNodeIds : arr(ta.nodes);
    const set1 = arr(ta.set1).length ? ta.set1 : arr(ta.ws1);
    const set2 = arr(ta.set2).length ? ta.set2 : arr(ta.ws2);
    const set3 = arr(ta.set3);
    const usedInSets = new Set([...set1, ...set2, ...set3]);
    const global = arr(ta.global).length ? ta.global : alloc.filter(id => !usedInSets.has(id));
    if (!alloc.length) return null;
    return {
      label: sum.mainSkillLabel || "Lab Build",
      className: sum.className || "",
      ascendancy: cleanAsc(sum.ascendancyName || sum.ascendancy),
      allocatedNodeIds: alloc,
      allocatedAscendancyNodeIds: arr(ins.allocatedAscendancyNodeIds),
      treeAlloc: { global, set1, set2, set3 },
      points: {
        regularUsed: alloc.length,
        regularBudget: 123,
        ascendancyUsed: arr(ins.allocatedAscendancyNodeIds).length,
        ascendancyBudget: 8,
      },
    };
  }

  function syncHeatmap() {
    if (!window.POE2_TREE || !window.POE2_TREE.setHeatmapData) return;
    const pp = labState.audit && labState.audit.passivePower;
    window.POE2_TREE.setHeatmapData(pp ? {
      enabled: labState.heatmapOn,
      upgrades: arr(pp.upgrades),
      weakest: arr(pp.weakestAllocated),
    } : null);
  }

  function doctorBarHTML() {
    const a = labState.audit;
    const s = (a && a.summary) || {};
    const summaryTitle = [s.className, cleanAsc(s.ascendancyName || s.ascendancy)].filter(Boolean).join(" / ")
      || s.mainSkillLabel || "Imported Build";
    const summaryText = a
      ? `PoB2 Source: ${labState.sourceLabel || summaryTitle} — Click to paste or change PoB2 code`
      : "Import PoB2 Build Code";
    const srcNote = labState.calcRequest && !labState.pobCode.trim()
      ? `<span class="lab-badge ok">Active Source: Finder Build (${esc(labState.sourceLabel || "Selected Row")})</span>`
      : "";
    const statusBadge = labState.auditStatus
      ? `<span class="lab-badge ${labState.auditStatusKind === "error" ? "bad" : (labState.auditStatusKind === "ok" ? "ok" : "warn")}">${esc(labState.auditStatus)}</span>`
      : "";
    return `<section class="panel lab-import-card" aria-label="PoB Doctor Input">
      <details class="lab-import-details" ${a ? "" : "open"}>
        <summary class="lab-import-summary">
          <span class="lab-import-summary-main">${esc(summaryText)}</span>
          ${statusBadge}
        </summary>
        <div class="body lab-doctor-bar">
          <div class="lab-doctor-row">
            <div class="lab-doctor-input-wrap">
              <label for="labPobCode">PoB2 Export Code ${srcNote}</label>
              <textarea id="labPobCode" class="lab-pob-input"
                placeholder="Paste raw PoB2 export code (eNrt...) or click 'Open in Lab' from any Finder result row">${esc(labState.pobCode)}</textarea>
            </div>
            <div class="lab-doctor-actions">
              <div class="lab-objective-wrap">
                <label class="lab-field-label" for="labObjective">Objective</label>
                <select id="labObjective" aria-label="Lab analysis objective">
                  <option value="balanced" ${labState.objective === "balanced" ? "selected" : ""}>Balanced</option>
                  <option value="dps" ${labState.objective === "dps" || labState.objective === "damage" ? "selected" : ""}>Max Damage</option>
                  <option value="ehp" ${labState.objective === "ehp" || labState.objective === "survival" ? "selected" : ""}>Max Survival</option>
                </select>
              </div>
              <button type="button" class="generate" id="labAnalyzeBtn" ${labState.auditBusy ? "disabled" : ""}>
                ${labState.auditBusy ? "Analyzing…" : "Analyze Build in Lab"}</button>
              <button type="button" id="labResetBtn" ${labState.auditBusy ? "disabled" : ""}>Clear</button>
            </div>
          </div>
          ${labState.auditStatus ? `<div class="lab-status ${
            labState.auditStatusKind ? "is-" + esc(labState.auditStatusKind) : ""}" role="status">${esc(labState.auditStatus)}</div>` : ""}
        </div>
      </details>
      ${a && (labState.auditBusy || labState.auditStatusKind === "error") ? `<div class="lab-status ${
        labState.auditStatusKind ? "is-" + esc(labState.auditStatusKind) : ""}" role="status">${esc(labState.auditStatus)}</div>` : ""}
    </section>`;
  }

  function labPanelHTML(audit) {
    const tab = labState.labTab;
    const T = window.POE2_LAB_TABS;
    const tbtn = (id, label) => `<button type="button" class="lab-tab-btn" role="tab"
      data-lab-tab="${id}" aria-selected="${tab === id}">${esc(label)}</button>`;
    let body = "";
    if (T) {
      if (tab === "upgrades") body = T.upgradesTabHTML(audit, labState);
      else if (tab === "weakest") body = T.weakestTabHTML(audit);
      else if (tab === "scaling") body = T.statScalingTabHTML(audit, labState);
      else body = T.marketTabHTML(labState);
    }
    return `<section class="panel" aria-label="The Lab">
      <h2>The Lab <span class="note">Upgrades · Weakest · Stat Scaling · Safe Market Upgrades</span></h2>
      <div class="body">
        <div class="lab-tabs" role="tablist">
          ${tbtn("upgrades", "Upgrades")}
          ${tbtn("weakest", "Weakest")}
          ${tbtn("scaling", "Stat Scaling (+10%)")}
          ${tbtn("market", "Safe Market Upgrades")}
        </div>
        ${body}
      </div>
    </section>`;
  }

  function labTreePanelHTML(audit) {
    const row = toTreeRow(audit);
    if (!row) return "";
    return `<section class="panel lab-tree-panel" aria-label="Lab Passive Tree">
      <h2>Passive Tree &amp; Node Power Heatmap
        <button type="button" class="lab-heatmap-btn" id="labHeatmapToggle" aria-pressed="${labState.heatmapOn}">
          Node Power Heatmap: ${labState.heatmapOn ? "ON" : "OFF"}</button>
      </h2>
      <div class="body"><div id="labTreeHost" class="tree-expand"></div></div>
    </section>`;
  }

  function renderLabTree(force) {
    const mount = document.getElementById("labTreeMount");
    if (!mount) return;
    const a = labState.audit;
    const treeRow = toTreeRow(a);
    if (!a || !treeRow) {
      labState.auditTreeFor = null;
      if (window.POE2_TREE && window.POE2_TREE.destroyViewer) window.POE2_TREE.destroyViewer(mount);
      mount.innerHTML = "";
      return;
    }
    if (!force && labState.auditTreeFor === a && mount.querySelector("#labTreeHost")) {
      syncHeatmap();
      return;
    }
    labState.auditTreeFor = a;
    mount.innerHTML = labTreePanelHTML(a);
    const hmBtn = mount.querySelector("#labHeatmapToggle");
    if (hmBtn) hmBtn.onclick = () => {
      labState.heatmapOn = !labState.heatmapOn;
      hmBtn.setAttribute("aria-pressed", String(labState.heatmapOn));
      hmBtn.textContent = `Node Power Heatmap: ${labState.heatmapOn ? "ON" : "OFF"}`;
      syncHeatmap();
    };
    const treeHost = document.getElementById("labTreeHost");
    if (treeHost && window.POE2_TREE && window.POE2_TREE.mountViewer) {
      syncHeatmap();
      window.POE2_TREE.mountViewer(treeHost, treeRow, {
        esc, treeSetView: "combined",
        className: treeRow.className, ascendancy: treeRow.ascendancy,
      });
    }
  }

  function renderLab() {
    const root = document.getElementById("labWorkspace");
    if (!root) return;
    const PD = window.POE2_PAPERDOLL_UI;
    const a = labState.audit;
    let body = "";
    if (a && PD) {
      const chkOpen = (labState.checker.itemText || labState.checker.result || labState.checker.error || labState.checker.busy) ? " open" : "";
      body = PD.customWarningHTML(a)
        + `<div class="lab-main-grid">
            <div class="lab-col">${PD.paperDollHTML(a, labState.selectedSlot)}</div>
            <div class="lab-col">${labPanelHTML(a)}</div>
          </div>
          <div class="lab-secondary-grid">
            <details class="lab-secondary-details">
              <summary>Build Summary &amp; Detailed Statistics (Attributes · Overcap · Spirit · Defence)</summary>
              <div class="lab-secondary-body">${PD.summaryBarHTML(a)}${PD.statsSidebarHTML(a)}</div>
            </details>
            <details class="lab-secondary-details"${chkOpen}>
              <summary>Check an Item (Paste Ctrl+C) — Quick Swap Simulator</summary>
              <div class="lab-secondary-body">${PD.itemCheckerHTML(labState.checker)}</div>
            </details>
          </div>`;
    } else if (!labState.auditBusy) {
      body = `<section class="panel"><div class="body"><p class="note">
        Paste a PoB2 export code above and click <b>Analyze Build in Lab</b>, or click <b>Open in Lab</b> on any build row in Finder Result.</p></div></section>`;
    }
    root.innerHTML = doctorBarHTML() + body;
    wireLab(root);
    renderLabTree(false);
  }

  async function runAudit(overridePayload) {
    if (labState.auditBusy) return;
    const payload = overridePayload || activeSourcePayload();
    if (!payload) {
      labState.auditStatus = "Paste a PoB2 export code or open a generated Finder build first.";
      labState.auditStatusKind = "error";
      renderLab();
      return;
    }
    labState.auditBusy = true;
    labState.auditStatus = "Starting PoB Doctor audit…";
    labState.auditStatusKind = "busy";
    renderLab();
    try {
      const req = Object.assign({ objective: labState.objective }, payload);
      const res = await window.POE2_API.startPobAudit(req, {
        onProgress: (snap, sec) => {
          const st = (snap && (snap.state || snap.status)) || "running";
          labState.auditStatus = `PoB Doctor ${st}… ${sec}s elapsed`;
          const el = document.querySelector("#labWorkspace .lab-status");
          if (el) el.textContent = labState.auditStatus;
        },
      });
      labState.audit = res;
      labState.auditStatus = "PoB Doctor audit ready.";
      labState.auditStatusKind = "ok";
      const weakSlots = arr(res.slotBreakdown).filter(s => s && s.isWeakest).map(s => s.slot);
      labState.market.slots = weakSlots.length ? weakSlots : ["Weapon 1", "Ring 1"];
      if (weakSlots[0]) labState.selectedSlot = weakSlots[0];
      const lg = document.getElementById("league");
      if (lg && lg.value) labState.market.league = lg.value;
    } catch (e) {
      labState.auditStatus = `Audit failed: ${e && e.message || e}`;
      labState.auditStatusKind = "error";
    } finally {
      labState.auditBusy = false;
      renderLab();
    }
  }

  async function runCheckItem() {
    const src = activeSourcePayload();
    if (!src) { labState.checker.error = "Load or analyze a build first."; renderLab(); return; }
    if (!labState.checker.itemText.trim()) { labState.checker.error = "Paste item text first."; renderLab(); return; }
    labState.checker.busy = true;
    labState.checker.error = "";
    renderLab();
    try {
      const slot = labState.checker.slot === "Auto-Detect" ? null : labState.checker.slot;
      labState.checker.result = await window.POE2_API.checkPobItem(
        Object.assign({ slot, itemText: labState.checker.itemText }, src));
    } catch (e) {
      labState.checker.error = e && e.message || String(e);
    } finally {
      labState.checker.busy = false;
      renderLab();
    }
  }

  async function runMarketUpgrade() {
    const src = activeSourcePayload();
    if (!src) { labState.market.error = "Load or analyze a build first."; renderLab(); return; }
    if (!labState.market.slots.length) { labState.market.error = "Select at least one target slot."; renderLab(); return; }
    labState.market.busy = true;
    labState.market.error = "";
    renderLab();
    try {
      labState.market.result = await window.POE2_API.startPobUpgrade(Object.assign({
        league: labState.market.league,
        budgetDiv: Number(labState.market.budgetDiv) || 5,
        slots: labState.market.slots.slice(),
        objective: labState.objective,
      }, src));
    } catch (e) {
      labState.market.error = e && e.message || String(e);
    } finally {
      labState.market.busy = false;
      renderLab();
    }
  }

  function wireLab(root) {
    const code = root.querySelector("#labPobCode");
    const obj = root.querySelector("#labObjective");
    const go = root.querySelector("#labAnalyzeBtn");
    const rst = root.querySelector("#labResetBtn");
    if (code) code.oninput = () => { labState.pobCode = code.value; };
    if (obj) obj.onchange = () => { labState.objective = obj.value; };
    if (go) go.onclick = () => runAudit();
    if (rst) rst.onclick = () => {
      Object.assign(labState, { pobCode: "", calcRequest: null, sourceLabel: "",
        audit: null, auditStatus: "", auditStatusKind: "" });
      labState.checker.result = null; labState.market.result = null;
      syncHeatmap(); renderLab();
    };
    if (window.POE2_PAPERDOLL_UI) {
      window.POE2_PAPERDOLL_UI.wire(root, {
        onSelectSlot: s => {
          labState.selectedSlot = s;
          window.POE2_PAPERDOLL_UI.selectSlot(s, labState.checker);
          renderLab();
        },
        onCheckSlotChange: s => { labState.checker.slot = s; },
        onCheckTextChange: t => { labState.checker.itemText = t; },
        onRunCheck: runCheckItem,
        onClearCheck: () => { labState.checker.itemText = ""; labState.checker.result = null; labState.checker.error = ""; renderLab(); },
      });
    }
    root.querySelectorAll("[data-lab-tab]").forEach(b => b.onclick = () => { labState.labTab = b.dataset.labTab; renderLab(); });
    root.querySelectorAll("[data-lab-filter]").forEach(b => b.onclick = () => {
      if (b.dataset.labFilter === "metric") labState.upgMetric = b.dataset.val;
      else labState.upgKind = b.dataset.val;
      renderLab();
    });
    root.querySelectorAll("[data-lab-scale]").forEach(b => b.onclick = () => { labState.scaleMode = b.dataset.val; renderLab(); });
    const sm = root.querySelector("#labScaleMetric");
    if (sm) sm.onchange = () => { labState.scaleMetric = sm.value; renderLab(); };
    root.querySelectorAll("[data-lab-focus]").forEach(b => b.onclick = () => {
      const host = document.getElementById("labTreeHost");
      if (window.POE2_TREE && window.POE2_TREE.focusNode) window.POE2_TREE.focusNode(+b.dataset.labFocus, host);
    });
    root.querySelectorAll("[data-lab-slot-jump]").forEach(b => b.onclick = () => {
      labState.selectedSlot = b.dataset.labSlotJump;
      if (window.POE2_PAPERDOLL_UI) window.POE2_PAPERDOLL_UI.selectSlot(b.dataset.labSlotJump, labState.checker);
      renderLab();
    });
    const lg = root.querySelector("#labMktLeague"), bd = root.querySelector("#labMktBudget"), mg = root.querySelector("#labMktGo");
    if (lg) lg.onchange = () => { labState.market.league = lg.value; };
    if (bd) bd.onchange = () => { labState.market.budgetDiv = Number(bd.value) || 5; };
    if (mg) mg.onclick = runMarketUpgrade;
    root.querySelectorAll("[data-lab-mkt-slot]").forEach(chk => chk.onchange = () => {
      const s = chk.dataset.labMktSlot;
      if (chk.checked && !labState.market.slots.includes(s)) labState.market.slots.push(s);
      else if (!chk.checked) labState.market.slots = labState.market.slots.filter(x => x !== s);
    });
    root.querySelectorAll("[data-lab-preview-item]").forEach(b => b.onclick = () => {
      labState.checker.slot = b.dataset.labPreviewItem;
      labState.checker.itemText = b.dataset.itemText || "";
      labState.checker.result = null;
      renderLab();
      const chkEl = document.getElementById("labItemChecker");
      if (chkEl) chkEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  function openFromFinderRow(row) {
    if (!row || (!row.calcRequest && !row.pobCode) || labState.auditBusy) return;
    const hasReq = !!row.calcRequest;
    let reqCopy = null;
    if (hasReq) {
      reqCopy = row.calcRequest;
      try { reqCopy = JSON.parse(JSON.stringify(row.calcRequest)); } catch (e) {}
    }
    labState.pobCode = hasReq ? "" : String(row.pobCode || "").trim();
    labState.calcRequest = reqCopy;
    labState.sourceLabel = row.characterName || row.label || row.ascendancy || "Generated Build";
    labState.audit = null;
    labState.checker.result = null;
    labState.checker.error = "";
    labState.market.result = null;
    labState.market.error = "";
    syncHeatmap();
    if (window.POE2_SHELL) window.POE2_SHELL.showView("lab", true);
    runAudit(hasReq ? { calcRequest: reqCopy } : { pobCode: labState.pobCode });
  }

  function setExternalBuild(opts) {
    const o = opts || {};
    const row = o.row || {};
    labState.pobCode = String(o.pobCode || row.pobCode || "").trim();
    labState.calcRequest = o.calcRequest || row.calcRequest || null;
    labState.sourceLabel = o.label || row.characterName || row.label || row.ascendancy || "Imported Build";
    labState.auditTreeFor = null;
    labState.auditStatus = labState.pobCode ? "External build synced — click Analyze Build in Lab for full audit." : "";
    labState.auditStatusKind = labState.pobCode ? "ok" : "";
    labState.checker.result = null;
    labState.checker.error = "";
    labState.market.result = null;
    labState.market.error = "";
    if (o.audit) {
      labState.audit = o.audit;
    } else if (o.inspector) {
      labState.audit = {
        summary: {
          className: row.className || "", ascendancyName: cleanAsc(row.ascendancy),
          level: row.level || 90, mainSkillLabel: row.mainSkill || "Imported Skill",
          fullDPS: row.fullDPS || 0, totalEHP: row.totalEHP || 0,
        },
        inspector: o.inspector,
        calcsBreakdown: o.calcsBreakdown || row.calcsBreakdown || null,
        slotBreakdown: arr(o.slotBreakdown), passivePower: o.passivePower || null,
        supportUpgrades: arr(o.supportUpgrades),
      };
    } else {
      labState.audit = null;
    }
    syncHeatmap();
    renderLab();
  }

  document.addEventListener("DOMContentLoaded", () => renderLab());
  window.POE2_LAB = { openFromFinderRow, setExternalBuild, runAudit, renderLab, getState: () => labState };
})();
