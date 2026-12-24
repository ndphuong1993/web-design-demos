"use strict";
/* Trade-site pricing UI (UAT2 fix 4). Loaded before app.js;
   functions run after app.js state exists. Prices fill in
   progressively, one item per calc request (server paces rare
   signatures >=15s, caches 1h, 429 = not-measured and stops).
   Never blocks Generate. Public page without a calc endpoint:
   honest not-connected note. */
async function startTradePricing(row) {
  if (!row) return;
  const items = (row.items || []).concat(row.jewels || []);
  if (!items.length) return;
  const key = items.map(i => i.slot + ":" + (i.name || i.base)).join("|");
  if (state.tradeRowKey === key && state.tradePrices) return;
  state.tradeRowKey = key;
  const cfg = window.POE2_CALC || {};
  if (!cfg.endpoint) {
    state.tradePrices = { status: "error",
      error: "calc not connected on this page yet" };
    renderResultSheet(); return;
  }
  const data = { source: "trade", league: state.league,
    prices: [], totals: {}, unpriced: [], fetchedAt: null };
  state.tradePrices = { status: "loading", data };
  renderResultSheet();
  for (const item of items) {
    if (state.tradeRowKey !== key) return;  // row changed meanwhile
    if (state.closest && state.closest.status === "running") return; // closest supersedes: one trade loop only (429 UAT)
    try {
      const r = await fetch(cfg.endpoint.replace(/\/$/, "")
        + "/public/trade-prices", {
        method: "POST",
        headers: window.POE2JsonHeaders(),
        body: JSON.stringify({ league: state.league, items: [{
          slot: item.slot, name: item.name, base: item.base,
          rarity: item.rarity, mods: item.mods || [] }] }) });
      const d = await r.json().catch(() => ({}));
      if (r.status === 429) {
        /* Stop the whole loop (Owner UAT 2026-12-24: continuing
           fired 14 more 429s and starved Generate). Remaining
           items stay honestly unpriced. */
        items.slice(items.indexOf(item)).forEach(rest =>
          data.unpriced.push(rest.slot));
        data.warning = (d.error || "trade-pricing rate limit") +
          " — remaining prices not measured.";
        break;
      }
      if (!r.ok) throw new Error(d.error || ("HTTP " + r.status));
      const price = (d.prices || [])[0];
      if (price) {
        data.prices.push(price);
        data.fetchedAt = d.fetchedAt;
        if (price.status === "priced")
          data.totals[price.currency] =
            (data.totals[price.currency] || 0) + price.amount;
        else data.unpriced.push(price.slot || price.name);
        if (price.status === "not-measured"
            && /429/.test(price.reason || "")) {
          items.slice(data.prices.length).forEach(rest =>
            data.unpriced.push(rest.slot));
          break;
        }
      }
    } catch (e) {
      data.unpriced.push(item.slot);
    }
    if (state.tradeRowKey !== key) return;
    renderResultSheet(); renderDoll();
  }
  if (state.tradeRowKey !== key) return;
  state.tradePrices = { status: "done", data };
  renderResultSheet(); renderDoll();
}
