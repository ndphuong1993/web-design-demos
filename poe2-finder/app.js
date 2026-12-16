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
const RESIST_SET = [
  ["Helmet","Test Helm","Rusted Greathelm",["+25% to Fire Resistance","+25% to Cold Resistance"]],
  ["Body Armour","Test Body","Rusted Cuirass",["+25% to Fire Resistance","+25% to Lightning Resistance","+10% to all Elemental Resistances"]],
  ["Gloves","Test Gloves","Stocky Mitts",["+25% to Cold Resistance","+25% to Lightning Resistance"]],
  ["Boots","Test Boots","Rough Greaves",["+25% to Fire Resistance","+25% to Cold Resistance"]],
  ["Amulet","Test Amulet","Crimson Amulet",["+25% to Fire Resistance","+25% to Lightning Resistance"]],
  ["Ring 1","Test Ring One","Iron Ring",["+25% to Cold Resistance","+25% to Lightning Resistance"]],
  ["Ring 2","Test Ring Two","Iron Ring",["+25% to Fire Resistance","+25% to Cold Resistance"]],
  ["Belt","Test Belt","Rawhide Belt",["+25% to Fire Resistance","+25% to Lightning Resistance"]],
];
function isSlice() {
  return D.tops.some(t => t.class===state.sel.class
    && t.ascendancy===state.sel.ascendancy && t.skill===state.sel.main);
}
function templateWeapon() {
  if (isSlice() && CLASS_WEAPONS[state.sel.class])
    return CLASS_WEAPONS[state.sel.class];
  return CLASS_WEAPONS.Sorceress;
}
function tierRoll() {
  const tiers = templateWeapon()[2];
  const t = state.mode.tier==="pin" ? state.sel.tier : "Floor";
  return (tiers.find(x=>x[0]===t)||tiers[0])[1];
}
const state = {
  league: LEAGUES[0], enemy: "mapping", level: 90, resistGate: false,
  sel: { class:"Sorceress", ascendancy:"Stormweaver", main:"Fireball", second:"Spark",
         tier:"Floor", resist:"vary" },
  mode: { class:"pin", ascendancy:"pin", main:"pin", second:"pin", tier:"pin", resist:"open" },
  sockets: 5,
  supports: [null,null,null,null,null].map(() => ({ value:null, mode:"open" })),
  slot: "weapon", sort: "top", topItems: null, emptySlots: null,
  pinnedItems: {}, pinnedMeta: {}, pinSlot: "Weapon 1", pinMsg: "", pinMsgKind: "",
  catalogOpen: false, catalogQuery: "", catalogSlot: "all",
};
const ALL_SLOTS = ["Weapon 1","Weapon 2","Helmet","Body Armour","Gloves",
  "Boots","Amulet","Ring 1","Ring 2","Ring 3","Belt","Flask 1","Flask 2",
  "Charm 1","Charm 2","Charm 3","Jewel 1"];
const RESIST_SLOTS = ["Helmet","Body Armour","Gloves","Boots","Amulet",
  "Ring 1","Ring 2","Belt"];
