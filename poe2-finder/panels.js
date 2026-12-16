"use strict";
/* Stats + passive-tree panels (split from app.js for LOC ceiling). */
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
    ${kv("Spirit reserved", state.topSpirit ? state.topSpirit.reserved+" / "+state.topSpirit.total+" ("+state.topSpirit.unreserved+" unreserved)" : "— not reported")}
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
    ${state.topJewels&&state.topJewels.length?`<div class="inset"><b>Jewels socketed</b>
      ${state.topJewels.map(j=>`<p>${esc(j.name||j.base)} — socket node ${esc(j.nodeId)} (${esc(j.provenance||"")}): ${esc((j.mods||[]).join(" · "))}</p>`).join("")}</div>`
      :`<div class="inset"><b>Jewels</b><p>No jewel socketed in the top candidate yet — archetype trees allocate sockets where one is within 4 points.</p></div>`}
    <p class="note">Tree rendering (node map) is a later step; this panel shows points, variant,
    jewels, and ascendancy summary.</p>`;
}
