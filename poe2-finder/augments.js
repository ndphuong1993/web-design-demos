"use strict";
/* Augments/enchants item-card pieces (plan §4): enchant lines with
   source tag, PoB-aggregated rune mod lines (bonded greyed
   inactive unless unlocked), socket chips aggregated by rune with
   effect xN + hollow empties to socketLimit, explicit no-socket
   line for jewellery/quiver/flask/charm/jewel. Display only — the
   calc already counted these effects server-side. */
(function () {
  function enchantHTML(item, esc, arr) {
    return arr(item.enchantMods).map(m =>
      `<div class="mod enchant">${esc(m)} <span class="tag">enchant</span></div>`).join("");
  }
  function runeModsHTML(item, esc, arr) {
    return arr(item.runeMods).map(m => {
      const bonded = m && m.bonded, active = m && m.bondedActive;
      const tag = bonded
        ? (active ? "bonded — active"
                  : "bonded — inactive unless unlocked")
        : "rune";
      return `<div class="mod rune-mod${bonded && !active
        ? " bonded-inactive" : ""}">${esc(
        typeof m === "string" ? m : m.line)} <span class="tag">${tag}</span></div>`;
    }).join("");
  }
  function socketChipsHTML(item, esc, arr) {
    if (!Array.isArray(item.sockets) && item.socketLimit == null)
      return "";
    const list = arr(item.sockets);
    const limit = item.socketLimit != null ? item.socketLimit
      : list.length;
    if (!limit)
      return `<div class="sockets-line"><span class="note">No augment sockets on this base</span></div>`;
    const groups = [];
    for (const s of list) {
      const rune = typeof s === "string" ? s : s && s.rune;
      const g = rune && groups.find(x => x.rune === rune);
      if (g) g.n++;
      else if (rune) groups.push({ rune, effect: s.effect, n: 1 });
    }
    const filled = list.filter(s =>
      (typeof s === "string" ? s : s && s.rune)).length;
    return `<div class="sockets-line" aria-label="Augment sockets ${filled} of ${limit} filled">`
      + groups.map(g => `<span class="socket-chip" title="${esc(g.rune)}">${esc(g.rune)}${g.n > 1 ? " ×" + g.n : ""}${g.effect ? ` — ${esc(g.effect)}` : ""}</span>`).join("")
      + Array.from({ length: Math.max(0, limit - filled) },
          () => `<span class="socket-chip empty">Empty socket</span>`).join("")
      + `</div>`;
  }
  const api = { enchantHTML, runeModsHTML, socketChipsHTML };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window !== "undefined") window.POE2_AUGMENTS = api;
})();
