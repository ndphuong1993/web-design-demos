"use strict";
/* PoE2 Phase 7A: 0ms Overview Dashboard Stage.
   Renders Top Character Banner (portrait + headline + Ascendancy medallions + actions),
   Below-Gear strip (Flasks/Charms + Jewels + Keystones/Notables circular sprite medallions),
   and 2-column Visual Socket-Linked Gem Trees.
   Pure presentation: reads active row/showcase/audit & dispatches inspections to Right Rail. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = v => (v === null || v === undefined || !Number.isFinite(+v)) ? "—" : Math.round(+v).toLocaleString();
  const arr = v => Array.isArray(v) ? v : [];
  const getState = () => (typeof window !== "undefined" && ((typeof window.POE2_APP_STATE === "function" && window.POE2_APP_STATE()) || window.POE2_STATE || window.state)) || null;

  let showAllNotables = false;
  let treeWarmStarted = false;
  let treeReady = false;
  let syncRaf = 0;
  let lastNodeMap = null;
  let lastTreeRef = null;
  let lastGemsByKey = Object.create(null);
  let lastJewels = [];
  let lastMiscGear = [];

  function versionQuery() {
    const loader = window.POE2_ICON_LOADER;
    if (loader && typeof loader.assetVersionQuery === "function") return loader.assetVersionQuery();
    if (window.POE2_ASSET_V) return "?v=" + encodeURIComponent(window.POE2_ASSET_V);
    return "";
  }

  function loadScriptOnce(src, flag) {
    if (typeof document === "undefined" || !document.head || window[flag]) return Promise.resolve();
    return new Promise(resolve => {
      const existing = document.querySelector(`script[data-ov-asset="${flag}"]`);
      if (existing) {
        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener("error", () => resolve(), { once: true });
        return;
      }
      const s = document.createElement("script");
      s.src = src + versionQuery(); s.async = true; s.dataset.ovAsset = flag;
      s.onload = () => resolve(); s.onerror = () => resolve();
      document.head.appendChild(s);
    });
  }

  function warmAssets() {
    const loader = window.POE2_ICON_LOADER || window.POE2_ICONS_LOADER;
    if (loader && typeof loader.warmAll === "function") loader.warmAll();
    if (treeWarmStarted) return;
    treeWarmStarted = true;
    if (window.POE2_TREE_DATA && window.POE2_TREE_ICONS) { treeReady = true; return; }
    Promise.all([loadScriptOnce("tree-data.js", "POE2_TREE_DATA"), loadScriptOnce("tree-icons.js", "POE2_TREE_ICONS")])
      .then(() => { treeReady = !!(window.POE2_TREE_DATA && window.POE2_TREE_ICONS); scheduleSync(); });
  }

  function getNodeMap() {
    const TD = window.POE2_TREE_DATA;
    if (!TD || !Array.isArray(TD.nodes)) return null;
    if (lastTreeRef !== TD || !lastNodeMap) {
      lastTreeRef = TD;
      lastNodeMap = new Map();
      for (let i = 0; i < TD.nodes.length; i++) lastNodeMap.set(TD.nodes[i][0], TD.nodes[i]);
    }
    return lastNodeMap;
  }

  function iconHtml(cat, name, size, cls) {
    const D = window.POE2_DATA;
    const f = name && D && D.icons && D.icons[cat] && D.icons[cat][name];
    const src = f && window.POE2_ICONS && window.POE2_ICONS[f];
    const extra = cls ? " " + esc(cls) : "";
    if (src) {
      return `<img class="gicon${extra}" src="${src}" alt="" aria-hidden="true" width="${size}" height="${size}" style="width:${size}px;height:${size}px" loading="lazy" decoding="async">`;
    }
    const L = window.POE2_ICON_LOADER;
    if (f && L && !L.isLoaded(cat) && !L.failed(cat)) {
      L.load(cat).catch(() => {});
      return `<span class="gicon-placeholder${extra}" data-poe2-icon="gicon" data-poe2-cat="${esc(cat)}" data-poe2-name="${esc(name)}" data-poe2-size="${size}" aria-hidden="true" style="width:${size}px;height:${size}px"></span>`;
    }
    const mono = !name ? "·" : name.split(/\s+/).length > 1
      ? name.split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase()
      : name.slice(0, 2).toUpperCase();
    return `<span class="mono${extra}" aria-hidden="true" style="width:${size}px;height:${size}px;font-size:${size >= 36 ? 14 : 10}px">${esc(mono)}</span>`;
  }

  function spriteStyle(iconIdx, px) {
    const TD = window.POE2_TREE_DATA;
    const atlas = window.POE2_TREE_ICONS;
    if (!TD || !atlas || !Number.isInteger(iconIdx) || iconIdx < 0) return "";
    const cols = TD.iconCols || 25;
    const col = iconIdx % cols;
    const row = Math.floor(iconIdx / cols);
    return `background-image:url(${atlas});background-size:${cols * px}px auto;background-position:-${col * px}px -${row * px}px`;
  }

  function inferGemAttr(name, info) {
    const text = [
      name || "",
      info && info.tags || "",
      info && info.description || "",
      arr(info && info.statLines).join(" "),
    ].join(" ").toLowerCase();
    if (/\b(str|strength|armour|melee|slam|bleed|stun|brutality|rage|fortif|heavy|fire|ignite|burn|ash|warcries|warcry|guard|block)\b/.test(text)) {
      if (/\b(spell|arcane|mana|curse|energy shield|lightning|cold|chill|freeze|shock|crit)\b/.test(text) && !/\b(strength|slam|melee|rage|bleed|brutality)\b/.test(text)) return "int";
      return "str";
    }
    if (/\b(dex|dexterity|evasion|projectile|bow|crossbow|spear|attack speed|rapid|poison|chaos|speed|tailwind|blind|pierce|chain|fork|arrow|trap|mine|accuracy)\b/.test(text)) {
      if (/\b(spell|arcane|curse|energy shield)\b/.test(text) && !/\b(dexterity|evasion|bow|crossbow|arrow|poison)\b/.test(text)) return "int";
      return "dex";
    }
    if (/\b(int|intelligence|spell|mana|energy shield|curse|arcane|cast|elemental|lightning|cold|shock|freeze|comet|concentrated|echo|magnified|focus|heightened|exposure)\b/.test(text)) return "int";
    let h = 0;
    const s = String(name || "");
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return ["str", "dex", "int"][h % 3];
  }

  function activeData() {
    const st = getState();
    const row = (st && st.selectedRow) || null;
    const resp = (st && st.resultResp) || null;
    const sc = window.POE2_SHOWCASE_V28 || null;
    const isShowcase = !!(resp && resp.isShowcase);
    const isTopShowcase = !!(isShowcase && row && +row.rank === 1);
    const labAudit = (window.POE2_LAB && typeof window.POE2_LAB.getCachedAuditForActive === "function")
      ? window.POE2_LAB.getCachedAuditForActive(row)
      : null;
    const audit = isTopShowcase ? (sc && sc.audit) : labAudit;
    const calcs = (window.POE2_WORKBENCH && window.POE2_WORKBENCH.getLatestConfigEval && (window.POE2_WORKBENCH.getLatestConfigEval() || {}).calcsBreakdown)
      || (isTopShowcase ? (sc && sc.calcsBreakdown) : (row && row.calcsBreakdown) || null);
    return { st, row, resp, sc, isShowcase, audit, calcs };
  }

  function resolveMainSkill(row, resp, st) {
    return (row && row.isImported && row.mainSkill)
      || (resp && resp.input && resp.input.main)
      || (row && row.mainSkill)
      || (st && st.sel && st.sel.main)
      || (arr(row && row.skillGroups).find(g => g && g.name !== "Elemental Storm") || arr(row && row.skillGroups)[0] || {}).name
      || "Build";
  }

  function inspectEntity(entity) {
    if (!entity || !window.POE2_WORKBENCH || typeof window.POE2_WORKBENCH.inspectHtml !== "function") return;
    if (entity.kind === "passive") {
      const n = entity.node;
      const typeLabel = entity.isAsc ? "Ascendancy Passive" : ({ k: "Keystone", o: "Notable Passive", s: "Jewel Socket", n: "Minor Passive" }[n[3]] || "Passive");
      const rawStats = String(n[6] || "").split(/\r?\n/).map(x => x.trim()).filter(Boolean);
      const statLines = rawStats.length ? rawStats : String(n[6] || "").split(/(?=\+?\d+%?\s+(?:increased|more|reduced|less|to|chance))/i).map(x => x.trim()).filter(Boolean);
      const clsRing = entity.isAsc ? "is-asc" : (n[3] === "k" ? "is-keystone" : "is-notable");
      window.POE2_WORKBENCH.inspectHtml(`<div class="ic wb-inspect-card"><div class="wb-inspect-head">
        <span class="wb-medallion ${clsRing}" style="width:56px;height:56px;${spriteStyle(n[7], 56)}" aria-hidden="true"></span>
        <div><div class="ic-name">${esc(n[5] || ("Node #" + n[0]))}</div><div class="ic-base">${esc(typeLabel)} · Node ID ${esc(n[0])}</div></div>
      </div><hr><div class="mod-group">${statLines.length ? statLines.map(l => `<div class="mod">${esc(l)}</div>`).join("") : `<div class="mod note">Stat lines not listed in tree snapshot.</div>`}</div>
      <hr><div class="ic-footer">Source: Pinned PoB2 v0.28 passive tree (${esc((window.POE2_TREE_DATA || {}).pob || "e149e23a")})</div></div>`);
      return;
    }
    if (entity.kind === "gem") {
      const g = entity.gem || {}, name = g.name || "Gem", isSup = !!entity.isSupport;
      const info = isSup && window.POE2_SUPPORT_INFO ? window.POE2_SUPPORT_INFO[name] : null;
      const attr = inferGemAttr(name, info);
      const meta = [isSup ? "Support Gem" : "Active Skill Gem", g.level != null ? `Level ${g.level}` : "", g.quality != null ? `Quality ${g.quality}%` : ""].filter(Boolean).join(" · ");
      const dpsRow = entity.dps != null ? `<div class="wb-kv-row"><span class="k">Computed DPS</span><span class="v">${num(entity.dps)}</span></div>` : "";
      const upgRow = entity.upgrade && Number.isFinite(+entity.upgrade.dpsGainPct) ? `<div class="wb-kv-row"><span class="k">Lab Marginal Gain</span><span class="v">${+entity.upgrade.dpsGainPct >= 0 ? "+" : ""}${Number(entity.upgrade.dpsGainPct).toFixed(1)}% DPS</span></div>` : "";
      const desc = info && info.description ? esc(info.description) : isSup ? "Support gem details load from pinned PoB2 data (click again after bundles finish warming)." : `Linked inside ${esc(entity.groupName || name)} (${arr(entity.supportNames).length} support${arr(entity.supportNames).length === 1 ? "" : "s"}).`;
      window.POE2_WORKBENCH.inspectHtml(`<div class="ic wb-inspect-card wb-gem-inspect is-${attr}"><div class="wb-inspect-head">
        ${iconHtml(isSup ? "supports" : "skills", name, 48, "wb-gem-inspect-ico")}
        <div><div class="ic-name">${esc(name)}</div><div class="ic-base">${esc(meta)}</div><span class="wb-attr-tag is-${attr}">${attr.toUpperCase()}</span></div>
      </div>${dpsRow || upgRow ? `<hr>${dpsRow}${upgRow}` : ""}<hr><p class="support-desc" style="margin:0 0 6px">${desc}</p>
      ${arr(info && info.statLines).map(l => `<div class="mod support-stat">${esc(l)}</div>`).join("")}${info && info.tags ? `<hr><div class="ic-footer">Tags: ${esc(info.tags)}</div>` : ""}</div>`);
      return;
    }

    if (entity.kind === "item" && entity.item) {
      const R = window.POE2_RESULT;
      const html = R && typeof R.itemCardHTML === "function"
        ? R.itemCardHTML(entity.item, entity.slotName || entity.item.slot || "Item", { hideAbsentTag: true })
        : `<div class="ic"><div class="ic-name">${esc(entity.item.displayName || entity.item.name || "Item")}</div></div>`;
      window.POE2_WORKBENCH.inspectHtml(html);
    }
  }

  function renderBanner(host, data) {
    const { st, row, resp, isShowcase, audit } = data;
    if (!host) return;
    if (!row) {
      host.innerHTML = "";
      host.hidden = true;
      return;
    }
    host.hidden = false;
    const cls = row.className || (resp && resp.input && resp.input.cls) || (st && st.sel && st.sel.class) || (audit && audit.summary && audit.summary.className) || "Sorceress";
    const asc = row.ascendancy || (resp && resp.input && resp.input.asc) || (st && st.sel && st.sel.ascendancy) || "";
    const level = row.level || (resp && resp.input && resp.input.level) || (st && st.level) || 90;
    const main = resolveMainSkill(row, resp, st);
    const cn = String(row.characterName || "").trim();
    const title = cn
      ? (/^lv\./i.test(cn) ? cn : `Lv.${level} ${cn} · ${main}`)
      : `Lv.${level} ${main} ${asc || cls}`.replace(/\s+/g, " ").trim();
    const isMarket = !!(resp && (resp.mode === "market" || resp.market));
    const isImported = !!(row.isImported || (resp && resp.isImported));
    const badge = isImported
      ? `<span class="wb-ov-badge is-live">Imported · PoB2</span>`
      : isShowcase
        ? `<span class="wb-ov-badge is-showcase">Flagship Showcase · Instant 0ms</span>`
        : isMarket
          ? `<span class="wb-ov-badge is-market">Market-First · Live Listings</span>`
          : `<span class="wb-ov-badge is-live">Live Calculated · PoB v0.28</span>`;

    const portrait = asc ? iconHtml("ascendancies", asc, 56, "wb-ov-portrait-img") : iconHtml("classes", cls, 56, "wb-ov-portrait-img");
    const ascIds = arr(row.allocatedAscendancyNodeIds).length
      ? row.allocatedAscendancyNodeIds
      : arr(audit && audit.inspector && audit.inspector.allocatedAscendancyNodeIds);
    const nodeMap = getNodeMap();
    const ascHtml = ascIds.map(id => {
      const n = nodeMap && nodeMap.get(id);
      if (!n) return `<span class="wb-medallion is-asc is-placeholder" title="Ascendancy node #${esc(id)}"></span>`;
      const sp = spriteStyle(n[7], 36);
      const tip = [n[5], n[6]].filter(Boolean).join(" — ");
      return `<button type="button" class="wb-medallion is-asc" data-ov-node="${esc(id)}" data-ov-asc="1" style="${sp}" title="${esc(tip)}" aria-label="${esc(n[5] || "Ascendancy notable")}"></button>`;
    }).join("");

    const canLab = !!(row.calcRequest || row.pobCode || (audit && audit.summary));
    host.innerHTML = `<div class="wb-ov-banner">
      <div class="wb-ov-identity">
        <div class="wb-ov-portrait">${portrait}</div>
        <div class="wb-ov-meta">
          <div class="wb-ov-title-row">
            <h1 class="wb-ov-title">${esc(title)}</h1>
            ${badge}
          </div>
          <div class="wb-ov-sub">${esc(cls)}${asc ? " · " + esc(asc) : ""} · ${esc((resp && resp.input && resp.input.league) || "Conquerors of Wraeclast")} · Rank #${esc(row.rank ?? ((st && st.selectedIndex || 0) + 1))}</div>
        </div>
      </div>
      ${ascHtml ? `<div class="wb-ov-asc-row" aria-label="Ascendancy passives">${ascHtml}</div>` : ""}
      <div class="wb-ov-actions">
        <button type="button" class="wb-btn-primary" data-ov-act="finder">Configure &amp; Generate Yours</button>
        <button type="button" data-ov-act="compare">Compare Candidates</button>
        <button type="button" data-ov-act="lab"${canLab ? "" : " disabled"}>Export / Open in Lab</button>
      </div>
    </div>`;
  }

  function renderBelowGear(host, data) {
    const { row, audit } = data;
    if (!host) return;
    if (!row) { host.innerHTML = ""; return; }

    const ART = window.POE2_ITEM_ART;
    const allItems = arr(row.items);
    const seenMisc = new Set();
    lastMiscGear = [];
    const pushMisc = (it, fallbackSlot) => {
      if (!it || typeof it !== "object") return;
      const slot = it.slot || fallbackSlot;
      const key = `${slot}:${it.name || it.displayName || it.base || ""}`;
      if (seenMisc.has(key)) return;
      seenMisc.add(key);
      lastMiscGear.push(Object.assign({}, it, { slot }));
    };
    allItems.filter(it => it && /^(Flask|Charm|Ring\s*3)/i.test(it.slot || "")).forEach(it => pushMisc(it, it.slot));
    arr(row.flasks).forEach((f, i) => pushMisc(f, `Flask ${i + 1}`));
    arr(row.charms).forEach((c, i) => pushMisc(c, `Charm ${i + 1}`));
    lastJewels = arr(row.jewels).map((j, i) => Object.assign({}, j, { slot: j.slot || ("Jewel " + (i + 1)) }));
    const miscTitle = lastMiscGear.some(it => /^Ring\s*3/i.test(it.slot || "")) ? "Extra Slots, Flasks &amp; Charms" : "Flasks &amp; Charms";

    const miscHtml = lastMiscGear.length ? `<div class="wb-ov-block">
      <div class="wb-ov-block-head"><span>${miscTitle}</span><span class="wb-ov-count">${lastMiscGear.length}</span></div>
      <div class="wb-ov-mini-strip">${lastMiscGear.map((it, idx) => {
        const rarity = String(it.rarity || "normal").toLowerCase();
        const art = ART ? ART.slotArtHTML(it, it.slot) : `<span class="mono">${esc((it.name || it.slot || "?").slice(0, 2))}</span>`;
        return `<button type="button" class="wb-mini-item rarity-${esc(rarity)}" data-ov-misc="${idx}" title="${esc(it.slot + ": " + (it.displayName || it.name || it.base))}">${art}<span>${esc(it.slot)}</span></button>`;
      }).join("")}</div>
    </div>` : "";

    const jewelHtml = `<div class="wb-ov-block">
      <div class="wb-ov-block-head"><span>Jewels</span><span class="wb-ov-count">${lastJewels.length}</span></div>
      ${lastJewels.length ? `<div class="wb-ov-jewel-row">${lastJewels.map((j, idx) => {
        const rarity = String(j.rarity || "rare").toLowerCase();
        const art = ART ? ART.slotArtHTML(j, j.slot) : `<span class="mono">JW</span>`;
        const lbl = j.displayName || j.name || j.base || j.slot;
        return `<button type="button" class="wb-jewel-card rarity-${esc(rarity)}" data-ov-jewel="${idx}" title="${esc(lbl + (j.nodeId ? " (Socket #" + j.nodeId + ")" : ""))}">
          <span class="wb-jewel-art">${art}</span>
          <span class="wb-jewel-meta"><b>${esc(j.base || "Jewel")}</b><small>${esc(arr(j.mods)[0] || "Socketed")}</small></span>
        </button>`;
      }).join("")}</div>` : `<div class="wb-ov-empty-note">No jewels socketed in this candidate.</div>`}
    </div>`;

    const nodeIds = arr(row.allocatedNodeIds).length
      ? row.allocatedNodeIds
      : arr(audit && audit.inspector && audit.inspector.allocatedNodeIds);
    const nodeMap = getNodeMap();
    let passivesInner = "";
    const rowKs = arr(row.keystones).map(k => (typeof k === "string" ? k : (k && k.name))).filter(Boolean);
    const rowNotables = arr(row.notables).map(n => (typeof n === "string" ? n : (n && n.name))).filter(Boolean);
    if (!nodeIds.length && !rowKs.length && !rowNotables.length) {
      passivesInner = `<div class="wb-ov-empty-note">No allocated passive tree data on this build.</div>`;
    } else if (!nodeMap || !window.POE2_TREE_ICONS || !nodeIds.length) {
      const ksLine = rowKs.length ? `<div class="wb-ov-sublabel">Keystones (${rowKs.length})</div><div class="wb-ov-ks-row">${rowKs.map(k => `<span class="wb-ks-pill">${esc(k)}</span>`).join("")}</div>` : "";
      const ntLine = rowNotables.length ? `<div class="wb-ov-sublabel">Notables (${rowNotables.length})</div><div class="wb-ov-ks-row">${rowNotables.slice(0, showAllNotables ? 999 : 12).map(n => `<span class="wb-ks-pill">${esc(n)}</span>`).join("")}</div>` : "";
      passivesInner = (ksLine || ntLine) ? (ksLine + ntLine + (nodeIds.length && (!nodeMap || !window.POE2_TREE_ICONS) ? `<div class="wb-ov-empty-note">Loading passive node sprites (${nodeIds.length} allocated)…</div>` : ""))
        : `<div class="wb-ov-empty-note">Loading passive node icons (${nodeIds.length} allocated)…</div>`;
    } else {
      const keystones = [];
      const notables = [];
      for (let i = 0; i < nodeIds.length; i++) {
        const n = nodeMap.get(nodeIds[i]);
        if (!n) continue;
        if (n[3] === "k") keystones.push(n);
        else if (n[3] === "o") notables.push(n);
      }
      const maxShown = 18;
      const shownNotables = showAllNotables ? notables : notables.slice(0, maxShown);
      const ksHtml = keystones.length
        ? `<div class="wb-ov-ks-row">${keystones.map(n => {
            const sp = spriteStyle(n[7], 36);
            return `<button type="button" class="wb-ks-pill" data-ov-node="${esc(n[0])}" title="${esc([n[5], n[6]].filter(Boolean).join(" — "))}">
              <span class="wb-medallion is-keystone" style="width:36px;height:36px;${sp}" aria-hidden="true"></span>
              <span>${esc(n[5])}</span>
            </button>`;
          }).join("")}</div>`
        : `<div class="wb-ov-empty-note">No keystones allocated.</div>`;
      const notHtml = `<div class="wb-ov-notable-grid">${shownNotables.map(n => {
        const sp = spriteStyle(n[7], 34);
        const tip = [n[5], n[6]].filter(Boolean).join(" — ");
        return `<button type="button" class="wb-medallion is-notable" data-ov-node="${esc(n[0])}" style="width:34px;height:34px;${sp}" title="${esc(tip)}" aria-label="${esc(n[5] || "Notable")}"></button>`;
      }).join("")}</div>`;
      const moreBtn = notables.length > maxShown
        ? `<button type="button" class="wb-ov-more-btn" data-ov-toggle-notables="1">${showAllNotables ? "Show top 18" : `Show all ${notables.length}`}</button>`
        : "";
      passivesInner = `<div class="wb-ov-sublabel">Keystones (${keystones.length})</div>${ksHtml}
        <div class="wb-ov-sublabel">Notables (${notables.length}) ${moreBtn}</div>${notHtml}`;
    }

    host.innerHTML = `${miscHtml}${jewelHtml}
      <div class="wb-ov-block">
        <div class="wb-ov-block-head">
          <span>Passives (${nodeIds.length} allocated)</span>
          <button type="button" class="wb-ov-link-btn" data-ov-act="tree">Open full tree</button>
        </div>
        ${passivesInner}
      </div>`;
    const TT = window.POE2_ITEM_TOOLTIP, R = window.POE2_RESULT;
    if (TT && R && typeof R.itemCardHTML === "function") {
      const bindTip = (btn, it, fallbackSlot) => {
        if (!it) return;
        const html = () => R.itemCardHTML(it, it.slot || fallbackSlot, { hideAbsentTag: true });
        btn.addEventListener("mouseenter", () => TT.show(btn, html()));
        btn.addEventListener("mouseleave", () => TT.hide());
        btn.addEventListener("focus", () => TT.show(btn, html()));
        btn.addEventListener("blur", () => TT.hide());
      };
      host.querySelectorAll("[data-ov-misc]").forEach(b => bindTip(b, lastMiscGear[Number(b.dataset.ovMisc)], "Item"));
      host.querySelectorAll("[data-ov-jewel]").forEach(b => bindTip(b, lastJewels[Number(b.dataset.ovJewel)], "Jewel"));
    }
  }

  function renderSkillsCol(host, data) {
    const { st, row, resp, audit, calcs } = data;
    if (!host) return;
    if (!row) { host.innerHTML = ""; return; }

    lastGemsByKey = Object.create(null);
    const groups = arr(row.skillGroups);
    const main = resolveMainSkill(row, resp, st);
    const dpsMap = Object.create(null);
    arr(row.skillDPS).forEach(x => { if (x && x.name && Number.isFinite(+x.dps)) dpsMap[x.name] = +x.dps; });
    arr(calcs && calcs.skillGroups).forEach(x => { if (x && x.name && Number.isFinite(+x.dps) && dpsMap[x.name] == null) dpsMap[x.name] = +x.dps; });
    const upgMap = Object.create(null);
    arr(audit && audit.supportUpgrades).forEach(u => {
      if (u && (u.name || u.support)) upgMap[u.name || u.support] = u;
    });
    const infoMap = window.POE2_SUPPORT_INFO || null;

    const DHas = (cat, name) => !!(name && window.POE2_DATA && window.POE2_DATA.icons && window.POE2_DATA.icons[cat] && window.POE2_DATA.icons[cat][name]);
    const ST = window.POE2_SKILL_TOGGLE || null;
    const isSpirit = g => (ST && typeof ST.isSpiritGroup === "function") ? ST.isSpiritGroup(g) : Boolean(g && g.source !== "Default Attack" && (g.isSpirit === true || Number(g.spiritReserved) > 0));
    const cards = groups.map((g, gi) => {
      const gems = arr(g.gems), primary = gems[0] || { name: g.name, level: 20, quality: 0 };
      const gName = g.name || primary.name || ("Skill " + (gi + 1));
      const gIdx = Number.isInteger(g && g.index) && g.index >= 1 ? g.index : (gi + 1);
      const spiritGrp = isSpirit(g);
      const effEnabled = ST ? ST.getEffectiveEnabled(gIdx, g.enabled !== false) : (g.enabled !== false);
      const isMain = primary.name === main || gName === main, gDps = dpsMap[primary.name] ?? dpsMap[gName];
      const supports = gems.length > 1 ? gems.slice(1) : arr(g.supports).map(s => ({ name: s, level: 1, quality: 0 }));
      const aKey = `g${gi}-a`;
      lastGemsByKey[aKey] = { kind: "gem", isSupport: false, gem: primary, groupName: gName, dps: gDps, supportNames: supports.map(s => s.name) };
      const supRows = supports.map((sg, si) => {
        const sName = sg.name || "", info = infoMap ? infoMap[sName] : null;
        const isActiveNested = DHas("skills", sName) && !DHas("supports", sName);
        const attr = isActiveNested ? "int" : inferGemAttr(sName, info), sKey = `g${gi}-s${si}`;
        lastGemsByKey[sKey] = { kind: "gem", isSupport: !isActiveNested, gem: sg, groupName: gName, dps: isActiveNested ? dpsMap[sName] : null, upgrade: upgMap[sName] || null };
        const lvlQ = sg.level != null ? `${sg.level}${sg.quality ? "/" + sg.quality : ""}` : "";
        return `<li class="wb-gem-branch is-${attr}"><button type="button" class="wb-gem-node" data-ov-gem="${sKey}" title="${esc(sName)}">${iconHtml(isActiveNested ? "skills" : "supports", sName, 22, "wb-gem-ico")}<span class="wb-gem-name">${esc(sName)}</span><span class="wb-attr-dot is-${attr}" aria-hidden="true"></span>${lvlQ ? `<span class="wb-gem-lvl">${esc(lvlQ)}</span>` : ""}</button></li>`;
      }).join("");
      const badge = isMain ? `<span class="wb-gem-badge is-primary">★ Primary</span>` : (gDps != null ? `<span class="wb-gem-badge">${num(gDps)} DPS</span>` : "");
      const spOrig = Number(g.spiritReserved) || 0, spNow = effEnabled ? spOrig : 0;
      const spiritCtrl = spiritGrp ? `<span class="wb-gem-spirit-ctrl"><span class="wb-gem-badge is-spirit" data-spirit-val="${gIdx}" data-spirit-orig="${spOrig}">${spNow} Spirit</span>${ST ? ST.renderToggleBtnHTML(g, gi) : ""}</span>` : "";
      return `<article class="wb-gem-card wb-ov-skill-item${isMain ? " is-primary" : ""}${effEnabled ? "" : " is-disabled"}" data-spirit-card="${gIdx}"><div class="wb-gem-head-row"><button type="button" class="wb-gem-head" data-ov-gem="${aKey}" title="${esc(primary.name || gName)}">${iconHtml("skills", primary.name || gName, 26, "wb-gem-ico")}<span class="wb-gem-head-txt"><b>${esc(primary.name || gName)}</b><small>Lv.${esc(primary.level ?? 20)}${primary.quality ? " · Q" + esc(primary.quality) + "%" : ""}</small></span>${badge}</button>${spiritCtrl}</div>${supRows ? `<ul class="wb-gem-tree">${supRows}</ul>` : `<div class="wb-gem-nosup">No supports socketed</div>`}</article>`;
    }).join("");

    host.innerHTML = `<div class="wb-ov-block-head" style="margin-bottom:8px"><span>Skills (${groups.length} groups)</span><button type="button" class="wb-ov-link-btn" data-ov-act="skills">Full skills tab</button></div><div class="wb-gem-grid">${cards || `<div class="wb-ov-empty-note">No skill groups reported.</div>`}</div>`;
  }

  const SLOT_TO_KEY = {
    "Weapon 1": "weapon", "Weapon 2": "offhand", "Helmet": "helmet", "Body Armour": "body",
    "Gloves": "gloves", "Boots": "boots", "Amulet": "amulet", "Ring 1": "ringl", "Ring 2": "ringr", "Belt": "belt",
  };
  function syncDollLensBadges(data) {
    const doll = document.getElementById("doll");
    if (!doll) return;
    doll.querySelectorAll("[data-ov-lens]").forEach(el => el.remove());
    const sbList = arr(data && data.audit && data.audit.slotBreakdown);
    if (!sbList.length) return;
    for (const sb of sbList) {
      const key = sb && SLOT_TO_KEY[sb.slot];
      if (!key) continue;
      const btn = doll.querySelector(`[data-slot="${key}"]`);
      if (!btn) continue;
      const parts = [];
      if (Number.isFinite(+sb.dpsContributionPct) && +sb.dpsContributionPct > 0) parts.push(`${(+sb.dpsContributionPct).toFixed(1)}% DPS`);
      if (Number.isFinite(+sb.ehpContributionPct) && +sb.ehpContributionPct > 0) parts.push(`${(+sb.ehpContributionPct).toFixed(1)}% EHP`);
      if (!parts.length && !sb.isWeakest) continue;
      const badge = document.createElement("span");
      const cls = sb.isWeakest ? "wb-lens-badge is-weak" : (+sb.dpsContributionPct > 0 ? "wb-lens-badge" : "wb-lens-badge is-ehp");
      badge.className = cls;
      badge.dataset.ovLens = "1";
      badge.textContent = sb.isWeakest ? `WEAK · ${parts.join(" · ")}` : parts.join(" · ");
      btn.appendChild(badge);
    }
  }

  function sync() {
    syncRaf = 0;
    const banner = document.getElementById("wbOverviewBanner");
    const below = document.getElementById("wbOverviewBelowGear");
    const skillsCol = document.getElementById("wbOverviewSkillsCol");
    if (!banner && !below && !skillsCol) return;
    warmAssets();
    const data = activeData();
    const subpane = document.querySelector('[data-wb-subpane="overview"]');
    if (subpane) subpane.classList.toggle("has-ov-banner", !!data.row);
    renderBanner(banner, data);
    const upgStrip = document.getElementById("wbOverviewUpgradesStrip");
    if (upgStrip && window.POE2_UPGRADE_ADVISOR && typeof window.POE2_UPGRADE_ADVISOR.renderOverviewStrip === "function") {
      const labCached = window.POE2_LAB && typeof window.POE2_LAB.getCachedAuditForActive === "function"
        ? window.POE2_LAB.getCachedAuditForActive(data.row) : null;
      const effAudit = labCached || (data.audit && data.audit.upgradeAdvisor ? data.audit : null);
      window.POE2_UPGRADE_ADVISOR.renderOverviewStrip(upgStrip, { activeRow: data.row, cachedAudit: effAudit });
      if (typeof window.POE2_UPGRADE_ADVISOR.bindOverviewStripEvents === "function") {
        window.POE2_UPGRADE_ADVISOR.bindOverviewStripEvents(upgStrip);
      }
    }
    renderBelowGear(below, data);
    renderSkillsCol(skillsCol, data);
    syncDollLensBadges(data);
    const L = window.POE2_ICON_LOADER;
    if (L && typeof L.hydrate === "function") {
      if (banner) L.hydrate(banner);
      if (below) L.hydrate(below);
      if (skillsCol) L.hydrate(skillsCol);
    }
  }

  function scheduleSync() {
    if (syncRaf) return;
    if (typeof requestAnimationFrame === "function") syncRaf = requestAnimationFrame(sync);
    else sync();
  }

  function wire() {
    document.addEventListener("click", e => {
      const t = e.target && e.target.closest ? e.target : null;
      if (!t) return;
      const act = t.closest("[data-ov-act]");
      if (act) {
        const what = act.dataset.ovAct;
        if (what === "lab") {
          const st = getState();
          if (window.POE2_LAB && st && st.selectedRow && typeof window.POE2_LAB.openFromFinderRow === "function") {
            window.POE2_LAB.openFromFinderRow(st.selectedRow);
          } else {
            const btn = document.getElementById("wbAuditFinderBtn");
            if (btn) btn.click();
          }
          return;
        }
        if (window.POE2_SHELL) window.POE2_SHELL.showView(what, true);
        return;
      }
      const nodeBtn = t.closest("[data-ov-node]");
      if (nodeBtn) {
        const nm = getNodeMap();
        const node = nm && nm.get(Number(nodeBtn.dataset.ovNode));
        if (node) inspectEntity({ kind: "passive", node, isAsc: nodeBtn.dataset.ovAsc === "1" });
        return;
      }
      const gemBtn = t.closest("[data-ov-gem]");
      if (gemBtn) {
        const ent = lastGemsByKey[gemBtn.dataset.ovGem];
        if (ent) inspectEntity(ent);
        return;
      }
      const jBtn = t.closest("[data-ov-jewel]");
      if (jBtn) {
        const j = lastJewels[Number(jBtn.dataset.ovJewel)];
        if (j) inspectEntity({ kind: "item", item: j, slotName: j.slot || "Jewel" });
        return;
      }
      const mBtn = t.closest("[data-ov-misc]");
      if (mBtn) {
        const it = lastMiscGear[Number(mBtn.dataset.ovMisc)];
        if (it) inspectEntity({ kind: "item", item: it, slotName: it.slot || "Flask" });
        return;
      }
      if (t.closest("[data-ov-toggle-notables]")) {
        showAllNotables = !showAllNotables;
        renderBelowGear(document.getElementById("wbOverviewBelowGear"), activeData());
      }
    });

    document.addEventListener("poe2:result-change", scheduleSync);
    document.addEventListener("poe2:config-eval", scheduleSync);
    document.addEventListener("poe2:audit-ready", scheduleSync);
    document.addEventListener("poe2:icons-ready", scheduleSync);
    document.addEventListener("poe2:tab-change", e => {
      if (e && e.detail && e.detail.tab === "overview") scheduleSync();
    });
    if (document.readyState !== "loading") scheduleSync();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire);
  else wire();

  window.POE2_OVERVIEW_STAGE = { sync, inspectEntity, warmAssets, isTreeReady: () => treeReady };
})();
