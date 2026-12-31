"use strict";
/* PoE 2 passive tree center medallion & ascendancy projection helper.
 * Draw order (PoB2 PassiveTreeView.lua L698-751):
 *   1. Portrait classes-<slug>.webp (3000x3000 @ (0,0))
 *   2. Dark readability scrim (only when ascendancy nodes are present)
 *   3. BGTreeActive (4000x4000 @ (0,0), rotated to BASE class start node)
 *   4. BGTree ornate bronze ring (4000x4000 @ (0,0))
 * Dual-theme guard: inside the dark portrait (r < 1280), ascendancy edges
 * and unallocated nodes use medallion-specific antique gold/cyan contrast. */
window.POE2_TREE_CENTER = (() => {
  const MEDALLION_RADIUS = 1280;
  const START_NODE_TO_CLASS = {
    44683: "shadow",
    47175: "warrior",
    50459: "ranger",
    50986: "duelist",
    54447: "witch",
    61525: "druid",
  };
  const MEDALLION_PAL = {
    edgeOff: "#d4b472",
    edgeOtherSet: "#7be3f2",
    edgeOn: "#5ce6f7",
    nodeBg: "#0b0f17",
    ringOff: "#e0c486",
    ringInnerOff: "#f0ddb0",
    activeOn: "#5ce6f7",
    startGlow: "#ffe296",
    pillBg: "rgba(10, 14, 22, 0.86)",
    pillBorder: "rgba(218, 182, 108, 0.72)",
    pillActiveBorder: "#5ce6f7",
    pillText: "#f6ecd4",
  };
  const INVALID_LABELS = new Set(["", "none", "open", "null", "undefined"]);
  const imgCache = new Map();
  let lookupCache = null;
  let lookupMetaRef = null;

  function cleanLabel(v) {
    if (v == null) return null;
    const s = String(v).trim();
    return INVALID_LABELS.has(s.toLowerCase()) ? null : s;
  }

  function getMeta() {
    return (typeof window !== "undefined" && window.POE2_TREE_CENTER_META) || null;
  }

  function getLookups(meta) {
    if (!meta) return { classes: new Map(), ascendancies: new Map() };
    if (lookupCache && lookupMetaRef === meta) return lookupCache;
    const classes = new Map();
    const ascendancies = new Map();
    for (const [k, v] of Object.entries(meta.classes || {}))
      classes.set(k.toLowerCase(), { key: k, spec: v });
    for (const [k, v] of Object.entries(meta.ascendancies || {}))
      ascendancies.set(k.toLowerCase(), { key: k, spec: v });
    lookupMetaRef = meta;
    lookupCache = { classes, ascendancies };
    return lookupCache;
  }

  function assetVersionQuery() {
    const scripts = typeof document !== "undefined" ? document.scripts : null;
    if (scripts) {
      for (let i = 0; i < scripts.length; i++) {
        const src = scripts[i].getAttribute
          ? (scripts[i].getAttribute("src") || scripts[i].src || "")
          : (scripts[i].src || "");
        const m = /(?:^|\/)(?:tree-center|tree)\.js(\?v=[^&#]+)/i.exec(src);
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

  function makeAscResult(entry, classes) {
    const asc = entry.spec;
    const clsEntry = asc.baseClass ? classes.get(asc.baseClass.toLowerCase()) : null;
    return {
      kind: "asc",
      label: entry.key,
      portraitSlug: asc.slug || null,
      treeAscName: asc.treeAscName || entry.key,
      baseClass: asc.baseClass || null,
      classStartNodeId: clsEntry ? clsEntry.spec.startNodeId : null,
      ascStartNodeId: asc.startNodeId || null,
      cx: Number(asc.cx) || 0,
      cy: Number(asc.cy) || 0,
      scale: Number(asc.scale) || 0.85,
      hasAsc: true,
    };
  }

  function inferClassStartFromRow(row, TD, roots) {
    if (Array.isArray(roots)) {
      for (const id of roots) {
        if (START_NODE_TO_CLASS[id]) return { id, slug: START_NODE_TO_CLASS[id] };
      }
    }
    if (row && TD && Array.isArray(row.allocatedNodeIds) && row.allocatedNodeIds.length) {
      const alloc = new Set(row.allocatedNodeIds);
      for (const n of TD.nodes || []) {
        if (START_NODE_TO_CLASS[n[0]] && Array.isArray(n[8]) && n[8].some(lid => alloc.has(lid)))
          return { id: n[0], slug: START_NODE_TO_CLASS[n[0]] };
      }
    }
    return null;
  }

  function resolveCenterSpec(row, ctx, TD, roots) {
    const meta = getMeta();
    const { classes, ascendancies } = getLookups(meta);
    const empty = {
      kind: "ring", label: "", portraitSlug: null, treeAscName: null,
      baseClass: null, classStartNodeId: null, ascStartNodeId: null,
      cx: 0, cy: 0, scale: 1, hasAsc: false,
    };
    if (!meta) return empty;

    const rawAsc = cleanLabel(row && row.ascendancy) || cleanLabel(ctx && ctx.ascendancy);
    if (rawAsc) {
      const hit = ascendancies.get(rawAsc.toLowerCase());
      if (hit) return makeAscResult(hit, classes);
      const alias = TD && TD.ascAlias && TD.ascAlias[rawAsc];
      if (alias && ascendancies.has(alias.toLowerCase()))
        return makeAscResult(ascendancies.get(alias.toLowerCase()), classes);
    }

    if (TD && Array.isArray(roots) && roots.length) {
      const rootSet = new Set(roots);
      for (const n of TD.nodes || []) {
        if (n[3] === "a" && rootSet.has(n[0])) {
          const nm = cleanLabel(n[5]);
          const hit = nm && ascendancies.get(nm.toLowerCase());
          if (hit) return makeAscResult(hit, classes);
        }
      }
    }

    const rawCls = cleanLabel(row && (row.className || row.class))
      || cleanLabel(ctx && (ctx.className || ctx.class));
    if (rawCls) {
      const clsHit = classes.get(rawCls.toLowerCase());
      if (clsHit) {
        return {
          kind: "class",
          label: clsHit.key,
          portraitSlug: clsHit.spec.slug || null,
          treeAscName: null,
          baseClass: clsHit.key,
          classStartNodeId: clsHit.spec.startNodeId || null,
          ascStartNodeId: null,
          cx: 0, cy: 0, scale: 1, hasAsc: false,
        };
      }
    }

    const inferred = inferClassStartFromRow(row, TD, roots);
    if (inferred) {
      return {
        kind: "inferred",
        label: inferred.slug,
        portraitSlug: inferred.slug,
        treeAscName: null,
        baseClass: inferred.slug,
        classStartNodeId: inferred.id,
        ascStartNodeId: null,
        cx: 0, cy: 0, scale: 1, hasAsc: false,
      };
    }

    return empty;
  }

  function projectCoords(rawX, rawY, spec, isMatchingAsc) {
    if (isMatchingAsc && spec && spec.hasAsc) {
      return {
        x: (rawX - spec.cx) * spec.scale,
        y: (rawY - spec.cy) * spec.scale,
      };
    }
    return { x: rawX, y: rawY };
  }

  function isInsideMedallion(x, y) {
    return Math.hypot(x, y) < MEDALLION_RADIUS;
  }

  function computeActiveAngle(spec, nodeMap, TD) {
    const startId = spec && spec.classStartNodeId;
    if (!startId) return null;
    const mapped = nodeMap && nodeMap.get ? nodeMap.get(startId) : null;
    if (mapped && Number.isFinite(mapped.x) && Number.isFinite(mapped.y))
      return Math.PI / 2 + Math.atan2(mapped.y, mapped.x);
    if (TD && Array.isArray(TD.nodes)) {
      const raw = TD.nodes.find(n => n[0] === startId);
      if (raw) return Math.PI / 2 + Math.atan2(raw[2], raw[1]);
    }
    return null;
  }

  function getCachedImage(url, onLoad) {
    if (!url || typeof Image === "undefined") return null;
    let entry = imgCache.get(url);
    if (!entry) {
      const img = new Image();
      entry = { img, ok: false, failed: false, cbs: new Set() };
      if (onLoad) entry.cbs.add(onLoad);
      img.decoding = "async";
      img.onload = () => {
        entry.ok = true;
        const list = [...entry.cbs];
        entry.cbs.clear();
        for (const cb of list) {
          try { cb(); } catch (e) {}
        }
      };
      img.onerror = () => {
        entry.failed = true;
        entry.cbs.clear();
      };
      imgCache.set(url, entry);
      img.src = url;
    } else if (!entry.ok && !entry.failed && onLoad) {
      entry.cbs.add(onLoad);
    }
    return entry.ok && entry.img.naturalWidth > 0 ? entry.img : null;
  }

  function drawCenterLayers(c, viewer, r, onLoad) {
    if (c && c.canvas && c.canvas.isConnected === false) return false;
    const meta = getMeta();
    const ring = (meta && meta.ring) || {};
    const bgTreeSize = Number(ring.bgTreeSize) || 4000;
    const bgActiveSize = Number(ring.bgTreeActiveSize) || 4000;
    const portraitSize = Number(ring.portraitSize) || 3000;
    const base = (meta && meta.assetBase) || "assets/tree-center/";
    const q = assetVersionQuery();
    const [ox, oy] = viewer.toScreen({ x: 0, y: 0 }, r);
    const s = viewer.scale;
    const maxHalf = (Math.max(bgTreeSize, bgActiveSize, portraitSize) / 2) * s + 40;
    if (ox + maxHalf < 0 || oy + maxHalf < 0
        || ox - maxHalf > r.width || oy - maxHalf > r.height)
      return false;

    const spec = viewer.centerSpec;
    const portraitUrl = spec && spec.portraitSlug
      ? `${base}classes-${spec.portraitSlug}.webp${q}` : null;
    const bgUrl = `${base}bg-tree.webp${q}`;
    const activeUrl = viewer.activeAngle != null
      ? `${base}bg-tree-active.webp${q}` : null;

    const portraitImg = portraitUrl ? getCachedImage(portraitUrl, onLoad) : null;
    const activeImg = activeUrl ? getCachedImage(activeUrl, onLoad) : null;
    const bgImg = getCachedImage(bgUrl, onLoad);

    if (portraitImg) {
      const pSize = portraitSize * s;
      c.drawImage(portraitImg, ox - pSize / 2, oy - pSize / 2, pSize, pSize);
    }

    if (viewer.hasAscNodes) {
      const scrimR = 1340 * s;
      const scrim = c.createRadialGradient(ox, oy, 0, ox, oy, scrimR);
      scrim.addColorStop(0, "rgba(10, 12, 18, 0.44)");
      scrim.addColorStop(1050 / 1340, "rgba(10, 12, 18, 0.28)");
      scrim.addColorStop(1, "rgba(10, 12, 18, 0)");
      c.save();
      c.fillStyle = scrim;
      c.beginPath();
      c.arc(ox, oy, scrimR, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    if (activeImg && viewer.activeAngle != null) {
      const aSize = bgActiveSize * s;
      c.save();
      c.translate(ox, oy);
      c.rotate(viewer.activeAngle);
      c.drawImage(activeImg, -aSize / 2, -aSize / 2, aSize, aSize);
      c.restore();
    }

    if (bgImg) {
      const bSize = bgTreeSize * s;
      c.drawImage(bgImg, ox - bSize / 2, oy - bSize / 2, bSize, bSize);
    }

    return !!(portraitImg || bgImg);
  }

  function drawAscStartRing(c, x, y, rad, detail) {
    const outer = rad + Math.max(4, 7 * detail);
    c.save();
    c.shadowColor = MEDALLION_PAL.startGlow;
    c.shadowBlur = 12 * Math.min(1.2, detail);
    c.strokeStyle = MEDALLION_PAL.startGlow;
    c.lineWidth = Math.max(1.4, 2 * Math.min(1.1, detail));
    c.globalAlpha = 0.92;
    c.beginPath();
    c.arc(x, y, outer, 0, Math.PI * 2);
    c.stroke();
    c.shadowBlur = 0;
    c.globalAlpha = 0.45;
    c.lineWidth = 1;
    c.beginPath();
    c.arc(x, y, outer + 4, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  function drawMedallionLabel(c, n, x, y, rad, on, r) {
    const text = n && n.name ? String(n.name) : "";
    if (!text) return;
    if (x < -80 || y < -30 || x > r.width + 80 || y > r.height + 30) return;
    c.save();
    c.font = `600 10.5px system-ui, -apple-system, "Segoe UI", sans-serif`;
    const padX = 6;
    const w = c.measureText(text).width + padX * 2;
    const h = 17;
    const bx = x - w / 2;
    const by = y + rad + 6;
    const radBox = 4;
    c.fillStyle = MEDALLION_PAL.pillBg;
    c.strokeStyle = on ? MEDALLION_PAL.pillActiveBorder : MEDALLION_PAL.pillBorder;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(bx + radBox, by);
    c.lineTo(bx + w - radBox, by);
    c.quadraticCurveTo(bx + w, by, bx + w, by + radBox);
    c.lineTo(bx + w, by + h - radBox);
    c.quadraticCurveTo(bx + w, by + h, bx + w - radBox, by + h);
    c.lineTo(bx + radBox, by + h);
    c.quadraticCurveTo(bx, by + h, bx, by + h - radBox);
    c.lineTo(bx, by + radBox);
    c.quadraticCurveTo(bx, by, bx + radBox, by);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = MEDALLION_PAL.pillText;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(text, x, by + h / 2 + 0.5);
    c.restore();
  }

  function drawEdges(c, viewer, r, pal, detail, inView) {
    const mp = MEDALLION_PAL;
    for (const pass of [0, 1, 2]) {
      for (const [n, m, on] of viewer.edges) {
        const lit = on && viewer.inView(n.id) && viewer.inView(m.id);
        if ((pass === 0) === lit) continue;
        const [ax, ay] = viewer.toScreen(n, r), [bx, by] = viewer.toScreen(m, r);
        if (!inView(ax, ay, 60) && !inView(bx, by, 60)) continue;
        const med = !!(n.inMedallion && m.inMedallion);
        const col = med ? (lit ? mp.edgeOn : (on ? mp.edgeOtherSet : mp.edgeOff))
          : (on ? viewer.modeColor(n.id, n.asc, med) : pal.connector);
        if (!lit) {
          c.strokeStyle = col;
          c.globalAlpha = med ? (on ? 0.40 : 0.62) : (on ? 0.16 : (pal.light ? 0.30 : 0.34));
          c.lineWidth = (med ? (on ? 2 : 1.45) : (on ? 1.6 : 1)) * Math.min(1.1, detail + 0.25);
        } else if (pass === 1) {
          c.strokeStyle = col;
          c.globalAlpha = med ? 0.36 : (pal.light ? 0.34 : 0.30);
          c.lineWidth = 7 * Math.min(1.15, detail);
        } else {
          c.strokeStyle = col; c.globalAlpha = 1;
          c.lineWidth = 3.2 * Math.min(1.15, detail + 0.15);
        }
        c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
      }
    }
    c.globalAlpha = 1;
  }

  function drawNodes(c, viewer, r, pal, detail, inView, iconImg, dimNormal, dimDark, nodeRadiusFn, focusState) {
    const mp = MEDALLION_PAL, cell = viewer.TD.iconCell, cols = viewer.TD.iconCols;
    const hoverId = focusState && focusState.hoverId !== undefined ? focusState.hoverId : viewer.hoverId;
    const focusId = focusState && focusState.focusId !== undefined ? focusState.focusId : viewer.hl;
    const shape = (n, x, y, rad) => {
      c.beginPath();
      if (n.t === "k") {
        c.moveTo(x, y - rad * 1.3); c.lineTo(x + rad * 1.3, y);
        c.lineTo(x, y + rad * 1.3); c.lineTo(x - rad * 1.3, y); c.closePath();
      } else c.arc(x, y, rad, 0, 7);
    };
    for (const pass of [0, 1]) {
      for (const n of viewer.nodes.values()) {
        const on = viewer.inView(n.id);
        if ((pass === 1) !== on) continue;
        const [x, y] = viewer.toScreen(n, r);
        if (!inView(x, y, 44)) continue;
        const big = n.t !== "n", med = !!n.inMedallion;
        const col = viewer.modeColor(n.id, n.asc, med);
        const offRing = med ? mp.ringOff : pal.ring;
        const rad = nodeRadiusFn(n.t, viewer.scale, on);
        shape(n, x, y, rad + Math.min(1.6, 0.35 + detail * 0.8));
        c.fillStyle = med ? mp.nodeBg : pal.nodeBg;
        c.globalAlpha = on ? 0.96 : (med ? 0.84 : 0.62); c.fill(); c.globalAlpha = 1;
        const img = on ? iconImg : ((med ? dimDark : dimNormal) || iconImg);
        if (n.icon >= 0 && img && img.complete !== false
            && (img.naturalWidth || img.width) && rad >= (on || big ? 3.2 : 5)) {
          const size = rad * 1.92;
          c.save(); shape(n, x, y, rad); c.clip();
          c.globalAlpha = on ? 1 : (med ? 0.78 : (pal.light ? 0.38 : 0.46));
          c.drawImage(img, (n.icon % cols) * cell, Math.floor(n.icon / cols) * cell,
            cell, cell, x - size / 2, y - size / 2, size, size);
          c.restore();
        } else {
          shape(n, x, y, rad * (on ? 0.62 : 0.5));
          c.fillStyle = on ? col : offRing;
          c.globalAlpha = on ? 0.95 : (med ? 0.75 : 0.5); c.fill(); c.globalAlpha = 1;
        }
        c.save();
        if (on) { c.shadowColor = col; c.shadowBlur = 9 * Math.min(1, detail); }
        shape(n, x, y, rad); c.strokeStyle = on ? col : offRing;
        c.globalAlpha = on ? 1 : (med ? (big ? 0.92 : 0.72) : (big ? (pal.light ? 0.6 : 0.85) : 0.5));
        c.lineWidth = (on ? 2.3 : (big ? 1.55 : (med ? 1.2 : 1))) * Math.min(1, 0.45 + detail * 0.55);
        c.stroke(); c.restore();
        if (big && rad >= 4) {
          shape(n, x, y, rad * 0.8);
          c.strokeStyle = on ? pal.goldBright : (med ? mp.ringInnerOff : pal.ring);
          c.globalAlpha = on ? 0.55 : (med ? 0.58 : 0.35); c.lineWidth = 1;
          c.stroke(); c.globalAlpha = 1;
        }
        if (n.t === "s" && rad >= 3.5) {
          c.beginPath(); c.arc(x, y, rad * 0.45, 0, 7);
          c.strokeStyle = on ? col : offRing;
          c.globalAlpha = on ? 1 : 0.6; c.lineWidth = 2; c.stroke(); c.globalAlpha = 1;
        }
        if (on && (n.t === "c" || n.t === "a" || n.asc)) {
          c.beginPath(); c.arc(x, y, rad + Math.max(2, 4.5 * detail), 0, 7);
          c.strokeStyle = col; c.globalAlpha = 0.75; c.lineWidth = 1.4;
          if (n.asc) c.setLineDash([4, 3]);
          c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
        }
        if (n.isAscStart && med) drawAscStartRing(c, x, y, rad, detail);
        if (viewer.hl === n.id) {
          c.beginPath(); c.arc(x, y, rad + 8, 0, 7);
          c.strokeStyle = pal.good; c.lineWidth = 2.5; c.stroke();
          c.beginPath(); c.arc(x, y, rad + 12, 0, 7);
          c.globalAlpha = 0.5; c.stroke(); c.globalAlpha = 1;
        }
        const isFocused = (hoverId != null && n.id === hoverId)
          || (focusId != null && n.id === focusId);
        if (med && viewer.scale >= 0.08 && isFocused)
          drawMedallionLabel(c, n, x, y, rad, on, r);
      }
    }
  }

  function buildGraph(row, ctx, TD, rootsArr, isAllocFn, ascAlloc) {
    const centerSpec = resolveCenterSpec(row, ctx, TD, rootsArr);
    const rawAsc = cleanLabel(row && row.ascendancy);
    const ascName = centerSpec.treeAscName
      || (rawAsc && TD.ascAlias && TD.ascAlias[rawAsc]) || rawAsc || null;
    const nodes = new Map();
    let hasAscNodes = false;
    for (const n of TD.nodes) {
      const asc = n[4] >= 0 ? TD.asc[n[4]] : null;
      if (asc && asc !== ascName && !ascAlloc.has(n[0])) continue;
      const matchAsc = !!(centerSpec.hasAsc && asc === centerSpec.treeAscName);
      const pos = projectCoords(n[1], n[2], centerSpec, matchAsc);
      const inMedallion = !!(asc && isInsideMedallion(pos.x, pos.y));
      nodes.set(n[0], {
        id: n[0], x: pos.x, y: pos.y, t: n[3], asc,
        name: n[5], sd: n[6] ? n[6].split("\n") : [],
        icon: n[7], links: n[8], inMedallion,
        isAscStart: !!(centerSpec.ascStartNodeId && centerSpec.ascStartNodeId === n[0]),
      });
      if (asc) hasAscNodes = true;
    }
    const edges = [], seen = new Set();
    for (const n of nodes.values()) for (const lid of n.links) {
      const m = nodes.get(lid);
      if (!m || Boolean(n.asc) !== Boolean(m.asc) || n.asc !== m.asc) continue;
      const k = n.id < lid ? n.id + "_" + lid : lid + "_" + n.id;
      if (seen.has(k)) continue;
      seen.add(k);
      edges.push([n, m, isAllocFn(n.id) && isAllocFn(lid)]);
    }
    return {
      centerSpec, nodes, edges, hasAscNodes,
      ascCenter: hasAscNodes ? { x: 0, y: 0, r: 1240 } : null,
      activeAngle: computeActiveAngle(centerSpec, nodes, TD),
    };
  }

  return {
    MEDALLION_RADIUS,
    START_NODE_TO_CLASS,
    medallionPalette: () => MEDALLION_PAL,
    resolveCenterSpec,
    projectCoords,
    isInsideMedallion,
    computeActiveAngle,
    buildGraph,
    drawCenterLayers,
    drawEdges,
    drawNodes,
    drawAscStartRing,
    drawMedallionLabel,
    assetVersionQuery,
  };
})();
