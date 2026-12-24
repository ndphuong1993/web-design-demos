"use strict";
/* Stats + passive-tree panels (split from app.js for LOC ceiling). */
function renderWeaponSets() {
  const host = $("#weaponSets"); if (!host) return;
  host.innerHTML = window.POE2_WEAPONSETS
    ? window.POE2_WEAPONSETS.pairCardsHTML(state.selectedRow,
        state.weaponSetView) : "";
  host.querySelectorAll("[data-ws-view]").forEach(b => b.onclick = () => {
    state.weaponSetView = b.dataset.wsView;
    state.treeSetView = b.dataset.wsView === "both" ? "combined"
      : b.dataset.wsView;
    renderWeaponSets(); renderSkills(); renderTree(); persistSession();
  });
}
function renderStats() {
  if (state.selectedRow && window.POE2_RESULT) {
    $("#stats").innerHTML = window.POE2_RESULT.statsHTML(
      state.selectedRow, state.resultResp,
      { main: state.sel.main, enemy: state.enemy });
    return;
  }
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
  /* C+B passive tree viewer (tree.js): compact summary card here,
     canvas + notables list on expand. Row jewels ride the row. */
  const asc = state.mode.ascendancy==="pin" ? state.sel.ascendancy : null;
  const row = state.selectedRow;
  const host = $("#treePanel");
  if (window.POE2_TREE) {
    const ctx = { esc, icon, ascendancy: asc,
      treeSetView: state.treeSetView,
      onTreeSetView: v => { state.treeSetView = v;
        state.weaponSetView = v === "combined" ? "both" : v;
        renderWeaponSets(); renderSkills(); renderTree();
        persistSession(); } };
    host.innerHTML = window.POE2_TREE.cardHTML(row, ctx);
    window.POE2_TREE.wire(host, row, ctx);
    return;
  }
  host.innerHTML = `<p class="note">Passive tree viewer unavailable
    (tree.js failed to load) — points summary only, no tree guessed.</p>`;
}
/* Skills pinning + measured reference (split from app.js, LOC). */
function pinSkillsHTML() {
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
      + (s.mode==="pin" && s.value && window.POE2_SUPPORT_WARNINGS
          ? window.POE2_SUPPORT_WARNINGS.cardHTML(s.value) : "")
      + (s.mode==="pin" ? `<div class="sockpicker" data-sockpicker="${i}"></div>` : "");
  }
  const locked = state.sockets < 5
    ? `<div class="lockedline"><span class="lockcirc" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="5" y="11" width="14" height="9"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>
       Sockets ${state.sockets+1}–5 locked by the socket-count setting.</div>` : "";
  return `
    <div class="group">
      <div class="grow">${icon("skills",main,28)}
        <div class="gname"><b>${esc(main||"No main skill")}</b>
        <span class="note">main skill · ${state.mode.main}</span></div>
        <label>Sockets <select id="socketCount" aria-label="Support socket count">
          <option value="5" ${state.sockets===5?"selected":""}>Template default (5)</option>
          ${[1,2,3,4,5].map(n=>`<option value="${n}" ${state.sockets===n?"selected":""}>${n} socket${n>1?"s":""}</option>`).join("")}
        </select></label></div>
      <p class="note">Pin support gems you have; open sockets are filled/varied by Generate and may stay empty.
      All 657 support gems are searchable; tag compatibility is not checked yet. Socket count is a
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
}
function wirePinSkills() {
  const pinnedElsewhere = i => state.supports
    .filter((s,j)=>j!==i && s.mode==="pin" && s.value).map(s=>s.value);
  const sc = $("#socketCount");
  if (sc) sc.onchange = e => { state.sockets = +e.target.value; renderAll(); };
  $("#skillGroups").querySelectorAll("[data-sock]").forEach(b => b.onclick = () => {
    state.supports[+b.dataset.sock].mode = b.dataset.smode; renderAll();
  });
  for (let i=0;i<state.sockets;i++) {
    const host = $(`[data-sockpicker="${i}"]`);
    if (!host) continue;
    const opts = D.supports.filter(o => !pinnedElsewhere(i).includes(o));
    host.innerHTML = pickerHTML("support"+i, "supports", 22, state.supports[i].value,
      "Search all support gems you have", true)
      + `<div class="hint">All 657 support gems — scroll the full list or type to search.</div>`;
    wirePicker($(".picker",host), opts, "supports", 22, () => state.supports[i].value,
      v => { state.supports[i].value = v; if (v) state.supports[i].mode="pin"; renderAll(); });
  }
}
function renderSkills() {
  const row = state.selectedRow;
  const groups = row && window.POE2_RESULT
    ? window.POE2_RESULT.skillGroupsHTML(row, icon,
        window.POE2_SUPPORT_INFO, state.weaponSetView) : "";
  const pin = pinSkillsHTML();
  $("#skillGroups").innerHTML = groups
    ? groups + `<details class="sheet-details pin-skills"
        ${state.skillPinOpen ? "open" : ""}>
        <summary>Pin supports / change selection</summary>
        <div class="det-body">${pin}</div></details>`
    : pin;
  const det = $("#skillGroups .pin-skills");
  if (det) {
    det.ontoggle = () => { state.skillPinOpen = det.open; };
    const sum = det.querySelector("summary");
    if (sum) sum.onclick = () => { state.skillPinOpen = !det.open; };
  }
  wirePinSkills();
  if (window.POE2_RESULT && window.POE2_RESULT.wireSupports)
    window.POE2_RESULT.wireSupports($("#skillGroups"), icon,
      window.POE2_SUPPORT_INFO);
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
/* Result sheet orchestration: selecting an alternative re-renders
   hero, doll, stats, skill groups, tree, expandables and the
   alternatives strip from that row (selection != execution: no
   calculation runs). */
function selectAlternative(index) {
  const resp = state.resultResp;
  const rows = (resp && resp.results) || [];
  if (!rows.length) { state.selectedRow = null; return; }
  state.selectedIndex = Math.max(0, Math.min(rows.length - 1, index | 0));
  const row = rows[state.selectedIndex];
  state.selectedRow = row;
  state.topItems = row.items || [];
  state.topGearSet = row.gearSet || null;
  state.topGroups = row.skillGroups || null;
  state.topSpirit = row.spirit || null;
  state.topJewels = row.jewels || null;
  state.topSkillDPS = row.skillDPS || null;
  state.emptySlots = row.emptySlots || null;
  state.synergyRows = rows.concat(resp.excluded || []);
  renderAll();
  /* Market rows already carry real listing prices; async trade
     pricing would duplicate/confuse. Generated rows keep it. */
  if (typeof startTradePricing === "function"
      && !(resp && (resp.mode === "market" || resp.market)))
    startTradePricing(row);
}
function renderResultSheet() {
  const hero = $("#resultHero"), exp = $("#resultExpandables");
  if (!hero || !exp) return;
  const resp = state.resultResp, row = state.selectedRow;
  if (!resp || !row) { hero.innerHTML = ""; exp.innerHTML = ""; return; }
  const R = window.POE2_RESULT;
  hero.innerHTML = R.heroHTML(row, resp, icon,
    { main: state.sel.main, className: state.sel.class,
      ascendancy: state.sel.ascendancy, level: state.level,
      enemy: state.enemy })
    + (window.POE2_POB ? window.POE2_POB.panelHTML(row) : "");
  if (window.POE2_POB) window.POE2_POB.wire(hero, {
    getRow: () => state.selectedRow, getResp: () => state.resultResp,
    getCtx: () => ({ main: state.sel.main }),
    endpoint: (window.POE2_CALC || {}).endpoint,
    fetchFn: window.__poe2StubFetch || undefined,
    navigate: window.__poe2StubNavigate || undefined });
  if (window.POE2_SHARE) window.POE2_SHARE.wire(hero, {
    getState: () => state, getRow: () => state.selectedRow,
    getResp: () => state.resultResp,
    generatedAt: () => state.resultRestoredAt || Date.now() });
  const isMarket = resp.mode === "market" || !!resp.market;
  exp.innerHTML = (window.POE2_MARKET
      ? window.POE2_MARKET.panelHTML(resp, row) : "")
    + (!isMarket && window.POE2_CLOSEST && window.renderClosestPanel
      ? window.renderClosestPanel() : "")
    + (isMarket ? "" : R.tradePricesHTML(state.tradePrices))
    + R.howToPlayHTML(row) + R.detailsHTML(resp, row)
    + R.alternativesHTML(resp, state.selectedIndex);
  if (window.wireClosestPanel) window.wireClosestPanel(exp);
  const open = { howToPlay: "how", detailsAssumptions: "details" };
  for (const [id, key] of Object.entries(open)) {
    const det = document.getElementById(id);
    if (!det) continue;
    det.open = !!state.sheetOpen[key];
    det.ontoggle = () => { state.sheetOpen[key] = det.open; };
    const sum = det.querySelector("summary");
    if (sum) sum.onclick = () => { state.sheetOpen[key] = !det.open; };
  }
  const alt = exp.querySelector(".alt-full");
  if (alt) {
    alt.open = !!state.sheetOpen.alt;
    alt.ontoggle = () => { state.sheetOpen.alt = alt.open; };
    const asum = alt.querySelector("summary");
    if (asum) asum.onclick = () => { state.sheetOpen.alt = !alt.open; };
  }
  exp.querySelectorAll("[data-alt]").forEach(b => b.onclick = () => {
    selectAlternative(+b.dataset.alt);
    const h = $("#resultHero");
    if (h) h.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  R.wireTips(document);
}
/* Page hero (split from app.js, LOC). */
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
  const vf = $("#versionFooter");
  if (vf && window.POE2_VERSION) vf.innerHTML = window.POE2_VERSION.footerHTML();
}
