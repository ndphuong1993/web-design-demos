"use strict";
/* Phase 5D: The Lab 4-Tab Content Renderers (Upgrades, Weakest, Stat Scaling, Safe Market Upgrades) */
window.POE2_LAB_TABS = (() => {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = u => (typeof window !== "undefined" && window.safeUrl)
    ? window.safeUrl(u)
    : (typeof u === "string" && /^https?:\/\//i.test(u.trim()) ? u.trim() : "");
  const arr = v => Array.isArray(v) ? v : [];
  const pct = v => {
    const n = Number(v);
    if (!Number.isFinite(n)) return "—";
    return `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`;
  };
  const LEAGUES = ["Conquerors of Wraeclast", "HC Conquerors of Wraeclast", "Standard", "Hardcore"];
  const UPGRADE_SLOTS = ["Weapon 1", "Weapon 2", "Helmet", "Body Armour",
    "Gloves", "Boots", "Amulet", "Ring 1", "Ring 2", "Belt"];

  function upgradesTabHTML(audit, labState) {
    if (window.POE2_UPGRADE_ADVISOR && typeof window.POE2_UPGRADE_ADVISOR.renderLabUpgrades === "function") {
      return window.POE2_UPGRADE_ADVISOR.renderLabUpgrades(audit, labState);
    }
    const pp = (audit && audit.passivePower) || {};
    const metric = labState.upgMetric, kind = labState.upgKind;
    const scoreOf = u => (metric === "damage" || metric === "dps") ? (Number(u.dpsGainPct) || 0)
      : (metric === "survival" || metric === "ehp") ? (Number(u.ehpGainPct) || 0)
      : (Number(u.perPointGainPct ?? u.perPointBalancedPct ?? u.score ?? u.balancedGainPct) || 0);
    const passives = arr(pp.upgrades).slice().sort((a, b) => scoreOf(b) - scoreOf(a));
    const supports = arr(audit && audit.supportUpgrades).slice().sort((a, b) => {
      const sa = (metric === "survival" || metric === "ehp") ? (+a.ehpGainPct || 0) : (+a.dpsGainPct || 0);
      const sb = (metric === "survival" || metric === "ehp") ? (+b.ehpGainPct || 0) : (+b.dpsGainPct || 0);
      return sb - sa;
    });
    const pill = (grp, val, label, cur) => `<button type="button" class="lab-pill-btn"
      data-lab-filter="${grp}" data-val="${val}" aria-pressed="${cur === val}">${esc(label)}</button>`;
    let rows = "";
    if (kind === "all" || kind === "passives") {
      rows += passives.map(u => {
        const perPt = u.perPointGainPct ?? u.perPointBalancedPct;
        return `<button type="button" class="lab-card-row clickable" data-lab-focus="${esc(u.nodeId)}">
        <div class="lab-card-head">
          <strong>${esc(u.name)} <span class="note">(${esc(u.pointsCost || 1)} pt)</span></strong>
          <span><b class="delta-pos">${esc(pct(u.dpsGainPct))} DPS</b> · <b class="delta-pos">${esc(pct(u.ehpGainPct))} EHP</b>${
            Number.isFinite(+perPt) ? ` · ${(+perPt).toFixed(1)}%/pt` : ""}</span>
        </div>
        ${u.stats ? `<div class="note">${esc(Array.isArray(u.stats) ? u.stats.join(" · ") : u.stats)}</div>` : ""}
      </button>`;
      }).join("");
    }
    if (kind === "all" || kind === "supports") {
      rows += supports.map(s => `<div class="lab-card-row">
        <div class="lab-card-head">
          <strong>Support: ${esc(s.supportName)} ${s.replaces ? `<span class="note">replaces ${esc(s.replaces)}</span>` : ""}</strong>
          <span><b class="delta-pos">${esc(pct(s.dpsGainPct))} DPS</b>${
            Number.isFinite(+s.ehpGainPct) && Math.abs(+s.ehpGainPct) >= 0.1 ? ` · ${esc(pct(s.ehpGainPct))} EHP` : ""}</span>
        </div>
      </div>`).join("");
    }
    return `<div class="lab-filter-bar">
      <div class="lab-pill-group" role="group" aria-label="Upgrade objective">
        ${pill("metric", "balanced", "Balanced", metric)}
        ${pill("metric", "damage", "Damage", metric)}
        ${pill("metric", "survival", "Survival", metric)}
      </div>
      <div class="lab-pill-group" role="group" aria-label="Upgrade type">
        ${pill("kind", "all", "All", kind)}
        ${pill("kind", "passives", "Passives", kind)}
        ${pill("kind", "supports", "Supports", kind)}
      </div>
    </div>
    <div class="lab-list">${rows || `<p class="note">No 1–3 point passive or support upgrades reported for this filter.</p>`}</div>`;
  }

  function weakestTabHTML(audit) {
    const slots = arr(audit && audit.slotBreakdown).slice()
      .sort((a, b) => (a.weakestRank || 99) - (b.weakestRank || 99) || (a.combinedScore || 0) - (b.combinedScore || 0));
    const weakNodes = arr(audit && audit.passivePower && audit.passivePower.weakestAllocated);
    const gearHTML = slots.map(s => {
      const warn = window.POE2_PAPERDOLL_UI ? window.POE2_PAPERDOLL_UI.deficitSummaryText(s) : "";
      const nm = s.name || s.itemName || s.baseName || "Empty";
      return `<button type="button" class="lab-card-row clickable" data-lab-slot-jump="${esc(s.slot)}">
        <div class="lab-card-head">
          <strong>${esc(s.slot)}: ${esc(nm)} ${s.isWeakest ? `<span class="lab-weak-tag">WEAKEST #${esc(s.weakestRank || 1)}</span>` : ""}</strong>
          <span>${Number(s.dpsContributionPct || 0).toFixed(1)}% DPS · ${Number(s.ehpContributionPct || 0).toFixed(1)}% EHP</span>
        </div>
        ${warn ? `<div class="delta-neg" style="font-size:12px">${esc(warn)}</div>` : ""}
      </button>`;
    }).join("");
    const nodeHTML = weakNodes.map(w => `<button type="button" class="lab-card-row clickable" data-lab-focus="${esc(w.nodeId)}">
      <div class="lab-card-head">
        <strong>${esc(w.name)} <span class="note">(Saves ${esc(w.pointsSaved || 1)} pt)</span></strong>
        <span>${esc(pct(-Number(w.dpsLossPct)))} DPS · ${esc(pct(-Number(w.ehpLossPct)))} EHP · ${
          Number.isFinite(+w.perPointLossPct) ? `${(+w.perPointLossPct).toFixed(2)}%/pt loss` : ""}</span>
      </div>
      ${w.stats ? `<div class="note">${esc(Array.isArray(w.stats) ? w.stats.join(" · ") : w.stats)}</div>` : ""}
    </button>`).join("");
    return `<div class="lab-list">
      <div class="lab-field-label">Gear Slots (Click to inspect &amp; pre-select Check an Item)</div>
      ${gearHTML || `<p class="note">No slot breakdown reported.</p>`}
      <div class="lab-field-label" style="margin-top:10px">Weakest Allocated Passives (Click to zoom on Passive Tree)</div>
      ${nodeHTML || `<p class="note">No redundant terminal passives flagged.</p>`}
    </div>`;
  }

  function statScalingTabHTML(audit, labState) {
    const list = arr(audit && audit.statScaling);
    const mode = labState.scaleMode, met = labState.scaleMetric;
    const defField = mode === "roll"
      ? { ehp: "ehpGainPct", phys: "physMaxHitGainPct", ele: "eleMaxHitGainPct", chaos: "chaosMaxHitGainPct" }[met]
      : { ehp: "neededFor10PctEhp", phys: "neededFor10PctPhysMaxHit", ele: "neededFor10PctEleMaxHit", chaos: "neededFor10PctChaosMaxHit" }[met];
    const items = list.map(s => {
      const dpsV = Number(mode === "roll" ? s.dpsGainPct : s.neededFor10PctDps) || 0;
      const defV = Number(s[defField]) || 0;
      const primary = mode === "roll" ? Math.max(dpsV, defV) : (dpsV > 0 ? dpsV : defV);
      return { s, dpsV, defV, primary };
    }).sort((a, b) => mode === "roll" ? b.primary - a.primary : (a.primary || 1e9) - (b.primary || 1e9));
    const maxV = Math.max(1, ...items.map(x => x.primary));
    const pill = (grp, val, label, cur) => `<button type="button" class="lab-pill-btn"
      data-lab-scale="${grp}" data-val="${val}" aria-pressed="${cur === val}">${esc(label)}</button>`;
    const defLabels = { ehp: "Effective HP", phys: "Physical Max Hit", ele: "Elemental Max Hit", chaos: "Chaos Max Hit" };
    return `<div class="lab-filter-bar">
      <div class="lab-pill-group" role="group" aria-label="Scaling mode">
        ${pill("mode", "roll", "Gain from 1 Roll", mode)}
        ${pill("mode", "ten", "Needed for +10%", mode)}
      </div>
      <select id="labScaleMetric" aria-label="Defense scaling metric">
        ${Object.entries(defLabels).map(([k, lbl]) => `<option value="${k}" ${met === k ? "selected" : ""}>${esc(lbl)}</option>`).join("")}
      </select>
    </div>
    <div class="lab-list">${items.length ? items.map(({ s, dpsV, defV, primary }) => {
      const w = mode === "roll"
        ? Math.max(0, Math.min(100, (primary / maxV) * 100))
        : (primary > 0 ? Math.max(8, Math.min(100, (1 - Math.min(1, primary / maxV)) * 85 + 15)) : 0);
      const valTxt = mode === "roll"
        ? `${pct(dpsV)} DPS · ${pct(defV)} ${defLabels[met].split(" ")[0]}`
        : `${dpsV > 0 ? Math.round(dpsV) : "—"} DPS / ${defV > 0 ? Math.round(defV) : "—"} Def`;
      return `<div class="lab-scale-row">
        <div><strong>${esc(s.label)}</strong><div class="note">${esc(s.modLine || (s.rollAmount ? `+${s.rollAmount} ${s.unit || ""}` : ""))}</div></div>
        <div class="lab-scale-bar"><div class="lab-scale-fill" style="width:${w.toFixed(1)}%"></div></div>
        <div class="num" style="font-size:12px;font-weight:700">${esc(valTxt)}</div>
      </div>`;
    }).join("") : `<p class="note">No stat scaling sensitivity data reported.</p>`}</div>`;
  }

  function marketTabHTML(labState) {
    const m = labState.market;
    const res = m.result;
    const floorsText = fl => {
      if (!fl) return "";
      const parts = [];
      for (const [k, lb] of [["fireRes", "Fire Res"], ["coldRes", "Cold Res"], ["lightningRes", "Light Res"],
        ["chaosRes", "Chaos Res"], ["str", "STR"], ["dex", "DEX"], ["int", "INT"]]) {
        if (Number(fl[k]) > 0) parts.push(`>= +${Math.round(+fl[k])}${k.endsWith("Res") ? "%" : ""} ${lb}`);
      }
      return parts.length ? `Locked Floor: ${parts.join(", ")}` : "Locked Floor: No resist/attr deficit constraints";
    };
    const slotsHTML = UPGRADE_SLOTS.map(s => `<label class="lab-mkt-slot-chk">
      <input type="checkbox" data-lab-mkt-slot="${esc(s)}" ${m.slots.includes(s) ? "checked" : ""}> ${esc(s)}
    </label>`).join("");
    let resultsHTML = "";
    if (res && arr(res.targetSlots).length) {
      resultsHTML = res.targetSlots.map(ts => `<div class="lab-card-row" style="margin-bottom:10px">
        <div class="lab-card-head"><strong>${esc(ts.slot)} (Current: ${esc(ts.currentItemName || "Empty")})</strong></div>
        <div class="lab-floor-line">${esc(floorsText(ts.requiredFloors))}</div>
        ${ts.note ? `<div class="note">${esc(ts.note)}</div>` : ""}
        <div class="lab-list">${arr(ts.candidates).length ? ts.candidates.map((c, idx) => {
          const sf = c.safety || {};
          const ok = sf.safe !== false && sf.resistsCapped !== false && sf.attributesMet !== false;
          const url = safeUrl(c.tradeUrl);
          const ART = typeof window !== "undefined" && window.POE2_ITEM_ART;
          const artHTML = ART ? `<div class="lab-mkt-art">${ART.slotArtHTML({
            icon: c.icon, name: c.itemName, base: c.baseType,
            iconKey: c.iconKey, baseCategory: c.baseCategory, rarity: c.rarity || "RARE",
          }, ts.slot)}</div>` : "";
          return `<div class="lab-card-row" style="background:var(--surface)">
            <div class="lab-mkt-cand-row">${artHTML}<div class="lab-mkt-cand-main">
            <div class="lab-card-head">
              <strong>#${esc(c.rank || (idx + 1))} ${esc(c.itemName)}</strong>
              <span><b>${esc(c.priceAmount ?? "?")} ${esc(c.priceCurrency || "")}</b>${
                c.priceDiv != null ? ` (${Number(c.priceDiv).toFixed(2)} div)` : ""}</span>
            </div>
            <div class="lab-card-head">
              <span><b class="delta-pos">${esc(pct(c.dpsGainPct))} DPS</b> · <b class="delta-pos">${esc(pct(c.ehpGainPct))} EHP</b> · ${esc(pct(c.physMaxHitGainPct))} Phys</span>
              <span class="lab-badge ${ok ? "ok" : "bad"}">${ok ? "SAFE" : "UNSAFE"}</span>
            </div>
            ${arr(c.mods).length ? `<div class="note">${c.mods.map(esc).join(" · ")}</div>` : ""}
            <div class="lab-checker-controls">
              ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">Open on Trade</a>` : ""}
              <button type="button" data-lab-preview-item="${esc(ts.slot)}" data-item-text="${esc(c.itemText || "")}">Preview in Item Checker</button>
            </div>
            </div></div>
          </div>`;
        }).join("") : `<p class="note">No trade candidates found matching floors and budget.</p>`}</div>
      </div>`).join("");
    }
    return `<div class="lab-mkt-controls">
      <div class="lab-doctor-row">
        <div><label class="lab-field-label" for="labMktLeague">League</label>
          <select id="labMktLeague">${LEAGUES.map(l => `<option ${m.league === l ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></div>
        <div><label class="lab-field-label" for="labMktBudget">Budget (Divine)</label>
          <input id="labMktBudget" type="number" min="0.1" step="0.5" value="${esc(m.budgetDiv)}"></div>
        <button type="button" class="generate" id="labMktGo" ${m.busy ? "disabled" : ""}>
          ${m.busy ? "Searching Trade…" : "Find Deficit-Safe Market Upgrades"}</button>
      </div>
      <div class="lab-mkt-slots">${slotsHTML}</div>
      ${m.error ? `<div class="lab-status is-error" role="alert">${esc(m.error)}</div>` : ""}
    </div>${resultsHTML}`;
  }

  return { upgradesTabHTML, weakestTabHTML, statScalingTabHTML, marketTabHTML, LEAGUES };
})();
