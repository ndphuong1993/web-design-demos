"use strict";
/* Share link: selections + selected-row snapshot in the URL hash
   (#s=g.<base64url gzip> or #s=p.<base64url plain JSON>).
   Nothing is uploaded anywhere; the whole snapshot rides the
   link. On load a shared hash takes precedence over the saved
   session for display, is labelled a snapshot (regenerate for
   current numbers), never auto-generates, and does NOT overwrite
   the recipient's saved session unless they choose
   "Use as my session" (or Generate from it themselves).
   Hash cap 12000 chars: heavy fields are trimmed in stages
   (calcRequest first — recipient then gets the honest
   "Generate again to enable PoB export"), pins are never
   trimmed; still over cap = no link, honest message. */
(function () {
  const MAX_HASH = 12000;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const isHttpUrl = u => typeof u === "string" && /^https?:\/\//i.test(u.trim());
  function sanitizeRowUrls(row) {
    if (!row || typeof row !== "object") return;
    const clean = it => {
      if (!it || typeof it !== "object") return;
      if ("tradeUrl" in it && !isHttpUrl(it.tradeUrl)) delete it.tradeUrl;
      if (it.listing && typeof it.listing === "object"
          && "tradeUrl" in it.listing && !isHttpUrl(it.listing.tradeUrl))
        delete it.listing.tradeUrl;
      if (it.market && typeof it.market === "object"
          && "tradeUrl" in it.market && !isHttpUrl(it.market.tradeUrl))
        delete it.market.tradeUrl;
    };
    if (Array.isArray(row.items)) row.items.forEach(clean);
    if (Array.isArray(row.jewels)) row.jewels.forEach(clean);
  }
  const clone = x => JSON.parse(JSON.stringify(x == null ? null : x));
  /* Shared Vietnam date/time formatter (datetime.js SSOT). */
  function formatVietnamDateTime(epochMs) {
    const D = typeof window !== "undefined" && window.POE2_DATETIME
      ? window.POE2_DATETIME : require("./datetime.js");
    return D.formatVietnamDateTime(epochMs);
  }

  function selectionsOf(state) {
    return clone({
      league: state.league, level: state.level,
      presetId: state.presetId, sel: state.sel, mode: state.mode,
      sockets: state.sockets, supports: state.supports,
      pinnedItems: state.pinnedItems || {},
      pinnedMeta: state.pinnedMeta || {},
      pinSlot: state.pinSlot, slot: state.slot, sort: state.sort,
      buildMode: state.buildMode || "market",
      budgetCaps: state.budgetCaps || { totalDivine: null,
        perSlotEnabled: false, perSlot: {}, perSlotSelected: [] },
      weaponSetView: state.weaponSetView,
      treeSetView: state.treeSetView,
    });
  }
  function buildPayload(state, row, resp, generatedAt) {
    return {
      v: 1, mode: (resp && resp.mode) || state.buildMode || "market",
      market: clone(resp && resp.market || null),
      selections: selectionsOf(state),
      row: clone(row),
      input: clone(resp && resp.input || null),
      notes: clone(resp && resp.notes || []),
      generatedAt: generatedAt || Date.now(),
    };
  }
  /* Trim stages, applied in order until the hash fits. Items,
     skill groups, stats and tree ids always stay. */
  const TRIMS = [
    ["calcRequest", p => { delete p.row.calcRequest; }],
    ["howToPlay", p => { delete p.row.howToPlay; }],
    ["notes", p => { p.notes = []; }],
    ["marketPools", p => { if (p.market) delete p.market.pools; }],
    ["modDetails", p => (p.row.items || []).forEach(i => {
      delete i.modDetails; delete i.modGroups; })],
    ["tradeLinks", p => (p.row.items || []).forEach(i => {
      delete i.tradeUrl; delete i.tradeLabel;
      delete i.targetLabel; delete i.modNote; })],
    ["synergyMechanic", p => {
      if (p.row.synergySet) delete p.row.synergySet.mechanic;
      delete p.row.damageTypes; }],
  ];
  function b64urlEncode(bytes) {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000)
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    const b64 = typeof btoa !== "undefined" ? btoa(bin)
      : Buffer.from(bytes).toString("base64");
    return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64urlDecode(text) {
    if (!/^[A-Za-z0-9_-]+$/.test(text))
      throw new Error("shared link data is corrupt (bad encoding)");
    const b64 = text.replace(/-/g, "+").replace(/_/g, "/")
      + "=".repeat((4 - text.length % 4) % 4);
    if (typeof atob !== "undefined") {
      const bin = atob(b64);
      return Uint8Array.from(bin, c => c.charCodeAt(0));
    }
    return new Uint8Array(Buffer.from(b64, "base64"));
  }
  async function pipeBytes(bytes, stream) {
    const out = new Response(
      new Blob([bytes]).stream().pipeThrough(stream));
    return new Uint8Array(await out.arrayBuffer());
  }
  async function encodePayload(payload, opts) {
    const json = new TextEncoder().encode(JSON.stringify(payload));
    const canGzip = typeof CompressionStream !== "undefined"
      && typeof Blob !== "undefined" && Blob.prototype.stream;
    if (canGzip && !(opts && opts.forcePlain)) {
      const gz = await pipeBytes(json, new CompressionStream("gzip"));
      return "#s=g." + b64urlEncode(gz);
    }
    return "#s=p." + b64urlEncode(json);
  }
  async function decodeHash(hash) {
    const m = /^#s=([gp])\.([A-Za-z0-9_-]+)$/.exec(String(hash || ""));
    if (!m) {
      if (/^#s=/.test(String(hash || "")))
        throw new Error("shared link data is corrupt (bad format)");
      return null;
    }
    let bytes = b64urlDecode(m[2]);
    if (m[1] === "g") {
      if (typeof DecompressionStream === "undefined")
        throw new Error("this browser cannot decompress the shared "
          + "link (no DecompressionStream) — try a current browser");
      try {
        bytes = await pipeBytes(bytes, new DecompressionStream("gzip"));
      } catch (e) {
        throw new Error("shared link data is corrupt (gunzip failed)");
      }
    }
    let payload;
    try { payload = JSON.parse(new TextDecoder().decode(bytes)); }
    catch (e) {
      throw new Error("shared link data is corrupt (bad JSON)");
    }
    if (!payload || payload.v !== 1
        || !payload.selections || typeof payload.selections !== "object"
        || !payload.row || typeof payload.row !== "object")
      throw new Error("shared link data is corrupt (bad snapshot)");
    sanitizeRowUrls(payload.row);
    return payload;
  }
  /* Build the share URL, trimming heavy fields until it fits.
     Over cap after all trims: {tooLarge:true, url:null, length}
     — caller shows the honest message, copies nothing. */
  async function makeShareLink(state, row, resp, baseUrl, generatedAt) {
    const payload = buildPayload(state, row, resp, generatedAt);
    const trimmed = [];
    let hash = await encodePayload(payload);
    for (const [name, apply] of TRIMS) {
      if (hash.length <= MAX_HASH) break;
      apply(payload); trimmed.push(name);
      hash = await encodePayload(payload);
    }
    if (hash.length > MAX_HASH)
      return { tooLarge: true, url: null, length: hash.length,
               trimmed, max: MAX_HASH };
    const base = String(baseUrl || "").split("#")[0];
    return { tooLarge: false, url: base + hash,
             length: hash.length, trimmed, max: MAX_HASH };
  }

  /* ---- Browser layer ---- */
  function wire(root, ctx) {
    if (!root) return;
    const btn = root.querySelector("[data-share-copy]");
    if (!btn) return;
    const host = root.querySelector(".build-actions");
    btn.onclick = async () => {
      const setStatus = host && host.__poe2SetStatus
        ? host.__poe2SetStatus : () => {};
      const busy = host && host.__poe2Busy ? host.__poe2Busy : () => {};
      busy(true);
      try {
        const link = await makeShareLink(ctx.getState(), ctx.getRow(),
          ctx.getResp(), window.location.href, ctx.generatedAt());
        if (link.tooLarge) {
          setStatus("Share link would be " + link.length
            + " characters (cap " + link.max + ") even after "
            + "trimming heavy fields — nothing copied. Large "
            + "pinned item texts are the usual cause; unpin or "
            + "shorten them to share.", true);
          return;
        }
        await host.__poe2CopyText(link.url,
          "Share link copied (" + link.length + " chars"
          + (link.trimmed.length
            ? "; trimmed " + link.trimmed.join(", ")
              + " to fit — recipient regenerates for PoB export"
            : "") + "). It carries the full snapshot; nothing "
          + "was uploaded.");
      } catch (e) {
        setStatus("Share link failed: " + esc(e && e.message || e), true);
      } finally { busy(false); }
    };
  }

  /* Apply a decoded shared snapshot over the restored session.
     Uses session validation so tampered selections/pins degrade
     per-field exactly like a stored session. */
  function applyShared(payload) {
    const S = window.POE2_SESSION;
    const d = window.POE2_DATA || {};
    const raw = Object.assign({ version: 1,
      theme: document.documentElement.dataset.theme },
      payload.selections);
    const v = S && S.validateSession(raw,
      { classes: d.classes || [], skills: d.skills || [],
        supports: d.supports || [] });
    if (!v) throw new Error("shared selections could not be read");
    state.league = v.league; state.level = v.level;
    if (window.POE2_PRESET) window.POE2_PRESET.apply(state, v.presetId);
    state.sel = v.sel; state.mode = v.mode; state.sockets = v.sockets;
    state.supports = v.supports; state.slot = v.slot; state.sort = v.sort;
    state.pinnedItems = v.pinnedItems; state.pinnedMeta = v.pinnedMeta;
    state.pinSlot = v.pinSlot; state.buildMode = v.buildMode;
    state.budgetCaps = v.budgetCaps;
    state.weaponSetView = v.weaponSetView;
    state.treeSetView = v.treeSetView;
    const row = payload.row;
    sanitizeRowUrls(row);
    state.resultResp = { results: [row], excluded: [], failures: [],
      notes: payload.notes || [], input: payload.input || null,
      mode: payload.mode || v.buildMode,
      market: payload.market || null, calculated: 1 };
    state.selectedIndex = 0;
    state.selectedRow = row;
    state.topItems = row.items || [];
    state.topGearSet = row.gearSet || null;
    state.topGroups = row.skillGroups || null;
    state.topSpirit = row.spirit || null;
    state.topJewels = row.jewels || null;
    state.topSkillDPS = row.skillDPS || null;
    state.emptySlots = row.emptySlots || null;
    state.resultRestoredAt = payload.generatedAt || null;
    state.tradePrices = null;
    const leagueEl = document.querySelector("#league");
    const levelEl = document.querySelector("#level");
    if (leagueEl) leagueEl.value = state.league;
    if (levelEl) levelEl.value = state.level;
    renderAll(); renderRef();
    const when = formatVietnamDateTime(payload.generatedAt);
    const out = document.querySelector("#generateResult");
    if (out) out.innerHTML = `<p class="note restored-label"><strong>`
      + `Shared build snapshot — regenerate for current numbers</strong>`
      + ` · generated ${esc(when)}. Numbers are the sharer's `
      + `snapshot, not a fresh calculation.</p>`;
    const banner = document.querySelector("#sessionBanner");
    if (banner) {
      banner.innerHTML = `<div class="session-banner" role="status">`
        + `<strong>Viewing a shared build.</strong>`
        + `<span>Your own saved session is untouched. Keep viewing, `
        + `or make this your session.</span>`
        + `<span class="bannerbtns">`
        + `<button type="button" id="sharedKeep">Use as my session</button>`
        + `<button type="button" id="sharedDismiss">Dismiss</button>`
        + `</span></div>`;
      banner.querySelector("#sharedKeep").onclick = () => {
        window.__poe2SharedActive = false;
        banner.innerHTML = "";
        persistSession();
      };
      banner.querySelector("#sharedDismiss").onclick = () => {
        banner.innerHTML = "";
        try {
          history.replaceState(null, "",
            window.location.pathname + window.location.search);
        } catch (e) { /* file:// */ }
      };
    }
  }

  const api = { buildPayload, selectionsOf, encodePayload, decodeHash,
    makeShareLink, wire, applyShared, formatVietnamDateTime,
    MAX_HASH };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window === "undefined" || typeof document === "undefined")
    return;
  window.POE2_SHARE = api;
  /* Synchronous hash check before app/session init: shared view
     suppresses session restore rendering, pending-job resume and
     persistence until the user adopts it or Generates. */
  if (/^#s=/.test(window.location.hash || ""))
    window.__poe2SharedActive = true;
  document.addEventListener("DOMContentLoaded", async () => {
    if (!window.__poe2SharedActive) return;
    try {
      const payload = await decodeHash(window.location.hash);
      if (payload) applyShared(payload);
    } catch (e) {
      window.__poe2SharedActive = false;
      const banner = document.querySelector("#sessionBanner");
      if (banner) banner.innerHTML =
        `<div class="session-banner" role="alert"><strong>`
        + `Shared link could not be opened:</strong><span>`
        + esc(e && e.message || e)
        + ` Your own session is shown instead.</span></div>`;
      if (window.initSessionUI) window.initSessionUI();
    }
  });
})();
