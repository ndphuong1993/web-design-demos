"use strict";
/* PoE2 Phase 11: Spirit Skill Group Active/Inactive Toggle (optimistic + debounced batching). */
(function () {
  const DEBOUNCE_MS = 180;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const getState = () => (typeof window.POE2_APP_STATE === "function" && window.POE2_APP_STATE()) || window.POE2_STATE || null;
  const getLabState = () => (window.POE2_LAB && typeof window.POE2_LAB.getState === "function") ? window.POE2_LAB.getState() : null;
  const FB_STR = {
    skillSpiritActive: "Active",
    skillSpiritInactive: "Inactive",
    skillSpiritToggleTip: "Toggle Spirit reservation active or inactive in PoB calculation",
    skillSpiritSyncing: "Recalculating Spirit...",
  };
  const t = key => (window.POE2_I18N && typeof window.POE2_I18N.t === "function") ? window.POE2_I18N.t(key) : (FB_STR[key] || key);
  const isSpiritGroup = g => Boolean(g && g.source !== "Default Attack" && (g.isSpirit === true || Number(g.spiritReserved) > 0));
  const groupIndexOf = (g, fallbackIdx) => (g && Number.isInteger(g.index) && g.index >= 1) ? g.index : ((Number(fallbackIdx) || 0) + 1);

  const queuedMap = new Map();
  const inFlightMap = new Map();
  let flushTimer = null, inFlight = false, internalHydrate = false, activeBuildKey = "", generation = 0;

  const hasPending = idx => queuedMap.has(idx) || inFlightMap.has(idx);
  const getEffectiveEnabled = (idx, fb) => queuedMap.has(idx) ? queuedMap.get(idx) : (inFlightMap.has(idx) ? inFlightMap.get(idx) : fb !== false);
  const isPending = idx => idx == null ? (inFlight || queuedMap.size > 0 || inFlightMap.size > 0) : hasPending(idx);

  function buildKeyFor(row, lab) {
    if (!row && !lab) return "";
    const code = (row && row.pobCode) || (lab && lab.pobCode) || "";
    const name = (row && (row.characterName || row.label || row.ascendancy || row.className)) || "";
    return `${name}|${(row && row.mainSkill) || ""}|${code.slice(0, 32)}`;
  }

  function notifyError(msg) {
    const host = document.getElementById("wbToastHost");
    if (!host) return;
    host.innerHTML = `<div class="wb-toast is-err" role="status"><div>${esc(msg)}</div></div>`;
    const cur = host.firstElementChild;
    setTimeout(() => { if (cur && cur.parentNode === host) cur.remove(); }, 5000);
  }

  function renderToggleBtnHTML(g, fallbackIdx) {
    if (!isSpiritGroup(g)) return "";
    const idx = groupIndexOf(g, fallbackIdx);
    const enabled = getEffectiveEnabled(idx, g.enabled !== false);
    const syncing = hasPending(idx) && inFlight;
    const label = t(enabled ? "skillSpiritActive" : "skillSpiritInactive");
    const tip = t(syncing ? "skillSpiritSyncing" : "skillSpiritToggleTip");
    return `<button type="button" class="poe-spirit-toggle ${enabled ? "is-active" : "is-inactive"}${syncing ? " is-syncing" : ""}" data-spirit-toggle-idx="${idx}" aria-pressed="${enabled ? "true" : "false"}" title="${esc(tip)}"><span class="poe-spirit-toggle-dot" aria-hidden="true"></span><span class="poe-spirit-toggle-label" data-no-i18n>${esc(label)}</span></button>`;
  }

  function applyDomState(idx, enabled, syncing) {
    const label = t(enabled ? "skillSpiritActive" : "skillSpiritInactive");
    const tip = t(syncing ? "skillSpiritSyncing" : "skillSpiritToggleTip");
    document.querySelectorAll(`[data-spirit-toggle-idx="${idx}"]`).forEach(btn => {
      btn.classList.toggle("is-active", enabled);
      btn.classList.toggle("is-inactive", !enabled);
      btn.classList.toggle("is-syncing", !!syncing);
      btn.setAttribute("aria-pressed", enabled ? "true" : "false");
      btn.title = tip;
      const lbl = btn.querySelector(".poe-spirit-toggle-label");
      if (lbl) lbl.textContent = label;
    });
    document.querySelectorAll(`[data-spirit-card="${idx}"]`).forEach(card => card.classList.toggle("is-disabled", !enabled));
    document.querySelectorAll(`[data-spirit-val="${idx}"]`).forEach(chip => {
      const orig = Number(chip.dataset.spiritOrig);
      const val = enabled ? (Number.isFinite(orig) ? orig : 0) : 0;
      chip.textContent = `${val} Spirit`;
      if (chip.hasAttribute("title")) chip.title = `reserves ${val} Spirit`;
    });
  }

  function refreshAllLabels() {
    document.querySelectorAll("[data-spirit-toggle-idx]").forEach(btn => {
      const idx = Number(btn.dataset.spiritToggleIdx);
      const enabled = btn.getAttribute("aria-pressed") === "true";
      btn.title = t(hasPending(idx) && inFlight ? "skillSpiritSyncing" : "skillSpiritToggleTip");
      const lbl = btn.querySelector(".poe-spirit-toggle-label");
      if (lbl) lbl.textContent = t(enabled ? "skillSpiritActive" : "skillSpiritInactive");
    });
  }

  function clearPendingState() {
    if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
    queuedMap.clear();
    inFlightMap.clear();
    generation += 1;
  }

  function rerenderViews() {
    try {
      if (typeof renderSkills === "function") renderSkills();
      if (window.POE2_OVERVIEW_STAGE && typeof window.POE2_OVERVIEW_STAGE.sync === "function") window.POE2_OVERVIEW_STAGE.sync();
    } catch (e) {}
  }

  function activePayloadContext() {
    const st = getState(), row = st && st.selectedRow, lab = getLabState();
    return {
      row, lab,
      pobCode: String((row && row.pobCode) || (lab && lab.pobCode) || "").trim(),
      calcRequest: (row && row.calcRequest) || (lab && lab.calcRequest) || null,
      ac: (row && row.activeConfig) || (lab && lab.activeConfig) || null,
      prevName: (row && row.characterName) ? String(row.characterName).trim() : "",
    };
  }

  function scheduleFlush() {
    if (flushTimer) clearTimeout(flushTimer);
    flushTimer = setTimeout(() => { flushTimer = null; flushToggles(); }, DEBOUNCE_MS);
  }

  async function flushToggles() {
    if (inFlight || queuedMap.size === 0) return;
    const ctx = activePayloadContext();
    if (!ctx.pobCode && !ctx.calcRequest) {
      queuedMap.clear(); rerenderViews();
      notifyError("Import or generate a build before toggling Spirit skills.");
      return;
    }
    if (!window.POE2_API || typeof window.POE2_API.togglePobSkills !== "function") {
      queuedMap.clear(); rerenderViews();
      notifyError("togglePobSkills API unavailable.");
      return;
    }

    const batch = Array.from(queuedMap.entries());
    queuedMap.clear(); inFlightMap.clear();
    for (const [idx, enabled] of batch) { inFlightMap.set(idx, enabled); applyDomState(idx, enabled, true); }

    const payload = { toggles: batch.map(([index, enabled]) => ({ index, enabled })) };
    if (ctx.pobCode) payload.pobCode = ctx.pobCode;
    else if (ctx.calcRequest) payload.calcRequest = ctx.calcRequest;
    if (ctx.ac && typeof ctx.ac === "object") {
      if (ctx.ac.config && typeof ctx.ac.config === "object") payload.config = ctx.ac.config;
      if (ctx.ac.enemyIsBoss != null) payload.enemyIsBoss = ctx.ac.enemyIsBoss;
      if (ctx.ac.enemyLevel != null) payload.enemyLevel = ctx.ac.enemyLevel;
      if (Array.isArray(ctx.ac.customMods)) payload.customMods = ctx.ac.customMods;
      if (ctx.ac.mainSkill) {
        const disabledOff = new Set(batch.filter(([, en]) => !en).map(([idx]) => idx));
        const norm = s => String(s || "").trim().toLowerCase();
        const acNorm = norm(ctx.ac.mainSkill);
        const groups = ctx.row && Array.isArray(ctx.row.skillGroups) ? ctx.row.skillGroups : [];
        const offMatch = disabledOff.has(Number(ctx.ac.mainSkill)) || groups.some((g, gi) =>
          disabledOff.has(groupIndexOf(g, gi))
          && (norm(g && g.name) === acNorm || norm(g && g.gems && g.gems[0] && g.gems[0].name) === acNorm));
        if (!offMatch) payload.mainSkill = ctx.ac.mainSkill;
      }
    }

    const myGen = generation;
    inFlight = true;
    try {
      const res = await window.POE2_API.togglePobSkills(payload);
      if (myGen !== generation) return;
      if (!res || !res.ok || !res.row) throw new Error((res && res.error) || "Calc returned no updated build row.");
      if (ctx.prevName && !res.row.characterName) res.row.characterName = ctx.prevName;
      const nextPob = String(res.pobCode || ctx.pobCode || res.row.pobCode || "").trim();
      for (const [idx] of batch) inFlightMap.delete(idx);
      if (window.POE2_IMPORTER && typeof window.POE2_IMPORTER.hydrateRow === "function") {
        internalHydrate = true;
        try {
          window.POE2_IMPORTER.hydrateRow(res.row, {
            pobCode: nextPob, label: ctx.prevName || undefined, forceLabel: !!ctx.prevName,
            inspector: res.inspector || null,
            calcsBreakdown: res.calcsBreakdown || res.row.calcsBreakdown || null,
            activeConfig: res.activeConfig || res.row.activeConfig || ctx.ac || null,
            keepTab: true,
          });
          if (typeof window.POE2_IMPORTER.updateRosterPob === "function" && ctx.pobCode && nextPob) {
            window.POE2_IMPORTER.updateRosterPob(ctx.pobCode, nextPob, res.row);
          }
        } finally { internalHydrate = false; }
        activeBuildKey = buildKeyFor(res.row, getLabState());
      }
      for (const [idx, val] of queuedMap.entries()) applyDomState(idx, val, false);
    } catch (err) {
      if (myGen !== generation) return;
      inFlightMap.clear(); queuedMap.clear(); rerenderViews();
      notifyError(`Spirit toggle failed: ${(err && err.message) || err}`);
    } finally {
      inFlight = false;
      if (myGen === generation && queuedMap.size > 0) flushToggles();
    }
  }

  function handleToggleClick(e) {
    const btn = e.target && e.target.closest ? e.target.closest("[data-spirit-toggle-idx]") : null;
    if (!btn) return;
    e.preventDefault(); e.stopPropagation();
    const idx = Number(btn.dataset.spiritToggleIdx);
    if (!Number.isInteger(idx) || idx < 1) return;
    const ctx = activePayloadContext();
    if (!ctx.pobCode && !ctx.calcRequest) {
      notifyError("Import or generate a build before toggling Spirit skills.");
      return;
    }
    const curKey = buildKeyFor(ctx.row, ctx.lab);
    if (activeBuildKey && curKey !== activeBuildKey) clearPendingState();
    activeBuildKey = curKey;
    const nextEnabled = btn.getAttribute("aria-pressed") !== "true";
    queuedMap.set(idx, nextEnabled);
    applyDomState(idx, nextEnabled, inFlight && inFlightMap.has(idx));
    scheduleFlush();
  }

  function handleBuildChange(e) {
    if (internalHydrate) return;
    const nextKey = buildKeyFor((e && e.detail && e.detail.row) || (getState() && getState().selectedRow), getLabState());
    if (activeBuildKey && nextKey !== activeBuildKey) clearPendingState();
    activeBuildKey = nextKey;
  }

  document.addEventListener("click", handleToggleClick, true);
  document.addEventListener("poe2:build-imported", handleBuildChange);
  document.addEventListener("poe2:result-change", handleBuildChange);
  document.addEventListener("poe2:lang-change", refreshAllLabels);

  window.POE2_SKILL_TOGGLE = { isSpiritGroup, renderToggleBtnHTML, getEffectiveEnabled, isPending };
})();
