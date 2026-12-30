"use strict";
/* Passive tree viewer (Wave A, Phương approved C+B hybrid
   2026-12-19): compact summary card in the result sheet; "Open full
   tree" lazy-loads tree-data.js + tree-icons.js (pinned PoB tree
   1_0, all ascendancy subtrees, real node icons bundled locally,
   no hotlink) and expands canvas + notables/keystones/jewels list.
   Clicking a list item jumps to and highlights the node; zoom via
   UI buttons, wheel and pinch; drag pans; hover/tap tooltip shows
   name + real stat lines; search jumps by name. Allocated nodes
   lit, unallocated dimmed; only the selected build's ascendancy
   subtree is drawn, as in game. Presentation only: the allocated
   sets come from the Generate row (PoB echo), nothing recalculates.
   Visual (Owner 2026-12-24, tree ugly): radial vignette backdrop,
   unallocated dim + desaturated (pre-rendered grey icon atlas),
   allocated gold (main) / cyan (ascendancy + weapon-set-only)
   glow edges + node rings, ascendancy cluster halo. Colours are
   --tree-* tokens in styles.css (dark + light); interaction and
   data unchanged.
   Orientation (UAT defect 2, 2026-12-22): PoB treeToScreen is
   y*scale+offset with screen y down (PassiveTreeView.lua), so
   canvas y = PoB y unnegated — Witch start y<0 north, Duelist
   y>0 south. Class/ascendancy start nodes are roots: they are
   not in the allocated id sets, but render allocated (lit node,
   lit edges to allocated neighbours, tooltip, fit-allocated). */
