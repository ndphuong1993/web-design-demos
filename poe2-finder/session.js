"use strict";
/* Session persistence + white-page recovery (mirror of the Muse finder
   fix). Loaded before app.js; browser functions run after app.js state
   exists (shared global scope). Pure validation/storage helpers are
   exported for node tests. Pins/choices/theme/last result persist in
   versioned localStorage; a Generate left running when the page is
   discarded is remembered and honestly reported as interrupted on
   return (public page has no server cache to recover from), with an
   exact re-run. Selection != execution: restoring never calculates. */
(function () {
  const KEY = "poe2-finder-session-v1";
  const VERSION = 1;
  const SLOTS = ["Weapon 1", "Weapon 2", "Helmet", "Body Armour", "Gloves",
    "Boots", "Amulet", "Ring 1", "Ring 2", "Ring 3", "Belt", "Flask 1",
    "Flask 2", "Charm 1", "Charm 2", "Charm 3", "Jewel 1"];
  const LEAGUES = ["Conquerors of Wraeclast", "HC Conquerors of Wraeclast",
    "Standard", "Hardcore"];
  const ENEMIES = ["mapping", "boss", "pinnacle"];
  const TIERS = ["Floor", "Mid", "High", "Top"];
  const DOLL_SLOTS = ["weapon", "offhand", "helmet", "amulet", "body",
    "ringl", "ringr", "gloves", "boots", "belt"];
  const PIN_ITEM_CAP = 4096, PIN_TOTAL_CAP = 16384;

  const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);
  const byteLen = s => new TextEncoder().encode(s).length;
  const oneOf = (v, list, dflt) => list.includes(v) ? v : dflt;
  const strOr = (v, max, dflt) =>
    (typeof v === "string" && v.length <= max) ? v : dflt;

  function defaults() {
    return {
      version: VERSION, theme: "dark", league: LEAGUES[0],
      enemy: "mapping", level: 90, resistGate: false,
      sel: { class: "Sorceress", ascendancy: "Stormweaver",
             main: "Fireball", second: "Spark", tier: "Floor",
             resist: "vary" },
      mode: { class: "pin", ascendancy: "pin", main: "pin",
              second: "pin", tier: "pin", resist: "open" },
      sockets: 5,
      supports: [0, 1, 2, 3, 4].map(() => ({ value: null, mode: "open" })),
      slot: "weapon", sort: "top", pinnedItems: {}, pinnedMeta: {},
      pinSlot: "Weapon 1", catalogOpen: false, catalogQuery: "",
      catalogSlot: "all", lastResult: null, pending: null,
    };
  }

  /* Validate a stored session field by field: corrupt, wrong-version,
     or non-object data returns null (defaults); individual tampered
     fields degrade to their defaults while valid fields are kept.
     Pinned item texts are kept exact within the existing caps. */
  function validateSession(raw, data) {
    if (!isObj(raw) || raw.version !== VERSION) return null;
    const d = defaults(), s = defaults();
    const classes = (data && data.classes) || [];
    const skills = (data && data.skills) || [];
    const supports = (data && data.supports) || [];
    s.theme = oneOf(raw.theme, ["dark", "light"], d.theme);
    s.league = oneOf(raw.league, LEAGUES, d.league);
    s.enemy = oneOf(raw.enemy, ENEMIES, d.enemy);
    s.level = Number.isInteger(raw.level) && raw.level >= 1 && raw.level <= 100
      ? raw.level : d.level;
    s.resistGate = raw.resistGate === true;
    const sel = isObj(raw.sel) ? raw.sel : {};
    const classNames = classes.map(c => c.name);
    s.sel.class = sel.class === null ? null
      : oneOf(sel.class, classNames, d.sel.class);
    const ascList = (classes.find(c => c.name === s.sel.class) || {})
      .ascendancies || [];
    s.sel.ascendancy = sel.ascendancy === null ? null
      : oneOf(sel.ascendancy, ascList, null);
    s.sel.main = sel.main === null ? null
      : oneOf(sel.main, skills, d.sel.main);
    s.sel.second = sel.second === null ? null
      : oneOf(sel.second, skills, null);
    s.sel.tier = oneOf(sel.tier, TIERS, d.sel.tier);
    s.sel.resist = oneOf(sel.resist, ["vary", "on", "off"], d.sel.resist);
    const mode = isObj(raw.mode) ? raw.mode : {};
    for (const k of Object.keys(d.mode))
      s.mode[k] = oneOf(mode[k], ["pin", "open"], d.mode[k]);
    if (!s.sel.ascendancy && s.mode.ascendancy === "pin")
      s.mode.ascendancy = "open";
    s.sockets = Number.isInteger(raw.sockets)
      && raw.sockets >= 1 && raw.sockets <= 5 ? raw.sockets : d.sockets;
    if (Array.isArray(raw.supports))
      s.supports = [0, 1, 2, 3, 4].map(i => {
        const g = isObj(raw.supports[i]) ? raw.supports[i] : {};
        return { value: g.value === null || g.value === undefined ? null
                   : oneOf(g.value, supports, null),
                 mode: oneOf(g.mode, ["pin", "open"], "open") };
      });
    s.slot = oneOf(raw.slot, DOLL_SLOTS, d.slot);
    s.sort = oneOf(raw.sort, ["top", "boss", "pinnacle"], d.sort);
    if (isObj(raw.pinnedItems)) {
      let total = 0;
      for (const slot of SLOTS) {
        const text = raw.pinnedItems[slot];
        if (typeof text !== "string" || !text.trim()) continue;
        const bytes = byteLen(text);
        if (bytes > PIN_ITEM_CAP || total + bytes > PIN_TOTAL_CAP) continue;
        s.pinnedItems[slot] = text;
        total += bytes;
      }
    }
    if (isObj(raw.pinnedMeta))
      for (const slot of SLOTS) {
        const m = raw.pinnedMeta[slot];
        if (!isObj(m) || !s.pinnedItems[slot]) continue;
        if (!["catalog", "synergy"].includes(m.source)) continue;
        const meta = { source: m.source, name: strOr(m.name, 200, "") };
        if (typeof m.variant === "string" && m.variant.length <= 100)
          meta.variant = m.variant;
        s.pinnedMeta[slot] = meta;
      }
    s.pinSlot = oneOf(raw.pinSlot, SLOTS, d.pinSlot);
    s.catalogOpen = raw.catalogOpen === true;
    s.catalogQuery = strOr(raw.catalogQuery, 200, "");
    s.catalogSlot = oneOf(raw.catalogSlot, ["all", "jewel"].concat(SLOTS),
      "all");
    s.lastResult = validateLastResult(raw.lastResult);
    s.pending = validatePending(raw.pending);
    return s;
  }
  function validateLastResult(r) {
    if (!isObj(r) || !Number.isFinite(r.calculatedAt)
        || r.calculatedAt <= 0 || !isObj(r.response)) return null;
    const resp = r.response;
    if (!Array.isArray(resp.results) || resp.results.length > 48
        || !resp.results.every(isObj)) return null;
    if (resp.excluded !== undefined
        && (!Array.isArray(resp.excluded)
            || !resp.excluded.every(isObj))) return null;
    if (resp.notes !== undefined && !Array.isArray(resp.notes)) return null;
    return { calculatedAt: r.calculatedAt, response: resp };
  }
  function validatePending(p) {
    if (!isObj(p) || !Number.isFinite(p.startedAt) || p.startedAt <= 0
        || !isObj(p.payload)) return null;
    try {
      if (JSON.stringify(p.payload).length > 65536) return null;
    } catch (e) { return null; }
    return { startedAt: p.startedAt, payload: p.payload };
  }
  function minimalSession(s) {
    return { version: VERSION, theme: s.theme, league: s.league,
      enemy: s.enemy, level: s.level, resistGate: s.resistGate,
      sel: s.sel, mode: s.mode, sockets: s.sockets,
      supports: s.supports, slot: s.slot, sort: s.sort,
      pinnedItems: s.pinnedItems, pinnedMeta: s.pinnedMeta,
      pinSlot: s.pinSlot, pending: s.pending, lastResult: null };
  }
  function loadSession(storage, data) {
    try {
      const text = storage.getItem(KEY);
      if (!text) return null;
      return validateSession(JSON.parse(text), data);
    } catch (e) { return null; }
  }
  /* Quota fallback: full -> without last result -> minimal
     (pins + pending + choices + theme kept). Returns level saved. */
  function saveSessionTo(storage, session) {
    const tries = [["full", session],
      ["no-result", Object.assign({}, session, { lastResult: null })],
      ["minimal", minimalSession(session)]];
    for (const [level, value] of tries) {
      try {
        storage.setItem(KEY, JSON.stringify(value));
        return level;
      } catch (e) { /* try smaller */ }
    }
    return null;
  }
  function formatAge(calculatedAt, now) {
    const mins = Math.floor((now - calculatedAt) / 60000);
    if (!(mins >= 1)) return "just now";
    if (mins < 60) return mins + " min ago";
    const hours = Math.floor(mins / 60);
    if (hours < 24) return hours + " h ago";
    return Math.floor(hours / 24) + " d ago";
  }

  const api = { KEY, VERSION, SLOTS, LEAGUES, validateSession,
    loadSession, saveSessionTo, minimalSession, formatAge, defaults };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window === "undefined" || typeof document === "undefined")
    return;
  window.POE2_SESSION = api;

  /* ---- Browser layer ---- */
  let current = null;        // validated session held in memory
  let hadSession = false;
  let persistEnabled = false;
  let unloading = false;
  let generating = false;
  let crashShown = false;
  let lastWrittenRaw = null; /* storage value we last saw/wrote */

  const dataLists = () => {
    const d = window.POE2_DATA || {};
    return { classes: d.classes || [], skills: d.skills || [],
             supports: d.supports || [] };
  };
  function snapshot() {
    return validateSession({
      version: VERSION,
      theme: document.documentElement.dataset.theme,
      league: state.league, enemy: state.enemy, level: state.level,
      resistGate: state.resistGate, sel: state.sel, mode: state.mode,
      sockets: state.sockets, supports: state.supports,
      slot: state.slot, sort: state.sort,
      pinnedItems: state.pinnedItems, pinnedMeta: state.pinnedMeta,
      pinSlot: state.pinSlot, catalogOpen: state.catalogOpen,
      catalogQuery: state.catalogQuery, catalogSlot: state.catalogSlot,
      lastResult: current ? current.lastResult : null,
      pending: current ? current.pending : null,
    }, dataLists());
  }
  function forcePersist() {
    const s = snapshot();
    if (!s) return;
    current = s;
    try {
      saveSessionTo(window.localStorage, s);
      lastWrittenRaw = window.localStorage.getItem(KEY);
    } catch (e) { /* private mode */ }
  }
  function persistSession() { if (persistEnabled) forcePersist(); }

  function applySession(s) {
    state.league = s.league; state.enemy = s.enemy;
    state.level = s.level; state.resistGate = s.resistGate;
    state.sel = s.sel; state.mode = s.mode; state.sockets = s.sockets;
    state.supports = s.supports; state.slot = s.slot; state.sort = s.sort;
    state.pinnedItems = s.pinnedItems; state.pinnedMeta = s.pinnedMeta;
    state.pinSlot = s.pinSlot; state.catalogOpen = s.catalogOpen;
    state.catalogQuery = s.catalogQuery; state.catalogSlot = s.catalogSlot;
    document.documentElement.dataset.theme = s.theme;
    const toggle = document.querySelector("#themeToggle");
    if (toggle)
      toggle.textContent = s.theme === "dark" ? "Light theme" : "Dark theme";
    const set = (id, v) => {
      const el = document.querySelector(id);
      if (el) el.value = v;
    };
    set("#league", s.league); set("#enemy", s.enemy);
    set("#level", s.level);
    const gate = document.querySelector("#resistGate");
    if (gate) gate.checked = s.resistGate;
  }

  function restoreSession() {
    try {
      lastWrittenRaw = window.localStorage.getItem(KEY);
      current = loadSession(window.localStorage, dataLists());
    } catch (e) { current = null; }
    hadSession = !!current;
    if (current) applySession(current);
  }

  function showBanner(html) {
    const host = document.querySelector("#sessionBanner");
    if (!host) return null;
    host.innerHTML = `<div class="session-banner" role="status">${html}</div>`;
    return host;
  }
  function hideBanner() {
    const host = document.querySelector("#sessionBanner");
    if (host) host.innerHTML = "";
  }
  function interruptedBanner() {
    const host = showBanner(
      `<strong>Generate was interrupted.</strong>
       <span>Your pins and choices are intact, exactly as you left them.
       Nothing was calculated while you were away and no result was
       invented.</span>
       <span class="bannerbtns">
         <button type="button" id="rerunGenerate">Run Generate again</button>
         <button type="button" id="dismissBanner">Dismiss</button>
       </span>`);
    if (!host) return;
    host.querySelector("#rerunGenerate").onclick = () => {
      if (current) current.pending = null;
      forcePersist(); hideBanner(); generate();
    };
    host.querySelector("#dismissBanner").onclick = () => {
      if (current) current.pending = null;
      forcePersist(); hideBanner();
    };
  }
  function restoredBanner() {
    const when = current && current.lastResult
      ? ` Last result calculated ${
          new Date(current.lastResult.calculatedAt).toLocaleString()} (${
          formatAge(current.lastResult.calculatedAt, Date.now())}).`
      : "";
    const host = showBanner(
      `<strong>Restored your last session.</strong>
       <span>Pins, choices, and theme are as you left them.${esc(when)}</span>
       <span class="bannerbtns">
         <button type="button" id="dismissBanner">Dismiss</button>
       </span>`);
    if (host)
      host.querySelector("#dismissBanner").onclick = hideBanner;
  }

  /* Render a Generate response (live or restored). Restored results
     are labelled with their calculated-at time and age, never shown
     as fresh. Copy preserved from the original inline rendering. */
  function renderGenerateResponse(d, restoredAt) {
    const out = document.querySelector("#generateResult");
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
    const restoredHTML = restoredAt
      ? `<p class="note restored-label"><strong>Restored from your last
         session</strong> · calculated ${
         esc(new Date(restoredAt).toLocaleString())} (${
         esc(formatAge(restoredAt, Date.now()))}).
         Re-run Generate for fresh numbers.</p>` : "";
    out.innerHTML = restoredHTML + (top
      ? `<div class="downbox" style="border-color:var(--good)"><strong style="color:var(--good)">
         Results ready — top ${esc(Number(top.fullDPS).toLocaleString())} FullDPS</strong> (${esc(top.label||"")})</div>${compHTML}${groupsHTML}${synergyHTML(state.synergyRows)}${notesHTML}`
      : `<div class="downbox" role="alert"><strong>Calc returned no candidates.</strong></div>`);
  }

  function beginGenerate(payload) {
    generating = true;
    if (!current) current = snapshot() || defaults();
    current.pending = { startedAt: Date.now(), payload };
    forcePersist();
  }
  function endGenerate(d) {
    generating = false;
    if (!current) current = snapshot() || defaults();
    current.pending = null;
    if (d.results && d.results[0])
      current.lastResult = { calculatedAt: Date.now(), response: d };
    forcePersist();
    renderGenerateResponse(d, null);
  }
  /* Handled Generate failure clears the pending marker — unless the
     page is being torn down (reload/discard aborts the fetch and the
     catch runs during teardown; erasing the marker then would lose
     the interrupted state, the exact bug the artifact probe caught). */
  function failGenerate(err) {
    generating = false;
    if (unloading || (err && err.name === "AbortError")) return false;
    if (current) current.pending = null;
    forcePersist();
    return true;
  }
  function clearSessionResult() {
    if (!current) current = snapshot() || defaults();
    current.lastResult = null;
    current.pending = null;
    generating = false;
    forcePersist();
    hideBanner();
  }

  function showCrash(message) {
    if (crashShown || !document.body) return;
    crashShown = true;
    const overlay = document.createElement("div");
    overlay.className = "crash-overlay";
    overlay.id = "crashOverlay";
    overlay.setAttribute("role", "alertdialog");
    overlay.setAttribute("aria-label", "Finder recovery");
    overlay.innerHTML = `<div class="crash-card">
      <h2>The finder hit an error</h2>
      <p>Your pins and choices are saved on this device and will be
      restored. Reload to recover — no numbers are shown rather than
      invented ones.</p>
      ${message ? `<p class="note">${esc(
        String(message) === "Script error."
          ? "An unexpected script error occurred."
          : String(message).slice(0, 300))}</p>` : ""}
      <button type="button" id="crashReload">Reload</button></div>`;
    document.body.appendChild(overlay);
    overlay.querySelector("#crashReload").onclick =
      () => window.location.reload();
  }
  /* Uncaught errors only: handled Generate/search failures are caught
     in-page and never reach these handlers. Resource load failures
     (e.g. an icon) are ignored. */
  window.addEventListener("error", e => {
    if (e.target && e.target !== window) return;
    showCrash(e.message);
  });
  window.addEventListener("unhandledrejection", e => {
    const r = e.reason;
    showCrash(r && r.message ? r.message : r);
  });
  function persistOnLeave() {
    if (!persistEnabled) return;
    try {
      if (window.localStorage.getItem(KEY) !== lastWrittenRaw) return;
    } catch (e) { return; }
    forcePersist();
  }
  window.addEventListener("pagehide", () => {
    unloading = true;
    persistOnLeave();
  });
  window.addEventListener("beforeunload", () => { unloading = true; });
  window.addEventListener("pageshow", e => {
    unloading = false;
    if (e.persisted && current && current.pending && !generating)
      interruptedBanner();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") persistOnLeave();
  });

  function initSessionUI() {
    persistEnabled = true;
    const boot = document.querySelector("#bootLoading");
    if (boot) boot.remove();
    if (window.__poe2EarlyError) showCrash(window.__poe2EarlyError);
    if (current && current.lastResult)
      renderGenerateResponse(current.lastResult.response,
        current.lastResult.calculatedAt);
    if (current && current.pending) interruptedBanner();
    else if (hadSession) restoredBanner();
  }

  window.restoreSession = restoreSession;
  window.initSessionUI = initSessionUI;
  window.persistSession = persistSession;
  window.beginGenerate = beginGenerate;
  window.endGenerate = endGenerate;
  window.failGenerate = failGenerate;
  window.clearSessionResult = clearSessionResult;
})();
