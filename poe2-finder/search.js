"use strict";
/* Uniques search UI (Wave 4 C1 + async/progressive). Loaded before app.js;
   functions run after app.js state exists (shared global scope).
   Separate action from Generate: search runs only on the explicit
   button; applying a result only pins it (selection != execution).
   Prices come from the trade site instant-buyout via the calc
   (current league), priced async after search, or are shown as
   cost unknown — never invented here. */
function searchState() {
  if (!state.search) state.search = {
    slot: state.pinSlot || "Weapon 1", objective: "dps", budget: "",
    widen: false, busy: false, result: null, error: "",
    jobId: null, status: "", queuePosition: 0,
    progress: { evaluated: 0, total: 0, phase: "" } };
  return state.search;
}
function fmtDelta(v) {
  if (v === null || v === undefined) return "—";
  const n = Math.round(v);
  return (n > 0 ? "+" : "") + n.toLocaleString();
}
function fmtPrice(p) {
  if (!p) return "cost unknown (trade price pending)";
  return p.amount + " " + p.currency
    + (p.listingCount ? " (" + p.listingCount.toLocaleString()
       + " listings, trade instant buyout)" : " (trade)");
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
        ${ALL_SLOTS.concat(["Synergy set"]).map(s => `<option ${s === ss.slot ? "selected" : ""}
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
          ≤${b} exalted (cached trade)</option>`).join("")}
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
  if (ss.busy) {
    const pr = ss.progress || { evaluated: 0, total: 0, phase: "" };
    const pct = pr.total ? Math.round(100 * pr.evaluated / pr.total) : 0;
    out += `<div class="searchprogress" role="status">
      <p class="note">${ss.status === "queued"
        ? "Queued — position " + ss.queuePosition
          + " (searches run one at a time on the public calc)."
        : "Evaluating catalog uniques in Path of Building — "
          + (pr.total ? pr.evaluated + " of " + pr.total + " evaluated"
                      : "starting")
          + (pr.phase === "baseline" ? " (baseline first)" : "")
          + ". Partial results below update as evaluations complete; "
          + "repeats are cached."}</p>
      <div class="searchbar" role="progressbar" aria-valuenow="${pct}"
        aria-valuemin="0" aria-valuemax="100">
        <div style="width:${pct}%"></div></div>
      <div class="pinbtns"><button type="button" id="searchCancel">
        Cancel search</button></div></div>`;
  }
  if (ss.error)
    out += `<p class="pinmsg bad" role="alert">Search failed:
      ${esc(ss.error)}</p>`;
  const d = ss.result;
  if (d) {
    const f = d.filtered || {};
    const filteredText = Object.entries(f).filter(([, n]) => n > 0)
      .map(([k, n]) => n + " " + k).join(", ");
    out += `<p class="note">${d.partial
      ? "<strong>Partial results</strong> — " + d.evaluated + " of "
        + d.total + " evaluated so far; ranking will change. "
      : ""}Baseline: ${esc(d.baseline.label)} —
      ${Math.round(d.baseline.fullDPS).toLocaleString()} FullDPS,
      ${Math.round(d.baseline.totalEHP).toLocaleString()} EHP.
      ${d.evaluated} evaluated${filteredText
        ? ", filtered: " + esc(filteredText) : ""}${
        d.truncated ? ", " + d.truncated + " not evaluated (cap)" : ""}.
      Prices: trade site instant buyout (${esc(
        (d.pricing && d.pricing.league) || state.league)}),
      priced async below; unpriced rows stay cost unknown.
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
          data-search-pin="${i}">${r.pinnedItems ? "Pin synergy set (" + r.pinnedItems.length + " items)" : "Pin to " + esc(r.slot)}</button></div>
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
  ss.busy = true; ss.error = ""; ss.result = null; ss.jobId = null;
  ss.status = "starting"; ss.queuePosition = 0;
  ss.progress = { evaluated: 0, total: 0, phase: "" };
  renderDoll();
  const base = cfg.endpoint.replace(/\/$/, "");
  try {
    const sup = state.supports.filter(s => s.mode === "pin" && s.value)
      .map(s => s.value);
    const r = await fetch(base + "/public/search-items/async", {
        method: "POST", headers: window.POE2JsonHeaders(),
        body: JSON.stringify({
          class: state.sel.class, ascendancy: state.sel.ascendancy,
          mainSkill: state.sel.main,
          secondSkill: state.mode.second === "pin" ? state.sel.second : null,
          supports: sup.length ? sup : undefined,
          league: state.league, tier:(state.mode.tier==="pin"&&state.sel.tier)?state.sel.tier:"Floor",
          useCase: state.enemy, level: state.level,
          resistGate: state.resistGate,
          resistGear: state.mode.resist === "pin"
            ? state.sel.resist === "on" : null,
          pinnedItems: pinnedPayload().length ? pinnedPayload() : undefined,
          slot: ss.slot, objective: ss.objective,
          budget: ss.budget === "" ? null : Number(ss.budget),
          widenCategories: ss.widen, topK: 8 }),
      });
    const started = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(started.error || ("HTTP " + r.status));
    ss.jobId = started.jobId;
    let delay = 500;
    for (;;) {
      const pr = await fetch(
        base + "/public/search-items/jobs/" + ss.jobId);
      const snap = await pr.json().catch(() => ({}));
      if (!pr.ok) throw new Error(snap.error || ("HTTP " + pr.status));
      ss.status = snap.status;
      ss.queuePosition = snap.queuePosition || 0;
      ss.progress = snap.progress || ss.progress;
      if (snap.result) ss.result = snap.result;
      if (snap.status === "done") break;
      if (snap.status === "failed")
        throw new Error(snap.error || "search job failed");
      if (snap.status === "cancelled") {
        ss.error = "Search cancelled — partial results above are "
          + "from " + ss.progress.evaluated + " of "
          + ss.progress.total + " evaluations.";
        break;
      }
      /* Generate progress owns the wiped sheet meanwhile. */
      if (!(window.isGenerating && window.isGenerating())) renderDoll();
      await new Promise(res => setTimeout(res, delay));
      delay = Math.min(2000, Math.round(delay * 1.5));
    }
  } catch (e) {
    ss.error = e.message;
  }
  ss.busy = false; ss.jobId = null;
  if (!(window.isGenerating && window.isGenerating())) renderDoll();
  priceSearchRows();
}
/* Price returned search rows on the trade site async (uniques by
   name; synergy sets price their uniques and sum per currency). */
async function priceSearchRows() {
  const ss = searchState();
  const cfg = window.POE2_CALC || {};
  const rows = ss.result && ss.result.results;
  if (!cfg.endpoint || !rows || !rows.length) return;
  const items = [];
  rows.forEach((r, i) => {
    if (r.pinnedItems) {
      r._tradeSlots = [];
      r.pinnedItems.forEach((pi, j) => {
        const lines = pi.text.split("\n");
        if (/Rarity: Unique/.test(pi.text)) {
          items.push({ slot: "search" + i + "-" + j,
            name: lines[1], base: lines[2], rarity: "UNIQUE",
            mods: [] });
          r._tradeSlots.push("search" + i + "-" + j);
        }
      });
    } else if (!r.price) {
      items.push({ slot: "search" + i, name: r.name, base: r.base,
        rarity: "UNIQUE", mods: [] });
      r._tradeSlots = ["search" + i];
    }
  });
  if (!items.length) return;
  try {
    const r = await fetch(cfg.endpoint.replace(/\/$/, "")
      + "/public/trade-prices", {
      method: "POST", headers: window.POE2JsonHeaders(),
      body: JSON.stringify({ league: state.league, items }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return;
    const bySlot = Object.fromEntries(
      (d.prices || []).map(pr => [pr.slot, pr]));
    rows.forEach(row => {
      const parts = (row._tradeSlots || []).map(s => bySlot[s])
        .filter(Boolean);
      if (parts.length && parts.every(pr => pr.status === "priced")) {
        const totals = {};
        parts.forEach(pr => { totals[pr.currency] =
          (totals[pr.currency] || 0) + pr.amount; });
        const cur = Object.keys(totals)[0];
        if (Object.keys(totals).length === 1)
          row.price = { amount: totals[cur], currency: cur,
            listingCount: parts[0].listingCount,
            fetchedAt: parts[0].fetchedAt, source: "trade" };
      }
    });
    if (!(window.isGenerating && window.isGenerating())) renderDoll();
  } catch (e) { /* rows stay cost unknown, honestly */ }
}
async function cancelSearch() {
  const ss = searchState();
  const cfg = window.POE2_CALC || {};
  if (!cfg.endpoint || !ss.jobId) return;
  ss.status = "cancelling"; renderDoll();
  try {
    await fetch(cfg.endpoint.replace(/\/$/, "")
      + "/public/search-items/jobs/" + ss.jobId + "/cancel",
      { method: "POST", headers: window.POE2JsonHeaders(),
        body: "{}" });
  } catch (e) { /* poll loop surfaces the real state/error */ }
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
  const cancelBtn = root.querySelector("#searchCancel");
  if (cancelBtn) cancelBtn.onclick = cancelSearch;
  root.querySelectorAll("[data-search-pin]").forEach(b => {
    b.onclick = () => {
      const r = ss.result.results[+b.dataset.searchPin];
      if (r.pinnedItems) {
        for (const p of r.pinnedItems) {
          const e2 = pinLocalError(p.slot, p.text);
          if (e2) { state.pinMsg = e2; state.pinMsgKind = "bad";
                    renderDoll(); return; }
        }
        for (const p of r.pinnedItems) {
          state.pinnedItems[p.slot] = p.text;
          state.pinnedMeta[p.slot] = { source: "synergy", name: r.name };
        }
        state.topItems = null; state.emptySlots = null;
        state.pinMsg = r.name + " synergy set pinned ("
          + r.pinnedItems.length + " items) — Generate will "
          + "calculate around it.";
        state.pinMsgKind = "good";
        renderAll(); return;
      }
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
/* synergyHTML moved to result.js (UAT2 sheet; window.synergyHTML). */
