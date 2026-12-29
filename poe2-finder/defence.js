"use strict";
/* Wave B Balanced preset / T15-ready defence display.
   Pure HTML builders: preset pick trade-off line, effective pool
   (life+ES+mana behind MoM), lowest MaximumHitTaken, recovery,
   mechanic defence tags, benchmark pass/fail. Defensive: old rows
   without defence fields show not-in-data, never invented. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const num = v => (v === null || v === undefined || !Number.isFinite(+v))
    ? "—" : Math.round(+v).toLocaleString();
  const arr = v => Array.isArray(v) ? v : [];

  function presetLineHTML(row, resp) {
    const p = resp && resp.preset;
    if (!p) return "";
    if (p.name === "dps") {
      if (!row.presetPick) return "";
      return `<p class="note preset-line"><strong>${p.threshold >= 400000 && resp.enemyModel && resp.enemyModel.enemyIsBoss === "Pinnacle" ? "Bossing" : "Full DPS"} pick</strong> · DPS ${esc(p.dpsLabel || row.dpsSufficiency && row.dpsSufficiency.label || "")} (sufficient ${esc(num(p.threshold))}) · feasible (Spirit/attributes/resists)</p>`;
    }
    if (p.pickIndex === null)
      return `<p class="note preset-line benchmark fail"><strong>NOT ${
        esc(p.name)}/T15-ready — no candidate passes the defence benchmark.</strong> ${
        esc(p.note || "")} Closest defence combo shown; do not take this into maps as ${esc(p.name)}.</p>`;
    const isPick = row.presetPick || p.pickIndex === undefined
      || (resp.results && resp.results[p.pickIndex] === row);
    if (!isPick) return "";
    const tr = p.tradeoff || {};
    const signed = v => (v > 0 ? "+" : "") + v + "%";
    return `<p class="note preset-line"><strong>${
      esc(p.name[0].toUpperCase() + p.name.slice(1))} pick</strong>${
      tr.dpsPct !== undefined
        ? ` · ${signed(tr.dpsPct)} DPS, ${signed(tr.ehpPct)} EHP vs DPS top`
        : ""} · ${esc(p.passing ?? "—")} passing T15-ready benchmark</p>`;
  }
  function defenceHTML(row) {
    const pool = row.effectivePool || {};
    const mht = row.maximumHitTaken || {};
    const hit = mht.lowest;
    const def = row.defence || {};
    const bench = def.benchmark || {};
    const rec = row.recovery || {};
    const tags = arr(def.mechanicTags);
    const kv = (k, v) => `<div class="kv"><span class="k">${esc(k)}</span><span class="v">${v}</span></div>`;
    if (!row.effectivePool && !tags.length && !bench.label)
      return kv("Defence", "not in this row (re-run Generate)");
    const poolParts = [`life ${num(pool.life)}`];
    if (pool.energyShield) poolParts.push(`ES ${num(pool.energyShield)}`);
    if (pool.manaBehindMoM) poolParts.push(`mana behind MoM ${num(pool.manaBehindMoM)}`);
    const phys = mht.physical ?? (row.maxHit && row.maxHit.physical);
    return [
      kv("Effective pool", `<b>${num(pool.total)}</b> (${poolParts.join(" + ")})`),
      kv("Energy Shield / Mana", `${num(row.energyShield)} / ${num(row.mana)}`),
      kv("Lowest max hit taken", hit ? `${esc(hit.type)} <b>${num(hit.value)}</b>` : "—"),
      phys != null ? kv("Phys max hit / 2nd lowest", `<b>${num(phys)}</b> / ${num(mht.secondLowest)}`) : "",
      kv("Recovery", esc(rec.summary || "no recovery layer modelled")),
      rec.manaRegenPerSec != null ? kv("Mana regen", `${num(rec.manaRegenPerSec)}/s`) : "",
      kv("Armour / Evasion / Block / Deflect / Evade",
         `${num(def.armour)} / ${num(def.evasion)} / ${num(def.blockChance)}% / ${num(def.deflectChance)}% / ${num(def.evadeChance)}%`),
      def.momSustainWarning ? `<div class="benchmark fail"><strong>MoM Sustain Warning:</strong> ${esc(def.momSustainWarning)}</div>` : "",
      `<div class="benchmark ${bench.pass ? "pass" : "fail"}">
         <strong>T15-ready benchmark: ${bench.pass ? "PASS" : "FAIL"}</strong>${
         bench.exception ? " (mechanic exception below 30,000 EHP)" : ""}
         ${arr(bench.reasons).length ? `<span class="note"> — ${esc(bench.reasons.join("; "))}</span>` : ""}
       </div>`,
      tags.length ? `<div class="defence-tags">${tags.map(tag =>
        `<span class="defence-tag" title="${esc(tag.reason || "")}">${esc(tag.label)}</span>`).join("")}</div>
        <p class="note">${tags.map(tag => esc(tag.reason || "")).join(" ")}</p>` : "",
    ].join("");
  }

  function configChipsHTML(row) {
    const chips = arr(row && row.configChips);
    if (!chips.length) return `<div class="config-chips"><span class="config-chip">Config assumptions not in this row — re-run Generate</span></div>`;
    const g = row.gemLevels || {};
    const gem = g.effectiveLevel ? `<span class="config-chip">${esc(g.mainSkill || "Main")} gem lvl ${esc(g.effectiveLevel)} (base ${esc(g.baseLevel)} +${esc(g.plusFromGear)} gear, cost unknown)</span>` : "";
    const jc = arr(row.jewelCandidates);
    const jew = jc.length ? `<span class="config-chip">Unique jewel candidates: ${jc.slice(0,4).map(j=>esc(j.name)).join(", ")} (cost unknown)</span>` : "";
    return `<div class="config-chips" aria-label="Config assumptions">${chips.map(c =>
      `<span class="config-chip">${esc(c.label || c)}</span>`).join("")}${gem}${jew}</div>`;
  }
  function maxHitHTML(row) {
    const m = (row && row.maxHit) || {};
    const kv = (k, v) => `<div class="kv"><span class="k">${esc(k)}</span><span class="v">${v}</span></div>`;
    if (!row.maxHit) return kv("Max hit taken", "not in this row (re-run Generate)");
    return kv("Max hit taken Phys / Ele / Chaos",
      `<b>${num(m.physical)}</b> / <b>${num(m.elemental)}</b> / <b>${num(m.chaos)}</b>`)
      + kv("Max hit Fire / Cold / Lightning",
      `${num(m.fire)} / ${num(m.cold)} / ${num(m.lightning)}`);
  }
  const api = { presetLineHTML, defenceHTML, configChipsHTML, maxHitHTML };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window !== "undefined") window.POE2_DEFENCE = api;
})();
