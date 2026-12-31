"use strict";
/* Passive tree viewer (Wave A C+B hybrid, center medallion Phase 9B).
   Lazy-loads tree-data.js + tree-icons.js on open; projects the active
   ascendancy subtree to (0,0) inside PoE 2's BGTree / BGTreeActive / portrait
   centerpiece via tree-center.js without mutating raw POE2_TREE_DATA tuples.
   Canvas y = PoB y unnegated (Witch y<0 north, Duelist y>0 south). */
window.POE2_TREE = (() => {
  const KIND = { n: "Passive", o: "Notable", k: "Keystone",
    s: "Jewel socket", c: "Class start", a: "Ascendancy start" };
  const BASE_R = { n: 3, o: 5.6, k: 7.4, s: 6.4, c: 6.4, a: 6.4 };
  const treeDetail = scale => Math.max(.28, Math.min(2.1,
    Math.pow(Math.max(scale, .004) / .075, .7)));
  const nodeRadius = (type, scale, on) => (BASE_R[type] || 3)
    * treeDetail(scale) * (on ? 1.13 : .8);
  const center = () => (typeof window !== "undefined" && window.POE2_TREE_CENTER) || null;
  let loadPromise = null, data = null, iconImg = null;
  let openKey = null, redrawRaf = 0;
  const viewers = new Set();

  function scheduleRedrawAll() {
    if (redrawRaf || typeof requestAnimationFrame !== "function") return;
    redrawRaf = requestAnimationFrame(() => {
      redrawRaf = 0;
      for (const v of [...viewers]) {
        if (!v.cv || !v.cv.isConnected) v.destroy();
        else v.draw();
      }
    });
  }

  function pruneViewers(host) {
    for (const v of [...viewers]) {
      if (!v.cv || !v.cv.isConnected || (host && v.host === host)) v.destroy();
    }
    if (host && host._poe2TreeViewer) host._poe2TreeViewer.destroy();
  }

  const rowKey = row => row
    ? [row.className || row.class || "", row.ascendancy || "",
       (row.allocatedNodeIds || []).length, (row.allocatedNodeIds || [])[0] || 0,
       (row.allocatedAscendancyNodeIds || []).join(","), row.label || ""].join("|") : "";
  const hasTree = row => !!(row && Array.isArray(row.allocatedNodeIds)
    && row.allocatedNodeIds.length);
  const cleanAsc = v => {
    if (v == null) return null;
    const s = String(v).trim();
    return /^(?:|none|open|null|undefined)$/i.test(s) ? null : s;
  };

  /* Root start node ids: [ascendancy start?, class start?]. */
  function rootIds(row, TD) {
    if (!row || !TD) return [];
    const alloc = new Set(row.allocatedNodeIds || []);
    const ascAlloc = new Set(row.allocatedAscendancyNodeIds || []);
    const rawAsc = cleanAsc(row.ascendancy);
    const ascName = (rawAsc && TD.ascAlias && TD.ascAlias[rawAsc]) || rawAsc;
    const byId = new Map(TD.nodes.map(n => [n[0], n]));
    let ascStart = ascName
      ? TD.nodes.find(n => n[3] === "a" && n[5] === ascName) : null;
    if (!ascStart && ascAlloc.size)
      ascStart = TD.nodes.find(n => n[3] === "a" && n[8].some(id => ascAlloc.has(id)));
    const roots = [];
    if (ascStart) {
      roots.push(ascStart[0]);
      for (const id of ascStart[8]) {
        const m = byId.get(id);
        if (m && m[3] === "c") roots.push(id);
      }
    }
    if (!roots.some(id => byId.get(id) && byId.get(id)[3] === "c"))
      for (const n of TD.nodes)
        if (n[3] === "c" && n[8].some(id => alloc.has(id))) roots.push(n[0]);
    return roots;
  }

  function wsCountsHTML(row, ctx) {
    const esc = ctx.esc, pts = (row && row.points) || {}, ta = row && row.treeAlloc;
    if (!row) return "";
    if (!ta || !Array.isArray(ta.global))
      return `<p class="note">Weapon-set tree points not stored in this result — re-run Generate. No counts are guessed.</p>`;
    const used = Array.isArray(pts.weaponSetUsed) ? pts.weaponSetUsed : [ta.set1.length, ta.set2.length, 0];
    const max = pts.weaponSetMax || 24, view = ctx.treeSetView || "combined", has3 = (pts.weaponSetCount || 2) > 2;
    const btn = (id, label) => `<button type="button" data-tree-set="${id}" aria-pressed="${view === id}">${label}</button>`;
    return `<div class="tree-ws"><span class="ws-tabs tree-tabs" role="group" aria-label="Passive tree weapon-set view">${
      btn("combined", "Combined")}${btn("set1", "Set 1")}${btn("set2", "Set 2")}${has3 ? btn("set3", "Set 3") : ""}</span>
      <span class="note">${esc(pts.regularUsed)} paid · global ${esc(pts.globalUsed ?? ta.global.length)} · Set 1 ${
        esc(used[0])}/${esc(max)} · Set 2 ${esc(used[1])}/${esc(max)}${has3 ? ` · Set 3 ${esc(used[2] || 0)}/${esc(max)}` : ""} · shared ${
        esc(pts.weaponSetShared ?? 0)}${!used[0] && !used[1] && !used[2] ? " · global-only" : ""}${has3 ? " · Set 3 modelled" : ""}</span></div>`;
  }

  function cardHTML(row, ctx) {
    const esc = ctx.esc, pts = (row && row.points) || {};
    const ks = ((row && row.keystones) || []).map(k => typeof k === "string" ? k : (k && k.name)).filter(Boolean);
    const jewels = (row && row.jewels) || [];
    const asc = cleanAsc(row && row.ascendancy) || cleanAsc(ctx && ctx.ascendancy);
    if (!row) return `<p class="note">Run Generate and select a build — its calculated passive tree appears here.</p>`;
    let action;
    if (!hasTree(row)) action = `<p class="note">This result predates the tree viewer (no allocated node ids stored) — re-run Generate to see its passive tree. No tree is guessed.</p>`;
    else {
      const open = openKey === rowKey(row);
      action = `<div class="tree-actions"><button type="button" class="outline" data-tree-open aria-expanded="${open}">${
        open ? "Close full tree" : "Open full tree"}</button><span class="note">Canvas + notables list; tree data loads on first open.</span></div>
        <div class="tree-expand" ${open ? "" : "hidden"}></div>`;
    }
    return `<div class="chips"><span class="chip">${esc(pts.regularUsed)} / ${esc(pts.regularBudget)} points</span>
      <span class="chip">Ascendancy ${esc(pts.ascendancyUsed)} / ${esc(pts.ascendancyBudget)}</span>
      <span class="chip">Variant: ${esc(row.tree || "—")}</span>
      ${ks.length ? `<span class="chip">Keystone: ${esc(ks.join(", "))}</span>` : ""}
      ${jewels.length ? `<span class="chip">Jewels: ${esc(jewels.map(j => j.displayName || j.name || j.base).join(", "))}</span>` : ""}</div>
      <div class="inset"><b>${asc && ctx.icon ? ctx.icon("ascendancies", asc, 24) + " " : ""}Ascendancy</b>
        <p>${asc ? esc(asc) + " — allocated nodes are lit in the center medallion below." : "No ascendancy pinned yet."}</p></div>
      ${wsCountsHTML(row, ctx)}${action}
      <p class="note">Generate ranks DPS / balanced / defence full-tree variants (113/113 points at level 90); the tree stays an Open axis unless pinned.</p>`;
  }

  function listHTML(row, TD, esc) {
    const byId = new Map(TD.nodes.map(n => [n[0], n]));
    const alloc = new Set(row.allocatedNodeIds || []), ascAlloc = new Set(row.allocatedAscendancyNodeIds || []);
    const jewelByNode = new Map((row.jewels || []).map(j => [j.nodeId, j]));
    const item = (n, kind, extra) => `<button type="button" class="tree-list-item" data-tree-jump="${n[0]}"><span class="tree-list-kind">${esc(kind)}</span><b>${esc(n[5])}</b>${
      n[6] ? `<span class="tree-list-stats">${esc(n[6].split("\n").join(" · "))}</span>` : ""}${extra || ""}</button>`;
    const pick = (ids, types) => [...ids].map(id => byId.get(id)).filter(n => n && types.includes(n[3])).sort((a, b) => a[5].localeCompare(b[5]));
    const sockets = pick(alloc, "s").map(n => {
      const j = jewelByNode.get(n[0]);
      return item(n, "Jewel socket", j ? `<span class="tree-list-stats">${esc(j.displayName || j.name || j.base)}${j.provenance ? " (" + esc(j.provenance) + ")" : ""}: ${esc((j.mods || []).join(" · "))}</span>` : "");
    });
    const ta = row.treeAlloc || {};
    const only = (ids, other) => pick(new Set((ids || []).filter(id => !(other || []).includes(id))), "okns");
    const section = (title, items) => items.length ? `<h3>${title} (${items.length})</h3>${items.join("")}` : "";
    return (section("Only in Set 1", only(ta.set1, ta.set2)) + section("Only in Set 2", only(ta.set2, ta.set1))
      + section("Only in Set 3", only(ta.set3, ta.set1)) + section("Jewel sockets", sockets)
      + section("Keystones", pick(alloc, "k").map(n => item(n, "Keystone")))
      + section("Notables", pick(alloc, "o").map(n => item(n, "Notable")))
      + section("Ascendancy notables", pick(ascAlloc, "ok").map(n => item(n, "Ascendancy notable"))))
      || `<p class="note">No notables allocated.</p>`;
  }

  function loadData() {
    if (data) return Promise.resolve(data);
    if (!loadPromise) {
      const load = src => new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = src; s.onload = resolve;
        s.onerror = () => reject(new Error(src));
        document.head.appendChild(s);
      });
      const tc = center(), q = tc ? tc.assetVersionQuery() : "";
      loadPromise = Promise.all([load("tree-data.js" + q), load("tree-icons.js" + q)])
        .then(() => {
          data = window.POE2_TREE_DATA;
          iconImg = new Image();
          iconImg.src = window.POE2_TREE_ICONS;
          return iconImg.decode().catch(() => {}).then(() => data);
        }).catch(e => { loadPromise = null; throw e; });
    }
    return loadPromise;
  }

  function wire(root, row, ctx) {
    pruneViewers();
    root.querySelectorAll("[data-tree-set]").forEach(b =>
      b.onclick = () => ctx.onTreeSetView && ctx.onTreeSetView(b.dataset.treeSet));
    const btn = root.querySelector("[data-tree-open]");
    if (!btn || !hasTree(row)) return;
    const host = root.querySelector(".tree-expand");
    const key = rowKey(row);
    const setOpen = open => {
      openKey = open ? key : null;
      host.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? "Close full tree" : "Open full tree";
      if (open) expand(host, row, ctx);
      else if (host.__viewer) { host.__viewer.destroy(); host.__viewer = null; }
    };
    btn.onclick = () => setOpen(host.hidden);
    if (openKey === key) setOpen(true);
  }

  function expand(host, row, ctx) {
    const readyKey = rowKey(row) + "|" + (ctx.treeSetView || "combined")
      + "|" + (ctx.className || ctx.class || "") + "|" + (ctx.ascendancy || "");
    if (host.dataset.ready === readyKey) {
      if (host.__viewer) host.__viewer.draw();
      return;
    }
    if (host.__viewer) { host.__viewer.destroy(); host.__viewer = null; }
    pruneViewers(host);
    host.innerHTML = `<p class="note" role="status">Loading passive tree data…</p>`;
    loadData().then(TD => {
      if (!host.isConnected) return;
      pruneViewers(host);
      host.dataset.ready = readyKey;
      const tc = center();
      const footerLabel = tc
        ? (tc.resolveCenterSpec(row, ctx, TD, rootIds(row, TD)).label || "class")
        : (cleanAsc(row.ascendancy) || cleanAsc(ctx.ascendancy) || "class");
      host.innerHTML = `
      <div class="tree-tools">
        <span class="tree-zoom-group" role="group" aria-label="Tree zoom">
        <button type="button" class="tree-zoom-btn" data-tree-act="zin"
          aria-label="Zoom in" title="Zoom in">+</button>
        <button type="button" class="tree-zoom-btn" data-tree-act="zout"
          aria-label="Zoom out" title="Zoom out">−</button></span>
        <button type="button" class="tree-fit-btn" data-tree-act="fitAsc">Ascendancy</button>
        <button type="button" class="tree-fit-btn" data-tree-act="fitAlloc">Fit allocated</button>
        <button type="button" class="tree-fit-btn" data-tree-act="fitAll">Whole tree</button>
        <input type="search" class="tree-search"
          placeholder="Search passive by name, Enter to jump" aria-label="Search passive by name">
        <span class="note tree-search-note" role="status"></span>
        <span class="tree-legend" aria-hidden="true">
          <span><i class="lg-gold"></i>Allocated</span>
          <span><i class="lg-cyan"></i>Ascendancy / weapon-set</span>
          <span><i class="lg-dim"></i>Unallocated</span></span>
      </div>
      <div class="tree-split">
        <div class="treebox">
          <canvas class="tree-canvas" aria-label="Passive skill tree canvas"></canvas>
          <div class="tree-tip" hidden></div>
        </div>
        <div class="tree-list">${listHTML(row, TD, ctx.esc, ctx.treeSetView)}</div>
      </div>
      <p class="note">Allocated lit, unallocated dimmed. Drag to pan, scroll or pinch to zoom,
      hover/tap a node for its stats. Tree ${ctx.esc(TD.v)} from pinned Path of Building data
      (${ctx.esc(TD.pob)}): main tree + ${ctx.esc(footerLabel)}
      medallion centered at origin; other ascendancies hidden as in game.</p>`;
      host.__viewer = new Viewer(host, row, TD, ctx);
    }).catch(() => {
      host.innerHTML = `<p class="note" role="alert">Passive tree data failed to load —
        check the connection and reopen. No tree is guessed.</p>`;
    });
  }

  class Viewer {
    constructor(host, row, TD, ctx) {
      pruneViewers(host);
      const tc = center();
      this.host = host; this.row = row; this.TD = TD; this.ctx = ctx;
      this.cv = host.querySelector(".tree-canvas");
      this.tip = host.querySelector(".tree-tip");
      this._ro = null; this._mo = null; this._dimCache = {};
      viewers.add(this);
      if (this.host) this.host._poe2TreeViewer = this;
      this.alloc = new Set(row.allocatedNodeIds || []);
      const ta = row.treeAlloc || {};
      this.wsSets = { global: new Set(ta.global || []),
        set1: new Set(ta.set1 || []), set2: new Set(ta.set2 || []),
        set3: new Set(ta.set3 || []) };
      this.view = ctx.treeSetView || "combined";
      this.ascAlloc = new Set(row.allocatedAscendancyNodeIds || []);
      const rootsArr = rootIds(row, TD);
      this.roots = new Set(rootsArr);
      const graph = tc.buildGraph(row, ctx, TD, rootsArr, id => this.isAlloc(id), this.ascAlloc);
      this.centerSpec = graph.centerSpec;
      this.nodes = graph.nodes;
      this.edges = graph.edges;
      this.hasAscNodes = graph.hasAscNodes;
      this.ascCenter = graph.ascCenter;
      this.activeAngle = graph.activeAngle;
      this.jewelByNode = new Map((row.jewels || []).map(j => [j.nodeId, j]));
      this.scale = 0.02; this.cx = 0; this.cy = 0; this.hl = null; this.hoverId = null;
      this.pointers = new Map(); this.pinch = null; this.drag = null;
      const fitAscBtn = this.host && this.host.querySelector
        ? this.host.querySelector('[data-tree-act="fitAsc"]') : null;
      if (fitAscBtn) {
        fitAscBtn.textContent = this.hasAscNodes ? "Ascendancy" : "Center";
        fitAscBtn.setAttribute("title", this.hasAscNodes
          ? "Focus centered ascendancy medallion"
          : "Focus class medallion at origin");
      }
      this.bind();
      requestAnimationFrame(() => this.fitAlloc());
    }
    isAlloc(id) {
      return this.alloc.has(id) || this.ascAlloc.has(id) || this.roots.has(id);
    }
    inView(id) {
      if (this.view === "combined" || this.ascAlloc.has(id) || this.roots.has(id))
        return this.isAlloc(id);
      return this.wsSets.global.has(id) || this.wsSets[this.view].has(id);
    }
    modeColor(id, asc, inMed) {
      const tc = center();
      if (inMed && tc && (asc || this.ascAlloc.has(id))) return tc.medallionPalette().activeOn;
      if (asc || ((this.wsSets.set1.has(id) || this.wsSets.set2.has(id)
          || this.wsSets.set3.has(id)) && !this.wsSets.global.has(id)))
        return this.pal.cyan;
      return this.pal.gold;
    }
    palette() {
      const g = v => this.css(v);
      return this.pal = { core: g("--tree-bg-core"), mid: g("--tree-bg-mid"),
        edge: g("--tree-bg-edge"), vignette: g("--tree-vignette"),
        connector: g("--tree-edge"), gold: g("--tree-gold"),
        goldBright: g("--tree-gold-bright"), cyan: g("--tree-cyan"),
        ring: g("--tree-ring"), nodeBg: g("--tree-node-bg"), good: g("--good"),
        light: document.documentElement.dataset.theme === "light" };
    }
    dimAtlas(forceDark) {
      const theme = forceDark ? "dark" : (document.documentElement.dataset.theme || "dark");
      if (this._dimCache[theme]) return this._dimCache[theme];
      if (!iconImg || !iconImg.complete || !iconImg.naturalWidth) return null;
      const cv = document.createElement("canvas");
      cv.width = iconImg.naturalWidth; cv.height = iconImg.naturalHeight;
      const c = cv.getContext("2d");
      c.filter = theme === "light"
        ? "grayscale(85%) brightness(1.12) contrast(.88)"
        : "grayscale(88%) brightness(.68) contrast(.95)";
      c.drawImage(iconImg, 0, 0);
      return this._dimCache[theme] = cv;
    }
    css(v) {
      return getComputedStyle(document.documentElement).getPropertyValue(v).trim();
    }
    bind() {
      const cv = this.cv;
      cv.addEventListener("pointerdown", e => {
        cv.setPointerCapture(e.pointerId);
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.pointers.size === 2) {
          const [a, b] = [...this.pointers.values()];
          this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), scale: this.scale };
          this.drag = null;
        } else this.drag = { x: e.clientX, y: e.clientY, moved: false };
      });
      cv.addEventListener("pointermove", e => this.move(e));
      cv.addEventListener("pointerleave", () => {
        if (this.hoverId != null) { this.hoverId = null; this.draw(); }
      });
      const up = e => {
        if (this.drag && !this.drag.moved && this.pointers.size === 1) this.pick(e);
        this.pointers.delete(e.pointerId);
        if (this.pointers.size < 2) this.pinch = null;
        if (!this.pointers.size) this.drag = null;
      };
      cv.addEventListener("pointerup", up);
      cv.addEventListener("pointercancel", up);
      cv.addEventListener("wheel", e => {
        e.preventDefault();
        this.zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e);
      }, { passive: false });
      if (this._ro) { this._ro.disconnect(); this._ro = null; }
      if (this._mo) { this._mo.disconnect(); this._mo = null; }
      const onEnv = () => (!this.cv || !this.cv.isConnected) ? this.destroy() : this.draw();
      if (typeof ResizeObserver !== "undefined" && cv.parentElement) {
        this._ro = new ResizeObserver(onEnv); this._ro.observe(cv.parentElement);
      }
      if (typeof MutationObserver !== "undefined") {
        this._mo = new MutationObserver(onEnv);
        this._mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      }
      const acts = { zin: () => this.zoom(1.3), zout: () => this.zoom(1 / 1.3),
        fitAsc: () => this.fitAsc(), fitAlloc: () => this.fitAlloc(), fitAll: () => this.fitAll() };
      this.host.querySelectorAll("[data-tree-act]").forEach(b =>
        b.onclick = () => { if (acts[b.dataset.treeAct]) acts[b.dataset.treeAct](); });
      this.host.querySelectorAll("[data-tree-jump]").forEach(b =>
        b.onclick = () => this.jump(+b.dataset.treeJump));
      const inp = this.host.querySelector(".tree-search");
      const note = this.host.querySelector(".tree-search-note");
      inp.addEventListener("change", () => {
        const q = inp.value.trim().toLowerCase();
        if (!q) return;
        const all = [...this.nodes.values()];
        const hit = all.find(n => n.name.toLowerCase() === q)
          || all.find(n => n.name.toLowerCase().includes(q));
        if (hit) { note.textContent = ""; this.jump(hit.id); }
        else note.textContent = "Not found: " + inp.value;
      });
    }
    destroy() {
      if (this._ro) { this._ro.disconnect(); this._ro = null; }
      if (this._mo) { this._mo.disconnect(); this._mo = null; }
      if (this.host && this.host._poe2TreeViewer === this)
        delete this.host._poe2TreeViewer;
      viewers.delete(this);
    }
    bounds(set) {
      let a = [1e9, 1e9, -1e9, -1e9];
      for (const n of this.nodes.values()) {
        if (set && !set.has(n.id)) continue;
        a = [Math.min(a[0], n.x), Math.min(a[1], n.y),
             Math.max(a[2], n.x), Math.max(a[3], n.y)];
      }
      return a;
    }
    fit(set, pad) {
      const r = this.cv.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      let b = this.bounds(set);
      if (set && this.hasAscNodes && this.ascAlloc.size) {
        b = [Math.min(b[0], -1250), Math.min(b[1], -1250),
             Math.max(b[2], 1250), Math.max(b[3], 1250)];
      }
      this.scale = Math.min(r.width / (b[2] - b[0] + pad),
        r.height / (b[3] - b[1] + pad));
      this.cx = (b[0] + b[2]) / 2; this.cy = (b[1] + b[3]) / 2;
      this.draw();
    }
    fitAsc() {
      const r = this.cv.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      const radius = 1720;
      this.scale = Math.max(0.004, Math.min(0.6, Math.min(r.width, r.height) / (radius * 2)));
      this.cx = 0; this.cy = 0;
      this.draw();
    }
    fitAlloc() {
      this.fit(new Set([...this.alloc, ...this.ascAlloc, ...this.roots]), 2600);
    }
    fitAll() { this.fit(null, 1200); }
    zoom(f, e) {
      const r = this.cv.getBoundingClientRect();
      if (e) {
        const mx = e.clientX - r.left - r.width / 2;
        const my = e.clientY - r.top - r.height / 2;
        this.cx += mx / this.scale; this.cy += my / this.scale;
        this.scale *= f;
        this.cx -= mx / this.scale; this.cy -= my / this.scale;
      } else this.scale *= f;
      this.scale = Math.max(0.004, Math.min(0.6, this.scale));
      this.draw();
    }
    jump(id) {
      const n = this.nodes.get(id);
      if (!n) return;
      this.hl = id; this.cx = n.x; this.cy = n.y;
      this.scale = Math.max(this.scale, n.inMedallion ? 0.14 : 0.055);
      this.draw(); this.showTip(n);
      if (this.cv && typeof this.cv.scrollIntoView === "function")
        this.cv.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    toScreen(n, r) {
      return [(n.x - this.cx) * this.scale + r.width / 2,
              (n.y - this.cy) * this.scale + r.height / 2];
    }
    draw() {
      const cv = this.cv, r = cv.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      const dpr = window.devicePixelRatio || 1;
      cv.width = r.width * dpr; cv.height = r.height * dpr;
      const c = cv.getContext("2d"), pal = this.palette(), tc = center();
      const detail = treeDetail(this.scale);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.lineCap = "round"; c.lineJoin = "round";
      const bg = c.createRadialGradient(r.width / 2, r.height * .42, 40,
        r.width / 2, r.height / 2, Math.hypot(r.width, r.height) * .62);
      bg.addColorStop(0, pal.core); bg.addColorStop(.55, pal.mid); bg.addColorStop(1, pal.edge);
      c.fillStyle = bg; c.fillRect(0, 0, r.width, r.height);
      const inView = (x, y, m) => x >= -m && y >= -m && x <= r.width + m && y <= r.height + m;
      const [ox, oy] = this.toScreen({ x: 0, y: 0 }, r);
      c.strokeStyle = pal.connector; c.globalAlpha = .13; c.lineWidth = 1;
      for (const wr of [3500, 7000, 10500]) {
        c.beginPath(); c.arc(ox, oy, wr * this.scale, 0, 7); c.stroke();
      }
      c.globalAlpha = 1;
      tc.drawCenterLayers(c, this, r, scheduleRedrawAll);
      tc.drawEdges(c, this, r, pal, detail, inView);
      tc.drawNodes(c, this, r, pal, detail, inView, iconImg,
        this.dimAtlas(false), this.dimAtlas(true), nodeRadius,
        { hoverId: this.hoverId, focusId: this.hl });
      if (typeof window !== "undefined" && window.POE2_LAB_HEATMAP
          && window.POE2_LAB_HEATMAP.drawOverlay)
        window.POE2_LAB_HEATMAP.drawOverlay(c, this, r, nodeRadius);
      const vg = c.createRadialGradient(r.width / 2, r.height / 2,
        Math.min(r.width, r.height) * .42, r.width / 2, r.height / 2,
        Math.hypot(r.width, r.height) * .58);
      vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, pal.vignette);
      c.fillStyle = vg; c.fillRect(0, 0, r.width, r.height);
    }
    nearest(e) {
      const r = this.cv.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      let best = null, bd = 20;
      for (const n of this.nodes.values()) {
        const [x, y] = this.toScreen(n, r);
        const d = Math.hypot(x - mx, y - my);
        if (d < bd) { bd = d; best = n; }
      }
      return best;
    }
    showTip(n) {
      const esc = this.ctx.esc, r = this.cv.getBoundingClientRect();
      const [x, y] = this.toScreen(n, r), on = this.isAlloc(n.id);
      const jewel = this.jewelByNode.get(n.id);
      this.tip.innerHTML = `<span class="tree-tip-kind">${
        n.asc ? "Ascendancy · " : ""}${esc(KIND[n.t])}${
        on ? " · allocated" : ""} · node ${n.id}</span><br>
        <b>${esc(n.name)}</b>`
        + (n.sd.length ? "<br>" + n.sd.map(esc).join("<br>") : "")
        + (jewel ? `<br><b>${esc(jewel.displayName || jewel.name || jewel.base)}</b><br>${
            (jewel.mods || []).map(esc).join("<br>")}` : "");
      this.tip.hidden = false;
      this.tip.style.left = Math.max(6, Math.min(r.width - 306, x + 14)) + "px";
      this.tip.style.top = Math.max(6, Math.min(r.height - 140, y + 14)) + "px";
    }
    move(e) {
      if (this.pointers.has(e.pointerId))
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pinch && this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > 0) {
          const target = this.pinch.scale * d / this.pinch.d;
          this.zoom(target / this.scale,
            { clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 });
        }
        return;
      }
      if (this.drag) {
        const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 3) this.drag.moved = true;
        if (this.drag.moved) {
          this.cx -= dx / this.scale; this.cy -= dy / this.scale;
          this.drag.x = e.clientX; this.drag.y = e.clientY;
          this.tip.hidden = true; this.draw(); return;
        }
      }
      if (e.pointerType === "mouse") {
        const n = this.nearest(e);
        const nextHover = n ? n.id : null;
        if (nextHover !== this.hoverId) { this.hoverId = nextHover; this.draw(); }
        if (n) this.showTip(n); else this.tip.hidden = true;
      }
    }
    pick(e) {
      const n = this.nearest(e);
      if (n) { this.hl = n.id; this.draw(); this.showTip(n); }
      else this.tip.hidden = true;
    }
  }

  function setHeatmapData(d) {
    if (typeof window !== "undefined" && window.POE2_LAB_HEATMAP && window.POE2_LAB_HEATMAP.setData)
      window.POE2_LAB_HEATMAP.setData(d);
    for (const v of viewers) if (v.cv && v.cv.isConnected) v.draw();
  }
  function focusNode(nodeId, preferredHost) {
    const id = +nodeId;
    if (!Number.isFinite(id)) return false;
    const list = [...viewers].filter(v => v.cv && v.cv.isConnected);
    const v = (preferredHost && list.find(x => x.host === preferredHost)) || list[list.length - 1];
    if (!v) return false;
    v.jump(id);
    return true;
  }
  function mountViewer(host, row, ctx) {
    if (!host || !hasTree(row)) return;
    host.hidden = false;
    expand(host, row, ctx || { esc: s => String(s == null ? "" : s) });
  }
  function destroyViewer(host) { pruneViewers(host); }

  return { cardHTML, listHTML, wire, rootIds, nodeRadius, hasTree,
    setHeatmapData, focusNode, mountViewer, destroyViewer };
})();
