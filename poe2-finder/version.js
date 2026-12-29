"use strict";
/* Wave C version awareness: single source of truth for the game
   patch / data basis shown in Details & assumptions and the page
   footer. Facts from reports/UAT2_FIXES_REPORT.md and
   reports/BALANCED_PRESET_REPORT.md (2026-12-19) only — do not
   advance the live-patch claim without a new patch check and
   Phương's approval to update the PoB pin. */
(function () {
  const POE2_ASSET_V = "c4ee0b0c68";
  const FACTS = {
    patchBasis: "1.0 Conquerors",
    league: "Conquerors of Wraeclast",
    dataBasis: "PoB v0.28.0 (2026-12-24)",
    pobHead: "e149e23ace8f0af29a50b385d0703c28b3b74701",
    pickerSkills: 569,
    pickerSupports: 658,
    livePatch: "1.0.0c + hotfixes",
    upstreamPob: "v0.28.0",
    upstreamDate: "2026-12-24",
    staleLabel: "PoB kept up to date with latest release "
      + "(v0.28.0, 2026-12-24) per Phương standing instruction.",
  };
  const leagueCtx = { league: FACTS.league, rates: null };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const row = (k, v) => `<div class="kv"><span class="k">${esc(k)}</span>`
    + `<span class="v">${v}</span></div>`;
  function setLeagueContext(league, rates) {
    leagueCtx.league = (typeof league === "string" && league.trim())
      ? league.trim() : FACTS.league;
    leagueCtx.rates = (rates && typeof rates === "object") ? rates : null;
  }
  function getLeagueContext() {
    return { league: leagueCtx.league, rates: leagueCtx.rates };
  }
  function fxText(rates) {
    if (!rates || !Number.isFinite(+rates.exaltedPerDivine)
        || +rates.exaltedPerDivine <= 0) return "";
    const ex = (+rates.exaltedPerDivine).toFixed(1);
    const ch = (Number.isFinite(+rates.chaosPerDivine)
        && +rates.chaosPerDivine > 0)
      ? ` · ${(+rates.chaosPerDivine).toFixed(1)} Chaos` : "";
    const src = rates.source ? ` (${esc(rates.source)})` : "";
    const notes = [];
    if (rates.fxFallbackLeague)
      notes.push(`using ${esc(rates.fxFallbackLeague)} FX`);
    if (rates.stale) notes.push("stale fallback");
    const suffix = notes.length ? ` (${notes.join(", ")})` : "";
    return `1 Divine ≈ ${ex} Exalted${ch}${src}${suffix}`;
  }
  function rowsHTML(opts) {
    opts = opts || {};
    const activeLeague = (typeof opts.league === "string" && opts.league.trim())
      ? opts.league.trim() : (leagueCtx.league || FACTS.league);
    const activeRates = opts.rates !== undefined ? opts.rates : leagueCtx.rates;
    const fx = fxText(activeRates);
    return row("Game patch basis",
        `${esc(FACTS.patchBasis)} (${esc(activeLeague)})`)
      + (fx ? row("Economy FX", fx) : "")
      + row("Finder data basis", esc(FACTS.dataBasis))
      + row("Pinned PoB head",
          `<code class="version-hash">${esc(FACTS.pobHead)}</code>`)
      + row("Pickers",
          `${FACTS.pickerSkills} active skills · `
          + `${FACTS.pickerSupports} support gems`)
      + `<p class="version-stale" role="note">${esc(FACTS.staleLabel)}</p>`;
  }
  function detailsHTML(opts) {
    return `<h3>Version &amp; data basis</h3>` + rowsHTML(opts);
  }
  function footerHTML(opts) {
    return `<div class="version-box"><h2>Version &amp; data basis</h2>`
      + rowsHTML(opts) + `</div>`;
  }
  const api = { POE2_ASSET_V, FACTS, setLeagueContext, getLeagueContext,
    detailsHTML, footerHTML };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window !== "undefined") {
    window.POE2_VERSION = api;
    window.POE2_ASSET_V = window.POE2_ASSET_V || POE2_ASSET_V;
  }
})();
