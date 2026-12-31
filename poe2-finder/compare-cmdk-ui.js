"use strict";
/* PoE2 Phase 7B: Side-by-Side Build Compare & Ctrl+K Command Palette. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const arr = v => Array.isArray(v) ? v : [];
  const num = v => (v == null || !Number.isFinite(+v)) ? "—" : Math.round(+v).toLocaleString("en-US");
  const SLOT_ORDER = ["Weapon 1", "Weapon 2", "Helmet", "Body Armour", "Gloves", "Boots", "Amulet", "Ring 1", "Ring 2", "Belt"];
  const EXTRA_SLOT_ORDER = ["Ring 3", "Weapon 1 Swap", "Weapon 2 Swap", "Flask 1", "Flask 2", "Charm 1", "Charm 2", "Charm 3", "Charm 4", "Charm 5", "Charm 6"];
  const SLOT_TO_KEY = {
    "Weapon 1": "weapon", "Weapon 2": "offhand", "Helmet": "helmet", "Body Armour": "body",
    "Gloves": "gloves", "Boots": "boots", "Amulet": "amulet", "Ring 1": "ringl",
    "Ring 2": "ringr", "Ring 3": "ring3", "Belt": "belt",
    "Flask 1": "flask1", "Flask 2": "flask2", "Charm 1": "charm1", "Charm 2": "charm2", "Charm 3": "charm3",
    "Charm 4": "charm4", "Charm 5": "charm5", "Charm 6": "charm6",
  };
  const cssEsc = s => (typeof CSS !== "undefined" && typeof CSS.escape === "function") ? CSS.escape(String(s)) : String(s).replace(/["\\]/g, "\\$&");

  const cmpState = { idA: "", idB: "", customBuilds: [], pasteOpen: false, pasteText: "", pasteBusy: false, pasteError: "" };
  const cmdk = { open: false, query: "", activeIdx: 0, items: [] };

  const getAppState = () => (typeof window.POE2_APP_STATE === "function" && window.POE2_APP_STATE()) || window.POE2_STATE || null;
  const getLabState = () => (window.POE2_LAB && typeof window.POE2_LAB.getState === "function") ? window.POE2_LAB.getState() : null;
  const getShowcase = () => window.POE2_SHOWCASE_V28 || null;

  function normSlotItems(rawItems) {
    const map = {};
    if (Array.isArray(rawItems)) {
      for (const it of rawItems) {
        if (it && it.slot) map[it.slot] = it;
      }
    } else if (rawItems && typeof rawItems === "object") {
      for (const [k, v] of Object.entries(rawItems)) {
        if (v && typeof v === "object") map[k] = v;
      }
    }
    return map;
  }

  function normFromRow(row, id, label, respInput) {
    const def = row.defence || {}, mh = row.maxHit || def.maxHit || row.maximumHitTaken || {};
    const res = arr(row.resists), sp = row.spirit || {};
    const main = (respInput && respInput.main) || (arr(row.skillGroups)[0] || {}).name || "";
    const sd = arr(row.skillDPS).find(x => x && x.name === main);
    const items = normSlotItems(row.items || row.equipped || row.gear);
    for (const ex of arr(row.flasks).concat(arr(row.charms))) {
      if (ex && ex.slot && !items[ex.slot]) items[ex.slot] = ex;
    }
    const activeGems = new Set(), supportGems = new Set();
    for (const g of arr(row.skillGroups)) {
      if (g && (g.name || g.activeSkill || g.label)) activeGems.add(String(g.name || g.activeSkill || g.label));
      for (const s of arr(g && g.supports)) {
        const sn = typeof s === "string" ? s : (s && s.name);
        if (sn) supportGems.add(String(sn));
      }
      for (const gm of arr(g && g.gems)) {
        if (!gm || !gm.name) continue;
        if (gm.isSupport === true || (gm.isSupport == null && arr(g && g.gems).indexOf(gm) > 0)) supportGems.add(String(gm.name));
        else activeGems.add(String(gm.name));
      }
    }
    const keystones = new Set(arr(row.keystones).map(k => typeof k === "string" ? k : (k && k.name)).filter(Boolean));
    const pts = row.points || {};
    const totalPts = pts.regularUsed != null ? +pts.regularUsed : arr(row.allocatedNodeIds).length;
    const ascPts = pts.ascendancyUsed != null ? +pts.ascendancyUsed : arr(row.allocatedAscendancyNodeIds).length;
    return {
      id, label,
      skillDPS: +(row.mainSkillDPS ?? (sd && sd.dps) ?? row.totalDPS ?? row.fullDPS) || 0,
      fullDPS: +row.fullDPS || 0,
      totalEHP: +(row.totalEHP ?? def.ehp) || 0,
      life: +(row.life ?? def.life) || 0,
      energyShield: +(row.energyShield ?? def.energyShield) || 0,
      mana: +(row.mana ?? def.mana) || 0,
      spirit: +(sp.total ?? row.spiritTotal) || 0,
      physMaxHit: +(row.physMaxHit ?? mh.phys ?? mh.physical) || 0,
      eleMaxHit: +(row.eleMaxHit ?? mh.ele ?? mh.elemental) || 0,
      chaosMaxHit: +(row.chaosMaxHit ?? mh.chaos) || 0,
      resFire: res[0] != null ? +res[0] : null,
      resCold: res[1] != null ? +res[1] : null,
      resLight: res[2] != null ? +res[2] : null,
      resChaos: res[3] != null ? +res[3] : null,
      items, activeGems, supportGems, keystones,
      points: totalPts, ascPoints: ascPts,
    };
  }

  function normFromEval(resp, id, label) {
    const sum = resp.summary || {}, ins = resp.inspector || {}, bd = resp.calcsBreakdown || {};
    const dd = ins.defenceDetails || {}, oc = ins.overcapResists || {}, sp = ins.spirit || {};
    const sm = bd.skillMeta || {}, def = bd.defences || {}, dr = def.resists || {}, mh = def.maxHit || {};
    const resVal = (k) => (oc[k] && oc[k].current != null) ? +oc[k].current : (dr[k] && dr[k].current != null ? +dr[k].current : null);
    const items = normSlotItems(ins.items || ins.equippedItems || ins.gear);
    for (const ex of arr(ins.extraSlots).concat(arr(resp.extraSlots))) {
      if (ex && ex.slot && !items[ex.slot]) items[ex.slot] = ex;
    }
    const activeGems = new Set(), supportGems = new Set();
    for (const g of arr(bd.skillGroups || ins.skillGroups)) {
      if (g && (g.activeSkill || g.label)) activeGems.add(String(g.activeSkill || g.label));
      for (const gm of arr(g && g.gems)) {
        if (!gm || !gm.name) continue;
        if (gm.isSupport === true || (gm.isSupport == null && arr(g && g.gems).indexOf(gm) > 0)) supportGems.add(String(gm.name));
        else activeGems.add(String(gm.name));
      }
    }
    const keystones = new Set(arr(ins.keystones).map(k => typeof k === "string" ? k : (k && k.name)).filter(Boolean));
    return {
      id, label,
      skillDPS: +(sm.skillDPS ?? sum.fullDPS) || 0,
      fullDPS: +(sum.fullDPS ?? sm.fullDPS) || 0,
      totalEHP: +(sum.totalEHP ?? dd.ehp) || 0,
      life: +(sum.life ?? dd.life) || 0,
      energyShield: +(sum.energyShield ?? dd.energyShield) || 0,
      mana: +(sum.mana ?? (ins.mana && ins.mana.total)) || 0,
      spirit: +(sp.total ?? ((bd.resources && bd.resources.spirit) || {}).total) || 0,
      physMaxHit: +(dd.physMaxHit ?? mh.physical) || 0,
      eleMaxHit: +(dd.eleMaxHit ?? mh.elemental) || 0,
      chaosMaxHit: +(dd.chaosMaxHit ?? mh.chaos) || 0,
      resFire: resVal("fire"), resCold: resVal("cold"), resLight: resVal("lightning"), resChaos: resVal("chaos"),
      items, activeGems, supportGems, keystones,
      points: arr(ins.allocatedNodeIds).length, ascPoints: arr(ins.allocatedAscendancyNodeIds).length,
    };
  }

  function loadHistoryBuilds() {
    const out = [];
    for (const key of ["poe2-finder-history-v1", "poe2_finder_history_v1"]) {
      try {
        const raw = JSON.parse(window.localStorage.getItem(key) || "[]");
        if (!Array.isArray(raw)) continue;
        for (const e of raw.slice(0, 8)) {
          const resp = e && e.session && e.session.lastResult && e.session.lastResult.response;
          const row = resp && arr(resp.results)[0];
          if (!row) continue;
          const lbl = `History ${e.hid || ""}: ${e.summary || row.label || "Saved Build"}`.trim();
          out.push(normFromRow(row, `hist:${e.id || out.length}`, lbl, resp.input));
        }
      } catch (e) {}
    }
    return out;
  }

  function collectBuilds() {
    const list = [], seen = new Set();
    const push = b => { if (b && !seen.has(b.id)) { seen.add(b.id); list.push(b); } };
    const app = getAppState();
    const sc = getShowcase();
    const resp = (app && app.resultResp && arr(app.resultResp.results).length) ? app.resultResp : (sc && sc.resultResp);
    const rows = (resp && arr(resp.results)) || [];
    rows.forEach((r, i) => {
      const rank = r.rank ?? (i + 1);
      const lbl = `#${rank} ${r.label || `${r.ascendancy || "Build"} (${num(r.fullDPS)} DPS)`}`;
      push(normFromRow(r, `cand:${rank}:${r.label || i}`, lbl, resp.input));
    });
    const lab = getLabState();
    if (lab && lab.audit) {
      const sum = lab.audit.summary || {};
      push(normFromEval(lab.audit, "lab:audit", `Lab: Lv.${sum.level || 90} ${sum.mainSkillLabel || lab.sourceLabel || "Audited PoB"}`));
    }
    for (const c of cmpState.customBuilds) push(c);
    for (const h of loadHistoryBuilds()) push(h);
    return list;
  }

  function fmtDelta(a, b, isPctOnly) {
    if (a == null || b == null || (!Number.isFinite(a) || !Number.isFinite(b))) return `<span class="wb-cmp-delta is-flat">—</span>`;
    const diff = b - a;
    if (Math.abs(diff) < 0.05) return `<span class="wb-cmp-delta is-flat">0</span>`;
    const cls = diff > 0 ? "is-pos" : "is-neg";
    const s = diff > 0 ? "+" : "";
    if (isPctOnly) return `<span class="wb-cmp-delta ${cls}">${s}${Math.round(diff)}%</span>`;
    const pct = a > 0 ? ` (${s}${(diff / a * 100).toFixed(1)}%)` : "";
    return `<span class="wb-cmp-delta ${cls}">${s}${Math.round(diff).toLocaleString("en-US")}${pct}</span>`;
  }

  function setDiff(setA, setB) {
    const added = [], removed = [];
    for (const v of setB) if (!setA.has(v)) added.push(v);
    for (const v of setA) if (!setB.has(v)) removed.push(v);
    return { added, removed };
  }

  function itemModsOf(it) {
    if (!it) return [];
    return arr(it.mods).length ? it.mods : (arr(it.explicitMods).length ? it.explicitMods : arr(it.explicits));
  }

  function renderItemCell(it, slot) {
    if (!it) return `<span class="note">— Empty —</span>`;
    const art = window.POE2_ITEM_ART && typeof window.POE2_ITEM_ART.slotArtHTML === "function"
      ? window.POE2_ITEM_ART.slotArtHTML(it, slot, { className: "wb-cmp-art" }) : "";
    const rarity = String(it.rarity || "").toLowerCase();
    const nm = it.displayName || it.name || it.itemName || it.base || it.baseName || "Item";
    const base = it.base || it.baseName || "";
    const hStat = arr(it.headerStats).filter(h => h && h.label && h.value != null).map(h => `${h.label}: ${h.value}`).join(" · ");
    const mods = itemModsOf(it).map(m => String(m || "").replace(/\s+/g, " ").trim()).filter(Boolean);
    const imps = arr(it.implicitMods).map(m => String(m || "").replace(/\s+/g, " ").trim()).filter(Boolean);
    const tipParts = [nm, base && base !== nm ? base : "", hStat, imps.join(" | "), mods.join(" | ")].filter(Boolean);
    const preview = hStat || mods.slice(0, 2).join(" · ") || imps[0] || "";
    return `<div class="wb-cmp-item r-${esc(rarity)}" title="${esc(tipParts.join("\n"))}">${art}<div class="wb-cmp-item-txt"><b>${esc(nm)}</b>${base && base !== nm ? `<small>${esc(base)}</small>` : ""}${preview ? `<small>${esc(preview.length > 90 ? preview.slice(0, 87) + "…" : preview)}</small>` : ""}</div></div>`;
  }

  function itemSig(it) {
    if (!it) return "";
    return [it.name || it.itemName || "", it.base || it.baseName || "", itemModsOf(it).map(m => String(m || "").replace(/\s+/g, " ").trim()).join("|"), arr(it.runeMods).map(r => typeof r === "string" ? r : r && r.line).join("|")].join("::");
  }

  function renderCompare() {
    const host = document.getElementById("view-compare");
    if (!host) return;
    const builds = collectBuilds();
    if (!builds.length) {
      host.innerHTML = `<div class="wb-pob-card"><p class="note">No builds available to compare yet. Generate candidates or paste a PoB2 code below.</p></div>`;
      return;
    }
    if (!builds.some(b => b.id === cmpState.idA)) cmpState.idA = builds[0].id;
    if (!builds.some(b => b.id === cmpState.idB)) cmpState.idB = (builds[1] || builds[0]).id;
    const A = builds.find(b => b.id === cmpState.idA) || builds[0];
    const B = builds.find(b => b.id === cmpState.idB) || builds[0];

    const metrics = [
      ["Skill DPS", A.skillDPS, B.skillDPS, false], ["Full DPS", A.fullDPS, B.fullDPS, false],
      ["Effective HP", A.totalEHP, B.totalEHP, false], ["Life", A.life, B.life, false],
      ["Energy Shield", A.energyShield, B.energyShield, false], ["Mana", A.mana, B.mana, false],
      ["Spirit", A.spirit, B.spirit, false], ["Phys Max Hit", A.physMaxHit, B.physMaxHit, false],
      ["Ele Max Hit", A.eleMaxHit, B.eleMaxHit, false], ["Chaos Max Hit", A.chaosMaxHit, B.chaosMaxHit, false],
      ["Fire Resist", A.resFire, B.resFire, true], ["Cold Resist", A.resCold, B.resCold, true],
      ["Lightning Resist", A.resLight, B.resLight, true], ["Chaos Resist", A.resChaos, B.resChaos, true],
    ];
    const extraPresent = EXTRA_SLOT_ORDER.filter(s => A.items[s] || B.items[s]);
    for (const k of [...Object.keys(A.items), ...Object.keys(B.items)]) {
      if (!SLOT_ORDER.includes(k) && !extraPresent.includes(k) && !/^Jewel\b/i.test(k) && (A.items[k] || B.items[k])) {
        extraPresent.push(k);
      }
    }
    const compareSlots = SLOT_ORDER.concat(extraPresent);
    const slotRows = compareSlots.map(s => {
      const ia = A.items[s] || null, ib = B.items[s] || null;
      const changed = itemSig(ia) !== itemSig(ib);
      return `<tr class="${changed ? "is-changed" : ""}">
        <th scope="row">${esc(s)}</th><td>${renderItemCell(ia, s)}</td><td>${renderItemCell(ib, s)}</td>
        <td class="wb-cmp-status"><span class="wb-cmp-badge ${changed ? "is-changed" : "is-same"}">${changed ? "Changed" : "Same"}</span></td>
      </tr>`;
    }).join("");
    const actD = setDiff(A.activeGems, B.activeGems);
    const supD = setDiff(A.supportGems, B.supportGems);
    const keyD = setDiff(A.keystones, B.keystones);
    const chipList = (arrItems, cls, pfx) => arrItems.length
      ? arrItems.map(x => `<span class="wb-cmp-chip ${cls}">${pfx} ${esc(x)}</span>`).join("")
      : `<span class="note">None</span>`;
    const opts = selId => builds.map(b => `<option value="${esc(b.id)}" ${b.id === selId ? "selected" : ""}>${esc(b.label)}</option>`).join("");

    host.innerHTML = `<div class="wb-pob-card wb-cmp-pickers">
        <div class="wb-cmp-pick"><label for="wbCmpA">Build A (Baseline)</label><select id="wbCmpA" class="wb-cfg-select">${opts(A.id)}</select></div>
        <button type="button" id="wbCmpSwap" class="wb-cmp-swap" title="Swap Build A and Build B">Swap A &harr; B</button>
        <div class="wb-cmp-pick"><label for="wbCmpB">Build B (Comparison)</label><select id="wbCmpB" class="wb-cfg-select">${opts(B.id)}</select></div>
        <button type="button" id="wbCmpTogglePaste">${cmpState.pasteOpen ? "Hide Paste" : "Compare Custom PoB2 Code"}</button>
      </div>
      ${cmpState.pasteOpen ? `<div class="wb-pob-card wb-cmp-paste">
        <textarea id="wbCmpPasteInput" class="wb-cfg-textarea" rows="3" placeholder="Paste PoB2 export code to load as Build B…">${esc(cmpState.pasteText)}</textarea>
        <div class="wb-cmp-paste-actions">
          <button type="button" id="wbCmpPasteLoad" class="wb-btn-primary" ${cmpState.pasteBusy ? "disabled" : ""}>${cmpState.pasteBusy ? "Evaluating…" : "Load as Build B"}</button>
          ${cmpState.pasteError ? `<span class="wb-cfg-validation" role="alert">${esc(cmpState.pasteError)}</span>` : ""}
        </div>
      </div>` : ""}
      <section class="wb-pob-card" aria-label="Executive Delta Scoreboard">
        <h3 class="wb-cfg-card-title">Executive Delta Scoreboard <span class="note">Build B vs Build A</span></h3>
        <div class="wb-calcs-scroll"><table class="wb-calcs-table">
          <thead><tr><th>Metric</th><th class="num">Build A</th><th class="num">Build B</th><th class="num">Delta (B − A)</th></tr></thead>
          <tbody>${metrics.map(([lbl, va, vb, pct]) => `<tr><th scope="row">${esc(lbl)}</th><td class="num">${va != null ? (pct ? `${Math.round(va)}%` : num(va)) : "—"}</td><td class="num">${vb != null ? (pct ? `${Math.round(vb)}%` : num(vb)) : "—"}</td><td class="num">${fmtDelta(va, vb, pct)}</td></tr>`).join("")}</tbody>
        </table></div>
      </section>
      <section class="wb-pob-card" aria-label="Equipment Slot Diff">
        <h3 class="wb-cfg-card-title">Equipment Slot Diff <span class="note">${compareSlots.length} slots${extraPresent.length ? ` (10 core + ${extraPresent.length} extra)` : ""}</span></h3>
        <div class="wb-calcs-scroll"><table class="wb-calcs-table wb-cmp-slot-table">
          <thead><tr><th>Slot</th><th>Build A Item</th><th>Build B Item</th><th>Status</th></tr></thead>
          <tbody>${slotRows}</tbody>
        </table></div>
      </section>
      <section class="wb-pob-card" aria-label="Skills and Passives Diff">
        <h3 class="wb-cfg-card-title">Skills &amp; Passives Diff <span class="note">Points Δ: ${B.points - A.points >= 0 ? "+" : ""}${B.points - A.points} · Asc Δ: ${B.ascPoints - A.ascPoints >= 0 ? "+" : ""}${B.ascPoints - A.ascPoints}</span></h3>
        <div class="wb-cmp-diff-grid">
          <div><div class="wb-cmp-diff-head">Active Gems</div><div class="wb-cmp-chips">${chipList(actD.added, "is-pos", "+")}${chipList(actD.removed, "is-neg", "−")}</div></div>
          <div><div class="wb-cmp-diff-head">Support Gems</div><div class="wb-cmp-chips">${chipList(supD.added, "is-pos", "+")}${chipList(supD.removed, "is-neg", "−")}</div></div>
          <div><div class="wb-cmp-diff-head">Keystones</div><div class="wb-cmp-chips">${chipList(keyD.added, "is-pos", "+")}${chipList(keyD.removed, "is-neg", "−")}</div></div>
        </div>
      </section>`;

    const selA = host.querySelector("#wbCmpA"), selB = host.querySelector("#wbCmpB");
    const swap = host.querySelector("#wbCmpSwap"), tog = host.querySelector("#wbCmpTogglePaste");
    if (selA) selA.onchange = () => { cmpState.idA = selA.value; renderCompare(); };
    if (selB) selB.onchange = () => { cmpState.idB = selB.value; renderCompare(); };
    if (swap) swap.onclick = () => { const t = cmpState.idA; cmpState.idA = cmpState.idB; cmpState.idB = t; renderCompare(); };
    if (tog) tog.onclick = () => { cmpState.pasteOpen = !cmpState.pasteOpen; renderCompare(); };
    const pIn = host.querySelector("#wbCmpPasteInput"), pGo = host.querySelector("#wbCmpPasteLoad");
    if (pIn) pIn.oninput = () => { cmpState.pasteText = pIn.value; };
    if (pGo) pGo.onclick = async () => {
      const code = (cmpState.pasteText || "").trim();
      if (!code) { cmpState.pasteError = "Paste a PoB2 code first."; renderCompare(); return; }
      if (!window.POE2_API || typeof window.POE2_API.evalPobConfig !== "function") {
        cmpState.pasteError = "POE2_API.evalPobConfig is unavailable."; renderCompare(); return;
      }
      cmpState.pasteBusy = true; cmpState.pasteError = ""; renderCompare();
      try {
        const res = await window.POE2_API.evalPobConfig({ pobCode: code, configPatch: {} });
        const sum = res.summary || {};
        const id = `custom:${Date.now()}`;
        cmpState.customBuilds.unshift(normFromEval(res, id, `Custom PoB: Lv.${sum.level || 90} ${sum.mainSkillLabel || sum.ascendancyName || "Build"}`));
        cmpState.idB = id; cmpState.pasteOpen = false; cmpState.pasteText = "";
      } catch (err) {
        cmpState.pasteError = (err && err.message) || "Failed to evaluate custom PoB2 code.";
      } finally {
        cmpState.pasteBusy = false; renderCompare();
      }
    };
  }

  /* ---- Search Ctrl+K Command Palette ---- */
  function buildCmdkIndex() {
    const out = [];
    const goTab = (tab) => () => { if (window.POE2_SHELL) window.POE2_SHELL.showView(tab, true); };
    const jumpTreeNode = (nodeId) => {
      goTab("tree")();
      const openBtn = document.querySelector('#treePanel [data-tree-open][aria-expanded="false"]');
      if (openBtn && typeof openBtn.click === "function") openBtn.click();
      if (!window.POE2_TREE || !window.POE2_TREE.focusNode) return;
      const host = document.querySelector("#treePanel .tree-expand");
      let tries = 0;
      const attempt = () => {
        if (window.POE2_TREE.focusNode(+nodeId, host)) return;
        if (++tries < 8) setTimeout(attempt, 120);
      };
      setTimeout(attempt, 80);
    };
    const views = [
      ["Overview", "View", goTab("overview")], ["Build Finder", "View", goTab("finder")],
      ["Passive Tree", "View", goTab("tree")], ["Skills & Gems", "View", goTab("skills")],
      ["Combat Config", "View", goTab("config")], ["Calcs Breakdown", "View", goTab("calcs")],
      ["Compare Builds", "View", goTab("compare")], ["PoB Doctor Lab", "View", goTab("lab")],
      ["Import Build (Ctrl+I)", "Action", () => { if (window.POE2_IMPORTER && window.POE2_IMPORTER.openImport) window.POE2_IMPORTER.openImport(); }],
      ["My Characters Roster", "Action", () => { if (window.POE2_IMPORTER && window.POE2_IMPORTER.openRoster) window.POE2_IMPORTER.openRoster(); }],
      ["Share Build (#pob)", "Action", () => { if (window.POE2_IMPORTER && window.POE2_IMPORTER.shareActiveBuild) window.POE2_IMPORTER.shareActiveBuild(); }],
      ["Check Item (Ctrl+V)", "Action", () => { if (window.POE2_WORKBENCH && window.POE2_WORKBENCH.setRailTab) window.POE2_WORKBENCH.setRailTab("check", true); }],
      ["Switch Dark / Light Theme", "Action", () => { const b = document.getElementById("themeToggle"); if (b) b.click(); }],
    ];
    for (const [label, kind, run] of views) out.push({ label, sub: kind, kind, run });
    if (window.POE2_IMPORTER && typeof window.POE2_IMPORTER.getRoster === "function") {
      for (const ch of arr(window.POE2_IMPORTER.getRoster())) {
        if (!ch || !ch.id) continue;
        out.push({ label: ch.label || ch.ascendancy || "Saved Character", sub: `Character · Lv.${ch.level || 90} ${ch.ascendancy || ch.className || ""}`.trim(), kind: "Character",
          run: () => { if (window.POE2_IMPORTER.loadRosterEntry) window.POE2_IMPORTER.loadRosterEntry(ch.id); } });
      }
    }

    const app = getAppState(), sc = getShowcase();
    const row = (app && app.selectedRow) || (sc && sc.resultResp && arr(sc.resultResp.results)[0]);
    if (row) {
      const items = normSlotItems(row.items || row.equipped || row.gear);
    for (const ex of arr(row.flasks).concat(arr(row.charms))) {
      if (ex && ex.slot && !items[ex.slot]) items[ex.slot] = ex;
    }
      for (const [slot, it] of Object.entries(items)) {
        const nm = it && (it.name || it.itemName || it.base);
        if (!nm) continue;
        out.push({ label: nm, sub: `Gear · ${slot}`, kind: "Gear", run: () => {
          goTab("overview")();
          setTimeout(() => {
            const slotKey = SLOT_TO_KEY[slot] || slot;
            const el = document.querySelector(`#doll [data-slot="${cssEsc(slotKey)}"]`);
            if (el) el.click();
            else if (window.POE2_WORKBENCH && window.POE2_WORKBENCH.inspectHtml)
              window.POE2_WORKBENCH.inspectHtml(`<strong>${esc(nm)}</strong><div class="note">${esc(slot)}</div>`);
          }, 40);
        }});
      }
      for (const g of arr(row.skillGroups)) {
        const gn = g && (g.name || g.activeSkill || g.label);
        if (gn) out.push({ label: gn, sub: "Active Skill", kind: "Gem", run: () => {
          goTab("skills")();
          if (window.POE2_WORKBENCH && window.POE2_WORKBENCH.inspectHtml)
            window.POE2_WORKBENCH.inspectHtml(`<strong>${esc(gn)}</strong><div class="note">Active Skill Gem</div>`);
        }});
        for (const s of arr(g && g.supports)) {
          const sn = typeof s === "string" ? s : (s && s.name);
          if (sn) out.push({ label: sn, sub: `Support · ${gn || ""}`, kind: "Gem", run: goTab("skills") });
        }
      }
      for (const k of arr(row.keystones)) {
        const kn = typeof k === "string" ? k : (k && k.name);
        if (!kn) continue;
        const kid = typeof k === "object" ? (k.nodeId ?? k.id ?? null) : null;
        out.push({ label: kn, sub: "Keystone · Allocated", kind: "Passive", run: () => {
          if (kid != null) jumpTreeNode(kid);
          else goTab("tree")();
        }});
      }
    }
    const td = window.POE2_TREE_DATA;
    if (td && Array.isArray(td.nodes)) {
      let count = 0;
      for (const n of td.nodes) {
        if (!n || (n[3] !== "k" && n[3] !== "o") || !n[5]) continue;
        const nName = String(n[5]);
        out.push({ label: nName, sub: n[3] === "k" ? "Keystone" : "Notable", kind: "Passive", run: () => {
          jumpTreeNode(n[0]);
        }});
        if (++count >= 1600) break;
      }
    }
    const cat = (window.POE2_CONFIG_CALCS && window.POE2_CONFIG_CALCS.getConfigCatalog) ? window.POE2_CONFIG_CALCS.getConfigCatalog() : [];
    for (const c of cat) {
      out.push({ label: c.label, sub: `Config · ${c.group}`, kind: "Config", run: () => {
        if (window.POE2_CONFIG_CALCS && window.POE2_CONFIG_CALCS.focusConfigKey) window.POE2_CONFIG_CALCS.focusConfigKey(c.key);
      }});
    }
    return out;
  }

  function filteredCmdk() {
    const q = cmdk.query.trim().toLowerCase();
    const res = !q ? cmdk.items.slice(0, 32)
      : cmdk.items.filter(x => x.label.toLowerCase().includes(q) || x.sub.toLowerCase().includes(q)).slice(0, 36);
    if (cmdk.activeIdx >= res.length) cmdk.activeIdx = 0;
    return res;
  }

  function renderCmdkList() {
    const modal = document.getElementById("wbCmdkModal");
    const ul = modal && modal.querySelector("#wbCmdkList");
    if (!ul) return;
    const rows = filteredCmdk();
    ul.innerHTML = rows.length
      ? rows.map((x, i) => `<button type="button" class="wb-cmdk-item" role="option" data-cmdk-idx="${i}" aria-selected="${i === cmdk.activeIdx}">
          <span class="wb-cmdk-lbl">${esc(x.label)}</span><span class="wb-cmdk-meta">${esc(x.sub)}</span>
        </button>`).join("")
      : `<div class="wb-cmdk-empty note">No matches for "${esc(cmdk.query)}"</div>`;
    const active = ul.querySelector('[aria-selected="true"]');
    if (active && active.scrollIntoView) active.scrollIntoView({ block: "nearest" });
  }

  function openCmdk() {
    const modal = document.getElementById("wbCmdkModal");
    if (!modal) return;
    cmdk.open = true; cmdk.query = ""; cmdk.activeIdx = 0; cmdk.items = buildCmdkIndex();
    modal.hidden = false;
    modal.innerHTML = `<div class="wb-cmdk-dialog" role="dialog" aria-modal="true" aria-label="Search build and commands">
      <input id="wbCmdkInput" class="wb-cmdk-input" type="search" placeholder="Search views, gear, gems, keystones, or config toggles…" autocomplete="off" aria-controls="wbCmdkList">
      <div id="wbCmdkList" class="wb-cmdk-list" role="listbox"></div>
      <div class="wb-cmdk-foot note"><kbd>↑</kbd><kbd>↓</kbd> navigate · <kbd>Enter</kbd> open · <kbd>Esc</kbd> close</div>
    </div>`;
    renderCmdkList();
    const inp = modal.querySelector("#wbCmdkInput");
    if (inp) {
      inp.focus();
      inp.oninput = () => { cmdk.query = inp.value; cmdk.activeIdx = 0; renderCmdkList(); };
    }
  }

  function closeCmdk() {
    const modal = document.getElementById("wbCmdkModal");
    cmdk.open = false;
    if (modal) { modal.hidden = true; modal.innerHTML = ""; }
  }

  function execCmdkIdx(idx) {
    const rows = filteredCmdk();
    const pick = rows[idx];
    if (!pick) return;
    closeCmdk();
    pick.run();
  }

  function wireGlobal() {
    document.addEventListener("click", e => {
      const t = e.target && e.target.closest ? e.target : null;
      if (!t) return;
      if (t.closest("#wbCmdkBtn")) { openCmdk(); return; }
      const item = t.closest("[data-cmdk-idx]");
      if (item) { execCmdkIdx(+item.dataset.cmdkIdx); return; }
      if (e.target.id === "wbCmdkModal") closeCmdk();
    });
    document.addEventListener("keydown", e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (cmdk.open) closeCmdk(); else openCmdk();
        return;
      }
      if (!cmdk.open) return;
      if (e.key === "Escape") { e.preventDefault(); closeCmdk(); }
      else if (e.key === "ArrowDown") {
        e.preventDefault();
        const len = filteredCmdk().length;
        if (len) { cmdk.activeIdx = (cmdk.activeIdx + 1) % len; renderCmdkList(); }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const len = filteredCmdk().length;
        if (len) { cmdk.activeIdx = (cmdk.activeIdx - 1 + len) % len; renderCmdkList(); }
      } else if (e.key === "Enter") {
        e.preventDefault(); execCmdkIdx(cmdk.activeIdx);
      }
    });
    document.addEventListener("poe2:tab-change", e => { if (e && e.detail && e.detail.tab === "compare") renderCompare(); });
    document.addEventListener("poe2:result-change", renderCompare);
    document.addEventListener("poe2:icons-ready", e => {
      if (!e || !e.detail || e.detail.bundle === "items") {
        const host = document.getElementById("view-compare");
        if (host && host.innerHTML) renderCompare();
      }
    });
    renderCompare();
  }

  async function setCompareB(pobCode, label) {
    const code = String(pobCode || "").trim();
    if (!code) return null;
    let built = null;
    const api = window.POE2_API;
    if (api && typeof api.inspectPobBuild === "function") {
      const res = await api.inspectPobBuild({ pobCode: code, label });
      if (res && res.row) built = normFromRow(res.row, `roster:${label || code.slice(0, 10)}`, label || res.row.characterName || res.row.label || "Saved Snapshot");
      else if (res && res.inspector) built = normFromEval(res, `roster:${label || code.slice(0, 10)}`, label || "Saved Snapshot");
    } else if (api && typeof api.evalPobConfig === "function") {
      const res = await api.evalPobConfig({ pobCode: code, configPatch: {} });
      built = normFromEval(res, `roster:${label || code.slice(0, 10)}`, label || "Saved Snapshot");
    }
    if (!built) throw new Error("Could not load Build B for comparison.");
    cmpState.customBuilds = cmpState.customBuilds.filter(x => x.id !== built.id);
    cmpState.customBuilds.unshift(built);
    const all = collectBuilds();
    if (!cmpState.idA || cmpState.idA === built.id || !all.some(x => x.id === cmpState.idA)) {
      const base = all.find(x => x.id !== built.id) || built;
      cmpState.idA = base.id;
    }
    cmpState.idB = built.id;
    if (window.POE2_SHELL) window.POE2_SHELL.showView("compare", true);
    renderCompare();
    return built;
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wireGlobal);
  else wireGlobal();

  const api = { renderCompare, openCmdk, closeCmdk, collectBuilds, getCmdkItems: buildCmdkIndex, setCompareB };
  if (typeof window !== "undefined") {
    window.POE2_COMPARE_CMDK = api;
    window.POE2_COMPARE_SET_B = setCompareB;
  }
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