window.POE2_TREE = (() => {
  const KIND = { n: "Passive", o: "Notable", k: "Keystone",
    s: "Jewel socket", c: "Class start", a: "Ascendancy start" };
  const BASE_R = { n: 3, o: 5.6, k: 7.4, s: 6.4, c: 6.4, a: 6.4 };
  /* Owner 2026-12-24: nodes overlapped whole-tree. Screen radius
     follows zoom (detail ~0.49 at whole-tree scale .027, 1 near
     .075, capped deep zoom); allocated slightly larger so the
     path/notables stay legible without becoming blobs. */
  const treeDetail = scale => Math.max(.28, Math.min(2.1,
    Math.pow(Math.max(scale, .004) / .075, .7)));
  const nodeRadius = (type, scale, on) => (BASE_R[type] || 3)
    * treeDetail(scale) * (on ? 1.13 : .8);
  let loadPromise = null, data = null, iconImg = null;
  let openKey = null; /* row key whose tree is expanded (survives
                         re-renders of the sheet) */
  const viewers = new Set();
  function pruneViewers(host) {
    for (const v of [...viewers]) {
      if (!v.cv || !v.cv.isConnected || (host && v.host === host))
        v.destroy();
    }
    if (host && host._poe2TreeViewer) host._poe2TreeViewer.destroy();
  }

  const rowKey = row => row
    ? [row.ascendancy || "", (row.allocatedNodeIds || []).length,
       (row.allocatedNodeIds || [])[0] || 0,
       (row.allocatedAscendancyNodeIds || []).join(","),
       row.label || ""].join("|") : "";
  const hasTree = row => !!(row && Array.isArray(row.allocatedNodeIds)
    && row.allocatedNodeIds.length);

  /* Root (start) node ids for a row: [ascendancy start?, class
     start?]. The row carries ascendancy, not class, and the six
     class starts are shared between paired classes; each
     ascendancy start links to exactly one class start, which
     identifies it (Abyssal Lich via TD.ascAlias -> Lich). With
     no usable ascendancy, fall back to allocated adjacency: the
     class start linked to an allocated node, and the ascendancy
     start linked to an allocated ascendancy node. */
  function rootIds(row, TD) {
    if (!row || !TD) return [];
    const alloc = new Set(row.allocatedNodeIds || []);
    const ascAlloc = new Set(row.allocatedAscendancyNodeIds || []);
    const ascName = TD.ascAlias[row.ascendancy] || row.ascendancy;
    const byId = new Map(TD.nodes.map(n => [n[0], n]));
    let ascStart = ascName
      ? TD.nodes.find(n => n[3] === "a" && n[5] === ascName) : null;
    if (!ascStart && ascAlloc.size)
      ascStart = TD.nodes.find(n => n[3] === "a"
        && n[8].some(id => ascAlloc.has(id)));
    const roots = [];
    if (ascStart) {
      roots.push(ascStart[0]);
      for (const id of ascStart[8]) {
        const m = byId.get(id);
        if (m && m[3] === "c") roots.push(id);
      }
    }
    if (!roots.some(id => byId.get(id)[3] === "c"))
      for (const n of TD.nodes)
        if (n[3] === "c" && n[8].some(id => alloc.has(id)))
          roots.push(n[0]);
    return roots;
  }

  function wsCountsHTML(row, ctx) {
    const esc = ctx.esc, pts = (row && row.points) || {};
    const ta = row && row.treeAlloc;
    if (!row) return "";
    if (!ta || !Array.isArray(ta.global))
      return `<p class="note">Weapon-set tree points not stored in
        this result — re-run Generate. No counts are guessed.</p>`;
    const used = Array.isArray(pts.weaponSetUsed)
      ? pts.weaponSetUsed : [ta.set1.length, ta.set2.length, 0];
    const max = pts.weaponSetMax || 24;
    const view = ctx.treeSetView || "combined";
    const btn = (id, label) => `<button type="button"
      data-tree-set="${id}" aria-pressed="${view === id}">${label}</button>`;
    return `<div class="tree-ws">
      <span class="ws-tabs tree-tabs" role="group"
        aria-label="Passive tree weapon-set view">
        ${btn("combined", "Combined")}${btn("set1", "Set 1")}${btn("set2", "Set 2")}${(pts.weaponSetCount || 2) > 2 ? btn("set3", "Set 3") : ""}
      </span>
      <span class="note">${esc(pts.regularUsed)} paid · global ${
        esc(pts.globalUsed ?? ta.global.length)} · Set 1 ${
        esc(used[0])}/${esc(max)} · Set 2 ${esc(used[1])}/${esc(max)}${
        (pts.weaponSetCount || 2) > 2
          ? ` · Set 3 ${esc(used[2] || 0)}/${esc(max)}` : ""}
        · shared ${esc(pts.weaponSetShared ?? 0)}${
        !used[0] && !used[1] && !used[2] ? " · global-only" : ""}${
        (pts.weaponSetCount || 2) > 2
          ? " · Set 3 modelled" : ""}</span></div>`;
  }
  function cardHTML(row, ctx) {
    const esc = ctx.esc, pts = (row && row.points) || {};
    const ks = ((row && row.keystones) || []).map(k => typeof k === "string" ? k : (k && k.name))
      .filter(Boolean);
    const jewels = (row && row.jewels) || [];
    const asc = (row && row.ascendancy) || ctx.ascendancy || null;
    let action;
    if (!row) action = `<p class="note">Run Generate and select a
      build — its calculated passive tree appears here.</p>`;
    else if (!hasTree(row)) action = `<p class="note">This result
      predates the tree viewer (no allocated node ids stored) —
      re-run Generate to see its passive tree. No tree is guessed.</p>`;
    else {
      const open = openKey === rowKey(row);
      action = `<div class="tree-actions">
        <button type="button" class="outline" data-tree-open
          aria-expanded="${open}">${open ? "Close full tree"
          : "Open full tree"}</button>
        <span class="note">Canvas + notables list; tree data loads
        on first open.</span></div>
        <div class="tree-expand" ${open ? "" : "hidden"}></div>`;
    }
    if (!row) return action;
    return `
    <div class="chips"><span class="chip">${row
      ? esc(pts.regularUsed) + " / " + esc(pts.regularBudget)
      : "— / 113"} points</span>
    <span class="chip">Ascendancy ${row
      ? esc(pts.ascendancyUsed) + " / " + esc(pts.ascendancyBudget)
      : "— / 8"}</span>
    <span class="chip">${row ? "Variant: " + esc(row.tree || "—")
      : "Variant: open — calculated"}</span>
    ${ks.length ? `<span class="chip">Keystone: ${esc(ks.join(", "))}</span>` : ""}
    ${jewels.length ? `<span class="chip">Jewels: ${esc(jewels.map(
      j => j.displayName || j.name || j.base).join(", "))}</span>` : ""}
    </div>
    <div class="inset"><b>${asc && ctx.icon
      ? ctx.icon("ascendancies", asc, 24) + " " : ""}Ascendancy</b>
      <p>${asc ? esc(asc) + " — allocated nodes are lit in the tree below."
              : "No ascendancy pinned yet."}</p></div>
    ${wsCountsHTML(row, ctx)}
    ${action}
    <p class="note">Generate ranks DPS / balanced / defence full-tree
    variants (113/113 points at level 90); the tree stays an Open
    axis unless pinned.</p>`;
  }

  function listHTML(row, TD, esc, view) {
    const byId = new Map(TD.nodes.map(n => [n[0], n]));
    const alloc = new Set(row.allocatedNodeIds || []);
    const ascAlloc = new Set(row.allocatedAscendancyNodeIds || []);
    const jewelByNode = new Map((row.jewels || [])
      .map(j => [j.nodeId, j]));
    const item = (n, kind, extra) => `
      <button type="button" class="tree-list-item"
        data-tree-jump="${n[0]}">
        <span class="tree-list-kind">${esc(kind)}</span>
        <b>${esc(n[5])}</b>
        ${n[6] ? `<span class="tree-list-stats">${esc(
          n[6].split("\n").join(" · "))}</span>` : ""}
        ${extra || ""}</button>`;
    const pick = (ids, types) => [...ids].map(id => byId.get(id))
      .filter(n => n && types.includes(n[3]))
      .sort((a, b) => a[5].localeCompare(b[5]));
    const sockets = pick(alloc, "s").map(n => {
      const j = jewelByNode.get(n[0]);
      return item(n, "Jewel socket", j
        ? `<span class="tree-list-stats">${esc(
            j.displayName || j.name || j.base)}${
            j.provenance ? " (" + esc(j.provenance) + ")" : ""}: ${esc(
            (j.mods || []).join(" · "))}</span>` : "");
    });
    const keystones = pick(alloc, "k").map(n => item(n, "Keystone"));
    const notables = pick(alloc, "o").map(n => item(n, "Notable"));
    const ascNotables = pick(ascAlloc, "ok")
      .map(n => item(n, "Ascendancy notable"));
    const section = (title, items) => items.length
      ? `<h3>${title} (${items.length})</h3>${items.join("")}` : "";
    const ta = row.treeAlloc || {};
    const only = (ids, other) => pick(new Set((ids || [])
      .filter(id => !(other || []).includes(id))), "okns");
    const diff = section("Only in Set 1", only(ta.set1, ta.set2))
      + section("Only in Set 2", only(ta.set2, ta.set1))
      + section("Only in Set 3", only(ta.set3, ta.set1));
    return diff + section("Jewel sockets", sockets)
      + section("Keystones", keystones)
      + section("Notables", notables)
      + section("Ascendancy notables", ascNotables)
      || `<p class="note">No notables allocated.</p>`;
  }

  function assetVersionQuery() {
    const scripts = typeof document !== "undefined" ? document.scripts : null;
    if (scripts) {
      for (let i = 0; i < scripts.length; i++) {
        const src = scripts[i].getAttribute
          ? (scripts[i].getAttribute("src") || scripts[i].src || "")
          : (scripts[i].src || "");
        const m = /(?:^|\/)tree\.js(\?v=[^&#]+)/i.exec(src);
        if (m) return m[1];
      }
    }
    if (typeof window !== "undefined" && window.POE2_ASSET_V)
      return "?v=" + encodeURIComponent(window.POE2_ASSET_V);
    if (typeof window !== "undefined" && window.POE2_VERSION) {
      const v = typeof window.POE2_VERSION === "string"
        ? window.POE2_VERSION
        : (window.POE2_VERSION.ASSET_V || window.POE2_VERSION.assetHash || "");
      if (v) return "?v=" + encodeURIComponent(v);
    }
    return "";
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
      const q = assetVersionQuery();
      loadPromise = Promise.all([load("tree-data.js" + q),
        load("tree-icons.js" + q)]).then(() => {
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
      b.onclick = () => ctx.onTreeSetView
        && ctx.onTreeSetView(b.dataset.treeSet));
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
    if (host.dataset.ready === rowKey(row) + "|" + (ctx.treeSetView || "combined")) {
      if (host.__viewer) host.__viewer.draw();
      return;
    }
    if (host.__viewer) { host.__viewer.destroy(); host.__viewer = null; }
    pruneViewers(host);
    host.innerHTML = `<p class="note" role="status">Loading passive
      tree data…</p>`;
    loadData().then(TD => {
      if (!host.isConnected) return;
      pruneViewers(host);
      host.dataset.ready = rowKey(row) + "|" + (ctx.treeSetView || "combined");
      host.innerHTML = `
      <div class="tree-tools">
        <span class="tree-zoom-group" role="group" aria-label="Tree zoom">
        <button type="button" class="tree-zoom-btn" data-tree-act="zin"
          aria-label="Zoom in" title="Zoom in">+</button>
        <button type="button" class="tree-zoom-btn" data-tree-act="zout"
          aria-label="Zoom out" title="Zoom out">−</button></span>
        <button type="button" class="tree-fit-btn"
          data-tree-act="fitAlloc">Fit allocated</button>
        <button type="button" class="tree-fit-btn"
          data-tree-act="fitAll">Whole tree</button>
        <input type="search" class="tree-search"
          placeholder="Search passive by name, Enter to jump"
          aria-label="Search passive by name">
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
      <p class="note">Allocated lit, unallocated dimmed. Drag to pan,
      scroll or pinch to zoom, hover/tap a node for its stats.
      Tree ${ctx.esc(TD.v)} from pinned Path of Building data
      (${ctx.esc(TD.pob)}): main tree + ${ctx.esc(row.ascendancy || "")}
      ascendancy subtree shown, other ascendancies hidden as in game;
      background-only nodes not drawn. Node icons bundled locally.</p>`;
      host.__viewer = new Viewer(host, row, TD, ctx);
    }).catch(() => {
      host.innerHTML = `<p class="note" role="alert">Passive tree
        data failed to load — check the connection and reopen.
        No tree is guessed.</p>`;
    });
  }

  class Viewer {
    constructor(host, row, TD, ctx) {
      pruneViewers(host);
      this.host = host; this.row = row; this.TD = TD; this.ctx = ctx;
      this.cv = host.querySelector(".tree-canvas");
      this.tip = host.querySelector(".tree-tip");
      this._ro = null; this._mo = null;
      viewers.add(this);
      if (this.host) this.host._poe2TreeViewer = this;
      this.alloc = new Set(row.allocatedNodeIds || []);
      const ta = row.treeAlloc || {};
      this.wsSets = { global: new Set(ta.global || []),
        set1: new Set(ta.set1 || []), set2: new Set(ta.set2 || []),
        set3: new Set(ta.set3 || []) };
      this.view = ctx.treeSetView || "combined";
      this.ascAlloc = new Set(row.allocatedAscendancyNodeIds || []);
      this.roots = new Set(rootIds(row, TD));
      const ascName = TD.ascAlias[row.ascendancy] || row.ascendancy;
      this.nodes = new Map();
      for (const n of TD.nodes) {
        const asc = n[4] >= 0 ? TD.asc[n[4]] : null;
        if (asc && asc !== ascName && !this.ascAlloc.has(n[0]))
          continue;
        this.nodes.set(n[0], { id: n[0], x: n[1], y: n[2], t: n[3],
          asc, name: n[5], sd: n[6] ? n[6].split("\n") : [],
          icon: n[7], links: n[8] });
      }
      this.edges = [];
      const seen = new Set();
      for (const n of this.nodes.values()) for (const lid of n.links) {
        const m = this.nodes.get(lid);
        /* PoB draws no connector across an ascendancy boundary
           (PassiveTree.lua: ascendancyName differs) — in
           particular no long class-start <-> ascendancy-start
           line, even though both roots render allocated. */
        if (!m || n.asc !== m.asc) continue;
        const k = n.id < lid ? n.id + "_" + lid : lid + "_" + n.id;
        if (seen.has(k)) continue;
        seen.add(k);
        this.edges.push([n, m, this.isAlloc(n.id) && this.isAlloc(lid)]);
      }
      const ascNodes = [...this.nodes.values()].filter(n => n.asc);
      this.ascCenter = ascNodes.length ? {
        x: ascNodes.reduce((a, n) => a + n.x, 0) / ascNodes.length,
        y: ascNodes.reduce((a, n) => a + n.y, 0) / ascNodes.length,
        r: Math.max(...ascNodes.map(n => Math.hypot(
          n.x - ascNodes[0].x, n.y - ascNodes[0].y))) } : null;
      this.jewelByNode = new Map((row.jewels || [])
        .map(j => [j.nodeId, j]));
      this.scale = 0.02; this.cx = 0; this.cy = 0; this.hl = null;
      this.pointers = new Map(); this.pinch = null; this.drag = null;
      this.bind();
      requestAnimationFrame(() => this.fitAlloc());
    }
    isAlloc(id) {
      return this.alloc.has(id) || this.ascAlloc.has(id)
        || this.roots.has(id);
    }
    inView(id) {
      if (this.view === "combined" || this.ascAlloc.has(id)
          || this.roots.has(id)) return this.isAlloc(id);
      return this.wsSets.global.has(id)
        || this.wsSets[this.view].has(id);
    }
    modeColor(id, asc) {
      if (asc || ((this.wsSets.set1.has(id)
          || this.wsSets.set2.has(id) || this.wsSets.set3.has(id))
          && !this.wsSets.global.has(id)))
        return this.pal.cyan;
      return this.pal.gold;
    }
    palette() {
      const g = v => this.css(v);
      return this.pal = { core: g("--tree-bg-core"),
        mid: g("--tree-bg-mid"), edge: g("--tree-bg-edge"),
        vignette: g("--tree-vignette"), connector: g("--tree-edge"),
        gold: g("--tree-gold"), goldBright: g("--tree-gold-bright"),
        cyan: g("--tree-cyan"), ring: g("--tree-ring"),
        nodeBg: g("--tree-node-bg"), good: g("--good"),
        light: document.documentElement.dataset.theme === "light" };
    }
    /* Desaturated copy of the icon atlas, rendered once per theme
       (per-node canvas filter would lag pan/zoom). */
    dimAtlas() {
      const theme = document.documentElement.dataset.theme || "dark";
      if (this._dim && this._dimTheme === theme) return this._dim;
      if (!iconImg || !iconImg.complete || !iconImg.naturalWidth)
        return null;
      const cv = document.createElement("canvas");
      cv.width = iconImg.naturalWidth;
      cv.height = iconImg.naturalHeight;
      const c = cv.getContext("2d");
      c.filter = theme === "light"
        ? "grayscale(85%) brightness(1.12) contrast(.88)"
        : "grayscale(90%) brightness(.62) contrast(.95)";
      c.drawImage(iconImg, 0, 0);
      this._dimTheme = theme;
      return this._dim = cv;
    }
    css(v) {
      return getComputedStyle(document.documentElement)
        .getPropertyValue(v).trim();
    }
    bind() {
      const cv = this.cv;
      cv.addEventListener("pointerdown", e => {
        cv.setPointerCapture(e.pointerId);
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.pointers.size === 2) {
          const [a, b] = [...this.pointers.values()];
          this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y),
            scale: this.scale };
          this.drag = null;
        } else this.drag = { x: e.clientX, y: e.clientY, moved: false };
      });
      cv.addEventListener("pointermove", e => this.move(e));
      const up = e => {
        if (this.drag && !this.drag.moved && this.pointers.size === 1)
          this.pick(e);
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
      if (typeof ResizeObserver !== "undefined") {
        this._ro = new ResizeObserver(() => {
          if (!this.cv || !this.cv.isConnected) { this.destroy(); return; }
          this.draw();
        });
        this._ro.observe(cv.parentElement);
      }
      if (typeof MutationObserver !== "undefined") {
        this._mo = new MutationObserver(() => {
          if (!this.cv || !this.cv.isConnected) { this.destroy(); return; }
          this.draw();
        });
        this._mo.observe(document.documentElement,
          { attributes: true, attributeFilter: ["data-theme"] });
      }
      this.host.querySelectorAll("[data-tree-act]").forEach(b =>
        b.onclick = () => {
          const act = b.dataset.treeAct;
          if (act === "zin") this.zoom(1.3);
          else if (act === "zout") this.zoom(1 / 1.3);
          else if (act === "fitAlloc") this.fitAlloc();
          else if (act === "fitAll") this.fitAll();
        });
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
      const b = this.bounds(set);
      this.scale = Math.min(r.width / (b[2] - b[0] + pad),
        r.height / (b[3] - b[1] + pad));
      this.cx = (b[0] + b[2]) / 2; this.cy = (b[1] + b[3]) / 2;
      this.draw();
    }
    fitAlloc() {
      this.fit(new Set([...this.alloc, ...this.ascAlloc,
        ...this.roots]), 2600);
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
      this.scale = Math.max(this.scale, 0.055);
      this.draw(); this.showTip(n);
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
      const c = cv.getContext("2d"), pal = this.palette();
      const detail = treeDetail(this.scale);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.lineCap = "round"; c.lineJoin = "round";
      /* Backdrop: radial core -> edge, world guide rings,
         ascendancy halo, corner vignette (last). */
      const bg = c.createRadialGradient(r.width / 2, r.height * .42,
        40, r.width / 2, r.height / 2,
        Math.hypot(r.width, r.height) * .62);
      bg.addColorStop(0, pal.core); bg.addColorStop(.55, pal.mid);
      bg.addColorStop(1, pal.edge);
      c.fillStyle = bg; c.fillRect(0, 0, r.width, r.height);
      const inView = (x, y, m) => x >= -m && y >= -m
        && x <= r.width + m && y <= r.height + m;
      const [ox, oy] = this.toScreen({ x: 0, y: 0 }, r);
      c.strokeStyle = pal.connector; c.globalAlpha = .13;
      c.lineWidth = 1;
      for (const wr of [3500, 7000, 10500]) {
        c.beginPath(); c.arc(ox, oy, wr * this.scale, 0, 7); c.stroke();
      }
      c.globalAlpha = 1;
      if (this.ascCenter) {
        const [ax, ay] = this.toScreen(this.ascCenter, r);
        const ar = Math.max(42, this.ascCenter.r * this.scale * 1.15);
        if (inView(ax, ay, ar)) {
          const halo = c.createRadialGradient(ax, ay, 8, ax, ay, ar);
          const rgb = pal.cyan.match(/[0-9a-f]{2}/gi)
            .map(h => parseInt(h, 16)).join(",");
          halo.addColorStop(0, `rgba(${rgb},${pal.light ? .16 : .20})`);
          halo.addColorStop(1, `rgba(${rgb},0)`);
          c.save(); c.fillStyle = halo;
          c.beginPath(); c.arc(ax, ay, ar, 0, 7); c.fill(); c.restore();
        }
      }
      /* Edges: unallocated hairlines, allocated glow underlay +
         bright core; allocated-but-other-set stays faint. */
      for (const pass of [0, 1, 2])
        for (const [n, m, on] of this.edges) {
          const lit = on && this.inView(n.id) && this.inView(m.id);
          if ((pass === 0) === lit) continue;
          const [ax, ay] = this.toScreen(n, r);
          const [bx, by] = this.toScreen(m, r);
          if (!inView(ax, ay, 60) && !inView(bx, by, 60)) continue;
          if (!lit) {
            c.strokeStyle = on ? this.modeColor(n.id, n.asc)
              : pal.connector;
            c.globalAlpha = on ? .16 : (pal.light ? .30 : .34);
            c.lineWidth = (on ? 1.6 : 1) * Math.min(1, detail + .25);
          } else if (pass === 1) {
            c.strokeStyle = this.modeColor(n.id, n.asc);
            c.globalAlpha = pal.light ? .34 : .30;
            c.lineWidth = 7 * Math.min(1.15, detail);
          } else {
            c.strokeStyle = this.modeColor(n.id, n.asc);
            c.globalAlpha = 1;
            c.lineWidth = 3.2 * Math.min(1.15, detail + .15);
          }
          c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
        }
      c.globalAlpha = 1;
      /* Nodes: unallocated first (dim, desaturated, thin ring),
         allocated on top (full icon, gold/cyan ring + glow);
         big nodes inner ring, ascendancy dashed outer ring. */
      const cell = this.TD.iconCell, cols = this.TD.iconCols;
      const dim = this.dimAtlas();
      const shape = (n, x, y, rad) => {
        c.beginPath();
        if (n.t === "k") {
          c.moveTo(x, y - rad * 1.3); c.lineTo(x + rad * 1.3, y);
          c.lineTo(x, y + rad * 1.3); c.lineTo(x - rad * 1.3, y);
          c.closePath();
        } else c.arc(x, y, rad, 0, 7);
      };
      for (const pass of [0, 1]) for (const n of this.nodes.values()) {
        const on = this.inView(n.id);
        if ((pass === 1) !== on) continue;
        const [x, y] = this.toScreen(n, r);
        if (!inView(x, y, 44)) continue;
        const big = n.t !== "n", col = this.modeColor(n.id, n.asc);
        const rad = nodeRadius(n.t, this.scale, on);
        shape(n, x, y, rad + Math.min(1.6, .35 + detail * .8));
        c.fillStyle = pal.nodeBg;
        c.globalAlpha = on ? .96 : .62; c.fill(); c.globalAlpha = 1;
        const img = on ? iconImg : (dim || iconImg);
        if (n.icon >= 0 && img && img.complete !== false
            && (img.naturalWidth || img.width)
            && rad >= (on || big ? 3.2 : 5)) {
          const size = rad * 1.92;
          c.save(); shape(n, x, y, rad); c.clip();
          c.globalAlpha = on ? 1 : (pal.light ? .38 : .46);
          c.drawImage(img, (n.icon % cols) * cell,
            Math.floor(n.icon / cols) * cell, cell, cell,
            x - size / 2, y - size / 2, size, size);
          c.restore();
        } else {
          shape(n, x, y, rad * (on ? .62 : .5));
          c.fillStyle = on ? col : pal.ring;
          c.globalAlpha = on ? .95 : .5; c.fill(); c.globalAlpha = 1;
        }
        c.save();
        if (on) { c.shadowColor = col;
          c.shadowBlur = 9 * Math.min(1, detail); }
        shape(n, x, y, rad); c.strokeStyle = on ? col : pal.ring;
        c.globalAlpha = on ? 1 : (big ? (pal.light ? .6 : .85) : .5);
        c.lineWidth = (on ? 2.3 : (big ? 1.5 : 1))
          * Math.min(1, .45 + detail * .55);
        c.stroke(); c.restore();
        if (big && rad >= 4) {
          shape(n, x, y, rad * .8);
          c.strokeStyle = on ? pal.goldBright : pal.ring;
          c.globalAlpha = on ? .55 : .35; c.lineWidth = 1;
          c.stroke(); c.globalAlpha = 1;
        }
        if (n.t === "s" && rad >= 3.5) {
          c.beginPath(); c.arc(x, y, rad * .45, 0, 7);
          c.strokeStyle = on ? col : pal.ring;
          c.globalAlpha = on ? 1 : .6; c.lineWidth = 2;
          c.stroke(); c.globalAlpha = 1;
        }
        if (on && (n.t === "c" || n.t === "a" || n.asc)) {
          c.beginPath();
          c.arc(x, y, rad + Math.max(2, 4.5 * detail), 0, 7);
          c.strokeStyle = col; c.globalAlpha = .75; c.lineWidth = 1.4;
          if (n.asc) c.setLineDash([4, 3]);
          c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
        }
        if (this.hl === n.id) {
          c.beginPath(); c.arc(x, y, rad + 8, 0, 7);
          c.strokeStyle = pal.good; c.lineWidth = 2.5; c.stroke();
          c.beginPath(); c.arc(x, y, rad + 12, 0, 7);
          c.globalAlpha = .5; c.stroke(); c.globalAlpha = 1;
        }
      }
      if (typeof window !== "undefined" && window.POE2_LAB_HEATMAP
          && window.POE2_LAB_HEATMAP.drawOverlay)
        window.POE2_LAB_HEATMAP.drawOverlay(c, this, r, nodeRadius);
      const vg = c.createRadialGradient(r.width / 2, r.height / 2,
        Math.min(r.width, r.height) * .42, r.width / 2, r.height / 2,
        Math.hypot(r.width, r.height) * .58);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, pal.vignette);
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
      const esc = this.ctx.esc;
      const r = this.cv.getBoundingClientRect();
      const [x, y] = this.toScreen(n, r);
      const on = this.isAlloc(n.id);
      const jewel = this.jewelByNode.get(n.id);
      this.tip.innerHTML = `<span class="tree-tip-kind">${
        n.asc ? "Ascendancy · " : ""}${esc(KIND[n.t])}${
        on ? " · allocated" : ""} · node ${n.id}</span><br>
        <b>${esc(n.name)}</b>`
        + (n.sd.length ? "<br>" + n.sd.map(esc).join("<br>") : "")
        + (jewel ? `<br><b>${esc(jewel.displayName || jewel.name
            || jewel.base)}</b><br>${(jewel.mods || []).map(esc)
            .join("<br>")}` : "");
      this.tip.hidden = false;
      this.tip.style.left = Math.max(6,
        Math.min(r.width - 306, x + 14)) + "px";
      this.tip.style.top = Math.max(6,
        Math.min(r.height - 140, y + 14)) + "px";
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
        const dx = e.clientX - this.drag.x;
        const dy = e.clientY - this.drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 3) this.drag.moved = true;
        if (this.drag.moved) {
          this.cx -= dx / this.scale; this.cy -= dy / this.scale;
          this.drag.x = e.clientX; this.drag.y = e.clientY;
          this.tip.hidden = true; this.draw(); return;
        }
      }
      if (e.pointerType === "mouse") {
        const n = this.nearest(e);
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

  return { cardHTML, listHTML, wire, rootIds, nodeRadius,
    setHeatmapData, focusNode, mountViewer };
})();
