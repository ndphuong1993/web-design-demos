"use strict";
const D = window.POE2_DATA;
const SLOT_ICONS = {"icon_amulet": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAFhJREFUOI1jYBhowIhLor+v6z8yv7CoDKdaDI3omvGJ47WVJDXEaMamlolYTSSbTKwa6roAZgPZsYAObj97+f/2s5d4NeFMHOgaVaXEiUtIpLqA+oFIdwAASLQ7wQXsJwwAAAAASUVORK5CYII=", "icon_belt": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAIFJREFUOI3tj7ENgDAMBN8RO0RKn6lgCSgYIkWyRDwVPRJThMqIRCRADd/Z1v2/gV9ULoa+Ty0gMmfMMdyBNSMFAMG7FJmpdK+BkZmCdwkAOjkE79I4zY9MBM4MzodxmmlZt+wlazSdQZFqJVmjyRrdbKQk8a52KWGq4NULb0O+oh2i+C+3RIO1igAAAABJRU5ErkJggg==", "icon_body_armour": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAFhJREFUOI1jYBhowIhL4vazl/+R+apS4jjVEtSMS4yBgYGBhRhF6PLIrmFEl0QGMIX45Jjw2UgMwDAAX2Bhk6O+C0gF8FggNp7R1WG4AF9UYpMb+FgYeAAAYQckcHJKe0EAAAAASUVORK5CYII=", "icon_boots": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAG9JREFUOI1jYBhU4Pazl/9vP3v5nxR5FlwKGRgYGFSlxBmR+dgAE3luHUwG4ATI/sYXBoy4NMECkJAcEzYFpLiOCZtmVSlxxv6+LrhYf1/Xf3wuggvABJE1IxuCrg5DEpdmotT193X9x6eZVHX0AwBquGNtwMiqNQAAAABJRU5ErkJggg==", "icon_gloves": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAaklEQVQ4y2NgoBe4+OLlf2QaBpgoNZCRVA3IQF9CnJGJHI04vYDLn/gMYSKkQF9CnBGZRgeM+PxHcRgQ8j8DAwMDC6mhjjUa0RXrS4gzXnzx8j8+b8DkiA4DoqKR4nROSuChRCMu/9EFAACENlBgWr8HpgAAAABJRU5ErkJggg==", "icon_helmet": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAGlJREFUOI1jYKAQMOKSuP3s5X9kvqqUOFa1GILoGtEBukEoHEKasRnCRIwGfABuErG2Y3MFyQYgq2Uh1xCCJsP42MSQ+Uy4JIi1CG4ALFDwGQSTQw5AFlyK0RXiAhSnAwxAjBdo6wJSAQC/IUCxdks8HAAAAABJRU5ErkJggg==", "icon_ring_left": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAH1JREFUOI1jYBjU4Pazl/9vP3v5n2KN+AxixGcIMl9VShyrWiZ0gf6+LpxOxibHhEsBso3IbJwWoEughwEutRheIOQCdIDTAGIB0Qb8//+fcHrAFwMwA/CpgRuCTdH///+xiuMMHHTFBYWlDIyMjBjqcRqAzQUoGrEYRhYAANGAU8iglooCAAAAAElFTkSuQmCC", "icon_ring_right": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAIhJREFUOI3NUUEOgCAMo8Y/mHj3f0Iij/CgD/Ru4ivqaQkOhhov9sRY17Xg3K+x7Qe3/eDnwZoQaiJpPfRdkdvoi3WZTculXmMR0o3p2VygG/oNLG4W4c6BhinwFO1TIslLDB9iTqr9gAgIR+osmxB8iCgJCACgKGC5Gf3kAIAkZfgVUgfazSecvoZdKQYkppYAAAAASUVORK5CYII=", "icon_shield": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAMAAAAoLQ9TAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJUExURdvm6Y+OigAAAKViB6cAAAADdFJOU///ANfKDUEAAAAJcEhZcwAADsIAAA7CARUoSoAAAAA5SURBVChTpY/JDQBACAKV/otW8Nhkv04ikvGl4UPCYMn0nGUEL+QJdz+LhO4iZHqrl+lk9DdVlQsQziABiZC5KFEAAAAASUVORK5CYII=", "icon_weapon": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAHJJREFUOI1jYBgIcPvZy/+3n738z8DAwMBEjmZkPiO5mlWlxBlJMgCbZqINwKWZKAPwaSZoACHNDAxIsYAeusRoxmkjLJ7RDSUK9Pd1wQ0hRj2K02CaGRgYGAqLykhKI3DNpLqAAVkxsgtIMoTsAKMGAADAe1nhJnveNwAAAABJRU5ErkJggg=="};
const LEAGUES = ["Conquerors of Wraeclast","HC Conquerors of Wraeclast","Standard","Hardcore"];
const TIERS = [["Floor","+50%"],["Mid","+89%"],["High","+149%"],["Top","+209%"]];
const state = {
  league: LEAGUES[0], enemy: "mapping", level: 90, resistGate: false,
  sel: { class:"Sorceress", ascendancy:"Stormweaver", main:"Fireball", second:"Spark",
         tier:"Floor", resist:"vary" },
  mode: { class:"pin", ascendancy:"pin", main:"pin", second:"pin", tier:"pin", resist:"open" },
  sockets: 5,
  supports: [null,null,null,null,null].map(() => ({ value:null, mode:"open" })),
  slot: "weapon", sort: "top",
};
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
    openText:"no ascendancy pinned. Ascendancies are not searched yet — only the pinned template's nodes apply.",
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
      ${state.mode.tier === "open"
        ? `<div class="openbox"><b>Open — </b>Floor tier (+50%) assumed — tiers are not varied yet.</div>`
        : `<div class="seg-legend">Weapon tier you have (Staves roll)</div>
           <div class="seg" role="group" aria-label="Weapon tier">
           ${TIERS.map(([t,s]) => `<button type="button" data-tier="${t}"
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
    "All 27 ascendancy slices have a measured full-tree template (113/113 points, gate 12/12).";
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
  if (state.mode.tier==="pin") out.push("Weapon tier: "+state.sel.tier);
  if (state.mode.resist==="pin") out.push("Resist gear: "+state.sel.resist);
  return out;
}
function openList() {
  const out = ["tree variations"];
  if (state.mode.class==="open") out.push("class (not searched yet)");
  if (state.mode.ascendancy==="open") out.push("ascendancy nodes");
  if (state.mode.main==="open") out.push("main skill (not searched yet)");
  if (state.mode.second==="open") out.push("second skill");
  const openSup = state.supports.slice(0,state.sockets).filter(s=>s.mode==="open").length;
  if (openSup) out.push(openSup+" support socket(s)");
  if (state.mode.tier==="open") out.push("weapon tier (Floor assumed)");
  if (state.mode.resist==="open") out.push("resist gear on/off");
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
    + chip("Weapon tier "+(state.mode.tier==="pin"?state.sel.tier:"Floor"), state.mode.tier==="pin");
  $("#summary").innerHTML =
    `<strong>Pinned — kept fixed:</strong> ${esc(pinnedList().join(" · ")||"nothing yet")}<br>
     <strong>Open — calculated for you:</strong> ${esc(openList().join(" · "))}`;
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
  ["weapon","s-weapon tall rare","icon_weapon","Ravenous Staff",()=>"Weapon · "+(state.mode.tier==="pin"?state.sel.tier:"Floor")+" tier",2],
  ["offhand","s-offhand tall placeholder","icon_shield","Open",()=>"Offhand",0],
  ["helmet","s-helmet rare","icon_helmet",null,()=>"Helmet",2],
  ["amulet","s-amulet placeholder","icon_amulet","Open",()=>"Amulet",0],
  ["body","s-body rare","icon_body_armour",null,()=>"Body Armour",3],
  ["ringl","s-ringl magic","icon_ring_left",null,()=>"Ring",0],
  ["ringr","s-ringr magic","icon_ring_right",null,()=>"Ring",0],
  ["gloves","s-gloves rare","icon_gloves",null,()=>"Gloves",2],
  ["boots","s-boots rare","icon_boots",null,()=>"Boots",2],
  ["belt","s-belt placeholder","icon_belt","Open",()=>"Belt",0],
];
function resistSlotName() {
  if (state.mode.resist==="open") return "Resist gear?";
  return state.sel.resist==="on" ? "Resist gear" : "No resist gear";
}
const CARDS = {
  weapon:() => ["Ravenous Staff","Staff · "+(state.mode.tier==="pin"?state.sel.tier:"Floor")+" tier pinned",
    ["Reference caster weapon at the pinned tier roll","Augment sockets: display-only in v1"]],
  offhand:() => ["Offhand — Open","Leave open: calculated for you",["No offhand wired in v1 — honest placeholder"]],
  amulet:() => ["Amulet — Open","Leave open: calculated for you",["Not wired in v1 — honest placeholder"]],
  belt:() => ["Belt — Open","Leave open: calculated for you",["Not wired in v1 — honest placeholder"]],
};
function resistCard(label) {
  return () => ["Resist gear set", label+" · resist axis "+(state.mode.resist==="open"?"Open":state.sel.resist),
    ["Part of the set reaching 75/75/75 elemental when on","Generate tries resist gear on and off when left open","Augment sockets: display-only in v1"]];
}
CARDS.helmet=resistCard("Helmet"); CARDS.body=resistCard("Body Armour");
CARDS.ringl=resistCard("Ring"); CARDS.ringr=resistCard("Ring");
CARDS.gloves=resistCard("Gloves"); CARDS.boots=resistCard("Boots");
function renderDoll() {
  $("#doll").innerHTML = SLOTS.map(([key,cls,img,name,label,dots]) => `
    <button type="button" class="slot ${cls}" data-slot="${key}"
      aria-pressed="${state.slot===key}" title="${esc(label())}">
      <img src="${SLOT_ICONS[img]}" alt="" aria-hidden="true">
      <span class="nm">${esc(name||resistSlotName())}</span>
      <span class="lb">${esc(label())}</span>
      ${key==="weapon"?`<span class="pinstate">${state.mode.tier==="pin"?"Pinned tier":"Tier assumed"}</span>`:""}
      ${dots?`<span class="dots">${"<i class=\"dot\"></i>".repeat(dots)}</span>`:""}
    </button>`).join("")
    + `<div class="s-flasks" aria-label="Flasks and charms (display only)">
       <span class="flask">Flask</span><span class="flask">Flask</span>
       <span class="flask">Charm</span><span class="flask">Charm</span><span class="flask">Charm</span></div>`;
  $("#doll").querySelectorAll("[data-slot]").forEach(b => b.onclick = () => {
    state.slot = b.dataset.slot; renderDoll();
  });
  const [nm, base, mods] = CARDS[state.slot]();
  $("#itemcard").innerHTML = `<div class="nm">${esc(nm)}</div><div class="base">${esc(base)}</div><hr>`
    + mods.map(m=>`<div class="mod">${esc(m)}</div>`).join("");
}
function kv(k,v) { return `<div class="kv"><span class="k">${esc(k)}</span><span class="v">${v}</span></div>`; }
function renderStats() {
  const main = state.sel.main, second = state.mode.second==="pin" ? state.sel.second : null;
  const sup = state.supports.filter(s=>s.mode==="pin"&&s.value).map(s=>s.value);
  const enemyLabel = {mapping:"mapping",boss:"map boss",pinnacle:"pinnacle boss"}[state.enemy];
  $("#stats").innerHTML = `
    <p class="note">No candidate selected yet — numbers appear here from the real calc output once Generate has run.</p>
    <h3>Character</h3>
    ${kv("Class / Ascendancy", esc((state.sel.class||"Open")+" / "+(state.sel.ascendancy||"Open")))}
    ${kv("Level", state.level)}
    ${kv("Passive points","— / 113")}
    ${kv("Ascendancy points","— / 8")}
    <h3>Defensive</h3>
    ${kv("Effective HP (TotalEHP)","— not reported")}
    ${kv("Life","— not reported")}
    ${kv("Energy Shield","— not reported")}
    <div class="kv"><span class="k">Resistances (F / C / L / Chaos)</span>
      <span class="v"><b class="r-fire">—</b> / <b class="r-cold">—</b> /
      <b class="r-light">—</b> / <b class="r-chaos">—</b></span></div>
    ${kv("Resist gate (75% elemental)","—")}
    ${kv("Resist gear", state.mode.resist==="open" ? "Open — varied" : state.sel.resist)}
    <h3>Recovery</h3>
    ${kv("Life / ES recovery","— not reported")}
    ${kv("Spirit reserved","— not reported")}
    <h3>Main skills</h3>
    <div class="skillbox"><div class="top">
      ${main?icon("skills",main,28):icon("skills",null,28)}
      ${second?icon("skills",second,28):""}
      <div><b>${esc(main||"No main skill pinned")}${second?" + "+esc(second):""}</b>
      <div class="note">${sup.length?esc(sup.join(" · ")):"Supports are calculated by Generate unless pinned"}</div></div>
      <span class="dpschip">—</span></div></div>
    <p class="note">FullDPS vs ${enemyLabel} enemy (level 82). No damage-type split is shown —
    the calc does not report one yet.</p>
    ${kv("TotalDPS","— not reported")}
    ${kv("Cost","unknown — not measured yet")}`;
}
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
function renderTree() {
  const asc = state.mode.ascendancy==="pin" ? state.sel.ascendancy : null;
  $("#treePanel").innerHTML = `
    <div class="chips"><span class="chip">— / 113 points</span>
    <span class="chip">Ascendancy — / 8</span>
    <span class="chip">Variant: open — calculated</span></div>
    <div class="inset"><b>Tree variations</b>
      <p>Generate ranks DPS / balanced / defence full-tree variants (113/113 points at level 90);
      the tree stays an Open axis unless pinned.</p></div>
    <div class="inset"><b>${asc?icon("ascendancies",asc,24)+" ":""}Ascendancy</b>
      <p>${asc ? esc(asc)+" — 8/8 points allocated by its measured template."
              : "No ascendancy pinned — only the pinned template's nodes apply."}</p></div>
    <p class="note">Tree rendering (node map) is a later step; this panel shows points, variant,
    and ascendancy summary.</p>`;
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
    const r = await fetch(cfg.endpoint.replace(/\/$/,"") + "/generate", {
      method:"POST",
      headers:{"Content-Type":"application/json", ...(cfg.apiKey?{"X-API-Key":cfg.apiKey}:{})},
      body: JSON.stringify({ class:state.sel.class, ascendancy:state.sel.ascendancy,
        mainSkill:state.sel.main, secondSkill:state.mode.second==="pin"?state.sel.second:null,
        supports: sup.length?sup:undefined, league:state.league, tier:state.sel.tier,
        useCase:state.enemy, level:state.level, resistGate:state.resistGate }),
    });
    if (!r.ok) throw new Error("HTTP "+r.status);
    const d = await r.json();
    const top = d.results && d.results[0];
    out.innerHTML = top
      ? `<div class="downbox" style="border-color:var(--good)"><strong style="color:var(--good)">
         Results ready — top ${esc(Number(top.fullDPS).toLocaleString())} FullDPS</strong> (${esc(top.label||"")})</div>`
      : `<div class="downbox" role="alert"><strong>Calc returned no candidates.</strong></div>`;
  } catch (e) {
    out.innerHTML = `<div class="downbox" role="alert"><strong>Calc service unreachable</strong>
      (${esc(e.message)}). No numbers shown rather than invented ones.</div>`;
  }
}
function loadExample() {
  Object.assign(state, { league:LEAGUES[0], enemy:"mapping", level:90, resistGate:false, sockets:5 });
  state.sel = { class:"Sorceress", ascendancy:"Stormweaver", main:"Fireball", second:"Spark",
                tier:"Floor", resist:"vary" };
  state.mode = { class:"pin", ascendancy:"pin", main:"pin", second:"pin", tier:"pin", resist:"open" };
  state.supports = [null,null,null,null,null].map(() => ({value:null, mode:"open"}));
  syncControls(); renderAll();
}
function clearAll() {
  Object.assign(state, { enemy:"mapping", level:90, resistGate:false, sockets:5 });
  state.sel = { class:null, ascendancy:null, main:null, second:null, tier:"Floor", resist:"vary" };
  state.mode = { class:"open", ascendancy:"open", main:"open", second:"open", tier:"pin", resist:"open" };
  state.supports = [null,null,null,null,null].map(() => ({value:null, mode:"open"}));
  $("#generateResult").innerHTML = "";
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
if (typeof module !== "undefined") module.exports = { state, filterOptions, blockers, pinnedList, openList };
