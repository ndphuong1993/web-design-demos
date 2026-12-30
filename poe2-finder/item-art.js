"use strict";
/* Solved-Exile Item & Rune Artwork Engine (Deliverable 1).
   Pure-JS UTF-8 MD5 + deterministic PoE2Wiki MediaWiki icon URLs +
   4-tier fallback chain (CDN -> exact local WebP -> Wiki art -> category local). */
(function (root) {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* Compact RFC 1321 MD5 over UTF-8 bytes */
  const K = new Uint32Array(64);
  const S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;

  function utf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(String(str));
    const s = unescape(encodeURIComponent(String(str))), out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }

  function md5Hex(str) {
    const msg = utf8Bytes(str), bitLen = msg.length * 8;
    const padLen = ((msg.length + 8) >>> 6 << 6) + 64;
    const buf = new Uint8Array(padLen);
    buf.set(msg); buf[msg.length] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, bitLen >>> 0, true);
    dv.setUint32(padLen - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);
    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (let off = 0; off < padLen; off += 64) {
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
        else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        const w = dv.getUint32(off + g * 4, true);
        const sum = (A + F + K[i] + w) >>> 0, r = S[i];
        A = D; D = C; C = B;
        B = (B + ((sum << r) | (sum >>> (32 - r)))) >>> 0;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    const hex = n => {
      let out = "";
      for (let j = 0; j < 4; j++) out += ((n >>> (j * 8)) & 0xff).toString(16).padStart(2, "0");
      return out;
    };
    return hex(a0) + hex(b0) + hex(c0) + hex(d0);
  }
  // Self-test vectors verified via Node:
  // Gothic_Quarterstaff -> 40, Khanda -> aa, Carnage_Heart -> ca, Iron_Rune -> 5b

  function wikiIconUrl(itemName) {
    const clean = String(itemName || "").trim().replace(/\s*\(ilvl\s*\d+\)$/i, "");
    if (!clean) return "";
    const fn = clean.replace(/\s+/g, "_") + "_inventory_icon.png";
    const h = md5Hex(fn);
    const enc = encodeURIComponent(fn).replace(/%27/g, "'");
    return `https://www.poe2wiki.net/images/${h[0]}/${h.slice(0, 2)}/${enc}`;
  }

  let _cache = null;
  function getCatalogIndex() {
    if (_cache) return _cache;
    const uniques = Object.create(null);
    const baseSet = new Set();
    for (const u of (root.POE2_UNIQUES && root.POE2_UNIQUES.items) || []) {
      if (u.name) uniques[u.name] = u;
      if (u.base) baseSet.add(u.base);
    }
    for (const k of Object.keys(root.POE2_ITEM_ICONS || {})) baseSet.add(k);
    const leg = root.POE2_LEGALITY || root.LEGALITY;
    if (leg && typeof leg === "object") {
      const list = Array.isArray(leg.bases) ? leg.bases : Object.keys(leg.bases || leg);
      for (const b of list) if (typeof b === "string" && b.length > 2) baseSet.add(b);
    }
    const basesDesc = Array.from(baseSet).sort((a, b) => b.length - a.length);
    _cache = { uniques, baseSet, basesDesc };
    return _cache;
  }

  function cleanBaseName(item) {
    if (!item) return "";
    let raw = String(item.base || item.baseName || item.baseType || item.iconKey || "").trim();
    const fullName = String(item.name || item.itemName || "").trim();
    if (!raw && fullName) raw = fullName;
    raw = raw.replace(/^Superior\s+/i, "").replace(/\s*\(ilvl\s*\d+\)$/i, "").trim();
    if (!raw) return "";
    const { baseSet, basesDesc } = getCatalogIndex();
    if (baseSet.has(raw)) return raw;
    const noSuffix = raw.replace(/\s+of\s+.+$/i, "").trim();
    if (baseSet.has(noSuffix)) return noSuffix;
    for (const b of basesDesc) {
      if (noSuffix === b || noSuffix.endsWith(" " + b)) return b;
    }
    const isMagic = String(item.rarity || "").toUpperCase() === "MAGIC" || (fullName && raw === fullName);
    if (isMagic) {
      const words = noSuffix.split(/\s+/);
      if (words.length > 2) return words.slice(1).join(" ");
    }
    return noSuffix;
  }

  function resolveItemArtCandidates(item, slotName) {
    if (!item || item.equipped === false) return [];
    const out = [], seen = new Set();
    const push = url => {
      if (typeof url === "string" && url && !seen.has(url)) { seen.add(url); out.push(url); }
    };
    /* Tier 1: Official GGG Trade2 CDN or inline data URI */
    if (typeof item.icon === "string" && (/^https:\/\/web\.poecdn\.com\//i.test(item.icon) || /^data:image\//i.test(item.icon))) {
      push(item.icon);
    }
    /* Tier 2 / 3: Exact bundled local WebP + deterministic PoE2Wiki inventory art.
       Uniques prefer PoE2Wiki exact unique art before base fallbacks; non-uniques prefer
       loaded local base WebP before unverified PoE2Wiki guesses. */
    const icons = root.POE2_ITEM_ICONS;
    if (!icons && root.POE2_ICON_LOADER && !root.POE2_ICON_LOADER.failed("items")) {
      root.POE2_ICON_LOADER.load("items").catch(() => {});
    }
    const { uniques } = getCatalogIndex();
    const nameKey = item.name || item.itemName || "";
    const uEntry = uniques[nameKey];
    const isUnique = String(item.rarity || "").toUpperCase() === "UNIQUE" || !!uEntry;
    const baseKey = item.base || item.baseName || item.baseType || item.iconKey || "";
    const cleanBase = cleanBaseName(item);
    if (isUnique && nameKey) {
      if (icons && icons[nameKey]) push(icons[nameKey]);
      push(wikiIconUrl(nameKey));
      if (icons) {
        for (const k of [uEntry && uEntry.base, baseKey, cleanBase]) if (k && icons[k]) push(icons[k]);
      }
      push(wikiIconUrl((uEntry && uEntry.base) || baseKey));
      if (cleanBase) push(wikiIconUrl(cleanBase));
    } else {
      if (icons) {
        for (const k of [nameKey, baseKey, item.iconKey, cleanBase]) if (k && icons[k]) push(icons[k]);
      }
      if (cleanBase) push(wikiIconUrl(cleanBase));
    }
    /* Tier 4: Guaranteed local category/slot fallback */
    if (typeof root.itemIconSrc === "function") {
      push(root.itemIconSrc(item, slotName));
    }
    return out;
  }

  function slotSilhouettePath(slotName) {
    const s = String(slotName || "").toLowerCase();
    if (/weapon/.test(s)) return "M17 3l4 4-9 9-4-4 9-9zM7 13l4 4-5 4-3-3 4-5z";
    if (/ring/.test(s)) return "M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm0-2.5l2 2.5h-4l2-2.5z";
    if (/amulet/.test(s)) return "M8 4l4 4 4-4m-4 4v3m0 0a4 4 0 1 0 0 8 4 4 0 0 0 0-8z";
    if (/belt/.test(s)) return "M3 9h18v6H3V9zm7 1v4h4v-4h-4z";
    if (/helm/.test(s)) return "M6 14v-3a6 6 0 1 1 12 0v3l-2 4H8l-2-4zm6-8v6";
    if (/glove/.test(s)) return "M8 11V6h2v5m0 0V5h2v6m0 0V6h2v5m0 0V8h2v7l-2 4H8l-2-5v-3h2z";
    if (/boot/.test(s)) return "M8 4h5v9l4 2v4H7V4h1z";
    if (/flask|charm/.test(s)) return "M10 3h4v3l3 4v8a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-8l3-4V3z";
    if (/jewel/.test(s)) return "M12 3l7 6-7 12-7-12 7-6z";
    return "M9 4h6l2 5v9H7V9l2-5zm1 14v2m4-2v2";
  }

  function slotSilhouetteSVG(slotName) {
    return `<svg class="sicon item-art item-silhouette" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${slotSilhouettePath(slotName)}"/></svg>`;
  }

  function slotSilhouetteDataURI(slotName) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#9aa6b8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${slotSilhouettePath(slotName)}"/></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function __poe2ArtFallback(imgEl) {
    if (!imgEl || !imgEl.dataset) return;
    if (imgEl.dataset.artExhausted === "1") return;
    let list = [];
    try { list = JSON.parse(imgEl.dataset.fallbacks || "[]"); } catch (_) { list = []; }
    while (list.length > 0) {
      const next = list.shift();
      imgEl.dataset.fallbacks = JSON.stringify(list);
      if (next && next !== imgEl.src) { imgEl.src = next; return; }
    }
    const icons = root.POE2_ITEM_ICONS;
    const itemName = imgEl.dataset.itemName || "";
    const itemBase = imgEl.dataset.itemBase || "";
    const slotName = imgEl.dataset.poe2Slot || "";
    if (icons) {
      const exactName = itemName && icons[itemName];
      if (exactName && !imgEl.dataset.triedName && exactName !== imgEl.src) {
        imgEl.dataset.triedName = "1"; imgEl.src = exactName; return;
      }
      const exactBase = itemBase && icons[itemBase];
      if (exactBase && !imgEl.dataset.triedBase && exactBase !== imgEl.src) {
        imgEl.dataset.triedBase = "1"; imgEl.src = exactBase; return;
      }
    }
    const fn = (root.POE2_ITEMS && typeof root.POE2_ITEMS.itemIconSrc === "function")
      ? root.POE2_ITEMS.itemIconSrc
      : (typeof root.itemIconSrc === "function" ? root.itemIconSrc : null);
    if (!imgEl.dataset.localChecked && fn) {
      imgEl.dataset.localChecked = "1";
      const local = fn({
        name: itemName,
        base: itemBase,
        iconKey: itemBase || itemName,
        iconFallbackKey: imgEl.dataset.itemFallbackKey || "",
        baseCategory: imgEl.dataset.itemCategory || "",
      }, slotName);
      if (local && local !== imgEl.src) { imgEl.src = local; return; }
    }
    imgEl.dataset.artExhausted = "1";
    imgEl.onerror = null;
    imgEl.src = slotSilhouetteDataURI(slotName);
  }
  if (typeof window !== "undefined") window.__poe2ArtFallback = __poe2ArtFallback;

  function slotArtHTML(item, slotName, opts) {
    if (!item || item.equipped === false) {
      return `<span class="sicon slot-empty-icon" aria-hidden="true"></span>`;
    }
    const candidates = resolveItemArtCandidates(item, slotName);
    const extraCls = (opts && opts.className) ? " " + esc(opts.className) : "";
    if (!candidates.length) return slotSilhouetteSVG(slotName);
    const primary = candidates[0], rest = candidates.slice(1);
    return `<img class="sicon item-art${extraCls}" src="${esc(primary)}" data-fallbacks="${esc(JSON.stringify(rest))}" data-poe2-slot="${esc(slotName || "")}" data-item-name="${esc(item.name || item.itemName || "")}" data-item-base="${esc(cleanBaseName(item))}" data-item-fallback-key="${esc(item.iconFallbackKey || "")}" data-item-category="${esc(item.baseCategory || "")}" onerror="window.__poe2ArtFallback&&window.__poe2ArtFallback(this)" alt="" aria-hidden="true" loading="lazy" decoding="async">`;
  }

  function socketsOverlayHTML(item) {
    if (!item || item.equipped === false) return "";
    const list = Array.isArray(item.sockets) ? item.sockets : [];
    const limit = item.socketLimit != null ? Number(item.socketLimit) : list.length;
    if (!limit || limit < 1) return "";
    const cells = [];
    for (let i = 0; i < limit; i++) {
      const s = list[i];
      const rune = typeof s === "string" ? s.trim() : (s && (s.rune || s.name) ? String(s.rune || s.name).trim() : "");
      if (rune) {
        if (/^[+\-\d]|\d+%/.test(rune)) {
          cells.push(`<span class="poe-socket-cell is-filled" title="${esc(rune)}"><span class="poe-rune-pip" aria-hidden="true"></span></span>`);
        } else {
          const url = wikiIconUrl(rune);
          cells.push(`<span class="poe-socket-cell is-filled" title="${esc(rune)}"><img class="poe-rune-art" src="${esc(url)}" alt="${esc(rune)}" loading="lazy" decoding="async" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.hidden=false"><span class="poe-rune-pip" hidden aria-hidden="true"></span></span>`);
        }
      } else {
        cells.push(`<span class="poe-socket-cell is-empty" title="Empty augment socket" aria-hidden="true"><span class="poe-rune-ring"></span></span>`);
      }
    }
    return `<div class="poe-socket-cluster" aria-hidden="true">${cells.join("")}</div>`;
  }

  const api = { md5Hex, wikiIconUrl, cleanBaseName, resolveItemArtCandidates, slotArtHTML, socketsOverlayHTML, slotSilhouetteSVG, __poe2ArtFallback };
  if (typeof window !== "undefined") window.POE2_ITEM_ART = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
