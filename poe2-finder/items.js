"use strict";
/* Items UI: pin helpers, validate preview, uniques catalog picker
   (Real Items Waves 2-3). Loaded before app.js; functions run after
   app.js state exists (shared global lexical scope).
   Data: window.POE2_UNIQUES (uniques-data.js, generated from pinned PoB
   data by poe2-proof/tools/extract_uniques.py). Pinning a catalog unique
   feeds the existing pinnedItems flow; selection != execution. */
(function () {
  const U = window.POE2_UNIQUES;
  const SLOTS = ["Weapon 1", "Weapon 2", "Weapon 1 Swap", "Weapon 2 Swap",
    "Helmet", "Body Armour", "Gloves",
    "Boots", "Amulet", "Ring 1", "Ring 2", "Ring 3", "Belt", "Flask 1",
    "Flask 2", "Charm 1", "Charm 2", "Charm 3", "Jewel 1"];
  const RENDER_CAP = 60;

  function modsOf(item) {
    return item.text.split("\n").slice(3)
      .filter(l => !/^(Implicits|Sockets|Requires Level|Crafted):/.test(l)
        && !/^Requires Level/.test(l));
  }
  function filterItems(query, slotFilter) {
    const q = (query || "").trim().toLowerCase();
    let out = U.items.filter(i => {
      if (slotFilter === "jewel") { if (i.category !== "jewel") return false; }
      else if (slotFilter && slotFilter !== "all"
               && !i.slots.includes(slotFilter.replace(/ Swap$/, "")))
        return false;
      if (!q) return true;
      return i.name.toLowerCase().includes(q)
        || i.base.toLowerCase().includes(q)
        || i.categoryLabel.toLowerCase().includes(q);
    });
    if (q) {
      const starts = out.filter(i => i.name.toLowerCase().startsWith(q));
      const rest = out.filter(i => !i.name.toLowerCase().startsWith(q));
      out = starts.concat(rest);
    }
    return out;
  }
  function emptyCategories() {
    return U.categories.filter(c => c.count === 0).map(c => c.label);
  }
  function html(ctx) {
    if (!U) return "";
    const esc = ctx.esc;
    const head = `<div class="catalog">
      <button type="button" id="catalogToggle" aria-expanded="${ctx.open}">
        ${ctx.open ? "Hide" : "Browse"} uniques catalog —
        ${U.counts.pinnable} pinnable of ${U.counts.total} uniques</button>`;
    if (!ctx.open) return head + "</div>";
    return head + `
      <p class="note">Catalog from Path of Building data at the pinned
      version. Rolls use the <b>mid-roll assumption</b> (every range at its
      midpoint) and the PoB-default variant (Current where versioned) —
      your actual item may differ; paste your own text above for exact
      rolls. Pinning only updates your selection; Generate calculates.
      Catalog rows show no price; Search upgrades below prices via the trade site (instant buyout) or shows cost unknown. Offhand uniques need a one-handed weapon: pin one too, or the calc rejects the offhand beside a two-handed template weapon. ${U.counts.jewels} unique jewels socket
      into the passive tree and are not pinnable yet. No uniques in PoB
      data at this pin for: ${esc(emptyCategories().join(", "))}.</p>
      <div class="catalogcontrols">
        <input id="catalogSearch" type="search" aria-label="Search uniques"
          placeholder="Search name, base, or type" value="${esc(ctx.query)}">
        <select id="catalogSlot" aria-label="Filter by slot">
          <option value="all" ${ctx.slotFilter === "all" ? "selected" : ""}>All slots</option>
          ${SLOTS.map(s => `<option ${ctx.slotFilter === s ? "selected" : ""}>${s}</option>`).join("")}
          <option value="jewel" ${ctx.slotFilter === "jewel" ? "selected" : ""}>Jewels (tree socket)</option>
        </select>
      </div>
      <div id="catalogList"></div>
    </div>`;
  }
  function listHTML(ctx) {
    const esc = ctx.esc;
    const found = filterItems(ctx.query, ctx.slotFilter);
    const shown = found.slice(0, RENDER_CAP);
    let out = `<p class="note">${found.length} of ${U.counts.total} uniques shown`
      + (found.length > shown.length
        ? ` — first ${shown.length} rendered, refine the search to see the rest`
        : "") + `</p>`;
    out += shown.map(item => {
      const idx = U.items.indexOf(item);
      const pinSlots = item.slots.flatMap(s =>
        s === "Weapon 1" || s === "Weapon 2" ? [s, s + " Swap"] : [s]);
      const pinBtns = pinSlots.length
        ? pinSlots.map(s => `<button type="button" class="catalogpin"
             data-catalog-pin="${idx}" data-catalog-slot="${esc(s)}">
             Pin to ${esc(s)}</button>`).join(" ")
        : `<span class="note">tree jewel — not pinnable yet</span>`;
      return `<div class="catalogrow">
        <div class="cataloghead"><b class="unique">${esc(item.name)}</b>
          <span>${esc(item.base)} · ${esc(item.categoryLabel)}`
        + (item.reqLevel ? ` · requires level ${item.reqLevel}` : "")
        + (item.variant && item.variant !== "Current"
          ? ` · variant: ${esc(item.variant)}` : "")
        + `</span></div>
        <div class="catalogmods">${modsOf(item).map(m =>
          `<div class="mod">${esc(m)}</div>`).join("")}</div>
        <div class="pinbtns">${pinBtns}</div>
      </div>`;
    }).join("");
    if (!found.length)
      out += `<p class="note">No uniques match — nothing is invented to fill the gap.</p>`;
    return out;
  }
  function wire(root, ctx) {
    const toggle = root.querySelector("#catalogToggle");
    if (toggle) toggle.onclick = () => ctx.onToggle();
    const list = root.querySelector("#catalogList");
    if (!list) return;
    const renderList = () => {
      list.innerHTML = listHTML(ctx);
      list.querySelectorAll("[data-catalog-pin]").forEach(b => {
        b.onclick = () => ctx.onPin(
          U.items[+b.dataset.catalogPin], b.dataset.catalogSlot);
      });
    };
    renderList();
    const search = root.querySelector("#catalogSearch");
    search.oninput = () => { ctx.query = search.value; ctx.onSearch(); renderList(); };
    const slot = root.querySelector("#catalogSlot");
    slot.onchange = () => { ctx.slotFilter = slot.value; ctx.onSearch(); renderList(); };
  }
  window.POE2_CATALOG = { html, wire, filterItems, modsOf };
  if (typeof module !== "undefined")
    module.exports = window.POE2_CATALOG;
})();

