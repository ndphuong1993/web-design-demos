"use strict";
/* 3-Column Solved-Exile Workbench Orchestrator (Deliverable 3).
   Wires Topbar Build Trigger & Candidate Strip, Left Telemetry Rail,
   Overview Lens & Tree Auto-Expand, and Right Contextual Rail
   (Inspector / Check Item / History) with zero mutation of app.js/session.js. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = v => (v === null || v === undefined || !Number.isFinite(+v)) ? "—" : Math.round(+v).toLocaleString();
  const pct = v => Number.isFinite(+v) ? `${+v >= 0 ? "+" : ""}${(+v).toFixed(1)}%` : "—";
  const arr = v => Array.isArray(v) ? v : [];
  const getState = () => (typeof window !== "undefined" && ((typeof window.POE2_APP_STATE === "function" && window.POE2_APP_STATE()) || window.POE2_STATE || window.state)) || (typeof state !== "undefined" ? state : null);

  let railTab = "inspector";
  let quickCheckState = { slot: "Auto-Detect", text: "", busy: false, error: "", result: null };
  let syncQueued = false;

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

  function syncThemeButtons() {
    const t = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    document.querySelectorAll("[data-wb-theme]").forEach(b => {
      b.setAttribute("aria-pressed", String(b.dataset.wbTheme === t));
    });
  }

  function syncTopbar() {
    const st = getState();
    const lab = window.POE2_LAB && window.POE2_LAB.getState ? window.POE2_LAB.getState() : null;
    const trig = document.getElementById("wbBuildTrigger");
    if (trig) {
      const row = st && st.selectedRow;
      const labSum = lab && lab.audit && lab.audit.summary;
      const curTab = window.POE2_SHELL ? window.POE2_SHELL.getView() : "finder";
      let label = "Configure Build Finder";
      if (curTab === "lab" && labSum) {
        label = `Lv.${labSum.level || 90} ${labSum.ascendancyName || labSum.className || "Lab"} · ${labSum.mainSkillLabel || "PoB Audit"}`;
      } else if (row && st) {
        const cls = (st.sel && (st.sel.ascendancy || st.sel.class)) || row.ascendancy || "";
        const skill = (st.sel && st.sel.main) || (arr(row.skillGroups)[0] || {}).name || "Build";
        label = `Lv.${st.level || 90} ${cls} · ${skill}`.replace(/\s+/g, " ").trim();
      } else if (st && st.sel && (st.sel.class || st.sel.main)) {
        label = `Lv.${st.level || 90} ${[st.sel.class, st.sel.ascendancy, st.sel.main].filter(Boolean).join(" · ")}`;
      }
      trig.textContent = label;
    }

    const strip = document.getElementById("wbCandidateStrip");
    if (strip) {
      const rows = (st && st.resultResp && arr(st.resultResp.results)) || [];
      if (!rows.length) {
        strip.innerHTML = "";
        strip.hidden = true;
      } else {
        strip.hidden = false;
        const selIdx = st ? (st.selectedIndex || 0) : 0;
        strip.innerHTML = rows.slice(0, 6).map((r, i) => `<button type="button" class="wb-cand-chip" data-wb-cand="${i}" aria-pressed="${i === selIdx}" title="${esc(r.label || "")}">#${esc(r.rank ?? (i + 1))} <span>${num(r.fullDPS)}</span></button>`).join("");
      }
    }

    const fxSrc = document.getElementById("leagueFxHint");
    const fxDst = document.getElementById("wbFxMirror");
    if (fxSrc && fxDst) {
      fxDst.textContent = fxSrc.textContent || "";
      fxDst.classList.toggle("stale", fxSrc.classList.contains("stale"));
      fxDst.hidden = !fxSrc.textContent.trim();
    }
  }

  function vitalCard(label, cur, max, cls) {
    const c = Number(cur), m = Number(max);
    const ratio = Number.isFinite(c) && Number.isFinite(m) && m > 0 ? Math.max(4, Math.min(100, (c / m) * 100)) : (Number.isFinite(c) && c > 0 ? 100 : 0);
    const valTxt = Number.isFinite(c) ? (Number.isFinite(m) && m > 0 && m !== c ? `${num(c)}/${num(m)}` : num(c)) : "—";
    return `<div class="wb-vital-card"><div class="wb-vital-head"><span>${esc(label)}</span><b>${esc(valTxt)}</b></div><div class="wb-vital-bar"><div class="wb-vital-fill ${cls}" style="width:${ratio.toFixed(1)}%"></div></div></div>`;
  }

  function extractTelemetry() {
    const curTab = window.POE2_SHELL ? window.POE2_SHELL.getView() : "finder";
    const lab = window.POE2_LAB && window.POE2_LAB.getState ? window.POE2_LAB.getState() : null;
    const st = getState();
    if ((curTab === "lab" || !(st && st.selectedRow)) && lab && lab.audit) {
      const a = lab.audit, sum = a.summary || {}, ins = a.inspector || {};
      const def = ins.defenceDetails || {}, res = ins.overcapResists || {}, attr = ins.attributes || {};
      const sp = ins.spirit || {}, mana = ins.mana || {};
      const resArr = [res.fire, res.cold, res.lightning, res.chaos].map(x => x && Number.isFinite(+x.current) ? Math.round(+x.current) : null);
      const overArr = [res.fire, res.cold, res.lightning, res.chaos].map(x => x && Number.isFinite(+x.overcap) ? Math.round(+x.overcap) : null);
      return {
        source: "PoB Doctor",
        mainSkill: sum.mainSkillLabel || "Imported Skill",
        mainDps: sum.fullDPS, fullDps: sum.fullDPS,
        life: def.life, es: def.energyShield,
        manaCur: mana.unreserved, manaMax: mana.total,
        spiritCur: sp.reserved ?? sp.unreserved, spiritMax: sp.total,
        spiritLabel: sp.total != null ? `${num(sp.reserved)}/${num(sp.total)}` : "—",
        ehp: def.ehp ?? sum.totalEHP,
        physHit: def.physMaxHit ?? sum.physMaxHit,
        eleHit: def.eleMaxHit ?? sum.eleMaxHit,
        chaosHit: def.chaosMaxHit ?? sum.chaosMaxHit,
        res: resArr, over: overArr,
        attrs: [attr.str, attr.dex, attr.int],
        reqAttrs: [attr.reqStr, attr.reqDex, attr.reqInt],
        points: `${arr(ins.allocatedNodeIds).length} pts · Asc ${arr(ins.allocatedAscendancyNodeIds).length}`,
        keystones: [],
        enemy: "PoB Doctor Audit",
      };
    }
    if (st && st.selectedRow) {
      const row = st.selectedRow, resp = st.resultResp || {};
      const main = (resp.input && resp.input.main) || (st.sel && st.sel.main) || (arr(row.skillGroups)[0] || {}).name || "Main Skill";
      const sd = arr(row.skillDPS).find(x => x && x.name === main);
      const mainDps = row.mainSkillDPS ?? (sd && sd.dps) ?? row.totalDPS ?? row.fullDPS;
      const def = row.defence || {}, mh = row.maxHit || def.maxHit || {}, mht = row.maximumHitTaken || {};
      const sp = row.spirit || {}, pts = row.points || {};
      const r = arr(row.resists), at = row.attributes || {};
      const uc = (resp.input && resp.input.use_case) || st.enemy || "mapping";
      return {
        source: `Candidate #${row.rank ?? ((st.selectedIndex || 0) + 1)}`,
        mainSkill: main,
        mainDps, fullDps: row.fullDPS,
        life: row.life ?? def.life,
        es: row.energyShield ?? def.energyShield,
        manaCur: row.manaUnreserved ?? row.mana, manaMax: row.mana,
        spiritCur: sp.reserved, spiritMax: sp.total,
        spiritLabel: sp.total != null ? `${num(sp.reserved)}/${num(sp.total)}` : "—",
        ehp: row.totalEHP,
        physHit: row.physMaxHit ?? mh.phys ?? mh.physical ?? mht.physical,
        eleHit: row.eleMaxHit ?? mh.ele ?? mh.elemental ?? mht.elemental,
        chaosHit: row.chaosMaxHit ?? mh.chaos ?? mht.chaos,
        res: [r[0], r[1], r[2], r[3]], over: [],
        attrs: [at.str ?? at.Strength, at.dex ?? at.Dexterity, at.int ?? at.Intelligence],
        reqAttrs: [at.reqStr, at.reqDex, at.reqInt],
        points: `${num(pts.regularUsed)} · Asc ${num(pts.ascendancyUsed)}/${num(pts.ascendancyBudget)}`,
        keystones: arr(row.keystones).map(k => k && k.name).filter(Boolean),
        enemy: uc,
      };
    }
    return null;
  }

  function renderTelemetry() {
    const host = document.getElementById("wbTelemetry");
    if (!host) return;
    const t = extractTelemetry();
    if (!t) {
      host.innerHTML = `<div class="wb-rail-section"><div class="wb-rail-title">Live Telemetry</div><p class="note" style="margin:0">Select a build or paste a PoB2 code in PoB Doctor Lab to populate live DPS, vitals, max hits, and overcap resists.</p></div>`;
      return;
    }
    const resPill = (lbl, val, over, cls) => {
      const vTxt = val == null || !Number.isFinite(+val) ? "—" : `${Math.round(+val)}%`;
      const oTxt = over != null && Number.isFinite(+over) ? `<small style="display:block;font-size:10px;opacity:.75">${over >= 0 ? "+" : ""}${Math.round(+over)}%</small>` : "";
      return `<div class="wb-res-pill"><span class="${cls}">${esc(lbl)}</span><div>${esc(vTxt)}</div>${oTxt}</div>`;
    };
    const attrPill = (lbl, v, req) => {
      const ok = !Number.isFinite(+req) || !Number.isFinite(+v) || +v >= +req;
      return `<div class="wb-res-pill"><span style="color:var(--poe-ink-2)">${esc(lbl)}</span><div style="color:${ok ? "var(--poe-ink)" : "var(--poe-bad)"}">${num(v)}</div></div>`;
    };
    host.innerHTML = `
      <div class="wb-rail-section">
        <div class="wb-rail-title"><span>Full Skill DPS</span><span style="color:var(--poe-accent)">${esc(t.source)}</span></div>
        <div class="wb-metric-hero"><span>Main Skill</span><b>${num(t.mainDps)}</b></div>
        <div class="wb-kv-row"><span class="k">FullDPS Roll-up</span><span class="v">${num(t.fullDps)}</span></div>
      </div>
      <div class="wb-rail-section">
        <div class="wb-rail-title">Vitals &amp; Pools</div>
        <div class="wb-vitals-grid">
          ${vitalCard("Life", t.life, t.life, "is-life")}
          ${vitalCard("Energy Shield", t.es, t.es, "is-es")}
          ${vitalCard("Mana", t.manaCur, t.manaMax, "is-mana")}
          <div class="wb-vital-card"><div class="wb-vital-head"><span>Spirit</span><b>${esc(t.spiritLabel)}</b></div><div class="wb-vital-bar"><div class="wb-vital-fill is-spirit" style="width:${t.spiritMax ? Math.min(100, Math.max(4, (Number(t.spiritCur || 0) / Number(t.spiritMax)) * 100)).toFixed(1) : 0}%"></div></div></div>
        </div>
      </div>
      <div class="wb-rail-section">
        <div class="wb-rail-title">Defense &amp; Max Hits</div>
        <div class="wb-kv-row"><span class="k">Effective HP</span><span class="v">${num(t.ehp)}</span></div>
        <div class="wb-kv-row"><span class="k">Phys Max Hit</span><span class="v">${num(t.physHit)}</span></div>
        <div class="wb-kv-row"><span class="k">Ele Max Hit</span><span class="v">${num(t.eleHit)}</span></div>
        <div class="wb-kv-row"><span class="k">Chaos Max Hit</span><span class="v">${num(t.chaosHit)}</span></div>
      </div>
      <div class="wb-rail-section">
        <div class="wb-rail-title">Active Skill &amp; Offense</div>
        <div class="wb-kv-row"><span class="k">Skill</span><span class="v">${esc(t.mainSkill)}</span></div>
        <div class="wb-kv-row"><span class="k">Scenario</span><span class="v">${esc(t.enemy)}</span></div>
        <div class="wb-kv-row"><span class="k">Passives</span><span class="v">${esc(t.points)}</span></div>
        ${t.keystones.length ? `<div class="wb-kv-row"><span class="k">Keystones</span><span class="v">${esc(t.keystones.join(", "))}</span></div>` : ""}
      </div>
      <div class="wb-rail-section">
        <div class="wb-rail-title">Resists &amp; Attributes</div>
        <div class="wb-res-pills">
          ${resPill("Fire", t.res[0], t.over[0], "r-fire")}
          ${resPill("Cold", t.res[1], t.over[1], "r-cold")}
          ${resPill("Light", t.res[2], t.over[2], "r-light")}
          ${resPill("Chaos", t.res[3], t.over[3], "r-chaos")}
        </div>
        <div class="wb-attr-triad">
          ${attrPill("STR", t.attrs[0], t.reqAttrs[0])}
          ${attrPill("DEX", t.attrs[1], t.reqAttrs[1])}
          ${attrPill("INT", t.attrs[2], t.reqAttrs[2])}
        </div>
      </div>`;
  }

  function syncLabInspector() {
    const host = document.getElementById("wbLabInspector");
    const ctaHost = document.getElementById("wbLabFromFinderHost");
    const ovBtn = document.getElementById("wbAuditFinderBtn");
    const st = getState();
    const row = st && st.selectedRow;
    const hasCalc = !!(row && row.calcRequest);
    if (ovBtn) ovBtn.hidden = !hasCalc;
    if (ctaHost) {
      ctaHost.innerHTML = hasCalc
        ? `<div class="wb-lab-finder-cta"><span>Finder build ready: <b>${esc(row.label || (st.sel && st.sel.main) || "Selected Build")}</b></span><button type="button" class="wb-btn-primary" id="wbLabFromFinderBtn">Audit Current Build in PoB Doctor</button></div>`
        : "";
    }
    const lab = window.POE2_LAB && window.POE2_LAB.getState ? window.POE2_LAB.getState() : null;
    const PD = window.POE2_PAPERDOLL_UI;
    const curTab = window.POE2_SHELL ? window.POE2_SHELL.getView() : "finder";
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
    if (quickCheckState.error) {
      resHost.innerHTML = `<div class="lab-status is-error" role="alert">${esc(quickCheckState.error)}</div>`;
      return;
    }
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
    else if (st && st.selectedRow && st.selectedRow.calcRequest) src = { calcRequest: st.selectedRow.calcRequest };
    if (!src) {
      quickCheckState.error = "Generate a Finder build or import a PoB code in PoB Doctor Lab first.";
      renderQuickCheck();
      return;
    }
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
    renderQuickCheck();
  }

  function scheduleSync() {
    if (syncQueued) return;
    syncQueued = true;
    requestAnimationFrame(syncAll);
  }

  function wire() {
    document.addEventListener("click", e => {
      const t = e.target && e.target.closest ? e.target : null;
      if (!t) return;
      const rt = t.closest("[data-wb-rail-tab]");
      if (rt) { setRailTab(rt.dataset.wbRailTab, false); return; }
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
        if (typeof selectAlternative === "function") selectAlternative(idx);
        else {
          const alt = document.querySelector(`#resultExpandables [data-alt="${idx}"]`);
          if (alt) alt.click();
        }
        return;
      }
      const lens = t.closest("[data-wb-lens]");
      if (lens) {
        const on = lens.dataset.wbLens === "on";
        if (window.POE2_PAPERDOLL_UI && window.POE2_PAPERDOLL_UI.setDoctorLens) window.POE2_PAPERDOLL_UI.setDoctorLens(on);
        else {
          const app = document.getElementById("wbApp");
          if (app) app.setAttribute("data-doctor-lens", on ? "on" : "off");
        }
        return;
      }
      if (t.closest("#wbBuildTrigger")) { if (window.POE2_SHELL) window.POE2_SHELL.showView("finder", true); return; }
      if (t.closest("#wbQuickLabBtn")) { if (window.POE2_SHELL) window.POE2_SHELL.showView("lab", true); return; }
      if (t.closest("#wbQuickCheckBtn")) { setRailTab("check", true); return; }
      if (t.closest("#wbRailToggle")) {
        const rail = document.getElementById("wbRightRail");
        if (rail) {
          if (window.innerWidth < 768) rail.scrollIntoView({ behavior: "smooth", block: "start" });
          else rail.classList.toggle("is-open");
        }
        return;
      }
      if (t.closest("#wbRailClose")) {
        const rail = document.getElementById("wbRightRail");
        if (rail) rail.classList.remove("is-open");
        return;
      }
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
        setRailTab("inspector", !!t.closest("[data-slot], [data-lab-slot]"));
        scheduleSync();
        return;
      }
      if (t.closest("#newFinder")) {
        setTimeout(() => setRailTab("inspector", false), 80);
      }
    });

    document.addEventListener("poe2:tab-change", e => {
      if (e && e.detail && e.detail.tab === "tree") setTimeout(autoExpandTree, 30);
      scheduleSync();
    });
    document.addEventListener("poe2:result-change", scheduleSync);

    const obs = new MutationObserver(scheduleSync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    ["stats", "resultHero", "resultExpandables", "labWorkspace", "leagueFxHint"].forEach(id => {
      const el = document.getElementById(id);
      if (el) obs.observe(el, { childList: true, subtree: true, characterData: true });
    });
    syncAll();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire);
  else wire();

  window.POE2_WORKBENCH = { sync: syncAll, setRailTab };
})();
