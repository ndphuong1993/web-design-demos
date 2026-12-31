"use strict";
const D = window.POE2_DATA;
const SLOT_ICONS = {"icon_amulet": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAFhJREFUOI1jYBhowIhLor+v6z8yv7CoDKdaDI3omvGJ47WVJDXEaMamlolYTSSbTKwa6roAZgPZsYAObj97+f/2s5d4NeFMHOgaVaXEiUtIpLqA+oFIdwAASLQ7wQXsJwwAAAAASUVORK5CYII=", "icon_belt": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAIFJREFUOI3tj7ENgDAMBN8RO0RKn6lgCSgYIkWyRDwVPRJThMqIRCRADd/Z1v2/gV9ULoa+Ty0gMmfMMdyBNSMFAMG7FJmpdK+BkZmCdwkAOjkE79I4zY9MBM4MzodxmmlZt+wlazSdQZFqJVmjyRrdbKQk8a52KWGq4NULb0O+oh2i+C+3RIO1igAAAABJRU5ErkJggg==", "icon_body_armour": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAFhJREFUOI1jYBhowIhL4vazl/+R+apS4jjVEtSMS4yBgYGBhRhF6PLIrmFEl0QGMIX45Jjw2UgMwDAAX2Bhk6O+C0gF8FggNp7R1WG4AF9UYpMb+FgYeAAAYQckcHJKe0EAAAAASUVORK5CYII=", "icon_boots": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAG9JREFUOI1jYBhU4Pazl/9vP3v5nxR5FlwKGRgYGFSlxBmR+dgAE3luHUwG4ATI/sYXBoy4NMECkJAcEzYFpLiOCZtmVSlxxv6+LrhYf1/Xf3wuggvABJE1IxuCrg5DEpdmotT193X9x6eZVHX0AwBquGNtwMiqNQAAAABJRU5ErkJggg==", "icon_gloves": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAaklEQVQ4y2NgoBe4+OLlf2QaBpgoNZCRVA3IQF9CnJGJHI04vYDLn/gMYSKkQF9CnBGZRgeM+PxHcRgQ8j8DAwMDC6mhjjUa0RXrS4gzXnzx8j8+b8DkiA4DoqKR4nROSuChRCMu/9EFAACENlBgWr8HpgAAAABJRU5ErkJggg==", "icon_helmet": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAGlJREFUOI1jYKAQMOKSuP3s5X9kvqqUOFa1GILoGtEBukEoHEKasRnCRIwGfABuErG2Y3MFyQYgq2Uh1xCCJsP42MSQ+Uy4JIi1CG4ALFDwGQSTQw5AFlyK0RXiAhSnAwxAjBdo6wJSAQC/IUCxdks8HAAAAABJRU5ErkJggg==", "icon_ring_left": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAH1JREFUOI1jYBjU4Pazl/9vP3v5n2KN+AxixGcIMl9VShyrWiZ0gf6+LpxOxibHhEsBso3IbJwWoEughwEutRheIOQCdIDTAGIB0Qb8//+fcHrAFwMwA/CpgRuCTdH///+xiuMMHHTFBYWlDIyMjBjqcRqAzQUoGrEYRhYAANGAU8iglooCAAAAAElFTkSuQmCC", "icon_ring_right": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAIhJREFUOI3NUUEOgCAMo8Y/mHj3f0Iij/CgD/Ru4ivqaQkOhhov9sRY17Xg3K+x7Qe3/eDnwZoQaiJpPfRdkdvoi3WZTculXmMR0o3p2VygG/oNLG4W4c6BhinwFO1TIslLDB9iTqr9gAgIR+osmxB8iCgJCACgKGC5Gf3kAIAkZfgVUgfazSecvoZdKQYkppYAAAAASUVORK5CYII=", "icon_shield": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAMAAAAoLQ9TAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJUExURdvm6Y+OigAAAKViB6cAAAADdFJOU///ANfKDUEAAAAJcEhZcwAADsIAAA7CARUoSoAAAAA5SURBVChTpY/JDQBACAKV/otW8Nhkv04ikvGl4UPCYMn0nGUEL+QJdz+LhO4iZHqrl+lk9DdVlQsQziABiZC5KFEAAAAASUVORK5CYII=", "icon_weapon": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAHJJREFUOI1jYBgIcPvZy/+3n738z8DAwMBEjmZkPiO5mlWlxBlJMgCbZqINwKWZKAPwaSZoACHNDAxIsYAeusRoxmkjLJ7RDSUK9Pd1wQ0hRj2K02CaGRgYGAqLykhKI3DNpLqAAVkxsgtIMoTsAKMGAADAe1nhJnveNwAAAABJRU5ErkJggg=="};
const LEAGUES = ["Conquerors of Wraeclast","HC Conquerors of Wraeclast","Standard","Hardcore"];
const CASTER_TIERS = [["Floor","+50%"],["Mid","+89%"],["High","+149%"],["Top","+209%"]];
const PHYS_TIERS = [["Floor","+50%"],["Mid","+85%"],["High","+135%"],["Top","+170%"]];
// Template weapon per class for the 27 measured slices (registry SSOT);
// non-slice selections fall back to the default Ravenous Staff template.
const CLASS_WEAPONS = {
  Sorceress:["Ravenous Staff","Spell Damage",CASTER_TIERS],
  Witch:["Ravenous Staff","Spell Damage",CASTER_TIERS],
  Druid:["Ravenous Staff","Spell Damage",CASTER_TIERS],
  Monk:["Razor Quarterstaff","Physical Damage",PHYS_TIERS],
  Warrior:["Massive Greathammer","Physical Damage",PHYS_TIERS],
  Ranger:["Warmonger Bow","Physical Damage",PHYS_TIERS],
  Mercenary:["Gemini Crossbow","Physical Damage",PHYS_TIERS],
  Huntress:["Spiked Spear","Physical Damage",PHYS_TIERS],
  Shadow:["Ornate Knife","Physical Damage",PHYS_TIERS],
  Duelist:["Khanda","Physical Damage",PHYS_TIERS],
};
function isSlice() {
  return D.tops.some(t => t.class===state.sel.class
    && t.ascendancy===state.sel.ascendancy && t.skill===state.sel.main);
}
function templateWeapon() {
  if (isSlice() && CLASS_WEAPONS[state.sel.class])
    return CLASS_WEAPONS[state.sel.class];
  return CLASS_WEAPONS.Sorceress;
}
function tierRoll() { const tiers = templateWeapon()[2];
  const t = state.mode.tier==="pin" ? state.sel.tier : "Floor";
  return (tiers.find(x=>x[0]===t)||tiers[0])[1]; }
const state = {
  league: LEAGUES[0], level: 90, presetId: null, optimize: true,
  enemy: "mapping", preset: "balanced", gearTier: "floor", resistGate: false,
  sel: { class:null, ascendancy:null, main:null, second:null,
         tier:null, resist:"vary" },
  mode: { class:"open", ascendancy:"open", main:"open", second:"open", tier:"open", resist:"open" },
  sockets: 5,
  supports: [null,null,null,null,null].map(() => ({ value:null, mode:"open" })),
  slot: "weapon", sort: "top", topItems: null, emptySlots: null, selectedRow: null, selectedIndex: 0, resultResp: null,
  resultRestoredAt: null, pinToolsOpen: false, skillPinOpen: false,
  sheetOpen: { how: false, details: false, alt: false },
  pinnedItems: {}, pinnedMeta: {}, pinSlot: "Weapon 1", pinMsg: "", pinMsgKind: "",
  tradePrices: null, tradeRowKey: null,
  buildMode: null, budgetCaps: { totalDivine: null, perSlotEnabled: false, perSlot: {}, perSlotSelected: [] }, closest: null, closestCapsOpen: false,
  catalogOpen: false, catalogQuery: "", catalogSlot: "all", weaponSetView: "both", treeSetView: "combined",
};
const ALL_SLOTS = ["Weapon 1","Weapon 2","Weapon 1 Swap","Weapon 2 Swap",
  "Helmet","Body Armour","Gloves","Boots","Amulet","Ring 1","Ring 2","Ring 3",
  "Belt","Flask 1","Flask 2","Charm 1","Charm 2","Charm 3","Jewel 1"];
const RESIST_SLOTS = ["Helmet","Body Armour","Gloves","Boots","Amulet","Ring 1","Ring 2","Belt"];
const $ = (s,r=document) => r.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safeUrl = u => (typeof u === "string" && /^https?:\/\//i.test(u.trim())) ? u.trim() : "";
window.esc = esc; window.safeUrl = safeUrl;
function icon(cat, name, size) {
  const f = name && D.icons[cat] && D.icons[cat][name];
  const src = f && window.POE2_ICONS && window.POE2_ICONS[f];
  if (src) return `<img class="gicon" src="${src}" alt="" aria-hidden="true" loading="lazy"
    decoding="async" width="${size}" height="${size}" style="width:${size}px;height:${size}px">`;
  const L = window.POE2_ICON_LOADER;
  if (f && L && !L.isLoaded(cat) && !L.failed(cat)) {
    L.load(cat).catch(() => {});
    return `<span class="gicon-placeholder" data-poe2-icon="gicon" data-poe2-cat="${esc(cat)}" data-poe2-name="${esc(name)}" data-poe2-size="${size}" aria-hidden="true" style="width:${size}px;height:${size}px"></span>`;
  }
  const mono = !name ? "·" : name.split(/\s+/).length > 1
    ? name.split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase()
    : name.slice(0,2).toUpperCase();
  return `<span class="mono${name?"":" empty"}" aria-hidden="true"
    style="width:${size}px;height:${size}px;font-size:${size>=36?13:10}px">${esc(mono)}</span>`;
}
function filterOptions(opts, q) {
  q = q.trim().toLowerCase();
  if (!q) return opts.slice();
  const starts = opts.filter(o => o.toLowerCase().startsWith(q));
  const contains = opts.filter(o => !o.toLowerCase().startsWith(q) && o.toLowerCase().includes(q));
  return starts.concat(contains);
}
function ascendanciesFor(cls) {
  const c = D.classes.find(x => x.name === cls);
  return c ? c.ascendancies : [];
}
const PLACEHOLDERS = [
  { key:"class", label:"Class", cat:"classes", size:24, badge:"Template ready",
    options:() => D.classes.map(c=>c.name), placeholder:"Choose your class",
    hint:() => "10 classes — scroll or type to search.",
    openText:"pin a class to Generate — classes are not searched yet." },
  { key:"ascendancy", label:"Ascendancy", cat:"ascendancies", size:24, badge:"Template ready",
    options:() => ascendanciesFor(state.sel.class), placeholder:"Choose your ascendancy",
    hint:() => state.sel.class
      ? `${ascendanciesFor(state.sel.class).length} ${state.sel.class} ascendancies (27 across all classes) — scroll or type to search.`
      : "Pin a class first — 27 ascendancies across 10 classes.",
    openText:"no ascendancy pinned — Generate searches every ascendancy of the pinned class.",
    clearable:true },
  { key:"main", label:"Main skill", cat:"skills", size:28, badge:"Anchors measured",
    options:() => D.skills, placeholder:"Search all active skills",
    hint:() => "All 569 active skills — scroll the full list or type to search (e.g. Spark, Fireball).",
    openText:"pin a main skill to Generate — skills are not searched yet." },
  { key:"second", label:"Second skill", cat:"skills", size:28, badge:null,
    options:() => D.skills, placeholder:"Search all active skills",
    hint:() => "All 569 active skills — scroll the full list or type to search.",
    openText:"no second skill. Second skills are not searched yet.", clearable:true },
];
function pinOpen(key) {
  const m = state.mode[key];
  return `<span class="pinopen" role="group" aria-label="Pin or leave open">
    <button type="button" class="pin" data-mode="pin" data-key="${key}" aria-pressed="${m==="pin"}">Pin mine</button>
    <button type="button" class="open" data-mode="open" data-key="${key}" aria-pressed="${m==="open"}">Leave open</button>
  </span>`;
}
function pickerHTML(id, cat, size, value, placeholder, clearable) {
  return `<div class="picker" data-picker="${id}">
    <span class="picon">${icon(cat, value, size)}</span>
    <input type="text" role="combobox" aria-expanded="false" aria-label="${esc(placeholder)}"
      placeholder="${esc(placeholder)}" value="${esc(value||"")}" autocomplete="off">
    ${clearable && value ? `<button type="button" class="clear">Clear</button>` : ""}
    <div class="dropdown" role="listbox" hidden></div>
  </div>`;
}
function wirePicker(el, opts, cat, size, current, onSelect) {
  const input = $("input", el), dd = $(".dropdown", el);
  let query = "";
  const draw = () => {
    const hits = filterOptions(opts, query);
    dd.innerHTML = `<div class="dhead">${hits.length} of ${opts.length} options — scroll the full list or type to search</div>`
      + (hits.length ? hits.map(o =>
        `<button type="button" role="option" aria-selected="${o===current()}" data-v="${esc(o)}">${icon(cat,o,size)}<span>${esc(o)}</span></button>`).join("")
        : `<div class="none">No matches in the picker data.</div>`);
    dd.querySelectorAll("button[data-v]").forEach(b => {
      b.addEventListener("mousedown", e => e.preventDefault());
      b.onclick = () => { onSelect(b.dataset.v); };
    });
  };
  const open = () => { dd.hidden = false; input.setAttribute("aria-expanded","true"); draw(); };
  const close = () => { dd.hidden = true; input.setAttribute("aria-expanded","false"); };
  input.addEventListener("focus", () => { query = ""; input.value = ""; open(); });
  input.addEventListener("input", () => { query = input.value; open(); });
  input.addEventListener("blur", () => setTimeout(() => { close(); renderAll(); }, 150));
  input.addEventListener("keydown", e => {
    if (e.key === "Escape") { query = ""; close(); input.blur(); }
    if (e.key === "Enter") { const h = filterOptions(opts, query); if (h.length) onSelect(h[0]); }
  });
  const clear = $(".clear", el);
  if (clear) clear.onclick = () => onSelect(null);
}
function selectPlaceholder(key, value) {
  state.sel[key] = value;
  if (value) state.mode[key] = "pin";
  if (key === "class") { state.sel.ascendancy = null; state.mode.ascendancy = "open"; }
  renderAll();
}
function renderPlaceholders() {
  const wrap = $("#placeholders");
  wrap.innerHTML = PLACEHOLDERS.map(p => `
    <div class="ph" data-ph="${p.key}">
      <div class="ph-head"><span class="lab">${p.label}</span>
        ${p.badge ? `<span class="badge">${p.badge}</span>` : ""}${pinOpen(p.key)}</div>
      ${state.mode[p.key] === "open"
        ? `<div class="openbox"><b>Open — </b>${esc(p.key==="ascendancy" && !state.sel.class
            ? "pin a class first, then its ascendancy." : p.openText)}</div>`
        : pickerHTML(p.key, p.cat, p.size, state.sel[p.key], p.placeholder, p.clearable)}
      <div class="hint">${esc(p.hint())}</div>
    </div>`).join("")
    + `<div class="ph" data-ph="tier">
      <div class="ph-head"><span class="lab">Weapon tier</span>${pinOpen("tier")}</div>
      ${state.pinnedItems["Weapon 1"]
        ? `<div class="openbox"><b>Weapon pinned — </b>weapon tier is not applied to Weapon 1; your pinned weapon is calculated as pasted.</div>`
        : state.mode.tier === "open"
        ? `<div class="openbox"><b>Open — </b>Floor tier (${templateWeapon()[2][0][1]} ${esc(templateWeapon()[1])} on ${esc(templateWeapon()[0])}) assumed — tiers are not varied yet.</div>`
        : `<div class="seg-legend">Weapon tier you have (${esc(templateWeapon()[0])} · ${esc(templateWeapon()[1])} roll)</div>
           <div class="seg" role="group" aria-label="Weapon tier">
           ${templateWeapon()[2].map(([t,s]) => `<button type="button" data-tier="${t}"
             aria-pressed="${state.sel.tier===t}">${t}<small>${s}</small></button>`).join("")}
           </div>`}
    </div>
    <div class="ph" data-ph="resist">
      <div class="ph-head"><span class="lab">Resist gear</span>${pinOpen("resist")}</div>
      ${state.mode.resist === "open"
        ? `<div class="openbox"><b>Open — </b>Generate tries resist gear on and off for you.</div>`
        : `<div class="seg-legend">Resist gear you have</div>
           <div class="seg" role="group" aria-label="Resist gear">
             <button type="button" data-resist="on" aria-pressed="${state.sel.resist==="on"}">I have it (on)</button>
             <button type="button" data-resist="off" aria-pressed="${state.sel.resist==="off"}">None (off)</button>
           </div>`}
    </div>`;
  wrap.querySelectorAll("[data-mode]").forEach(b => b.onclick = () => {
    const k = b.dataset.key;
    state.mode[k] = b.dataset.mode;
    if (k === "class" && b.dataset.mode === "open") state.mode.ascendancy = "open";
    if (k === "tier" && b.dataset.mode === "pin" && !state.sel.tier) state.sel.tier = templateWeapon()[2][0][0];
    if (k === "resist" && b.dataset.mode === "pin" && state.sel.resist === "vary") state.sel.resist = "on";
    if (k === "resist" && b.dataset.mode === "open") state.sel.resist = "vary";
    renderAll();
  });
  wrap.querySelectorAll("[data-tier]").forEach(b => b.onclick = () => { state.sel.tier = b.dataset.tier; renderAll(); });
  wrap.querySelectorAll("[data-resist]").forEach(b => b.onclick = () => { state.sel.resist = b.dataset.resist; renderAll(); });
  PLACEHOLDERS.forEach(p => {
    const el = wrap.querySelector(`[data-picker="${p.key}"]`);
    if (el) wirePicker(el, p.options(), p.cat, p.size, () => state.sel[p.key],
      v => selectPlaceholder(p.key, v));
  });
  $("#coverageNote").textContent =
    "Coverage final: 15363 combinations — 486 curated-flagship, "+
    "8613 archetype-gear, 6264 utility-not-main (supporting groups, "+
    "not build mains), unknown 0.";
}
function chip(label, pinned) {
  return `<span class="chip${pinned?"":" open"}">${esc(label)} <b>${pinned?"Pinned":"Open — calculate"}</b></span>`;
}
function pinnedList() {
  const out = [];
  if (state.mode.class==="pin" && state.sel.class) out.push("Class: "+state.sel.class);
  if (state.mode.ascendancy==="pin" && state.sel.ascendancy) out.push("Ascendancy: "+state.sel.ascendancy);
  if (state.mode.main==="pin" && state.sel.main) out.push("Main skill: "+state.sel.main);
  if (state.mode.second==="pin" && state.sel.second) out.push("Second skill: "+state.sel.second);
  const sup = state.supports.filter(s=>s.mode==="pin"&&s.value).map(s=>s.value);
  if (sup.length) out.push("Supports: "+sup.join(" + "));
  if (state.mode.tier==="pin" && !state.pinnedItems["Weapon 1"])
    if (state.sel.tier) out.push("Weapon tier: "+state.sel.tier);
  if (state.mode.resist==="pin") out.push("Resist gear: "+state.sel.resist);
  if (state.buildMode) out.push(state.buildMode==="market"?"Market-first (real listings)":"Generated target (reference)", window.POE2_MARKET.budgetSummary(state.budgetCaps));
  if (state.presetId) out.push("Preset: "+window.POE2_PRESET.byId(state.presetId).name);
  const pins = pinnedPayload().map(p=>p.slot);
  if (pins.length) out.push("Items: "+pins.join(", "));
  return out;
}
function openList() {
  const out = ["tree variations"];
  if (state.mode.class==="open") out.push("class (not searched yet)");
  if (state.mode.ascendancy==="open") out.push("ascendancy (all of the pinned class searched)");
  if (state.mode.main==="open") out.push("main skill (not searched yet)");
  if (state.mode.second==="open") out.push("second skill");
  const openSup = state.supports.slice(0,state.sockets).filter(s=>s.mode==="open").length;
  if (openSup) out.push(openSup+" support socket(s)");
  if (state.mode.tier==="open" && !state.pinnedItems["Weapon 1"])
    out.push("weapon tier (Floor assumed)");
  if (state.mode.resist==="open"
      && !RESIST_SLOTS.every(s=>state.pinnedItems[s]))
    out.push("resist gear on/off");
  return out;
}
function blockers() {
  const b = [];
  if (!state.buildMode) b.push("a build source");
  if (!state.presetId) b.push("a preset");
  if (!(state.mode.class==="pin" && state.sel.class)) b.push("a class");
  if (!(state.mode.main==="pin" && state.sel.main)) b.push("a main skill");
  return b;
}
function renderGenBar() {
  const sup = state.supports.filter(s=>s.mode==="pin"&&s.value);
  const openSup = state.supports.slice(0,state.sockets).filter(s=>s.mode==="open").length;
  $("#chips").innerHTML =
    chip(state.sel.class||"Class", state.mode.class==="pin"&&!!state.sel.class)
    + chip(state.sel.ascendancy||"Ascendancy", state.mode.ascendancy==="pin"&&!!state.sel.ascendancy)
    + chip(state.sel.main||"Main skill", state.mode.main==="pin"&&!!state.sel.main)
    + ((state.mode.second==="pin"||state.sel.second)
        ? chip(state.sel.second||"Second skill", state.mode.second==="pin"&&!!state.sel.second) : "")
    + chip(sup.length ? sup.map(s=>s.value).join(" + ") : "Supports", sup.length>0 && openSup===0)
    + chip("Tree", false)
    + chip("Resist gear", state.mode.resist==="pin")
    + chip(state.pinnedItems["Weapon 1"] ? "Weapon pinned"
        : "Weapon tier "+(state.mode.tier==="pin"?(state.sel.tier||templateWeapon()[2][0][0]):"Floor"),
        !!state.pinnedItems["Weapon 1"] || state.mode.tier==="pin")
    + chip(state.buildMode==="market"?"Market-first":state.buildMode==="generated"?"Generated target (reference)":"Build source not chosen", !!state.buildMode) + chip(window.POE2_MARKET.budgetSummary(state.budgetCaps), state.budgetCaps.totalDivine!==null||state.budgetCaps.perSlotEnabled)
    + chip(state.presetId?"Preset: "+window.POE2_PRESET.byId(state.presetId).name:"Preset not chosen", !!state.presetId)
    + chip(pinnedPayload().length
        ? "Items: "+pinnedPayload().map(p=>p.slot).join(", ") : "Items",
        pinnedPayload().length>0);
  $("#summary").innerHTML =
    `<strong>Pinned — kept fixed:</strong> ${esc(pinnedList().join(" · ")||"nothing yet")}<br>
     <strong>Open — calculated for you:</strong> ${esc(openList().join(" · "))}`
    + (RESIST_SLOTS.every(s=>state.pinnedItems[s])
        ? `<br>All resist slots pinned — resist-gear axis collapses, candidate count drops (24 → 12 at full variation).`
        : "");
  const b = blockers(); $("#blockers").textContent = b.length
    ? `To Generate, pin: ${b.join(" and ")}. The calc works inside one class and one main skill; it does not search across them yet.`
    : "";
}
/* In-game paper-doll silhouette (UAT2 v2): see styles.css geometry;
   Ring 3 / jewels / weapon-swap in the secondary strip below. */
const SLOTS = [
  ["weapon","Weapon 1","pos-weapon1 tall","icon_weapon"],
  ["helmet","Helmet","pos-helmet","icon_helmet"],
  ["amulet","Amulet","pos-amulet","icon_amulet"],
  ["body","Body Armour","pos-body","icon_body_armour"],
  ["offhand","Weapon 2","pos-weapon2 tall","icon_weapon"],
  ["ringl","Ring 1","pos-ring1","icon_ring_left"],
  ["gloves","Gloves","pos-gloves","icon_gloves"],
  ["belt","Belt","pos-belt","icon_belt"],
  ["ringr","Ring 2","pos-ring2","icon_ring_right"],
  ["boots","Boots","pos-boots","icon_boots"],
  ["flask1","Flask 1","pos-flask1",null],
  ["flask2","Flask 2","pos-flask2",null],
  ["charm1","Charm 1","pos-charm1",null],
  ["charm2","Charm 2","pos-charm2",null],
  ["charm3","Charm 3","pos-charm3",null],
];
const SECONDARY_FIXED = [
  ["ring3","Ring 3","icon_ring_left"],
  ["swap1","Weapon 1 Swap","icon_weapon"],
  ["swap2","Weapon 2 Swap","icon_weapon"],
];
function slotNameForKey(key) {
  const fixed = SLOTS.concat(SECONDARY_FIXED).find(x => x[0] === key);
  if (fixed) return fixed[1];
  const j = /^jewel(\d+)$/.exec(key || "");
  return j ? "Jewel " + j[1] : "Weapon 1";
}
function previewItems() {
  /* Blank/New: Result stays empty. Only items the user pinned
     themselves preview here; generated/restored rows fill the
     doll via state.topItems. No template/resist sample items. */
  return pinnedPayload().map(p => parsePinnedLocal(p.slot, p.text));
}
function dollItems() {
  const src = (state.topItems || previewItems()).slice();
  /* Jewels ride row.jewels[]: assign Jewel 1..N in socket order. */
  (state.topJewels || []).forEach((j, i) => {
    const slot = j.slot || "Jewel " + (i + 1);
    if (!src.some(x => x.slot === slot))
      src.push(Object.assign({}, j, { slot }));
  });
  return Object.fromEntries(src.map(i=>[i.slot,i]));
}
function slotDisplay(key, slotName, items) {
  const item = items[slotName];
  if (item) return {name:item.displayName||item.name||item.base,
    label:slotName, item};
  return {name:"Empty", label:slotName, item:null};
}
function slotButton(key, slotName, cls, img, items, secondary) {
  const d = slotDisplay(key, slotName, items);
  const rarity = d.item
    ? String(d.item.rarity || "normal").toLowerCase() : "empty";
  const pin = d.item && state.topItems && d.item.provenance === "market" ? `<span class="pinstate prov">Market listing</span>`
    : d.item && state.topItems && /^(Flask|Charm|Jewel) /.test(slotName) && d.item.provenance !== "pinned" ? `<span class="pinstate prov">Generated</span>`
    : d.item && d.item.provenance === "pinned"
    ? `<span class="pinstate prov">${state.pinnedMeta[slotName]
        && state.pinnedMeta[slotName].source === "catalog"
        ? "Pinned unique" : "Pinned mine"}</span>`
    : "";
  /* Augment dots: filled=rune calculated, hollow=empty; none=no
     sockets on base (jewellery/flask/charm/jewel) or preview. */
  const sockList=d.item&&Array.isArray(d.item.sockets)?d.item.sockets:null;
  const sockLimit=d.item&&d.item.socketLimit!=null?d.item.socketLimit:(sockList?sockList.length:0);
  const sockFilled=sockList?sockList.filter(s=>(typeof s==="string"?s:s&&s.rune)).length:0;
  const dots=sockLimit?`<span class="sock-dots" aria-hidden="true">${Array.from({length:sockLimit},(_,i)=>`<span class="sock-dot${i<sockFilled?" filled":""}"></span>`).join("")}</span>`:"";
  const sockLabel=sockLimit?`, augment sockets ${sockFilled} of ${sockLimit} filled`:"";
  return `<button type="button" data-slot="${key}"
    class="slot ${cls} rarity-${rarity}${d.item ? "" : " slot-empty"}"
    aria-pressed="${state.slot===key}"
    title="${esc(slotName)}${d.item ? " — " + esc(d.name) : " — empty"}${sockLabel}"
    aria-label="${esc(slotName)}${d.item ? ": " + esc(d.name) : ", empty"}${sockLabel}">
    ${slotIconHTML(key, slotName, d.item, img)}
    ${secondary ? `<span class="nm">${esc(d.item ? d.name : "Empty")}</span>` : ""}
    ${dots}
    <span class="lb">${esc(slotName)}</span>${pin}
  </button>`;
}
function renderDoll() {
  renderWeaponSets();
  const items = dollItems();
  const jewelKeys = Object.keys(items)
    .filter(s => /^Jewel \d+$/.test(s))
    .sort((a, b) => (+a.slice(6)) - (+b.slice(6)));
  if (!jewelKeys.includes("Jewel 1")) jewelKeys.unshift("Jewel 1");
  const secondary = [["ring3","Ring 3","icon_ring_left"]]
    .concat(jewelKeys.map(s => ["jewel" + s.slice(6), s, null]));
  const swapPair = SECONDARY_FIXED.slice(1); // Weapon Set 2 pair
  $("#doll").innerHTML =
    SLOTS.map(([key,slotName,cls,img]) =>
      slotButton(key, slotName, cls, img, items, false)).join("")
    + `<div class="secondary-strip">
        <div class="strip-label">${window.POE2_MECHANIC ? window.POE2_MECHANIC.stripLabelHTML(state.selectedRow, 1, "Weapon Set 1 — doll pair (Weapon 1 · Weapon 2) · Outside the doll: Ring 3 · passive-tree jewels") : "Weapon Set 1 — doll pair (Weapon 1 · Weapon 2) · Outside the doll: Ring 3 · passive-tree jewels"}</div>
        <div class="secondary-slots">${secondary.map(([key,slotName,img]) => slotButton(key, slotName, "secondary", img, items, true)).join("")}</div>
        <div class="strip-label">${window.POE2_MECHANIC ? window.POE2_MECHANIC.stripLabelHTML(state.selectedRow, 2, "Weapon Set 2 — swap pair") : "Weapon Set 2 — swap pair"}</div>
        <div class="secondary-slots">${swapPair.map(([key,slotName,img]) => slotButton(key, slotName, "secondary", img, items, true)).join("")}</div></div>`;
  $("#doll").querySelectorAll("[data-slot]").forEach(b => b.onclick = () => {
    state.slot = b.dataset.slot;
    const name = slotNameForKey(state.slot);
    if (ALL_SLOTS.includes(name)) state.pinSlot = name;
    renderDoll();
    persistSession();
  });
  if (window.POE2_ITEM_TOOLTIP) {
    const entries = new Map();
    $("#doll").querySelectorAll("[data-slot]").forEach(b => {
      const sn = slotNameForKey(b.dataset.slot);
      const it = slotDisplay(b.dataset.slot, sn, items).item;
      entries.set(b.dataset.slot, { slotName: sn,
        html: window.POE2_RESULT.itemCardHTML(it, sn,
          { iconSrc: itemIconSrc(it),
            hideAbsentTag: !!(it && (it.provenance === "pinned" || it.provenance === "imported")) || !!(state.selectedRow && (state.selectedRow.isImported || state.selectedRow.source === "imported")),
            price: it && state.tradePrices && state.tradePrices.data
              ? (state.tradePrices.data.prices || [])
                  .find(pr => pr.slot === it.slot) : null }) });
    });
    window.POE2_ITEM_TOOLTIP.wire($("#doll"), entries);
  }
  const slotName = slotNameForKey(state.slot);
  const d = slotDisplay(state.slot, slotName, items);
  const item = d.item;
  const baseLine = item
    ? (item.provenance==="pinned"
        ? (state.pinnedMeta[item.slot]&&state.pinnedMeta[item.slot].source==="catalog"
          ? "catalog unique · mid-roll assumption · PoB-default variant · pinned by you"
          : "pinned by you · as pasted, mod legality not verified")
        : item.provenance==="market" ? "real market listing (sample — may sell)"
        : item.provenance==="synergy"
        ? "synergy set item (curated candidate)"
        : /^Jewel /.test(item.slot)
        ? "passive-tree jewel · " + (item.provenance || "archetype")
          + (item.nodeId ? " · socket node " + item.nodeId : "")
        : (state.topGearSet&&state.topGearSet!=="resist-test-set"
          ? "archetype gear target (legal rare set, not a market item)"
          : "template resist gear (test set)"))
      +(state.topItems
        ? (state.selectedIndex ? " · from selected Generate candidate"
                               : " · from top Generate candidate")
        : " · pinned by you, not calculated yet")
    : "";
  const cfg = window.POE2_CALC || {};
  const pinTools = `<div class="pineditor">
      <label>Pin your item
        <select id="pinSlot" aria-label="Slot to pin">
          ${ALL_SLOTS.map(s=>`<option ${s===state.pinSlot?"selected":""}>${s}</option>`).join("")}
        </select></label>
      <textarea id="pinText" rows="6" aria-label="Pasted item text"
        placeholder="Paste item text (game Ctrl+C or Path of Building format), e.g. Rarity: Rare / name / base / mod lines">${esc(state.pinnedItems[state.pinSlot]||"")}</textarea>
      <div class="pinbtns">
        <button type="button" id="pinItem">Pin this item</button>
        <button type="button" id="clearPin" ${state.pinnedItems[state.pinSlot]?"":"disabled"}>Clear pin</button>
        <button type="button" id="validatePin" ${cfg.endpoint?"":"disabled"}>Validate with calc</button>
      </div>
      <p class="note">Pinning only updates your selection — nothing calculates until Generate.
      ${cfg.endpoint ? "Validate runs one real calc candidate to preview what Path of Building equips."
        : "Calc not connected on this page yet: pins are kept here and validated by Generate once the calc is hosted."}
      Pinned items are calculated as pasted; mod legality is not verified.</p>
      ${state.pinMsg?`<p class="pinmsg ${state.pinMsgKind}" role="alert">${esc(state.pinMsg)}</p>`:""}
    </div>`
    + (window.POE2_CATALOG ? window.POE2_CATALOG.html(catalogCtx()) : "")
    + searchHTML();
  $("#itemcard").innerHTML =
    window.POE2_RESULT.itemCardHTML(item, slotName,
      { baseLine, generatedLabel: !!state.topItems, hideAbsentTag: !!(item && (item.provenance === "pinned" || item.provenance === "imported")) || !!(state.selectedRow && (state.selectedRow.isImported || state.selectedRow.source === "imported")),
        iconSrc: itemIconSrc(item),
        price: item && state.tradePrices && state.tradePrices.data
          ? (state.tradePrices.data.prices || [])
              .find(pr => pr.slot === item.slot) : null })

    + (state.topItems
        ? `<details class="sheet-details pin-tools"
            ${state.pinToolsOpen ? "open" : ""}>
            <summary>Pin your own item · uniques catalog · Search upgrades</summary>
            <div class="det-body">${pinTools}</div></details>`
        : pinTools);
  const pinDet = $("#itemcard .pin-tools");
  if (pinDet) {
    pinDet.ontoggle = () => { state.pinToolsOpen = pinDet.open; };
    const sum = pinDet.querySelector("summary");
    if (sum) sum.onclick = () => { state.pinToolsOpen = !pinDet.open; };
  }
  $("#pinSlot").onchange = e => { state.pinSlot = e.target.value; state.pinMsg=""; renderDoll(); };
  $("#pinItem").onclick = () => {
    const text = $("#pinText").value;
    const err = pinLocalError(state.pinSlot, text);
    if (err) { state.pinMsg = err; state.pinMsgKind = "bad"; renderDoll(); return; }
    state.pinnedItems[state.pinSlot] = text.trim();
    delete state.pinnedMeta[state.pinSlot];
    state.topItems = null; state.emptySlots = null;
    state.pinMsg = state.pinSlot+" pinned — Generate will calculate around it.";
    state.pinMsgKind = "good";
    renderAll();
  };
  $("#clearPin").onclick = () => {
    delete state.pinnedItems[state.pinSlot];
    delete state.pinnedMeta[state.pinSlot];
    state.topItems = null; state.emptySlots = null;
    state.pinMsg = state.pinSlot+" pin cleared — slot empty/Open again.";
    state.pinMsgKind = "good";
    renderAll();
  };
  $("#validatePin").onclick = validatePins;
  if (window.POE2_CATALOG) window.POE2_CATALOG.wire($("#itemcard"), catalogCtx());
  wireSearch($("#itemcard"));
}
function kv(k,v) { return `<div class="kv"><span class="k">${esc(k)}</span><span class="v">${v}</span></div>`; }
async function generate() { if (window.isGenerating && window.isGenerating()) return;
  const out = $("#generateResult");
  const b = blockers();
  if (b.length) {
    out.innerHTML = `<div class="downbox" role="alert"><strong>Pin ${esc(b.join(" and "))} first.</strong>
      The calc works inside one class and one main skill; it does not search across them yet.</div>`;
    return;
  }
  const cfg = window.POE2_CALC || {};
  if (!cfg.endpoint) {
    out.innerHTML = `<div class="downbox" role="alert"><strong>Calc service not connected yet.</strong>
      Nothing was calculated and no numbers are invented. Your selections are kept above; the measured
      reference table below is real precomputed data — not a live result for this selection.</div>`;
    $("#reference").scrollIntoView({behavior:"smooth", block:"nearest"});
    return;
  }
  const sup = state.supports.filter(s=>s.mode==="pin"&&s.value).map(s=>s.value);
  const payload = { class:state.sel.class, ascendancy:state.sel.ascendancy,
    mainSkill:state.sel.main, secondSkill:state.mode.second==="pin"?state.sel.second:null,
    supports: sup.length?sup:undefined, league:state.league, tier:(state.mode.tier==="pin"&&state.sel.tier)?state.sel.tier:"Floor",
    level:state.level, ...window.POE2_PRESET.payload(state.presetId),
    mode:state.buildMode, budgetDivine:window.POE2_MARKET.budgetPayload(state.budgetCaps),
    resistGear: state.mode.resist==="pin" ? state.sel.resist==="on" : null,
    optimize: state.optimize !== false,
    pinnedItems: pinnedPayload().length ? pinnedPayload() : undefined };
  beginGenerate(payload);
  /* Progress + Cancel: wipes old result, locks Finder controls
     immediately; restored on done/error/cancel. */
  const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
  window.POE2_GEN_PROGRESS.begin({ endpoint: cfg.endpoint, mode: state.buildMode, onCancel: ac ? () => ac.abort() : null });
  try {
    const d = await window.POE2_ASYNC_GEN.runAsyncGenerate(cfg.endpoint, payload, {
      signal: ac ? ac.signal : undefined,
      onJob: jobId => { setGenerateJob(jobId); window.POE2_GEN_PROGRESS.setJob(jobId); },
      onProgress: (text, snap, meta) => window.POE2_GEN_PROGRESS.update(snap, text, meta) });
    window.POE2_GEN_PROGRESS.finish(); endGenerate(d);
  } catch (e) {
    failGenerate(e); window.POE2_GEN_PROGRESS.finish({ render: true });
    out.innerHTML = e.cancelled
      ? `<div class="downbox" role="alert"><strong>Generate cancelled.</strong> No result was calculated and no numbers are shown; your selections and pins are kept exactly as they were.</div>`
      : `<div class="downbox" role="alert"><strong>Generate failed:</strong> ${esc(e.message)}. No numbers shown rather than invented ones.</div>`;
  }
}
function loadExample() {
  Object.assign(state, { league:LEAGUES[0], level:90, sockets:5, optimize:true, buildMode:"market", budgetCaps:window.POE2_MARKET.defaultCaps() }); window.POE2_PRESET.apply(state,"balanced");
  state.sel = { class:"Sorceress", ascendancy:"Stormweaver", main:"Fireball", second:"Spark",
                tier:"Floor", resist:"vary" };
  state.mode = { class:"pin", ascendancy:"pin", main:"pin", second:"pin", tier:"pin", resist:"open" };
  state.supports = [null,null,null,null,null].map(() => ({value:null, mode:"open"}));
  state.topItems = null; state.emptySlots = null; state.pinnedItems = {}; state.pinnedMeta = {}; state.pinMsg="";
  $("#generateResult").innerHTML = ""; clearSessionResult();
  syncControls(); renderAll();
}
function clearAll() {
  if (window.POE2_HISTORY && window.POE2_HISTORY.newFinder) {
    window.POE2_HISTORY.newFinder(); return;
  }
}
function syncControls() {
  $("#league").value = state.league;
  $("#level").value = state.level;
  renderPresetCards();
}
function renderPresetCards() {
  const host = $("#presetCards"); if (!host) return;
  host.innerHTML = window.POE2_PRESET.cardsHTML(state.presetId);
  host.querySelectorAll("[data-preset-id]").forEach(b => {
    b.onclick = () => { window.POE2_PRESET.apply(state, b.dataset.presetId);
      renderPresetCards(); renderGenBar(); renderStats(); persistSession(); };
  });
  $("#presetSummary").textContent = window.POE2_PRESET.summary(
    state.presetId, { level: state.level, league: state.league })
    + " · Selection ≠ execution.";
}
let leagueRatesById = Object.create(null);
function syncLeagueContext() {
  const entry = leagueRatesById[state.league] || null;
  const rates = entry && entry.rates ? entry.rates : null;
  if (window.POE2_VERSION && typeof window.POE2_VERSION.setLeagueContext === "function")
    window.POE2_VERSION.setLeagueContext(state.league, rates);
  const hint = $("#leagueFxHint");
  if (hint) {
    if (rates && Number.isFinite(+rates.exaltedPerDivine) && +rates.exaltedPerDivine > 0) {
      const ex = Math.round(+rates.exaltedPerDivine);
      const ch = Number.isFinite(+rates.chaosPerDivine) && +rates.chaosPerDivine > 0
        ? ` · ${Math.round(+rates.chaosPerDivine)} chaos` : "";
      const note = rates.fxFallbackLeague
        ? " · HC softcore FX fallback"
        : (rates.stale ? " · stale FX" : "");
      hint.textContent = `1 div ≈ ${ex} ex${ch}${note}`;
      hint.classList.toggle("stale", !!(rates.stale || rates.fxFallbackLeague));
    } else {
      hint.textContent = "";
      hint.classList.remove("stale");
    }
  }
  if (window.POE2_VERSION) {
    const vf = $("#versionFooter");
    if (vf) vf.innerHTML = window.POE2_VERSION.footerHTML();
    else document.querySelectorAll(".version-box").forEach(box => {
      if (box.parentElement) box.parentElement.innerHTML = window.POE2_VERSION.footerHTML();
    });
  }
}
async function loadPublicLeagues() {
  const cfg = window.POE2_CALC || {};
  if (!cfg.endpoint || typeof fetch !== "function") return;
  try {
    const base = String(cfg.endpoint).replace(/\/$/, "");
    const headers = typeof window.POE2SessionHeaders === "function"
      ? window.POE2SessionHeaders() : {};
    const res = await fetch(`${base}/public/leagues`, { headers });
    if (!res || !res.ok) return;
    const data = await res.json();
    if (!data || !data.ok || !Array.isArray(data.leagues)) return;
    const next = Object.create(null);
    for (const lg of data.leagues) {
      if (lg && typeof lg.id === "string" && lg.id) next[lg.id] = lg;
    }
    leagueRatesById = next;
    syncLeagueContext();
    if (state.selectedRow && typeof renderResultSheet === "function")
      renderResultSheet();
  } catch (e) {}
}
function renderAll() { if (window.isGenerating && window.isGenerating()) return; /* progress owns the sheet; no stale repaint */
  if (!state.topItems && state.selectedRow) {
    /* A pin/selection change invalidated the calculated sheet:
       clear it rather than showing stale numbers as current. */
    state.selectedRow = null; state.resultResp = null;
    state.resultRestoredAt = null; state.topJewels = null;
    state.topSpirit = null; state.topGroups = null;
    const out = $("#generateResult");
    if (out && /Results ready|Restored from your last/.test(out.innerHTML))
      out.innerHTML = "";
  }
  syncLeagueContext();
  renderHero(); renderMarketControls(); renderPresetCards(); renderPlaceholders(); renderGenBar();
  renderDoll(); renderStats(); renderSkills(); renderTree();
  renderResultSheet();
  if (window.POE2_RESULT) window.POE2_RESULT.wireTips(document);
  persistSession();
}
$("#league").onchange = e => { state.league = e.target.value; syncLeagueContext(); renderHero(); renderPresetCards(); renderGenBar(); if (state.selectedRow && typeof renderResultSheet === "function") renderResultSheet(); persistSession(); };
$("#level").onchange = e => { state.level = Math.min(100, Math.max(1, +e.target.value||90)); renderHero(); renderPresetCards(); renderStats(); persistSession(); };
if ($("#optimizeToggle")) { $("#optimizeToggle").checked = state.optimize !== false; $("#optimizeToggle").onchange = e => { state.optimize = !!e.target.checked; renderGenBar(); persistSession(); }; }
$("#generate").onclick = generate; $("#loadExample").onclick = loadExample; $("#clearAll").onclick = clearAll;
document.querySelectorAll("[data-sort]").forEach(b => b.onclick = () => { state.sort = b.dataset.sort; renderRef(); persistSession(); });
$("#themeToggle").onclick = e => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  e.target.textContent = next === "dark" ? "Light theme" : "Dark theme";
  persistSession();
};
restoreSession();
renderAll(); renderRef();
loadPublicLeagues();
initSessionUI();
if (window.POE2_HISTORY) window.POE2_HISTORY.initHistoryUI();
if (typeof module !== "undefined") module.exports = { state, filterOptions, blockers, pinnedList, openList, pinnedPayload, pinLocalError, parsePinnedLocal, syncLeagueContext, loadPublicLeagues };
