"use strict";
/* PoE2 Phase 7B: Combat Config, Custom Modifiers & Calcs Breakdown UI. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const arr = v => Array.isArray(v) ? v : [];
  const num = (v, d = 0) => (v == null || !Number.isFinite(+v)) ? "—"
    : (+v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const numZ = (v, d = 0) => (!Number.isFinite(+v) || +v === 0) ? "—" : num(v, d);
  const pctTxt = v => (!Number.isFinite(+v) || +v === 0) ? "—" : `${+v >= 0 ? "+" : ""}${(+v).toFixed(1)}%`;
  const deltaTxt = (val, p) => {
    if (!Number.isFinite(+val)) return "—";
    const s = +val >= 0 ? "+" : "", ps = Number.isFinite(+p) ? `${+p >= 0 ? "+" : ""}${(+p).toFixed(1)}%` : "0.0%";
    return `${ps} (${s}${Math.round(+val).toLocaleString("en-US")})`;
  };

  const CUSTOM_RE = /^[A-Za-z0-9 +%.,:'"()/_-]+$/;
  const FORBID_RE = /[<>{};]/;
  const MAX_LINES = 20, MAX_LEN = 120;
  const DMG_COLS = [["all", "All Types"], ["Physical", "Physical"], ["Lightning", "Lightning"], ["Cold", "Cold"], ["Fire", "Fire"], ["Chaos", "Chaos"]];
  const BOSS_OPTS = [["None", "Standard / Mapping"], ["Boss", "Map Boss"], ["Pinnacle", "Pinnacle Boss"], ["Uber", "Uber Pinnacle"]];

  const CFG_GROUPS = [
    { id: "general", title: "General & Player State", fields: [
      ["conditionFullLife", "On Full Life"], ["conditionLowLife", "On Low Life"],
      ["conditionFullEnergyShield", "On Full Energy Shield"], ["conditionLowEnergyShield", "On Low Energy Shield"],
      ["conditionLeeching", "Leeching Life / Mana"], ["conditionUsingFlask", "Using a Flask"],
      ["buffOnslaught", "Onslaught"], ["buffArcaneSurge", "Arcane Surge"],
      ["conditionOnConsecratedGround", "On Consecrated Ground"],
    ]},
    { id: "charges", title: "Charges & Combat Stacks", fields: [
      ["usePowerCharges", "Use Power Charges", "overridePowerCharges", 0, 20],
      ["useFrenzyCharges", "Use Frenzy Charges", "overrideFrenzyCharges", 0, 20],
      ["useEnduranceCharges", "Use Endurance Charges", "overrideEnduranceCharges", 0, 20],
      ["multiplierRage", "Rage Stacks", null, 0, 100],
      ["conditionParriedRecently", "Parried Recently"], ["conditionGainedFrenzyChargeRecently", "Gained Frenzy Charge Recently"],
      ["conditionImpaledRecently", "Impaled Recently"],
      ["multiplierImpalesOnEnemy", "Impales on Enemy", null, 0, 50],
      ["multiplierBleedsOnEnemy", "Bleeds on Enemy", null, 0, 50],
    ]},
    { id: "enemy", title: "Enemy & Effective DPS", fields: [
      ["enemyDistance", "Enemy Distance (m)", null, 0, 150],
      ["conditionEnemyMoving", "Enemy Moving"], ["conditionEnemyFullLife", "Enemy Full Life"],
      ["conditionEnemyLowLife", "Enemy Low Life"], ["conditionEnemyFrozen", "Enemy Frozen"],
      ["conditionEnemyChilled", "Enemy Chilled"], ["conditionEnemyShocked", "Enemy Shocked"],
      ["conditionEnemyIgnited", "Enemy Ignited"], ["conditionEnemyPoisoned", "Enemy Poisoned"],
      ["conditionEnemyBleeding", "Enemy Bleeding"], ["conditionBleedAggravated", "Bleed Aggravated"],
      ["conditionEnemyArmourBroken", "Armour Broken"], ["conditionEnemyMaimed", "Maimed"],
      ["conditionEnemyHindered", "Hindered"], ["conditionEnemyIntimidated", "Intimidated"],
      ["conditionEnemyBlinded", "Blinded"], ["conditionEnemyDazed", "Dazed"],
      ["conditionEnemyElectrocuted", "Electrocuted"], ["conditionEnemyPinned", "Pinned"],
      ["conditionEnemyUnnerved", "Unnerved"], ["conditionEnemyCrushed", "Crushed"],
      ["conditionEnemyCoveredInAsh", "Covered in Ash"], ["conditionEnemyCoveredInFrost", "Covered in Frost"],
      ["conditionEnemyFireExposure", "Fire Exposure"], ["conditionEnemyColdExposure", "Cold Exposure"],
      ["conditionEnemyLightningExposure", "Lightning Exposure"],
      ["multiplierWitheredStackCount", "Withered Stacks", null, 0, 10],
    ]},
  ].map(g => ({ ...g, fields: g.fields.map(([k, l, pair, min, max]) =>
    ({ k, l, t: pair === null ? "int" : "bool", pair: pair || undefined, min, max })) }));

  const state = { enemyIsBoss: "Pinnacle", enemyLevel: 82, config: {}, customModsText: "", customError: "", mainSkill: "", autoApply: false, busy: false, error: "", lastEvalResp: null, lastSourceKey: "", highlightKey: "" };
  let seqId = 0, debounceTid = null, abortCtl = null;

  const getAppState = () => (typeof window.POE2_APP_STATE === "function" && window.POE2_APP_STATE()) || window.POE2_STATE || null;
  const getLabState = () => (window.POE2_LAB && typeof window.POE2_LAB.getState === "function") ? window.POE2_LAB.getState() : null;
  const getShowcase = () => window.POE2_SHOWCASE_V28 || null;

  function resolveBuildSource() {
    const app = getAppState();
    const lab = getLabState();
    const sc = getShowcase();
    const tab = window.POE2_SHELL ? window.POE2_SHELL.getView() : "";
    const row = app && app.selectedRow;
    if (lab && (lab.pobCode || lab.calcRequest) && (tab === "lab" || !row || (row.pobCode && lab.pobCode && lab.pobCode.trim() === String(row.pobCode).trim()))) {
      const sum = (lab.audit && lab.audit.summary) || {};
      const label = `Lv.${sum.level || 90} ${sum.mainSkillLabel || lab.sourceLabel || "Lab Build"} ${sum.ascendancyName || sum.className || ""}`.trim();
      const payload = lab.pobCode && lab.pobCode.trim() ? { pobCode: lab.pobCode.trim() } : { calcRequest: lab.calcRequest };
      return { kind: "lab", label, payload, key: `lab:${label}:${(lab.pobCode || "").slice(0, 24)}`, row: null, lab };
    }
    if (row) {
      const main = (app.resultResp && app.resultResp.input && app.resultResp.input.main) || (app.sel && app.sel.main) || (arr(row.skillGroups)[0] || {}).name || "Build";
      const asc = row.ascendancy || (app.sel && (app.sel.ascendancy || app.sel.class)) || "";
      const label = `Lv.${app.level || 90} ${main} ${asc}`.trim();
      const payload = row.calcRequest ? { calcRequest: row.calcRequest } : (row.pobCode ? { pobCode: row.pobCode } : null);
      return { kind: "finder", label, payload, key: `row:${row.rank || app.selectedIndex || 0}:${label}`, row, lab };
    }
    const scRow = sc && sc.resultResp && arr(sc.resultResp.results)[0];
    if (scRow) {
      const main = (sc.resultResp.input && sc.resultResp.input.main) || (arr(scRow.skillGroups)[0] || {}).name || "Fireball";
      const label = `Lv.${scRow.level || 90} ${main} ${scRow.ascendancy || "Stormweaver"}`.trim();
      const payload = scRow.calcRequest ? { calcRequest: scRow.calcRequest } : (sc.pobCode ? { pobCode: sc.pobCode } : null);
      return { kind: "showcase", label, payload, key: `showcase:${label}`, row: scRow, lab };
    }
    return { kind: "none", label: "No active build", payload: null, key: "none", row: null, lab: null };
  }

  function validateCustomMods(text) {
    const lines = String(text || "").split(/\r?\n/);
    const clean = [];
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      if (/[\x00-\x1f\x7f]/.test(ln)) return { ok: false, error: `Line ${i + 1}: control characters are not allowed.`, lines: [] };
      const t = ln.trim();
      if (!t) continue;
      if (t.length > MAX_LEN) return { ok: false, error: `Line ${i + 1}: exceeds ${MAX_LEN} characters.`, lines: [] };
      if (FORBID_RE.test(t)) return { ok: false, error: `Line ${i + 1}: forbidden character (< > { } ;).`, lines: [] };
      if (!CUSTOM_RE.test(t)) return { ok: false, error: `Line ${i + 1}: contains unsupported characters.`, lines: [] };
      clean.push(t);
    }
    if (clean.length > MAX_LINES) return { ok: false, error: `Maximum ${MAX_LINES} custom modifier lines allowed.`, lines: [] };
    return { ok: true, error: "", lines: clean };
  }

  function buildPatch() {
    const v = validateCustomMods(state.customModsText);
    if (!v.ok) { state.customError = v.error; return { error: v.error, patch: null }; }
    state.customError = "";
    const cfg = {};
    for (const [k, val] of Object.entries(state.config)) {
      if (val === true || (Number.isInteger(val) && val > 0)) cfg[k] = val;
    }
    const patch = { enemyIsBoss: state.enemyIsBoss, enemyLevel: Math.max(1, Math.min(85, Math.round(+state.enemyLevel || 82))) };
    if (Object.keys(cfg).length) patch.config = cfg;
    if (v.lines.length) patch.customMods = v.lines;
    if (state.mainSkill) patch.mainSkill = state.mainSkill;
    return { error: "", patch };
  }
  const clearDebounce = () => { if (debounceTid) { clearTimeout(debounceTid); debounceTid = null; } };
  const scheduleEval = () => { clearDebounce(); if (state.autoApply) debounceTid = setTimeout(() => { debounceTid = null; runEval(false); }, 600); };

  async function runEval(emptyPatchOnly) {
    clearDebounce();
    const src = resolveBuildSource();
    if (!src.payload) {
      state.error = "No active build payload available yet. Select a build or paste a PoB2 code in Lab.";
      renderConfig(); renderCalcs();
      return null;
    }
    let patch = {};
    if (!emptyPatchOnly) {
      const built = buildPatch();
      if (built.error) { renderConfig(); return null; }
      patch = built.patch || {};
    }
    if (!window.POE2_API || typeof window.POE2_API.evalPobConfig !== "function") {
      state.error = "POE2_API.evalPobConfig is unavailable.";
      renderConfig(); renderCalcs();
      return null;
    }
    if (abortCtl) { try { abortCtl.abort(); } catch (e) {} }
    abortCtl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const mySeq = ++seqId;
    state.busy = true;
    state.error = "";
    renderConfig();
    if (emptyPatchOnly) renderCalcs();
    try {
      const resp = await window.POE2_API.evalPobConfig(
        { ...src.payload, configPatch: patch },
        abortCtl ? { signal: abortCtl.signal } : undefined
      );
      if (mySeq !== seqId) return null;
      state.busy = false;
      state.lastEvalResp = resp;
      state.lastSourceKey = src.key;
      renderConfig();
      renderCalcs();
      document.dispatchEvent(new CustomEvent("poe2:config-eval", { detail: resp }));
      return resp;
    } catch (err) {
      if (mySeq !== seqId || (err && err.name === "AbortError")) return null;
      state.busy = false;
      state.error = (err && err.message) || "Failed to evaluate config.";
      renderConfig();
      renderCalcs();
      return null;
    }
  }

  function resetDefaults() {
    clearDebounce();
    state.enemyIsBoss = "Pinnacle";
    state.enemyLevel = 82;
    state.config = {};
    state.customModsText = "";
    state.customError = "";
    state.mainSkill = "";
    state.error = "";
    renderConfig();
    if (state.autoApply) scheduleEval();
  }

  function renderDeltaStrip() {
    if (state.busy) return `<span class="wb-cfg-delta-pill is-busy">Evaluating via LuaJIT…</span>`;
    const r = state.lastEvalResp;
    if (r && r.deltas) {
      const d = r.deltas, dpsCls = +d.fullDPS >= 0 ? "is-pos" : "is-neg", ehpCls = +d.totalEHP >= 0 ? "is-pos" : "is-neg";
      return `<span class="wb-cfg-delta-pill ${dpsCls}">&Delta; Full DPS: ${esc(deltaTxt(d.fullDPS, d.fullDPSPct))}</span>
        <span class="wb-cfg-delta-pill ${ehpCls}">&Delta; EHP: ${esc(deltaTxt(d.totalEHP, d.totalEHPPct))}</span>
        <span class="wb-cfg-delta-pill is-meta">LuaJIT ${esc(Math.round(+r.elapsedMs || 0))}ms</span>`;
    }
    return `<span class="wb-cfg-delta-pill is-meta">Baseline PoB v0.28 Config</span>`;
  }

  function renderFieldHTML(f) {
    const hl = state.highlightKey === f.k || (f.pair && state.highlightKey === f.pair) ? " is-hl" : "";
    if (f.pair) {
      const chk = !!state.config[f.k];
      const numVal = state.config[f.pair] != null ? state.config[f.pair] : "";
      return `<div class="wb-cfg-row${hl}" data-cfg-row="${esc(f.k)}">
        <label class="wb-cfg-check"><input type="checkbox" data-cfg-bool="${esc(f.k)}" ${chk ? "checked" : ""}><span>${esc(f.l)}</span></label>
        <input type="number" class="wb-cfg-num" data-cfg-int="${esc(f.pair)}" data-min="${f.min}" data-max="${f.max}" min="${f.min}" max="${f.max}" value="${esc(numVal)}" placeholder="Auto" aria-label="${esc(f.l)} override">
      </div>`;
    }
    if (f.t === "int") {
      const val = state.config[f.k] != null ? state.config[f.k] : 0;
      return `<div class="wb-cfg-row${hl}" data-cfg-row="${esc(f.k)}">
        <label class="wb-cfg-label" for="cfg_${esc(f.k)}">${esc(f.l)}</label>
        <input id="cfg_${esc(f.k)}" type="number" class="wb-cfg-num" data-cfg-int="${esc(f.k)}" data-min="${f.min}" data-max="${f.max}" min="${f.min}" max="${f.max}" value="${esc(val)}">
      </div>`;
    }
    return `<label class="wb-cfg-check wb-cfg-row${hl}" data-cfg-row="${esc(f.k)}"><input type="checkbox" data-cfg-bool="${esc(f.k)}" ${state.config[f.k] ? "checked" : ""}><span>${esc(f.l)}</span></label>`;
  }

  function renderConfig() {
    const host = document.getElementById("view-config");
    if (!host) return;
    const src = resolveBuildSource();
    const groupsHTML = CFG_GROUPS.map(g => {
      const topExtra = g.id === "general" ? `
        <div class="wb-cfg-row${state.highlightKey === "enemyIsBoss" ? " is-hl" : ""}" data-cfg-row="enemyIsBoss">
          <label class="wb-cfg-label" for="wbEnemyBoss">Enemy Boss Tier</label>
          <select id="wbEnemyBoss" class="wb-cfg-select">
            ${BOSS_OPTS.map(([v, lbl]) => `<option value="${esc(v)}" ${state.enemyIsBoss === v ? "selected" : ""}>${esc(lbl)}</option>`).join("")}
          </select>
        </div>
        <div class="wb-cfg-row${state.highlightKey === "enemyLevel" ? " is-hl" : ""}" data-cfg-row="enemyLevel">
          <label class="wb-cfg-label" for="wbEnemyLevel">Enemy Level (1–85)</label>
          <input id="wbEnemyLevel" type="number" class="wb-cfg-num" min="1" max="85" value="${esc(state.enemyLevel)}">
        </div>` : "";
      return `<section class="wb-pob-card wb-cfg-section" aria-label="${esc(g.title)}">
        <h3 class="wb-cfg-card-title">${esc(g.title)}</h3>
        <div class="wb-cfg-grid">${topExtra}${g.fields.map(renderFieldHTML).join("")}</div>
      </section>`;
    }).join("");

    host.innerHTML = `<div class="wb-cfg-header">
        <div class="wb-cfg-head-left">
          <div class="wb-cfg-context">Active Build: <strong>${esc(src.label)}</strong></div>
          <div class="wb-cfg-delta-strip">${renderDeltaStrip()}</div>
        </div>
        <div class="wb-cfg-head-actions">
          <label class="wb-cfg-check wb-cfg-auto"><input type="checkbox" id="wbCfgAutoApply" ${state.autoApply ? "checked" : ""}><span>Auto-apply (600ms)</span></label>
          <button type="button" id="wbCfgResetBtn">Reset Defaults</button>
          <button type="button" id="wbCfgApplyBtn" class="wb-btn-primary" ${state.busy || !src.payload ? "disabled" : ""}>${state.busy ? "Calculating…" : "Apply & Recalculate"}</button>
        </div>
      </div>
      ${state.error ? `<div class="wb-cfg-error" role="alert">${esc(state.error)}</div>` : ""}
      <div class="wb-cfg-sections">${groupsHTML}
        <section class="wb-pob-card wb-cfg-section${state.highlightKey === "customMods" ? " is-hl" : ""}" data-cfg-row="customMods" aria-label="Custom Modifiers">
          <h3 class="wb-cfg-card-title">Custom Modifiers <span class="note">PoB Custom Config · max 20 lines, 120 chars/line</span></h3>
          <textarea id="wbCustomModsInput" class="wb-cfg-textarea" rows="4" placeholder="e.g. 20% more Spell Damage&#10;+15% to Critical Hit Chance">${esc(state.customModsText)}</textarea>
          ${state.customError ? `<div class="wb-cfg-validation" role="alert">${esc(state.customError)}</div>` : `<div class="note">Allowed characters: letters, numbers, spaces, and <code>+%.,:'"()/_-</code>.</div>`}
        </section>
      </div>`;
    wireConfigEvents(host);
  }

  function wireConfigEvents(host) {
    const boss = host.querySelector("#wbEnemyBoss"), lvl = host.querySelector("#wbEnemyLevel");
    const auto = host.querySelector("#wbCfgAutoApply"), rst = host.querySelector("#wbCfgResetBtn");
    const apply = host.querySelector("#wbCfgApplyBtn"), mods = host.querySelector("#wbCustomModsInput");
    if (boss) boss.onchange = () => { state.enemyIsBoss = boss.value; scheduleEval(); };
    if (lvl) lvl.oninput = () => {
      const n = Math.max(1, Math.min(85, Math.round(+lvl.value || 82)));
      state.enemyLevel = n; scheduleEval();
    };
    if (auto) auto.onchange = () => { state.autoApply = !!auto.checked; if (!state.autoApply) clearDebounce(); };
    if (rst) rst.onclick = resetDefaults;
    if (apply) apply.onclick = () => runEval(false);
    host.querySelectorAll("[data-cfg-bool]").forEach(el => {
      el.onchange = () => { state.config[el.dataset.cfgBool] = !!el.checked; scheduleEval(); };
    });
    host.querySelectorAll("[data-cfg-int]").forEach(el => {
      el.oninput = () => {
        const k = el.dataset.cfgInt, lo = +el.dataset.min || 0, hi = +el.dataset.max || 100;
        if (el.value === "") delete state.config[k];
        else state.config[k] = Math.max(lo, Math.min(hi, Math.round(+el.value || 0)));
        scheduleEval();
      };
    });
    if (mods) mods.oninput = () => {
      state.customModsText = mods.value;
      const v = validateCustomMods(mods.value);
      state.customError = v.error;
      const msg = host.querySelector(".wb-cfg-validation");
      if (v.error && msg) msg.textContent = v.error;
      else if (v.error) renderConfig();
      else if (msg) msg.remove();
      if (v.ok) scheduleEval();
    };
  }

  function synthBreakdownFromRow(row, srcLabel) {
    if (!row) return null;
    const def = row.defence || {}, mh = row.maxHit || def.maxHit || row.maximumHitTaken || {};
    const res = arr(row.resists), sp = row.spirit || {};
    const main = (arr(row.skillGroups)[0] || {}).name || srcLabel || "Main Skill";
    const full = +row.fullDPS || 0, skillDps = +row.mainSkillDPS || +row.totalDPS || full;
    const mkZ = () => ({ min: 0, max: 0, baseMin: 0, baseMax: 0, incPct: 0, morePct: 0, effMult: 1, hitAvg: 0, dps: 0, dotDps: 0, conversionPct: 0 });
    const dm = { all: { ...mkZ(), hitAvg: +row.averageHit || 0, dps: skillDps, dotDps: +row.dotDPS || 0, conversionPct: full > 0 ? 100 : 0 } };
    DMG_COLS.slice(1).forEach(([k]) => { dm[k] = mkZ(); });
    const mkR = (c) => ({ current: c, cap: 75, uncapped: null, overcap: null });
    return {
      isFallback: true,
      skillMeta: { activeSkillName: main, activeGroupIndex: 1, weaponSet: 1, castRate: row.speed ?? row.castRate ?? null,
        hitChance: row.hitChance ?? null, critChance: row.critChance ?? null, critMultiplier: row.critMultiplier ?? null,
        manaCost: row.manaCost ?? null, manaCostPerSec: row.manaCostPerSec ?? null, skillDPS: skillDps, fullDPS: full, dotDPS: row.dotDPS ?? null, averageHit: row.averageHit ?? null },
      skillGroups: arr(row.skillGroups).map((g, i) => ({ index: i + 1, label: g.name || g.label || `Group ${i + 1}`, dps: g.dps || 0 })),
      damageMatrix: dm,
      resources: {
        life: { total: row.life ?? def.life, unreserved: row.life ?? def.life, flat: null, incPct: null, morePct: null, regen: row.lifeRegen ?? null, leechRate: null },
        energyShield: { total: row.energyShield ?? def.energyShield, flat: null, incPct: null, morePct: null, recharge: row.esRecharge ?? null },
        mana: { total: row.mana, unreserved: row.manaUnreserved ?? row.mana, flat: null, incPct: null, regen: row.manaRegen ?? null },
        spirit: { total: sp.total, reserved: sp.reserved, unreserved: sp.unreserved },
      },
      defences: {
        armour: { total: def.armour ?? row.armour, physReductionEst: def.physReduction ?? null },
        evasion: { total: def.evasion ?? row.evasion, evadeChance: def.evadeChance ?? null },
        block: { attackPct: def.blockChance ?? null, spellPct: def.spellBlockChance ?? null, deflectPct: def.deflectChance ?? null },
        resists: { fire: mkR(res[0]), cold: mkR(res[1]), lightning: mkR(res[2]), chaos: mkR(res[3]) },
        maxHit: { physical: row.physMaxHit ?? mh.physical ?? mh.phys, fire: mh.fire, cold: mh.cold, lightning: mh.lightning, elemental: row.eleMaxHit ?? mh.elemental ?? mh.ele, chaos: row.chaosMaxHit ?? mh.chaos },
        ehp: { total: row.totalEHP },
      },
    };
  }

  function resolveBreakdown() {
    const src = resolveBuildSource();
    const sc = getShowcase();
    if (state.lastEvalResp && state.lastEvalResp.calcsBreakdown && state.lastSourceKey === src.key)
      return { bd: state.lastEvalResp.calcsBreakdown, origin: "LuaJIT Live Eval", src };
    if (src.lab && src.lab.audit && src.lab.audit.calcsBreakdown && src.kind === "lab")
      return { bd: src.lab.audit.calcsBreakdown, origin: "PoB Doctor Audit", src };
    if (src.row && src.row.calcsBreakdown)
      return { bd: src.row.calcsBreakdown, origin: src.row.isImported ? "Imported PoB2 Eval" : "PoB v0.28 Calcs", src };
    if (sc && sc.calcsBreakdown && (src.kind === "showcase" || (src.row && +src.row.rank === 1 && sc.resultResp && src.row.label === (arr(sc.resultResp.results)[0] || {}).label)))
      return { bd: sc.calcsBreakdown, origin: "PoB v0.28 Showcase", src };
    if (src.row) return { bd: synthBreakdownFromRow(src.row, src.label), origin: "Candidate Summary (Fallback)", src };
    return { bd: null, origin: "", src };
  }

  function renderMatrixTable(dm) {
    const rows = [
      ["Base Min–Max", r => (r.baseMin || r.baseMax) ? `${num(r.baseMin)}–${num(r.baseMax)}` : "—"],
      ["Total Hit Min–Max", r => (r.min || r.max) ? `${num(r.min)}–${num(r.max)}` : "—"],
      ["Increased %", r => pctTxt(r.incPct)], ["More %", r => pctTxt(r.morePct)],
      ["Effective DPS Mult", r => (r.hitAvg > 0 || r.dps > 0) && Number.isFinite(+r.effMult) ? `${(+r.effMult).toFixed(2)}×` : "—"],
      ["Average Hit", r => numZ(r.hitAvg)], ["Hit / Skill DPS", r => numZ(r.dps)],
      ["DoT DPS", r => numZ(r.dotDps)], ["Conversion %", r => r.conversionPct > 0 ? `${(+r.conversionPct).toFixed(1)}%` : "—"],
    ];
    return `<div class="wb-calcs-scroll"><table class="wb-calcs-table"><thead><tr><th>Metric</th>${DMG_COLS.map(([k, l]) => `<th class="num wb-col-${k.toLowerCase()}">${esc(l)}</th>`).join("")}</tr></thead><tbody>${rows.map(([lbl, fn]) => `<tr><th scope="row">${esc(lbl)}</th>${DMG_COLS.map(([k]) => `<td class="num wb-col-${k.toLowerCase()}">${esc(fn(dm[k] || {}))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }

  function renderResRows(res) {
    const items = [
      ["Life", res.life, "is-life", r => `Regen ${numZ(r.regen, 1)}/s · Leech ${numZ(r.leechRate, 1)}/s`],
      ["Energy Shield", res.energyShield, "is-es", r => `Recharge ${numZ(r.recharge, 1)}/s`],
      ["Mana", res.mana, "is-mana", r => `Regen ${numZ(r.regen, 1)}/s`],
      ["Spirit", res.spirit, "is-spirit", r => r.reserved != null ? `Reserved ${num(r.reserved)}` : "—"],
    ];
    return items.map(([lbl, r, cls, recFn]) => {
      const o = r || {};
      return `<tr><th scope="row"><span class="wb-calcs-dot ${cls}"></span>${esc(lbl)}</th>
        <td class="num">${numZ(o.flat)}</td><td class="num">${pctTxt(o.incPct)}</td><td class="num">${pctTxt(o.morePct)}</td>
        <td class="num"><strong>${num(o.total)}</strong></td><td class="num">${o.unreserved != null ? num(o.unreserved) : "—"}</td>
        <td class="wb-calcs-rec">${esc(recFn(o))}</td></tr>`;
    }).join("");
  }

  function renderDefBlock(def) {
    const res = def.resists || {}, mh = def.maxHit || {}, blk = def.block || {}, arm = def.armour || {}, ev = def.evasion || {};
    const resRow = (lbl, o, cls) => {
      const x = o || {};
      return `<tr><th scope="row" class="${cls}">${esc(lbl)}</th><td class="num"><strong>${x.current != null ? `${Math.round(+x.current)}%` : "—"}</strong></td><td class="num">${x.cap != null ? `${Math.round(+x.cap)}%` : "75%"}</td><td class="num">${x.uncapped != null ? `${Math.round(+x.uncapped)}%` : "—"}</td><td class="num">${x.overcap != null ? `${+x.overcap >= 0 ? "+" : ""}${Math.round(+x.overcap)}%` : "—"}</td></tr>`;
    };
    return `<div class="wb-calcs-def-grid">
      <table class="wb-calcs-table is-compact"><thead><tr><th>Resist</th><th class="num">Cur</th><th class="num">Cap</th><th class="num">Uncapped</th><th class="num">Overcap</th></tr></thead>
      <tbody>${resRow("Fire", res.fire, "wb-el-fire")}${resRow("Cold", res.cold, "wb-el-cold")}${resRow("Lightning", res.lightning, "wb-el-lightning")}${resRow("Chaos", res.chaos, "wb-el-chaos")}</tbody></table>
      <div class="wb-calcs-kv">
        <div><span>Armour</span><b class="num">${num(arm.total)}${arm.physReductionEst != null ? ` (${(+arm.physReductionEst).toFixed(1)}%)` : ""}</b></div>
        <div><span>Evasion</span><b class="num">${num(ev.total)}${ev.evadeChance != null ? ` (${(+ev.evadeChance).toFixed(1)}%)` : ""}</b></div>
        <div><span>Block (Atk / Spl / Def)</span><b class="num">${blk.attackPct != null ? Math.round(+blk.attackPct) : "—"}% / ${blk.spellPct != null ? Math.round(+blk.spellPct) : "—"}% / ${blk.deflectPct != null ? Math.round(+blk.deflectPct) : "—"}%</b></div>
        <div><span>Max Hit Phys</span><b class="num">${num(mh.physical)}</b></div>
        <div><span>Max Hit Fire / Cold / Light</span><b class="num">${num(mh.fire)} / ${num(mh.cold)} / ${num(mh.lightning)}</b></div>
        <div><span>Max Hit Chaos</span><b class="num">${num(mh.chaos)}</b></div>
        <div class="is-total"><span>Total Effective HP</span><b class="num">${num((def.ehp || {}).total)}</b></div>
      </div>
    </div>`;
  }

  function renderCalcs() {
    const host = document.getElementById("view-calcs");
    if (!host) return;
    const { bd, origin, src } = resolveBreakdown();
    if (!bd) {
      host.innerHTML = `<div class="wb-pob-card"><p class="note">Select a build candidate or import a PoB2 code in PoB Doctor Lab to inspect full calculation breakdowns.</p></div>`;
      return;
    }
    const sm = bd.skillMeta || {}, groups = arr(bd.skillGroups);
    const pills = [
      ["Cast / Attack Rate", sm.castRate != null ? `${(+sm.castRate).toFixed(2)}/s` : "—"],
      ["Hit Chance", sm.hitChance != null ? `${(+sm.hitChance).toFixed(1)}%` : "—"],
      ["Crit Chance", sm.critChance != null ? `${(+sm.critChance).toFixed(1)}%` : "—"],
      ["Crit Multiplier", sm.critMultiplier != null ? `${(+sm.critMultiplier).toFixed(0)}%` : "—"],
      ["Mana Cost", sm.manaCost != null ? num(sm.manaCost, 1) : "—"], ["Mana Cost / s", sm.manaCostPerSec != null ? num(sm.manaCostPerSec, 1) : "—"],
      ["Average Hit", num(sm.averageHit)], ["Skill DPS", num(sm.skillDPS)], ["DoT DPS", numZ(sm.dotDPS)], ["Full DPS", num(sm.fullDPS)],
    ];
    const skillSel = groups.length > 1
      ? `<select id="wbCalcsSkillSel" class="wb-cfg-select" aria-label="Active Skill">${groups.map(g => `<option value="${esc(g.label || g.activeSkill || "")}" ${(g.label === sm.activeSkillName || g.activeSkill === sm.activeSkillName) ? "selected" : ""}>${esc(g.label || g.activeSkill || `Group ${g.index}`)}</option>`).join("")}</select>`
      : `<span class="wb-calcs-skill-pill">${esc(sm.activeSkillName || "Active Skill")}</span>`;

    host.innerHTML = `<div class="wb-pob-card wb-calcs-hero">
        <div class="wb-calcs-head">
          <div class="wb-calcs-title-wrap">${skillSel}<span class="wb-cfg-delta-pill is-meta">${esc(origin)}</span></div>
          ${bd.isFallback || !state.lastEvalResp ? `<button type="button" id="wbCalcsFetchBtn" class="wb-btn-primary" ${state.busy || !src.payload ? "disabled" : ""}>${state.busy ? "Fetching…" : "Fetch Full LuaJIT Breakdown"}</button>` : ""}
        </div>
        <div class="wb-calcs-strip">${pills.map(([k, v]) => `<div class="wb-calcs-stat"><span>${esc(k)}</span><b class="num">${esc(v)}</b></div>`).join("")}</div>
      </div>
      <section class="wb-pob-card" aria-label="Offence Breakdown Matrix">
        <h3 class="wb-cfg-card-title">Offence Breakdown Matrix <span class="note">6 damage columns · tabular values</span></h3>
        ${renderMatrixTable(bd.damageMatrix || {})}
      </section>
      <div class="wb-calcs-bottom-grid">
        <section class="wb-pob-card" aria-label="Resources and Recovery">
          <h3 class="wb-cfg-card-title">Resources &amp; Recovery</h3>
          <div class="wb-calcs-scroll"><table class="wb-calcs-table is-compact">
            <thead><tr><th>Pool</th><th class="num">Flat</th><th class="num">Inc %</th><th class="num">More %</th><th class="num">Total</th><th class="num">Unres.</th><th>Recovery</th></tr></thead>
            <tbody>${renderResRows(bd.resources || {})}</tbody>
          </table></div>
        </section>
        <section class="wb-pob-card" aria-label="Defences and Mitigation">
          <h3 class="wb-cfg-card-title">Defences &amp; Mitigation</h3>
          ${renderDefBlock(bd.defences || {})}
        </section>
      </div>`;

    const fetchBtn = host.querySelector("#wbCalcsFetchBtn");
    if (fetchBtn) fetchBtn.onclick = () => runEval(true);
    const sel = host.querySelector("#wbCalcsSkillSel");
    if (sel) sel.onchange = () => { state.mainSkill = sel.value; runEval(false); };
  }

  function focusConfigKey(key) {
    state.highlightKey = key || "";
    if (window.POE2_SHELL) window.POE2_SHELL.showView("config", true);
    renderConfig();
    setTimeout(() => {
      const host = document.getElementById("view-config");
      const escKey = (typeof CSS !== "undefined" && typeof CSS.escape === "function") ? CSS.escape(String(key)) : String(key).replace(/["\\]/g, "\\$&");
      const target = host && host.querySelector(`[data-cfg-row="${escKey}"]`);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        const inp = target.querySelector("input, select, textarea");
        if (inp) inp.focus({ preventScroll: true });
      }
      setTimeout(() => { if (state.highlightKey === key) { state.highlightKey = ""; target && target.classList.remove("is-hl"); } }, 1800);
    }, 50);
  }

  function getConfigCatalog() {
    const out = [
      { key: "enemyIsBoss", label: "Enemy Boss Tier (Standard / Boss / Pinnacle / Uber)", group: "General" },
      { key: "enemyLevel", label: "Enemy Level (1–85)", group: "General" },
      { key: "customMods", label: "Custom Modifiers (PoB Custom Config)", group: "Custom" },
    ];
    for (const g of CFG_GROUPS) {
      for (const f of g.fields) out.push({ key: f.k, label: f.l, group: g.title });
    }
    return out;
  }

  function init() {
    renderConfig();
    renderCalcs();
    document.addEventListener("poe2:tab-change", e => {
      const t = e && e.detail && e.detail.tab;
      if (t === "config") renderConfig();
      if (t === "calcs") renderCalcs();
    });
    document.addEventListener("poe2:result-change", () => { renderConfig(); renderCalcs(); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  const api = { renderConfig, renderCalcs, applyNow: () => runEval(false), resetDefaults, focusConfigKey, getConfigCatalog, resolveBuildSource, validateCustomMods, getState: () => state };
  if (typeof window !== "undefined") window.POE2_CONFIG_CALCS = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
