"use strict";
/* Uniques search UI (Wave 4 C1 + async/progressive). Loaded before app.js;
   functions run after app.js state exists (shared global scope).
   Separate action from Generate: search runs only on the explicit
   button; applying a result only pins it (selection != execution).
   Prices come from the calc (poe.ninja, current league) or are shown
   as cost unknown — never invented here. */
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
      renderDoll();
      await new Promise(res => setTimeout(res, delay));
      delay = Math.min(2000, Math.round(delay * 1.5));
    }
  } catch (e) {
    ss.error = e.message;
  }
  ss.busy = false; ss.jobId = null; renderDoll();
}
async function cancelSearch() {
  const ss = searchState();
  const cfg = window.POE2_CALC || {};
  if (!cfg.endpoint || !ss.jobId) return;
  ss.status = "cancelling"; renderDoll();
  try {
    await fetch(cfg.endpoint.replace(/\/$/, "")
      + "/public/search-items/jobs/" + ss.jobId + "/cancel",
      { method: "POST", headers: { "Content-Type": "application/json" },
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
function synergyHTML(rows) {
  const syn = (rows || []).filter(r => r.synergySet);
  if (!syn.length) return "";
  const cost = c => !c ? "cost unknown"
    : c.totalExaltedEquivalent !== null
      ? "≈" + Math.round(c.totalExaltedEquivalent).toLocaleString()
        + " exalted (poe.ninja, pair counted per copy)"
      : "cost unknown (" + (c.unknown || []).join(", ")
        + " unpriced/ambiguous on poe.ninja"
        + (c.knownExaltedEquivalent
           ? "; known part ≈" + Math.round(c.knownExaltedEquivalent)
             .toLocaleString() + " exalted" : "") + ")";
  const cfg = r => r.config && Object.keys(r.config).length
    ? " · config " + Object.entries(r.config)
        .map(([k, v]) => k + "=" + v).join(", ") : "";
  const ks = r => r.keystones && r.keystones.length
    ? " · keystones " + r.keystones.map(k => k.name).join(", ") : "";
  const ws = r => r.weaponSets && r.weaponSets.length
    ? " · " + r.weaponSets.map(w => "set " + w.set + ": "
        + w.weapons.map(x => x.name).join(" + ")
        + " (" + w.groups.join(", ") + ")").join("; ") : "";
  return `<h3>Unique synergy sets (curated candidates)</h3>`
    + syn.map(r => `<div class="kv"><span class="k">${esc(r.synergySet.label)}
      · ${esc(r.ascendancy || "")} · ${esc(r.tree)}</span>
      <span class="v">${Math.round(r.fullDPS).toLocaleString()} FullDPS ·
      ${Math.round(r.totalEHP).toLocaleString()} EHP · resists
      ${r.resists.join("/")} · ${esc(cost(r.synergySet.cost))}</span></div>
      <p class="note">${esc(r.synergySet.mechanic)}${esc(cfg(r))}${esc(ks(r))}${esc(ws(r))}</p>`).join("")
    + `<p class="note">Weapon sets and config preset are modelled
      (Greentusk pair rides set 2 with Engage; Frenzy max, Rage 10,
      Parried/Bleeding assumed — see Generate notes). Blood Magic
      life-cost scaling is not implemented in pinned PoB, so Blood
      Price ranks by gear stats only. Search slot "Synergy set"
      evaluates each set against the baseline.</p>`;
}
