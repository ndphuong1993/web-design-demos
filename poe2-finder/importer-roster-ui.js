"use strict";
/* PoE2 Phase 8B: Universal Build Importer, 9-Tab Hydrator, My Characters Roster,
   In-Game What-If Equip & #pob=<id> Deep-Link Sharing. */
(function () {
  const ROSTER_KEY = "poe2-my-characters-v1";
  const MAX_ROSTER = 24;
  const POB_HASH_RE = /^#pob=([A-Za-z0-9_-]{3,64})$/;
  const POB_CODES_URL_RE = /(?:https?:\/\/)?(?:www\.)?pob\.codes\/b\/([A-Za-z0-9_-]{3,64})/i;
  const SHARE_URL_RE = /^https?:\/\/(?:www\.)?(?:pobb\.in|pob\.codes|maxroll\.gg\/poe2\/pob|poe\.ninja\/poe2\/pob|poe2db\.tw\/pob)/i;
  const NINJA_PROFILE_RE = /^https?:\/\/(?:www\.)?poe\.ninja\/poe2\/(?:profile\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/character\/[A-Za-z0-9_-]+|builds\/[A-Za-z0-9_-]+\/character\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+)\/?$/i;
  const POB2_NINJA_PROFILE_RE = /^pob2:\/\/poeninja\/profile\/code\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/?$/i;
  const NINJA_CHAR_RE = /^https?:\/\/(?:www\.)?poe\.ninja\/poe2\/builds/i;

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = v => (v == null || !Number.isFinite(+v)) ? "—" : Math.round(+v).toLocaleString("en-US");
  const pct = v => Number.isFinite(+v) ? `${+v >= 0 ? "+" : ""}${(+v).toFixed(1)}%` : "—";
  const arr = v => Array.isArray(v) ? v : [];
  const getState = () => (typeof window.POE2_APP_STATE === "function" && window.POE2_APP_STATE()) || window.POE2_STATE || null;
  const safeUrl = u => (typeof window.safeUrl === "function") ? window.safeUrl(u) : (typeof u === "string" && /^https?:\/\//i.test(u.trim()) ? u.trim() : "");

  const hydratedCache = new Map();
  const initialPobMatch = POB_HASH_RE.exec((typeof window !== "undefined" && window.location && window.location.hash) || "");
  let impState = { open: false, busy: false, status: "", kind: "", input: "", label: "", save: true, xmlName: "" };
  let rosterState = { open: false, renamingId: "" };
  let toastTid = null;

  function emitBoth(name, detail) {
    if (typeof CustomEvent !== "function") return;
    try { document.dispatchEvent(new CustomEvent(name, { detail })); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent(name, { detail })); } catch (e) {}
  }

  function readRoster() {
    try {
      const raw = JSON.parse(localStorage.getItem(ROSTER_KEY) || "[]");
      return Array.isArray(raw) ? raw.filter(r => r && r.id && r.pobCode) : [];
    } catch (e) { return []; }
  }

  function writeRoster(list) {
    const clean = arr(list).slice(0, MAX_ROSTER);
    try { localStorage.setItem(ROSTER_KEY, JSON.stringify(clean)); } catch (e) {}
    syncRosterBadge();
    return clean;
  }

  function syncRosterBadge() {
    const btn = document.getElementById("wbRosterBtn");
    if (!btn) return;
    const count = readRoster().length;
    btn.innerHTML = count > 0 ? `Characters <span class="wb-roster-badge">${count}</span>` : "Characters";
  }

  function showToast(html, opts) {
    const host = document.getElementById("wbToastHost");
    if (!host) return;
    const o = opts || {};
    if (toastTid) { clearTimeout(toastTid); toastTid = null; }
    const cls = o.kind === "err" ? " is-err" : (o.kind === "pos" ? " is-pos" : "");
    host.innerHTML = `<div class="wb-toast${cls}" role="status"><div>${html}</div>${o.actionsHtml ? `<div class="wb-toast-acts">${o.actionsHtml}</div>` : ""}</div>`;
    const ms = o.duration || 6500;
    if (ms > 0) toastTid = setTimeout(() => { if (host.firstChild) host.innerHTML = ""; }, ms);
    if (typeof o.onBind === "function") o.onBind(host);
  }

  async function copyClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return !!ok;
    } catch (e) { return false; }
  }

  function bytesToB64Url(bytes) {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000)
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_");
  }

  async function compressXmlToPobCode(xmlText) {
    const txt = String(xmlText || "").trim();
    if (!txt || !txt.includes("<")) throw new Error("Selected file is not valid PoB2 XML.");
    if (typeof CompressionStream === "undefined" || typeof Blob === "undefined")
      throw new Error("This browser does not support CompressionStream('deflate') for .xml import.");
    const bytes = new TextEncoder().encode(txt);
    const out = new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate")));
    const buf = new Uint8Array(await out.arrayBuffer());
    return bytesToB64Url(buf);
  }

  async function decompressPobCode(code) {
    if (window.POE2_POB && typeof window.POE2_POB.decompressPobCode === "function")
      return window.POE2_POB.decompressPobCode(code);
    return "";
  }

  function detectInputKind(raw) {
    const s = String(raw || "").trim();
    if (!s) return { kind: "empty", label: "" };
    if (POB_CODES_URL_RE.test(s)) return { kind: "pobcodes", id: POB_CODES_URL_RE.exec(s)[1], shareUrl: s.startsWith("http") ? s : "https://" + s, label: "pob.codes fast fetch" };
    if (NINJA_PROFILE_RE.test(s) || POB2_NINJA_PROFILE_RE.test(s)) return { kind: "url", shareUrl: s, label: "poe.ninja profile auto-detected" };
    if (NINJA_CHAR_RE.test(s)) return { kind: "ninja-char", shareUrl: s, label: "poe.ninja character page (paste PoB code)" };
    if (SHARE_URL_RE.test(s)) return { kind: "url", shareUrl: s, label: "Share URL auto-detected" };
    if (/^[A-Za-z0-9+/=_-]{40,}$/.test(s.replace(/\s+/g, ""))) return { kind: "code", pobCode: s.replace(/\s+/g, ""), label: "Raw PoB2 Export Code" };
    return { kind: "unknown", label: "Paste a share link or PoB2 code" };
  }

  function makeSlimRecord(row, pobCode, label, shareId) {
    const id = `ch_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    return {
      id,
      label: String(label || row.characterName || row.label || [row.ascendancy || row.className, row.mainSkill].filter(Boolean).join(" ") || "Imported Character").slice(0, 80),
      savedAt: Date.now(),
      className: row.className || "",
      ascendancy: row.ascendancy || "",
      level: Number(row.level) || 90,
      mainSkill: row.mainSkill || (arr(row.skillGroups)[0] || {}).name || "",
      fullDPS: Number(row.fullDPS) || 0,
      totalEHP: Number(row.totalEHP) || 0,
      pobCode: String(pobCode || row.pobCode || "").trim(),
      shareId: shareId || row.shareId || "",
    };
  }

  function upsertRosterRecord(rec) {
    if (!rec || !rec.pobCode) return null;
    const list = readRoster();
    const existing = list.find(x => x.pobCode === rec.pobCode && x.label === rec.label);
    const next = existing ? [Object.assign({}, existing, rec, { id: existing.id, savedAt: Date.now() }), ...list.filter(x => x.id !== existing.id)] : [rec, ...list];
    writeRoster(next);
    return existing ? next[0] : rec;
  }

  function hydrateRow(row, opts) {
    if (!row || typeof row !== "object") return false;
    const o = opts || {};
    const st = getState();
    const pobCode = String(o.pobCode || row.pobCode || "").trim();
    if (pobCode && !row.pobCode) row.pobCode = pobCode;
    if (o.label && (o.forceLabel || !row.characterName)) row.characterName = o.label;
    if (row.isImported == null) row.isImported = true;
    if (!Array.isArray(row.items)) row.items = [];
    for (const extra of [...arr(row.flasks), ...arr(row.charms)]) {
      if (extra && extra.slot && !row.items.some(x => x && x.slot === extra.slot)) row.items.push(extra);
    }
    if (!Array.isArray(row.skillGroups)) row.skillGroups = [];
    if (!Array.isArray(row.jewels)) row.jewels = [];
    if (o.calcsBreakdown && !row.calcsBreakdown) row.calcsBreakdown = o.calcsBreakdown;
    if (o.activeConfig && !row.activeConfig) row.activeConfig = o.activeConfig;
    const resp = { ok: true, isImported: true, mode: "imported", results: [row], excluded: [], failures: [], notes: [], input: {
      cls: row.className || "", asc: row.ascendancy || "", main: row.mainSkill || (arr(row.skillGroups)[0] || {}).name || "", level: row.level || 90,
    } };
    if (st) {
      st.topItems = Array.isArray(row.items) ? row.items : [];
      st.topGroups = Array.isArray(row.skillGroups) ? row.skillGroups : [];
      st.topJewels = Array.isArray(row.jewels) ? row.jewels : [];
      st.topSpirit = row.spirit || null;
      st.topSkillDPS = row.skillDPS || null;
      st.topGearSet = row.gearSet || null;
      st.emptySlots = row.emptySlots || null;
      st.synergyRows = [row];
      st.resultResp = resp;
      st.selectedIndex = 0;
      st.selectedRow = row;
      if (row.level) st.level = Number(row.level) || st.level;
      st.sel = Object.assign({}, st.sel || {}, {
        class: row.className || "",
        ascendancy: row.ascendancy || "",
        main: row.mainSkill || "",
      });
    }
    if (pobCode) hydratedCache.set(pobCode, { row, pobCode, inspector: o.inspector || null, calcsBreakdown: o.calcsBreakdown || row.calcsBreakdown || null, activeConfig: o.activeConfig || row.activeConfig || null });
    if (window.POE2_LAB && typeof window.POE2_LAB.setExternalBuild === "function") {
      window.POE2_LAB.setExternalBuild({ pobCode, row, label: o.label || row.characterName || row.label, inspector: o.inspector || null, calcsBreakdown: o.calcsBreakdown || row.calcsBreakdown || null, activeConfig: o.activeConfig || row.activeConfig || null });
    }
    let sheetRendered = false;
    try {
      if (typeof renderDoll === "function") renderDoll();
      if (typeof renderStats === "function") renderStats();
      if (typeof renderSkills === "function") renderSkills();
      if (typeof renderTree === "function") renderTree();
      if (typeof renderResultSheet === "function") { renderResultSheet(); sheetRendered = true; }
    } catch (e) {}
    if (!sheetRendered) emitBoth("poe2:result-change", { row, resp, index: 0, imported: true });
    else if (typeof CustomEvent === "function") {
      try { window.dispatchEvent(new CustomEvent("poe2:result-change", { detail: { row, resp, index: 0, imported: true } })); } catch (e) {}
    }
    if (row.calcsBreakdown || o.calcsBreakdown || o.activeConfig) {
      const cb = o.calcsBreakdown || row.calcsBreakdown || null;
      emitBoth("poe2:config-eval", {
        ok: true,
        summary: { fullDPS: row.fullDPS, totalEHP: row.totalEHP, life: row.life || (row.defence && row.defence.life), energyShield: row.energyShield || (row.defence && row.defence.energyShield), mana: row.mana || (row.defence && row.defence.mana) },
        inspector: o.inspector || null,
        calcsBreakdown: cb,
        activeConfig: o.activeConfig || row.activeConfig || null,
      });
    }
    if (!o.keepTab && window.POE2_SHELL && typeof window.POE2_SHELL.showView === "function") window.POE2_SHELL.showView("overview", true);
    if (window.POE2_WORKBENCH && typeof window.POE2_WORKBENCH.sync === "function") window.POE2_WORKBENCH.sync();
    return true;
  }

  async function fetchPobCodesRaw(id) {
    try {
      const res = await fetch(`https://api.pob.codes/${encodeURIComponent(id)}/raw`);
      if (!res.ok) return "";
      const txt = (await res.text()).trim();
      return /^[A-Za-z0-9+/=_-]{40,}$/.test(txt) ? txt : "";
    } catch (e) { return ""; }
  }

  async function resolveAndInspect(inputText, label, opts) {
    const o = opts || {};
    const customLabel = String(label || "").trim();
    const passLabel = customLabel || undefined;
    const forceLabel = o.forceLabel !== false;
    const info = detectInputKind(inputText);
    const api = window.POE2_API;
    if (!api || typeof api.inspectPobBuild !== "function") throw new Error("POE2_API.inspectPobBuild is unavailable.");
    if (info.kind === "empty") throw new Error("Paste a PoB2 share link, export code, or drop an .xml file.");
    if (info.kind === "ninja-char") throw new Error("poe.ninja character pages require GGG OAuth — click 'Copy PoB Code' on poe.ninja and paste the code here.");
    let payload = {};
    if (info.kind === "pobcodes") {
      const raw = await fetchPobCodesRaw(info.id);
      payload = raw ? { pobCode: raw, label: passLabel } : { shareUrl: info.shareUrl, label: passLabel };
    } else if (info.kind === "url") {
      payload = { shareUrl: info.shareUrl, label: passLabel };
    } else if (info.kind === "code") {
      payload = { pobCode: info.pobCode, label: passLabel };
    } else {
      throw new Error("Unrecognized input. Paste a pobb.in / pob.codes / Maxroll link or raw PoB2 code.");
    }
    const res = await api.inspectPobBuild(payload);
    if (!res || !res.row) throw new Error("Backend returned no build row for this PoB2 input.");
    if (customLabel && forceLabel) res.row.characterName = customLabel;
    const pobCode = String(res.pobCode || payload.pobCode || res.row.pobCode || "").trim();
    hydrateRow(res.row, { pobCode, label: passLabel, forceLabel, inspector: res.inspector, calcsBreakdown: res.calcsBreakdown, activeConfig: res.activeConfig, keepTab: o.keepTab });
    if (o.save !== false && pobCode) upsertRosterRecord(makeSlimRecord(res.row, pobCode, (forceLabel && customLabel) ? customLabel : (res.row.characterName || customLabel), info.kind === "pobcodes" ? info.id : ""));
    return res;
  }

  async function importBuild(opts) {
    const o = opts || {};
    const raw = o.input != null ? o.input : impState.input;
    const lblEl = document.getElementById("wbImportLabel");
    const customLabel = String(o.label != null ? o.label : ((lblEl ? lblEl.value : impState.label) || "")).trim();
    const save = o.save != null ? o.save : impState.save;
    impState.label = customLabel;
    if (impState.busy) return null;
    impState.busy = true; impState.kind = "busy"; impState.status = "Inspecting build with PoB2 engine…";
    renderImportModal();
    try {
      const res = await resolveAndInspect(raw, customLabel, { save, forceLabel: true });
      impState.kind = "ok"; impState.status = `Imported ${res.row.characterName || res.row.ascendancy || "build"}!`;
      closeImport();
      showToast(`Imported <b>${esc(res.row.characterName || res.row.ascendancy || customLabel || "Build")}</b> · ${num(res.row.fullDPS)} DPS · ${num(res.row.totalEHP)} EHP`, { kind: "pos" });
      return res;
    } catch (e) {
      impState.kind = "error"; impState.status = (e && e.message) || String(e);
      renderImportModal();
      return null;
    } finally {
      impState.busy = false;
    }
  }

  function renderImportModal() {
    const modal = document.getElementById("wbImportModal");
    if (!modal) return;
    if (!impState.open) { modal.hidden = true; modal.innerHTML = ""; return; }
    const det = detectInputKind(impState.input);
    modal.hidden = false;
    modal.innerHTML = `<div class="wb-imp-dialog" role="dialog" aria-modal="true" aria-label="Import PoB2 Build">
      <div class="wb-imp-head"><h2 class="wb-imp-title">Import Build <span class="wb-imp-pill">Universal · 9-Tab Hydrator</span></h2><button type="button" class="wb-imp-close" data-imp-close aria-label="Close">×</button></div>
      <div class="wb-imp-body">
        <div class="wb-imp-field">
          <label class="wb-imp-label" for="wbImportInput"><span>Share Link or Raw PoB2 Export Code</span><span class="wb-imp-kind" id="wbImportKind">${esc(det.label)}</span></label>
          <textarea id="wbImportInput" class="wb-imp-textarea" placeholder="Paste https://poe.ninja/poe2/profile/.../character/..., pobb.in, pob.codes, Maxroll link, or raw eNrt... PoB2 code">${esc(impState.input)}</textarea>
          <p class="wb-imp-hint">Paste a poe.ninja character profile URL directly, any pobb.in / pob.codes / Maxroll / poe2db link, or a raw PoB2 export code.</p>
        </div>
        <div class="wb-imp-sources-row">
          <label class="wb-imp-dropzone" id="wbImportDropzone" tabindex="0"><input type="file" id="wbImportXmlFile" accept=".xml" hidden><strong>${impState.xmlName ? esc(impState.xmlName) : "Drop .xml Build File"}</strong><span>Documents/Path of Building (PoE2)/Builds/*.xml</span></label>
          <div class="wb-imp-quick-equip-card"><div><strong>In-Game Item Check (Ctrl+C)</strong><p>Already loaded a build? Jump straight to Check Item &amp; What-If Equip to test upgrades from game chat or trade.</p></div><button type="button" id="wbImportJumpEquip">Equip In-Game Item &rarr;</button></div>
        </div>
        <div class="wb-imp-meta-row">
          <div class="wb-imp-field"><label class="wb-imp-label" for="wbImportLabel"><span>Character Label (optional)</span></label><input type="text" id="wbImportLabel" class="wb-imp-input" placeholder="e.g. My Stormweaver Lv.92 (v1)" value="${esc(impState.label)}"></div>
          <label class="wb-imp-check"><input type="checkbox" id="wbImportSaveChk"${impState.save ? " checked" : ""}> Save to My Characters Roster</label>
        </div>
        ${impState.status ? `<div class="wb-imp-status ${impState.kind === "error" ? "is-error" : (impState.kind === "ok" ? "is-ok" : "is-busy")}" role="status">${esc(impState.status)}</div>` : ""}
      </div>
      <div class="wb-imp-foot"><div class="wb-imp-foot-group"><span class="wb-imp-hint">Shortcut: <kbd>Ctrl+I</kbd> · <kbd>Esc</kbd> to close</span></div><div class="wb-imp-foot-group"><button type="button" data-imp-close>Cancel</button><button type="button" class="wb-btn-primary" id="wbImportSubmit"${impState.busy ? " disabled" : ""}>${impState.busy ? "Importing…" : "Import &amp; Hydrate 9 Tabs"}</button></div></div>
    </div>`;
    bindImportModal(modal);
  }

  async function handleXmlFile(file) {
    if (!file) return;
    impState.busy = true; impState.kind = "busy"; impState.status = `Compressing ${file.name}…`; impState.xmlName = file.name;
    renderImportModal();
    try {
      const txt = await file.text();
      const code = await compressXmlToPobCode(txt);
      impState.input = code;
      if (!impState.label) impState.label = file.name.replace(/\.xml$/i, "");
      impState.busy = false; impState.kind = "ok"; impState.status = `Loaded ${file.name} (${code.length.toLocaleString()} chars) — importing…`;
      await importBuild({ input: code, label: impState.label, save: impState.save });
    } catch (e) {
      impState.busy = false; impState.kind = "error"; impState.status = (e && e.message) || String(e);
      renderImportModal();
    }
  }

  function bindImportModal(modal) {
    const q = s => modal.querySelector(s);
    const inp = q("#wbImportInput"), lbl = q("#wbImportLabel"), chk = q("#wbImportSaveChk"), kindEl = q("#wbImportKind");
    const dz = q("#wbImportDropzone"), fIn = q("#wbImportXmlFile"), sub = q("#wbImportSubmit"), jmp = q("#wbImportJumpEquip");
    if (inp) { inp.focus(); inp.oninput = () => { impState.input = inp.value; if (kindEl) kindEl.textContent = detectInputKind(inp.value).label; }; }
    if (lbl) lbl.oninput = () => { impState.label = lbl.value; };
    if (chk) chk.onchange = () => { impState.save = !!chk.checked; };
    if (fIn) fIn.onchange = () => { if (fIn.files && fIn.files[0]) handleXmlFile(fIn.files[0]); };
    if (dz) {
      dz.ondragover = e => { e.preventDefault(); dz.classList.add("is-drag"); };
      dz.ondragleave = () => dz.classList.remove("is-drag");
      dz.ondrop = e => { e.preventDefault(); dz.classList.remove("is-drag"); const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) handleXmlFile(f); };
    }
    if (sub) sub.onclick = () => importBuild();
    if (jmp) jmp.onclick = () => {
      closeImport();
      if (window.POE2_WORKBENCH && window.POE2_WORKBENCH.setRailTab) window.POE2_WORKBENCH.setRailTab("check", true);
      setTimeout(() => { const tx = document.getElementById("wbQuickCheckText"); if (tx) tx.focus(); }, 60);
    };
  }

  function openImport() { impState.open = true; impState.status = ""; impState.kind = ""; renderImportModal(); }
  function closeImport() { impState.open = false; impState.busy = false; renderImportModal(); }

  function renderRosterModal() {
    const modal = document.getElementById("wbRosterModal");
    if (!modal) return;
    if (!rosterState.open) { modal.hidden = true; modal.innerHTML = ""; return; }
    const list = readRoster();
    const st = getState();
    const curCode = (st && st.selectedRow && st.selectedRow.pobCode) || "";
    modal.hidden = false;
    modal.innerHTML = `<div class="wb-imp-dialog is-wide" role="dialog" aria-modal="true" aria-label="My Characters Roster">
      <div class="wb-imp-head"><h2 class="wb-imp-title">My Characters <span class="wb-imp-pill">${list.length} / ${MAX_ROSTER} Saved</span></h2><button type="button" class="wb-imp-close" data-roster-close aria-label="Close">×</button></div>
      <div class="wb-imp-body"><div class="wb-roster-list">
        ${list.length ? list.map(ch => {
          const active = curCode && ch.pobCode === curCode;
          if (rosterState.renamingId === ch.id)
            return `<div class="wb-roster-row is-active"><div class="wb-roster-rename-row"><input type="text" id="wbRosterRenameIn" value="${esc(ch.label)}"><button type="button" class="wb-btn-primary" data-roster-save-name="${esc(ch.id)}">Save</button><button type="button" data-roster-cancel-name="1">Cancel</button></div></div>`;
          const when = ch.savedAt ? new Date(ch.savedAt).toLocaleDateString() : "";
          return `<div class="wb-roster-row${active ? " is-active" : ""}"><div class="wb-roster-info"><div class="wb-roster-name">${esc(ch.label)}</div><div class="wb-roster-sub">Lv.${esc(ch.level || 90)} ${esc(ch.ascendancy || ch.className || "")}${ch.mainSkill ? " · " + esc(ch.mainSkill) : ""} · ${num(ch.fullDPS)} DPS · ${num(ch.totalEHP)} EHP${when ? " · " + esc(when) : ""}</div></div><div class="wb-roster-acts"><button type="button" class="wb-btn-primary" data-roster-load="${esc(ch.id)}">Load</button><button type="button" data-roster-cmp="${esc(ch.id)}">Compare vs Active</button><button type="button" data-roster-rename="${esc(ch.id)}">Rename</button><button type="button" class="is-danger" data-roster-del="${esc(ch.id)}">Delete</button></div></div>`;
        }).join("") : `<div class="wb-roster-empty">No characters saved yet. Import a build or save the current active character as a snapshot.</div>`}
      </div></div>
      <div class="wb-imp-foot"><div class="wb-imp-foot-group"><button type="button" class="wb-btn-primary" data-roster-save-cur="1">+ Save Current Build as Snapshot</button></div><div class="wb-imp-foot-group"><button type="button" data-roster-export="1">Export Roster (.json)</button><label class="wb-imp-check" style="margin:0"><button type="button" data-roster-import-btn="1">Import Roster (.json)</button><input type="file" id="wbRosterImportFile" accept=".json" hidden></label></div></div>
    </div>`;
    const rIn = modal.querySelector("#wbRosterRenameIn");
    if (rIn) rIn.focus();
    const rf = modal.querySelector("#wbRosterImportFile");
    if (rf) rf.onchange = async () => {
      const f = rf.files && rf.files[0]; if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        if (!Array.isArray(parsed)) throw new Error("Roster JSON must be an array.");
        const merged = [...parsed.filter(x => x && x.id && x.pobCode), ...readRoster()];
        const dedup = []; const seen = new Set();
        for (const item of merged) { if (!seen.has(item.id)) { seen.add(item.id); dedup.push(item); } }
        writeRoster(dedup); renderRosterModal();
        showToast(`Imported roster (${dedup.length} total characters).`, { kind: "pos" });
      } catch (e) { showToast(`Roster import failed: ${esc((e && e.message) || e)}`, { kind: "err" }); }
    };
  }

  function openRoster() { rosterState.open = true; rosterState.renamingId = ""; renderRosterModal(); }
  function closeRoster() { rosterState.open = false; rosterState.renamingId = ""; renderRosterModal(); }

  async function loadRosterEntry(id) {
    const ch = readRoster().find(x => x.id === id);
    if (!ch) return;
    closeRoster();
    const cached = hydratedCache.get(ch.pobCode);
    if (cached && cached.row) {
      hydrateRow(cached.row, { pobCode: ch.pobCode, label: ch.label, forceLabel: true, inspector: cached.inspector, calcsBreakdown: cached.calcsBreakdown, activeConfig: cached.activeConfig });
      showToast(`Loaded <b>${esc(ch.label)}</b> (cached · 0ms).`, { kind: "pos", duration: 3200 });
      return;
    }
    showToast(`Hydrating <b>${esc(ch.label)}</b>…`, { duration: 15000 });
    try {
      await resolveAndInspect(ch.pobCode, ch.label, { save: false, forceLabel: true });
      showToast(`Loaded <b>${esc(ch.label)}</b> across all 9 tabs.`, { kind: "pos" });
    } catch (e) { showToast(`Failed to load ${esc(ch.label)}: ${esc((e && e.message) || e)}`, { kind: "err" }); }
  }

  function saveCurrentSnapshot(customLabel) {
    const st = getState();
    const row = st && st.selectedRow;
    const lab = window.POE2_LAB && window.POE2_LAB.getState ? window.POE2_LAB.getState() : null;
    const pobCode = (row && row.pobCode) || (lab && lab.pobCode) || "";
    if (!row || !pobCode) {
      showToast("Import a build or run an item swap first so a PoB2 code is available to snapshot.", { kind: "err" });
      return null;
    }
    const baseName = customLabel || row.characterName || [row.ascendancy || row.className, row.mainSkill || (arr(row.skillGroups)[0] || {}).name].filter(Boolean).join(" ") || "Snapshot";
    const count = readRoster().filter(x => x.label && x.label.startsWith(baseName)).length;
    const lbl = customLabel || (count ? `${baseName} (v${count + 1})` : baseName);
    const rec = upsertRosterRecord(makeSlimRecord(row, pobCode, lbl));
    if (rosterState.open) renderRosterModal();
    showToast(`Saved snapshot <b>${esc(rec.label)}</b> to My Characters.`, { kind: "pos" });
    return rec;
  }

  async function shareActiveBuild() {
    const st = getState();
    const row = st && st.selectedRow;
    const lab = window.POE2_LAB && window.POE2_LAB.getState ? window.POE2_LAB.getState() : null;
    const pobCode = (row && row.pobCode) || (lab && lab.pobCode) || "";
    const calcRequest = (row && row.calcRequest) || (lab && lab.calcRequest) || null;
    if (!pobCode && !calcRequest) { showToast("Load or generate a build before sharing.", { kind: "err" }); return null; }
    const base = window.POE2_API && window.POE2_API.resolveEndpoint ? window.POE2_API.resolveEndpoint() : ((window.POE2_CALC || {}).endpoint || "");
    if (!base) { showToast("Calc service endpoint is not configured.", { kind: "err" }); return null; }
    const name = (row && (row.characterName || row.label)) || "POE2 Build";
    const body = pobCode ? { pobCode, name } : { calcRequest, name };
    showToast("Uploading build to pob.codes for #pob link…", { duration: 15000 });
    try {
      const headers = typeof window.POE2JsonHeaders === "function" ? window.POE2JsonHeaders() : { "Content-Type": "application/json" };
      const res = await fetch(`${base.replace(/\/+$/, "")}/public/pob-open`, { method: "POST", headers, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      const id = data && (data.id || data.pobCodesId);
      if (!res.ok || !id) throw new Error((data && (data.error || data.message)) || `HTTP ${res.status}`);
      const wbUrl = `${location.origin}${location.pathname}#pob=${id}`;
      const pcUrl = safeUrl(data.url) || `https://pob.codes/b/${id}`;
      const copied = await copyClipboard(wbUrl);
      showToast(`<b>${copied ? "Copied Workbench Link!" : "Share Link Ready"}</b><div class="wb-toast-link">${esc(wbUrl)}</div><div class="wb-toast-link">pob.codes: <a href="${esc(pcUrl)}" target="_blank" rel="noopener">${esc(pcUrl)}</a></div>`, { kind: "pos", duration: 9000 });
      return { id, wbUrl, pcUrl };
    } catch (e) { showToast(`Share failed: ${esc((e && e.message) || e)}`, { kind: "err" }); return null; }
  }

  async function equipQuickCheckItem() {
    const txtEl = document.getElementById("wbQuickCheckText");
    const slotEl = document.getElementById("wbQuickCheckSlot");
    const btn = document.getElementById("wbQuickEquipBtn");
    const itemText = txtEl ? txtEl.value.trim() : "";
    if (!itemText) { showToast("Paste in-game item text (Ctrl+V) in Check Item first.", { kind: "err" }); return null; }
    const st = getState();
    const row = st && st.selectedRow;
    const lab = window.POE2_LAB && window.POE2_LAB.getState ? window.POE2_LAB.getState() : null;
    const pobCode = (row && row.pobCode) || (lab && lab.pobCode) || "";
    const calcRequest = (row && row.calcRequest) || (lab && lab.calcRequest) || null;
    if (!pobCode && !calcRequest) { showToast("Import or generate a build before equipping items.", { kind: "err" }); return null; }
    if (!window.POE2_API || typeof window.POE2_API.swapPobItem !== "function") { showToast("swapPobItem API unavailable.", { kind: "err" }); return null; }
    if (btn) { btn.disabled = true; btn.textContent = "Equipping…"; }
    try {
      const prevName = (row && row.characterName) ? String(row.characterName).trim() : "";
      const slot = (slotEl && slotEl.value) || "Auto-Detect";
      const payload = Object.assign({ itemText, slot }, pobCode ? { pobCode } : { calcRequest });
      const res = await window.POE2_API.swapPobItem(payload);
      if (!res || !res.row) throw new Error("Calc returned no updated build row.");
      if (prevName) res.row.characterName = prevName;
      hydrateRow(res.row, { pobCode: res.pobCode || pobCode, label: prevName || undefined, forceLabel: !!prevName, inspector: res.inspector, calcsBreakdown: res.calcsBreakdown, activeConfig: res.activeConfig, keepTab: true });
      const d = res.delta || {};
      const msg = `Equipped on <b>${esc(res.slot || slot)}</b>: ${pct(d.fullDPSPct)} DPS · ${pct(d.totalEHPPct)} EHP — Save as Snapshot?`;
      showToast(msg, {
        kind: (Number(d.fullDPSPct) >= 0) ? "pos" : "",
        duration: 10000,
        actionsHtml: `<button type="button" class="wb-btn-primary" id="wbToastSaveSnap">Save Snapshot</button>`,
        onBind: host => { const sb = host.querySelector("#wbToastSaveSnap"); if (sb) sb.onclick = () => saveCurrentSnapshot(); },
      });
      return res;
    } catch (e) {
      showToast(`Equip failed: ${esc((e && e.message) || e)}`, { kind: "err" });
      return null;
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "Equip on Character (What-If)"; }
    }
  }

  function exportRosterJson() {
    const data = JSON.stringify(readRoster(), null, 2);
    const url = URL.createObjectURL(new Blob([data], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = "poe2-my-characters.json"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function wire() {
    syncRosterBadge();
    document.addEventListener("click", e => {
      const t = e.target && e.target.closest ? e.target : null;
      if (!t) return;
      if (t.closest("#wbImportBtn")) { openImport(); return; }
      if (t.closest("#wbRosterBtn")) { openRoster(); return; }
      if (t.closest("#wbSharePobBtn")) { shareActiveBuild(); return; }
      if (t.closest("#wbQuickEquipBtn")) { equipQuickCheckItem(); return; }
      if (t.closest("[data-imp-close]") || e.target.id === "wbImportModal") { closeImport(); return; }
      if (t.closest("[data-roster-close]") || e.target.id === "wbRosterModal") { closeRoster(); return; }
      const loadBtn = t.closest("[data-roster-load]");
      if (loadBtn) { loadRosterEntry(loadBtn.dataset.rosterLoad); return; }
      const cmpBtn = t.closest("[data-roster-cmp]");
      if (cmpBtn) {
        const ch = readRoster().find(x => x.id === cmpBtn.dataset.rosterCmp);
        if (ch && typeof window.POE2_COMPARE_SET_B === "function") {
          closeRoster();
          window.POE2_COMPARE_SET_B(ch.pobCode, ch.label).catch(err => showToast(`Compare failed: ${esc((err && err.message) || err)}`, { kind: "err" }));
        }
        return;
      }
      const renBtn = t.closest("[data-roster-rename]");
      if (renBtn) { rosterState.renamingId = renBtn.dataset.rosterRename; renderRosterModal(); return; }
      if (t.closest("[data-roster-cancel-name]")) { rosterState.renamingId = ""; renderRosterModal(); return; }
      const saveNm = t.closest("[data-roster-save-name]");
      if (saveNm) {
        const inp = document.getElementById("wbRosterRenameIn");
        const val = inp ? inp.value.trim() : "";
        if (val) writeRoster(readRoster().map(x => x.id === saveNm.dataset.rosterSaveName ? Object.assign({}, x, { label: val.slice(0, 80) }) : x));
        rosterState.renamingId = ""; renderRosterModal(); return;
      }
      const delBtn = t.closest("[data-roster-del]");
      if (delBtn) { writeRoster(readRoster().filter(x => x.id !== delBtn.dataset.rosterDel)); renderRosterModal(); return; }
      if (t.closest("[data-roster-save-cur]")) { saveCurrentSnapshot(); return; }
      if (t.closest("[data-roster-export]")) { exportRosterJson(); return; }
      if (t.closest("[data-roster-import-btn]")) { const fi = document.getElementById("wbRosterImportFile"); if (fi) fi.click(); }
    });
    document.addEventListener("keydown", e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "i") {
        e.preventDefault();
        if (impState.open) closeImport(); else openImport();
        return;
      }
      if (e.key === "Escape") {
        if (impState.open) { e.preventDefault(); closeImport(); }
        else if (rosterState.open) { e.preventDefault(); closeRoster(); }
      }
    });
    const m = initialPobMatch || POB_HASH_RE.exec(window.location.hash || "");
    if (m) {
      const id = m[1];
      showToast(`Loading shared build #pob=${esc(id)}…`, { duration: 15000 });
      resolveAndInspect(`https://pob.codes/b/${id}`, `Shared #pob=${id}`, { save: false, forceLabel: false })
        .then(res => showToast(`Loaded shared build <b>${esc(res.row.characterName || res.row.ascendancy || id)}</b>.`, { kind: "pos" }))
        .catch(err => showToast(`Could not load #pob=${esc(id)}: ${esc((err && err.message) || err)}`, { kind: "err" }));
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire);
  else wire();

  function updateRosterPob(prevCode, nextCode, row) {
    if (!prevCode || !nextCode) return false;
    const list = readRoster();
    let changed = false;
    const next = list.map(x => {
      if (x.pobCode !== prevCode) return x;
      changed = true;
      return Object.assign({}, x, { pobCode: nextCode, fullDPS: row && Number(row.fullDPS) || x.fullDPS, totalEHP: row && Number(row.totalEHP) || x.totalEHP, savedAt: Date.now() });
    });
    if (changed) writeRoster(next);
    return changed;
  }

  window.POE2_IMPORTER = {
    openImport, closeImport, openRoster, closeRoster, importBuild, hydrateRow,
    saveCurrentSnapshot, loadRosterEntry, getRoster: readRoster, updateRosterPob, shareActiveBuild,
    equipQuickCheckItem, decompressPobCode, compressXmlToPobCode, detectInputKind,
  };
})();
