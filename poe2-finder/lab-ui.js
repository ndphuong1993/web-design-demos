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
    pobCode: "", calcRequest: null, sourceLabel: "", objective: "balanced",
    audit: null, auditSig: "", auditTreeFor: null, auditBusy: false, pendingAudit: false,
    auditStatus: "", auditStatusKind: "", selectedSlot: "Weapon 1", labTab: "upgrades",
    upgMetric: "balanced", upgKind: "all", scaleMode: "roll", scaleMetric: "ehp", heatmapOn: true,
    checker: { slot: "Auto-Detect", itemText: "", busy: false, error: "", result: null },
    market: { league: LEAGUES[0], budgetDiv: 5, slots: [], busy: false, error: "", result: null },
  };
  const AUDIT_CACHE_MAX = 10, auditCache = new Map();
  let inFlightSig = "", inFlightPromise = null, auditEverRun = false;
  const isLabTabActive = () => !!(window.POE2_SHELL && window.POE2_SHELL.getView && window.POE2_SHELL.getView() === "lab");
  const isFullAudit = a => !!(a && a.isFullAudit !== false && (a.isFullAudit === true || a.upgradeAdvisor || a.mode === "pob_audit"));
  const currentSig = () => buildSignature(activeSourcePayload());
  function visibleAudit() {
    const a = labState.audit;
    if (!a) return null;
    const cur = currentSig();
    return (isFullAudit(a) && cur && labState.auditSig !== cur) ? null : a;
  }
  const presetToObj = p => ({ damage: "dps", dps: "dps", survival: "ehp", ehp: "ehp", fix_deficits: "fix_deficits" }[String(p || "").toLowerCase()] || "balanced");
  const objToPreset = o => ({ dps: "damage", damage: "damage", ehp: "survival", survival: "survival", fix_deficits: "fix_deficits" }[String(o || "").toLowerCase()] || "balanced");
  function fnv1aHash(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(16);
  }
  function buildSignature(payload) {
    if (!payload || typeof payload !== "object") return "";
    if (payload.pobCode && String(payload.pobCode).trim()) {
      const s = String(payload.pobCode).trim();
      return `pob:${fnv1aHash(s)}:${s.length}`;
    }
    if (payload.calcRequest && typeof payload.calcRequest === "object") {
      try { const j = JSON.stringify(payload.calcRequest); return `req:${fnv1aHash(j)}:${j.length}`; } catch (e) {}
    }
    return "";
  }
  function cacheGet(sig) {
    if (!sig || !auditCache.has(sig)) return null;
    const val = auditCache.get(sig); auditCache.delete(sig); auditCache.set(sig, val);
    return val;
  }
  function cacheSet(sig, val) {
    if (!sig || !val) return;
    if (auditCache.has(sig)) auditCache.delete(sig);
    auditCache.set(sig, val);
    if (auditCache.size > AUDIT_CACHE_MAX) auditCache.delete(auditCache.keys().next().value);
  }
  function emitAuditReady(sig, audit) {
    try { document.dispatchEvent(new CustomEvent("poe2:audit-ready", { detail: { sig, audit } })); } catch (e) {}
  }
  function applyAudit(res, sig, msg) {
    labState.audit = res; labState.auditSig = sig || ""; labState.auditTreeFor = null;
    labState.auditStatus = msg || "PoB Doctor audit ready."; labState.auditStatusKind = "ok";
    const weakSlots = arr(res && res.slotBreakdown).filter(s => s && s.isWeakest).map(s => s.slot);
    if (weakSlots.length) { labState.market.slots = weakSlots; labState.selectedSlot = weakSlots[0]; }
    else if (!labState.market.slots.length) labState.market.slots = ["Weapon 1", "Ring 1"];
    const lg = document.getElementById("league");
    if (lg && lg.value) labState.market.league = lg.value;
    if (sig) cacheSet(sig, res);
    syncHeatmap(); emitAuditReady(sig, res);
  }

  /* Node Power Heatmap overlay drawn inside tree.js Viewer.draw() */
  const heatmap = {
    enabled: true,
    upgrades: new Map(),
    paths: new Set(),
    weakest: new Map(),
    maxPerPt: 1,
    setData(d) {
      this.upgrades.clear(); this.paths.clear(); this.weakest.clear();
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
      for (const w of arr(d.weakest)) if (w && w.nodeId != null) this.weakest.set(+w.nodeId, w);
      this.maxPerPt = mx;
    },
    drawOverlay(c, viewer, rect, nodeRadiusFn) {
      if (!this.enabled || (!this.upgrades.size && !this.weakest.size)) return;
      c.save();
      for (const pid of this.paths) {
        if (this.upgrades.has(pid)) continue;
        const n = viewer.nodes.get(pid); if (!n) continue;
        const [x, y] = viewer.toScreen(n, rect), rad = nodeRadiusFn(n.t, viewer.scale, true);
        c.beginPath(); c.arc(x, y, rad + 4, 0, Math.PI * 2);
        c.strokeStyle = "#57d7e8"; c.globalAlpha = 0.55; c.lineWidth = 1.6; c.stroke();
      }
      for (const [id, val] of this.upgrades) {
        const n = viewer.nodes.get(id); if (!n) continue;
        const [x, y] = viewer.toScreen(n, rect), rad = nodeRadiusFn(n.t, viewer.scale, true);
        const k = Math.max(0.35, Math.min(1, val / this.maxPerPt));
        c.beginPath(); c.arc(x, y, rad + 5 + k * 6, 0, Math.PI * 2);
        c.strokeStyle = k > 0.65 ? "#42f59b" : "#57d7e8"; c.shadowColor = "#42f59b";
        c.shadowBlur = 10 * k; c.globalAlpha = 0.9; c.lineWidth = 2.4 + k * 1.4; c.stroke();
      }
      for (const id of this.weakest.keys()) {
        const n = viewer.nodes.get(id); if (!n) continue;
        const [x, y] = viewer.toScreen(n, rect), rad = nodeRadiusFn(n.t, viewer.scale, true);
        c.beginPath(); c.arc(x, y, rad + 6, 0, Math.PI * 2);
        c.strokeStyle = "#f08a7a"; c.shadowColor = "#e8a35c";
        c.shadowBlur = 8; c.globalAlpha = 0.9; c.lineWidth = 2.4; c.stroke();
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
    const a = visibleAudit(), pp = a && a.passivePower;
    window.POE2_TREE.setHeatmapData(pp ? {
      enabled: labState.heatmapOn,
      upgrades: arr(pp.upgrades),
      weakest: arr(pp.weakestAllocated),
    } : null);
  }

  function doctorBarHTML() {
    const a = visibleAudit();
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
                  <option value="fix_deficits" ${labState.objective === "fix_deficits" ? "selected" : ""}>Fix Deficits</option>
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
    const a = visibleAudit();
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
    const a = visibleAudit();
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
    const silent = !!(overridePayload && overridePayload.silent && !overridePayload.pobCode && !overridePayload.calcRequest);
    const payload = (!silent && overridePayload) ? overridePayload : activeSourcePayload();
    if (!payload) {
      if (!silent) { labState.auditStatus = "Paste a PoB2 export code or open a generated Finder build first."; labState.auditStatusKind = "error"; renderLab(); }
      return null;
    }
    const sig = buildSignature(payload);
    if (inFlightSig === sig && inFlightPromise) return inFlightPromise;
    if (labState.auditBusy) { if (sig && sig !== inFlightSig) labState.pendingAudit = true; return null; }
    auditEverRun = true;
    labState.auditBusy = true; labState.auditStatus = "Starting PoB Doctor audit…"; labState.auditStatusKind = "busy";
    renderLab();
    inFlightSig = sig;
    inFlightPromise = (async () => {
      try {
        const res = await window.POE2_API.startPobAudit(Object.assign({ objective: labState.objective }, payload), {
          onProgress: (snap, sec) => {
            if (sig !== currentSig()) return;
            labState.auditStatus = `PoB Doctor ${(snap && (snap.state || snap.status)) || "running"}… ${sec}s elapsed`;
            const el = document.querySelector("#labWorkspace .lab-status");
            if (el) el.textContent = labState.auditStatus;
          },
        });
        if (res) cacheSet(sig, res);
        if (sig === currentSig()) applyAudit(res, sig, "PoB Doctor audit ready.");
        return res;
      } catch (e) {
        if (sig === currentSig()) { labState.auditStatus = `Audit failed: ${e && e.message || e}`; labState.auditStatusKind = "error"; }
        return null;
      } finally {
        labState.auditBusy = false; inFlightSig = ""; inFlightPromise = null;
        const follow = labState.pendingAudit; labState.pendingAudit = false;
        renderLab();
        if (follow && !getCachedAuditForActive() && (isLabTabActive() || auditEverRun)) {
          queueMicrotask(() => { if (!labState.auditBusy && !getCachedAuditForActive()) runAudit({ silent: true }); });
        }
      }
    })();
    return inFlightPromise;
  }
  function ensureAudit(opts) {
    const o = opts || {};
    if (o.preset) { labState.upgMetric = objToPreset(o.preset); labState.objective = presetToObj(o.preset); }
    const payload = activeSourcePayload();
    if (!payload) { renderLab(); return Promise.resolve(null); }
    const sig = buildSignature(payload);
    if (!o.force && sig && auditCache.has(sig)) {
      const cached = cacheGet(sig);
      if (labState.audit === cached && labState.auditSig === sig && isFullAudit(cached)) {
        renderLab(); return Promise.resolve(cached);
      }
      applyAudit(cached, sig, "Loaded cached PoB Doctor audit (0ms).");
      renderLab(); return Promise.resolve(cached);
    }
    if (inFlightSig === sig && inFlightPromise) return inFlightPromise;
    return runAudit(payload);
  }
  function getCachedAuditForActive(row) {
    const rowPayload = row ? (row.pobCode ? { pobCode: row.pobCode } : (row.calcRequest ? { calcRequest: row.calcRequest } : null)) : null;
    const payload = rowPayload || activeSourcePayload();
    const sig = buildSignature(payload);
    if (sig && auditCache.has(sig)) return cacheGet(sig);
    if (sig && isFullAudit(labState.audit) && labState.auditSig === sig) return labState.audit;
    return null;
  }
  function openWithPreset(preset) {
    const p = objToPreset(preset);
    labState.labTab = "upgrades"; labState.upgMetric = p; labState.objective = presetToObj(p);
    if (window.POE2_SHELL && window.POE2_SHELL.showView) window.POE2_SHELL.showView("lab", true);
    return ensureAudit({ force: false, preset: p });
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
    if (obj) obj.onchange = () => {
      labState.objective = obj.value; labState.upgMetric = objToPreset(obj.value);
      if (labState.audit) renderLab(); else ensureAudit({ force: false });
    };
    if (go) go.onclick = () => ensureAudit({ force: true });
    if (rst) rst.onclick = () => {
      Object.assign(labState, { pobCode: "", calcRequest: null, sourceLabel: "",
        audit: null, auditSig: "", pendingAudit: false, auditStatus: "", auditStatusKind: "" });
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
    const focusNodeFn = id => {
      const host = document.getElementById("labTreeHost");
      if (window.POE2_TREE && window.POE2_TREE.focusNode) window.POE2_TREE.focusNode(+id, host);
    };
    if (window.POE2_UPGRADE_ADVISOR && window.POE2_UPGRADE_ADVISOR.bindLabUpgradeEvents) {
      window.POE2_UPGRADE_ADVISOR.bindLabUpgradeEvents(root, {
        onPreset: p => { labState.upgMetric = p; labState.objective = presetToObj(p); renderLab(); },
        onCategory: c => { labState.upgKind = c; renderLab(); },
        onFocusNode: focusNodeFn,
        onJumpMarket: slot => {
          labState.selectedSlot = slot; labState.labTab = "market";
          labState.market.slots = [slot, ...labState.market.slots.filter(x => x !== slot)];
          if (window.POE2_PAPERDOLL_UI) window.POE2_PAPERDOLL_UI.selectSlot(slot, labState.checker);
          renderLab();
        },
      });
    } else {
      root.querySelectorAll("[data-lab-filter]").forEach(b => b.onclick = () => {
        if (b.dataset.labFilter === "metric") labState.upgMetric = b.dataset.val; else labState.upgKind = b.dataset.val;
        renderLab();
      });
      root.querySelectorAll("[data-lab-focus]").forEach(b => b.onclick = () => focusNodeFn(b.dataset.labFocus));
    }
    root.querySelectorAll("[data-lab-scale]").forEach(b => b.onclick = () => { labState.scaleMode = b.dataset.val; renderLab(); });
    const sm = root.querySelector("#labScaleMetric");
    if (sm) sm.onchange = () => { labState.scaleMetric = sm.value; renderLab(); };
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
    if (!row || (!row.calcRequest && !row.pobCode)) return;
    const hasReq = !!row.calcRequest;
    let reqCopy = hasReq ? row.calcRequest : null;
    if (hasReq) { try { reqCopy = JSON.parse(JSON.stringify(row.calcRequest)); } catch (e) {} }
    labState.pobCode = hasReq ? "" : String(row.pobCode || "").trim();
    labState.calcRequest = reqCopy;
    labState.sourceLabel = row.characterName || row.label || row.ascendancy || "Generated Build";
    labState.audit = null; labState.auditSig = "";
    labState.checker.result = null; labState.checker.error = "";
    labState.market.result = null; labState.market.error = "";
    syncHeatmap();
    if (window.POE2_SHELL) window.POE2_SHELL.showView("lab", true);
    ensureAudit({ force: false });
  }

  function setExternalBuild(opts) {
    const o = opts || {}, row = o.row || {};
    labState.pobCode = String(o.pobCode || row.pobCode || "").trim();
    labState.calcRequest = o.calcRequest || row.calcRequest || null;
    labState.sourceLabel = o.label || row.characterName || row.label || row.ascendancy || "Imported Build";
    labState.auditTreeFor = null; labState.checker.result = null; labState.checker.error = "";
    labState.market.result = null; labState.market.error = "";
    const nextSig = buildSignature(activeSourcePayload());
    const sigChanged = nextSig !== labState.auditSig;
    if (o.audit) {
      labState.pendingAudit = false;
      applyAudit(o.audit, nextSig, "PoB Doctor audit ready.");
    } else if (sigChanged || !isFullAudit(labState.audit)) {
      const cached = nextSig ? cacheGet(nextSig) : null;
      if (cached) {
        applyAudit(cached, nextSig, "Loaded cached PoB Doctor audit (0ms).");
      } else {
        labState.auditSig = "";
        labState.audit = o.inspector ? {
          isFullAudit: false,
          summary: { className: row.className || "", ascendancyName: cleanAsc(row.ascendancy),
            level: row.level || 90, mainSkillLabel: row.mainSkill || "Imported Skill",
            fullDPS: row.fullDPS || 0, totalEHP: row.totalEHP || 0 },
          inspector: o.inspector, calcsBreakdown: o.calcsBreakdown || row.calcsBreakdown || null,
          slotBreakdown: arr(o.slotBreakdown), passivePower: o.passivePower || null, supportUpgrades: arr(o.supportUpgrades),
        } : null;
        if (labState.auditBusy && sigChanged && nextSig) labState.pendingAudit = true;
        labState.auditStatus = labState.pobCode
          ? (labState.auditBusy ? "Build updated — queued for PoB Doctor audit." : (o.inspector ? "External build synced — analyzing when opening Lab." : "External build synced — click Analyze Build in Lab for full audit."))
          : "";
        labState.auditStatusKind = labState.pobCode ? (labState.auditBusy ? "busy" : "ok") : "";
      }
    }
    syncHeatmap(); renderLab();
    if (isLabTabActive() && !o.audit && !auditCache.has(nextSig)) ensureAudit({ force: false });
  }

  document.addEventListener("poe2:tab-change", e => {
    if (e && e.detail && e.detail.tab === "lab") ensureAudit({ force: false });
  });
  document.addEventListener("DOMContentLoaded", () => renderLab());
  window.POE2_LAB = {
    openFromFinderRow, setExternalBuild, runAudit, ensureAudit, openWithPreset,
    getCachedAuditForActive, getVisibleAudit: visibleAudit, buildSignature, renderLab, getState: () => labState,
  };
})();