function pinnedPayload() {
  return ALL_SLOTS.filter(s => state.pinnedItems[s])
    .map(s => ({slot:s, text:state.pinnedItems[s]}));
}
function pinLocalError(slot, text) {
  const t = (text||"").trim();
  if (!t) return "Paste item text first (game Ctrl+C or Path of Building format).";
  const bytes = new TextEncoder().encode(t).length;
  if (bytes > 4096) return `Item text is ${bytes} bytes; cap is 4096 per item.`;
  const others = pinnedPayload().filter(p => p.slot !== slot)
    .reduce((n,p) => n + new TextEncoder().encode(p.text).length, 0);
  if (others + bytes > 16384)
    return "Pinned items total over the 16384-byte public cap.";
  return "";
}
function parsePinnedLocal(slot, text) {
  const lines = text.split("\n").map(s=>s.trim()).filter(Boolean);
  let rarity = null, name = lines[0]||slot, base = lines[0]||slot, rest = lines.slice(1);
  if (/^Rarity:/i.test(lines[0]||"")) {
    rarity = lines[0].split(":")[1].trim().toUpperCase();
    name = lines[1]||slot; base = lines[2]||name; rest = lines.slice(3);
  } else if (/^New Item$/i.test(lines[0]||"")) {
    base = lines[1]||slot; name = base; rest = lines.slice(2);
  }
  return {slot, name, base, rarity, mods:rest, provenance:"pinned"};
}
function catalogCtx() {
  const ctx = { esc, open: state.catalogOpen, query: state.catalogQuery,
    slotFilter: state.catalogSlot,
    onToggle: () => { state.catalogOpen = !state.catalogOpen; renderDoll(); },
    onSearch: () => { state.catalogQuery = ctx.query;
                      state.catalogSlot = ctx.slotFilter; },
    onPin: (item, slot) => {
      const err = pinLocalError(slot, item.text);
      if (err) { state.pinMsg = err; state.pinMsgKind = "bad"; renderDoll(); return; }
      state.pinnedItems[slot] = item.text;
      state.pinnedMeta[slot] = { source: "catalog", name: item.name,
                                 variant: item.variant };
      state.pinSlot = slot;
      state.topItems = null; state.emptySlots = null;
      state.pinMsg = item.name + " pinned to " + slot
        + " (catalog unique, mid-roll assumption) — Generate will calculate around it.";
      state.pinMsgKind = "good";
      renderAll();
    } };
  return ctx;
}
async function validatePins() {
  const cfg = window.POE2_CALC || {};
  if (!cfg.endpoint) return;
  if (!pinnedPayload().length) {
    state.pinMsg = "Pin an item first, then validate.";
    state.pinMsgKind = "bad"; renderDoll(); return;
  }
  state.pinMsg = "Validating with the calc…"; state.pinMsgKind = "";
  renderDoll();
  try {
    const r = await fetch(cfg.endpoint.replace(/\/$/,"") + "/public/validate-items", {
      method:"POST", headers:window.POE2JsonHeaders(),
      body: JSON.stringify({ class:state.sel.class||"Sorceress",
        ascendancy:state.sel.ascendancy, mainSkill:state.sel.main||"Fireball",
        secondSkill:state.mode.second==="pin"?state.sel.second:null,
        league:state.league, tier:(state.mode.tier==="pin"&&state.sel.tier)?state.sel.tier:"Floor", useCase:state.enemy,
        level:state.level, pinnedItems:pinnedPayload() }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || ("HTTP "+r.status));
    const mine = (d.items||[]).filter(i=>i.provenance==="pinned")
      .map(i=>i.slot+": "+(i.name||i.base)).join(" · ");
    state.pinMsg = "Calc accepted your pinned item(s) — "+mine;
    state.pinMsgKind = "good";
  } catch (e) {
    state.pinMsg = "Calc rejected the pinned item: "+e.message;
    state.pinMsgKind = "bad";
  }
  renderDoll();
}
/* Doll item icons keyed by base/unique (UAT2 fix 1; market
   monograms 2026-12-24). Bundled art only — the listing icon URL
   (item.icon / item.listing.icon) is never hotlinked. Market
   listings carry arbitrary base types outside the 73 exact bundled
   icons (Rage Saw on a Greatsword base rendered "G"), so resolve:
   exact iconKey/base/name -> unique name->base + base->category
   (uniques-data.js) -> backend iconFallbackKey/baseCategory ->
   base-name keyword -> slot representative. Representative art is
   category art, not the exact base; name/base text stays exact.
   Keep ICON_FALLBACK_BY_CATEGORY in sync with the backend copy in
   poe2-proof/service/item_display.py (cross-checked by tests). */
const ICON_FALLBACK_BY_CATEGORY = {
  amulet: "Crimson Amulet", axe: "Massive Greathammer",
  belt: "Heavy Belt", body: "Champion Cuirass",
  boots: "Elegant Greaves", bow: "Warmonger Bow",
  claw: "Talon Claw", coin: "Iron Ring",
  crossbow: "Gemini Crossbow", dagger: "Ornate Knife",
  fishing: "Ornate Knife", flail: "Abyssal Flail",
  flask: "Ultimate Life Flask", focus: "Hallowed Focus",
  gloves: "Titan Mitts", helmet: "Sentinel Greathelm",
  incursionlimb: "Titan Mitts", jewel: "Ruby",
  mace: "Massive Greathammer", quiver: "Visceral Quiver",
  ring: "Sapphire Ring", sceptre: "Omen Sceptre",
  shield: "Aegis Buckler", spear: "Spiked Spear",
  staff: "Ravenous Staff", sword: "Khanda",
  talisman: "Maji Talisman", traptool: "Ornate Knife",
  wand: "Twisted Wand", charm: "Stone Charm",
};
const ICON_FALLBACK_BY_SLOT = {
  "Weapon 1": "Khanda", "Weapon 2": "Aegis Buckler",
  "Weapon 1 Swap": "Khanda", "Weapon 2 Swap": "Aegis Buckler",
  Helmet: "Sentinel Greathelm", "Body Armour": "Champion Cuirass",
  Gloves: "Titan Mitts", Boots: "Elegant Greaves",
  Amulet: "Crimson Amulet", "Ring 1": "Sapphire Ring",
  "Ring 2": "Sapphire Ring", "Ring 3": "Sapphire Ring",
  Belt: "Heavy Belt", "Flask 1": "Ultimate Life Flask",
  "Flask 2": "Ultimate Mana Flask", "Charm 1": "Stone Charm",
  "Charm 2": "Stone Charm", "Charm 3": "Stone Charm",
  "Jewel 1": "Ruby",
};
const ICON_KEYWORDS = [
  [/crossbow/i, "Gemini Crossbow"],
  [/quarterstaff/i, "Razor Quarterstaff"],
  [/greatsword|sword|blade|scimitar|cutlass|falchion|kopis/i, "Khanda"],
  [/greathammer|greatclub|mace|hammer|club/i, "Massive Greathammer"],
  [/\bbow\b/i, "Warmonger Bow"], [/spear/i, "Spiked Spear"],
  [/wand/i, "Twisted Wand"], [/sceptre/i, "Omen Sceptre"],
  [/talisman/i, "Maji Talisman"], [/focus/i, "Hallowed Focus"],
  [/quiver/i, "Visceral Quiver"],
  [/shield|buckler/i, "Aegis Buckler"],
  [/amulet|pendant|chain/i, "Crimson Amulet"],
  [/ring|signet|hoop/i, "Sapphire Ring"],
  [/belt|obi/i, "Heavy Belt"],
  [/mana flask/i, "Ultimate Mana Flask"],
  [/flask/i, "Ultimate Life Flask"], [/charm/i, "Stone Charm"],
  [/helm|hood|tiara|circlet|crown|mask/i, "Sentinel Greathelm"],
  [/cuirass|plate|raiment|garb|robe|vest|coat|mantle|armour|armor/i,
    "Champion Cuirass"],
  [/gloves|mitts|bracers|gauntlets/i, "Titan Mitts"],
  [/boots|greaves|slippers|sandals/i, "Elegant Greaves"],
  [/knife|dagger/i, "Ornate Knife"], [/claw/i, "Talon Claw"],
  [/flail/i, "Abyssal Flail"], [/\baxe\b/i, "Massive Greathammer"],
  [/staff/i, "Ravenous Staff"],
];
let _uniqueIconMaps = null;
function uniqueIconMaps() {
  if (_uniqueIconMaps) return _uniqueIconMaps;
  const byName = {}, baseCategory = {};
  for (const u of (window.POE2_UNIQUES || {}).items || []) {
    byName[u.name] = u;
    if (!(u.base in baseCategory)) baseCategory[u.base] = u.category;
  }
  _uniqueIconMaps = { byName, baseCategory };
  return _uniqueIconMaps;
}
function itemIconSrc(item, slotName) {
  if (!item) return null;
  const icons = window.POE2_ITEM_ICONS;
  if (!icons) {
    if (typeof window !== "undefined" && window.POE2_ICON_LOADER
        && !window.POE2_ICON_LOADER.failed("items"))
      window.POE2_ICON_LOADER.load("items").catch(() => {});
    return null;
  }
  const exact = icons[item.iconKey] || icons[item.base] || icons[item.baseName]
    || icons[item.name] || icons[item.itemName] || icons[item.baseType];
  if (exact) return exact;
  const maps = uniqueIconMaps();
  const uniq = maps.byName[item.name || item.itemName];
  if (uniq && icons[uniq.base]) return icons[uniq.base];
  const baseKey = item.base || item.baseName || item.baseType;
  const category = item.baseCategory
    || (uniq && uniq.category)
    || maps.baseCategory[baseKey];
  const byCategory = icons[item.iconFallbackKey]
    || icons[ICON_FALLBACK_BY_CATEGORY[category]];
  if (byCategory) return byCategory;
  const base = baseKey || "";
  if (/emerald/i.test(base) && icons.Emerald) return icons.Emerald;
  if (/sapphire/i.test(base) && !/ring/i.test(base) && icons.Sapphire)
    return icons.Sapphire;
  for (const [re, key] of ICON_KEYWORDS)
    if (re.test(base) && icons[key]) return icons[key];
  return icons[ICON_FALLBACK_BY_SLOT[slotName || item.slot]] || null;
}
if (typeof window !== "undefined")
  window.itemIconSrc = itemIconSrc;
function slotIconHTML(key, slotName, item, img) {
  /* Real item art + socketed runes. Empty slots render only the empty-slot frame. */
  if (!item) return `<span class="sicon slot-empty-icon" aria-hidden="true"></span>`;
  const ART = typeof window !== "undefined" && window.POE2_ITEM_ART;
  if (ART && typeof ART.slotArtHTML === "function") {
    return ART.slotArtHTML(item, slotName)
      + (typeof ART.socketsOverlayHTML === "function" ? ART.socketsOverlayHTML(item) : "");
  }
  const src = itemIconSrc(item, slotName);
  if (src) return `<img class="sicon item-art" src="${src}" alt=""
    aria-hidden="true" loading="lazy" decoding="async">`;
  const L = typeof window !== "undefined" && window.POE2_ICON_LOADER;
  const pending = L && L.pendingItemHTML("slot", item, slotName);
  if (pending) return pending;
  const mono = (item.base || item.name || slotName)
    .split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase();
  return `<span class="sicon mono item-mono" aria-hidden="true">${
    esc(mono)}</span>`;
}
if (typeof document !== "undefined") {
  document.addEventListener("poe2:icons-ready", e => {
    if (!e || !e.detail || e.detail.bundle !== "items" || !window.POE2_ITEM_ICONS) return;
    document.querySelectorAll("img.item-art[data-poe2-slot]").forEach(img => {
      const src = img.getAttribute("src") || "";
      const isExactExternal = /^https:\/\/(web\.poecdn\.com|www\.poe2wiki\.net)\//i.test(src);
      if (isExactExternal && !(img.complete && img.naturalWidth === 0)) return;
      const nm = img.dataset.itemName || "";
      const bs = img.dataset.itemBase || "";
      const slot = img.dataset.poe2Slot || "";
      const local = itemIconSrc({ name: nm, base: bs }, slot);
      if (local && (!src || src.startsWith("data:image/svg+xml") || (img.complete && img.naturalWidth === 0) || !/^data:image\//.test(src))) {
        if (!isExactExternal) {
          if (img.dataset) delete img.dataset.artExhausted;
          img.src = local;
        }
      }
    });
    document.querySelectorAll(".slot:not(.slot-empty), .lab-slot:not(.slot-empty)").forEach(btn => {
      if (btn.querySelector("img.item-art")) return;
      const sil = btn.querySelector("svg.item-silhouette");
      if (!sil) return;
      const slot = btn.dataset.labSlot || (typeof slotNameForKey === "function" ? slotNameForKey(btn.dataset.slot) : "");
      const nmEl = btn.querySelector(".nm, .lab-slot-nm");
      const local = itemIconSrc({ name: nmEl ? nmEl.textContent.trim() : "", base: "" }, slot);
      if (local) {
        const img = document.createElement("img");
        img.className = "sicon item-art";
        img.src = local;
        img.alt = "";
        img.setAttribute("aria-hidden", "true");
        img.loading = "lazy";
        img.decoding = "async";
        sil.replaceWith(img);
      }
    });
  });
}
