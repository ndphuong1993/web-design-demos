"use strict";
/* UAT2 result sheet rendering (Wave 1 + Wave 3 rendering half).
   Pure HTML builders for the calculated-build sheet: hero chips,
   compact stats, skill groups with socketed supports, item cards
   (incl. the display-field row contract), How to play / damage bars,
   Details & assumptions (all honesty text relocated here, not
   deleted), and the alternatives strip + full ranked table.
   Loaded before session.js/app.js; functions run after app.js state
   exists. Defensive by contract: display fields (displayName,
   targetLabel, quality, sockets, implicitMods, itemLevel,
   requirements, effectsInactive, howToPlay, damageTypes) may be
   absent on old rows and are then shown as not-in-data, never
   invented. Exported for node tests. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g,
    c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const num = v => (v === null || v === undefined || !Number.isFinite(+v))
    ? "—" : Math.round(+v).toLocaleString();
  const arr = v => Array.isArray(v) ? v : [];
  const mainSkillOf = (row, resp, ctx) =>
    (resp && resp.input && resp.input.main) || (ctx && ctx.main)
    || (arr(row && row.skillGroups)[0] || {}).name
    || String((row && row.label) || "Build").split(/[\s:[+]/)[0];
  const enemyLabelOf = (row, resp, ctx) => {
    const uc = (resp && resp.input && resp.input.use_case)
      || (ctx && ctx.enemy) || null;
    if (uc) return {mapping:"mapping", boss:"map boss",
      pinnacle:"pinnacle boss"}[uc] || uc;
    const boss = row && row.enemy && row.enemy.enemyIsBoss;
    return boss === "Pinnacle" ? "pinnacle boss"
      : boss === "Boss" ? "map boss" : "mapping";
  };
  function tipHTML(id, text) {
    return `<div class="tip" id="${id}" hidden>${text}</div>`;
  }
  function qbtn(id, label) {
    return `<button type="button" class="qbtn" data-tip="${id}"
      aria-expanded="false" aria-label="${esc(label)}">?</button>`;
  }
  /* Wire ? buttons under root: toggle the tip they name. */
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
    const cls = (resp && resp.input && resp.input.cls)
      || (ctx && ctx.className) || "";
    const asc = row.ascendancy || (resp && resp.input && resp.input.asc)
      || (ctx && ctx.ascendancy) || "";
    const level = (resp && resp.input && resp.input.level)
      || (ctx && ctx.level) || "";
    const syn = row.synergySet && row.synergySet.label;
    const sub = [cls, asc, level ? "Level " + level : "",
      enemyLabelOf(row, resp, ctx).replace(/^./, c => c.toUpperCase()),
      syn || ""].filter(Boolean).join(" · ");
    const spirit = row.spirit || {};
    const chip = (k, v) => `<span class="stat-chip">${k} <b>${v}</b></span>`;
    return `<section class="result-hero" aria-label="Selected build">
      <span class="hero-icon">${iconFn ? iconFn("skills", main, 64) : ""}</span>
      <div class="hero-main"><div class="buildname">${esc(main)}</div>
      <div class="sub">${esc(sub)}${row.rank
        ? ` · Rank #${esc(row.rank)}` : ""}</div></div>
      <div class="stat-chips">
        ${chip("FullDPS", num(row.fullDPS))}
        ${chip("EHP", num(row.totalEHP))}
        ${chip("Life", num(row.life))}
        ${chip("Spirit", num(spirit.reserved) + "/" + num(spirit.total))}
      </div>
      ${qbtn("tipDps", "What FullDPS means")}
      ${tipHTML("tipDps", `FullDPS is PoB's roll-up over all skill
        groups, counting loop/herald skills as if they hit
        continuously — an <b>upper-bound comparison number</b>, not
        sustained single-target DPS. See “How to play / Build
        mechanic” for the per-skill split and “Details &amp;
        assumptions” for the comparability model.`)}
    </section>`;
  }

  function statsHTML(row, resp, ctx) {
    if (!row) return "";
    const main = mainSkillOf(row, resp, ctx);
    const sd = arr(row.skillDPS);
    const mainDps = (sd.find(x => x && x.name === main) || {}).dps
      ?? row.totalDPS;
    const r = arr(row.resists);
    const res = (i, cls) => `<b class="${cls}">${
      r[i] === null || r[i] === undefined ? "—" : esc(r[i]) + "%"}</b>`;
    const spirit = row.spirit || {};
    const pts = row.points || {};
    const ks = arr(row.keystones).map(k => k && k.name).filter(Boolean);
    const cost = typeof row.cost === "string" && row.cost !== "unknown"
      ? esc(row.cost) : "Unknown — not priced";
    const kv = (k, v) => `<div class="kv"><span class="k">${esc(k)}</span>
      <span class="v">${v}</span></div>`;
    return `<div class="compact-stats">
      ${kv(`FullDPS (${enemyLabelOf(row, resp, ctx)})`, num(row.fullDPS))}
      ${kv("Main skill DPS", num(mainDps))}
      ${kv("Effective HP", num(row.totalEHP))}
      ${kv("Life", num(row.life))}
      <div class="kv"><span class="k">Resistances F/C/L/Chaos</span>
        <span class="v">${res(0,"r-fire")} / ${res(1,"r-cold")} /
        ${res(2,"r-light")} / ${res(3,"r-chaos")}</span></div>
      ${kv("Spirit", `${num(spirit.reserved)} reserved · ${
        num(spirit.unreserved)} free`)}
      ${kv("Passive points", `${num(pts.regularUsed)} · Ascendancy ${
        num(pts.ascendancyUsed)}/${num(pts.ascendancyBudget)}`)}
      ${kv("Keystone", ks.length ? esc(ks.join(", ")) : "— none reported")}
      ${kv("Cost", cost)}
    </div>`;
  }

  function skillGroupsHTML(row, iconFn) {
    const groups = arr(row && row.skillGroups);
    if (!groups.length) return "";
    const icon = iconFn || (() => "");
    return `<h3>Skill groups (top candidate)</h3>`
      + groups.map(g => {
        const gem = arr(g.gems)[0] || {};
        const meta = [gem.level !== undefined
            ? `Level ${esc(gem.level)}` : "",
          gem.quality !== undefined ? `Quality ${esc(gem.quality)}%` : "",
          g.role ? esc(g.role) : "",
          g.weaponSetLabel && !["All","Both"].includes(g.weaponSetLabel)
            ? esc(g.weaponSetLabel) : "",
          g.enabled === false ? "disabled in this candidate" : ""]
          .filter(Boolean).join(" · ");
        const sups = arr(g.supports).map(s =>
          `<span class="sup" title="${esc(s)}">${icon("supports", s, 26)}
           <span>${esc(s)}</span></span>`).join("");
        return `<div class="group result-group">
          <div class="gmain">${icon("skills", g.name, 44)}
            <div><div class="gname">${esc(g.name)}</div>
            <div class="gmeta">${meta}</div></div>
            ${g.spiritReserved ? `<span class="stat-chip"
              title="reserves ${esc(g.spiritReserved)} Spirit">${
              esc(g.spiritReserved)} Spirit</span>` : ""}
          </div>
          <div class="sups">${sups
            || `<span class="note">no supports socketed</span>`}</div>
        </div>`;
      }).join("")
      + `<p class="note">Supports are socketed under each main gem;
        Spirit reservation is shown per group. Granted skills from
        gear/ascendancy ride along in their groups.</p>`;
  }

  /* Item card: full mods + display-contract fields when present.
     opts: {baseLine, hideAbsentTag} from the doll (provenance copy
     lives with the pin/template logic in app.js). */
  function itemCardHTML(item, slotName, opts) {
    opts = opts || {};
    if (!item) return `<div class="nm dim">${esc(slotName)} — empty</div>
      <div class="base">Nothing equipped in this slot in the
      calculated build — an honest empty slot, nothing calculated
      here.</div>`;
    const display = item.displayName || item.name || item.base || slotName;
    const baseBits = [item.base, slotName,
      item.name && item.name !== display ? item.name : "",
      opts.baseLine || ""].filter(Boolean).join(" · ");
    const facts = [];
    if (item.quality !== null && item.quality !== undefined)
      facts.push(`Quality: +${esc(item.quality)}%`);
    if (item.itemLevel !== null && item.itemLevel !== undefined)
      facts.push(`Item Level: ${esc(item.itemLevel)}`);
    if (item.requirements) facts.push(esc(item.requirements));
    const implicits = arr(item.implicitMods).map(m =>
      `<div class="mod implicit">${esc(m)}</div>`).join("");
    const mods = arr(item.mods).length
      ? arr(item.mods).map(m => `<div class="mod">${esc(m)}</div>`).join("")
      : `<div class="mod note">No modifiers — base item as calculated.</div>`;
    let sockets = "";
    if (Array.isArray(item.sockets)) {
      sockets = `<div class="sockets-line" aria-label="Augment sockets">`
        + (item.sockets.length ? item.sockets.map(s => {
            const rune = typeof s === "string" ? s : s && s.rune;
            return `<span class="socket-chip${rune ? "" : " empty"}">${
              rune ? esc(rune) : "Empty socket"}</span>`;
          }).join("") : `<span class="note">No augment sockets</span>`)
        + `</div>`;
    }
    const absent = [];
    if (item.quality === null || item.quality === undefined)
      absent.push("quality");
    if (!Array.isArray(item.sockets)) absent.push("sockets / runes");
    if (item.itemLevel === null || item.itemLevel === undefined)
      absent.push("item level");
    const absentTag = absent.length && !opts.hideAbsentTag
      ? `<div class="note"><span class="tag">illustrative — ${
          absent.join(" / ")} not in calc data yet</span></div>` : "";
    return `<div class="nm rarity-${esc(String(item.rarity || "normal")
        .toLowerCase())}">${esc(display)}</div>
      <div class="base">${esc(baseBits)}</div>
      ${item.targetLabel ? `<div class="target-label">${
        esc(item.targetLabel)}</div>` : ""}
      ${facts.length ? `<div class="item-facts">${facts.join(" · ")}</div>`
        : ""}
      <hr>${implicits}${implicits ? "<hr>" : ""}${mods}${sockets}
      ${item.effectsInactive ? `<div class="effects-inactive">Effects inactive in this calculation — this item's effects are not counted in the numbers above.</div>` : ""}
      ${absentTag}`;
  }

  function barRow(name, dps, sharePct) {
    const w = Math.max(0, Math.min(100, sharePct || 0));
    return `<div class="bar-row"><span class="bar-name">${esc(name)}</span>
      <span class="bar"><span class="bar-fill" style="width:${
        w.toFixed(1)}%"></span></span>
      <span class="bar-val">${num(dps)} · ${w.toFixed(1)}%</span></div>`;
  }
  function damageBarsHTML(row) {
    const sd = arr(row && row.skillDPS)
      .filter(x => x && Number.isFinite(+x.dps));
    let out = `<h3>Where the damage comes from</h3>`;
    if (!sd.length) {
      out += `<p class="note">Per-skill DPS breakdown not reported by
        the calc for this candidate — no split is invented.</p>`;
    } else {
      const total = sd.reduce((n, x) => n + (+x.dps), 0);
      out += sd.map(x => barRow(x.name, x.dps,
        total ? 100 * (+x.dps) / total : 0)).join("")
        + `<p class="note">Shares are arithmetic on PoB's per-skill
          DPS (${sd.map(x => num(x.dps)).join(" + ")} = ${num(total)}).
          Loop/herald skills are counted as hitting continuously, so
          treat the total as an upper bound.</p>`;
    }
    const types = arr(row && row.damageTypes)
      .filter(x => x && x.type);
    if (types.length) {
      out += `<h3>Damage types</h3>` + types.map(x => {
        const share = x.share === null || x.share === undefined ? null
          : (+x.share <= 1 ? 100 * (+x.share) : +x.share);
        return barRow(x.type, x.dps, share);
      }).join("");
    } else {
      out += `<p class="note">A physical/fire/cold/lightning/chaos
        damage-type split is not reported by the calc yet.</p>`;
    }
    return out;
  }

  function howToPlayHTML(row) {
    const how = row && row.howToPlay;
    const comp = (row && row.comparability) || {};
    let body = "";
    if (comp.model === "utility-not-main")
      body += `<p class="utility-label"><strong>Supporting group,
        not a build main.</strong> ${esc(comp.label || "")}</p>`;
    if (how && (arr(how.steps).length || how.mechanic)) {
      if (how.title) body += `<h3>${esc(how.title)}</h3>`;
      if (arr(how.steps).length)
        body += `<ol class="steps">${how.steps.map(s =>
          `<li>${esc(s)}</li>`).join("")}</ol>`;
      if (how.mechanic) body += `<p>${esc(how.mechanic)}</p>`;
      if (how.source)
        body += `<p class="note">Source: ${esc(how.source)}</p>`;
    } else {
      body += `<p class="note">No play guide yet for this build —
        no rotation is invented here. The skill groups and damage
        split below are the calculated facts.</p>`;
      if (row && row.synergySet && row.synergySet.mechanic)
        body += `<p>${esc(row.synergySet.mechanic)}</p>`;
    }
    body += damageBarsHTML(row || {});
    return `<details class="sheet-details" id="howToPlay">
      <summary>How to play / Build mechanic</summary>
      <div class="det-body">${body}</div></details>`;
  }

  function synergyCostText(c) {
    if (!c) return "cost unknown";
    if (c.totalExaltedEquivalent !== null
        && c.totalExaltedEquivalent !== undefined)
      return "≈" + num(c.totalExaltedEquivalent)
        + " exalted (poe.ninja, pair counted per copy)";
    return "cost unknown (" + arr(c.unknown).join(", ")
      + " unpriced/ambiguous on poe.ninja"
      + (c.knownExaltedEquivalent
        ? "; known part ≈" + num(c.knownExaltedEquivalent)
          + " exalted" : "") + ")";
  }
  /* All synergy candidates (relocated from search.js synergyHTML). */
  function synergyHTML(rows) {
    const syn = arr(rows).filter(r => r && r.synergySet);
    if (!syn.length) return "";
    const cfg = r => r.config && Object.keys(r.config).length
      ? " · config " + Object.entries(r.config)
          .map(([k, v]) => k + "=" + v).join(", ") : "";
    const ks = r => arr(r.keystones).length
      ? " · keystones " + r.keystones.map(k => k.name).join(", ") : "";
    const ws = r => arr(r.weaponSets).length
      ? " · " + r.weaponSets.map(w => "weapon set " + w.set + ": "
          + arr(w.weapons).map(x => x.name).join(" + ")
          + " (" + arr(w.groups).join(", ") + ")").join("; ") : "";
    const seenMechanic = new Set();
    return `<h3>Unique synergy sets (curated candidates)</h3>`
      + syn.map(r => {
          const key = r.synergySet.label + "|" + (r.synergySet.mechanic || "");
          const first = !seenMechanic.has(key);
          seenMechanic.add(key);
          return `<div class="kv"><span class="k">${
          esc(r.synergySet.label)} · ${esc(r.ascendancy || "")} ·
          ${esc(r.tree || "")}</span>
        <span class="v">${num(r.fullDPS)} FullDPS · ${num(r.totalEHP)}
        EHP · resists ${arr(r.resists).join("/")} ·
        ${esc(synergyCostText(r.synergySet.cost))}</span></div>`
        + (first ? `<p class="note">${esc(r.synergySet.mechanic || "")}${
          esc(cfg(r))}${esc(ks(r))}${esc(ws(r))}</p>` : "");
        }).join("")
      + `<p class="note">Weapon sets and config preset are modelled
        (Greentusk pair rides set 2 with Engage; Frenzy max, Rage 10,
        Parried/Bleeding assumed — see Generate notes). Blood Magic
        life-cost scaling is not implemented in pinned PoB, so Blood
        Price ranks by gear stats only. Search slot "Synergy set"
        evaluates each set against the baseline.</p>`;
  }

  function detailsHTML(resp, row) {
    resp = resp || {}; row = row || {};
    const comparability = row.comparability || {};
    const pts = row.points || {};
    const spirit = row.spirit || {};
    const enemy = row.enemy || {};
    const em = resp.enemyModel || {};
    const cfgEntries = row.config && Object.keys(row.config).length
      ? Object.entries(row.config).map(([k, v]) => `${k}=${v}`).join(", ")
      : "none reported";
    const ks = arr(row.keystones).map(k => k && k.name).filter(Boolean);
    const ws = arr(row.weaponSets).map(w =>
      `weapon set ${w.set}: ${arr(w.weapons).map(x => x.name).join(" + ")}`
      + ` (${arr(w.groups).join(", ")})`).join("; ");
    const line = (k, v) => `<div class="kv"><span class="k">${esc(k)}</span>
      <span class="v">${v}</span></div>`;
    let body = "";
    if (comparability.model || comparability.label)
      body += `<p class="note"><strong>Comparability (${
        esc(comparability.model || "")}):</strong> ${esc(comparability.label || "")}</p>`;
    body += line("Enemy model",
      `${esc(enemyLabelOf(row, resp))}, level ${
        esc(enemy.enemyLevel ?? em.enemyLevel ?? 82)}`
      + (enemy.enemyIsBoss ? ` (enemyIsBoss ${esc(enemy.enemyIsBoss)})` : "")
      + (em.enemyDamageType ? ` · damage type ${esc(em.enemyDamageType)}` : ""));
    body += line("Passive points",
      `${num(pts.regularUsed)}/${num(pts.regularBudget)} regular · `
      + `${num(pts.ascendancyUsed)}/${num(pts.ascendancyBudget)} ascendancy`
      + (pts.withinBudget === false ? " · OVER BUDGET (excluded)" : ""));
    body += line("Tree / gear set",
      `${esc(row.tree || "—")} · ${esc(row.gearSet || "no gear set")}`
      + ` · resist gear ${row.resistGear ? "on" : "off"}`
      + ` · resist gate ${row.gatePass ? "pass" : "not passed"}`);
    body += line("config preset", esc(cfgEntries));
    body += line("Keystones", ks.length ? esc(ks.join(", ")) : "— none reported");
    if (ws) body += line("Weapon sets", esc(ws));
    body += line("TotalDPS (main skill)", num(row.totalDPS));
    body += line("Energy Shield / recovery", "— not reported");
    body += line("Cost", typeof row.cost === "string"
      && row.cost !== "unknown" ? esc(row.cost)
      : "cost unknown — not priced (archetype rares are targets, "
        + "not market listings)");
    if (spirit.total !== undefined)
      body += `<p class="note">Spirit ${num(spirit.reserved)} reserved / ${
        num(spirit.total)} total (${num(spirit.unreserved)} unreserved)${
        spirit.unreserved < 0 ? " — WARNING over-reserved" : ""}.
        FullDPS is PoB's roll-up over all groups (loop/herald hit DPS
        included, see breakdown) — an upper-bound comparison number
        for 2-button loops.</p>`;
    if (arr(row.skillDPS).length)
      body += `<p class="note">DPS breakdown: ${row.skillDPS.map(x =>
        esc(x.name) + " " + num(x.dps)).join(" · ")}</p>`;
    if (arr(row.jewels).length)
      body += `<h3>Jewels (top candidate)</h3>`
        + row.jewels.map(j => `<div class="kv"><span class="k">${
            esc(j.displayName || j.name || j.base)} · socket node ${
            esc(j.nodeId)} · ${esc(j.provenance || "")}</span>
          <span class="v">${esc(arr(j.mods).join(" · "))}</span></div>`).join("")
        + `<p class="note">Jewels socket into allocated passive-tree
          sockets; socket path points are paid inside the point budget
          (see notes). Pin a jewel into Jewel 1 or Search Jewel 1 to
          swap the first socket.</p>`;
    body += synergyHTML(arr(resp.results).concat(arr(resp.excluded)));
    if (arr(resp.notes).length)
      body += `<h3>Model notes</h3>`
        + resp.notes.map(n => `<p class="note">${esc(n)}</p>`).join("");
    if (arr(resp.excluded).length)
      body += `<h3>Excluded candidates</h3>` + resp.excluded.map(r =>
        `<div class="kv"><span class="k">${esc(r.label || "")} — ${
          esc(r.excludedReason || "excluded")}</span>
        <span class="v">${num(r.fullDPS)} FullDPS · ${num(r.totalEHP)} EHP</span></div>`).join("");
    if (arr(resp.failures).length)
      body += `<h3>Failed candidates</h3>` + resp.failures.map(f =>
        `<p class="note">${esc(f.label || "")}: ${esc(f.error || "")}</p>`).join("");
    body += `<p class="note">Candidates: ${num(resp.calculated)} calculated`
      + (resp.candidateCap ? `, candidate cap ${esc(resp.candidateCap)}` : "")
      + (resp.truncated ? ", truncated at the cap (more combinations exist)" : "")
      + (resp.elapsedMs ? `, calc ${num(resp.elapsedMs)} ms` : "")
      + `. Target items: real bases with legal modifiers you could
        find or craft toward — not listings copied from the market.
        Cost stays unknown until priced.</p>`;
    return `<details class="sheet-details" id="detailsAssumptions">
      <summary>Details &amp; assumptions</summary>
      <div class="det-body">${body}</div></details>`;
  }

  function alternativesHTML(resp, selectedIndex) {
    const rows = arr(resp && resp.results);
    if (!rows.length) return "";
    const slim = rows.slice(0, 5).map((r, i) =>
      `<button type="button" class="alt-chip" data-alt="${i}"
        aria-pressed="${i === selectedIndex}" title="${esc(r.label || "")}">
        <b>#${esc(r.rank ?? i + 1)}</b>
        <span class="alt-label">${esc(r.label || "")}</span>
        <span class="alt-nums">${num(r.fullDPS)} DPS · ${num(r.totalEHP)} EHP</span>
      </button>`).join("");
    const table = rows.map((r, i) =>
      `<tr class="${i === selectedIndex ? "sel" : ""}">
        <td class="num"><button type="button" class="alt-pick"
          data-alt="${i}" aria-pressed="${i === selectedIndex}">${
          esc(r.rank ?? i + 1)}</button></td>
        <td>${esc(r.label || "")}</td>
        <td class="num">${num(r.fullDPS)}</td>
        <td class="num">${num(r.totalEHP)}</td>
        <td class="num">${num(r.life)}</td>
        <td class="num">${arr(r.resists).join("/")}</td>
        <td>${esc((r.comparability || {}).model || "")}</td></tr>`).join("");
    return `<section class="panel alternatives" aria-label="Alternatives">
      <h2>Alternatives <span class="note">${rows.length} ranked
        candidates — selecting one re-renders the sheet above</span></h2>
      <div class="body"><div class="alt-strip">${slim}</div>
      <details class="sheet-details alt-full">
        <summary>Full ranked table (${rows.length} candidates)</summary>
        <div class="det-body"><div class="tablewrap"><table>
          <thead><tr><th>#</th><th>Build</th><th class="num">FullDPS</th>
          <th class="num">EHP</th><th class="num">Life</th>
          <th class="num">Resists</th><th>Model</th></tr></thead>
          <tbody>${table}</tbody></table></div>
        <p class="note">Compare only within the same comparability
          model — see Details &amp; assumptions. Excluded candidates
          (over point budget / resist gate) are listed there with
          their reasons.</p></div>
      </details></div></section>`;
  }

  const api = { esc, num, heroHTML, statsHTML, skillGroupsHTML,
    itemCardHTML, damageBarsHTML, howToPlayHTML, detailsHTML,
    alternativesHTML, synergyHTML, wireTips, qbtn, tipHTML };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window !== "undefined") {
    window.POE2_RESULT = api;
    window.synergyHTML = synergyHTML;
  }
})();
