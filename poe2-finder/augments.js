"use strict";
/* Augments/enchants item-card pieces (plan §4): enchant lines with
   source tag, PoB-aggregated rune mod lines (bonded greyed
   inactive unless unlocked), socket chips aggregated by rune with
   effect xN + hollow empties to socketLimit, explicit no-socket
   line for jewellery/quiver/flask/charm/jewel. Display only — the
   calc already counted these effects server-side. */
(function () {
  function cleanLegacyModLine(s) {
    let t = String(s == null ? "" : s).trim();
    if (!t) return "";
    const rm = /\{range:([0-9.]+)\}/i.exec(t);
    if (rm) {
      const r = Math.max(0, Math.min(1, parseFloat(rm[1])));
      if (Number.isFinite(r)) {
        t = t.replace(/\((\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\)/g, (_, a, b) => {
          const lo = parseFloat(a), hi = parseFloat(b), v = lo + r * (hi - lo);
          return (!a.includes(".") && !b.includes(".")) ? String(Math.round(v)) : String(Number(v.toFixed(2)));
        });
      }
    }
    return t.replace(/\{[^}]*\}/g, "").replace(/\s+/g, " ").trim();
  }
  function dedupItemMods(item, arrFn) {
    const arr = arrFn || (v => Array.isArray(v) ? v : []);
    const norm = s => cleanLegacyModLine(s).replace(/^Bonded:\s*/i, "").replace(/\s+/g, " ").trim().toLowerCase();
    const runeSet = new Set();
    for (const m of arr(item && item.runeMods)) {
      const raw = m && typeof m === "object" ? (m.line || "") : String(m || "");
      const cl = cleanLegacyModLine(raw);
      if (cl) { runeSet.add(cl.toLowerCase()); runeSet.add(norm(cl)); }
    }
    const enchSet = new Set(), enchants = [];
    for (const raw of arr(item && item.enchantMods)) {
      const cl = cleanLegacyModLine(raw), n = norm(cl);
      if (!cl || runeSet.has(cl.toLowerCase()) || runeSet.has(n) || enchSet.has(n)) continue;
      enchSet.add(cl.toLowerCase()); enchSet.add(n);
      enchants.push(cl);
    }
    const impSet = new Set(), implicits = [];
    for (const raw of arr(item && item.implicitMods)) {
      const cl = cleanLegacyModLine(raw), n = norm(cl);
      if (!cl || runeSet.has(cl.toLowerCase()) || runeSet.has(n) || enchSet.has(cl.toLowerCase()) || enchSet.has(n) || impSet.has(n)) continue;
      impSet.add(n);
      implicits.push(cl);
    }
    return { enchants, implicits };
  }
  function enchantHTML(item, esc, arr) {
    return dedupItemMods(item, arr).enchants.map(m =>
      `<div class="mod enchant">${esc(m)} <span class="tag">enchant</span></div>`).join("");
  }
  function runeModsHTML(item, esc, arr) {
    return arr(item && item.runeMods).map(m => {
      const isObj = m && typeof m === "object";
      const line = cleanLegacyModLine(isObj ? (m.line || "") : String(m || ""));
      if (!line) return "";
      const bonded = isObj ? (m.bonded != null ? !!m.bonded : /^Bonded:\s*/i.test(line)) : /^Bonded:\s*/i.test(line);
      const active = isObj && m.bondedActive === true;
      const tag = bonded ? (active ? "bonded (active)" : "bonded (inactive)") : "rune";
      const tagCls = bonded ? (active ? "is-bonded-active" : "is-bonded-inactive") : "is-rune";
      return `<div class="mod rune-mod${bonded && !active ? " bonded-inactive" : ""}">${esc(line)} <span class="tag ${tagCls}">${tag}</span></div>`;
    }).filter(Boolean).join("");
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
  const api = { cleanLegacyModLine, dedupItemMods, enchantHTML, runeModsHTML, socketChipsHTML };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window !== "undefined") window.POE2_AUGMENTS = api;
})();
