"use strict";
/* 3-Column Solved-Exile Workbench Orchestrator (Phase 7A).
   Handles 0ms showcase hydration, flat borderless Left Telemetry Rail,
   Topbar Build Trigger & Candidate Strip, Overview Lens, poe2:config-eval
   recalculation sync, and Right Contextual Rail (Inspector / Check / History). */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = v => (v === null || v === undefined || !Number.isFinite(+v)) ? "—" : Math.round(+v).toLocaleString();
  const dec = (v, d = 2) => (v === null || v === undefined || !Number.isFinite(+v)) ? "—" : Number(v).toFixed(d);
  const pct = v => Number.isFinite(+v) ? `${+v >= 0 ? "+" : ""}${(+v).toFixed(1)}%` : "—";
  const arr = v => Array.isArray(v) ? v : [];
  const getState = () => (typeof window !== "undefined" && ((typeof window.POE2_APP_STATE === "function" && window.POE2_APP_STATE()) || window.POE2_STATE || window.state)) || (typeof state !== "undefined" ? state : null);

  let railTab = "inspector";
  let quickCheckState = { slot: "Auto-Detect", text: "", busy: false, error: "", result: null };
  let syncQueued = false;
  let latestConfigEval = null;
  let lastResultRow = null;
  let activeSkillOverride = null;
  let customInspectorActive = false;
  let showcaseAttempted = false;

  function setRailTab(tab, openDrawer) {
    railTab = ["inspector", "check", "history"].includes(tab) ? tab : "inspector";
    document.querySelectorAll("[data-wb-rail-tab]").forEach(b => {
      b.setAttribute("aria-selected", String(b.dataset.wbRailTab === railTab));
    });
    document.querySelectorAll("[data-wb-rail-pane]").forEach(p => {
      p.hidden = p.dataset.wbRailPane !== railTab;
    });
    if (openDrawer) {
      const rail = document.getElementById("wbRightRail");
      if (rail && window.innerWidth < 1120) rail.classList.add("is-open");
    }
  }

  function inspectHtml(html) {
    customInspectorActive = true;
    const labHost = document.getElementById("wbLabInspector");
    if (labHost) labHost.hidden = true;
    const ic = document.getElementById("itemcard");
    if (ic) {
      ic.hidden = false;
      ic.innerHTML = String(html || "");
    }
    setRailTab("inspector", true);
  }

  function syncThemeButtons() {
    const t = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    document.querySelectorAll("[data-wb-theme]").forEach(b => {
      b.setAttribute("aria-pressed", String(b.dataset.wbTheme === t));
    });
  }

  function applyRowInMemory(st, resp, idx) {
    const rows = (resp && arr(resp.results)) || [];
    if (!rows.length) return;
    const safeIdx = Math.max(0, Math.min(rows.length - 1, idx | 0));
    const row = rows[safeIdx];
    st.resultResp = resp;
    st.selectedIndex = safeIdx;
    st.selectedRow = row;
    st.topItems = row.items || [];
    st.topGearSet = row.gearSet || null;
    st.topGroups = row.skillGroups || null;
    st.topSpirit = row.spirit || null;
    st.topJewels = row.jewels || null;
    st.topSkillDPS = row.skillDPS || null;
    st.emptySlots = row.emptySlots || null;
    st.synergyRows = rows.concat(resp.excluded || []);
    if (resp.input) {
      if (st.sel) {
        if (resp.input.cls) st.sel.class = resp.input.cls;
        if (resp.input.asc) st.sel.ascendancy = resp.input.asc;
        if (resp.input.main) st.sel.main = resp.input.main;
      }
      if (resp.input.level) st.level = resp.input.level;
    }
    latestConfigEval = null;
    activeSkillOverride = null;
    customInspectorActive = false;
    try {
      if (typeof renderDoll === "function") renderDoll();
      if (typeof renderStats === "function") renderStats();
      if (typeof renderSkills === "function") renderSkills();
      if (typeof renderTree === "function") renderTree();
      if (typeof renderResultSheet === "function") renderResultSheet();
      else document.dispatchEvent(new CustomEvent("poe2:result-change", { detail: { row, resp, selectedIndex: safeIdx } }));
    } catch (e) {
      document.dispatchEvent(new CustomEvent("poe2:result-change", { detail: { row, resp, selectedIndex: safeIdx } }));
    }
    scheduleSync();
  }

  function hydrateShowcaseIfNeeded() {
    if (showcaseAttempted) return;
    showcaseAttempted = true;
    const sc = window.POE2_SHOWCASE_V28;
    const st = getState();
    const h = (typeof location !== "undefined" && location.hash) || "";
    if (!sc || !sc.resultResp || !arr(sc.resultResp.results).length) return;
    if (!st || st.resultResp || st.selectedRow) return;
    if (document.getElementById("generateProgress") || h.startsWith("#s=")) return;
    applyRowInMemory(st, sc.resultResp, 0);
  }

  function syncTopbar() {
    const st = getState();
    const lab = window.POE2_LAB && window.POE2_LAB.getState ? window.POE2_LAB.getState() : null;
    const trig = document.getElementById("wbBuildTrigger");
    if (trig) {
      const row = st && st.selectedRow, labSum = lab && lab.audit && lab.audit.summary;
      const curTab = window.POE2_SHELL ? window.POE2_SHELL.getView() : "overview";
      let label = "Configure Build Finder";
      if (curTab === "lab" && labSum) label = `Lv.${labSum.level || 90} ${labSum.ascendancyName || labSum.className || "Lab"} · ${labSum.mainSkillLabel || "PoB Audit"}`;
      else if (row && st && row.isImported) {
        const cn = String(row.characterName || "").trim();
        const lv = row.level || st.level || 90;
        if (cn) label = /^lv\./i.test(cn) ? cn : `${cn} · Lv.${lv}`;
        else label = `Lv.${lv} ${row.ascendancy || row.className || "Imported"} · ${row.mainSkill || (arr(row.skillGroups)[0] || {}).name || "PoB2"}`.replace(/\s+/g, " ").trim();
      }
      else if (row && st) label = `Lv.${st.level || 90} ${(st.sel && (st.sel.ascendancy || st.sel.class)) || row.ascendancy || ""} · ${(st.sel && st.sel.main) || (arr(row.skillGroups)[0] || {}).name || "Build"}`.replace(/\s+/g, " ").trim();
      else if (st && st.sel && (st.sel.class || st.sel.main)) label = `Lv.${st.level || 90} ${[st.sel.class, st.sel.ascendancy, st.sel.main].filter(Boolean).join(" · ")}`;
      trig.textContent = label;
      trig.title = label;
    }
    const strip = document.getElementById("wbCandidateStrip");
    if (strip) {
      const rows = (st && st.resultResp && arr(st.resultResp.results)) || [];
      strip.hidden = !rows.length;
      strip.innerHTML = rows.length ? rows.slice(0, 6).map((r, i) => `<button type="button" class="wb-cand-chip" data-wb-cand="${i}" aria-pressed="${i === (st ? (st.selectedIndex || 0) : 0)}" title="${esc(r.label || "")}">#${esc(r.rank ?? (i + 1))} <span>${num(r.fullDPS)}</span></button>`).join("") : "";
    }
    const fxSrc = document.getElementById("leagueFxHint"), fxDst = document.getElementById("wbFxMirror");
    if (fxSrc && fxDst) {
      fxDst.textContent = fxSrc.textContent || "";
      fxDst.classList.toggle("stale", fxSrc.classList.contains("stale"));
      fxDst.hidden = !fxSrc.textContent.trim();
    }
  }

  function extractTelemetry() {
    const curTab = window.POE2_SHELL ? window.POE2_SHELL.getView() : "overview";
    const lab = window.POE2_LAB && window.POE2_LAB.getState ? window.POE2_LAB.getState() : null;
    const st = getState();
    const sc = window.POE2_SHOWCASE_V28 || null;
    const useEval = latestConfigEval && latestConfigEval.summary && curTab !== "lab";

    if ((curTab === "lab" || !(st && st.selectedRow)) && lab && lab.audit) {
      const a = lab.audit, sum = a.summary || {}, ins = a.inspector || {};
      const lsm = (a.calcsBreakdown && a.calcsBreakdown.skillMeta) || {};
      const def = ins.defenceDetails || {}, res = ins.overcapResists || {}, attr = ins.attributes || {};
      const sp = ins.spirit || {}, mana = ins.mana || {};
      const resArr = [res.fire, res.cold, res.lightning, res.chaos].map(x => x && Number.isFinite(+x.current) ? Math.round(+x.current) : null);
      const overArr = [res.fire, res.cold, res.lightning, res.chaos].map(x => x && Number.isFinite(+x.overcap) ? Math.round(+x.overcap) : null);
      return {
        source: "PoB Doctor", configApplied: false,
        mainSkill: sum.mainSkillLabel || "Imported Skill", skillOptions: [],
        mainDps: sum.fullDPS, fullDps: sum.fullDPS, weaponSet: lsm.weaponSet || 1,
        life: def.life, lifeMax: def.life, es: def.energyShield, esMax: def.energyShield,
        manaCur: mana.unreserved, manaMax: mana.total,
        spiritCur: sp.unreserved ?? sp.reserved, spiritMax: sp.total,
        spiritLabel: sp.total != null ? `${num(sp.reserved)}/${num(sp.total)}` : "—",
        ehp: def.ehp ?? sum.totalEHP,
        physHit: def.physMaxHit ?? sum.physMaxHit, eleHit: def.eleMaxHit ?? sum.eleMaxHit, chaosHit: def.chaosMaxHit ?? sum.chaosMaxHit,
        armour: def.armour, evasion: def.evasion, block: def.blockChance,
        offense: {
          avgHit: lsm.averageHit ?? null, rate: lsm.castRate ?? null,
          crit: lsm.critChance ?? null, critMulti: lsm.critMultiplier ?? null,
          hitChance: lsm.hitChance ?? null, dotDps: lsm.dotDPS ?? null,
          manaCostPs: lsm.manaCostPerSec ?? mana.costPerSec,
        },
        res: resArr, over: overArr,
        attrs: [attr.str, attr.dex, attr.int], reqAttrs: [attr.reqStr, attr.reqDex, attr.reqInt],
        points: `${arr(ins.allocatedNodeIds).length} pts · Asc ${arr(ins.allocatedAscendancyNodeIds).length}`,
        keystones: [], enemy: "PoB Doctor Audit",
      };
    }

    if (st && st.selectedRow) {
      const row = st.selectedRow, resp = st.resultResp || {};
      const isShowcase = !!resp.isShowcase;
      const isTopShowcase = isShowcase && +row.rank === 1;
      const scAudit = isTopShowcase && sc && sc.audit ? sc.audit : null;
      const scIns = (useEval && latestConfigEval.inspector) || (scAudit && scAudit.inspector) || {};
      const calcs = (useEval && latestConfigEval.calcsBreakdown) || (isTopShowcase && sc && sc.calcsBreakdown) || (scAudit && scAudit.calcsBreakdown) || row.calcsBreakdown || null;
      const sm = (calcs && calcs.skillMeta) || {};
      const def = row.defence || {}, scDef = scIns.defenceDetails || {}, mh = row.maxHit || def.maxHit || {}, mht = row.maximumHitTaken || {};
      const sp = scIns.spirit || row.spirit || {}, pts = row.points || {};
      const ov = scIns.overcapResists || {};
      const r = arr(row.resists);
      const at = (scIns.attributes && scIns.attributes.str != null) ? scIns.attributes : (row.attributes || def.attributes || {});
      const manaIns = scIns.mana || {};
      const defaultMain = (row.isImported && row.mainSkill) || (resp.input && resp.input.main) || row.mainSkill || (st.sel && st.sel.main) || (arr(row.skillGroups)[0] || {}).name || "Main Skill";
      const skillDpsArr = arr(row.skillDPS);
      const skillOptions = skillDpsArr.map(x => x && x.name).filter(n => n && !/ignite|dot/i.test(n));
      if (!skillOptions.length) arr(row.skillGroups).forEach(g => { if (g && g.name) skillOptions.push(g.name); });
      const activeMain = activeSkillOverride && skillOptions.includes(activeSkillOverride) ? activeSkillOverride : defaultMain;
      const sd = skillDpsArr.find(x => x && x.name === activeMain);
      const pickPos = (...vs) => vs.find(v => v != null && Number.isFinite(+v) && +v > 0);
      const mainDps = (useEval && !activeSkillOverride && sm.skillDPS != null && +sm.skillDPS > 0)
        ? sm.skillDPS
        : (pickPos(sd && sd.dps, !activeSkillOverride && sm.skillDPS, !activeSkillOverride && sm.combinedDPS, !activeSkillOverride && sm.dotDPS, row.mainSkillDPS, row.totalDPS, row.fullDPS) ?? 0);
      const fullDps = (useEval && latestConfigEval.summary.fullDPS != null && +latestConfigEval.summary.fullDPS > 0)
        ? latestConfigEval.summary.fullDPS
        : (pickPos(row.fullDPS, sm.fullDPS, sm.combinedDPS, sm.dotDPS, row.mainSkillDPS) ?? 0);
      const resArr = [
        ov.fire && Number.isFinite(+ov.fire.current) ? Math.round(+ov.fire.current) : r[0],
        ov.cold && Number.isFinite(+ov.cold.current) ? Math.round(+ov.cold.current) : r[1],
        ov.lightning && Number.isFinite(+ov.lightning.current) ? Math.round(+ov.lightning.current) : r[2],
        ov.chaos && Number.isFinite(+ov.chaos.current) ? Math.round(+ov.chaos.current) : r[3],
      ];
      const defOv = [def.fireOvercap, def.coldOvercap, def.lightningOvercap, def.chaosOvercap];
      const rowOv = row.overcap ? [row.overcap.fire, row.overcap.cold, row.overcap.lightning, row.overcap.chaos] : [];
      const overArr = [ov.fire, ov.cold, ov.lightning, ov.chaos].map((x, i) =>
        (x && Number.isFinite(+x.overcap)) ? Math.round(+x.overcap)
          : (rowOv[i] != null && Number.isFinite(+rowOv[i])) ? Math.round(+rowOv[i])
          : (defOv[i] != null && Number.isFinite(+defOv[i])) ? Math.round(+defOv[i]) : null);
      const igniteRow = skillDpsArr.find(x => x && /ignite/i.test(x.name || ""));
      return {
        source: isShowcase ? "Showcase" : `Rank #${row.rank ?? ((st.selectedIndex || 0) + 1)}`,
        configApplied: !!useEval,
        mainSkill: activeMain, skillOptions: [...new Set(skillOptions)],
        mainDps, fullDps, weaponSet: sm.weaponSet || 1,
        life: useEval ? latestConfigEval.summary.life : (row.life ?? scDef.life ?? def.life),
        lifeMax: useEval ? latestConfigEval.summary.life : (row.life ?? scDef.life ?? def.life),
        es: useEval ? latestConfigEval.summary.energyShield : (row.energyShield ?? scDef.energyShield ?? def.energyShield),
        esMax: useEval ? latestConfigEval.summary.energyShield : (row.energyShield ?? scDef.energyShield ?? def.energyShield),
        manaCur: manaIns.unreserved ?? row.manaUnreserved ?? row.mana,
        manaMax: useEval ? latestConfigEval.summary.mana : (manaIns.total ?? row.mana),
        spiritCur: sp.unreserved ?? sp.reserved, spiritMax: sp.total,
        spiritLabel: sp.total != null ? `${num(sp.reserved)}/${num(sp.total)}` : "—",
        ehp: useEval ? latestConfigEval.summary.totalEHP : row.totalEHP,
        physHit: scDef.physMaxHit ?? row.physMaxHit ?? mh.phys ?? mh.physical ?? mht.physical,
        eleHit: scDef.eleMaxHit ?? row.eleMaxHit ?? mh.ele ?? mh.elemental ?? mht.elemental,
        chaosHit: scDef.chaosMaxHit ?? row.chaosMaxHit ?? mh.chaos ?? mht.chaos,
        armour: scDef.armour ?? def.armour ?? 0,
        evasion: scDef.evasion ?? def.evasion ?? 0,
        block: scDef.blockChance ?? def.blockChance ?? 0,
        offense: {
          avgHit: sm.averageHit ?? (useEval ? latestConfigEval.summary.averageHit : null),
          rate: sm.castRate ?? (useEval ? latestConfigEval.summary.speed : null),
          crit: sm.critChance, critMulti: sm.critMultiplier, hitChance: sm.hitChance,
          dotDps: (sm.dotDPS != null && sm.dotDPS > 0) ? sm.dotDPS : (igniteRow ? igniteRow.dps : null),
          manaCostPs: sm.manaCostPerSec ?? manaIns.costPerSec ?? null,
        },
        res: resArr, over: overArr,
        attrs: [at.str ?? at.Strength, at.dex ?? at.Dexterity, at.int ?? at.Intelligence],
        reqAttrs: [at.reqStr, at.reqDex, at.reqInt],
        points: `${num(pts.regularUsed)}/${num(pts.regularBudget ?? 113)} · Asc ${num(pts.ascendancyUsed)}/${num(pts.ascendancyBudget ?? 8)}`,
        keystones: arr(row.keystones).map(k => typeof k === "string" ? k : (k && k.name)).filter(Boolean),
        enemy: (useEval && latestConfigEval.activeConfig && latestConfigEval.activeConfig.enemyIsBoss) || (resp.input && resp.input.use_case) || st.enemy || "mapping",
      };
    }
    return null;
  }

  function renderTelemetry() {
    const host = document.getElementById("wbTelemetry");
    if (!host) return;
    const t = extractTelemetry();
    if (!t) {
      host.innerHTML = `<div class="wb-tel-block"><div class="wb-tel-label">Live Telemetry</div><p class="note" style="margin:0">Select a build or paste a PoB2 code in PoB Doctor Lab to populate live DPS, pools, offense, resists, and max hits.</p></div>`;
      return;
    }
    const poolCell = (label, cur, max, cls, overrideTxt) => {
      const c = Number(cur), m = Number(max);
      const ratio = Number.isFinite(c) && Number.isFinite(m) && m > 0 ? Math.max(6, Math.min(100, (c / m) * 100)) : (Number.isFinite(c) && c > 0 ? 100 : 0);
      const val = overrideTxt || (Number.isFinite(c) ? (Number.isFinite(m) && m > 0 && m !== c ? `${num(c)}/${num(m)}` : num(c)) : "—");
      return `<div class="wb-tel-pool ${cls}"><span class="k">${esc(label)}</span><b class="v">${esc(val)}</b><span class="bar"><i style="width:${ratio.toFixed(1)}%"></i></span></div>`;
    };
    const resCell = (lbl, val, over, cls) => {
      const vTxt = val == null || !Number.isFinite(+val) ? "—" : `${Math.round(+val)}%`;
      const oTxt = over != null && Number.isFinite(+over) ? `<small>(${over >= 0 ? "+" : ""}${Math.round(+over)})</small>` : "";
      return `<div class="wb-tel-res ${cls}"><span>${esc(lbl)}</span><b>${esc(vTxt)}</b>${oTxt}</div>`;
    };
    const attrRow = (lbl, v, req, cls) => {
      const deficit = Number.isFinite(+req) && Number.isFinite(+v) && +v < +req;
      const reqTxt = Number.isFinite(+req) && +req > 0 ? ` / ${num(req)}` : "";
      return `<div class="wb-tel-row wb-tel-attr ${cls}${deficit ? " is-deficit" : ""}"><span class="k">${esc(lbl)}</span><span class="v">${num(v)}${esc(reqTxt)}${deficit ? " !" : ""}</span></div>`;
    };
    const offRow = (k, v) => (v === null || v === undefined || v === "—") ? "" : `<div class="wb-tel-row"><span class="k">${esc(k)}</span><span class="v">${esc(v)}</span></div>`;
    const skillSel = t.skillOptions.length > 1
      ? `<select id="wbActiveSkillSelect" class="wb-tel-skill-select" aria-label="Active skill">${t.skillOptions.map(s => `<option value="${esc(s)}"${s === t.mainSkill ? " selected" : ""}>${esc(s)}</option>`).join("")}</select>`
      : `<span class="wb-tel-skill-name">${esc(t.mainSkill)}</span>`;
    const offBody = [
      offRow("Average hit", t.offense.avgHit != null ? num(t.offense.avgHit) : null),
      offRow("Cast / Attack rate", t.offense.rate != null ? `${dec(t.offense.rate, 2)}/s` : null),
      offRow("Crit chance", t.offense.crit != null ? `${dec(t.offense.crit, 1)}%` : null),
      offRow("Crit multiplier", t.offense.critMulti != null ? `${num(t.offense.critMulti)}%` : null),
      offRow("Hit chance", t.offense.hitChance != null ? `${num(t.offense.hitChance)}%` : null),
      offRow("DoT / Ignite DPS", t.offense.dotDps != null && t.offense.dotDps > 0 ? num(t.offense.dotDps) : null),
      offRow("Mana cost/s", t.offense.manaCostPs != null ? num(t.offense.manaCostPs) : null),
    ].join("");

    host.innerHTML = `
      <div class="wb-tel-block wb-tel-hero">
        <div class="wb-tel-label"><span>Skill DPS</span><span class="wb-tel-source">${esc(t.source)}${t.configApplied ? ` <em class="wb-cfg-badge">Config applied</em>` : ""}</span></div>
        <div class="wb-tel-dps">${num(t.mainDps)}</div>
        <div class="wb-tel-row"><span class="k">Full DPS</span><span class="v">${num(t.fullDps)}</span></div>
        <div class="wb-tel-skill-bar">${skillSel}<span class="wb-tel-ws">Set ${t.weaponSet === 2 ? "II" : "I"}</span></div>
      </div>
      <div class="wb-tel-block">
        <div class="wb-tel-pools">
          ${poolCell("Life", t.life, t.lifeMax, "is-life")}
          ${poolCell("Energy shield", t.es, t.esMax, "is-es")}
          ${poolCell("Mana", t.manaCur, t.manaMax, "is-mana")}
          ${poolCell("Spirit", t.spiritCur, t.spiritMax, "is-spirit", t.spiritLabel)}
        </div>
        <div class="wb-tel-row wb-tel-ehp"><span class="k">Effective HP</span><span class="v">${num(t.ehp)}</span></div>
      </div>
      ${offBody ? `<div class="wb-tel-block"><div class="wb-tel-label">Offense</div>${offBody}</div>` : ""}
      <div class="wb-tel-block">
        <div class="wb-tel-label">Attributes</div>
        ${attrRow("Strength", t.attrs[0], t.reqAttrs[0], "is-str")}
        ${attrRow("Dexterity", t.attrs[1], t.reqAttrs[1], "is-dex")}
        ${attrRow("Intelligence", t.attrs[2], t.reqAttrs[2], "is-int")}
      </div>
      <div class="wb-tel-block">
        <div class="wb-tel-label">Resists</div>
        <div class="wb-tel-res-grid">
          ${resCell("Fire", t.res[0], t.over[0], "is-fire")}
          ${resCell("Cold", t.res[1], t.over[1], "is-cold")}
          ${resCell("Light", t.res[2], t.over[2], "is-light")}
          ${resCell("Chaos", t.res[3], t.over[3], "is-chaos")}
        </div>
      </div>
      <div class="wb-tel-block">
        <div class="wb-tel-label">Max Hit Taken</div>
        <div class="wb-tel-row"><span class="k">Physical</span><span class="v wb-c-phys">${num(t.physHit)}</span></div>
        <div class="wb-tel-row"><span class="k">Elemental</span><span class="v wb-c-ele">${num(t.eleHit)}</span></div>
        <div class="wb-tel-row"><span class="k">Chaos</span><span class="v wb-c-chaos">${num(t.chaosHit)}</span></div>
        <div class="wb-tel-row wb-tel-mit"><span class="k">Mitigation</span><span class="v">${num(t.armour)} AR · ${num(t.evasion)} EV · ${num(t.block)}%</span></div>
      </div>
      <div class="wb-tel-block">
        <div class="wb-tel-label"><span>Passives</span><span class="v">${esc(t.points)}</span></div>
        <div class="wb-tel-row"><span class="k">Scenario</span><span class="v">${esc(t.enemy)}</span></div>
        ${t.keystones.length ? `<div class="wb-tel-row"><span class="k">Keystones</span><span class="v">${esc(t.keystones.join(", "))}</span></div>` : ""}
      </div>`;
  }

  function syncInspectorEmptyState() {
    const ic = document.getElementById("itemcard");
    if (!ic || ic.hidden || customInspectorActive) return;
    const cur = ic.innerHTML || "";
    const isEmpty = !cur.trim() || /— empty|Nothing equipped in this slot/i.test(cur);
    if (!isEmpty || ic.querySelector(".wb-empty-inspector")) return;
    ic.innerHTML = `<div class="wb-empty-inspector">
      <div class="wb-empty-inspector-msg">Click any item, gem, jewel, or passive medallion to inspect it</div>
      <div class="wb-empty-inspector-actions">
        <button type="button" data-wb-quick="check">Check Item (Ctrl+V)</button>
        <button type="button" data-wb-quick="compare">Compare Candidates</button>
        <button type="button" data-wb-quick="finder">Configure Build Finder</button>
      </div>
    </div>`;
  }

  function syncLabInspector() {
    const host = document.getElementById("wbLabInspector");
    const ctaHost = document.getElementById("wbLabFromFinderHost");
    const ovBtn = document.getElementById("wbAuditFinderBtn");
    const st = getState();
    const row = st && st.selectedRow;
    const hasCalc = !!(row && (row.calcRequest || row.pobCode));
    if (ovBtn) ovBtn.hidden = !hasCalc;
    if (ctaHost) {
      ctaHost.innerHTML = hasCalc
        ? `<div class="wb-lab-finder-cta"><span>Finder build ready: <b>${esc(row.label || (st.sel && st.sel.main) || "Selected Build")}</b></span><button type="button" class="wb-btn-primary" id="wbLabFromFinderBtn">Audit Current Build in PoB Doctor</button></div>`
        : "";
    }
    const lab = window.POE2_LAB && window.POE2_LAB.getState ? window.POE2_LAB.getState() : null;
    const PD = window.POE2_PAPERDOLL_UI;
    const curTab = window.POE2_SHELL ? window.POE2_SHELL.getView() : "overview";
    if (!host) return;
    if (curTab === "lab" && lab && lab.audit && PD && PD.slotDrawerHTML && PD.mergeSlotMap) {
      const slotMap = PD.mergeSlotMap(lab.audit);
      host.hidden = false;
      host.innerHTML = `<div class="wb-rail-title" style="margin-bottom:6px">PoB Doctor Slot Inspector</div>${PD.slotDrawerHTML(lab.selectedSlot, slotMap)}`;
    } else {
      host.hidden = true;
      host.innerHTML = "";
    }
    const ic = document.getElementById("itemcard");
    if (ic) ic.hidden = (curTab === "lab" && !!(lab && lab.audit));
  }

  function renderQuickCheck() {
    const resHost = document.getElementById("wbQuickCheckResult");
    const btn = document.getElementById("wbQuickCheckBtnGo");
    if (btn) { btn.disabled = quickCheckState.busy; btn.textContent = quickCheckState.busy ? "Checking…" : "Check Item Swap"; }
    if (!resHost) return;
    if (quickCheckState.error) { resHost.innerHTML = `<div class="lab-status is-error" role="alert">${esc(quickCheckState.error)}</div>`; return; }
    const r = quickCheckState.result;
    if (!r) { resHost.innerHTML = `<p class="note">Paste any PoE2 item (Ctrl+C) to test DPS, EHP, and resist/attribute safety against the active build.</p>`; return; }
    const d = r.diff || r.delta || {}, sf = r.safety || {};
    const safe = sf.safe !== false && sf.resistsCapped !== false && sf.attributesMet !== false;
    resHost.innerHTML = `<div class="lab-check-result">
      <div class="lab-card-head"><strong>${esc(r.itemName || r.slot || "Candidate")}</strong><span class="lab-badge ${safe ? "ok" : "bad"}">${safe ? "SAFE" : "UNSAFE"}</span></div>
      <div class="wb-kv-row"><span class="k">Full DPS</span><span class="v ${Number(d.dpsDiffPct ?? d.dpsPct) >= 0 ? "delta-pos" : "delta-neg"}">${esc(pct(d.dpsDiffPct ?? d.dpsPct))}</span></div>
      <div class="wb-kv-row"><span class="k">Effective HP</span><span class="v ${Number(d.ehpDiffPct ?? d.ehpPct) >= 0 ? "delta-pos" : "delta-neg"}">${esc(pct(d.ehpDiffPct ?? d.ehpPct))}</span></div>
      <div class="wb-kv-row"><span class="k">Phys / Ele Max</span><span class="v">${esc(pct(d.physMaxHitDiffPct ?? d.physMaxHitPct))} / ${esc(pct(d.eleMaxHitDiffPct ?? d.eleMaxHitPct))}</span></div>
    </div>`;
  }

  async function runQuickCheck() {
    if (quickCheckState.busy) return;
    const txtEl = document.getElementById("wbQuickCheckText");
    const slotEl = document.getElementById("wbQuickCheckSlot");
    const text = txtEl ? txtEl.value : quickCheckState.text;
    quickCheckState.text = text;
    if (!text.trim()) { quickCheckState.error = "Paste item text first."; renderQuickCheck(); return; }
    const lab = window.POE2_LAB && window.POE2_LAB.getState ? window.POE2_LAB.getState() : null;
    const st = getState();
    let src = null;
    if (lab && lab.pobCode && lab.pobCode.trim()) src = { pobCode: lab.pobCode.trim() };
    else if (lab && lab.calcRequest) src = { calcRequest: lab.calcRequest };
    else if (st && st.selectedRow && st.selectedRow.pobCode) src = { pobCode: String(st.selectedRow.pobCode).trim() };
    else if (st && st.selectedRow && st.selectedRow.calcRequest) src = { calcRequest: st.selectedRow.calcRequest };
    if (!src) { quickCheckState.error = "Generate a Finder build or import a PoB code in PoB Doctor Lab first."; renderQuickCheck(); return; }
    quickCheckState.busy = true; quickCheckState.error = "";
    renderQuickCheck();
    try {
      const slot = slotEl && slotEl.value !== "Auto-Detect" ? slotEl.value : null;
      quickCheckState.result = await window.POE2_API.checkPobItem(Object.assign({ slot, itemText: text }, src));
    } catch (e) {
      quickCheckState.error = (e && e.message) || String(e);
    } finally {
      quickCheckState.busy = false;
      renderQuickCheck();
    }
  }

  function autoExpandTree() {
    const tp = document.getElementById("treePanel");
    if (!tp || tp.querySelector(".tree-canvas")) return;
    const btn = tp.querySelector('[data-tree-open][aria-expanded="false"], [data-tree-open]');
    if (btn && btn.getAttribute("aria-expanded") !== "true") btn.click();
  }

  function syncAll() {
    syncQueued = false;
    syncThemeButtons();
    syncTopbar();
    renderTelemetry();
    syncLabInspector();
    syncInspectorEmptyState();
    renderQuickCheck();
  }

  function scheduleSync() {
    if (syncQueued) return;
    syncQueued = true;
    requestAnimationFrame(syncAll);
  }

  function wire() {
    document.addEventListener("change", e => {
      if (e.target && e.target.id === "wbActiveSkillSelect") {
        activeSkillOverride = e.target.value;
        renderTelemetry();
      }
    });

    document.addEventListener("click", e => {
      const t = e.target && e.target.closest ? e.target : null;
      if (!t) return;
      const rt = t.closest("[data-wb-rail-tab]");
      if (rt) { setRailTab(rt.dataset.wbRailTab, false); return; }
      const qk = t.closest("[data-wb-quick]");
      if (qk) {
        const what = qk.dataset.wbQuick;
        if (what === "check") setRailTab("check", true);
        else if (window.POE2_SHELL) window.POE2_SHELL.showView(what, true);
        return;
      }
      const th = t.closest("[data-wb-theme]");
      if (th) {
        const cur = document.documentElement.dataset.theme === "light" ? "light" : "dark";
        const btn = document.getElementById("themeToggle");
        if (th.dataset.wbTheme !== cur) {
          if (btn) btn.click();
          else document.documentElement.dataset.theme = th.dataset.wbTheme === "light" ? "light" : "dark";
          syncThemeButtons();
        }
        return;
      }
      const cand = t.closest("[data-wb-cand]");
      if (cand) {
        const idx = +cand.dataset.wbCand;
        const st = getState();
        if (st && st.resultResp && st.resultResp.isShowcase) {
          applyRowInMemory(st, st.resultResp, idx);
        } else if (typeof selectAlternative === "function") {
          latestConfigEval = null;
          activeSkillOverride = null;
          selectAlternative(idx);
        } else {
          const alt = document.querySelector(`#resultExpandables [data-alt="${idx}"]`);
          if (alt) alt.click();
        }
        return;
      }
      const lens = t.closest("[data-wb-lens]");
      if (lens) {
        const on = lens.dataset.wbLens === "on";
        if (window.POE2_PAPERDOLL_UI && window.POE2_PAPERDOLL_UI.setDoctorLens) window.POE2_PAPERDOLL_UI.setDoctorLens(on);
        else { const app = document.getElementById("wbApp"); if (app) app.setAttribute("data-doctor-lens", on ? "on" : "off"); }
        return;
      }
      if (t.closest("#wbBuildTrigger")) { if (window.POE2_SHELL) window.POE2_SHELL.showView("finder", true); return; }
      if (t.closest("#wbQuickLabBtn")) { if (window.POE2_SHELL) window.POE2_SHELL.showView("lab", true); return; }
      if (t.closest("#wbQuickCheckBtn")) { setRailTab("check", true); return; }
      if (t.closest("#wbRailToggle")) { const r = document.getElementById("wbRightRail"); if (r) r.classList.toggle("is-open"); return; }
      if (t.closest("#wbRailClose")) { const r = document.getElementById("wbRightRail"); if (r) r.classList.remove("is-open"); return; }
      if (t.closest("#wbAuditFinderBtn, #wbLabFromFinderBtn")) {
        const st = getState();
        if (window.POE2_LAB && st && st.selectedRow) window.POE2_LAB.openFromFinderRow(st.selectedRow);
        return;
      }
      if (t.closest("#wbQuickCheckBtnGo")) { runQuickCheck(); return; }
      if (t.closest("#wbQuickCheckClear")) {
        quickCheckState = { slot: "Auto-Detect", text: "", busy: false, error: "", result: null };
        const tx = document.getElementById("wbQuickCheckText");
        if (tx) tx.value = "";
        renderQuickCheck();
        return;
      }
      if (t.closest("[data-slot], [data-lab-slot], [data-support], [data-lab-focus]")) {
        customInspectorActive = false;
        setRailTab("inspector", !!t.closest("[data-slot], [data-lab-slot]"));
        scheduleSync();
        return;
      }
      if (t.closest("#newFinder")) setTimeout(() => setRailTab("inspector", false), 80);
    });

    document.addEventListener("poe2:tab-change", e => {
      if (e && e.detail && e.detail.tab === "tree") setTimeout(autoExpandTree, 30);
      scheduleSync();
    });
    document.addEventListener("poe2:result-change", e => {
      const nextRow = e && e.detail && e.detail.row;
      if (nextRow !== lastResultRow) {
        lastResultRow = nextRow || null;
        latestConfigEval = null;
        activeSkillOverride = null;
        customInspectorActive = false;
      }
      scheduleSync();
    });
    document.addEventListener("poe2:icons-ready", e => {
      if (e && e.detail && e.detail.bundle === "items" && !customInspectorActive) {
        const st = getState(), ic = document.getElementById("itemcard"), R = window.POE2_RESULT;
        const w1 = st && st.selectedRow && arr(st.selectedRow.items).find(it => it && it.slot === "Weapon 1");
        if (ic && !ic.hidden && w1 && R && typeof R.itemCardHTML === "function") {
          const cur = ic.innerHTML || "";
          if (cur.includes(w1.base || w1.name || "Weapon") && cur.includes("ic-icon-top")) {
            ic.innerHTML = R.itemCardHTML(w1, "Weapon 1", { hideAbsentTag: true });
          }
        }
      }
      scheduleSync();
    });
    document.addEventListener("poe2:config-eval", e => {
      if (e && e.detail && e.detail.ok !== false) latestConfigEval = e.detail;
      scheduleSync();
    });

    const obs = new MutationObserver(scheduleSync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    ["stats", "resultHero", "resultExpandables", "labWorkspace", "leagueFxHint"].forEach(id => {
      const el = document.getElementById(id);
      if (el) obs.observe(el, { childList: true, subtree: true, characterData: true });
    });

    setTimeout(hydrateShowcaseIfNeeded, 0);
    syncAll();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire);
  else wire();

  window.POE2_WORKBENCH = {
    sync: syncAll,
    setRailTab,
    inspectHtml,
    getLatestConfigEval: () => latestConfigEval,
  };
})();
