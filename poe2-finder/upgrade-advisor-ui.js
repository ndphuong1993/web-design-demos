"use strict";
/* Phase 10: Preset-Driven Build Upgrade Advisor UI (Solved Exile Parity+).
   Renders the Lab Upgrades sub-tab and the Overview quick preset strip.
   Zero raw colors, zero network calls on preset/category switch. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const arr = v => Array.isArray(v) ? v : [];
  const pct = (v, digits = 1) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return "—";
    return `${n >= 0 ? "+" : ""}${n.toFixed(digits)}%`;
  };
  const fmtRawPct = (v, digits = 1) => {
    const n = Number(v);
    return Number.isFinite(n) ? `${n.toFixed(digits)}%` : "—";
  };

  const PRESETS = [
    { key: "damage", label: "Damage" },
    { key: "balanced", label: "Balanced" },
    { key: "survival", label: "Survival" },
    { key: "fix_deficits", label: "Fix Deficits" },
  ];
  const CATEGORIES = [
    { key: "all", label: "All" },
    { key: "passives", label: "Passives" },
    { key: "supports", label: "Supports" },
    { key: "jewels", label: "Jewels & Anoint" },
    { key: "buffs", label: "Buffs" },
  ];
  const SUBKIND_META = {
    notable: { label: "Notable", cls: "is-notable" },
    keystone: { label: "Keystone", cls: "is-keystone" },
    support: { label: "Support", cls: "is-support" },
    anoint: { label: "Anoint", cls: "is-anoint" },
    jewel_socket: { label: "Jewel", cls: "is-jewel" },
    rune_fix: { label: "Rune Fix", cls: "is-rune" },
    spirit_buff: { label: "Spirit", cls: "is-spirit" },
  };
  const DEFICIT_LABELS = {
    fire_res: "Fire Res", cold_res: "Cold Res", lightning_res: "Light Res",
    chaos_res: "Chaos Res", str: "STR", dex: "DEX", int: "INT",
    str_attr: "STR", dex_attr: "DEX", int_attr: "INT",
    spirit: "Spirit", mana_regen: "Mana Regen", life: "Life", ehp: "EHP",
  };
  const GLYPH = {
    spark: `<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 1.5L3.5 9H8l-.5 5.5 5-7.5H8l.5-5.5z"/></svg>`,
    alert: `<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2L1.5 13.5h13L8 2z"/><path d="M8 6.5v3.5M8 11.8v.1"/></svg>`,
    tree: `<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="8" cy="4" r="2"/><circle cx="4" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><path d="M7 5.7L5 10.3M9 5.7l2 4.6"/></svg>`,
    arrow: `<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h10M9.5 4.5L13 8l-3.5 3.5"/></svg>`,
    chev: `<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4l4 4-4 4"/></svg>`,
    bag: `<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5.5h10l-.8 8H3.8L3 5.5z"/><path d="M5.5 5.5V4a2.5 2.5 0 015 0v1.5"/></svg>`,
  };

  let cachedTreeRef = null;
  let cachedNodeMap = null;

  function normPreset(p) {
    const s = String(p || "balanced").toLowerCase();
    if (s === "dps" || s === "damage") return "damage";
    if (s === "ehp" || s === "survival") return "survival";
    if (s === "fix_deficits" || s === "deficits") return "fix_deficits";
    return "balanced";
  }

  function normCategory(c) {
    const s = String(c || "all").toLowerCase();
    if (s === "passives" || s === "supports" || s === "jewels" || s === "buffs") return s;
    return "all";
  }

  function getTreeNodeStats(nodeId) {
    if (nodeId == null) return [];
    const TD = typeof window !== "undefined" ? window.POE2_TREE_DATA : null;
    if (!TD || !Array.isArray(TD.nodes)) return [];
    if (cachedTreeRef !== TD || !cachedNodeMap) {
      cachedTreeRef = TD;
      cachedNodeMap = new Map();
      for (let i = 0; i < TD.nodes.length; i++) {
        cachedNodeMap.set(+TD.nodes[i][0], TD.nodes[i]);
      }
    }
    const node = cachedNodeMap.get(+nodeId);
    if (!node) return [];
    const raw = node[6];
    if (Array.isArray(raw)) return raw.map(x => String(x || "").trim()).filter(Boolean);
    return String(raw || "").split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  }

  function scoreItemForPreset(item, preset) {
    const p = normPreset(preset);
    if (item && item.scores && Number.isFinite(+item.scores[p])) return +item.scores[p];
    const dps = Number(item && item.dpsGainPct) || 0;
    const ehp = Number(item && item.ehpGainPct) || 0;
    const pts = Math.max(1, Number(item && item.costPoints) || 1);
    const perDps = Number.isFinite(+(item && item.perPointDpsPct)) ? +item.perPointDpsPct : dps / pts;
    const perEhp = Number.isFinite(+(item && item.perPointEhpPct)) ? +item.perPointEhpPct : ehp / pts;
    const fixCount = arr(item && item.fixesDeficits).length;
    const defBonus = Number.isFinite(+(item && item.deficitBonus))
      ? +item.deficitBonus
      : (fixCount ? 18 * fixCount : 0);
    if (p === "damage") return dps + ehp * 0.12;
    if (p === "survival") return ehp + dps * 0.12;
    if (p === "fix_deficits") return defBonus + perDps * 0.65 + perEhp * 0.65;
    return perDps + perEhp;
  }

  function normalizeOneItem(raw, fallbackIdx) {
    const it = raw || {};
    const dps = Number(it.dpsGainPct) || 0;
    const ehp = Number(it.ehpGainPct) || 0;
    const pts = Number.isFinite(+it.costPoints) ? Math.max(0, +it.costPoints) : 0;
    const effPts = Math.max(1, pts);
    const fixes = arr(it.fixesDeficits).filter(Boolean).map(String);
    const detailLines = arr(it.detailLines).map(String).filter(Boolean);
    const catRaw = String(it.category || "").toLowerCase();
    const category = (catRaw === "passives" || catRaw === "supports" || catRaw === "jewels" || catRaw === "buffs")
      ? catRaw
      : "passives";
    const subKind = SUBKIND_META[it.subKind] ? it.subKind : (category === "supports" ? "support" : "notable");
    const norm = {
      id: String(it.id || `upg_${fallbackIdx}`),
      category,
      subKind,
      title: String(it.title || it.name || "Upgrade"),
      subtitle: String(it.subtitle || ""),
      nodeId: it.nodeId != null && Number.isFinite(+it.nodeId) ? +it.nodeId : null,
      pathNodeIds: arr(it.pathNodeIds).map(Number).filter(Number.isFinite),
      costPoints: pts,
      spiritCost: Number.isFinite(+it.spiritCost) ? Math.max(0, +it.spiritCost) : 0,
      slot: it.slot ? String(it.slot) : null,
      dpsGainPct: dps,
      ehpGainPct: ehp,
      perPointDpsPct: Number.isFinite(+it.perPointDpsPct) ? +it.perPointDpsPct : dps / effPts,
      perPointEhpPct: Number.isFinite(+it.perPointEhpPct) ? +it.perPointEhpPct : ehp / effPts,
      fixesDeficits: fixes,
      deficitBonus: Number.isFinite(+it.deficitBonus) ? +it.deficitBonus : 0,
      tradeoffWarning: it.tradeoffWarning ? String(it.tradeoffWarning) : null,
      detailLines,
      scores: it.scores && typeof it.scores === "object" ? Object.assign({}, it.scores) : {},
    };
    for (const p of PRESETS) {
      if (!Number.isFinite(+norm.scores[p.key])) {
        norm.scores[p.key] = scoreItemForPreset(norm, p.key);
      }
    }
    return norm;
  }

  function synthesizeFallbackItems(audit) {
    const out = [];
    const pp = (audit && audit.passivePower) || {};
    arr(pp.upgrades).forEach((u, i) => {
      if (!u) return;
      const pts = Math.max(1, Number(u.pointsCost) || 1);
      const isKs = u.isKeystone || u.nodeType === "k" || u.kind === "keystone";
      const stats = Array.isArray(u.stats) ? u.stats : (u.stats ? [String(u.stats)] : []);
      out.push(normalizeOneItem({
        id: `passive_${u.nodeId ?? i}`,
        category: "passives",
        subKind: isKs ? "keystone" : "notable",
        title: u.name || `Passive #${u.nodeId}`,
        subtitle: `${pts} passive point${pts === 1 ? "" : "s"} · Reachable ${isKs ? "keystone" : "notable"}`,
        nodeId: u.nodeId,
        pathNodeIds: u.pathNodeIds,
        costPoints: pts,
        dpsGainPct: Number(u.dpsGainPct) || 0,
        ehpGainPct: Number(u.ehpGainPct) || 0,
        detailLines: stats,
      }, i));
    });
    arr(audit && audit.supportUpgrades).forEach((s, i) => {
      if (!s) return;
      out.push(normalizeOneItem({
        id: `support_${s.supportName || i}`,
        category: "supports",
        subKind: "support",
        title: s.supportName || s.name || "Support Gem",
        subtitle: s.replaces ? `Support swap · Replaces ${s.replaces}` : "Support gem addition",
        costPoints: 0,
        dpsGainPct: Number(s.dpsGainPct) || 0,
        ehpGainPct: Number(s.ehpGainPct) || 0,
      }, 1000 + i));
    });
    return out;
  }

  const isSpiritDeficit = d => !!(d && (d.id === "deficit_spirit_over" || d.kind === "spirit"));

  function liveSpiritState(row) {
    const sp = (row && row.spirit) || (row && row.inspector && row.inspector.spirit) || null;
    if (!sp || typeof sp !== "object") return null;
    const total = Number(sp.total) || 0;
    const reserved = Number(sp.reserved) || 0;
    const hasUnres = sp.unreserved !== null && sp.unreserved !== undefined && sp.unreserved !== "";
    const unreserved = hasUnres ? Number(sp.unreserved) : (total - reserved);
    if (!total && !reserved && !(Number.isFinite(unreserved) && unreserved < 0)) return null;
    const isOver = (Number.isFinite(unreserved) && unreserved < 0) || reserved > total;
    const isOk = !isOver && ((Number.isFinite(unreserved) && unreserved >= 0) || reserved <= total);
    return { total, reserved, unreserved, isOver, isOk };
  }

  function makeSpiritDeficit(sp) {
    const over = Math.max(0, Math.round(sp.reserved - sp.total));
    return {
      id: "deficit_spirit_over",
      kind: "spirit",
      severity: "critical",
      title: "Spirit Over-Reserved",
      detail: `${Math.round(sp.reserved)} / ${Math.round(sp.total)} Spirit reserved (${over} over cap).`,
      suggestedAction: "Disable an aura/meta/minion skill or add Spirit.",
    };
  }

  function applyLiveSpiritDeficits(deficits, row, hasFullAudit) {
    const list = arr(deficits).filter(Boolean);
    const sp = liveSpiritState(row);
    if (!sp) return list;
    if (sp.isOk) return list.filter(d => !isSpiritDeficit(d));
    if (sp.isOver && !hasFullAudit && !list.some(isSpiritDeficit)) return [makeSpiritDeficit(sp), ...list];
    return list;
  }

  function normalizeAdvisorItems(audit, liveRow) {
    const adv = audit && audit.upgradeAdvisor;
    const hasFullAudit = !!(audit && audit.isFullAudit !== false && (adv || audit.mode === "pob_audit"));
    const rawItems = adv && Array.isArray(adv.items)
      ? adv.items.map((it, i) => normalizeOneItem(it, i))
      : synthesizeFallbackItems(audit);
    const counts = { all: rawItems.length, passives: 0, supports: 0, jewels: 0, buffs: 0 };
    for (const it of rawItems) {
      if (counts[it.category] != null) counts[it.category] += 1;
    }
    const baseDeficits = arr(audit && audit.deficits).filter(Boolean);
    const deficits = applyLiveSpiritDeficits(baseDeficits, liveRow || audit, hasFullAudit);
    const critical = deficits.filter(d => d.severity === "critical" || d.severity === "warning");
    const opportunities = deficits.filter(d => d.severity === "opportunity");
    const deficitChanged = deficits.length !== baseDeficits.length;
    const deficitCount = (!deficitChanged && adv && Number.isFinite(+adv.deficitCount)) ? +adv.deficitCount : critical.length;
    const opportunityCount = (adv && Number.isFinite(+adv.opportunityCount)) ? +adv.opportunityCount : opportunities.length;
    const recommendedPreset = normPreset(
      (adv && adv.recommendedPreset) || (critical.length ? "fix_deficits" : "balanced")
    );
    return {
      defaultPreset: normPreset((adv && adv.defaultPreset) || "balanced"),
      recommendedPreset,
      hasCriticalDeficits: !!(deficitChanged ? critical.some(d => d.severity === "critical") : (adv ? adv.hasCriticalDeficits : critical.some(d => d.severity === "critical"))),
      deficitCount,
      opportunityCount,
      deficits,
      critical,
      opportunities,
      counts,
      items: rawItems,
    };
  }

  function deficitPillLabel(code) {
    if (DEFICIT_LABELS[code]) return DEFICIT_LABELS[code];
    return String(code || "").replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
  }

  function deficitStripHTML(model, activePreset) {
    if (!model.critical.length && !model.opportunities.length) return "";
    const showCta = model.critical.length > 0 && activePreset !== "fix_deficits";
    const critHTML = model.critical.map(d => {
      const sev = d.severity === "critical" ? "critical" : "warning";
      const missTxt = (d.current != null && d.target != null)
        ? `${Math.round(+d.current)}% / ${Math.round(+d.target)}%${d.missing != null ? ` (missing ${Math.round(+d.missing)}%)` : ""}`
        : "";
      return `<div class="lab-deficit-item is-${sev}">
        <span class="lab-deficit-sev">${esc(sev === "critical" ? "Critical" : "Warning")}</span>
        <div class="lab-deficit-copy">
          <strong>${esc(d.title || "Build Deficit")}</strong>
          <span>${esc(d.detail || missTxt)}</span>
          ${d.suggestedAction ? `<small>${esc(d.suggestedAction)}</small>` : ""}
        </div>
      </div>`;
    }).join("");
    const oppHTML = model.opportunities.length
      ? `<div class="lab-opp-row" aria-label="Optimization opportunities">${
          model.opportunities.map(o => `<span class="lab-opp-chip" title="${esc(o.detail || o.suggestedAction || "")}">${esc(o.title || "Opportunity")}</span>`).join("")
        }</div>`
      : "";
    return `<div class="lab-deficit-strip${model.critical.length ? " has-critical" : " is-opps-only"}" role="region" aria-label="Build health and deficits">
      <div class="lab-deficit-head">
        <span class="lab-deficit-heading">${GLYPH.alert} Build Health ${model.critical.length ? `· ${model.critical.length} Deficit${model.critical.length === 1 ? "" : "s"}` : `· ${model.opportunities.length} Opportunit${model.opportunities.length === 1 ? "y" : "ies"}`}</span>
        ${showCta ? `<button type="button" class="lab-deficit-cta" data-upg-preset="fix_deficits">Prioritize Fixes ${GLYPH.arrow}</button>` : ""}
      </div>
      ${critHTML}
      ${oppHTML}
    </div>`;
  }

  function metricBlockHTML(item, preset) {
    const dpsCls = item.dpsGainPct > 0.05 ? "delta-pos" : (item.dpsGainPct < -0.05 ? "delta-neg" : "lab-metric-flat");
    const ehpCls = item.ehpGainPct > 0.05 ? "delta-pos" : (item.ehpGainPct < -0.05 ? "delta-neg" : "lab-metric-flat");
    let main = "";
    let perPt = "";
    if (preset === "damage") {
      main = `<b class="lab-upg-primary ${dpsCls}">${esc(pct(item.dpsGainPct))} DPS</b>`;
      if (Math.abs(item.ehpGainPct) >= 0.1) main += `<span class="lab-upg-secondary ${ehpCls}">${esc(pct(item.ehpGainPct))} EHP</span>`;
      if (item.costPoints > 1) perPt = `${fmtRawPct(item.perPointDpsPct)} DPS/pt`;
    } else if (preset === "survival") {
      main = `<b class="lab-upg-primary ${ehpCls}">${esc(pct(item.ehpGainPct))} EHP</b>`;
      if (Math.abs(item.dpsGainPct) >= 0.1) main += `<span class="lab-upg-secondary ${dpsCls}">${esc(pct(item.dpsGainPct))} DPS</span>`;
      if (item.costPoints > 1) perPt = `${fmtRawPct(item.perPointEhpPct)} EHP/pt`;
    } else {
      main = `<span class="lab-upg-dual"><b class="${dpsCls}">${esc(pct(item.dpsGainPct))} DPS</b><span class="lab-upg-sep">/</span><b class="${ehpCls}">${esc(pct(item.ehpGainPct))} EHP</b></span>`;
      if (item.costPoints > 1) perPt = `${fmtRawPct(item.perPointDpsPct + item.perPointEhpPct)}/pt`;
    }
    if (!perPt && item.spiritCost > 0) perPt = `${item.spiritCost} Spirit`;
    else if (!perPt && item.costPoints === 0 && item.subKind === "anoint") perPt = "0 pts";
    return `<div class="lab-upg-right">${main}${perPt ? `<span class="lab-upg-perpt">${esc(perPt)}</span>` : ""}</div>`;
  }

  function rowHTML(item, preset) {
    const meta = SUBKIND_META[item.subKind] || { label: "Upgrade", cls: "is-notable" };
    const lines = item.detailLines.length ? item.detailLines : getTreeNodeStats(item.nodeId);
    const fixTags = item.fixesDeficits.map(d => `<span class="lab-upg-fix-pill">Fixes ${esc(deficitPillLabel(d))}</span>`).join("");
    const warnTag = item.tradeoffWarning ? `<span class="lab-upg-warn-pill">${esc(item.tradeoffWarning)}</span>` : "";
    const metaParts = [];
    if (item.costPoints > 0) metaParts.push(`${item.costPoints} passive pt${item.costPoints === 1 ? "" : "s"}`);
    else if (item.subKind === "anoint") metaParts.push("0 passive points (Amulet anoint)");
    if (item.spiritCost > 0) metaParts.push(`${item.spiritCost} Spirit reservation`);
    if (item.pathNodeIds.length > 1) metaParts.push(`Path length: ${item.pathNodeIds.length} nodes`);
    if (item.slot) metaParts.push(`Slot: ${item.slot}`);
    const actions = [];
    if (item.nodeId != null) {
      actions.push(`<button type="button" class="lab-upg-act" data-lab-focus="${esc(item.nodeId)}">${GLYPH.tree} Focus on Tree</button>`);
    }
    if (item.slot) {
      actions.push(`<button type="button" class="lab-upg-act" data-lab-jump-market="${esc(item.slot)}">${GLYPH.bag} Find Slot Upgrade</button>`);
    }
    return `<details class="lab-upg-row${item.fixesDeficits.length ? " is-fix" : ""}">
      <summary class="lab-upg-summary">
        <div class="lab-upg-left">
          <span class="lab-upg-kind ${meta.cls}">${esc(meta.label)}</span>
          <div class="lab-upg-info">
            <div class="lab-upg-title">${esc(item.title)}</div>
            ${item.subtitle ? `<div class="lab-upg-sub">${esc(item.subtitle)}</div>` : ""}
            ${(fixTags || warnTag) ? `<div class="lab-upg-tags">${fixTags}${warnTag}</div>` : ""}
          </div>
        </div>
        ${metricBlockHTML(item, preset)}
        <span class="lab-upg-chev" aria-hidden="true">${GLYPH.chev}</span>
      </summary>
      <div class="lab-upg-body">
        ${lines.length ? `<ul class="lab-upg-stats">${lines.map(l => `<li>${esc(l)}</li>`).join("")}</ul>` : `<p class="lab-upg-empty">Detailed modifier lines were not included in this snapshot.</p>`}
        ${metaParts.length ? `<div class="lab-upg-meta">${esc(metaParts.join(" · "))}</div>` : ""}
        ${actions.length ? `<div class="lab-upg-actions">${actions.join("")}</div>` : ""}
      </div>
    </details>`;
  }

  function renderLabUpgrades(audit, labState) {
    const model = normalizeAdvisorItems(audit);
    const preset = normPreset(labState && labState.upgMetric);
    const cat = normCategory(labState && labState.upgKind);
    const filtered = model.items
      .filter(it => cat === "all" || it.category === cat)
      .slice()
      .sort((a, b) => scoreItemForPreset(b, preset) - scoreItemForPreset(a, preset));

    const presetHTML = `<div class="lab-preset-bar" role="group" aria-label="Upgrade ranking preset">${
      PRESETS.map(p => {
        const active = preset === p.key;
        const badge = p.key === "fix_deficits" && model.deficitCount > 0
          ? `<span class="lab-preset-badge" aria-label="${model.deficitCount} deficits">${model.deficitCount}</span>`
          : "";
        return `<button type="button" class="lab-preset-btn${p.key === "fix_deficits" && model.deficitCount > 0 ? " has-deficit" : ""}" data-upg-preset="${p.key}" aria-pressed="${active}">${esc(p.label)}${badge}</button>`;
      }).join("")
    }</div>`;

    const catHTML = `<div class="lab-cat-pills" role="group" aria-label="Upgrade category filter">${
      CATEGORIES.map(c => {
        const cnt = model.counts[c.key] || 0;
        return `<button type="button" class="lab-cat-pill" data-upg-cat="${c.key}" aria-pressed="${cat === c.key}">${esc(c.label)} <span class="lab-cat-count">(${cnt})</span></button>`;
      }).join("")
    }</div>`;

    const listHTML = filtered.length
      ? `<div class="lab-upg-list">${filtered.map(it => rowHTML(it, preset)).join("")}</div>`
      : `<div class="lab-upg-empty-box">No ${cat === "all" ? "" : esc(cat) + " "}upgrades reported for this build.</div>`;

    return `${deficitStripHTML(model, preset)}${presetHTML}${catHTML}${listHTML}`;
  }

  function detectLiveDeficits(activeRow, cachedAudit) {
    if (cachedAudit) {
      const m = normalizeAdvisorItems(cachedAudit, activeRow);
      return {
        count: m.deficitCount,
        shortText: m.critical.slice(0, 2).map(d => d.title).join(" · "),
        deficits: m.deficits,
      };
    }
    if (!activeRow) return { count: 0, shortText: "", deficits: [] };
    const lows = [];
    const deficits = [];
    const sp = liveSpiritState(activeRow);
    if (sp && sp.isOver) {
      deficits.push(makeSpiritDeficit(sp));
      lows.push(`Spirit ${Math.round(sp.reserved)}/${Math.round(sp.total)}`);
    }
    const ovRes = (activeRow.inspector && activeRow.inspector.overcapResists)
      || (activeRow.calcsBreakdown && activeRow.calcsBreakdown.defences && activeRow.calcsBreakdown.defences.resists)
      || null;
    if (ovRes && typeof ovRes === "object") {
      for (const [k, lb] of [["fire", "Fire"], ["cold", "Cold"], ["lightning", "Light"]]) {
        const e = ovRes[k];
        if (!e) continue;
        const cur = Number(e.current);
        const cap = Number(e.cap ?? 75);
        if (Number.isFinite(cur) && cur < cap) lows.push(`${lb} ${Math.round(cur)}%`);
      }
    } else if (Array.isArray(activeRow.resists) && activeRow.resists.length >= 3) {
      const names = ["Fire", "Cold", "Light"];
      for (let i = 0; i < 3; i++) {
        const v = Number(activeRow.resists[i]);
        if (Number.isFinite(v) && v < 75) lows.push(`${names[i]} ${Math.round(v)}%`);
      }
    }
    return { count: lows.length, shortText: lows.join(", "), deficits };
  }

  function renderOverviewStrip(hostEl, ctx) {
    if (!hostEl) return;
    const o = ctx || {};
    const activeRow = o.activeRow || null;
    const cachedAudit = o.cachedAudit || null;
    if (!activeRow && !cachedAudit) {
      hostEl.hidden = true;
      hostEl.innerHTML = "";
      return;
    }
    hostEl.hidden = false;
    const model = cachedAudit ? normalizeAdvisorItems(cachedAudit, activeRow) : null;
    const liveDef = detectLiveDeficits(activeRow, cachedAudit);
    const activePreset = model ? model.recommendedPreset : "balanced";
    const presetPills = PRESETS.map(p => {
      const badge = p.key === "fix_deficits" && liveDef.count > 0
        ? `<span class="lab-preset-badge">${liveDef.count}</span>`
        : "";
      const rec = model && p.key === activePreset ? " is-recommended" : "";
      return `<button type="button" class="wb-ov-upg-pill${rec}${p.key === "fix_deficits" && liveDef.count > 0 ? " has-deficit" : ""}" data-ov-upg-preset="${p.key}">${esc(p.label)}${badge}</button>`;
    }).join("");

    let tailHTML = "";
    if (model) {
      const top = model.items.slice()
        .sort((a, b) => scoreItemForPreset(b, activePreset) - scoreItemForPreset(a, activePreset))
        .slice(0, 3);
      const chips = top.map(it => {
        const gain = activePreset === "survival"
          ? `${pct(it.ehpGainPct)} EHP`
          : activePreset === "damage"
            ? `${pct(it.dpsGainPct)} DPS`
            : `${pct(it.dpsGainPct)} DPS / ${pct(it.ehpGainPct)} EHP`;
        return `<button type="button" class="wb-ov-upg-chip" data-ov-upg-preset="${esc(activePreset)}" title="${esc(it.subtitle || it.title)}">
          <span class="wb-ov-upg-chip-name">${esc(it.title)}</span>
          <span class="wb-ov-upg-chip-gain">${esc(gain)}</span>
        </button>`;
      }).join("");
      tailHTML = `<div class="wb-ov-upg-previews">${chips}<button type="button" class="wb-ov-link-btn" data-ov-upg-open="${esc(activePreset)}">Open Full Lab ${GLYPH.arrow}</button></div>`;
    } else {
      const hint = liveDef.shortText
        ? `${esc(liveDef.shortText)} · Click a preset to run PoB2 upgrade simulation`
        : "Click a preset to run PoB2 upgrade simulation";
      tailHTML = `<span class="wb-ov-upg-hint">${hint}</span>`;
    }

    hostEl.innerHTML = `<div class="wb-ov-upg-row">
      <span class="wb-ov-upg-label">${GLYPH.spark} Suggest Upgrades</span>
      <div class="wb-ov-upg-presets" role="group" aria-label="Quick upgrade presets">${presetPills}</div>
      ${tailHTML}
    </div>`;
  }

  function bindLabUpgradeEvents(root, cbs) {
    if (!root || !cbs) return;
    root.querySelectorAll("[data-upg-preset]").forEach(b => {
      b.onclick = ev => {
        ev.preventDefault();
        if (typeof cbs.onPreset === "function") cbs.onPreset(normPreset(b.dataset.upgPreset));
      };
    });
    root.querySelectorAll("[data-upg-cat]").forEach(b => {
      b.onclick = ev => {
        ev.preventDefault();
        if (typeof cbs.onCategory === "function") cbs.onCategory(normCategory(b.dataset.upgCat));
      };
    });
    root.querySelectorAll("[data-lab-focus]").forEach(b => {
      b.onclick = ev => {
        ev.preventDefault();
        if (typeof cbs.onFocusNode === "function") cbs.onFocusNode(+b.dataset.labFocus);
      };
    });
    root.querySelectorAll("[data-lab-jump-market]").forEach(b => {
      b.onclick = ev => {
        ev.preventDefault();
        if (typeof cbs.onJumpMarket === "function") cbs.onJumpMarket(b.dataset.labJumpMarket);
      };
    });
  }

  function bindOverviewStripEvents(hostEl) {
    if (!hostEl || hostEl.dataset.ovUpgBound === "1") return;
    hostEl.dataset.ovUpgBound = "1";
    hostEl.addEventListener("click", e => {
      const t = e.target && e.target.closest ? e.target : null;
      if (!t) return;
      const pBtn = t.closest("[data-ov-upg-preset]");
      if (pBtn) {
        const preset = normPreset(pBtn.dataset.ovUpgPreset);
        if (window.POE2_LAB && typeof window.POE2_LAB.openWithPreset === "function") {
          window.POE2_LAB.openWithPreset(preset);
        }
        return;
      }
      const openBtn = t.closest("[data-ov-upg-open]");
      if (openBtn) {
        const preset = normPreset(openBtn.dataset.ovUpgOpen);
        if (window.POE2_LAB && typeof window.POE2_LAB.openWithPreset === "function") {
          window.POE2_LAB.openWithPreset(preset);
        }
      }
    });
  }

  window.POE2_UPGRADE_ADVISOR = {
    renderLabUpgrades,
    renderOverviewStrip,
    bindLabUpgradeEvents,
    bindOverviewStripEvents,
    normalizeAdvisorItems,
    detectLiveDeficits,
    scoreItemForPreset,
  };
})();
