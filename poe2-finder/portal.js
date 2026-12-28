"use strict";
/* Build portal Phase 1 (2026-12-23): curated index, non-commercial.
   Entries are human-collected: our original summary, author credit,
   link to source. No scraping, no copied guide text, no PoB codes
   re-hosted. YouTube is a future source slot (no entries v1);
   Discord is permission-only (no entries without owner permission).
   Import pins class/ascendancy/skill (+ unambiguous catalog uniques)
   into the finder; selection != execution, nothing auto-generates. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const safeUrl = u => (typeof window !== "undefined" && window.safeUrl)
    ? window.safeUrl(u)
    : (typeof u === "string" && /^https?:\/\//i.test(u.trim()) ? u.trim() : "");

  function haystack(b) {
    return [b.title, b.author, b.source, b.class, b.ascendancy,
      b.mainSkill, b.secondSkill, (b.tags || []).join(" "),
      (b.keyUniques || []).join(" "), b.summary]
      .filter(Boolean).join(" ").toLowerCase();
  }
  function filterBuilds(builds, f) {
    const q = (f.q || "").trim().toLowerCase();
    return builds.filter(b => {
      if (f.cls && f.cls !== "all" && b.class !== f.cls) return false;
      if (f.source && f.source !== "all" && b.source !== f.source)
        return false;
      if (f.league === "current" && b.status === "stale") return false;
      if (f.league === "stale" && b.status !== "stale") return false;
      if (f.tag && f.tag !== "all" && !(b.tags || []).includes(f.tag))
        return false;
      if (q && !haystack(b).includes(q)) return false;
      return true;
    });
  }
  function sortBuilds(builds, mode) {
    const out = builds.slice();
    if (mode === "title")
      out.sort((a, b) => a.title.localeCompare(b.title));
    else if (mode === "class")
      out.sort((a, b) => (a.class + a.ascendancy + a.title)
        .localeCompare(b.class + b.ascendancy + b.title));
    else /* updated: newest first, unknown dates last, current first */
      out.sort((a, b) =>
        ((a.status === "stale") - (b.status === "stale"))
        || String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""))
        || a.title.localeCompare(b.title));
    return out;
  }
  /* Map a portal entry to finder pins. Only values that exist in the
     picker/catalog are pinned; granted skills and unmatched uniques
     are noted, never faked. */
  function importPins(b, D, U) {
    const notes = [];
    const sel = { class: null, ascendancy: null, main: null,
                  second: null };
    const mode = { class: "open", ascendancy: "open", main: "open",
                   second: "open" };
    const classes = (D && D.classes) || [];
    const cls = classes.find(c => c.name === b.class);
    if (cls) { sel.class = b.class; mode.class = "pin"; }
    else if (b.class && b.class !== "Any")
      notes.push("Class " + b.class + " not in picker — left open.");
    if (cls && b.ascendancy && cls.ascendancies.includes(b.ascendancy)) {
      sel.ascendancy = b.ascendancy; mode.ascendancy = "pin";
    } else if (b.ascendancy)
      notes.push("Ascendancy " + b.ascendancy + " left open.");
    const skills = (D && D.skills) || [];
    if (b.mainSkill && skills.includes(b.mainSkill)) {
      sel.main = b.mainSkill; mode.main = "pin";
    } else if (b.mainSkill)
      notes.push(b.mainSkill + " is a granted/unknown picker skill — "
        + "main skill left open, pin your closest active skill.");
    if (b.secondSkill && skills.includes(b.secondSkill)
        && b.secondSkill !== sel.main) {
      sel.second = b.secondSkill; mode.second = "pin";
    }
    const supports = [null, null, null, null, null]
      .map(() => ({ value: null, mode: "open" }));
    const knownSup = (D && D.supports) || [];
    (b.supports || []).filter(s => knownSup.includes(s))
      .slice(0, 5).forEach((s, i) => {
        supports[i] = { value: s, mode: "pin" }; });
    const pinnedItems = {}, pinnedMeta = {};
    const items = (U && U.items) || [];
    for (const name of b.keyUniques || []) {
      const matches = items.filter(i => i.name === name);
      if (matches.length !== 1) {
        if (matches.length > 1)
          notes.push(name + " has variants — pin it from the catalog.");
        continue;
      }
      const item = matches[0];
      const slot = (item.slots || []).find(s => !pinnedItems[s]);
      if (!slot) continue;
      pinnedItems[slot] = item.text;
      pinnedMeta[slot] = { source: "catalog", name: item.name,
                           variant: item.variant };
    }
    notes.push("Imported pins from " + b.source + " guide by "
      + b.author + " — Generate calculates our model around them, "
      + "not the author's numbers.");
    return { sel, mode, supports, pinnedItems, pinnedMeta, notes };
  }

  const SOURCES = ["Maxroll", "Mobalytics", "Official forum", "Reddit",
    "poe.ninja", "GGG .build", "poe2db", "poe2wiki"];
  function statusLabel(b) {
    if (b.status === "stale") return "older league — flagged";
    if (b.status === "unconfirmed") return "league unconfirmed";
    return b.league || "current league";
  }
  function cardHTML(b) {
    const tags = (b.tags || []).map(t =>
      `<span class="portal-tag">${esc(t)}</span>`).join("");
    const uniques = (b.keyUniques || []).length
      ? esc(b.keyUniques.join(" · ")) : "unknown / none required";
    const supports = b.supports && b.supports.length
      ? esc(b.supports.join(" · ")) : "unknown — see source guide";
    const extra = (b.extraSources || []).map(s => {
      const u = safeUrl(s && s.url);
      return u
        ? ` · <a href="${esc(u)}" target="_blank" rel="noopener">${esc(s.source)} (same build)</a>`
        : ` · <span>${esc(s && s.source)} (same build)</span>`;
    }).join("");
    const pob = { yes: "PoB link in guide", planner: "planner in guide",
      unknown: "PoB unknown", no: "no PoB seen" }[b.pob] || "PoB unknown";
    return `<article class="portal-card" data-portal-id="${esc(b.id)}">
      <div class="portal-card-head">
        <span class="portal-source">${esc(b.source)}</span>
        <span class="portal-status ${esc(b.status)}">${esc(statusLabel(b))}</span>
      </div>
      <h3>${esc(b.title)}</h3>
      <p class="portal-identity">${esc(b.class || "Any")}`
      + `${b.ascendancy ? " / " + esc(b.ascendancy) : ""}`
      + `${b.mainSkill ? " / " + esc(b.mainSkill) : ""}`
      + `${b.secondSkill ? " + " + esc(b.secondSkill) : ""}</p>
      <p class="note">by ${esc(b.author)}`
      + `${b.updatedAt ? " · updated " + esc(b.updatedAt) : " · update date unknown"}`
      + ` · confidence ${esc(b.confidence)} · ${esc(pob)}</p>
      <p>${esc(b.summary)}</p>
      <div class="portal-tags">${tags}</div>
      <details class="portal-detail"><summary>Details — gear, supports, budget</summary>
        <dl>
          <dt>Key uniques</dt><dd>${uniques}</dd>
          <dt>Supports</dt><dd>${supports}</dd>
          <dt>Budget</dt><dd>${b.budgetClaim
            ? esc(b.budgetClaim) + " (creator-claimed, not verified)"
            : "unknown — no numeric claim curated"}</dd>
          <dt>Patch / league</dt><dd>${esc(b.patch || "unknown")} / ${esc(b.league || "unknown")}</dd>
          <dt>Collected</dt><dd>${esc(b.collectedAt)} · curated index entry, summary ours</dd>
        </dl>
      </details>
      <div class="portal-actions">
        ${safeUrl(b.url) ? `<a href="${esc(safeUrl(b.url))}" target="_blank" rel="noopener">Open source guide</a>` : `<span class="note">Source guide URL unavailable</span>`}${extra}
        <button type="button" class="outline" data-portal-import="${esc(b.id)}">Import to finder</button>
      </div>
    </article>`;
  }

  function initPortal() {
    const root = document.querySelector("#portalRoot");
    const data = window.POE2_PORTAL;
    if (!root || !data) return;
    const builds = data.builds || [];
    const classes = [...new Set(builds.map(b => b.class))].sort();
    const tags = [...new Set(builds.flatMap(b => b.tags || []))].sort();
    const bySrc = {};
    builds.forEach(b => { bySrc[b.source] = (bySrc[b.source] || 0) + 1; });
    const srcLine = SOURCES.map(s =>
      `${s} ${bySrc[s] || 0}`).join(" · ");
    root.innerHTML = `
      <p class="note">Curated index, non-commercial fan portal: human-collected
      entries, our original summaries, author credit + link to the source guide.
      No scraping, no copied guide text. Sources: ${esc(srcLine)}.
      Discord: permission-only, no entries without server-owner permission.
      YouTube builds — coming later (future source, no entries yet).
      Prices, where shown, are creator-claimed; poe2scout rates live in
      closest-items/budget. Takedown: author request removes an entry.</p>
      <div class="portal-filters">
        <label>Search <input id="portalQ" type="search"
          placeholder="skill, ascendancy, author, unique"></label>
        <label>Class <select id="portalClass"><option value="all">All classes</option>
          ${classes.map(c => `<option>${esc(c)}</option>`).join("")}</select></label>
        <label>Source <select id="portalSource"><option value="all">All sources</option>
          ${SOURCES.map(s => `<option>${esc(s)}</option>`).join("")}</select></label>
        <label>League <select id="portalLeague">
          <option value="current">Current (hide older)</option>
          <option value="all">All incl. older flagged</option>
          <option value="stale">Older only</option></select></label>
        <label>Tag <select id="portalTag"><option value="all">All tags</option>
          ${tags.map(t => `<option>${esc(t)}</option>`).join("")}</select></label>
        <label>Sort <select id="portalSort">
          <option value="updated">Recently updated</option>
          <option value="class">Class / ascendancy</option>
          <option value="title">Title</option></select></label>
      </div>
      <p class="note" id="portalCount" role="status"></p>
      <p class="note" id="portalMsg" role="status"></p>
      <div class="portal-grid" id="portalGrid"></div>`;
    const grid = root.querySelector("#portalGrid");
    const count = root.querySelector("#portalCount");
    const msg = root.querySelector("#portalMsg");
    function render() {
      const f = {
        q: root.querySelector("#portalQ").value,
        cls: root.querySelector("#portalClass").value,
        source: root.querySelector("#portalSource").value,
        league: root.querySelector("#portalLeague").value,
        tag: root.querySelector("#portalTag").value,
      };
      const shown = sortBuilds(filterBuilds(builds, f),
        root.querySelector("#portalSort").value);
      count.textContent = "Showing " + shown.length + " of "
        + builds.length + " curated builds"
        + (f.league === "current" ? " (older-league hidden)" : "") + ".";
      grid.innerHTML = shown.length ? shown.map(cardHTML).join("")
        : `<p class="note">No curated builds match — nothing is invented to fill the gap.</p>`;
      grid.querySelectorAll("[data-portal-import]").forEach(btn => {
        btn.onclick = () => {
          const b = builds.find(x => x.id === btn.dataset.portalImport);
          if (!b) return;
          if (typeof state !== "undefined") {
            const notes = portalImport(b);
            msg.textContent = notes.join(" ");
          } else msg.textContent = "Finder not ready — reload the page.";
        };
      });
    }
    root.querySelectorAll("input,select").forEach(el => {
      el.addEventListener("input", render);
      el.addEventListener("change", render);
    });
    render();
  }

  /* Import into finder pins via app.js lexical globals (state, D,
     renderAll...). Selection != execution: never auto-generates. */
  function portalImport(b) {
    const pins = importPins(b, window.POE2_DATA, window.POE2_UNIQUES);
    /* eslint-disable no-undef */
    state.sel.class = pins.sel.class; state.mode.class = pins.mode.class;
    state.sel.ascendancy = pins.sel.ascendancy;
    state.mode.ascendancy = pins.mode.ascendancy;
    state.sel.main = pins.sel.main; state.mode.main = pins.mode.main;
    state.sel.second = pins.sel.second;
    state.mode.second = pins.mode.second;
    state.supports = pins.supports;
    state.pinnedItems = pins.pinnedItems;
    state.pinnedMeta = pins.pinnedMeta;
    state.topItems = null; state.emptySlots = null;
    document.querySelector("#generateResult").innerHTML = "";
    clearSessionResult(); syncControls(); renderAll();
    /* eslint-enable no-undef */
    window.scrollTo({ top: 0, behavior: "smooth" });
    return pins.notes.concat(
      ["Selection ≠ execution — click Generate when ready."]);
  }

  const api = { filterBuilds, sortBuilds, importPins, cardHTML,
                initPortal, portalImport, SOURCES };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window !== "undefined") {
    window.POE2_PORTAL_UI = api;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", initPortal);
      else initPortal();
    }
  }
})();
