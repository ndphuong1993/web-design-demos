"use strict";
/* Phase 5D: Solved-Exile Build Stats, Paper-Doll Gear Grid & Check-an-Item Tester */
window.POE2_PAPERDOLL_UI = (() => {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = v => (v === null || v === undefined || !Number.isFinite(+v))
    ? "—" : Math.round(+v).toLocaleString();
  const pct = (v, digits = 1) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return "—";
    return `${n >= 0 ? "+" : ""}${n.toFixed(digits)}%`;
  };
  const arr = v => Array.isArray(v) ? v : [];

  const DOLL_SLOTS = [
    ["Weapon 1", "Weapon 1", "lab-pos-weapon1"],
    ["Helmet", "Helmet", "lab-pos-helmet"],
    ["Amulet", "Amulet", "lab-pos-amulet"],
    ["Weapon 2", "Weapon 2", "lab-pos-weapon2"],
    ["Ring 1", "Ring 1", "lab-pos-ring1"],
    ["Body Armour", "Body Armour", "lab-pos-body"],
    ["Ring 2", "Ring 2", "lab-pos-ring2"],
    ["Gloves", "Gloves", "lab-pos-gloves"],
    ["Belt", "Belt", "lab-pos-belt"],
    ["Boots", "Boots", "lab-pos-boots"],
  ];

  const CHECK_SLOTS = [
    "Auto-Detect", "Weapon 1", "Weapon 2", "Helmet", "Body Armour",
    "Gloves", "Boots", "Amulet", "Ring 1", "Ring 2", "Belt",
  ];
  let doctorLensOn = false;
  function setDoctorLens(on) {
    doctorLensOn = !!on;
    if (typeof document !== "undefined") {
      const val = doctorLensOn ? "on" : "off";
      document.querySelectorAll(".lab-doll-grid, #wbApp").forEach(el => {
        el.setAttribute("data-doctor-lens", val);
      });
      document.querySelectorAll("[data-lab-lens], [data-wb-lens]").forEach(b => {
        const want = (b.dataset.labLens || b.dataset.wbLens) === val;
        b.setAttribute("aria-pressed", String(want));
      });
    }
  }
  const getDoctorLens = () => doctorLensOn;

  function customWarningHTML(audit) {
    const warn = audit && audit.customModWarning;
    if (!warn || !warn.flagged) return "";
    const count = warn.lineCount || 0;
    const rawPreview = warn.preview !== undefined ? warn.preview : (audit.inspector && audit.inspector.customModsText);
    const preview = Array.isArray(rawPreview) ? rawPreview.join("\n") : String(rawPreview || "");
    return `<div class="lab-custom-banner" role="alert">
      <strong>Custom Modifiers Detected: ${esc(count)} custom mod lines active in this PoB</strong>
      <span class="note">Anti-PoB-Warrior check: custom config modifiers alter DPS/EHP outside real gear &amp; passive rules.</span>
      ${preview ? `<pre class="lab-custom-preview">${esc(preview)}</pre>` : ""}
    </div>`;
  }

  function summaryBarHTML(audit) {
    const s = (audit && audit.summary) || {};
    const title = [s.className, s.ascendancyName].filter(Boolean).join(" / ") || "Imported Build";
    const sub = [s.level ? `Level ${s.level}` : "", s.mainSkillLabel || ""].filter(Boolean).join(" · ");
    const kpis = [
      ["Full DPS", num(s.fullDPS)],
      ["Effective HP", num(s.totalEHP)],
      ["Phys Max Hit", num(s.physMaxHit)],
      ["Ele Max Hit", num(s.eleMaxHit)],
      ["Chaos Max Hit", num(s.chaosMaxHit)],
    ];
    return `<div class="lab-summary-bar">
      <div class="lab-summary-title">
        <h3>${esc(title)}</h3>
        <div class="sub">${esc(sub || "PoB2 Doctor Snapshot")}</div>
      </div>
      <div class="lab-kpi-row">
        ${kpis.map(([k, v]) => `<div class="lab-kpi"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("")}
      </div>
    </div>`;
  }

  function attrChipHTML(label, val, req) {
    const v = Number(val) || 0, r = Number(req) || 0;
    const diff = v - r;
    const cls = diff >= 0 ? "ok" : "bad";
    const txt = diff >= 0 ? `+${Math.round(diff)} surplus` : `${Math.round(diff)} deficit`;
    return `<div class="lab-attr-chip">
      <span class="k">${esc(label)}</span>
      <span class="v">${num(v)} / ${num(r)}</span>
      <span class="lab-badge ${cls}">${esc(txt)}</span>
    </div>`;
  }

  function resistRowHTML(label, colorVar, data) {
    const d = data || {};
    const cur = Number(d.current), cap = Number(d.cap ?? 75);
    const over = Number(d.overcap);
    const uncapped = Number(d.uncapped);
    const hasCur = Number.isFinite(cur);
    const barPct = hasCur && cap > 0 ? Math.max(0, Math.min(100, (cur / cap) * 100)) : 0;
    const overTxt = Number.isFinite(over)
      ? ` (${over >= 0 ? "+" : ""}${Math.round(over)}%)` : "";
    const bad = (hasCur && cur < cap) || (Number.isFinite(over) && over < 0);
    const title = Number.isFinite(uncapped) ? `Uncapped: ${Math.round(uncapped)}%` : "";
    return `<div class="lab-res-item" title="${esc(title)}">
      <span style="color:var(${colorVar});font-weight:700">${esc(label)}</span>
      <div class="lab-res-track"><div class="lab-res-fill"
        style="width:${barPct.toFixed(1)}%;background:var(${colorVar})"></div></div>
      <span class="lab-res-val ${bad ? "delta-neg" : ""}">${
        hasCur ? `${Math.round(cur)}% / ${Math.round(cap)}%${esc(overTxt)}` : "—"}</span>
    </div>`;
  }

  function statsSidebarHTML(audit) {
    const ins = (audit && audit.inspector) || {};
    const attr = ins.attributes || {};
    const res = ins.overcapResists || {};
    const sp = ins.spirit || {};
    const mana = ins.mana || {};
    const def = ins.defenceDetails || {};
    const sum = (audit && audit.summary) || {};
    const manaWarn = Number.isFinite(+mana.costPerSec) && Number.isFinite(+mana.regen)
      && +mana.costPerSec > +mana.regen;
    const spiritWarn = Number.isFinite(+sp.unreserved) && +sp.unreserved < 0;
    const spPct = Number.isFinite(+sp.reservedPct)
      ? `${Number(sp.reservedPct).toFixed(1)}% reserved`
      : (sp.total ? `${((100 * (+sp.reserved || 0)) / +sp.total).toFixed(1)}% reserved` : "—");
    return `<section class="panel" aria-label="Build Statistics">
      <h2>Build Statistics <span class="note">Attributes · Overcap · Spirit &amp; Mana · Max Hit</span></h2>
      <div class="body lab-stats-grid">
        <div class="lab-stat-block">
          <h3>Attributes (Actual / Required)</h3>
          <div class="lab-attr-row">
            ${attrChipHTML("STR", attr.str, attr.reqStr)}
            ${attrChipHTML("DEX", attr.dex, attr.reqDex)}
            ${attrChipHTML("INT", attr.int, attr.reqInt)}
          </div>
        </div>
        <div class="lab-stat-block">
          <h3>Overcap Resistances</h3>
          <div class="lab-res-list">
            ${resistRowHTML("Fire", "--fire", res.fire)}
            ${resistRowHTML("Cold", "--cold", res.cold)}
            ${resistRowHTML("Lightning", "--lightning", res.lightning)}
            ${resistRowHTML("Chaos", "--chaos", res.chaos)}
          </div>
        </div>
        <div class="lab-stat-block">
          <h3>Spirit &amp; Mana Sustain</h3>
          <div class="kv"><span class="k">Spirit Reservation</span>
            <span class="v">${num(sp.reserved)} / ${num(sp.total)} · ${esc(spPct)}
            ${spiritWarn ? `<span class="lab-badge bad">Over-reserved</span>` : ""}</span></div>
          <div class="kv"><span class="k">Unreserved Spirit</span>
            <span class="v">${num(sp.unreserved)}</span></div>
          <div class="kv"><span class="k">Mana Pool (Unreserved / Total)</span>
            <span class="v">${num(mana.unreserved)} / ${num(mana.total)}</span></div>
          <div class="kv"><span class="k">Mana Cost/s vs Regen/s</span>
            <span class="v">${Number.isFinite(+mana.costPerSec) ? (+mana.costPerSec).toFixed(1) : "—"}/s vs ${
              Number.isFinite(+mana.regen) ? (+mana.regen).toFixed(1) : "—"}/s
              ${manaWarn ? `<span class="lab-badge bad">Cost &gt; Regen</span>` : `<span class="lab-badge ok">Sustainable</span>`}</span></div>
        </div>
        <div class="lab-stat-block">
          <h3>Max Hit &amp; Defence Breakdown</h3>
          <div class="kv"><span class="k">Effective HP</span><span class="v">${num(def.ehp ?? sum.totalEHP)}</span></div>
          <div class="kv"><span class="k">Physical Max Hit</span><span class="v">${num(def.physMaxHit ?? sum.physMaxHit)}</span></div>
          <div class="kv"><span class="k">Elemental Max Hit (F/C/L)</span>
            <span class="v">${num(def.eleMaxHit ?? sum.eleMaxHit)} (${num(def.fireMaxHit)}/${num(def.coldMaxHit)}/${num(def.lightningMaxHit)})</span></div>
          <div class="kv"><span class="k">Chaos Max Hit</span><span class="v">${num(def.chaosMaxHit ?? sum.chaosMaxHit)}</span></div>
          <div class="kv"><span class="k">Life / ES / Armour / Evasion</span>
            <span class="v">${num(def.life)} / ${num(def.energyShield)} / ${num(def.armour)} / ${num(def.evasion)}</span></div>
          <div class="kv"><span class="k">Block / Suppression</span>
            <span class="v">${def.blockChance != null ? `${Math.round(+def.blockChance)}%` : "—"} / ${
              def.spellSuppressionChance != null ? `${Math.round(+def.spellSuppressionChance)}%` : "—"}</span></div>
        </div>
      </div>
    </section>`;
  }

  const EXTRA_SLOT_ORDER = [
    "Ring 3", "Weapon 1 Swap", "Weapon 2 Swap",
    "Flask 1", "Flask 2", "Charm 1", "Charm 2", "Charm 3", "Charm 4", "Charm 5", "Charm 6",
  ];
  function mergeSlotMap(audit) {
    const map = Object.create(null);
    const ins = (audit && audit.inspector) || {};
    for (const it of arr(ins.equippedItems).concat(arr(ins.extraSlots), arr(audit && audit.extraSlots))) {
      if (it && it.slot) map[it.slot] = Object.assign({ equipped: true }, it);
    }
    const lab = typeof window !== "undefined" && window.POE2_LAB && window.POE2_LAB.getState ? window.POE2_LAB.getState() : null;
    const st = typeof window !== "undefined" && ((typeof window.POE2_APP_STATE === "function" && window.POE2_APP_STATE()) || window.POE2_STATE || null);
    const row = st && st.selectedRow;
    const sameBuild = !!(row && lab && ((!lab.pobCode && row.calcRequest) || (row.pobCode && row.pobCode === lab.pobCode)));
    if (sameBuild || (!arr(ins.equippedItems).length && !arr(ins.extraSlots).length && row)) {
      const extraSrc = arr(st && st.topItems).concat(arr(row && row.items), arr(row && row.flasks), arr(row && row.charms));
      for (const it of extraSrc) {
        if (it && it.slot && !map[it.slot]) map[it.slot] = Object.assign({ equipped: true }, it);
      }
    }
    for (const sb of arr(audit && audit.slotBreakdown)) {
      if (!sb || !sb.slot) continue;
      map[sb.slot] = Object.assign({}, map[sb.slot] || {}, sb);
    }
    return map;
  }

  function deficitSummaryText(sb) {
    if (!sb) return "";
    const parts = [];
    const rd = sb.resistDeficitOnRemove || {};
    const names = { fire: "Fire Res", cold: "Cold Res", lightning: "Lightning Res", chaos: "Chaos Res" };
    for (const [k, label] of Object.entries(names)) {
      const v = Number(rd[k]);
      if (Number.isFinite(v) && v > 0) parts.push(`Removing drops ${label} by -${Math.round(v)}% below cap`);
    }
    const ad = sb.attrDeficitOnRemove || {};
    const anames = { str: "STR", dex: "DEX", int: "INT" };
    for (const [k, label] of Object.entries(anames)) {
      const v = Number(ad[k]);
      if (Number.isFinite(v) && v > 0) parts.push(`Removing leaves -${Math.round(v)} ${label} deficit`);
    }
    return parts.join(" · ");
  }

  function slotArtPayload(slotKey, entry, eq) {
    if (!entry || eq === false) return null;
    return {
      name: entry.name || entry.itemName,
      itemName: entry.itemName || entry.name,
      base: entry.base || entry.baseName,
      baseName: entry.baseName || entry.base,
      rarity: entry.rarity,
      icon: entry.icon,
      iconKey: entry.iconKey,
      baseCategory: entry.baseCategory,
      iconFallbackKey: entry.iconFallbackKey,
      equipped: eq !== false,
      sockets: entry.sockets,
      socketLimit: entry.socketLimit,
    };
  }

  function slotButtonHTML(slotKey, label, posCls, entry, selectedSlot) {
    const eq = !!(entry && entry.equipped !== false && (entry.name || entry.itemName || entry.baseName || entry.base || entry.rawText));
    const rarity = eq ? String(entry.rarity || "normal").toLowerCase() : "empty";
    const name = eq ? (entry.name || entry.itemName || entry.baseName || "Equipped") : "Empty";
    const dpsPct = entry && Number.isFinite(+entry.dpsContributionPct)
      ? `${(+entry.dpsContributionPct).toFixed(1)}% DPS` : "";
    const ehpPct = entry && Number.isFinite(+entry.ehpContributionPct)
      ? `${(+entry.ehpContributionPct).toFixed(1)}% EHP` : "";
    const weak = !!(entry && entry.isWeakest);
    const ART = typeof window !== "undefined" ? window.POE2_ITEM_ART : null;
    const artObj = slotArtPayload(slotKey, entry, eq);
    const artHTML = ART
      ? (eq ? ART.slotArtHTML(artObj, slotKey) + ART.socketsOverlayHTML(entry) : ART.slotArtHTML(null, slotKey))
      : "";
    return `<button type="button" class="lab-slot ${posCls} rarity-${esc(rarity)}${
      eq ? "" : " slot-empty"}${weak ? " is-weakest" : ""}" data-lab-slot="${esc(slotKey)}"
      aria-pressed="${selectedSlot === slotKey}" title="${esc(label + ": " + name)}">
      <div class="lab-slot-head">
        <span class="lab-slot-lb">${esc(label)}</span>
        ${weak ? `<span class="lab-weak-tag">WEAKEST</span>` : ""}
      </div>
      ${artHTML}
      <span class="lab-slot-nm">${esc(name)}</span>
      <div class="lab-slot-contrib">
        ${dpsPct ? `<span class="lab-contrib-pill">${esc(dpsPct)}</span>` : ""}
        ${ehpPct ? `<span class="lab-contrib-pill">${esc(ehpPct)}</span>` : ""}
      </div>
    </button>`;
  }

  function formatLoadMap(obj, suffix, labels) {
    if (obj == null) return "";
    if (typeof obj !== "object") return String(obj);
    const parts = [];
    for (const [k, lb] of Object.entries(labels)) {
      const v = Number(obj[k]);
      if (Number.isFinite(v) && v > 0) parts.push(`+${Math.round(v)}${suffix} ${lb}`);
    }
    return parts.join(", ");
  }

  function extraSlotButtonHTML(slotKey, entry, selectedSlot) {
    const eq = !!(entry && entry.equipped !== false && (entry.name || entry.itemName || entry.baseName || entry.base || entry.rawText));
    if (!eq) return "";
    const rarity = String(entry.rarity || "normal").toLowerCase();
    const name = entry.name || entry.itemName || entry.baseName || entry.base || "Equipped";
    const ART = typeof window !== "undefined" ? window.POE2_ITEM_ART : null;
    const artHTML = ART ? (ART.slotArtHTML(slotArtPayload(slotKey, entry, true), slotKey) + ART.socketsOverlayHTML(entry)) : "";
    return `<button type="button" class="lab-extra-card rarity-${esc(rarity)}" data-lab-slot="${esc(slotKey)}"
      aria-pressed="${selectedSlot === slotKey}" title="${esc(slotKey + ": " + name)}">
      <div class="lab-extra-art">${artHTML}</div>
      <div class="lab-extra-meta">
        <span class="lab-extra-lb">${esc(slotKey)}</span>
        <span class="lab-extra-nm">${esc(name)}</span>
      </div>
    </button>`;
  }

  function slotDrawerHTML(slotKey, slotMap) {
    if (!slotKey) return `<div class="lab-slot-drawer"><span class="note">Click any gear slot above to inspect modifiers, resist/attribute load, and pre-fill Check an Item.</span></div>`;
    const entry = (slotMap && slotMap[slotKey]) || {};
    const eq = !!(entry.equipped !== false && (entry.name || entry.itemName || entry.baseName || entry.base || entry.rawText));
    const rarity = eq ? String(entry.rarity || "normal").toLowerCase() : "empty";
    const title = entry.itemName || entry.name || entry.baseName || entry.base || "Empty Slot";
    const baseVal = entry.baseName || entry.base || "";
    const baseLine = baseVal && baseVal !== title ? baseVal : "";
    const warnTxt = deficitSummaryText(entry);
    const load = [];
    const resStr = formatLoadMap(entry.slotResistLoad, "%", { fire: "Fire", cold: "Cold", lightning: "Light", chaos: "Chaos" });
    const attrStr = formatLoadMap(entry.slotAttrLoad, "", { str: "STR", dex: "DEX", int: "INT" });
    if (resStr) load.push(`Resist load: ${resStr}`);
    if (attrStr) load.push(`Attr load: ${attrStr}`);
    const dpsPct = Number.isFinite(+entry.dpsContributionPct) ? `${(+entry.dpsContributionPct).toFixed(1)}% DPS` : "";
    const ehpPct = Number.isFinite(+entry.ehpContributionPct) ? `${(+entry.ehpContributionPct).toFixed(1)}% EHP` : "";
    const ART = typeof window !== "undefined" ? window.POE2_ITEM_ART : null;
    const AUG = typeof window !== "undefined" ? window.POE2_AUGMENTS : null;
    const R = typeof window !== "undefined" ? window.POE2_RESULT : null;
    const cleanLine = (AUG && AUG.cleanLegacyModLine) || (R && R.cleanLegacyModLine) || (s => String(s == null ? "" : s).replace(/\{[^}]*\}/g, "").trim());
    const artHTML = (eq && ART)
      ? `<div class="ic-icon ic-icon-top">${ART.slotArtHTML(slotArtPayload(slotKey, entry, true), slotKey)}${ART.socketsOverlayHTML(entry)}</div>`
      : "";
    const hStatsHTML = (R && R.headerStatsHTML) ? R.headerStatsHTML(entry) : "";
    const qiParts = [];
    if (entry.quality !== null && entry.quality !== undefined) qiParts.push(`Quality: +${esc(entry.quality)}%`);
    if (entry.itemLevel !== null && entry.itemLevel !== undefined) qiParts.push(`Item Level: ${esc(entry.itemLevel)}`);
    const reqs = entry.requirements || entry.reqs || "";
    const facts = [];
    if (qiParts.length) facts.push(qiParts.join(" · "));
    if (reqs) facts.push(esc(reqs));
    const dedup = (AUG && AUG.dedupItemMods) ? AUG.dedupItemMods(entry, arr) : (R && R.dedupItemMods) ? R.dedupItemMods(entry) : { enchants: arr(entry.enchantMods), implicits: arr(entry.implicitMods) };
    const enchantsHTML = AUG ? AUG.enchantHTML(entry, esc, arr) : dedup.enchants.map(m => `<div class="mod enchant">${esc(cleanLine(m))} <span class="tag">enchant</span></div>`).join("");
    const implicitsHTML = dedup.implicits.map(m => `<div class="mod implicit">${esc(cleanLine(m))}</div>`).join("");
    const groups = (R && R.buildModGroups) ? R.buildModGroups(entry) : (arr(entry.mods).length ? arr(entry.mods) : arr(entry.explicitMods)).map(l => ({ line: cleanLine(l), kind: null }));
    const modMetaHTML = m => (R && R.modMetaTagsHTML) ? R.modMetaTagsHTML(m) : "";
    const modsHTML = groups.map(g => `<div class="mod">${esc(cleanLine(g.line))}${modMetaHTML(g.meta)}</div>`).join("");
    const runesHTML = AUG ? AUG.runeModsHTML(entry, esc, arr) : arr(entry.runeMods).map(m => {
      const isObj = m && typeof m === "object", line = cleanLine(isObj ? (m.line || "") : String(m || ""));
      if (!line) return "";
      const bonded = isObj ? (m.bonded != null ? !!m.bonded : /^Bonded:\s*/i.test(line)) : /^Bonded:\s*/i.test(line);
      const active = isObj && m.bondedActive === true;
      const tag = bonded ? (active ? "bonded (active)" : "bonded (inactive)") : "rune";
      const tagCls = bonded ? (active ? "is-bonded-active" : "is-bonded-inactive") : "is-rune";
      return `<div class="mod rune-mod${bonded && !active ? " bonded-inactive" : ""}">${esc(line)} <span class="tag ${tagCls}">${tag}</span></div>`;
    }).filter(Boolean).join("");
    const socketsHTML = AUG ? AUG.socketChipsHTML(entry, esc, arr) : "";
    const hasStructMods = !!(hStatsHTML || facts.length || enchantsHTML || implicitsHTML || modsHTML || runesHTML);
    return `<div class="lab-slot-drawer ic rarity-${esc(rarity)}">
      ${artHTML}
      <div class="lab-card-head">
        <div><div class="ic-name" style="font-size:15px">${esc(title)}</div>
          <div class="ic-base">${esc([baseLine, slotKey].filter(Boolean).join(" · "))}</div></div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">
          ${entry.corrupted ? `<span class="lab-badge bad">Corrupted</span>` : ""}
          ${dpsPct ? `<span class="lab-badge ok">${esc(dpsPct)}</span>` : ""}
          ${ehpPct ? `<span class="lab-badge ok">${esc(ehpPct)}</span>` : ""}
          ${entry.isWeakest ? `<span class="lab-badge bad">Weakest #${esc(entry.weakestRank || 1)}</span>` : ""}
        </div>
      </div>
      ${(hStatsHTML || facts.length) ? `<hr>${hStatsHTML}${facts.length ? `<div class="ic-facts">${facts.map(f => `<div>${f}</div>`).join("")}</div>` : ""}` : ""}
      ${enchantsHTML ? `<hr><div class="mod-group">${enchantsHTML}</div>` : ""}
      ${implicitsHTML ? `<hr><div class="mod-group">${implicitsHTML}</div>` : ""}
      ${modsHTML ? `<hr><div class="mod-group">${modsHTML}</div>` : ""}
      ${runesHTML ? `<hr><div class="mod-group">${runesHTML}</div>` : ""}
      ${socketsHTML}
      ${warnTxt ? `<p class="delta-neg" style="margin:6px 0 0;font-weight:600;text-align:left">${esc(warnTxt)}</p>` : ""}
      ${load.length ? `<p class="note" style="margin:4px 0 0;text-align:left">${esc(load.join(" · "))}</p>` : ""}
      ${entry.rawText
        ? (hasStructMods
            ? `<details style="margin-top:8px;text-align:left"><summary class="note" style="cursor:pointer">Raw item text</summary><pre class="lab-raw-text">${esc(entry.rawText)}</pre></details>`
            : `<pre class="lab-raw-text">${esc(entry.rawText)}</pre>`)
        : (!hasStructMods ? `<p class="note" style="margin:6px 0 0">No item text stored for this slot.</p>` : "")}
    </div>`;
  }

  function paperDollHTML(audit, selectedSlot) {
    const slotMap = mergeSlotMap(audit);
    const lensVal = doctorLensOn ? "on" : "off";
    const coreSet = new Set(DOLL_SLOTS.map(x => x[0]));
    const extraKeys = EXTRA_SLOT_ORDER.filter(k => slotMap[k] && slotMap[k].equipped !== false);
    for (const k of Object.keys(slotMap)) {
      if (!coreSet.has(k) && !extraKeys.includes(k) && !/^Jewel\b/i.test(k) && slotMap[k] && slotMap[k].equipped !== false) {
        extraKeys.push(k);
      }
    }
    const extraCards = extraKeys.map(k => extraSlotButtonHTML(k, slotMap[k], selectedSlot)).filter(Boolean).join("");
    return `<section class="panel" aria-label="Paper-Doll Equipment Grid">
      <h2>Paper-Doll Gear Grid
        <span class="wb-lens-seg" role="group" aria-label="Paper-Doll overlay mode">
          <button type="button" data-lab-lens="off" aria-pressed="${!doctorLensOn}">Clean gear</button>
          <button type="button" data-lab-lens="on" aria-pressed="${doctorLensOn}">Doctor % lens</button>
        </span>
      </h2>
      <div class="body">
        <div class="lab-doll-grid" data-doctor-lens="${lensVal}">
          ${DOLL_SLOTS.map(([k, lb, cls]) => slotButtonHTML(k, lb, cls, slotMap[k], selectedSlot)).join("")}
        </div>
        ${extraCards ? `<div class="lab-extra-wrap" aria-label="Extra Equipped Slots">
          <div class="lab-extra-head">Extra Equipped Slots <span class="wb-ov-count">${extraKeys.length}</span></div>
          <div class="lab-extra-row">${extraCards}</div>
        </div>` : ""}
        <div id="labSlotDrawer">${slotDrawerHTML(selectedSlot, slotMap)}</div>
      </div>
    </section>`;
  }

  function guessItemName(itemText) {
    const lines = String(itemText || "").split(/\r?\n/).map(s => s.trim()).filter(Boolean)
      .filter(s => !/^item class:/i.test(s) && !/^rarity:/i.test(s) && !/^--------/.test(s));
    return lines[0] || "";
  }

  function checkResultHTML(res, itemText) {
    if (!res) return "";
    const d = res.diff || res.delta || {};
    const sf = res.safety || {};
    const safe = sf.safe !== false && sf.resistsCapped !== false && sf.attributesMet !== false;
    const fmtDelta = (label, v, baseV, candV) => {
      const n = Number(v);
      const cls = !Number.isFinite(n) ? "" : (n >= 0 ? "delta-pos" : "delta-neg");
      const sub = (baseV != null && candV != null) ? `${num(baseV)} → ${num(candV)}` : "";
      return `<div class="lab-delta-card">
        <span>${esc(label)}</span>
        <b class="${cls}">${esc(pct(n))}</b>
        ${sub ? `<span>${esc(sub)}</span>` : ""}
      </div>`;
    };
    const b = res.before || res.baseline || {}, c = res.after || res.candidate || {};
    const dpsPct = d.dpsDiffPct ?? d.dpsPct;
    const ehpPct = d.ehpDiffPct ?? d.ehpPct;
    const physPct = d.physMaxHitDiffPct ?? d.physMaxHitPct;
    const elePct = d.eleMaxHitDiffPct ?? d.eleMaxHitPct;
    const chaosPct = d.chaosMaxHitDiffPct ?? d.chaosMaxHitPct;
    const itemName = res.itemName || guessItemName(itemText) || "Candidate Item";
    const deficits = [];
    if (sf.resistDeficits && typeof sf.resistDeficits === "object") {
      for (const [k, v] of Object.entries(sf.resistDeficits))
        if (Number(v) > 0) deficits.push(`${k}: -${Math.round(+v)}%`);
    }
    if (sf.attrDeficits && typeof sf.attrDeficits === "object") {
      for (const [k, v] of Object.entries(sf.attrDeficits))
        if (Number(v) > 0) deficits.push(`${k.toUpperCase()}: -${Math.round(+v)}`);
    }
    const warnings = arr(sf.warnings);
    return `<div class="lab-check-result">
      <div class="lab-card-head">
        <strong>${esc(itemName)} (${esc(res.slot || "Detected")})</strong>
        <span class="lab-badge ${safe ? "ok" : "bad"}">${
          safe ? "SAFE TO EQUIP" : "BREAKS RESIST / ATTR CAP"}</span>
      </div>
      <div class="lab-delta-grid">
        ${fmtDelta("Full DPS", dpsPct, b.fullDPS, c.fullDPS)}
        ${fmtDelta("Effective HP", ehpPct, b.totalEHP, c.totalEHP)}
        ${fmtDelta("Phys Max Hit", physPct, b.physMaxHit, c.physMaxHit)}
        ${fmtDelta("Ele Max Hit", elePct, b.eleMaxHit, c.eleMaxHit)}
        ${fmtDelta("Chaos Max Hit", chaosPct, b.chaosMaxHit, c.chaosMaxHit)}
      </div>
      ${deficits.length ? `<div class="delta-neg" style="font-size:12.5px;font-weight:700">Deficits: ${esc(deficits.join(" · "))}</div>` : ""}
      ${warnings.length ? `<div class="note">${warnings.map(w => esc(w)).join(" · ")}</div>` : ""}
    </div>`;
  }

  function itemCheckerHTML(checkerState) {
    const cs = checkerState || {};
    return `<section class="panel" id="labItemChecker" aria-label="Check an Item">
      <h2>Check an Item (Paste Ctrl+C) <span class="note">Instant swap simulation + safety gate</span></h2>
      <div class="body lab-checker-form">
        <div class="lab-checker-controls">
          <label class="lab-field-label" for="labCheckSlot">Slot</label>
          <select id="labCheckSlot" aria-label="Target item slot">
            ${CHECK_SLOTS.map(s => `<option value="${esc(s)}" ${
              (cs.slot || "Auto-Detect") === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
          </select>
          <button type="button" class="generate" id="labCheckBtn" ${cs.busy ? "disabled" : ""}>
            ${cs.busy ? "Testing Swap…" : "Test Item Swap"}</button>
          <button type="button" id="labCheckClear" ${cs.busy ? "disabled" : ""}>Clear</button>
        </div>
        <textarea id="labCheckText" class="lab-checker-text" aria-label="Candidate item text"
          placeholder="Paste in-game or PoE2 Trade item text (Ctrl+V)...">${esc(cs.itemText || "")}</textarea>
        ${cs.error ? `<div class="lab-status is-error" role="alert">${esc(cs.error)}</div>` : ""}
        ${checkResultHTML(cs.result, cs.itemText)}
      </div>
    </section>`;
  }

  function selectSlot(slot, checkerState) {
    if (CHECK_SLOTS.includes(slot) && checkerState) checkerState.slot = slot;
  }

  function wire(root, ctx) {
    if (!root) return;
    root.querySelectorAll("[data-lab-slot]").forEach(btn => {
      btn.onclick = () => ctx.onSelectSlot && ctx.onSelectSlot(btn.dataset.labSlot);
    });
    root.querySelectorAll("[data-lab-lens]").forEach(btn => {
      btn.onclick = () => {
        setDoctorLens(btn.dataset.labLens === "on");
        if (ctx.onLensChange) ctx.onLensChange(doctorLensOn);
      };
    });
    const slotSel = root.querySelector("#labCheckSlot");
    const txt = root.querySelector("#labCheckText");
    const goBtn = root.querySelector("#labCheckBtn");
    const clrBtn = root.querySelector("#labCheckClear");
    if (slotSel) slotSel.onchange = () => ctx.onCheckSlotChange && ctx.onCheckSlotChange(slotSel.value);
    if (txt) txt.oninput = () => ctx.onCheckTextChange && ctx.onCheckTextChange(txt.value);
    if (goBtn) goBtn.onclick = () => ctx.onRunCheck && ctx.onRunCheck();
    if (clrBtn) clrBtn.onclick = () => ctx.onClearCheck && ctx.onClearCheck();
  }

  return {
    customWarningHTML,
    summaryBarHTML,
    statsSidebarHTML,
    paperDollHTML,
    slotDrawerHTML,
    mergeSlotMap,
    setDoctorLens,
    getDoctorLens,
    itemCheckerHTML,
    selectSlot,
    wire,
    deficitSummaryText,
  };
})();
