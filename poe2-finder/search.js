"use strict";
/* Uniques search UI (Real Items Wave 4 C1). Loaded before app.js;
   functions run after app.js state exists (shared global scope).
   Separate action from Generate: search runs only on the explicit
   button; applying a result only pins it (selection != execution).
   Prices come from the calc (poe.ninja, current league) or are shown
   as cost unknown — never invented here. */
function searchState() {
  if (!state.search) state.search = {
    slot: state.pinSlot || "Weapon 1", objective: "dps", budget: "",
    widen: false, busy: false, result: null, error: "" };
  return state.search;
}
function fmtDelta(v) {
  if (v === null || v === undefined) return "—";
  const n = Math.round(v);
  return (n > 0 ? "+" : "") + n.toLocaleString();
}
function fmtPrice(p) {
  if (!p) return "cost unknown";
  const ex = p.exaltedEquivalent;
  const exText = ex < 10 ? ex.toFixed(2) : Math.round(ex).toLocaleString();
  return "≈" + exText + " exalted (" + p.amount + " " + p.currency
    + (p.listingCount ? ", " + p.listingCount.toLocaleString()
       + " listings" : "") + ", poe.ninja)";
}
function searchHTML() {
  const ss = searchState();
  const cfg = window.POE2_CALC || {};
  const pinned = state.pinnedItems[ss.slot];
  let out = `<div class="searchbox">
    <div class="searchhead"><strong>Search upgrades</strong>
      <span class="note">catalog uniques for one open slot, ranked by
      delta vs your current top candidate (best single swap)</span></div>
    <div class="searchcontrols">
      <label>Slot <select id="searchSlot" aria-label="Slot to search">
        ${ALL_SLOTS.map(s => `<option ${s === ss.slot ? "selected" : ""}
          ${state.pinnedItems[s] ? "disabled" : ""}>${s}${
          state.pinnedItems[s] ? " (pinned)" : ""}</option>`).join("")}
      </select></label>
      <label>Objective <select id="searchObjective"
          aria-label="Search objective">
        <option value="dps" ${ss.objective === "dps" ? "selected" : ""}>DPS</option>
        <option value="ehp" ${ss.objective === "ehp" ? "selected" : ""}>EHP</option>
        <option value="balanced" ${ss.objective === "balanced" ? "selected" : ""}>Balanced</option>
      </select></label>
      <label>Budget <select id="searchBudget" aria-label="Budget cap">
        <option value="" ${ss.budget === "" ? "selected" : ""}>No cap</option>
        ${[10, 100, 1000].map(b => `<option value="${b}"
          ${String(ss.budget) === String(b) ? "selected" : ""}>
          ≤${b} exalted</option>`).join("")}
      </select></label>
      <label class="gate"><input id="searchWiden" type="checkbox"
        ${ss.widen ? "checked" : ""}> All weapon categories</label>
      <button type="button" id="searchGo"
        ${cfg.endpoint && !pinned && !ss.busy ? "" : "disabled"}>
        ${ss.busy ? "Searching…" : "Search " + esc(ss.slot)}</button>
    </div>`;
  if (!cfg.endpoint)
    out += `<p class="note">Calc not connected on this page yet —
      search needs the hosted calc; nothing is ranked or priced here
      without it.</p>`;
  else if (pinned)
    out += `<p class="note">${esc(ss.slot)} is pinned — clear the pin
      to search it. Pinned slots are kept fixed.</p>`;
  if (ss.busy)
    out += `<p class="note" role="status">Evaluating catalog uniques
      in Path of Building… first search for a slot can take
      ~30–60 s (measured); repeats are cached.</p>`;
  if (ss.error)
    out += `<p class="pinmsg bad" role="alert">Search failed:
      ${esc(ss.error)}</p>`;
  const d = ss.result;
  if (d && !ss.busy) {
    const f = d.filtered || {};
    const filteredText = Object.entries(f).filter(([, n]) => n > 0)
      .map(([k, n]) => n + " " + k).join(", ");
    out += `<p class="note">Baseline: ${esc(d.baseline.label)} —
      ${Math.round(d.baseline.fullDPS).toLocaleString()} FullDPS,
      ${Math.round(d.baseline.totalEHP).toLocaleString()} EHP.
      ${d.evaluated} evaluated${filteredText
        ? ", filtered: " + esc(filteredText) : ""}${
        d.truncated ? ", " + d.truncated + " not evaluated (cap)" : ""}.
      Prices: ${d.pricing && d.pricing.available
        ? "poe.ninja, " + esc(d.pricing.league) + ", fetched "
          + esc(d.pricing.fetchedAt)
        : "cost unknown (not measured for this league)"}.
      Mid-roll assumption.</p>`;
    out += (d.results || []).map((r, i) => `
      <div class="searchrow">
        <div class="cataloghead"><b class="unique">${esc(r.name)}</b>
          <span>${esc(r.base)} · ${esc(r.categoryLabel)}</span></div>
        <div class="searchdelta">ΔDPS <b>${fmtDelta(r.deltaDPS)}</b>
          · ΔEHP <b>${fmtDelta(r.deltaEHP)}</b>
          · resists ${r.resists.join("/")}
          ${r.gateBreak ? `<span class="gatebreak">breaks resist gate</span>`
            : r.gatePass ? `<span class="gateok">gate ok</span>` : ""}
          · ${esc(fmtPrice(r.price))}</div>
        <div class="catalogmods">${r.mods.map(m =>
          `<div class="mod">${esc(m)}</div>`).join("")}</div>
        <div class="pinbtns"><button type="button"
          data-search-pin="${i}">Pin to ${esc(r.slot)}</button></div>
      </div>`).join("");
    if (!(d.results || []).length)
      out += `<p class="note">No uniques evaluated for this slot and
        budget — nothing is invented to fill the gap.</p>`;
    if ((d.errors || []).length)
      out += `<p class="note">${d.errors.length} item(s) rejected by
        Path of Building for this slot (e.g. ${esc(d.errors[0].name)}:
        ${esc(d.errors[0].error)}).</p>`;
  }
  return out + "</div>";
}
async function runSearch() {
  const ss = searchState();
  const cfg = window.POE2_CALC || {};
  if (!cfg.endpoint || ss.busy) return;
  ss.busy = true; ss.error = ""; ss.result = null; renderDoll();
  try {
    const sup = state.supports.filter(s => s.mode === "pin" && s.value)
      .map(s => s.value);
    const r = await fetch(
      cfg.endpoint.replace(/\/$/, "") + "/public/search-items", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          class: state.sel.class, ascendancy: state.sel.ascendancy,
          mainSkill: state.sel.main,
          secondSkill: state.mode.second === "pin" ? state.sel.second : null,
          supports: sup.length ? sup : undefined,
          league: state.league, tier: state.sel.tier,
          useCase: state.enemy, level: state.level,
          resistGate: state.resistGate,
          resistGear: state.mode.resist === "pin"
            ? state.sel.resist === "on" : null,
          pinnedItems: pinnedPayload().length ? pinnedPayload() : undefined,
          slot: ss.slot, objective: ss.objective,
          budget: ss.budget === "" ? null : Number(ss.budget),
          widenCategories: ss.widen, topK: 8 }),
      });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || ("HTTP " + r.status));
    ss.result = d;
  } catch (e) {
    ss.error = e.message;
  }
  ss.busy = false; renderDoll();
}
function wireSearch(root) {
  const ss = searchState();
  const slot = root.querySelector("#searchSlot");
  if (!slot) return;
  slot.onchange = () => { ss.slot = slot.value; ss.result = null;
                          ss.error = ""; renderDoll(); };
  root.querySelector("#searchObjective").onchange = e => {
    ss.objective = e.target.value; };
  root.querySelector("#searchBudget").onchange = e => {
    ss.budget = e.target.value; };
  root.querySelector("#searchWiden").onchange = e => {
    ss.widen = e.target.checked; };
  root.querySelector("#searchGo").onclick = runSearch;
  root.querySelectorAll("[data-search-pin]").forEach(b => {
    b.onclick = () => {
      const r = ss.result.results[+b.dataset.searchPin];
      const err = pinLocalError(r.slot, r.pinText);
      if (err) { state.pinMsg = err; state.pinMsgKind = "bad";
                 renderDoll(); return; }
      state.pinnedItems[r.slot] = r.pinText;
      state.pinnedMeta[r.slot] = { source: "catalog", name: r.name,
                                   variant: r.variant };
      state.pinSlot = r.slot;
      state.topItems = null; state.emptySlots = null;
      state.pinMsg = r.name + " pinned to " + r.slot
        + " (searched unique, mid-roll assumption) — Generate will "
        + "calculate around it.";
      state.pinMsgKind = "good";
      renderAll();
    };
  });
}
