"use strict";
/* Finder history + New finder (Owner 2026-12-24). Sidebar lists
   past finders (every Generate/market run, plus the draft saved
   when switching away); New finder is completely blank — no
   class/ascendancy/skill/support/item/budget, and preset + build
   source also unchosen (Generate stays blocked until picked).
   Only theme (in the session) and language (own key) carry over.
   History persists in versioned localStorage, capped; restoring
   never starts a calc (selection != execution). Pure helpers are
   exported for node tests; session validation is the SSOT in
   session.js. */
(function () {
  const KEY = "poe2-finder-history-v1";
  /* Display ID counter (Owner 2026-12-26): entries carry a short
     quotable hid "H-123" so he can say "check history H-123".
     The counter only ever increases and lives in its own key, so
     deleting entries (or the cap trimming them) never reuses a
     number. If the counter key is lost, it resumes above the
     highest hid still present. */
  const SEQ_KEY = "poe2-finder-history-seq-v1";
  const CAP = 20;
  const HID_RE = /^H-([1-9][0-9]*)$/;
  const hidNum = e => {
    const m = e && typeof e.hid === "string"
      ? HID_RE.exec(e.hid) : null;
    return m ? Number(m[1]) : 0;
  };
  function readSeq(storage, list) {
    let stored = 0;
    try {
      const v = Number(storage && storage.getItem(SEQ_KEY));
      if (Number.isSafeInteger(v) && v > 0) stored = v;
    } catch (e) { /* private mode */ }
    const aboveMax = (list || []).reduce(
      (m, e) => Math.max(m, hidNum(e)), 0) + 1;
    return Math.max(stored, aboveMax, 1);
  }
  function writeSeq(storage, next) {
    try { storage.setItem(SEQ_KEY, String(next)); }
    catch (e) { /* in-memory only; resume-above-max still safe */ }
  }
  /* Allocate the next display ID and persist the counter past it. */
  function nextHid(storage, list) {
    const n = readSeq(storage, list);
    writeSeq(storage, n + 1);
    return "H-" + n;
  }
  /* Migration: entries stored before hids existed get numbers
     oldest-first so numbering follows time; entries that already
     have a valid hid keep it. Returns a new list. */
  function ensureHids(list, storage) {
    const out = (list || []).map(e => Object.assign({}, e));
    let next = readSeq(storage, out);
    const missing = out.filter(e => !hidNum(e))
      .sort((a, b) => a.createdAt - b.createdAt);
    for (const e of missing) e.hid = "H-" + (next++);
    writeSeq(storage, next);
    return out;
  }
  const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g,
    c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const clone = x => JSON.parse(JSON.stringify(x));

  function sessionApi() {
    if (typeof window !== "undefined" && window.POE2_SESSION)
      return window.POE2_SESSION;
    if (typeof module !== "undefined") return require("./session.js");
    return null;
  }
  /* Blank New finder session; theme is the only carry-over. */
  function blankSession(theme) {
    const S = sessionApi();
    const b = S ? S.defaults() : {};
    b.theme = theme === "light" ? "light" : "dark";
    b.presetId = null; b.buildMode = null;
    b.sel = { class: null, ascendancy: null, main: null,
              second: null, tier: null, resist: "vary" };
    b.mode = { class: "open", ascendancy: "open", main: "open",
               second: "open", tier: "open", resist: "open" };
    b.supports = [0, 1, 2, 3, 4].map(() =>
      ({ value: null, mode: "open" }));
    b.pinnedItems = {}; b.pinnedMeta = {};
    b.budgetCaps = { totalDivine: null, perSlotEnabled: false,
                     perSlot: {}, perSlotSelected: [] };
    b.lastResult = null; b.pending = null; b.selectedIndex = 0;
    return b;
  }
  function isBlank(s) {
    if (!isObj(s) || !isObj(s.sel)) return false;
    return !s.sel.class && !s.sel.ascendancy && !s.sel.main
      && !s.sel.second && !s.presetId && !s.buildMode
      && !(s.supports || []).some(x => x && x.value)
      && !Object.keys(s.pinnedItems || {}).length
      && !(s.budgetCaps && (s.budgetCaps.totalDivine
             || s.budgetCaps.perSlotEnabled));
  }
  function summarize(session, response) {
    const sel = (session && session.sel) || {};
    const bits = [sel.class, sel.ascendancy, sel.main,
                  sel.second].filter(Boolean);
    const sup = ((session && session.supports) || [])
      .filter(x => x && x.mode === "pin" && x.value)
      .map(x => x.value);
    if (sup.length) bits.push(sup.join(" + "));
    const pins = Object.keys((session && session.pinnedItems) || {});
    if (pins.length) bits.push(pins.length + " pinned item"
      + (pins.length > 1 ? "s" : ""));
    if (session && session.buildMode)
      bits.push(session.buildMode === "market"
        ? "Market-first" : "Generated target");
    if (session && session.presetId) bits.push(session.presetId);
    if (response && response.market && response.market.partial)
      bits.push("partial");
    return bits.length ? bits.join(" · ") : "Blank finder";
  }
  function topOf(response) {
    const row = response && Array.isArray(response.results)
      ? response.results[0] : null;
    if (!row) return null;
    return { label: typeof row.label === "string"
               ? row.label.slice(0, 200) : null,
             ascendancy: typeof row.ascendancy === "string"
               ? row.ascendancy.slice(0, 100) : null,
             fullDPS: Number.isFinite(row.fullDPS)
               ? row.fullDPS : null,
             totalEHP: Number.isFinite(row.totalEHP)
               ? row.totalEHP : null };
  }
  let seq = 0;
  function makeEntry(kind, session, response, now, id) {
    const createdAt = Number.isFinite(now) ? now : Date.now();
    const sess = clone(session || {});
    sess.pending = null;
    if (kind === "draft") sess.lastResult = null;
    else if (response && !sess.lastResult)
      sess.lastResult = { calculatedAt: createdAt,
                          response: clone(response) };
    const summary = (kind === "draft" ? "Draft · " : "")
      + summarize(sess, response);
    return { id: id || (kind + "-" + createdAt + "-" + (++seq)),
             kind: kind === "draft" ? "draft" : "run",
             createdAt, summary, top: topOf(response),
             session: sess };
  }
  /* Newest first, dedupe by id, hard cap. */
  function addEntry(list, entry) {
    const out = [entry].concat((list || [])
      .filter(e => e && e.id !== entry.id));
    return out.slice(0, CAP);
  }
  function removeEntry(list, id) {
    return (list || []).filter(e => e && e.id !== id);
  }
  function validateHistory(raw, data) {
    if (!Array.isArray(raw)) return [];
    const S = sessionApi();
    const out = [];
    for (const e of raw) {
      if (!isObj(e) || typeof e.id !== "string" || !e.id
          || !Number.isFinite(e.createdAt) || e.createdAt <= 0
          || !["run", "draft"].includes(e.kind)) continue;
      const sess = S ? S.validateSession(e.session, data) : null;
      if (!sess) continue;
      sess.pending = null;
      out.push({ id: e.id.slice(0, 100), kind: e.kind,
        ...(hidNum(e) ? { hid: e.hid } : {}),
        createdAt: e.createdAt,
        summary: typeof e.summary === "string"
          ? e.summary.slice(0, 400)
          : summarize(sess, sess.lastResult
              && sess.lastResult.response),
        top: isObj(e.top) ? topOf({ results: [e.top] }) : null,
        session: sess });
      if (out.length >= CAP) break;
    }
    return out;
  }
  function loadHistory(storage, data) {
    try {
      const text = storage.getItem(KEY);
      if (!text) return [];
      return validateHistory(JSON.parse(text), data);
    } catch (e) { return []; }
  }
  /* Quota fallback: full -> results stripped from older entries
     -> newest selections only -> drop oldest until it fits.
     Returns the level saved, or null. */
  function saveHistoryTo(storage, list) {
    const strip = (entries, keepFirst) => entries.map((e, i) =>
      i < keepFirst ? e : Object.assign({}, e, { session:
        Object.assign({}, e.session, { lastResult: null }) }));
    const tries = [["full", list],
                   ["older-no-result", strip(list, 1)],
                   ["no-results", strip(list, 0)]];
    for (let n = list.length - 1; n >= 1; n--)
      tries.push(["trim-" + n, strip(list.slice(0, n), 0)]);
    for (const [level, value] of tries) {
      try {
        storage.setItem(KEY, JSON.stringify(value));
        return level;
      } catch (e) { /* try smaller */ }
    }
    return null;
  }
  const fmtNum = v => Number.isFinite(v)
    ? Math.round(v).toLocaleString("en-US") : null;
  /* Vietnam date/time SSOT: datetime.js; desktop, mobile panel
     and sheet all render this same entryHTML. */
  function formatVietnamDateTime(epochMs) {
    const D = typeof window !== "undefined" && window.POE2_DATETIME
      ? window.POE2_DATETIME : require("./datetime.js");
    return D.formatVietnamDateTime(epochMs);
  }
  function entryHTML(entry, activeId) {
    const when = formatVietnamDateTime(entry.createdAt);
    const top = entry.top && fmtNum(entry.top.fullDPS)
      ? `Top ${fmtNum(entry.top.fullDPS)} DPS`
        + (fmtNum(entry.top.totalEHP)
           ? ` · ${fmtNum(entry.top.totalEHP)} EHP` : "")
      : entry.kind === "draft" ? "Draft — not generated yet"
      : "No stored result";
    const hid = hidNum(entry) ? entry.hid : null;
    return `<div class="history-item${entry.id === activeId
        ? " active" : ""}">
      <button type="button" class="history-open"
        data-history-id="${esc(entry.id)}"
        ${entry.id === activeId ? 'aria-current="true"' : ""}
        aria-label="Restore finder ${hid ? esc(hid) + " " : ""}from ${esc(when)}">
        ${hid ? `<span class="history-hid">${esc(hid)}</span>` : ""}
        <span class="history-when">${esc(when)}</span>
        <span class="history-summary">${esc(entry.summary)}</span>
        <span class="history-top">${esc(top)}</span>
      </button>
      <button type="button" class="history-delete"
        data-history-delete="${esc(entry.id)}"
        aria-label="Delete finder ${hid ? esc(hid) + " " : ""}from history">×</button>
    </div>`;
  }
  function runEntryId(jobId) {
    return jobId ? "run-job-" + String(jobId).slice(0, 80)
      : "run-" + Date.now() + "-" + (++seq);
  }
  /* Stored pre-blank-boot session -> history entry (run when it
     has a result, draft otherwise); blank migrates to nothing. */
  function migrationEntry(session) {
    if (!isObj(session) || isBlank(session)) return null;
    const at = session.lastResult
      && Number.isFinite(session.lastResult.calculatedAt)
      ? session.lastResult.calculatedAt : Date.now();
    return makeEntry(session.lastResult ? "run" : "draft",
      session, session.lastResult && session.lastResult.response,
      at, "migrated-" + at);
  }
  const api = { KEY, SEQ_KEY, CAP, blankSession, isBlank,
    summarize, makeEntry, addEntry, removeEntry, validateHistory,
    loadHistory, saveHistoryTo, entryHTML, formatVietnamDateTime,
    runEntryId, nextHid, ensureHids,
    migrationEntry };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window === "undefined" || typeof document === "undefined")
    return;
  window.POE2_HISTORY = api;

  /* ---- Browser layer ---- */
  let entries = [];
  let activeId = null;
  let loaded = false;
  function ensureLoaded() {
    if (loaded) return;
    loaded = true;
    try {
      const raw = loadHistory(window.localStorage, dataLists());
      entries = ensureHids(raw, window.localStorage);
      if (entries.some((e, i) => e.hid !== raw[i].hid)) persist();
    } catch (e) { entries = []; }
  }
  /* Stamp a fresh display ID unless this exact entry (same job
     replay) already has one — replays never burn a number. */
  function stampHid(entry) {
    const existing = entries.find(e => e.id === entry.id);
    entry.hid = existing && hidNum(existing) ? existing.hid
      : nextHid(window.localStorage, entries);
    return entry;
  }
  const dataLists = () => {
    const d = window.POE2_DATA || {};
    return { classes: d.classes || [], skills: d.skills || [],
             supports: d.supports || [] };
  };
  function persist() {
    try { saveHistoryTo(window.localStorage, entries); }
    catch (e) { /* private mode: history stays in memory */ }
  }
  function renderHistory() {
    const hosts = document.querySelectorAll(
      "#finderHistory, #historyMobileList, #historySheetList");
    const html = entries.length
      ? entries.map(e => entryHTML(e, activeId)).join("")
      : `<p class="note history-empty">No finder history yet — `
        + `Generate once and it will be listed here.</p>`;
    hosts.forEach(h => { h.innerHTML = html; });
    if (window.POE2_I18N) window.POE2_I18N.apply();
  }
  function currentSnapshot() {
    return window.snapshotSession ? window.snapshotSession() : null;
  }
  /* Switching away (New / restore) keeps the current finder as a
     draft, unless it is blank or already the newest entry. */
  function saveDraftIfNeeded() {
    ensureLoaded();
    const snap = currentSnapshot();
    if (!snap || isBlank(snap)) return;
    const sig = JSON.stringify([snap.sel, snap.supports,
      snap.pinnedItems, snap.presetId, snap.buildMode,
      snap.budgetCaps]);
    const newest = entries[0];
    if (newest) {
      const s2 = newest.session;
      if (JSON.stringify([s2.sel, s2.supports, s2.pinnedItems,
          s2.presetId, s2.buildMode, s2.budgetCaps]) === sig)
        return;
    }
    entries = addEntry(entries, stampHid(
      makeEntry("draft", snap, null, Date.now())));
    persist();
  }
  /* Every completed Generate records exactly one entry; dedupe
     only the exact same job (resume/replay), never identical
     selections from a new Generate. */
  function recordRun(session, response, jobId) {
    if (!session) return;
    ensureLoaded();
    const entry = stampHid(makeEntry("run", session, response,
      Date.now(), runEntryId(jobId)));
    entries = addEntry(entries, entry);
    activeId = entry.id;
    persist(); renderHistory();
  }
  /* Fresh-open migration: the old stored build lives on only as
     a history entry. Dedupe an identical newest entry so
     restoring then reloading never duplicates it. */
  function migrateStoredSession(session) {
    ensureLoaded();
    const entry = migrationEntry(session);
    if (!entry) return null;
    const sig = e => JSON.stringify([e.kind, e.session.sel,
      e.session.supports, e.session.pinnedItems,
      e.session.presetId, e.session.buildMode,
      e.session.budgetCaps,
      e.session.lastResult && e.session.lastResult.calculatedAt]);
    if (entries.some(e => sig(e) === sig(entry))) return null;
    entries = addEntry(entries, stampHid(entry));
    persist(); renderHistory();
    return entry;
  }
  function closeSheet() {
    const sheet = document.getElementById("historySheet");
    if (sheet) sheet.hidden = true;
    const btn = document.getElementById("historyBarBtn");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }
  function newFinder() {
    closeSheet();
    saveDraftIfNeeded();
    activeId = null;
    const theme = document.documentElement.dataset.theme;
    if (window.applyFinderSession)
      window.applyFinderSession(blankSession(theme),
        { banner: null });
    renderHistory();
    if (window.POE2_SHELL) window.POE2_SHELL.showView("finder", true);
  }
  function restoreEntry(id) {
    closeSheet();
    const entry = entries.find(e => e.id === id);
    if (!entry) return;
    if (id !== activeId) saveDraftIfNeeded();
    activeId = id;
    if (window.applyFinderSession)
      window.applyFinderSession(clone(entry.session),
        { banner: "Restored from Finder history." });
    renderHistory();
    if (window.POE2_SHELL)
      window.POE2_SHELL.showView(
        entry.session.lastResult ? "result" : "finder", true);
  }
  function deleteEntry(id) {
    entries = removeEntry(entries, id);
    if (activeId === id) activeId = null;
    persist(); renderHistory();
  }
  function initHistoryUI() {
    ensureLoaded();
    renderHistory();
    document.addEventListener("click", e => {
      const t = e.target.closest ? e.target : null;
      if (!t) return;
      if (t.closest("#newFinder, #newFinderMobile, "
          + "#newFinderBar, #newFinderSheet")) {
        newFinder(); return;
      }
      if (t.closest("#historyBarBtn")) {
        const sheet = document.getElementById("historySheet");
        if (sheet) {
          sheet.hidden = !sheet.hidden;
          t.closest("#historyBarBtn").setAttribute(
            "aria-expanded", String(!sheet.hidden));
          if (!sheet.hidden) renderHistory();
        }
        return;
      }
      if (t.closest("#historySheetClose")) {
        closeSheet(); return;
      }
      const del = t.closest("[data-history-delete]");
      if (del) { deleteEntry(del.dataset.historyDelete); return; }
      const open = t.closest("[data-history-id]");
      if (open) restoreEntry(open.dataset.historyId);
    });
  }
  api.recordRun = recordRun;
  api.migrateStoredSession = migrateStoredSession;
  api.newFinder = newFinder;
  api.restoreEntry = restoreEntry;
  api.deleteEntry = deleteEntry;
  api.saveDraftIfNeeded = saveDraftIfNeeded;
  api.initHistoryUI = initHistoryUI;
  api.renderHistory = renderHistory;
})();
