"use strict";
/* Closest real listing + budget caps (mockup §2 market/budget).
   Calc stays tied to the generated target; the listing is a sample
   that may have sold. Live backend contract (2026-12-22, tolerant
   reader for the older shape too):
   POST /public/closest-listings/async {league,items,
   budgetDivine?:{total,perSlot:{slot:divine}}} 202 {jobId};
   GET /public/closest-listings/jobs/<id> {state,queuePosition,
   progress:{evaluated,total},result:{items:[{slot,state:
   priced|unknown|not-measured,score,label,listing{name,baseType,
   ilvl,price,divineEquivalent,ageSeconds,explicitMods[
   {description}]},deltas[{line,targetValue,listingValue,delta,
   status,key}],missing,extra,sample{fetched,total,totalIsCap},
   tradeUrl,maySellNote,budgetVerdict}],budget,rates}}.
   Results fill progressively per item; rates may be stale-labelled
   (last-known snapshot, never shown as fresh).
   Budget caps are divine-denominated, default uncapped (blank =
   uncapped); verdicts within / over / unverified / uncapped.
   Unpriced or unconverted slots are unverified, never counted as 0,
   and no FX rate is invented client-side (divineEquiv is the
   backend's conversion; original listing currency always shown).
   Selection != execution: editing caps only re-annotates; nothing
   searches until "Find closest real items" is clicked. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const safeUrl = u => (typeof window !== "undefined" && window.safeUrl)
    ? window.safeUrl(u)
    : (typeof u === "string" && /^https?:\/\//i.test(u.trim()) ? u.trim() : "");
  const arr = v => Array.isArray(v) ? v : [];
  const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);
  const fin = v => (v === null || v === undefined || v === ""
    || !Number.isFinite(+v)) ? null : +v;
  const POLL_MS = 3000, MAX_POLLS = 200; /* ~10 min ceiling */
  const jsonHeaders = () => (typeof window !== "undefined" &&
    window.POE2JsonHeaders) ? window.POE2JsonHeaders()
    : { "Content-Type": "application/json" };

  /* Caps: {totalDivine: number|null, perSlot: {slot: number}}.
     Blank/invalid/non-positive = uncapped for that scope. */
  function cleanCaps(caps) {
    const c = isObj(caps) ? caps : {};
    const total = fin(c.totalDivine);
    const perSlot = {};
    /* Shared Finder budget: per-slot caps apply only when the
       Finder toggle is on (legacy caps without the flag keep
       their valued slots). Unchosen slots stay uncapped. */
    const perSlotEnabled = c.perSlotEnabled !== false;
    const selected = Array.isArray(c.perSlotSelected)
      ? c.perSlotSelected : null;
    if (perSlotEnabled && isObj(c.perSlot))
      for (const [slot, v] of Object.entries(c.perSlot)) {
        const n = fin(v);
        if (n !== null && n > 0
            && (!selected || selected.includes(slot)))
          perSlot[slot] = n;
      }
    return { totalDivine: total !== null && total > 0 ? total : null,
             perSlotEnabled,
             perSlot,
             perSlotSelected: selected || Object.keys(perSlot) };
  }
  function buildPayload(league, items, caps) {
    const clean = cleanCaps(caps);
    const payload = { league: league || "",
      items: arr(items).filter(isObj) };
    if (clean.totalDivine !== null
        || Object.keys(clean.perSlot).length) {
      payload.budgetDivine = { perSlot: clean.perSlot };
      if (clean.totalDivine !== null)
        payload.budgetDivine.total = clean.totalDivine;
    }
    return payload;
  }

  function formatAge(age) {
    const secs = fin(age);
    if (secs === null) return age ? String(age) : null;
    if (secs < 90) return "just listed";
    if (secs < 5400) return Math.round(secs / 60) + "m ago";
    if (secs < 172800) return Math.round(secs / 3600) + "h ago";
    return Math.round(secs / 86400) + "d ago";
  }
  function normPrice(p, divineEquivalent) {
    if (!isObj(p) && divineEquivalent === undefined) return null;
    p = isObj(p) ? p : {};
    return { amount: fin(p.amount), currency: p.currency || null,
      divineEquiv: fin(divineEquivalent ?? p.divineEquivalent
        ?? p.divineEquiv ?? p.divine_equiv ?? p.divine) };
  }
  const modText = m => isObj(m)
    ? String(m.description || m.line || m.text || "") : String(m);
  function normListing(l) {
    if (!isObj(l)) return null;
    const grouped = ["implicitMods", "explicitMods", "enchantMods",
      "runeMods"].flatMap(k => arr(l[k]).map(modText)).filter(Boolean);
    let age = formatAge(l.ageSeconds ?? l.indexedAge
      ?? l.indexed_age ?? l.age);
    if (age === null && l.indexed) {
      const ts = Date.parse(l.indexed);
      if (Number.isFinite(ts))
        age = formatAge(Math.max(0, (Date.now() - ts) / 1000));
    }
    return { name: l.name || null,
      base: l.baseType || l.base || l.typeLine || null,
      ilvl: fin(l.ilvl ?? l.itemLevel ?? l.item_level),
      quality: fin(l.quality),
      mods: grouped.length ? grouped
        : arr(l.mods).map(modText).filter(Boolean),
      price: normPrice(l.price, l.divineEquivalent),
      indexedAge: age,
      tradeUrl: l.tradeUrl || l.trade_url || null };
  }
  function normSample(v) {
    if (isObj(v)) return { fetched: fin(v.fetched ?? v.count ?? v.n),
      total: fin(v.total), totalIsCap: v.totalIsCap === true };
    const n = fin(v);
    return n === null ? null
      : { fetched: n, total: null, totalIsCap: false };
  }
  function sampleText(sample) {
    if (typeof sample === "number") sample = normSample(sample);
    if (!sample || fin(sample.fetched) === null) return "";
    let t = `best of ${sample.fetched} fetched`;
    if (fin(sample.total) !== null)
      t += sample.totalIsCap
        ? ` of ${sample.total.toLocaleString()}+ total `
          + "(trade cap, not exact)"
        : ` of ${sample.total.toLocaleString()} total`;
    return t;
  }
  function normResult(r) {
    if (!isObj(r)) return { state: "unknown", listing: null,
      deltas: [], missing: [], extra: [], sample: null, error: null };
    const scoreRaw = fin(r.score);
    const score = scoreRaw === null ? null
      : Math.round(scoreRaw * 10) / 10; /* live score is 0-100 */
    const listing = normListing(r.listing);
    return { state: String(r.state || r.status || "unknown"),
      score, label: r.label || null, listing,
      deltas: arr(r.deltas).filter(isObj).map(d => {
        const actual = d.listingValue ?? d.actual ?? null;
        return { line: d.line || d.name || "",
          target: d.targetValue ?? d.target ?? null, actual,
          delta: fin(d.delta), status: d.status || null,
          key: d.key === true,
          missing: d.status === "missing" || d.missing === true
            || actual === null }; }),
      missing: arr(r.missing).map(modText).filter(Boolean),
      extra: arr(r.extra).map(modText).filter(Boolean),
      sample: normSample(r.sample),
      fetchedAt: r.fetchedAt || r.fetched_at || null,
      maySell: r.maySell !== false,
      maySellNote: r.maySellNote || null,
      tradeUrl: r.tradeUrl || r.trade_url
        || (listing && listing.tradeUrl) || null,
      baseMismatch: r.baseMismatch === true,
      budgetVerdict: r.budgetVerdict || null,
      budgetCapDivine: fin(r.budgetCapDivine),
      reason: r.reason || null, error: r.error || null };
  }
  const DONE_STATES = ["done", "complete", "completed", "finished"];
  function normalizeJob(d) {
    if (!isObj(d)) return { state: "unknown", done: null,
      total: null, results: {}, budget: null, rates: null,
      error: null };
    let state = String(d.state || d.status || "unknown");
    if (DONE_STATES.includes(state)) state = "done";
    const inner = isObj(d.result) ? d.result : d;
    const raw = inner.items ?? inner.results ?? d.results;
    const results = {};
    if (Array.isArray(raw)) {
      for (const r of raw) if (isObj(r) && r.slot)
        results[r.slot] = normResult(r);
    } else if (isObj(raw))
      for (const [slot, r] of Object.entries(raw))
        results[slot] = normResult(r);
    let done = null, total = null;
    if (isObj(d.progress)) {
      done = fin(d.progress.evaluated ?? d.progress.done
        ?? d.progress.completed);
      total = fin(d.progress.total);
    } else done = fin(d.progress);
    if (done === null) done = Object.keys(results).length;
    const budget = isObj(inner.budget) ? inner.budget : null;
    const rates = isObj(inner.rates) ? inner.rates
      : budget && isObj(budget.rates) ? budget.rates : null;
    return { state, done, total, results, budget, rates,
      queuePosition: fin(d.queuePosition),
      error: d.error || null, jobId: d.jobId || null };
  }

  const divineOf = r => {
    const p = r && r.listing && r.listing.price;
    return p ? fin(p.divineEquiv) : null;
  };
  /* Budget annotation. A slot with a cap but no divine-equiv price
     is unverified; the total is over as soon as the known subtotal
     alone busts the cap, unverified while any slot is unpriced,
     within only when every slot is priced and the sum fits. */
  function summarize(items, results, caps) {
    const clean = cleanCaps(caps);
    const perSlot = {}, unverified = [];
    let knownDivine = 0;
    for (const item of arr(items)) {
      const slot = item && item.slot;
      if (!slot) continue;
      const dv = divineOf((results || {})[slot]);
      if (dv === null) unverified.push(slot);
      else knownDivine += dv;
      const cap = clean.perSlot[slot];
      perSlot[slot] = cap === undefined ? "uncapped"
        : dv === null ? "unverified" : dv <= cap ? "within" : "over";
    }
    const totalVerdict = clean.totalDivine === null ? "uncapped"
      : knownDivine > clean.totalDivine ? "over"
      : unverified.length ? "unverified" : "within";
    return { perSlot, unverified, knownDivine, totalVerdict,
             caps: clean };
  }
  const fmtDiv = v => {
    const n = fin(v);
    if (n === null) return "—";
    return (Math.round(n * 100) / 100).toLocaleString();
  };
  const verdictText = (v, cap) => ({
    within: `within cap (≤ ${fmtDiv(cap)} divine)`,
    over: `over cap (> ${fmtDiv(cap)} divine)`,
    unverified: `unverified vs cap ≤ ${fmtDiv(cap)} divine`,
    uncapped: "uncapped",
  }[v] || v);

  function deltaHTML(d) {
    const actual = d.missing
      ? `<span class="delta-missing">missing</span>`
      : esc(d.actual);
    const diff = !d.missing && d.delta !== null
        && d.delta !== undefined && d.delta !== 0
      ? ` (${d.delta > 0 ? "+" : ""}${esc(d.delta)})` : "";
    return `<div class="closest-delta"><span>${esc(d.line)}${
      d.key ? " · key" : ""}</span>
      <span class="closest-delta-val">${esc(d.target ?? "—")} → ${
      actual}${diff}</span></div>`;
  }
  /* Bundled item art via items.js resolver (exact -> unique/base
     mapping -> category/slot representative). The listing icon URL
     is never hotlinked; absent resolver (node tests) = no img. */
  function iconHTML(name, base, slot, extra) {
    const resolve = typeof globalThis !== "undefined"
      && globalThis.itemIconSrc;
    if (typeof resolve !== "function") return "";
    const item = Object.assign({ name, base, slot }, extra || {});
    const src = resolve(item, slot);
    if (src) return `<div class="ic-icon"><img src="${esc(src)}"
      alt="" aria-hidden="true" loading="lazy" decoding="async"></div>`;
    return (typeof window !== "undefined" && window.POE2_ICON_LOADER)
      ? window.POE2_ICON_LOADER.pendingItemHTML("itemcard", item, slot) : "";
  }
  function cardHTML(item, result, verdict, cap, status) {
    const slot = item.slot || "";
    const target = `<div class="closest-side closest-target">
      <div class="closest-side-head">Generated target</div>
      ${iconHTML(item.name, item.base, slot, item)}
      <div class="ic-name">${esc(item.displayName || item.name
        || item.base || slot)}</div>
      <div class="ic-base">${esc([item.base, slot]
        .filter(Boolean).join(" · "))}</div>
      ${arr(item.mods).map(m =>
        `<div class="mod">${esc(m)}</div>`).join("")
        || `<div class="mod note">No modifiers reported.</div>`}
      <p class="note">Generated target item — not a market listing;
      the calc numbers stay tied to this target.</p></div>`;
    let listing;
    const r = result || null;
    if (!r || ["pending", "queued", "running"].includes(r.state))
      listing = `<div class="closest-side"><div class="closest-side-head">
        Closest listing</div><p class="note">${r || status === "running"
          ? "Searching the trade site for this slot…"
          : "Not searched yet — click “Find closest real items”."}
        </p></div>`;
    else if (r.state !== "priced" && r.state !== "done"
        || !r.listing) {
      const why = r.reason || r.error;
      const sample = sampleText(r.sample);
      listing = `<div class="closest-side"><div class="closest-side-head">
        Closest listing</div><p class="note">No closest listing
        verified for this slot (${esc(r.state)})${why
          ? ": " + esc(why) : ""}. Price unknown — never
        estimated.${sample ? ` Sample: ${esc(sample)}.` : ""}</p>
        ${r.maySellNote ? `<p class="note">${esc(r.maySellNote)}</p>` : ""}
        ${safeUrl(r.tradeUrl) ? `<div class="trade-link"><a href="${
          esc(safeUrl(r.tradeUrl))}" target="_blank" rel="noopener">Open trade search</a></div>` : ""}</div>`;
    }
    else {
      const l = r.listing, p = l.price || {};
      const facts = [l.ilvl !== null ? `Item Level: ${l.ilvl}` : "",
        l.quality !== null ? `Quality: +${l.quality}%` : "",
        r.score !== null ? `score ${r.score}/100` : "score unknown",
        r.label || "", l.indexedAge ? `listed ${l.indexedAge}` : "",
        r.baseMismatch ? "different base than target" : "",
        sampleText(r.sample)]
        .filter(Boolean).join(" · ");
      listing = `<div class="closest-side"><div class="closest-side-head">
        Closest listing now — sample</div>
        ${iconHTML(l.name, l.base, slot)}
        <div class="ic-name">${esc(l.name || l.base || slot)}</div>
        <div class="ic-base">${esc([l.base, slot]
          .filter(Boolean).join(" · "))}</div>
        <div class="closest-facts">${esc(facts)}</div>
        ${l.mods.map(m => `<div class="mod">${esc(m)}</div>`).join("")}
        ${arr(r.deltas).length ? `<div class="closest-deltas">
          <div class="closest-side-head">target vs listing</div>
          ${arr(r.deltas).map(deltaHTML).join("")}</div>`
          : arr(r.missing).length ? `<p class="note">Missing: ${
            esc(arr(r.missing).join(", "))}</p>` : ""}
        ${arr(r.extra).length ? `<p class="note">Extra on listing: ${
          esc(arr(r.extra).join(", "))}</p>` : ""}
        <p class="closest-price">${p.amount !== null
          ? `<b>${esc(p.amount)} ${esc(p.currency || "")}</b>`
          : "<b>price unknown</b>"}${p.divineEquiv !== null
            && p.divineEquiv !== undefined
          ? ` <span class="note">≈ ${fmtDiv(p.divineEquiv)}
              divine-equiv</span>` : ""}
          <span class="budget-verdict verdict-${esc(verdict)}">${
            esc(verdictText(verdict, cap))}</span></p>
        <p class="note">${r.maySellNote ? esc(r.maySellNote)
          : r.maySell
          ? "Sample listing — may have sold by the time you open it."
          : "Sample listing."}${r.fetchedAt
          ? ` Fetched ${esc(r.fetchedAt)}.` : ""}</p>
        ${(safeUrl(r.tradeUrl) || safeUrl(l.tradeUrl)) ? `<div class="trade-link"><a href="${
          esc(safeUrl(r.tradeUrl) || safeUrl(l.tradeUrl))}" target="_blank"
          rel="noopener">Open on trade</a></div>` : ""}</div>`;
    }
    return `<article class="closest-card" data-closest-slot="${
      esc(slot)}"><h3>${esc(slot)}</h3>
      <div class="closest-grid">${target}${listing}</div></article>`;
  }

  /* state: {status: idle|running|done|error, results, error,
     progressText, league}; caps as cleanCaps input. */
  function panelHTML(items, st, caps) {
    st = st || { status: "idle", results: {} };
    const clean = cleanCaps(caps);
    const list = arr(items).filter(i => i && i.slot);
    const sum = summarize(list, st.results || {}, clean);
    const running = st.status === "running";
    const totalLine = clean.totalDivine === null
      ? `Total: <span class="budget-verdict verdict-uncapped">uncapped</span>
         (default uncapped) · Known subtotal ${fmtDiv(sum.knownDivine)}
         divine-equiv`
      : `Total ≤ ${fmtDiv(clean.totalDivine)} divine:
         <span class="budget-verdict verdict-${sum.totalVerdict}">${
           sum.totalVerdict}</span> · Known subtotal ${
           fmtDiv(sum.knownDivine)} divine-equiv`;
    const rates = isObj(st.rates) ? st.rates : null;
    const ratesLine = rates ? `<p class="note">Divine-equiv rates${
      rates.stale ? " stale (last known, not fresh)" : ""}${
      rates.fetchedAt ? ` · fetched ${esc(rates.fetchedAt)}` : ""}${
      fin(rates.exaltedPerDivine) !== null
        ? ` · ${esc(rates.exaltedPerDivine)} exalted/divine` : ""}${
      fin(rates.chaosPerDivine) !== null
        ? ` · ${esc(rates.chaosPerDivine)} chaos/divine` : ""}${
      rates.source ? ` · source ${esc(rates.source)}` : ""}.</p>` : "";
    const unverifiedLine = sum.unverified.length
      ? ` · Unverified: ${esc(sum.unverified.join(", "))} — never counted as 0`
      : "";
    return `<section class="panel closest-panel" id="closestListings"
      aria-label="Closest real items">
      <h2>Closest real items <span class="note">target vs listing ·
      sample may have sold</span></h2>
      <div class="body">
      <p class="note">Finds the closest real trade listing per slot
      for this candidate${st.league ? ` in ${esc(st.league)}` : ""},
      filling in progressively (paced trade searches can take a few
      minutes for a full set). The generated target stays what the
      calc numbers describe.</p>
      <div class="budget-controls">
        <span class="note">Budget set in Finder (shared with
        Market-first): ${esc(clean.totalDivine === null
          ? "total uncapped"
          : "total ≤ " + fmtDiv(clean.totalDivine) + " divine")}${
          clean.perSlotEnabled
            ? " · per-slot " + (Object.entries(clean.perSlot)
                .map(([slot, v]) => esc(slot) + " ≤ " + fmtDiv(v))
                .join(", ") || "none chosen")
            : " · per-slot caps off"}. Edit it at the top of
        Finder — one budget, no duplicate controls here
        (blank = uncapped, default uncapped).</span>
        <button type="button" id="closestGo" class="generate"
          ${running ? "disabled" : ""}>Find closest real items</button>
        ${running ? `<span class="note" role="status">${
          esc(st.progressText || "Searching…")}</span>` : ""}
      </div>
      <p class="budget-summary">${totalLine}${unverifiedLine}</p>
      ${ratesLine}
      <p class="note">Caps are sent with the search; editing the
      Finder budget does not re-search (selection ≠ execution).
      Original listing currency is always shown; divine-equiv comes
      from the calc, no rate is invented here.</p>
      ${st.status === "error" ? `<div class="downbox" role="alert">
        <strong>Closest-listing search unavailable:</strong> ${
        esc(st.error || "unknown error")} — no listings invented.</div>` : ""}
      <div class="closest-cards">${list.map(i => cardHTML(i,
        (st.results || {})[i.slot], sum.perSlot[i.slot],
        clean.perSlot[i.slot], st.status)).join("")}</div>
      </div></section>`;
  }

  async function jsonOrEmpty(r) {
    try { return await r.json(); } catch (e) { return {}; }
  }
  /* hooks: {fetchFn, sleepFn, onProgress(job)}; resolves the final
     normalized job, delivering progressive snapshots meanwhile. */
  async function runClosest(endpoint, payload, hooks) {
    hooks = hooks || {};
    const fetchFn = hooks.fetchFn || fetch;
    const sleepFn = hooks.sleepFn
      || (ms => new Promise(res => setTimeout(res, ms)));
    const base = String(endpoint).replace(/\/$/, "");
    const r = await fetchFn(base + "/public/closest-listings/async", {
      method: "POST", headers: jsonHeaders(),
      body: JSON.stringify(payload) });
    const d = await jsonOrEmpty(r);
    if (r.status === 404)
      throw new Error("calc has no closest-listings route yet "
        + "(older calc build) — listings unknown, not estimated");
    if (!r.ok) throw new Error(d.error || ("HTTP " + r.status));
    if (!d.jobId) throw new Error("calc returned no jobId");
    if (hooks.onProgress) hooks.onProgress(normalizeJob(
      Object.assign({ state: "queued" }, d)));
    /* Funnel intermittently times out (~60s, 0 bytes) on poll while
       the job keeps running server-side: retry transient poll
       failures (network throw / 502/503/504) instead of failing
       the search. 404 and other 4xx stay terminal. */
    let transientFails = 0;
    for (let i = 0; i < MAX_POLLS; i++) {
      let pr, pd;
      try {
        pr = await fetchFn(base
          + "/public/closest-listings/jobs/"
          + encodeURIComponent(d.jobId));
        pd = await jsonOrEmpty(pr);
      } catch (e) {
        if (++transientFails > 10)
          throw new Error("closest-listing poll kept failing ("
            + (e && e.message || e) + ") — the job may still be "
            + "running on the calc; run the search again to re-check");
        if (hooks.onRetry) hooks.onRetry(transientFails, e);
        await sleepFn(POLL_MS);
        continue;
      }
      if (pr.status === 404)
        throw new Error("closest-listing job expired or calc "
          + "restarted — run the search again");
      if ([502, 503, 504].includes(pr.status)) {
        if (++transientFails > 10)
          throw new Error("closest-listing poll kept failing (HTTP "
            + pr.status + ") — the job may still be running on the "
            + "calc; run the search again to re-check");
        if (hooks.onRetry)
          hooks.onRetry(transientFails, new Error("HTTP " + pr.status));
        await sleepFn(POLL_MS);
        continue;
      }
      if (!pr.ok) throw new Error(pd.error || ("HTTP " + pr.status));
      transientFails = 0;
      const job = normalizeJob(pd);
      if (hooks.onProgress) hooks.onProgress(job);
      if (job.state === "done") return job;
      if (["error", "failed", "cancelled"].includes(job.state))
        throw new Error(job.error || `closest-listing search ${job.state}`);
      await sleepFn(POLL_MS);
    }
    throw new Error("closest-listing search still not finished "
      + "after ~10 minutes of polling; run it again to re-check");
  }

  const api = { cleanCaps, buildPayload, normalizeJob, summarize,
    panelHTML, cardHTML, runClosest, formatAge, divineOf,
    sampleText };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window === "undefined" || typeof document === "undefined")
    return;
  window.POE2_CLOSEST = api;

  /* ---- Browser wiring (globals from app.js/panels.js) ---- */
  const rowItems = row => (row.items || []).concat(
    (row.jewels || []).map((j, i) =>
      Object.assign({}, j, { slot: j.slot || "Jewel " + (i + 1) })));
  const rowKeyOf = row => rowItems(row)
    .map(i => i.slot + ":" + (i.name || i.base)).join("|");

  window.renderClosestPanel = function () {
    const row = state.selectedRow;
    if (!row) return "";
    const key = rowKeyOf(row);
    const st = state.closest && state.closest.rowKey === key
      ? state.closest : { status: "idle", results: {} };
    return panelHTML(rowItems(row),
      Object.assign({}, st, { league: state.league,
        capsOpen: !!state.closestCapsOpen }),
      state.budgetCaps);
  };
  window.wireClosestPanel = function (root) {
    const panel = root && root.querySelector("#closestListings");
    if (!panel) return;
    const go = panel.querySelector("#closestGo");
    if (go) go.onclick = () => window.startClosestSearch();
  };
  window.startClosestSearch = async function () {
    const row = state.selectedRow;
    if (!row) return;
    const key = rowKeyOf(row);
    const cfg = window.POE2_CALC || {};
    if (!cfg.endpoint) {
      state.closest = { status: "error", rowKey: key, results: {},
        error: "calc not connected on this page yet" };
      renderResultSheet(); return;
    }
    state.tradeRowKey = null; // pause auto trade-pricing loop
    state.closest = { status: "running", rowKey: key, results: {},
      progressText: "Starting closest-listing search…" };
    renderResultSheet();
    try {
      const job = await runClosest(cfg.endpoint,
        buildPayload(state.league, rowItems(row), state.budgetCaps), {
          onProgress: snap => {
            if (!state.closest || state.closest.rowKey !== key) return;
            const total = snap.total
              || rowItems(row).length;
            state.closest = { status: "running", rowKey: key,
              results: snap.results, budget: snap.budget,
              rates: snap.rates,
              progressText: `Searching trade listings — ${
                snap.done ?? 0}/${total} slots checked; results `
                + "fill in below as each slot lands." };
            renderResultSheet();
          },
          onRetry: attempt => {
            if (!state.closest || state.closest.rowKey !== key) return;
            state.closest = Object.assign({}, state.closest, {
              progressText: "Connection hiccup checking the search "
                + `(retry ${attempt}) — the job keeps running on `
                + "the calc; results so far stay below." });
            renderResultSheet();
          } });
      if (!state.closest || state.closest.rowKey !== key) return;
      state.closest = { status: "done", rowKey: key,
        results: job.results, budget: job.budget, rates: job.rates };
      renderResultSheet();
    } catch (e) {
      if (!state.closest || state.closest.rowKey !== key) return;
      state.closest = { status: "error", rowKey: key,
        results: state.closest.results || {}, error: e.message };
      renderResultSheet();
    }
  };
})();
