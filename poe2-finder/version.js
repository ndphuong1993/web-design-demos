"use strict";
/* Wave C version awareness: single source of truth for the game
   patch / data basis shown in Details & assumptions and the page
   footer. Facts from reports/UAT2_FIXES_REPORT.md and
   reports/BALANCED_PRESET_REPORT.md (2026-12-19) only — do not
   advance the live-patch claim without a new patch check and
   Phương's approval to update the PoB pin. */
(function () {
  const FACTS = {
    patchBasis: "1.0 Conquerors",
    league: "Conquerors of Wraeclast",
    dataBasis: "pre-1.0.0c",
    pobHead: "868135ae474ee4014a32e3bd6a4a1d7a6e1ad4e9",
    pickerSkills: 568,
    pickerSupports: 658,
    livePatch: "1.0.0c + hotfixes",
    upstreamPob: "v0.26.0",
    upstreamDate: "2026-12-14",
    staleLabel: "Stale data: 1.0.0c + hotfixes are live; "
      + "upstream PoB v0.26.0 (2026-12-14) predates 1.0.0c; "
      + "pin update pending Phương approval.",
  };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g,
    c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const row = (k, v) => `<div class="kv"><span class="k">${esc(k)}</span>`
    + `<span class="v">${v}</span></div>`;
  function rowsHTML() {
    return row("Game patch basis",
        `${esc(FACTS.patchBasis)} (${esc(FACTS.league)})`)
      + row("Finder data basis", esc(FACTS.dataBasis))
      + row("Pinned PoB head",
          `<code class="version-hash">${esc(FACTS.pobHead)}</code>`)
      + row("Pickers",
          `${FACTS.pickerSkills} active skills · `
          + `${FACTS.pickerSupports} support gems`)
      + `<p class="version-stale" role="note">${esc(FACTS.staleLabel)}</p>`;
  }
  function detailsHTML() {
    return `<h3>Version &amp; data basis</h3>` + rowsHTML();
  }
  function footerHTML() {
    return `<div class="version-box"><h2>Version &amp; data basis</h2>`
      + rowsHTML() + `</div>`;
  }
  const api = { FACTS, detailsHTML, footerHTML };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window !== "undefined") window.POE2_VERSION = api;
})();
