"use strict";
/* Result sheet: hero/stats/skills/items. Old rows: not-in-data. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const safeUrl = u => (typeof window !== "undefined" && window.safeUrl) ? window.safeUrl(u) : (typeof u === "string" && /^https?:\/\//i.test(u.trim()) ? u.trim() : "");
  const num = v => (v === null || v === undefined || !Number.isFinite(+v)) ? "—" : Math.round(+v).toLocaleString();
  const arr = v => Array.isArray(v) ? v : [];
  const loadMod = (winKey, path) => (typeof window !== "undefined" && window[winKey]) || (typeof require !== "undefined" ? require(path) : null);
  const DEF = loadMod("POE2_DEFENCE", "./defence.js");
  const VER = loadMod("POE2_VERSION", "./version.js");
  const WS = loadMod("POE2_WEAPONSETS", "./weaponsets.js");
  const MECH = loadMod("POE2_MECHANIC", "./mechanic.js");
  const MKT = loadMod("POE2_MARKET", "./market.js");
  const OPT = loadMod("POE2_OPTIMIZER_UI", "./optimizer-ui.js");
  const presetLineHTML = DEF ? DEF.presetLineHTML : () => "", defenceHTML = DEF ? DEF.defenceHTML : () => "";
  const configChipsHTML = DEF ? DEF.configChipsHTML : () => "", maxHitHTML = DEF ? DEF.maxHitHTML : () => "";
  const mainSkillOf = (row, resp, ctx) => (resp && resp.input && resp.input.main) || (ctx && ctx.main)
    || (arr(row && row.skillGroups)[0] || {}).name || String((row && row.label) || "Build").split(/[\s:[+]/)[0];
  const enemyLabelOf = (row, resp, ctx) => {
    const uc = (resp && resp.input && resp.input.use_case) || (ctx && ctx.enemy) || null;
    if (uc) return {mapping:"mapping", boss:"map boss", pinnacle:"pinnacle boss"}[uc] || uc;
    const boss = row && row.enemy && row.enemy.enemyIsBoss;
    return boss === "Pinnacle" ? "pinnacle boss" : boss === "Boss" ? "map boss" : "mapping";
  };
  const tipHTML = (id, text) => `<div class="tip" id="${id}" hidden>${text}</div>`;
  const qbtn = (id, label) => `<button type="button" class="qbtn" data-tip="${id}" aria-expanded="false" aria-label="${esc(label)}">?</button>`;
  function wireTips(root) {
    if (!root) return;
    root.querySelectorAll("[data-tip]").forEach(b => {
      b.onclick = () => {
        const tip = document.getElementById(b.dataset.tip);
        if (!tip) return;
        tip.hidden = !tip.hidden;
        b.setAttribute("aria-expanded", String(!tip.hidden));
      };
    });
  }
  function heroHTML(row, resp, iconFn, ctx) {
    if (!row) return "";
    const main = mainSkillOf(row, resp, ctx);
    const cls = (resp && resp.input && resp.input.cls) || (ctx && ctx.className) || "";
    const asc = row.ascendancy || (resp && resp.input && resp.input.asc) || (ctx && ctx.ascendancy) || "";
    const level = (resp && resp.input && resp.input.level) || (ctx && ctx.level) || "";
    const syn = MECH && MECH.of(row) ? "" : row.synergySet && row.synergySet.label;
    const sub = [resp && resp.mode === "market" ? "Market-first" : resp && resp.mode === "generated" ? "Generated target (reference)" : "",
      cls, asc, level ? "Level " + level : "",
      enemyLabelOf(row, resp, ctx).replace(/^./, c => c.toUpperCase()), syn || ""].filter(Boolean).join(" · ");
    const spirit = row.spirit || {};
    const chip = (k, v) => `<span class="stat-chip">${k} <b>${v}</b></span>`;
    return `<section class="result-hero" aria-label="Selected build">
      <span class="hero-icon">${iconFn ? iconFn("skills", main, 64) : ""}</span>
      <div class="hero-main"><div class="buildname">${esc(main)}</div>
      <div class="sub">${esc(sub)}${row.rank ? ` · Rank #${esc(row.rank)}` : ""}</div>${MECH ? MECH.badgeHTML(row) : ""}${OPT ? OPT.badgeHTML(row) : ""}</div>
      <div class="stat-chips">
        ${chip(esc(main) + " DPS", num(row.mainSkillDPS ?? (arr(row.skillDPS).find(x=>x&&x.name===main)||{}).dps ?? row.totalDPS))}
        ${chip("FullDPS", num(row.fullDPS))}
        ${chip("EHP", num(row.totalEHP))}
        ${chip("Life", num(row.life))}
        ${chip("Spirit", num(spirit.reserved) + "/" + num(spirit.total))}
        <button type="button" class="open-lab-btn" data-open-lab-selected${row.calcRequest ? "" : " disabled"} title="${row.calcRequest ? "Analyze and upgrade this build in PoB Doctor & Lab" : "Re-run Generate to enable Lab analysis"}">Open in Lab</button>
      </div>
      ${window.POE2_SUPPORT_WARNINGS ? window.POE2_SUPPORT_WARNINGS.estimateHTML(row.pureBrutalityEstimate) : ""}
      ${MECH ? (MECH.cardHTML(row) || (MECH.dynamicCardHTML ? MECH.dynamicCardHTML(row, resp, ctx) : "")) : ""}${OPT ? OPT.cardHTML(row, resp) : ""}${configChipsHTML(row)}${presetLineHTML(row, resp)}
      ${qbtn("tipDps", "What FullDPS means")}
      ${tipHTML("tipDps", `FullDPS is PoB's roll-up over all skill groups, counting loop/herald skills as if they hit continuously — an <b>upper-bound comparison number</b>, not sustained single-target DPS. See “How to play / Build mechanic” for the per-skill split and “Details &amp; assumptions” for the comparability model.`)}
    </section>`;
  }
  function statsHTML(row, resp, ctx) {
    if (!row) return "";
    const main = mainSkillOf(row, resp, ctx);
    const mainDps = (arr(row.skillDPS).find(x => x && x.name === main) || {}).dps ?? row.totalDPS;
    const r = arr(row.resists);
    const res = (i, cls) => `<b class="${cls}">${r[i] === null || r[i] === undefined ? "—" : esc(r[i]) + "%"}</b>`;
    const spirit = row.spirit || {}, pts = row.points || {};
    const ks = arr(row.keystones).map(k => typeof k === "string" ? k : (k && k.name)).filter(Boolean);
    const kv = (k, v) => `<div class="kv"><span class="k">${esc(k)}</span><span class="v">${v}</span></div>`;
    return `<div class="compact-stats">
      ${kv(`FullDPS (${enemyLabelOf(row, resp, ctx)})`, num(row.fullDPS))}
      ${kv("Main skill DPS", num(row.mainSkillDPS ?? mainDps))}
      ${maxHitHTML(row)}
      ${kv("Effective HP", num(row.totalEHP))}
      ${kv("Life", num(row.life))}
      ${defenceHTML(row)}
      <div class="kv"><span class="k">Resistances F/C/L/Chaos</span>
        <span class="v">${res(0,"r-fire")} / ${res(1,"r-cold")} / ${res(2,"r-light")} / ${res(3,"r-chaos")}</span></div>
      ${kv("Spirit", `${num(spirit.reserved)} reserved · ${num(spirit.unreserved)} free`)}
      ${kv("Passive points", `${num(pts.regularUsed)} · Ascendancy ${num(pts.ascendancyUsed)}/${num(pts.ascendancyBudget)}`)}
      ${kv("Keystone", ks.length ? esc(ks.join(", ")) : "— none reported")}
      ${kv("Cost", "Trade instant-buyout — see Trade prices panel")}
    </div>`;
  }
  function supportCardHTML(name, gem, iconFn, info) {
    const icon = iconFn || (() => "");
    const meta = [gem && gem.level !== undefined ? `Level ${esc(gem.level)}` : "",
      gem && gem.quality !== undefined ? `Quality ${esc(gem.quality)}%` : "",
      info && info.tags ? esc(info.tags) : ""].filter(Boolean).join(" · ");
    const desc = info && info.description ? esc(info.description)
      : (typeof window !== "undefined" && !window.POE2_SUPPORT_INFO && window.POE2_ICON_LOADER && !window.POE2_ICON_LOADER.failed("support-info"))
        ? "Loading support description…" : "Effect description not in pinned PoB data — unknown, not invented.";
    return `<div class="support-card" role="note">
      <div class="sc-head">${icon("supports", name, 40)}
        <div><div class="sc-name">${esc(name)}</div><div class="gmeta">${meta || "level/quality not reported"}</div></div></div>
      <p class="support-desc">${desc}</p>
      ${arr(info && info.statLines).map(l => `<p class="support-stat">${esc(l)}</p>`).join("")}
      ${OPT ? OPT.supportCardGainHTML(gem) : ""}
      ${window.POE2_SUPPORT_WARNINGS ? window.POE2_SUPPORT_WARNINGS.cardHTML(name) : ""}
      ${info && info.source ? `<p class="note">Source: ${esc(info.source)}</p>` : ""}
    </div>`;
  }
  function skillGroupsHTML(row, iconFn, supportInfo, view) {
    const groups = arr(row && row.skillGroups);
    if (!groups.length) return "";
    const icon = iconFn || (() => "");
    const ST = (typeof window !== "undefined" && window.POE2_SKILL_TOGGLE) || null;
    const isSpirit = g => (ST && typeof ST.isSpiritGroup === "function") ? ST.isSpiritGroup(g) : Boolean(g && g.source !== "Default Attack" && (g.isSpirit === true || Number(g.spiritReserved) > 0));
    return `<h3>Skill groups (top candidate)</h3>` + (MECH ? MECH.skillsHTML(row) : "")
      + groups.map((g, gi) => {
        const gems = arr(g.gems), gem = gems[0] || {};
        const gIdx = Number.isInteger(g && g.index) && g.index >= 1 ? g.index : (gi + 1);
        const spiritGrp = isSpirit(g);
        const effEnabled = ST ? ST.getEffectiveEnabled(gIdx, g.enabled !== false) : (g.enabled !== false);
        const meta = [gem.level !== undefined ? `Level ${esc(gem.level)}` : "",
          gem.quality !== undefined ? `Quality ${esc(gem.quality)}%` : "",
          g.role ? esc(g.role) : "", (!spiritGrp && g.enabled === false) ? "disabled in this candidate" : ""].filter(Boolean).join(" · ");
        const supGems = gems.slice(1);
        const supNames = supGems.length ? supGems.map(s => s.name) : arr(g.supports);
        const sups = supNames.map((s, si) => {
          const sg = supGems[si] || {};
          const lvl = sg.level !== undefined ? ` ${esc(sg.level)}/${esc(sg.quality ?? 0)}` : "";
          const warnTxt = window.POE2_SUPPORT_WARNINGS && window.POE2_SUPPORT_WARNINGS.text(s);
          return `<button type="button" class="sup socketed" data-support="${esc(s)}" data-group="${gi}"
            data-level="${esc(sg.level ?? "")}" data-quality="${esc(sg.quality ?? "")}"${OPT ? OPT.supportGainAttrs(row, s) : ""}
            aria-expanded="false" title="${esc(s)} — tap for support info${warnTxt ? " — " + esc(warnTxt) : ""}">
            <span class="socket-ring">${icon("supports", s, 30)}</span><span>${esc(s)}${lvl}</span>${OPT ? OPT.supportGainPillHTML(row, s) : ""}${window.POE2_SUPPORT_WARNINGS ? window.POE2_SUPPORT_WARNINGS.badgeHTML(s) : ""}</button>`;
        }).join("");
        const dim = view && view !== "both" && WS && !WS.badgeOf(g).sets.includes(view === "set1" ? 1 : view === "set3" ? 3 : 2);
        const spOrig = Number(g.spiritReserved) || 0, spNow = effEnabled ? spOrig : 0;
        const spiritCtrl = spiritGrp ? `<span class="skill-spirit-ctrl"><span class="stat-chip skill-spirit-chip" data-spirit-val="${gIdx}" data-spirit-orig="${esc(spOrig)}" title="reserves ${esc(spNow)} Spirit">${esc(spNow)} Spirit</span>${ST ? ST.renderToggleBtnHTML(g, gi) : ""}</span>` : "";
        return `<div class="group result-group skill-group${dim ? " ws-dim" : ""}${effEnabled ? "" : " is-disabled"}" data-spirit-card="${gIdx}">
          <div class="gmain skill-group-head">${icon("skills", g.name, 44)}
            <div><div class="gname">${esc(g.name)} ${WS ? WS.badgeHTML(g) : ""} ${MECH ? MECH.engageBadgeHTML(row, g.name) : ""}</div>
            <div class="gmeta">${meta}</div></div>
            ${spiritCtrl}
          </div>
          <div class="sups socket-row">${sups || `<span class="note">no supports socketed</span>`}</div>
          <div class="support-card-host" data-host="${gi}"></div>
        </div>`;
      }).join("")
      + `<p class="note">Supports are socketed under each main gem (icon + name + level/quality in the sockets); hover or tap a support for its effect card. Spirit reservation is shown per group. Granted skills from gear/ascendancy ride along in their groups.</p>`;
  }
  function wireSupports(root, iconFn, supportInfo) {
    if (!root) return;
    root.querySelectorAll("[data-support]").forEach(b => {
      const show = () => {
        const host = root.querySelector(`[data-host="${b.dataset.group}"]`);
        if (!host) return;
        const gem = {
          level: b.dataset.level === "" ? undefined : +b.dataset.level,
          quality: b.dataset.quality === "" ? undefined : +b.dataset.quality,
          dpsGainPct: b.dataset.gainDps === "" || b.dataset.gainDps === undefined ? undefined : +b.dataset.gainDps,
          ehpGainPct: b.dataset.gainEhp === "" || b.dataset.gainEhp === undefined ? undefined : +b.dataset.gainEhp,
        };
        const infoMap = supportInfo || (typeof window !== "undefined" && window.POE2_SUPPORT_INFO) || null;
        host.innerHTML = supportCardHTML(b.dataset.support, gem, iconFn, infoMap ? infoMap[b.dataset.support] : undefined);
        root.querySelectorAll("[data-support]").forEach(x => x.setAttribute("aria-expanded", String(x === b)));
        if (!infoMap && typeof window !== "undefined" && window.POE2_ICON_LOADER && !window.POE2_ICON_LOADER.failed("support-info")) {
          window.POE2_ICON_LOADER.load("support-info").then(() => {
            if (!host.isConnected || b.getAttribute("aria-expanded") !== "true") return;
            host.innerHTML = supportCardHTML(b.dataset.support, gem, iconFn, (window.POE2_SUPPORT_INFO || {})[b.dataset.support]);
            if (window.POE2_ICON_LOADER) window.POE2_ICON_LOADER.hydrate(host);
          }).catch(() => {
            if (!host.isConnected || b.getAttribute("aria-expanded") !== "true") return;
            host.innerHTML = supportCardHTML(b.dataset.support, gem, iconFn, undefined);
          });
        }
      };
      b.addEventListener("mouseenter", show);
      b.addEventListener("focus", show);
      b.onclick = show;
    });
  }
  function priceLineHTML(price) {
    if (!price) return "";
    if (price.status === "priced")
      return `<div class="ic-price">Trade (instant buyout): <b>${esc(price.amount)} ${esc(price.currency)}</b> · ${esc(price.listingCount)} listings · fetched ${esc(price.fetchedAt)}${price.cached ? " (cached)" : ""}</div>`;
    if (price.status === "not-measured")
      return `<div class="ic-price">Trade price not measured — ${esc(price.reason || "rate limited")}</div>`;
    return `<div class="ic-price">Trade price unknown — ${esc(price.reason || "no matching instant-buyout listings")}</div>`;
  }
  function cleanLegacyModLine(s) {
    const AUG = loadMod("POE2_AUGMENTS", "./augments.js");
    if (AUG && typeof AUG.cleanLegacyModLine === "function") return AUG.cleanLegacyModLine(s);
    let t = String(s == null ? "" : s).trim();
    if (!t) return "";
    const rm = /\{range:([0-9.]+)\}/i.exec(t);
    if (rm) {
      const r = Math.max(0, Math.min(1, parseFloat(rm[1])));
      if (Number.isFinite(r)) {
        t = t.replace(/\((\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\)/g, (_, a, b) => {
          const lo = parseFloat(a), hi = parseFloat(b), v = lo + r * (hi - lo);
          return (!a.includes(".") && !b.includes(".")) ? String(Math.round(v)) : String(Number(v.toFixed(2)));
        });
      }
    }
    return t.replace(/\{[^}]*\}/g, "").replace(/\s+/g, " ").trim();
  }
  function dedupItemMods(item) {
    const AUG = loadMod("POE2_AUGMENTS", "./augments.js");
    if (AUG && typeof AUG.dedupItemMods === "function") return AUG.dedupItemMods(item, arr);
    const norm = s => cleanLegacyModLine(s).replace(/^Bonded:\s*/i, "").replace(/\s+/g, " ").trim().toLowerCase();
    const runeSet = new Set();
    for (const m of arr(item && item.runeMods)) {
      const cl = cleanLegacyModLine(m && typeof m === "object" ? (m.line || "") : String(m || ""));
      if (cl) { runeSet.add(cl.toLowerCase()); runeSet.add(norm(cl)); }
    }
    const enchSet = new Set(), enchants = [];
    for (const raw of arr(item && item.enchantMods)) {
      const cl = cleanLegacyModLine(raw), n = norm(cl);
      if (!cl || runeSet.has(cl.toLowerCase()) || runeSet.has(n) || enchSet.has(n)) continue;
      enchSet.add(cl.toLowerCase()); enchSet.add(n); enchants.push(cl);
    }
    const impSet = new Set(), implicits = [];
    for (const raw of arr(item && item.implicitMods)) {
      const cl = cleanLegacyModLine(raw), n = norm(cl);
      if (!cl || runeSet.has(cl.toLowerCase()) || runeSet.has(n) || enchSet.has(cl.toLowerCase()) || enchSet.has(n) || impSet.has(n)) continue;
      impSet.add(n); implicits.push(cl);
    }
    return { enchants, implicits };
  }
  function headerStatsHTML(item) {
    const hs = arr(item && item.headerStats).filter(h => h && h.label && h.value != null && String(h.value).trim() !== "");
    if (!hs.length) return "";
    return `<div class="ic-header-stats">${hs.map(h =>
      `<div class="ic-hstat"><span class="ic-hstat-k">${esc(h.label)}:</span> <b class="ic-hstat-v num">${esc(h.value)}</b></div>`
    ).join("")}</div>`;
  }
  function modMetaTagsHTML(meta) {
    if (!meta || typeof meta !== "object") return "";
    const tags = [];
    for (const k of ["fractured", "crafted", "desecrated", "mutated"]) {
      if (meta[k]) tags.push(`<span class="tag mod-prov mod-prov-${k}">${k}</span>`);
    }
    return tags.length ? " " + tags.join(" ") : "";
  }
  function buildModGroups(item) {
    if (arr(item.modDetails).length) return item.modDetails;
    if (arr(item.modGroups).length) return item.modGroups;
    const rawMods = arr(item.mods).length ? arr(item.mods) : arr(item.explicitMods);
    const metaList = arr(item.explicitModMeta);
    if (!metaList.length) return rawMods.map(line => ({ line: cleanLegacyModLine(line), kind: null }));
    if (!rawMods.length) return metaList.map(m => ({ line: cleanLegacyModLine(m && m.line), kind: null, meta: m }));
    const byLine = new Map();
    for (const m of metaList) {
      if (m && m.line) byLine.set(cleanLegacyModLine(m.line).toLowerCase(), m);
    }
    return rawMods.map((l, i) => {
      const cl = cleanLegacyModLine(l), atIdx = metaList[i];
      const meta = (atIdx && cleanLegacyModLine(atIdx.line).toLowerCase() === cl.toLowerCase()) ? atIdx : (byLine.get(cl.toLowerCase()) || null);
      return { line: cl, kind: null, meta };
    });
  }
  function itemCardHTML(item, slotName, opts) {
    opts = opts || {};
    if (!item) return `<div class="ic-name dim">${esc(slotName)} — empty</div><div class="ic-base">Nothing equipped in this slot in the calculated build — an honest empty slot, nothing calculated here.</div>`;
    const display = item.displayName || item.name || item.base || slotName;
    const isJewel = /^Jewel /.test(item.slot || slotName || "");
    const typeLine = isJewel ? "Jewel" : [item.base || item.baseName, slotName].filter(Boolean).join(" · ");
    const hStats = headerStatsHTML(item);
    const qiParts = [];
    if (item.quality !== null && item.quality !== undefined) qiParts.push(`Quality: +${esc(item.quality)}%`);
    if (item.itemLevel !== null && item.itemLevel !== undefined) qiParts.push(`Item Level: ${esc(item.itemLevel)}`);
    const facts = [];
    if (qiParts.length) facts.push(qiParts.join(" · "));
    if (item.requirements) facts.push(esc(item.requirements));
    const AUG = loadMod("POE2_AUGMENTS", "./augments.js");
    const ART = typeof window !== "undefined" ? window.POE2_ITEM_ART : null;
    const topArt = ART && typeof ART.slotArtHTML === "function"
      ? `<div class="ic-icon ic-icon-top">${ART.slotArtHTML(item, slotName)}${typeof ART.socketsOverlayHTML === "function" ? ART.socketsOverlayHTML(item) : ""}</div>`
      : "";
    const deduped = dedupItemMods(item);
    const enchants = AUG ? AUG.enchantHTML(item, esc, arr) : deduped.enchants.map(m => `<div class="mod enchant">${esc(m)} <span class="tag">enchant</span></div>`).join("");
    const runeMods = AUG ? AUG.runeModsHTML(item, esc, arr) : "";
    const implicits = deduped.implicits.map(m => `<div class="mod implicit">${esc(m)}</div>`).join("");
    const groups = buildModGroups(item);
    const tierBadge = g => g.tier
      ? `<span class="tier-badge t${g.tier <= 2 ? "hi" : g.tier <= 4 ? "mid" : "lo"}" title="Tier ${esc(g.tier)} of ${esc(g.tiersTotal)} · mod level ${esc(g.level)}${g.rollPct != null ? ` · roll ${esc(g.rollPct)}% of range` : ""}">T${esc(g.tier)}</span>${g.range ? `<span class="tier-range">${esc(g.range)}</span>` : ""}`
      : g.fixed ? `<span class="tier-badge fixed" title="Fixed mod — does not roll in tiers">fixed</span>`
      : arr(item.modDetails).length ? `<span class="tier-badge unknown" title="Tier unknown — not in pinned PoB mod pool for this base, not invented">unknown</span>` : "";
    const modRow = g => `<div class="mod tier-row"><span class="tier-mod">${g.kind ? `<span class="affix-marker ${g.kind.toLowerCase()}" title="${esc(g.kind)}${g.affix ? " — " + esc(g.affix) : ""}">${g.kind[0]}</span> ` : ""}${esc(cleanLegacyModLine(g.line))}${modMetaTagsHTML(g.meta)}</span><span class="tier-side">${tierBadge(g)}</span></div>`;
    const tierNote = groups.some(g => g.tier)
      ? `<div class="tier-note">${esc(item.tierNote || "Tiers at assumed item level 82")} · Tier = rank by mod level within its group on this base (pinned PoB data; T1 highest). Range = that tier's roll range.</div>`
      : item.tierNote ? `<div class="tier-note">${esc(item.tierNote)}</div>` : "";
    const prefixes = groups.filter(g => g.kind === "Prefix"), suffixes = groups.filter(g => g.kind === "Suffix"), unmarked = groups.filter(g => !g.kind);
    const mods = groups.length ? [prefixes, suffixes, unmarked].filter(x => x.length).map(x => `<div class="mod-group">${x.map(modRow).join("")}</div>`).join("")
      : `<div class="mod note">No modifiers — base item as calculated.</div>`;
    const sockets = AUG ? AUG.socketChipsHTML(item, esc, arr) : "";
    const absent = [];
    if (item.quality === null || item.quality === undefined) absent.push("quality");
    if (!Array.isArray(item.sockets) && item.socketLimit == null) absent.push("sockets / runes");
    if (item.itemLevel === null || item.itemLevel === undefined) absent.push("item level");
    const stObj = (typeof window !== "undefined" && ((typeof window.POE2_APP_STATE === "function" && window.POE2_APP_STATE()) || window.POE2_STATE)) || null;
    const selRow = stObj && stObj.selectedRow;
    const hideAbsent = !!(opts.hideAbsentTag || item.provenance === "imported" || (selRow && (selRow.isImported || selRow.source === "imported")));
    const absentTag = absent.length && !hideAbsent ? `<div class="note"><span class="tag">illustrative — ${absent.join(" / ")} not in calc data yet</span></div>` : "";
    const footer = [item.corrupted ? "Corrupted" : "", item.targetLabel || "", opts.baseLine || "", item.provenance ? `source: ${item.provenance}` : ""].filter(Boolean).join(" · ");
    const legacyIcon = !ART ? (opts.iconSrc ? `<div class="ic-icon"><img src="${esc(opts.iconSrc)}" alt="" aria-hidden="true"></div>` : (typeof window !== "undefined" && window.POE2_ICON_LOADER ? window.POE2_ICON_LOADER.pendingItemHTML("itemcard", item, slotName) : "")) : "";
    return `<div class="ic rarity-${esc(String(item.rarity || "normal").toLowerCase())}">
      ${topArt}
      <div class="ic-name">${esc(display)}</div>
      <div class="ic-base">${esc(typeLine)}</div>
      ${item.name && item.name !== display ? `<div class="ic-base">${esc(item.name)}</div>` : ""}
      ${(hStats || facts.length) ? `<hr>${hStats}${facts.length ? `<div class="ic-facts">${facts.map(f => `<div>${f}</div>`).join("")}</div>` : ""}` : ""}
      ${enchants ? `<hr>${enchants}` : ""}
      ${implicits ? `<hr>${implicits}` : ""}
      <hr>${mods}${tierNote}${runeMods ? `<hr>${runeMods}` : ""}${sockets}
      ${item.augmentNote ? `<div class="mod-note augment-note">${esc(item.augmentNote)}</div>` : ""}
      ${arr(item.augmentWarnings).length ? `<div class="mod-note augment-warning" role="alert">Augment legality warning: ${esc(item.augmentWarnings.join("; "))} — calculated as supplied, not altered.</div>` : ""}
      ${item.modNote ? `<div class="mod-note">${esc(item.modNote)}</div>` : ""}
      ${safeUrl(item.tradeUrl) ? `<div class="trade-link"><a href="${esc(safeUrl(item.tradeUrl))}" target="_blank" rel="noopener">${esc(item.tradeLabel || "Find similar on trade")}</a></div>` : ""}
      ${item.effectsInactive ? `<div class="effects-inactive">Effects inactive in this calculation — this item's effects are not counted in the numbers above.</div>` : ""}
      ${MKT ? MKT.itemListingHTML(item, opts) : ""}${priceLineHTML(opts.price)}
      ${footer ? `<hr><div class="ic-footer">${esc(footer)}</div>` : ""}
      ${absentTag}${legacyIcon}
    </div>`;
  }
  function barRow(name, dps, sharePct) {
    const w = Math.max(0, Math.min(100, sharePct || 0));
    return `<div class="bar-row"><span class="bar-name">${esc(name)}</span><span class="bar"><span class="bar-fill" style="width:${w.toFixed(1)}%"></span></span><span class="bar-val">${num(dps)} · ${w.toFixed(1)}%</span></div>`;
  }
  function damageBarsHTML(row) {
    const sd = arr(row && row.skillDPS).filter(x => x && Number.isFinite(+x.dps));
    let out = `<h3>Where the damage comes from</h3>`;
    if (!sd.length) {
      out += `<p class="note">Per-skill DPS breakdown not reported by the calc for this candidate — no split is invented.</p>`;
    } else {
      const total = sd.reduce((n, x) => n + (+x.dps), 0);
      out += sd.map(x => barRow(x.name, x.dps, total ? 100 * (+x.dps) / total : 0)).join("")
        + `<p class="note">Shares are arithmetic on PoB's per-skill DPS (${sd.map(x => num(x.dps)).join(" + ")} = ${num(total)}). Loop/herald skills are counted as hitting continuously, so treat the total as an upper bound.</p>`;
    }
    const types = arr(row && row.damageTypes).filter(x => x && x.type);
    if (types.length) {
      out += `<h3>Damage types</h3>` + types.map(x => barRow(x.type, x.dps, x.share == null ? null : (+x.share <= 1 ? 100 * (+x.share) : +x.share))).join("");
    } else {
      out += `<p class="note">A physical/fire/cold/lightning/chaos damage-type split is not reported by the calc yet.</p>`;
    }
    return out;
  }
  function howToPlayHTML(row) {
    const how = row && row.howToPlay, comp = (row && row.comparability) || {};
    let body = "";
    if (comp.model === "utility-not-main") body += `<p class="utility-label"><strong>Supporting group, not a build main.</strong> ${esc(comp.label || "")}</p>`;
    if (how && (arr(how.steps).length || how.mechanic)) {
      if (how.title) body += `<h3>${esc(how.title)}</h3>`;
      if (arr(how.steps).length) body += `<ol class="steps">${how.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>`;
      if (how.mechanic) body += `<p>${esc(how.mechanic)}</p>`;
      if (how.source) body += `<p class="note">Source: ${esc(how.source)}</p>`;
    } else if (!(MECH && MECH.of(row))) {
      body += `<p class="note">No play guide yet for this build — no rotation is invented here. The skill groups and damage split below are the calculated facts.</p>`;
      if (row && row.synergySet && row.synergySet.mechanic) body += `<p>${esc(row.synergySet.mechanic)}</p>`;
    }
    if (MECH) body += MECH.howToPlayHTML(row);
    body += damageBarsHTML(row || {});
    return `<details class="sheet-details" id="howToPlay"><summary>How to play / Build mechanic</summary><div class="det-body">${body}</div></details>`;
  }
  function synergyCostText(c) {
    if (!c) return "cost unknown";
    if (c.status === "pending-async") return "trade price pending (priced async after Generate; " + arr(c.unknown).join(", ") + " not priced yet)";
    return "cost unknown (" + arr(c.unknown).join(", ") + " unpriced on trade site)";
  }
  function tradePricesHTML(state) {
    if (!state) return "";
    let body = "";
    if (state.status === "loading" && !(state.data && arr(state.data.prices).length))
      body = `<p class="note">Pricing on the trade site (instant buyout, paced) — Generate result above is already final; prices fill in here.</p>`;
    else if (state.status === "error")
      body = `<p class="note">Trade pricing unavailable: ${esc(state.error || "unknown error")} — prices unknown, never estimated.</p>`;
    else if (state.data) {
      const d = state.data;
      body = arr(d.prices).map(pr => `<div class="kv"><span class="k">${esc(pr.slot || "")} · ${esc(pr.name || pr.base || "")}</span>
        <span class="v">${pr.status === "priced" ? `${esc(pr.amount)} ${esc(pr.currency)} · ${esc(pr.listingCount)} listings` : pr.status === "not-measured" ? "not measured (rate limit)" : "price unknown"}</span></div>`).join("")
        + `<p class="note">Total (priced items only): ${Object.entries(d.totals || {}).length ? Object.entries(d.totals).map(([c, v]) => `${esc(v)} ${esc(c)}`).join(" + ") : "nothing priced yet"}${arr(d.unpriced).length ? ` · unpriced: ${esc(d.unpriced.join(", "))}` : ""}. Trade site instant buyout (securable), ${esc(d.league || "")}, fetched ${esc(d.fetchedAt || "")}. Rares matched by base + key mods at ≥85% of target rolls; totals sum per currency (no FX conversion invented).</p>`;
    }
    return `<details class="sheet-details" id="tradePrices" open><summary>Trade prices (instant buyout)</summary><div class="det-body">${body}</div></details>`;
  }
  function synergyHTML(rows) {
    const syn = arr(rows).filter(r => r && r.synergySet);
    if (!syn.length) return "";
    const cfg = r => r.config && Object.keys(r.config).length ? " · config " + Object.entries(r.config).map(([k, v]) => k + "=" + v).join(", ") : "";
    const ks = r => arr(r.keystones).length ? " · keystones " + r.keystones.map(k => k.name).join(", ") : "";
    const ws = r => WS ? " · " + WS.summaryText(r) : "";
    const seen = new Set();
    return `<h3>Unique synergy sets (curated candidates)</h3>` + syn.map(r => {
      const key = r.synergySet.label + "|" + (r.synergySet.mechanic || "");
      const first = !seen.has(key); seen.add(key);
      return `<div class="kv"><span class="k">${esc(r.synergySet.label)} · ${esc(r.ascendancy || "")} · ${esc(r.tree || "")}</span>
        <span class="v">${num(r.fullDPS)} FullDPS · ${num(r.totalEHP)} EHP · resists ${arr(r.resists).join("/")} · ${esc(synergyCostText(r.synergySet.cost))}</span></div>`
        + (first ? `<p class="note">${esc(r.synergySet.mechanic || "")}${esc(cfg(r))}${esc(ks(r))}${esc(ws(r))}</p>` : "");
    }).join("") + `<p class="note">Weapon sets and config preset are modelled (Greentusk pair rides set 2 with Engage; Frenzy max, Rage 10, Parried/Bleeding assumed — see Generate notes). Blood Magic life-cost scaling is not implemented in pinned PoB, so Blood Price ranks by gear stats only. Search slot "Synergy set" evaluates each set against the baseline.</p>`;
  }
  function detailsHTML(resp, row) {
    resp = resp || {}; row = row || {};
    const comp = row.comparability || {}, pts = row.points || {}, spirit = row.spirit || {}, enemy = row.enemy || {}, em = resp.enemyModel || {};
    const cfgEntries = row.config && Object.keys(row.config).length ? Object.entries(row.config).map(([k, v]) => `${k}=${v}`).join(", ") : "none reported";
    const ks = arr(row.keystones).map(k => typeof k === "string" ? k : (k && k.name)).filter(Boolean);
    const ws = WS ? WS.summaryText(row) : "";
    const line = (k, v) => `<div class="kv"><span class="k">${esc(k)}</span><span class="v">${v}</span></div>`;
    let body = VER ? VER.detailsHTML() : "";
    if (comp.model || comp.label) body += `<p class="note"><strong>Comparability (${esc(comp.model || "")}):</strong> ${esc(comp.label || "")}</p>`;
    body += line("Enemy model", `${esc(enemyLabelOf(row, resp))}, level ${esc(enemy.enemyLevel ?? em.enemyLevel ?? 82)}${enemy.enemyIsBoss ? ` (enemyIsBoss ${esc(enemy.enemyIsBoss)})` : ""}${em.enemyDamageType ? ` · damage type ${esc(em.enemyDamageType)}` : ""}`);
    body += line("Passive points", `${num(pts.regularUsed)}/${num(pts.regularBudget)} regular · ${num(pts.ascendancyUsed)}/${num(pts.ascendancyBudget)} ascendancy${pts.withinBudget === false ? " · OVER BUDGET (excluded)" : ""}`);
    body += line("Tree / gear set", `${esc(row.tree || "—")} · ${esc(row.gearSet || "no gear set")} · resist gear ${row.resistGear ? "on" : "off"} · resist gate ${row.gatePass ? "pass" : "not passed"}`);
    body += line("config preset", esc(cfgEntries));
    body += line("Keystones", ks.length ? esc(ks.join(", ")) : "— none reported");
    if (ws) body += line("Weapon sets", esc(ws));
    if (MECH) body += MECH.detailsLineHTML(row);
    if (WS) body += WS.modelTableHTML(row);
    body += line("TotalDPS (main skill)", num(row.totalDPS));
    body += line("Energy Shield / recovery", `${num(row.energyShield)} ES · ${esc((row.recovery && row.recovery.summary) || "no recovery layer modelled")}`);
    body += line("Cost", "trade site instant-buyout, priced async after Generate — see Trade prices panel (archetype rares are targets matched by base + key mods, not listings)");
    if (spirit.total !== undefined)
      body += `<p class="note">Spirit ${num(spirit.reserved)} reserved / ${num(spirit.total)} total (${num(spirit.unreserved)} unreserved)${spirit.unreserved < 0 ? " — WARNING over-reserved" : ""}. FullDPS is PoB's roll-up over all groups (loop/herald hit DPS included, see breakdown) — an upper-bound comparison number for 2-button loops.</p>`;
    if (arr(row.skillDPS).length) body += `<p class="note">DPS breakdown: ${row.skillDPS.map(x => esc(x.name) + " " + num(x.dps)).join(" · ")}</p>`;
    if (arr(row.jewels).length)
      body += `<h3>Jewels (top candidate)</h3>` + row.jewels.map(j => `<div class="kv"><span class="k">${esc(j.displayName || j.name || j.base)} · socket node ${esc(j.nodeId)} · ${esc(j.provenance || "")}</span><span class="v">${esc(arr(j.mods).join(" · "))}</span></div>`).join("")
        + `<p class="note">Jewels socket into allocated passive-tree sockets; socket path points are paid inside the point budget (see notes). Pin a jewel into Jewel 1 or Search Jewel 1 to swap the first socket.</p>`;
    body += synergyHTML(arr(resp.results).concat(arr(resp.excluded)));
    if (arr(resp.notes).length) body += `<h3>Model notes</h3>` + resp.notes.map(n => `<p class="note">${esc(n)}</p>`).join("");
    if (arr(resp.excluded).length) body += `<h3>Excluded candidates</h3>` + resp.excluded.map(r => `<div class="kv"><span class="k">${esc(r.label || "")} — ${esc(r.excludedReason || "excluded")}</span><span class="v">${num(r.fullDPS)} FullDPS · ${num(r.totalEHP)} EHP</span></div>`).join("");
    if (arr(resp.failures).length) body += `<h3>Failed candidates</h3>` + resp.failures.map(f => `<p class="note">${esc(f.label || "")}: ${esc(f.error || "")}</p>`).join("");
    body += `<p class="note">Candidates: ${num(resp.calculated)} calculated${resp.candidateCap ? `, candidate cap ${esc(resp.candidateCap)}` : ""}${resp.truncated ? ", truncated at the cap (more combinations exist)" : ""}${resp.elapsedMs ? `, calc ${num(resp.elapsedMs)} ms` : ""}. Target items: real bases with legal modifiers you could find or craft toward — not listings copied from the market. Prices come from the trade site (instant buyout), priced async after Generate; unpriced items stay unknown.</p>`;
    return `<details class="sheet-details" id="detailsAssumptions"><summary>Details &amp; assumptions</summary><div class="det-body">${body}</div></details>`;
  }
  function alternativesHTML(resp, selectedIndex) {
    const rows = arr(resp && resp.results);
    if (!rows.length) return "";
    const slim = rows.slice(0, 5).map((r, i) => `<div class="alt-chip-wrap"><button type="button" class="alt-chip" data-alt="${i}" aria-pressed="${i === selectedIndex}" title="${esc(r.label || "")}">
        <b>#${esc(r.rank ?? i + 1)}</b><span class="alt-label">${r.isOptimized ? `<span class="opt-badge">OPTIMIZED</span> ` : ""}${esc(r.label || "")}</span>
        <span class="alt-nums">${num(r.fullDPS)} DPS · ${num(r.totalEHP)} EHP${r.presetPick ? " · preset pick" : ""}${r.paretoTier ? ` · Pareto ${esc(r.paretoTier)}` : ""}${r.defence && r.defence.benchmark ? (r.defence.benchmark.pass ? " · T15 PASS" : " · T15 fail") : ""}</span>
      </button><button type="button" class="open-lab-btn" data-open-lab="${i}"${r && r.calcRequest ? "" : " disabled"}>Open in Lab</button></div>`).join("");
    const table = rows.map((r, i) => `<tr class="${i === selectedIndex ? "sel" : ""}">
        <td class="num"><button type="button" class="alt-pick" data-alt="${i}" aria-pressed="${i === selectedIndex}">${esc(r.rank ?? i + 1)}</button></td>
        <td>${r.isOptimized ? `<span class="opt-badge">OPTIMIZED</span> ` : ""}${esc(r.label || "")}</td>
        <td class="num">${num(r.fullDPS)}</td><td class="num">${num(r.totalEHP)}</td><td class="num">${num(r.life)}</td>
        <td class="num">${arr(r.resists).join("/")}</td><td>${esc((r.comparability || {}).model || "")}</td>
        <td><button type="button" class="open-lab-btn" data-open-lab="${i}"${r && r.calcRequest ? "" : " disabled"}>Open in Lab</button></td></tr>`).join("");
    return `<section class="panel alternatives" aria-label="Alternatives">
      <h2>Alternatives <span class="note">${rows.length} ranked candidates — selecting one re-renders the sheet above</span></h2>
      <div class="body"><div class="alt-strip">${slim}</div>
      <details class="sheet-details alt-full"><summary>Full ranked table (${rows.length} candidates)</summary>
        <div class="det-body"><div class="tablewrap"><table>
          <thead><tr><th>#</th><th>Build</th><th class="num">FullDPS</th><th class="num">EHP</th><th class="num">Life</th><th class="num">Resists</th><th>Model</th><th>Lab</th></tr></thead>
          <tbody>${table}</tbody></table></div>
        <p class="note">Compare only within the same comparability model — see Details &amp; assumptions. Excluded candidates (over point budget / resist gate) are listed there with their reasons.</p></div>
      </details></div></section>`;
  }
  const api = { esc, num, heroHTML, statsHTML, skillGroupsHTML, itemCardHTML, supportCardHTML, wireSupports,
    tradePricesHTML, priceLineHTML, damageBarsHTML, howToPlayHTML, detailsHTML, alternativesHTML, synergyHTML, wireTips, qbtn, tipHTML,
    cleanLegacyModLine, dedupItemMods, headerStatsHTML, modMetaTagsHTML, buildModGroups };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") { window.POE2_RESULT = api; window.synergyHTML = synergyHTML; }
})();