const $ = (s,r=document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function icon(cat, name, size) {
  const f = name && D.icons[cat] && D.icons[cat][name];
  const src = f && window.POE2_ICONS && window.POE2_ICONS[f];
  if (src) return `<img class="gicon" src="${src}" alt="" aria-hidden="true" loading="lazy"
    decoding="async" width="${size}" height="${size}" style="width:${size}px;height:${size}px">`;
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
    hint:() => "All 568 active skills — scroll the full list or type to search (e.g. Spark, Fireball).",
    openText:"pin a main skill to Generate — skills are not searched yet." },
  { key:"second", label:"Second skill", cat:"skills", size:28, badge:null,
    options:() => D.skills, placeholder:"Search all active skills",
    hint:() => "All 568 active skills — scroll the full list or type to search.",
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
    "Coverage final: 15336 combinations — 486 curated-flagship, "+
    "8532 archetype-gear, 6318 utility-not-main (supporting groups, "+
    "not build mains), unknown 0.");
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
    out.push("Weapon tier: "+state.sel.tier);
  if (state.mode.resist==="pin") out.push("Resist gear: "+state.sel.resist);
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
        : "Weapon tier "+(state.mode.tier==="pin"?state.sel.tier:"Floor"),
        !!state.pinnedItems["Weapon 1"] || state.mode.tier==="pin")
    + chip(pinnedPayload().length
        ? "Items: "+pinnedPayload().map(p=>p.slot).join(", ") : "Items",
        pinnedPayload().length>0);
  $("#summary").innerHTML =
    `<strong>Pinned — kept fixed:</strong> ${esc(pinnedList().join(" · ")||"nothing yet")}<br>
     <strong>Open — calculated for you:</strong> ${esc(openList().join(" · "))}`
    + (RESIST_SLOTS.every(s=>state.pinnedItems[s])
        ? `<br>All resist slots pinned — resist-gear axis collapses, candidate count drops (24 → 12 at full variation).`
        : "");
  const b = blockers();
  $("#blockers").textContent = b.length
    ? `To Generate, pin: ${b.join(" and ")}. The calc works inside one class and one main skill; it does not search across them yet.`
    : "";
}
function renderHero() {
  const asc = state.mode.ascendancy==="pin" ? state.sel.ascendancy : null;
  const cls = state.mode.class==="pin" ? state.sel.class : null;
  $("#portrait").innerHTML = asc ? icon("ascendancies", asc, 64)
    : cls ? icon("classes", cls, 64) : "?";
  $("#heroSub").textContent = `${state.league} · pin what you have, leave the rest open`;
  $("#heroMeta").innerHTML = `
    <div><dt>Class</dt><dd>${cls?icon("classes",cls,24)+esc(cls):"Open"}</dd></div>
    <div><dt>Ascendancy</dt><dd>${asc?icon("ascendancies",asc,24)+esc(asc):"Open"}</dd></div>
    <div><dt>Level</dt><dd>${state.level}</dd></div>`;
  $("#portalTitle").textContent = "Build portal · " + state.league;
}
const SLOTS = [
  ["weapon","Weapon 1","s-weapon tall rare","icon_weapon",2],
  ["offhand","Weapon 2","s-offhand tall placeholder","icon_shield",0],
  ["helmet","Helmet","s-helmet rare","icon_helmet",2],
  ["amulet","Amulet","s-amulet rare","icon_amulet",2],
  ["body","Body Armour","s-body rare","icon_body_armour",3],
  ["ringl","Ring 1","s-ringl rare","icon_ring_left",2],
  ["ringr","Ring 2","s-ringr rare","icon_ring_right",2],
  ["gloves","Gloves","s-gloves rare","icon_gloves",2],
  ["boots","Boots","s-boots rare","icon_boots",2],
  ["belt","Belt","s-belt rare","icon_belt",2],
];
function previewItems() {
  const [base, modKind] = templateWeapon();
  let items = [{slot:"Weapon 1", name:base, base, rarity:null,
    mods:[tierRoll().slice(1)+" increased "+modKind], provenance:"template"}];
  if (state.mode.resist==="pin" && state.sel.resist==="on")
    for (const [slot,name,b,mods] of RESIST_SET)
      items.push({slot,name,base:b,rarity:"RARE",mods,provenance:"template"});
  items = items.filter(i => !state.pinnedItems[i.slot]);
  for (const p of pinnedPayload())
    items.push(parsePinnedLocal(p.slot, p.text));
  return items;
}
function dollItems() {
  const src = state.topItems || previewItems();
  return Object.fromEntries(src.map(i=>[i.slot,i]));
}
function slotDisplay(key, slotName, items) {
  const item = items[slotName];
  if (item) return {name:item.name||item.base, label:slotName, item};
  if (state.topItems) return {name:"Open", label:slotName, item:null};
  if (key==="offhand") return {name:"Open", label:slotName, item:null};
  if (state.mode.resist==="open") {
    const piece = RESIST_SET.find(r=>r[0]===slotName);
    if (piece) return {name:"Resist gear?", label:slotName,
      item:{slot:slotName,name:piece[1],base:piece[2],rarity:"RARE",
            mods:piece[3],provenance:"template",varied:true}};
  }
  return {name:"Open", label:slotName, item:null};
}
function renderDoll() {
  const items = dollItems();
  $("#doll").innerHTML = SLOTS.map(([key,slotName,cls,img,dots]) => {
    const d = slotDisplay(key, slotName, items);
    const frame = d.item ? cls : cls.replace(/\b(rare|magic)\b/g,"placeholder");
    return `
    <button type="button" class="slot ${frame}" data-slot="${key}"
      aria-pressed="${state.slot===key}" title="${esc(d.label)}">
      <img src="${SLOT_ICONS[img]}" alt="" aria-hidden="true">
      <span class="nm">${esc(d.name)}</span>
      <span class="lb">${esc(d.label)}</span>
      ${d.item&&d.item.provenance==="pinned"?`<span class="pinstate">${state.pinnedMeta[slotName]&&state.pinnedMeta[slotName].source==="catalog"?"Pinned unique":"Pinned mine"}</span>`
        : key==="weapon"?`<span class="pinstate">${state.mode.tier==="pin"?"Pinned tier":"Tier assumed"}</span>`:""}
      ${d.item&&dots?`<span class="dots">${"<i class=\"dot\"></i>".repeat(dots)}</span>`:""}
    </button>`;}).join("")
    + `<div class="s-flasks" aria-label="Flasks and charms (display only)">
       <span class="flask">Flask</span><span class="flask">Flask</span>
       <span class="flask">Charm</span><span class="flask">Charm</span><span class="flask">Charm</span></div>`;
  $("#doll").querySelectorAll("[data-slot]").forEach(b => b.onclick = () => {
    state.slot = b.dataset.slot;
    state.pinSlot = (SLOTS.find(x=>x[0]===state.slot)||SLOTS[0])[1];
    renderDoll();
  });
  const slotName = (SLOTS.find(x=>x[0]===state.slot)||SLOTS[0])[1];
  const d = slotDisplay(state.slot, slotName, items);
  const item = d.item;
  const nm = item ? (item.name||item.base) : slotName+" — Open";
  const base = item
    ? item.base+" · "+(item.provenance==="pinned"
        ? (state.pinnedMeta[item.slot]&&state.pinnedMeta[item.slot].source==="catalog"
          ? "catalog unique · mid-roll assumption · PoB-default variant · pinned by you"
          : "pinned by you · as pasted, mod legality not verified")
        : item.slot==="Weapon 1"
        ? "template weapon, "+(state.mode.tier==="pin"?state.sel.tier:"Floor")+" tier"
        : (state.topGearSet&&state.topGearSet!=="resist-test-set"
          ? "archetype gear target (legal rare set, not a market item)"
          : "template resist gear (test set)"))
      +(item.varied?" · resist axis Open — Generate tries on and off":"")
      +(state.topItems?" · from top Generate candidate":" · template preview")
    : "No item equipped in this slot"+(state.topItems?" in the top candidate":" yet");
  const mods = item ? item.mods.slice() : ["Honest empty slot — nothing calculated here yet"];
  if (item) mods.push("Augment sockets: display-only in v1");
  const cfg = window.POE2_CALC || {};
  $("#itemcard").innerHTML = `<div class="nm">${esc(nm)}</div><div class="base">${esc(base)}</div><hr>`
    + mods.map(m=>`<div class="mod">${esc(m)}</div>`).join("")
    + `<div class="pineditor">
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
    state.pinMsg = state.pinSlot+" pin cleared — template/Open again.";
    state.pinMsgKind = "good";
    renderAll();
  };
  $("#validatePin").onclick = validatePins;
  if (window.POE2_CATALOG) window.POE2_CATALOG.wire($("#itemcard"), catalogCtx());
  wireSearch($("#itemcard"));
}
function kv(k,v) { return `<div class="kv"><span class="k">${esc(k)}</span><span class="v">${v}</span></div>`; }
function renderSkills() {
  const main = state.sel.main, second = state.mode.second==="pin" ? state.sel.second : null;
  const pinnedElsewhere = i => state.supports
    .filter((s,j)=>j!==i && s.mode==="pin" && s.value).map(s=>s.value);
  let sockets = "";
  for (let i=0;i<state.sockets;i++) {
    const s = state.supports[i];
    sockets += `<div class="sockrow">
      ${icon("supports", s.mode==="pin"?s.value:null, 22)}
      <span class="slabel">${s.mode==="pin" ? esc(s.value||`Socket ${i+1} — choose a gem`)
        : `Socket ${i+1} — open, calculated for you`}</span>
      <span class="pinopen" role="group" aria-label="Socket ${i+1} pin or open">
        <button type="button" class="pin" data-sock="${i}" data-smode="pin" aria-pressed="${s.mode==="pin"}">Pin mine</button>
        <button type="button" class="open" data-sock="${i}" data-smode="open" aria-pressed="${s.mode==="open"}">Leave open</button>
      </span></div>`
      + (s.mode==="pin" ? `<div class="sockpicker" data-sockpicker="${i}"></div>` : "");
  }
  const locked = state.sockets < 5
    ? `<div class="lockedline"><span class="lockcirc" aria-hidden="true">🔒</span>
       Sockets ${state.sockets+1}–5 locked by the socket-count setting.</div>` : "";
  $("#skillGroups").innerHTML = `
    <div class="group">
      <div class="grow">${icon("skills",main,28)}
        <div class="gname"><b>${esc(main||"No main skill")}</b>
        <span class="note">main skill · ${state.mode.main}</span></div>
        <label>Sockets <select id="socketCount" aria-label="Support socket count">
          <option value="5" ${state.sockets===5?"selected":""}>Template default (5)</option>
          ${[1,2,3,4,5].map(n=>`<option value="${n}" ${state.sockets===n?"selected":""}>${n} socket${n>1?"s":""}</option>`).join("")}
        </select></label></div>
      <p class="note">Pin support gems you have; open sockets are filled/varied by Generate and may stay empty.
      All 658 support gems are searchable; tag compatibility is not checked yet. Socket count is a
      display/pinning limit in v1.</p>
      <div class="sockets">${sockets}${locked}</div>
    </div>
    <div class="group">
      <div class="grow">${icon("skills",second,28)}
        <div class="gname"><b>${esc(second||"No second skill")}</b>
        <span class="note">${second?"second skill · pinned":"open — none pinned"}</span></div></div>
      <div class="second-sockets">${[0,1,2,3,4].map(() =>
        `<span class="lockcirc" aria-hidden="true">·</span>`).join("")}</div>
      <p class="note">Second-skill supports are not pinned separately and second skills are not searched yet.</p>
    </div>`;
  $("#socketCount").onchange = e => { state.sockets = +e.target.value; renderAll(); };
  $("#skillGroups").querySelectorAll("[data-sock]").forEach(b => b.onclick = () => {
    state.supports[+b.dataset.sock].mode = b.dataset.smode; renderAll();
  });
  for (let i=0;i<state.sockets;i++) {
    const host = $(`[data-sockpicker="${i}"]`);
    if (!host) continue;
    const opts = D.supports.filter(o => !pinnedElsewhere(i).includes(o));
    host.innerHTML = pickerHTML("support"+i, "supports", 22, state.supports[i].value,
      "Search all support gems you have", true)
      + `<div class="hint">All 658 support gems — scroll the full list or type to search.</div>`;
    wirePicker($(".picker",host), opts, "supports", 22, () => state.supports[i].value,
      v => { state.supports[i].value = v; if (v) state.supports[i].mode="pin"; renderAll(); });
  }
}
function renderRef() {
  const rows = D.tops.slice().sort((a,b)=>b[state.sort]-a[state.sort]);
  $("#refTable tbody").innerHTML = rows.map(t => `
    <tr data-class="${esc(t.class)}" data-asc="${esc(t.ascendancy)}" data-skill="${esc(t.skill)}"
      title="Load ${esc(t.class)} / ${esc(t.ascendancy)} / ${esc(t.skill)} into the pickers">
      <td class="num"><b>${t.rank}</b></td>
      <td>${icon("ascendancies",t.ascendancy,24)} ${esc(t.class)} / ${esc(t.ascendancy)} /
        ${icon("skills",t.skill,28)} ${esc(t.skill)}</td>
      <td class="num"><b>${t.top.toLocaleString(undefined,{maximumFractionDigits:1})}</b></td>
      <td class="num">${t.boss.toLocaleString(undefined,{maximumFractionDigits:1})}</td>
      <td class="num">${t.pinnacle.toLocaleString(undefined,{maximumFractionDigits:1})}</td>
    </tr>`).join("");
  $("#refTable tbody").querySelectorAll("tr").forEach(tr => tr.onclick = () => {
    state.sel.class = tr.dataset.class; state.mode.class = "pin";
    state.sel.ascendancy = tr.dataset.asc; state.mode.ascendancy = "pin";
    state.sel.main = tr.dataset.skill; state.mode.main = "pin";
    renderAll();
    window.scrollTo({top:0, behavior:"smooth"});
  });
  document.querySelectorAll("[data-sort]").forEach(b =>
    b.setAttribute("aria-pressed", String(b.dataset.sort===state.sort)));
}
async function generate() {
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
  out.innerHTML = `<p class="note">Calculating live in Path of Building… cold Generate can take ~17–25 s.</p>`;
  try {
    const sup = state.supports.filter(s=>s.mode==="pin"&&s.value).map(s=>s.value);
    const r = await fetch(cfg.endpoint.replace(/\/$/,"") + "/public/generate", {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ class:state.sel.class, ascendancy:state.sel.ascendancy,
        mainSkill:state.sel.main, secondSkill:state.mode.second==="pin"?state.sel.second:null,
        supports: sup.length?sup:undefined, league:state.league, tier:state.sel.tier,
        useCase:state.enemy, level:state.level, resistGate:state.resistGate,
        resistGear: state.mode.resist==="pin" ? state.sel.resist==="on" : null,
        pinnedItems: pinnedPayload().length ? pinnedPayload() : undefined }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || ("HTTP "+r.status));
    const top = d.results && d.results[0];
    state.topItems = top ? (top.items || null) : null;
  state.topGearSet = top ? (top.gearSet || null) : null;
    state.topGroups = top ? (top.skillGroups || null) : null;
    state.topSpirit = top ? (top.spirit || null) : null;
    state.topJewels = top ? (top.jewels || null) : null;
    state.synergyRows = (d.results || []).concat(d.excluded || []);
    state.topSkillDPS = top ? (top.skillDPS || null) : null;
    state.emptySlots = top ? (top.emptySlots || null) : null;
    renderDoll();
    const groupsHTML = top && top.skillGroups ? `<div class="skillgroups">
      <h3>Skill groups (top candidate)</h3>
      ${top.skillGroups.map(g=>`<div class="kv"><span class="k">${esc(g.name)} ${g.gems&&g.gems[0]?esc(g.gems[0].level+"/"+g.gems[0].quality):""}${g.spiritReserved?` · reserves ${esc(g.spiritReserved)} Spirit`:""}</span>
        <span class="v">${esc((g.supports||[]).join(" · ")||"no supports")}</span></div>`).join("")}
      ${top.spirit?`<p class="note">Spirit ${esc(top.spirit.reserved)} reserved / ${esc(top.spirit.total)} total (${esc(top.spirit.unreserved)} unreserved)${top.spirit.unreserved<0?" — WARNING over-reserved":""}.
      FullDPS is PoB's roll-up over all groups (loop/herald hit DPS included, see breakdown) — an upper-bound comparison number for 2-button loops.</p>`:""}
      ${top.jewels&&top.jewels.length?`<h3>Jewels (top candidate)</h3>
      ${top.jewels.map(j=>`<div class="kv"><span class="k">${esc(j.name||j.base)} · socket node ${esc(j.nodeId)} · ${esc(j.provenance||"")}</span>
        <span class="v">${esc((j.mods||[]).join(" · "))}</span></div>`).join("")}
      <p class="note">Jewels socket into allocated passive-tree sockets; socket path points are paid inside the 113/113 budget (see notes). Pin a jewel into Jewel 1 or Search Jewel 1 to swap the first socket.</p>`:""}
      ${top.skillDPS?`<p class="note">DPS breakdown: ${top.skillDPS.map(x=>esc(x.name)+" "+esc(Math.round(x.dps).toLocaleString())).join(" · ")}</p>`:""}
      </div>` : "";
    const compHTML = top && top.comparability ? `<p class="note"><strong>Comparability (${esc(top.comparability.model)}):</strong> ${esc(top.comparability.label)}</p>` : "";
    const notesHTML = d.notes && d.notes.length ? `<div class="skillgroups"><h3>Model notes</h3>${d.notes.map(n=>`<p class="note">${esc(n)}</p>`).join("")}</div>` : "";
    out.innerHTML = top
      ? `<div class="downbox" style="border-color:var(--good)"><strong style="color:var(--good)">
         Results ready — top ${esc(Number(top.fullDPS).toLocaleString())} FullDPS</strong> (${esc(top.label||"")})</div>${compHTML}${groupsHTML}${synergyHTML(state.synergyRows)}${notesHTML}`
      : `<div class="downbox" role="alert"><strong>Calc returned no candidates.</strong></div>`;
  } catch (e) {
    out.innerHTML = `<div class="downbox" role="alert"><strong>Generate failed:</strong>
      ${esc(e.message)}. No numbers shown rather than invented ones.</div>`;
  }
}
function loadExample() {
  Object.assign(state, { league:LEAGUES[0], enemy:"mapping", level:90, resistGate:false, sockets:5 });
  state.sel = { class:"Sorceress", ascendancy:"Stormweaver", main:"Fireball", second:"Spark",
                tier:"Floor", resist:"vary" };
  state.mode = { class:"pin", ascendancy:"pin", main:"pin", second:"pin", tier:"pin", resist:"open" };
  state.supports = [null,null,null,null,null].map(() => ({value:null, mode:"open"}));
  state.topItems = null; state.emptySlots = null; state.pinnedItems = {}; state.pinnedMeta = {}; state.pinMsg="";
  syncControls(); renderAll();
}
function clearAll() {
  Object.assign(state, { enemy:"mapping", level:90, resistGate:false, sockets:5 });
  state.sel = { class:null, ascendancy:null, main:null, second:null, tier:"Floor", resist:"vary" };
  state.mode = { class:"open", ascendancy:"open", main:"open", second:"open", tier:"pin", resist:"open" };
  state.supports = [null,null,null,null,null].map(() => ({value:null, mode:"open"}));
  $("#generateResult").innerHTML = ""; state.topItems=null; state.emptySlots=null; state.pinnedItems={}; state.pinnedMeta={}; state.pinMsg="";
  syncControls(); renderAll();
}
function syncControls() {
  $("#league").value = state.league;
  $("#enemy").value = state.enemy;
  $("#level").value = state.level;
  $("#resistGate").checked = state.resistGate;
}
function renderAll() {
  renderHero(); renderPlaceholders(); renderGenBar();
  renderDoll(); renderStats(); renderSkills(); renderTree();
}
$("#league").onchange = e => { state.league = e.target.value; renderHero(); renderGenBar(); };
$("#enemy").onchange = e => { state.enemy = e.target.value; renderStats(); };
$("#level").onchange = e => { state.level = Math.min(100, Math.max(1, +e.target.value||90)); renderHero(); renderStats(); };
$("#resistGate").onchange = e => { state.resistGate = e.target.checked; };
$("#generate").onclick = generate;
$("#loadExample").onclick = loadExample;
$("#clearAll").onclick = clearAll;
document.querySelectorAll("[data-sort]").forEach(b => b.onclick = () => { state.sort = b.dataset.sort; renderRef(); });
$("#themeToggle").onclick = e => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  e.target.textContent = next === "dark" ? "Light theme" : "Dark theme";
};
renderAll(); renderRef();
if (typeof module !== "undefined") module.exports = { state, filterOptions, blockers, pinnedList, openList, pinnedPayload, pinLocalError, parsePinnedLocal };
