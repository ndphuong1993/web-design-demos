"use strict";
/* Session persistence + white-page recovery (mirror of the Muse finder
   fix). Loaded before app.js; browser functions run after app.js state
   exists (shared global scope). Pure validation/storage helpers are
   exported for node tests. Pins/choices/theme/last result persist in
   versioned localStorage; a Generate left running when the page is
   discarded is remembered and honestly reported as interrupted on
   return, with an exact re-run. Async Generate (2026-12-20): the
   pending marker also carries the calc jobId, so return resumes
   polling the same job; expired job = honest interrupted + re-run.
   Selection != execution: restoring never starts a new calc. */
(function () {
  const KEY = "poe2-finder-session-v1";
  const VERSION = 1;
  const SLOTS = ["Weapon 1", "Weapon 2", "Weapon 1 Swap", "Weapon 2 Swap",
    "Helmet", "Body Armour", "Gloves", "Boots", "Amulet", "Ring 1",
    "Ring 2", "Ring 3", "Belt", "Flask 1", "Flask 2", "Charm 1",
    "Charm 2", "Charm 3", "Jewel 1"];
  const LEAGUES = ["Conquerors of Wraeclast", "HC Conquerors of Wraeclast",
    "Standard", "Hardcore"];
  const ENEMIES = ["mapping", "boss", "pinnacle"];
  const TIERS = ["Floor", "Mid", "High", "Top"];
  const DOLL_SLOTS = ["weapon", "offhand", "helmet", "amulet", "body",
    "ringl", "ringr", "gloves", "boots", "belt", "flask1", "flask2",
    "charm1", "charm2", "charm3", "ring3", "jewel1", "jewel2",
    "jewel3", "jewel4", "jewel5", "jewel6", "swap1", "swap2"];
  const PIN_ITEM_CAP = 4096, PIN_TOTAL_CAP = 16384;

  const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);
  const byteLen = s => new TextEncoder().encode(s).length;
  const oneOf = (v, list, dflt) => list.includes(v) ? v : dflt;
  const strOr = (v, max, dflt) =>
    (typeof v === "string" && v.length <= max) ? v : dflt;

  function defaults() {
    return {
      version: VERSION, theme: "dark", league: LEAGUES[0],
      level: 90, presetId: null, presetNotice: null,
      sel: { class: null, ascendancy: null, main: null,
             second: null, tier: null, resist: "vary" },
      mode: { class: "open", ascendancy: "open", main: "open",
              second: "open", tier: "open", resist: "open" },
      sockets: 5,
      supports: [0, 1, 2, 3, 4].map(() => ({ value: null, mode: "open" })),
      slot: "weapon", sort: "top", pinnedItems: {}, pinnedMeta: {},
      pinSlot: "Weapon 1", catalogOpen: false, catalogQuery: "",
      catalogSlot: "all", weaponSetView: "both",
      treeSetView: "combined", lastResult: null, pending: null,
      selectedIndex: 0, optimize: true,
      buildMode: null,
      budgetCaps: { totalDivine: null, perSlotEnabled: false,
        perSlot: {}, perSlotSelected: [] },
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
    s.level = Number.isInteger(raw.level) && raw.level >= 1 && raw.level <= 100
      ? raw.level : d.level;
    const mig = (typeof window !== "undefined" && window.POE2_PRESET)
      ? window.POE2_PRESET.migrate(raw)
      : (typeof module !== "undefined"
          ? require("./preset.js").migrate(raw)
          : { id: d.presetId, notice: null });
    s.presetId = mig.id; s.presetNotice = mig.notice;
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
    s.sel.tier = sel.tier === null ? null
      : oneOf(sel.tier, TIERS, null);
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
    s.weaponSetView = oneOf(raw.weaponSetView,
      ["set1", "set2", "set3", "both"], d.weaponSetView);
    s.treeSetView = oneOf(raw.treeSetView,
      ["combined", "set1", "set2", "set3"], d.treeSetView);
    s.selectedIndex = Number.isInteger(raw.selectedIndex)
      && raw.selectedIndex >= 0 && raw.selectedIndex <= 47
      ? raw.selectedIndex : 0;
    s.lastResult = validateLastResult(raw.lastResult);
    s.pending = validatePending(raw.pending);
    s.optimize = raw.optimize === undefined ? d.optimize : raw.optimize !== false;
    s.buildMode = oneOf(raw.buildMode, ["market", "generated"],
      null);
    s.budgetCaps = validateBudgetCaps(raw.budgetCaps);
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
    const out = { startedAt: p.startedAt, payload: p.payload };
    if (typeof p.jobId === "string"
        && /^[A-Za-z0-9_-]{16,64}$/.test(p.jobId)) out.jobId = p.jobId;
    return out;
  }
  /* Budget caps (divine, default uncapped): positive finite numbers
     only, known slots only; anything else degrades to uncapped. */
  const BUDGET_SLOTS = SLOTS.concat(["Jewel 2", "Jewel 3", "Jewel 4",
    "Jewel 5", "Jewel 6"]);
  const MAIN_BUDGET_SLOTS = ["Weapon 1", "Weapon 2", "Helmet",
    "Body Armour", "Gloves", "Boots", "Amulet", "Ring 1",
    "Ring 2", "Ring 3", "Belt"];
  function validateBudgetCaps(c) {
    const out = { totalDivine: null, perSlotEnabled: false,
      perSlot: {}, perSlotSelected: [] };
    if (!isObj(c)) return out;
    if (Number.isFinite(c.totalDivine) && c.totalDivine > 0
        && c.totalDivine <= 1000000) out.totalDivine = c.totalDivine;
    out.perSlotEnabled = c.perSlotEnabled === true;
    if (isObj(c.perSlot))
      for (const slot of BUDGET_SLOTS) {
        const v = c.perSlot[slot];
        if (Number.isFinite(v) && v > 0 && v <= 1000000)
          out.perSlot[slot] = v;
      }
    if (Array.isArray(c.perSlotSelected)) {
      for (const slot of c.perSlotSelected)
        if (MAIN_BUDGET_SLOTS.includes(slot)
            && !out.perSlotSelected.includes(slot))
          out.perSlotSelected.push(slot);
    } else /* legacy caps: valued main slots were chosen */
      out.perSlotSelected = MAIN_BUDGET_SLOTS.filter(
        slot => out.perSlot[slot] !== undefined);
    return out;
  }
  function minimalSession(s) {
    return { version: VERSION, theme: s.theme, league: s.league,
      level: s.level, presetId: s.presetId, presetNotice: s.presetNotice,
      sel: s.sel, mode: s.mode, sockets: s.sockets,
      supports: s.supports, slot: s.slot, sort: s.sort,
      pinnedItems: s.pinnedItems, pinnedMeta: s.pinnedMeta,
      pinSlot: s.pinSlot, weaponSetView: s.weaponSetView,
      treeSetView: s.treeSetView, pending: s.pending, lastResult: null,
      selectedIndex: s.selectedIndex || 0, optimize: s.optimize !== false,
      buildMode: s.buildMode || null,
      budgetCaps: s.budgetCaps || { totalDivine: null,
        perSlotEnabled: false, perSlot: {}, perSlotSelected: [] } };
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
  const formatVietnamDateTime = epochMs =>
    (typeof window !== "undefined" && window.POE2_DATETIME
      ? window.POE2_DATETIME : require("./datetime.js"))
      .formatVietnamDateTime(epochMs);
  function formatAge(calculatedAt, now) {
    const mins = Math.floor((now - calculatedAt) / 60000);
    if (!(mins >= 1)) return "just now";
    if (mins < 60) return mins + " min ago";
    const hours = Math.floor(mins / 60);
    if (hours < 24) return hours + " h ago";
    return Math.floor(hours / 24) + " d ago";
  }

  const api = { KEY, VERSION, SLOTS, LEAGUES, validateSession,
    loadSession, saveSessionTo, minimalSession, formatAge, formatVietnamDateTime, defaults };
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
      league: state.league, level: state.level,
      presetId: state.presetId, presetNotice: state.presetNotice || null, sel: state.sel, mode: state.mode,
      sockets: state.sockets, supports: state.supports,
      slot: state.slot, sort: state.sort,
      pinnedItems: state.pinnedItems, pinnedMeta: state.pinnedMeta,
      pinSlot: state.pinSlot, catalogOpen: state.catalogOpen,
      catalogQuery: state.catalogQuery, catalogSlot: state.catalogSlot,
      weaponSetView: state.weaponSetView, optimize: state.optimize !== false,
      treeSetView: state.treeSetView, lastResult: current ? current.lastResult : null,
      pending: current ? current.pending : null,
      selectedIndex: state.selectedIndex || 0,
      buildMode: state.buildMode, budgetCaps: state.budgetCaps || null,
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
  function persistSession() {
    /* Shared-link view must not overwrite the recipient's saved
       session until adopted (share.js) or they Generate. */
    if (persistEnabled && !window.__poe2SharedActive) forcePersist();
  }

  function applySession(s) {
    state.league = s.league; state.level = s.level;
    if (window.POE2_PRESET) window.POE2_PRESET.apply(state, s.presetId);
    state.presetNotice = s.presetNotice;
    state.sel = s.sel; state.mode = s.mode; state.sockets = s.sockets;
    state.supports = s.supports; state.slot = s.slot; state.sort = s.sort;
    state.pinnedItems = s.pinnedItems; state.pinnedMeta = s.pinnedMeta;
    state.pinSlot = s.pinSlot; state.catalogOpen = s.catalogOpen;
    state.selectedIndex = s.selectedIndex || 0;
    state.catalogQuery = s.catalogQuery; state.catalogSlot = s.catalogSlot;
    state.weaponSetView = s.weaponSetView;
    state.treeSetView = s.treeSetView;
    state.buildMode = s.buildMode; state.budgetCaps = s.budgetCaps;
    state.optimize = s.optimize !== false;
    const optEl = document.querySelector("#optimizeToggle"); if (optEl) optEl.checked = state.optimize;
    document.documentElement.dataset.theme = s.theme;
    const toggle = document.querySelector("#themeToggle");
    if (toggle) toggle.textContent = s.theme === "dark" ? "Light theme" : "Dark theme";
    const set = (id, v) => { const el = document.querySelector(id); if (el) el.value = v; };
    set("#league", s.league); set("#level", s.level);
  }

  /* History (history.js): snapshot current finder exactly, and
     apply a stored finder (blank New / history restore) without
     ever starting a calc. Pending jobs are not carried across. */
  function snapshotSession() { return snapshot(); }
  function applyFinderSession(raw, opts) {
    const s = validateSession(raw, dataLists());
    if (!s) return false;
    s.pending = null;
    /* Theme is the viewer's, not the stored finder's. */
    s.theme = document.documentElement.dataset.theme === "light"
      ? "light" : "dark";
    current = s; hadSession = true;
    window.__poe2SharedActive = false;
    applySession(s);
    if (typeof renderAll === "function") renderAll();
    if (typeof syncControls === "function") syncControls();
    const out = document.querySelector("#generateResult");
    if (s.lastResult) {
      renderGenerateResponse(s.lastResult.response,
        s.lastResult.calculatedAt);
      if (opts && opts.banner) {
        const host = showBanner(
          `<strong>${esc(opts.banner)}</strong>
           <span>Calculated ${
             esc(formatVietnamDateTime(s.lastResult.calculatedAt))} (${
             esc(formatAge(s.lastResult.calculatedAt,
               Date.now()))}). Re-run Generate for fresh numbers; `
          + `nothing was calculated by restoring.</span>
           <span class="bannerbtns"><button type="button"
             id="dismissBanner">Dismiss</button></span>`);
        if (host) host.querySelector("#dismissBanner").onclick
          = hideBanner;
      }
    } else if (out) out.innerHTML = "";
    forcePersist();
    return true;
  }
  /* Fresh open = New blank Finder (Owner 2026-12-24): the old
     build is never auto-restored like a cache — it lives in
     Finder history and returns only when clicked there.
     Exceptions: a pending Generate resumes with its selections,
     and a share link applies its own snapshot (stored session
     left untouched until adopted). Theme carries over; language
     has its own key. */
  function restoreSession() {
    let stored = null;
    try {
      lastWrittenRaw = window.localStorage.getItem(KEY);
      stored = loadSession(window.localStorage, dataLists());
    } catch (e) { stored = null; }
    hadSession = !!stored;
    const theme = stored && stored.theme === "light"
      ? "light" : "dark";
    if (window.__poe2SharedActive) {
      current = window.POE2_HISTORY
        ? window.POE2_HISTORY.blankSession(theme) : defaults();
      current.theme = theme;
      applySession(current);
      return;
    }
    if (stored && stored.pending) {
      current = stored;
      applySession(current);
      return;
    }
    if (stored && window.POE2_HISTORY)
      window.POE2_HISTORY.migrateStoredSession(stored);
    current = window.POE2_HISTORY
      ? window.POE2_HISTORY.blankSession(theme) : defaults();
    current.theme = theme;
    applySession(current);
    try {
      saveSessionTo(window.localStorage, current);
      lastWrittenRaw = window.localStorage.getItem(KEY);
    } catch (e) { /* private mode */ }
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

  /* Render a Generate response (live or restored). Restored results
     are labelled with their calculated-at time and age, never shown
     as fresh. Sheet rendering lives in result.js/panels.js; all
     honesty copy is relocated into its expandables/tooltips. */
  function renderGenerateResponse(d, restoredAt) {
    const out = document.querySelector("#generateResult");
    const top = d.results && d.results[0];
    state.resultResp = d;
    state.resultRestoredAt = restoredAt || null;
    if (top) {
      /* Re-renders hero/doll/stats/groups/expandables/alternatives
         from the selected row (UAT2 sheet, result.js + panels.js). */
      selectAlternative(state.selectedIndex || 0);
    } else {
      state.selectedRow = null; state.topItems = null;
      state.emptySlots = null; renderAll();
    }
    const restoredHTML = restoredAt
      ? `<p class="note restored-label"><strong>Restored from your last
         session</strong> · calculated ${
         esc(formatVietnamDateTime(restoredAt))} (${
         esc(formatAge(restoredAt, Date.now()))}).
         Re-run Generate for fresh numbers.</p>` : "";
    out.innerHTML = restoredHTML + (top
      ? `<div class="downbox" style="border-color:var(--good)"><strong style="color:var(--good)">
         Results ready — top ${esc(Number(top.fullDPS).toLocaleString())} FullDPS</strong> (${esc(top.label||"")})</div>`
      : `<div class="downbox" role="alert"><strong>Calc returned no candidates.</strong></div>`);
  }

  function beginGenerate(payload) {
    window.__poe2SharedActive = false; /* Generating adopts it */
    generating = true;
    if (!current) current = snapshot() || defaults();
    current.pending = { startedAt: Date.now(), payload };
    forcePersist();
  }
  /* Async jobId lands after start; persist it so leave-and-return
     resumes polling the same job instead of reporting interrupted. */
  function setGenerateJob(jobId) {
    if (!current || !current.pending) return;
    current.pending = Object.assign({}, current.pending, { jobId });
    forcePersist();
  }
  function pendingGenerate() {
    return current && current.pending ? current.pending : null;
  }
  function markGenerating() { generating = true; }
  function endGenerate(d) {
    generating = false;
    if (!current) current = snapshot() || defaults();
    const jobId = current.pending && current.pending.jobId;
    current.pending = null;
    if (d.results && d.results[0])
      current.lastResult = { calculatedAt: Date.now(), response: d };
    /* Fresh Generate selects the preset pick (DPS top for dps). */
    state.selectedIndex = (d.preset && Number.isInteger(d.preset.pickIndex))
      ? d.preset.pickIndex : 0;
    forcePersist();
    if (window.POE2_HISTORY && window.POE2_HISTORY.recordRun)
      window.POE2_HISTORY.recordRun(snapshot(), d, jobId);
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
    window.__poe2SharedActive = false;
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
    if (!persistEnabled || window.__poe2SharedActive) return;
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
    if (e.persisted && current && current.pending && !generating) {
      if (current.pending.jobId && window.resumeGenerateJob)
        window.resumeGenerateJob();
      else interruptedBanner();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") persistOnLeave();
  });

  function initSessionUI() {
    persistEnabled = true;
    const boot = document.querySelector("#bootLoading");
    if (boot) boot.remove();
    if (window.__poe2EarlyError) showCrash(window.__poe2EarlyError);
    if (window.__poe2SharedActive) return; /* share.js applies it */
    /* Fresh open is blank; only a pending Generate resumes. */
    if (current && current.pending && current.pending.jobId
        && window.resumeGenerateJob) window.resumeGenerateJob();
    else if (current && current.pending) interruptedBanner();
  }

  window.restoreSession = restoreSession;
  window.initSessionUI = initSessionUI;
  window.persistSession = persistSession;
  window.beginGenerate = beginGenerate;
  window.setGenerateJob = setGenerateJob;
  window.pendingGenerate = pendingGenerate;
  window.markGenerating = markGenerating;
  window.isGenerating = () => generating;
  window.interruptedBanner = interruptedBanner;
  window.endGenerate = endGenerate;
  window.failGenerate = failGenerate;
  window.clearSessionResult = clearSessionResult;
  window.snapshotSession = snapshotSession;
  window.applyFinderSession = applyFinderSession;
})();
