"use strict";
/* Weapon-set clarity (plan section 5): pair cards, skill badges,
   Details model table. Contract comes from the calc row
   (weaponSets object); old rows without it are labelled
   not-stored — never guessed from partial legacy data. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g,
    c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const num = v => (v === null || v === undefined
    || !Number.isFinite(+v)) ? "—"
    : Math.round(+v).toLocaleString();
  const arr = v => Array.isArray(v) ? v : [];

  const MECH = (typeof window !== "undefined"
      && window.POE2_MECHANIC)
    || (typeof require !== "undefined"
      ? require("./mechanic.js") : null);
  function normalize(row) {
    const ws = row && row.weaponSets;
    if (!ws || Array.isArray(ws) || !Array.isArray(ws.sets)
        || (ws.sets.length !== 2 && ws.sets.length !== 3)) return null;
    return ws;
  }
  const isStored = row => normalize(row) !== null;

  /* Badge for one skill group: contract badge first, then
     allowed-sets array, then legacy PoB label (old rows: a
     "Sets 1, 3" leak stays labelled, Set 3 unmodelled). */
  function badgeOf(g) {
    if (!g) return { badge: "NOT STORED", sets: [],
      requirement: "Weapon-set data not stored in this result "
        + "— re-run Generate." };
    if (g.badge) return { badge: g.badge,
      sets: arr(g.weaponSets),
      requirement: g.requirement || "" };
    let sets = arr(g.weaponSets).slice();
    if (!sets.length && g.weaponSetLabel) {
      const label = g.weaponSetLabel;
      sets = label === "Both" ? [1, 2]
        : label === "All" ? [1, 2, 3]
        : [...label].filter(c => "123".includes(c)).map(Number);
    }
    if (g.granted || g.source)
      return { badge: "GRANTED", sets,
        requirement: g.requirement || ("Granted skill; "
          + "calculated in Set " + (g.usingSet || g.weaponSet || 1)) };
    const badge = { "1": "SET1", "2": "SET2", "1,2": "BOTH",
      "1,3": "SETS 1+3", "2,3": "SETS 2+3", "3": "SET3",
      "1,2,3": "ALL" }[sets.join(",")] || "NOT STORED";
    let requirement = g.requirement || "";
    if (!requirement) {
      const using = g.usingSet || g.weaponSet || 1;
      requirement = badge === "BOTH"
        ? "Usable in both weapon sets; calculated in Set " + using
        : badge === "NOT STORED"
          ? "Weapon-set data not stored in this result "
            + "— re-run Generate."
          : "Requires Weapon Set " + sets.join("+")
            + " weapons; calculated in Set " + using;
      if (sets.includes(3))
        requirement += "; Set 3 modelled "
          + "by the finder";
    }
    return { badge, sets, requirement };
  }
  function badgeHTML(g) {
    const b = badgeOf(g);
    const cls = b.badge.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    return `<span class="ws-badge ws-${cls}" tabindex="0"`
      + ` title="${esc(b.requirement)}"`
      + ` aria-label="Weapon set: ${esc(b.badge)}. `
      + `${esc(b.requirement)}">${esc(b.badge)}</span>`;
  }

  function weaponLine(w) {
    return `<div class="kv"><span class="k">${esc(w.slot)}</span>`
      + `<span class="v"><b>${esc(w.name || w.base || "")}</b>`
      + ` · ${esc(w.base || "")}${w.type ? " · " + esc(w.type) : ""}`
      + `${w.provenance ? " · " + esc(w.provenance) : ""}</span></div>`;
  }
  function setCardHTML(ws, s, row) {
    const main = s.set === ws.mainSet;
    const weapons = arr(s.weapons).map(weaponLine).join("")
      + arr(s.emptySlots).map(slot =>
        `<div class="kv"><span class="k">${esc(slot)}</span>`
        + `<span class="v dim">Empty</span></div>`).join("");
    const dps = arr(s.skillDPS).map(x =>
      `${esc(x.name)} ${num(x.dps)} DPS (Set ${esc(x.usingSet)})`)
      .join(" · ");
    return `<article class="ws-card${main ? " ws-main" : ""}"
      data-ws-card="${s.set}" aria-label="Weapon Set ${s.set}">
      <h3>Weapon Set ${s.set}${main
        ? ' <span class="ws-main-tag">main set</span>' : ""}
        <span class="note">${esc(s.role || "")}</span></h3>
      ${MECH ? MECH.setNoteHTML(row, s.set) : ""}
      ${s.empty ? `<p class="note ws-empty">Set ${s.set} empty — `
        + `no swap weapons equipped; skills usable in both sets `
        + `calculate on the main set.</p>` : ""}
      ${weapons}
      <p class="note">Skills allowed: ${
        esc(arr(s.groups).join(", ") || "none")}<br>
        Calculated here: ${esc(arr(s.usingGroups).join(", ")
          || "none")}${dps ? "<br>" + dps : ""}<br>
        ${esc(s.ehpSource || "")}${s.ehp != null
          ? " · EHP " + num(s.ehp) : ""}</p>
    </article>`;
  }
  /* Desktop: pair/trio cards visible. Mobile: Set1/Set2[/Set3]/All
     tabs filter the cards (CSS). view: set1|set2|set3|both. */
  function pairCardsHTML(row, view) {
    const ws = normalize(row);
    if (!row) return "";
    if (!ws) return `<p class="note ws-not-stored" role="note">`
      + `Weapon-set data not stored in this result — re-run `
      + `Generate to see Set 1 / Set 2. Nothing is guessed from `
      + `the old row.</p>`;
    const hasSet3 = ws.sets.length >= 3;
    const allowed = hasSet3 ? ["set1", "set2", "set3", "both"]
      : ["set1", "set2", "both"];
    const v = allowed.includes(view) ? view : "both";
    const tabDefs = hasSet3
      ? [["set1", "Set 1"], ["set2", "Set 2"], ["set3", "Set 3"],
         ["both", "All"]]
      : [["set1", "Set 1"], ["set2", "Set 2"], ["both", "Both"]];
    const tabs = tabDefs.map(([id, label]) =>
      `<button type="button" data-ws-view="${id}" role="tab"
        aria-selected="${v === id}">${label}</button>`).join("");
    return `<div class="ws-pair" data-view="${v}">
      <div class="ws-head"><strong>Weapon sets</strong>
        <span class="note">${esc(ws.count)} set(s) in PoB · `
      + `${esc(ws.modelledCount)} modelled · source `
      + `${esc(ws.source)} · main Set ${esc(ws.mainSet)}</span>
        <span class="ws-tabs" role="tablist"
          aria-label="Weapon set view">${tabs}</span></div>
      <div class="ws-pair-cards${hasSet3 ? " ws-has-3" : ""}">${ws.sets.map(s =>
        setCardHTML(ws, s, row)).join("")}</div>
      <p class="note">${esc((ws.set3 || {}).label || "")}. `
      + `${esc(arr(ws.notes).join(" "))}</p>
    </div>`;
  }

  /* Details weapon-set model table: skill / badge / calculated
     in / requirement, plus swap-timing honesty. */
  function modelTableHTML(row) {
    const ws = normalize(row);
    if (!ws) return `<p class="note">Weapon-set model not `
      + `stored in this result — re-run Generate. Set 3 (Manifold `
      + `Master) is shown when unlocked; swap timing and uptime `
      + `are not modelled.</p>`;
    const rows = arr(row.skillGroups).map(g => {
      const b = badgeOf(g);
      return `<div class="kv"><span class="k">${esc(g.name)} `
        + `${badgeHTML(g)}</span><span class="v">calculated in `
        + `Set ${esc(g.usingSet || g.weaponSet || 1)} — `
        + `${esc(b.requirement)}</span></div>`;
    }).join("");
    return `<h3>Weapon-set model</h3>${rows}`
      + `<p class="note">Source ${esc(ws.source)} · main Set `
      + `${esc(ws.mainSet)} · ${esc((ws.set3 || {}).label || "")}. `
      + `Note: swap timing and loop uptime not modelled — FullDPS is a `
      + `composed upper-bound across sets. Headline EHP is `
      + `main-set EHP; per-set EHP is not calculated.</p>`;
  }
  function summaryText(row) {
    const ws = normalize(row);
    if (!ws) return "weapon-set data not stored — re-run Generate";
    return ws.sets.map(s => "weapon set " + s.set + ": "
      + (arr(s.weapons).map(w => w.name).join(" + ") || "empty")
      + " (" + arr(s.usingGroups).join(", ") + ")").join("; ");
  }

  const api = { normalize, isStored, badgeOf, badgeHTML,
    pairCardsHTML, modelTableHTML, summaryText };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window !== "undefined") window.POE2_WEAPONSETS = api;
})();
