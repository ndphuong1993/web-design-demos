"use strict";
/* Phase 4 Optimizer Intelligence, Support Marginal Gains, and Market Jacobian/Uniques UI. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const arr = v => Array.isArray(v) ? v : [];
  const pct = v => {
    const n = Number(v);
    if (!Number.isFinite(n)) return "";
    return `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`;
  };

  function badgeHTML(row) {
    if (!row || !row.isOptimized) return "";
    return `<span class="opt-badge" title="Optimized via PoB2 delta engine">OPTIMIZED</span>`;
  }

  function gainMap(row) {
    const opt = row && row.optimizer;
    const list = arr(opt && opt.supportSolver && opt.supportSolver.marginalGains);
    const map = Object.create(null);
    for (const g of list) {
      if (g && g.name) map[g.name] = g;
    }
    return map;
  }

  function supportGainPillHTML(row, name) {
    const g = gainMap(row)[name];
    if (!g || !Number.isFinite(+g.dpsGainPct)) return "";
    return `<span class="opt-gain-pill">${pct(g.dpsGainPct)} DPS</span>`;
  }

  function supportGainAttrs(row, name) {
    const g = gainMap(row)[name];
    if (!g) return "";
    const d = Number.isFinite(+g.dpsGainPct) ? ` data-gain-dps="${esc(g.dpsGainPct)}"` : "";
    const e = Number.isFinite(+g.ehpGainPct) ? ` data-gain-ehp="${esc(g.ehpGainPct)}"` : "";
    return d + e;
  }

  function supportCardGainHTML(gem) {
    if (!gem || gem.dpsGainPct === undefined || gem.dpsGainPct === null) return "";
    const d = Number(gem.dpsGainPct), e = Number(gem.ehpGainPct);
    if (!Number.isFinite(d)) return "";
    const ePart = Number.isFinite(e) && Math.abs(e) >= 0.1 ? ` · ${pct(e)} EHP` : "";
    return `<p class="opt-gain-note">PoB2 marginal gain: <b>${pct(d)} DPS</b>${ePart}</p>`;
  }

  function cardHTML(row, resp) {
    const opt = (row && row.optimizer) || (resp && resp.optimizer);
    if (!opt || !opt.enabled) return "";
    const sup = opt.supportSolver || {};
    const ks = opt.keystoneProbe || {};
    const ws = opt.weaponSetSplit || {};
    const uniqs = arr(opt.uniqueDiscoveries && opt.uniqueDiscoveries.items);
    const gains = gainMap(row);
    const supNames = arr(sup.supports);
    const dead = arr(sup.deadSupportsRemoved);
    const supChips = supNames.map(n => {
      const g = gains[n];
      return `<span class="opt-chip">${esc(n)}${g && Number.isFinite(+g.dpsGainPct)
        ? ` <b>${pct(g.dpsGainPct)}</b>` : ""}</span>`;
    }).join("");
    const ksTxt = ks.applied
      ? `Adopted ${esc(ks.adopted || arr(ks.candidates)[0] || "keystone")} (${esc(ks.tested || 0)} probed)`
      : `Kept seed (${esc(ks.tested || 0)} probed)`;
    const wsTxt = ws.applied
      ? `Adopted ${esc(ws.label || "Weapon Set 1/2 split")}`
      : esc(ws.reason || ws.status || "Kept seed");
    const uniqHTML = uniqs.length
      ? `<div class="opt-uniques"><strong>Discovered Unique Enablers (499 catalog)</strong>
          <div class="opt-uniq-list">${uniqs.map(u =>
            `<div class="opt-uniq-card"><div class="opt-uniq-head"><b>${esc(u.name)}</b>
              <span class="opt-slot">${esc(u.slot)}</span>
              <span class="opt-gain-pill">${pct(u.dpsGainPct)} DPS / ${pct(u.ehpGainPct)} EHP</span></div>
              ${u.summary ? `<div class="opt-uniq-sum">${esc(u.summary)}</div>` : ""}</div>`
          ).join("")}</div></div>`
      : "";
    return `<section class="opt-card" aria-label="Optimizer Intelligence">
      <div class="opt-head"><strong>Optimizer Intelligence</strong>${badgeHTML(row)}
        <span class="note">658-support solver · 38-keystone/weapon-set probe · 499-unique discovery</span></div>
      <div class="opt-grid">
        <div class="opt-block"><span class="k">Support Solver (658 catalog)</span>
          <span class="v">${esc(sup.testedCount || 0)} tested · ${esc(sup.status || "done")}${
            dead.length ? ` · ${dead.length} dead 0% removed (${esc(dead.slice(0, 3).join(", "))}${dead.length > 3 ? "…" : ""})` : ""}</span>
          ${supChips ? `<div class="opt-chips">${supChips}</div>` : ""}</div>
        <div class="opt-block"><span class="k">Keystone &amp; Weapon-Set Probe</span>
          <span class="v">Keystones: ${ksTxt} · Split: ${wsTxt}</span></div>
      </div>${uniqHTML}</section>`;
  }

  function marketExtrasHTML(m) {
    if (!m) return "";
    let out = "";
    const j = m.jacobian;
    if (j && typeof j === "object") {
      const f = j.flags || {};
      const badges = [
        f.isCI && "CI", f.isMoM && "MoM", f.isArchmage && "Archmage",
        f.isRT && "Resolute Technique", f.manaScaling && "Mana Scaling",
      ].filter(Boolean).map(b => `<span class="opt-badge">${esc(b)}</span>`).join("");
      out += `<div class="opt-jacobian"><strong>PoB Sensitivity Profile</strong>
        <span>Top Scaling: ${esc(arr(j.topStats).join(", ") || "—")}</span>
        ${badges ? `<div class="opt-chips">${badges}</div>` : ""}</div>`;
    }
    const uniqs = arr(m.discoveredUniques);
    if (uniqs.length) {
      out += `<div class="opt-uniques"><strong>Market Unique Enablers Probed</strong>
        <div class="opt-uniq-list">${uniqs.map(u =>
          `<span class="opt-uniq-pill" title="${esc(u.summary || "")}"><b>${esc(u.name)}</b> · ${esc(u.slot)} · ${pct(u.dpsGainPct)} DPS / ${pct(u.ehpGainPct)} EHP</span>`
        ).join("")}</div></div>`;
    }
    return out;
  }

  const api = {
    badgeHTML, supportGainPillHTML, supportGainAttrs,
    supportCardGainHTML, cardHTML, marketExtrasHTML,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.POE2_OPTIMIZER_UI = api;
})();
