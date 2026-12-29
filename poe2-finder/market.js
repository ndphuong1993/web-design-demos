"use strict";
/* Market-first frontend (2026-12-24). Two build sources:
   "market" (default) pulls real trade listings first, then PoB
   calculates the assembled build; "generated" is the generated
   target reference (ideal items, may not exist for sale).
   Generate payload contract: mode:"market"|"generated",
   budgetDivine:{total,perSlotEnabled,perSlot:{slot:divine}} —
   total null = uncapped (default); per-slot caps are opt-in
   (toggle off by default), only chosen main slots are capped,
   unchosen/blank slots stay uncapped, nothing is invented.
   Response: row items carry provenance:"market" + listing
   {priceAmount,priceCurrency,divineEquivalent,ageSeconds,
   tradeUrl,maySell}; top-level market{pools,budget,rates,
   partial,warnings}. Flask/charm/jewel pieces are generated
   and labelled as such, never passed off as listings.
   Selection != execution: toggling mode/budget only updates
   the summary; nothing searches until Generate is clicked.
   The budget state is shared with the Closest panel (closest.js
   shows it read-only) so there is one budget UI, in Finder. */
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
  const DEFAULT_MODE = "market", MODES = ["market", "generated"];
  const OPT = (typeof window !== "undefined" && window.POE2_OPTIMIZER_UI) || (typeof require !== "undefined" ? require("./optimizer-ui.js") : null);
  /* Main equipment slots a per-slot cap can target. Flask, charm
     and jewel pieces are generated, so they take no market cap. */
  const MAIN_SLOTS = ["Weapon 1", "Weapon 2", "Helmet",
    "Body Armour", "Gloves", "Boots", "Amulet", "Ring 1",
    "Ring 2", "Ring 3", "Belt"];

  const defaultCaps = () => ({ totalDivine: null,
    perSlotEnabled: false, perSlot: {}, perSlotSelected: [] });
  function cleanCaps(caps) {
    const c = isObj(caps) ? caps : {};
    const total = fin(c.totalDivine);
    const selected = [];
    for (const slot of arr(c.perSlotSelected))
      if (MAIN_SLOTS.includes(slot) && !selected.includes(slot))
        selected.push(slot);
    const perSlot = {};
    if (isObj(c.perSlot))
      for (const slot of MAIN_SLOTS) {
        const n = fin(c.perSlot[slot]);
        if (n !== null && n > 0) {
          perSlot[slot] = n;
          /* Legacy caps without a selection list: valued slots
             were the chosen ones. With a list, unchecking a slot
             uncaps it even though its old value is remembered. */
          if (!Array.isArray(c.perSlotSelected)
              && !selected.includes(slot)) selected.push(slot);
        }
      }
    return { totalDivine: total !== null && total > 0 ? total : null,
      perSlotEnabled: c.perSlotEnabled === true,
      perSlot, perSlotSelected: selected };
  }
  /* Exact backend budgetDivine shape. Per-slot caps ride only
     when the toggle is on and the slot is chosen with a value. */
  function budgetPayload(caps) {
    const clean = cleanCaps(caps);
    const perSlot = {};
    if (clean.perSlotEnabled)
      for (const slot of clean.perSlotSelected)
        if (clean.perSlot[slot] !== undefined)
          perSlot[slot] = clean.perSlot[slot];
    return { total: clean.totalDivine,
      perSlotEnabled: clean.perSlotEnabled, perSlot };
  }
  const fmtDiv = v => {
    const n = fin(v);
    return n === null ? "—"
      : (Math.round(n * 100) / 100).toLocaleString();
  };
  function budgetSummary(caps) {
    const clean = cleanCaps(caps);
    const total = clean.totalDivine === null
      ? "Total budget uncapped"
      : `Total budget ≤ ${fmtDiv(clean.totalDivine)} divine`;
    if (!clean.perSlotEnabled) return total + " · per-slot caps off";
    const capsList = clean.perSlotSelected
      .filter(s => clean.perSlot[s] !== undefined)
      .map(s => `${s} ≤ ${fmtDiv(clean.perSlot[s])}`);
    return total + " · per-slot: "
      + (capsList.length ? capsList.join(", ") : "none chosen yet")
      + " · unchosen slots stay uncapped";
  }

  function controlsHTML(mode, caps) {
    const m = MODES.includes(mode) ? mode : null;
    const clean = cleanCaps(caps);
    const modeBtn = (id, title, sub) => `<button type="button"
      class="market-mode-btn" data-build-mode="${id}"
      aria-pressed="${m === id}"><strong>${title}</strong>
      <small>${sub}</small></button>`;
    const slotCap = slot => {
      const chosen = clean.perSlotSelected.includes(slot);
      return `<label class="market-slot-cap">
        <span class="market-slot-head"><input type="checkbox"
          data-perslot-check="${esc(slot)}"${chosen ? " checked" : ""}
          aria-label="Cap ${esc(slot)}"> ${esc(slot)}</span>
        <input type="number" min="0" step="any" inputmode="decimal"
          data-perslot-slot="${esc(slot)}"
          value="${clean.perSlot[slot] === undefined
            ? "" : esc(clean.perSlot[slot])}"
          placeholder="uncapped" ${chosen ? "" : "disabled"}
          aria-label="${esc(slot)} cap in divine"></label>`;
    };
    return `<fieldset class="market-controls">
      <legend>Build source</legend>
      <div class="market-mode-row" role="group"
        aria-label="Build source">
        ${modeBtn("market", "Market-first — real listings",
          "Real items for sale first, then PoB calculates DPS/EHP · price, listing age, may-sell risk")}
        ${modeBtn("generated", "Generated target — reference",
          "Ideal generated items · reference power ceiling · may not exist for sale")}
      </div>
      <div class="market-budget-row">
        <label class="budget-total-cap"><span>Total budget cap (divine)</span>
          <input type="number" min="0" step="any" inputmode="decimal"
            data-budget-total value="${clean.totalDivine === null
              ? "" : esc(clean.totalDivine)}" placeholder="uncapped"
            aria-label="Total budget cap in divine"></label>
        <label class="market-perslot-toggle"><input type="checkbox"
          data-perslot-toggle${clean.perSlotEnabled ? " checked" : ""}>
          Per-slot caps (divine)</label>
        <span class="note">${esc(budgetSummary(clean))}.
        Blank = uncapped (default uncapped).</span>
      </div>
      ${clean.perSlotEnabled ? `<div class="market-slot-grid">
        ${MAIN_SLOTS.map(slotCap).join("")}</div>
        <p class="note">Tick a slot to cap it; unchosen slots stay uncapped.</p>` : ""}
      <p class="note">${m === null
        ? "No build source chosen — choose Market-first or "
          + "Generated target before Generate. "
        : m === "market"
        ? "Market-first Generate pulls real listing pools slot by slot — cold runs can take ~3 minutes on the Pi (1 worker, queued); warm repeats are faster. Flask, charm and jewel pieces are generated and labelled."
        : "Generated target is the reference build — ideal legal items that may not exist on the market. Use Closest real items on the result to sample listings."}
      Selection ≠ execution: changing source or budget only updates
      this summary — nothing searches until Generate is clicked.</p>
    </fieldset>`;
  }

  function formatAge(ageSeconds) {
    const secs = fin(ageSeconds);
    if (secs === null) return null;
    if (secs < 90) return "just listed";
    if (secs < 5400) return Math.round(secs / 60) + "m ago";
    if (secs < 172800) return Math.round(secs / 3600) + "h ago";
    return Math.round(secs / 86400) + "d ago";
  }
  /* Tolerant listing reader: contract fields first, older
     price{amount,currency} shape still read. */
  function listingOf(item) {
    const l = isObj(item && item.listing) ? item.listing : null;
    if (!l && (!item || item.provenance !== "market")) return null;
    const src = l || {};
    const price = isObj(src.price) ? src.price : {};
    return {
      amount: fin(src.priceAmount ?? price.amount),
      currency: src.priceCurrency || price.currency || null,
      divineEquiv: fin(src.divineEquivalent ?? src.divineEquiv
        ?? price.divineEquivalent),
      age: formatAge(src.ageSeconds ?? src.indexedAge),
      tradeUrl: src.tradeUrl || src.trade_url
        || (item && item.tradeUrl) || null,
      maySell: src.maySell !== false,
    };
  }
  const isMarketItem = item => !!item
    && (item.provenance === "market" || isObj(item.listing));
  const isGeneratedSlot = slot =>
    /^(Flask|Charm|Jewel) /.test(slot || "");

  /* Item-card listing line (result.js) / generated label. */
  function itemListingHTML(item, opts) {
    opts = opts || {};
    const l = listingOf(item);
    if (l) {
      const price = l.amount !== null
        ? `<b>${esc(l.amount)} ${esc(l.currency || "")}</b>`
        : "<b>price unknown</b>";
      const equiv = l.divineEquiv !== null
        ? ` <span class="note">≈ ${fmtDiv(l.divineEquiv)} divine-equiv</span>` : "";
      return `<div class="ic-price market-listing">Real market listing: ${price}${equiv}${
        l.age ? ` · listed ${esc(l.age)}` : ""}${
        l.maySell ? " · may sell — the listing can sell or change price before you buy it" : ""}</div>${
        safeUrl(l.tradeUrl) ? `<div class="trade-link"><a href="${esc(safeUrl(l.tradeUrl))}"
          target="_blank" rel="noopener">Open listing on trade</a></div>` : ""}`;
    }
    if (opts.generatedLabel && isGeneratedSlot(item && item.slot))
      return `<div class="generated-label">Generated — not a market listing</div>`;
    return "";
  }

  function poolText(pool) {
    if (typeof pool === "number") return `${pool} candidates`;
    if (!isObj(pool)) return "pool unknown";
    const fetched = fin(pool.fetched ?? pool.count ?? pool.poolSize
      ?? pool.candidates ?? pool.size);
    const total = fin(pool.total);
    if (fetched === null) return "pool size not reported";
    let t = `${fetched} fetched`;
    if (total !== null)
      t += pool.totalIsCap
        ? ` of ${total.toLocaleString()}+ total (trade cap, not exact)`
        : ` of ${total.toLocaleString()} total`;
    if (pool.state || pool.status)
      t += ` · ${pool.state || pool.status}`;
    if (pool.cached)
      t += ` · cached ${Math.round((pool.cacheAgeSeconds || 0) / 60)}m old (may sell)`;
    return t;
  }
  function poolsHTML(pools) {
    let entries = [];
    if (Array.isArray(pools))
      entries = pools.filter(isObj).map(p => [p.slot || "?", p]);
    else if (isObj(pools)) entries = Object.entries(pools);
    if (!entries.length) return "";
    return `<h3>Listing pools</h3>` + entries.map(([slot, pool]) =>
      `<div class="kv"><span class="k">${esc(slot)}</span>
       <span class="v">${esc(poolText(pool))}</span></div>`).join("");
  }
  function budgetHTML(budget) {
    if (!isObj(budget)) return "";
    const totalCap = fin(budget.total ?? budget.totalCapDivine
      ?? (isObj(budget.capsDivine) ? budget.capsDivine.total : null));
    const known = fin(budget.totalDivineEquivalent
      ?? budget.knownDivine ?? budget.totalDivine);
    const verdict = budget.verdict || budget.totalVerdict || null;
    const unverified = arr(budget.unverifiedSlots
      ?? budget.unverified);
    const parts = [];
    parts.push(totalCap === null ? "Total uncapped"
      : `Total ≤ ${fmtDiv(totalCap)} divine`);
    if (known !== null)
      parts.push(`known subtotal ${fmtDiv(known)} divine-equiv`);
    if (verdict) parts.push(`verdict: ${verdict}`);
    if (budget.perSlotEnabled === true && isObj(budget.perSlot)) {
      const capsList = Object.entries(budget.perSlot)
        .map(([s, v]) => `${s} ≤ ${fmtDiv(v)}`);
      if (capsList.length) parts.push("per-slot " + capsList.join(", "));
    } else if (budget.perSlotEnabled === false)
      parts.push("per-slot caps off");
    if (unverified.length)
      parts.push(`unverified: ${unverified.join(", ")} — never counted as 0`);
    return `<p class="budget-summary">${esc(parts.join(" · "))}</p>`;
  }
  function ratesHTML(rates) {
    if (!isObj(rates)) return "";
    return `<p class="note">Divine-equiv rates${
      rates.stale ? " stale (last known, not fresh)" : ""}${
      rates.fetchedAt ? ` · fetched ${esc(rates.fetchedAt)}` : ""}${
      fin(rates.exaltedPerDivine) !== null
        ? ` · ${esc(rates.exaltedPerDivine)} exalted/divine` : ""}${
      fin(rates.chaosPerDivine) !== null
        ? ` · ${esc(rates.chaosPerDivine)} chaos/divine` : ""}${
      rates.source ? ` · source ${esc(rates.source)}` : ""}.</p>`;
  }

  function panelHTML(resp, row) {
    if (!isObj(resp) || resp.mode === "generated") return "";
    const market = isObj(resp.market) ? resp.market : null;
    if (!market && resp.mode !== "market") return "";
    const m = market || {};
    const items = arr(row && row.items).concat(
      arr(row && row.jewels).map((j, i) => Object.assign({}, j,
        { slot: j.slot || "Jewel " + (i + 1) })));
    const marketItems = items.filter(isMarketItem);
    const otherItems = items.filter(i => !isMarketItem(i));
    const warnings = arr(m.warnings).map(w =>
      typeof w === "string" ? w
        : isObj(w) ? String(w.message || w.text || w.warning || "")
        : "").filter(Boolean);
    const itemRow = item => {
      const l = listingOf(item) || {};
      return `<div class="kv market-item"><span class="k">${
        esc(item.slot || "")} · ${esc(item.displayName || item.name
          || item.base || "")}</span><span class="v">${
        l.amount !== null && l.amount !== undefined
          ? `<b>${esc(l.amount)} ${esc(l.currency || "")}</b>`
          : "price unknown"}${
        l.divineEquiv !== null && l.divineEquiv !== undefined
          ? ` ≈ ${fmtDiv(l.divineEquiv)} divine-equiv` : ""}${
        l.age ? ` · listed ${esc(l.age)}` : ""}${
        l.maySell ? " · may sell" : ""}${
        safeUrl(l.tradeUrl) ? ` · <a href="${esc(safeUrl(l.tradeUrl))}" target="_blank"
          rel="noopener">Open listing on trade</a>` : ""}</span></div>`;
    };
    const otherRow = item => `<div class="kv market-item">
      <span class="k">${esc(item.slot || "")} · ${
        esc(item.displayName || item.name || item.base || "")}</span>
      <span class="v">${item.provenance === "pinned"
        ? "Pinned by you — not a market listing"
        : "Generated — not a market listing"}</span></div>`;
    return `<section class="panel market-panel" id="marketResult"
      aria-label="Market-first result">
      <h2>Market-first result <span class="note">real listings,
      sample — may sell</span></h2>
      <div class="body">
      ${m.partial ? `<div class="downbox" role="alert"><strong>Partial result</strong>
        — some listing pools did not complete; the build below uses
        what was fetched and says what is missing. Nothing is
        invented to fill the gap.</div>` : ""}
      ${warnings.length ? `<div class="market-warnings" role="alert">${
        warnings.map(w => `<p class="note">${esc(w)}</p>`).join("")}</div>` : ""}
      ${budgetHTML(m.budget)}${ratesHTML(m.rates)}${OPT ? OPT.marketExtrasHTML(m) : ""}
      ${row && row.paretoTier ? `<p class="note">Pareto tier:
        <b>${esc(row.paretoTier)}</b>${row.marketUtility
          ? ` · marginal utility ${esc(row.marketUtility.utility)}
            · ${esc(row.marketUtility.utilityPerDivine)}
            utility/divine (reported, not optimised raw)
            · feasibility ${row.marketUtility.feasible
              ? "pass" : "FAIL — labelled infeasible"}` : ""}
        </p>` : ""}
      ${row && arr(row.marketAugments).length
        ? `<h3>Augments / sockets</h3>${arr(row.marketAugments)
            .map(a => `<p class="note">${esc(a)}</p>`).join("")}`
        : ""}
      ${marketItems.length ? `<h3>Real listings in this build</h3>${
        marketItems.map(itemRow).join("")}`
        : `<p class="note">No market listings in this row — see warnings above; prices stay unknown, never estimated.</p>`}
      ${otherItems.length ? `<h3>Generated / pinned pieces</h3>${
        otherItems.map(otherRow).join("")}` : ""}
      ${poolsHTML(m.pools)}
      <p class="note">Prices and ages are the fetched listing
      sample; a listing may sell or change price before you open
      it. Original listing currency is always shown; divine-equiv
      comes from the calc rates above, no rate is invented here.</p>
      </div></section>`;
  }

  const api = { DEFAULT_MODE, MODES, MAIN_SLOTS, defaultCaps,
    cleanCaps, budgetPayload, budgetSummary, controlsHTML,
    panelHTML, itemListingHTML, listingOf, isMarketItem,
    isGeneratedSlot, formatAge };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window === "undefined" || typeof document === "undefined")
    return;
  window.POE2_MARKET = api;

  /* ---- Browser wiring (globals from app.js) ---- */
  window.renderMarketControls = function () {
    const host = document.querySelector("#marketControls");
    if (!host || typeof state === "undefined") return;
    host.innerHTML = controlsHTML(state.buildMode, state.budgetCaps);
    const refresh = () => {
      state.budgetCaps = cleanCaps(state.budgetCaps);
      window.renderMarketControls();
      if (typeof renderGenBar === "function") renderGenBar();
      if (typeof persistSession === "function") persistSession();
    };
    host.querySelectorAll("[data-build-mode]").forEach(b => {
      b.onclick = () => { state.buildMode = b.dataset.buildMode;
        refresh(); };
    });
    const total = host.querySelector("[data-budget-total]");
    if (total) total.onchange = () => {
      state.budgetCaps = cleanCaps(Object.assign({},
        state.budgetCaps,
        { totalDivine: total.value === "" ? null : +total.value }));
      refresh();
    };
    const toggle = host.querySelector("[data-perslot-toggle]");
    if (toggle) toggle.onchange = () => {
      state.budgetCaps = cleanCaps(Object.assign({},
        state.budgetCaps, { perSlotEnabled: toggle.checked }));
      refresh();
    };
    host.querySelectorAll("[data-perslot-check]").forEach(cb => {
      cb.onchange = () => {
        const caps = cleanCaps(state.budgetCaps);
        caps.perSlotSelected = cb.checked
          ? caps.perSlotSelected.concat(cb.dataset.perslotCheck)
          : caps.perSlotSelected.filter(
              s => s !== cb.dataset.perslotCheck);
        state.budgetCaps = caps;
        refresh();
      };
    });
    host.querySelectorAll("[data-perslot-slot]").forEach(inp => {
      inp.onchange = () => {
        const caps = cleanCaps(state.budgetCaps);
        if (inp.value === "") delete caps.perSlot[inp.dataset.perslotSlot];
        else caps.perSlot[inp.dataset.perslotSlot] = +inp.value;
        state.budgetCaps = caps;
        refresh();
      };
    });
  };
})();
