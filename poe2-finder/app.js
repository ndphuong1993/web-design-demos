"use strict";
const D = window.POE2_DATA;
const state = {
  league: "Conquerors of Wraeclast",
  sel: { class: "Sorceress", ascendancy: "Stormweaver", skill: "Fireball", support: null },
  pinned: { class: true, ascendancy: true, skill: true, support: false },
};
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function icon(cat, name, cls = "") {
  const f = D.icons[cat] && D.icons[cat][name];
  const src = f && window.POE2_ICONS && window.POE2_ICONS[f];
  if (src) return `<img class="${cls}" src="${src}" alt="" loading="lazy" width="24" height="24">`;
  const mono = name.split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();
  return `<span class="mono ${cls}" aria-hidden="true">${esc(mono)}</span>`;
}
function optionsFor(kind) {
  if (kind === "class") return D.classes.map(c => c.name);
  if (kind === "ascendancy") {
    const c = D.classes.find(x => x.name === state.sel.class);
    return c ? c.ascendancies : D.classes.flatMap(x => x.ascendancies);
  }
  if (kind === "skill") return D.skills;
  return D.supports;
}
const CAT = { class: "classes", ascendancy: "ascendancies", skill: "skills", support: "supports" };
const LABEL = { class: "Class", ascendancy: "Ascendancy", skill: "Main skill", support: "Support gem" };
function renderPicker(el) {
  const kind = el.dataset.picker;
  const opts = optionsFor(kind);
  el.innerHTML = `<label>${LABEL[kind]} <span class="count">${opts.length} options</span></label>
    <input type="search" placeholder="Search ${LABEL[kind].toLowerCase()}…" aria-label="Search ${LABEL[kind]}">
    <div class="list" role="listbox" aria-label="${LABEL[kind]}"></div>
    <div class="pinrow">
      <button type="button" data-pin="1" aria-pressed="${state.pinned[kind]}">Pinned</button>
      <button type="button" data-pin="0" aria-pressed="${!state.pinned[kind]}">Open — calculate</button>
    </div>`;
  const input = $("input", el), list = $(".list", el);
  const draw = () => {
    const q = input.value.trim().toLowerCase();
    const hits = opts.filter(o => o.toLowerCase().includes(q));
    list.innerHTML = hits.map(o =>
      `<button type="button" role="option" aria-selected="${state.sel[kind] === o}" data-v="${esc(o)}">${icon(CAT[kind], o)}<span>${esc(o)}</span></button>`).join("")
      || `<p class="muted" style="padding:.6rem">No matches.</p>`;
    list.querySelectorAll("button[data-v]").forEach(b => b.onclick = () => select(kind, b.dataset.v));
  };
  input.oninput = draw; draw();
  el.querySelectorAll("[data-pin]").forEach(b => b.onclick = () => {
    state.pinned[kind] = b.dataset.pin === "1"; renderAll();
  });
}
function select(kind, value) {
  state.sel[kind] = value; state.pinned[kind] = true;
  if (kind === "class") {
    const c = D.classes.find(x => x.name === value);
    if (c && !c.ascendancies.includes(state.sel.ascendancy)) state.sel.ascendancy = c.ascendancies[0];
  }
  renderAll();
}
function summaryText() {
  const parts = Object.keys(LABEL).map(k => state.pinned[k] && state.sel[k]
    ? `${LABEL[k]} pinned: ${state.sel[k]}`
    : `${LABEL[k]} open — Generate will calculate it`);
  return `What Generate will do — League: ${state.league}. ` + parts.join(". ") + ".";
}
function renderSummary() { $("#summary").textContent = summaryText(); }
function renderHero() {
  $("#heroIcon").innerHTML = icon("ascendancies", state.sel.ascendancy);
  const img = $("#heroIcon img"); if (img) { img.width = 64; img.height = 64; }
}
const SLOTS = [["Weapon","weapon"],["Helmet",""],["Offhand","weapon"],["Amulet",""],["Body Armour",""],["Ring 1",""],["Gloves",""],["Belt",""],["Ring 2",""],["Boots",""],["Flask",""],["Charm",""]];
function renderDoll() {
  $("#doll").innerHTML = SLOTS.map(([n, c]) =>
    `<div class="slot ${c}"><b>${n}</b><span>Calculated by Generate</span></div>`).join("");
}
function renderStats() {
  const groups = [["Character", ["Level", "90"], ["Class", state.sel.class], ["Ascendancy", state.sel.ascendancy]],
    ["Defensive", ["Life", "—"], ["Energy Shield", "—"], ["EHP", "—"]],
    ["Resistances", ["Fire", "75% gate"], ["Cold", "75% gate"], ["Lightning", "75% gate"], ["Chaos", "≥0% gate"]],
    ["Main skill", ["Skill", state.sel.skill], ["Full DPS", "— not calculated yet"]]];
  $("#stats").innerHTML = groups.map(([g, ...rows]) =>
    `<h3>${g}</h3><dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`).join("");
}
function renderSkills() {
  const sup = state.sel.support;
  $("#skillGroups").innerHTML = `<div class="group">${icon("skills", state.sel.skill)}<strong>${esc(state.sel.skill)}</strong>
    ${[0,1,2,3,4].map(i => `<span class="socket">${i === 0 && sup ? icon("supports", sup) : ""}</span>`).join("")}
    <span class="muted">${sup ? esc(sup) + " + calculated supports" : "Supports calculated by Generate"}</span></div>`;
  $("#treeSummary").textContent =
    `Passive tree: 113/113 regular points + 8/8 ascendancy points at level 90, allocated by the optimiser per ascendancy slice.`;
}
function renderRef() {
  $("#refTable tbody").innerHTML = D.tops.map(t =>
    `<tr><td>${t.rank}</td><td>${esc(t.class)} / ${esc(t.ascendancy)} / ${esc(t.skill)}</td>
     <td>${Math.round(t.top).toLocaleString()}</td><td>${Math.round(t.boss).toLocaleString()}</td>
     <td>${Math.round(t.pinnacle).toLocaleString()}</td></tr>`).join("");
}
async function generate() {
  const out = $("#generateResult");
  const cfg = window.POE2_CALC || {};
  if (!cfg.endpoint) {
    out.innerHTML = `<div class="down"><strong>Calc service not connected yet.</strong>
      This page is the finder UI; live Generate needs the hosted calc service (Oracle hosting pending).
      Your selections are kept above, and the measured reference table below is real precomputed data — not a live result.</div>`;
    return;
  }
  out.textContent = "Calculating…";
  try {
    const r = await fetch(cfg.endpoint.replace(/\/$/, "") + "/generate", {
      method: "POST", headers: { "Content-Type": "application/json", ...(cfg.apiKey ? { "X-API-Key": cfg.apiKey } : {}) },
      body: JSON.stringify({ class: state.sel.class, ascendancy: state.sel.ascendancy,
        mainSkill: state.sel.skill, league: state.league, tier: "Floor", useCase: "mapping", level: 90 }),
    });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const d = await r.json();
    const top = d.results && d.results[0];
    out.innerHTML = top ? `<p><strong>Top Full DPS: ${esc(top.fullDPS)}</strong> (${esc(top.label || "")})</p>`
      : `<div class="down">Calc returned no candidates.</div>`;
  } catch (e) {
    out.innerHTML = `<div class="down"><strong>Calc service unreachable</strong> (${esc(e.message)}). No numbers shown rather than invented ones.</div>`;
  }
}
function renderAll() {
  document.querySelectorAll(".picker").forEach(renderPicker);
  renderSummary(); renderHero(); renderDoll(); renderStats(); renderSkills();
}
$("#league").onchange = e => { state.league = e.target.value; renderSummary(); };
$("#generate").onclick = generate;
$("#themeToggle").onclick = e => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  e.target.textContent = next === "dark" ? "Light" : "Dark";
};
renderAll(); renderRef();
if (typeof module !== "undefined") module.exports = { state, summaryText, optionsFor };
