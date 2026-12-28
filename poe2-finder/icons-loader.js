"use strict";
/* Non-blocking lazy loader + DOM placeholder hydrator for large
   base64 icon bundles (ascendancies, skills, supports, items) and
   support-info.js. Mirrors tree.js loadData(): dynamic <script>
   injection with ?v=<hash>, single in-flight promise per bundle,
   graceful failure with monogram fallback, and 'poe2:icons-ready'
   event dispatch after in-place placeholder hydration. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeImgSrc = src => (typeof src === "string"
    && /^data:image\/(?:webp|png|jpeg|gif);base64,/i.test(src)) ? src : "";
  const hasIconPrefix = prefix => {
    const map = typeof window !== "undefined" && window.POE2_ICONS;
    if (!map || typeof map !== "object") return false;
    for (const k in map) if (k.startsWith(prefix)) return true;
    return false;
  };
  const BUNDLES = {
    classes:        { src: "icons-classes.js",      check: () => hasIconPrefix("icons/classes/") },
    ascendancies:   { src: "icons-ascendancies.js", check: () => hasIconPrefix("icons/ascendancies/") },
    skills:         { src: "icons-skills.js",       check: () => hasIconPrefix("icons/skills/") },
    supports:       { src: "icons-supports.js",     check: () => hasIconPrefix("icons/supports/") },
    items:          { src: "icons-items.js",        check: () => !!(window.POE2_ITEM_ICONS && Object.keys(window.POE2_ITEM_ICONS).length) },
    "support-info": { src: "support-info.js",       check: () => !!(window.POE2_SUPPORT_INFO && Object.keys(window.POE2_SUPPORT_INFO).length) },
  };
  const WARM_ORDER = ["ascendancies", "skills", "supports", "items", "support-info"];
  const inFlight = Object.create(null);
  const loadedBundles = new Set();
  const failedBundles = new Set();

  function assetVersionQuery() {
    if (typeof window !== "undefined" && window.POE2_ASSET_V)
      return "?v=" + encodeURIComponent(window.POE2_ASSET_V);
    const scripts = typeof document !== "undefined" ? document.scripts : null;
    if (scripts) {
      for (let i = 0; i < scripts.length; i++) {
        const src = scripts[i].getAttribute
          ? (scripts[i].getAttribute("src") || scripts[i].src || "")
          : (scripts[i].src || "");
        const m = /(?:^|\/)(?:icons-loader|app|tree)\.js(\?v=[^&#]+)/i.exec(src);
        if (m) return m[1];
      }
    }
    return "";
  }

  function isLoaded(bundle) {
    const spec = BUNDLES[bundle];
    if (!spec) return false;
    if (loadedBundles.has(bundle)) return true;
    if (spec.check()) { loadedBundles.add(bundle); return true; }
    return false;
  }
  const failed = bundle => failedBundles.has(bundle);

  function dispatch(name, detail) {
    if (typeof document === "undefined") return;
    const ev = typeof CustomEvent === "function"
      ? new CustomEvent(name, { detail })
      : { type: name, detail };
    if (typeof document.dispatchEvent === "function") document.dispatchEvent(ev);
    if (typeof window !== "undefined" && typeof window.dispatchEvent === "function")
      window.dispatchEvent(ev);
  }

  function replaceEl(oldEl, newEl) {
    if (!oldEl) return;
    if (typeof oldEl.replaceWith === "function") { oldEl.replaceWith(newEl); return; }
    const p = oldEl.parentNode || oldEl.parentElement;
    if (p && typeof p.replaceChild === "function") { p.replaceChild(newEl, oldEl); return; }
    if (p && Array.isArray(p.children)) {
      const i = p.children.indexOf(oldEl);
      if (i >= 0) { newEl.parentElement = p; p.children[i] = newEl; oldEl.parentElement = null; }
    }
  }

  function makeMono(cls, name, size) {
    const sp = document.createElement("span");
    sp.className = cls + (name ? "" : " empty");
    sp.setAttribute("aria-hidden", "true");
    if (size) {
      sp.style.width = size + "px";
      sp.style.height = size + "px";
      sp.style.fontSize = (size >= 36 ? 13 : 10) + "px";
    }
    sp.textContent = !name ? "·"
      : name.split(/\s+/).length > 1
        ? name.split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase()
        : name.slice(0, 2).toUpperCase();
    return sp;
  }

  function makeImg(cls, src, size) {
    const img = document.createElement("img");
    if (cls) img.className = cls;
    img.src = src;
    img.alt = "";
    img.setAttribute("aria-hidden", "true");
    img.loading = "lazy";
    img.decoding = "async";
    if (size) {
      img.width = size;
      img.height = size;
      img.style.width = size + "px";
      img.style.height = size + "px";
    }
    return img;
  }

  function parseItemAttr(raw) {
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }

  function hydrate(root) {
    const scope = root || (typeof document !== "undefined" ? document : null);
    if (!scope || typeof scope.querySelectorAll !== "function") return;
    const D = typeof window !== "undefined" && window.POE2_DATA;
    scope.querySelectorAll("[data-poe2-icon]").forEach(el => {
      const kind = el.dataset && el.dataset.poe2Icon;
      if (kind === "gicon") {
        const cat = el.dataset.poe2Cat || "";
        const name = el.dataset.poe2Name || "";
        const size = Number(el.dataset.poe2Size) || 24;
        const f = name && D && D.icons && D.icons[cat] && D.icons[cat][name];
        const src = safeImgSrc(f && window.POE2_ICONS && window.POE2_ICONS[f]);
        if (src) { replaceEl(el, makeImg("gicon", src, size)); return; }
        if (isLoaded(cat) || failedBundles.has(cat))
          replaceEl(el, makeMono("mono", name, size));
        return;
      }
      if (kind === "slot" || kind === "itemcard") {
        const itemsReady = isLoaded("items");
        if (!itemsReady && !failedBundles.has("items")) return;
        const item = parseItemAttr(el.dataset.poe2Item);
        const slotName = el.dataset.poe2Slot || "";
        const src = itemsReady && typeof window.itemIconSrc === "function"
          ? safeImgSrc(window.itemIconSrc(item, slotName)) : "";
        if (kind === "slot") {
          if (src) replaceEl(el, makeImg("sicon item-art", src, 0));
          else {
            const label = (item && (item.base || item.name)) || slotName;
            replaceEl(el, makeMono("sicon mono item-mono", label, 0));
          }
          return;
        }
        if (src) {
          el.classList.remove("icon-pending");
          el.removeAttribute("data-poe2-icon");
          el.removeAttribute("data-poe2-item");
          el.removeAttribute("data-poe2-slot");
          if (el.dataset) {
            delete el.dataset.poe2Icon;
            delete el.dataset.poe2Item;
            delete el.dataset.poe2Slot;
          }
          el.appendChild(makeImg("", src, 0));
        } else {
          el.remove();
        }
      }
    });
  }

  function load(bundle, opts) {
    const spec = BUNDLES[bundle];
    if (!spec) return Promise.reject(new Error("Unknown bundle: " + bundle));
    if (opts && opts.retry) failedBundles.delete(bundle);
    if (isLoaded(bundle)) return Promise.resolve(bundle);
    if (failedBundles.has(bundle))
      return Promise.reject(new Error(spec.src));
    if (inFlight[bundle]) return inFlight[bundle];
    if (typeof document === "undefined" || !document.head)
      return Promise.reject(new Error("document unavailable"));
    const src = spec.src + assetVersionQuery();
    inFlight[bundle] = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = () => {
        inFlight[bundle] = null;
        loadedBundles.add(bundle);
        hydrate(document);
        dispatch("poe2:icons-ready", { bundle });
        resolve(bundle);
      };
      s.onerror = () => {
        inFlight[bundle] = null;
        failedBundles.add(bundle);
        hydrate(document);
        dispatch("poe2:icons-error", { bundle });
        reject(new Error(src));
      };
      document.head.appendChild(s);
    });
    return inFlight[bundle];
  }

  function warmAll() {
    for (const b of WARM_ORDER) {
      if (!isLoaded(b) && !failedBundles.has(b)) load(b).catch(() => {});
    }
  }

  function scheduleWarmup() {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    if (window.__POE2_NO_AUTO_WARM) return;
    const kick = () => {
      if (typeof requestAnimationFrame === "function")
        requestAnimationFrame(() => setTimeout(warmAll, 0));
      else setTimeout(warmAll, 0);
    };
    if (document.readyState === "complete") kick();
    else if (typeof window.addEventListener === "function")
      window.addEventListener("load", kick, { once: true });
  }

  function itemPayload(item, slotName) {
    return esc(JSON.stringify({
      name: item.name, base: item.base, baseType: item.baseType,
      slot: item.slot || slotName, iconKey: item.iconKey,
      iconFallbackKey: item.iconFallbackKey, baseCategory: item.baseCategory,
    }));
  }

  function pendingItemHTML(kind, item, slotName) {
    if (!item || isLoaded("items") || failed("items")) return "";
    load("items").catch(() => {});
    if (kind === "slot")
      return `<span class="sicon item-art icon-pending" aria-hidden="true" data-poe2-icon="slot" data-poe2-item="${itemPayload(item, slotName)}" data-poe2-slot="${esc(slotName)}"></span>`;
    return `<div class="ic-icon icon-pending" data-poe2-icon="itemcard" data-poe2-item="${itemPayload(item, slotName)}" data-poe2-slot="${esc(slotName)}"></div>`;
  }

  const api = { load, isLoaded, failed, hydrate, pendingItemHTML, assetVersionQuery, warmAll };
  if (typeof window !== "undefined") window.POE2_ICON_LOADER = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  scheduleWarmup();
})();
