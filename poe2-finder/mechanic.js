"use strict";
/* Mechanic archetype Phase 1: row.mechanicArchetype
   {id,label,loop,howToPlay,spirit,attributeRequirements,cost,
   comparability} + synergySet id giants-blood+greentusk-loop.
   Badge/card in hero, equipment, weapon-set pair cards, skills.
   Backend field shapes are normalised defensively; absent values
   stay unknown, never invented. Legacy synergy ids (giants-blood
   alone) do not trigger the Greentusk loop card. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const arr = v => Array.isArray(v) ? v : [];
  const GB_ID = "giants-blood+greentusk-loop";
  const GB_LOOP = [
    "Engage in Weapon Set 2 to build Frenzy Charges.",
    "Swap to Weapon Set 1 — Eviscerate spends the charges.",
    "Swap back to Set 2 and Engage again."];
  const POLL_MS = 2500, MAX_POLLS = 120;
  const seedReqByArch = new Map();
  const boundRoots = typeof WeakSet !== "undefined" ? new WeakSet() : null;
  let docBound = false;

  function of(row) {
    if (!row) return null;
    const m = row.mechanicArchetype;
    if (m && typeof m === "object" && (m.id || m.label)) return m;
    const syn = row.synergySet;
    if (syn && syn.id === GB_ID)
      return { id: GB_ID, label: syn.label
          || "Giant's Blood + Greentusk loop",
        loop: GB_LOOP, howToPlay: syn.mechanic || "",
        cost: syn.cost };
    return null;
  }
  const isGB = m => !!m && m.id === GB_ID;
  const labelOf = m => m.label || m.id || "Mechanic archetype";

  function stepsOf(v) {
    if (!v) return [];
    if (typeof v === "string") return [v];
    if (Array.isArray(v)) return v.map(x =>
      typeof x === "string" ? x : (x && (x.text || x.step)) || "")
      .filter(Boolean);
    if (typeof v === "object") return stepsOf(v.steps);
    return [];
  }
  const loopSteps = m => stepsOf(m.loop).length
    ? stepsOf(m.loop) : (isGB(m) ? GB_LOOP : []);
  function howOf(m) {
    const h = m.howToPlay;
    if (!h) return { title: "", steps: [], mechanic: "", source: "" };
    if (typeof h === "string")
      return { title: "", steps: [], mechanic: h, source: "" };
    if (Array.isArray(h))
      return { title: "", steps: stepsOf(h), mechanic: "", source: "" };
    return { title: h.title || "", steps: stepsOf(h.steps),
      mechanic: h.mechanic || "", source: h.source || "" };
  }
  function spiritText(m, row) {
    const s = m.spirit !== undefined && m.spirit !== null
      ? m.spirit : row && row.spirit;
    if (s === undefined || s === null)
      return "Spirit not reported — unknown";
    if (typeof s === "number" || typeof s === "string")
      return /spirit/i.test(String(s)) ? String(s) : s + " Spirit";
    const parts = [];
    if (s.reserved !== undefined) parts.push(s.reserved + " reserved");
    if (s.total !== undefined) parts.push(s.total + " total");
    if (s.unreserved !== undefined) parts.push(s.unreserved + " free");
    if (s.note) parts.push(s.note);
    return parts.length ? parts.join(" · ")
      : "Spirit not reported — unknown";
  }
  function attrText(m) {
    const a = m.attributeRequirements;
    if (!a) return "not reported — unknown";
    if (typeof a === "string") return a;
    const name = k => ({ strength: "Strength", str: "Strength",
      dexterity: "Dexterity", dex: "Dexterity",
      intelligence: "Intelligence", int: "Intelligence" }
      [String(k).toLowerCase()] || k);
    if (Array.isArray(a)) {
      const parts = a.map(x => typeof x === "string" ? x
        : name(x.attribute || x.name || "") + " "
          + (x.value ?? x.amount ?? "")).filter(x => x.trim());
      return parts.length ? parts.join(" · ")
        : "not reported — unknown";
    }
    const parts = Object.entries(a)
      .filter(([, v]) => v !== null && v !== undefined && v !== "")
      .map(([k, v]) => name(k) + " " + v);
    return parts.length ? parts.join(" · ")
      : "not reported — unknown";
  }
  function costText(m, row) {
    const c = m.cost !== undefined && m.cost !== null ? m.cost
      : row && row.synergySet && row.synergySet.cost;
    if (!c) return "cost unknown — not reported";
    if (typeof c === "string" || typeof c === "number") return String(c);
    if (c.label) return c.label;
    if (c.amount !== undefined)
      return c.amount + " " + (c.currency || "");
    const unknown = arr(c.unknown).join(", ");
    if (c.status === "pending-async")
      return "trade price pending — " + (unknown || "items")
        + " not priced yet";
    return "cost unknown" + (unknown
      ? " (" + unknown + " unpriced on trade site)" : "");
  }
  function comparabilityText(m) {
    const c = m.comparability;
    if (!c) return "not reported — compare only within the same "
      + "comparability model (see Details & assumptions)";
    if (typeof c === "string") return c;
    return [c.model, c.label].filter(Boolean).join(" — ")
      || "not reported — unknown";
  }

  function badgeHTML(row) {
    const m = of(row);
    if (!m) return "";
    return `<span class="mechanic-badge" data-mechanic-id="${
      esc(m.id || "")}" title="Mechanic archetype: ${
      esc(labelOf(m))}">Mechanic archetype · <span data-no-i18n>${
      esc(labelOf(m))}</span></span>`;
  }
  const SET1_LINE = "Weapon Set 1 — Giant's Blood dual two-handed";
  const SET2_LINE = "Weapon Set 2 — Greentusk ×2 (Engage SET2 only)";
  function setsHTML(m) {
    if (isGB(m)) return `<div class="mechanic-sets">
      <div class="mechanic-set mechanic-set1"><strong>${SET1_LINE}</strong>
        <span>two two-handed weapons (Weapon 1 + Weapon 2)</span></div>
      <div class="mechanic-set mechanic-set2"><strong>${SET2_LINE}</strong>
        <span>Engage — SET2 only: granted by Greentusk, usable only
        while Set 2 is active</span></div></div>`;
    const ks = arr(m && m.keystones).map(k => typeof k === "string" ? k : (k && k.name) || "").filter(Boolean);
    return ks.length ? `<div class="mechanic-keystones"><span class="k">Keystones:</span> ${
      ks.map(n => `<span class="mechanic-ks-chip">${esc(n)}</span>`).join("")}</div>` : "";
  }
  function loopHTML(m) {
    const steps = loopSteps(m);
    return steps.length ? `<div class="mechanic-loop"><strong>Loop steps</strong>
      <ol class="steps" data-no-i18n>${steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol></div>` : "";
  }
  function factsHTML(m, row) {
    const fact = (k, v) => `<div class="mechanic-fact"><span class="k">${k}</span><span class="v">${esc(v)}</span></div>`;
    return `<div class="mechanic-facts">${fact("Spirit", spiritText(m, row))}${fact("Attribute requirements", attrText(m))}${fact("Cost", costText(m, row))}${fact("Comparability", comparabilityText(m))}</div>`;
  }
  function cardHTML(row) {
    const m = of(row);
    if (!m) return "";
    if (m.id && row && row.calcRequest && typeof row.calcRequest === "object") seedReqByArch.set(m.id, row.calcRequest);
    const how = howOf(m);
    const exploreBar = m.id ? `<div class="mechanic-explore-bar" data-explore-for="${esc(m.id)}">`
      + `<button type="button" class="mechanic-explore-btn" data-mechanic-id="${esc(m.id)}">Explore Mechanic Variants</button>`
      + `<span class="mechanic-explore-status" aria-live="polite"></span></div>`
      + `<div class="mechanic-variants-host" data-variants-for="${esc(m.id)}"></div>` : "";
    return `<section class="mechanic-card" data-mechanic-id="${esc(m.id || "")}" aria-label="Mechanic archetype">`
      + `<div class="mechanic-head"><strong>Mechanic archetype</strong><span data-no-i18n>${esc(labelOf(m))}</span>`
      + `<span class="mechanic-id">${esc(m.id || "")}</span></div>${setsHTML(m)}${loopHTML(m)}`
      + `${how.mechanic ? `<p class="mechanic-how" data-no-i18n>${esc(how.mechanic)}</p>` : ""}${factsHTML(m, row)}${exploreBar}</section>`;
  }
  function dynamicCardHTML(row, respOrState, ctx) {
    if (!row || of(row)) return "";
    const st = respOrState || {};
    const cls = row.class || (row.calcRequest && row.calcRequest.class) || st.cls || (st.input && st.input.cls) || (st.sel && st.sel.class) || (ctx && ctx.className) || "";
    const asc = row.ascendancy || (row.calcRequest && row.calcRequest.ascendancy) || st.ascendancy || (st.input && st.input.asc) || (st.sel && st.sel.ascendancy) || (ctx && ctx.ascendancy) || "";
    const main = row.mainSkill || st.mainSkill || (st.input && st.input.main) || (st.sel && st.sel.main) || (ctx && ctx.main) || "";
    const preset = (typeof st.preset === "string" ? st.preset : (st.preset && st.preset.name) || (st.input && st.input.preset)) || (ctx && ctx.preset) || "dps";
    const league = st.league || (st.input && st.input.league) || "";
    if (!cls || !main) return "";
    if (row.calcRequest && typeof row.calcRequest === "object") seedReqByArch.set("auto", row.calcRequest);
    return `<section class="mechanic-card" data-mechanic-id="auto" data-cls="${esc(cls)}" data-asc="${esc(asc)}" data-main-skill="${esc(main)}" data-preset="${esc(preset)}" data-league="${esc(league)}" aria-label="Dynamic Mechanic Explorer"><div class="mechanic-head"><strong>Dynamic Mechanic Explorer</strong><span class="mechanic-id">${esc(cls)}${asc ? " · " + esc(asc) : ""} · ${esc(main)}</span></div><div class="mechanic-explore-bar" data-explore-for="auto"><button type="button" class="mechanic-explore-btn" data-mechanic-id="auto">Explore Mechanic Variants</button><span class="mechanic-explore-status" aria-live="polite"></span></div><div class="mechanic-variants-host" data-variants-for="auto"></div></section>`;
  }
  function equipmentHTML(row) {
    const m = of(row);
    if (!m) return "";
    if (!isGB(m)) return `<div class="mechanic-equipment">${badgeHTML(row)}</div>`;
    return `<div class="mechanic-equipment" role="note"><strong>Mechanic archetype</strong><span>${SET1_LINE}</span><span>${SET2_LINE}</span></div>`;
  }
  function setNoteHTML(row, set) {
    const m = of(row);
    if (!m || !isGB(m)) return "";
    return `<p class="note mechanic-set-note">${set === 1 ? SET1_LINE + " — two two-handed weapons" : SET2_LINE + " — Engage SET2 only"}</p>`;
  }
  function stripLabelHTML(row, set, fallback) {
    const m = of(row);
    if (!isGB(m)) return esc(fallback);
    return esc(set === 1 ? SET1_LINE + " (Weapon 1 · Weapon 2) · Outside the doll: Ring 3 · passive-tree jewels" : SET2_LINE + " — swap pair");
  }
  function skillsHTML(row) {
    const m = of(row);
    if (!m) return "";
    const steps = loopSteps(m);
    return `<div class="mechanic-skills" role="note">${badgeHTML(row)}`
      + (isGB(m) ? `<strong>Engage — SET2 only</strong><span>Engage works only in Weapon Set 2 (Greentusk ×2); swap to Set 1 for the Giant's Blood two-handed pair.</span>` : "")
      + (steps.length ? `<ol class="steps" data-no-i18n>${steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>` : "") + `</div>`;
  }
  function engageBadgeHTML(row, groupName) {
    const m = of(row);
    if (!m) return "";
    if (isGB(m)) {
      if (groupName !== "Engage") return "";
      return `<span class="mechanic-engage-badge" tabindex="0" title="Engage is granted by Greentusk and only works in Weapon Set 2" aria-label="Engage: SET2 only, mechanic loop step">SET2 ONLY · loop</span>`;
    }
    const loop = m.skillGroupSets && m.skillGroupSets.loop;
    if (!loop || !loop.skill || groupName !== loop.skill) return "";
    const setNum = loop.set != null ? loop.set : 2;
    return `<span class="mechanic-engage-badge" tabindex="0" title="${esc(groupName)} only works in Weapon Set ${esc(setNum)}" aria-label="${esc(groupName)}: SET${esc(setNum)} only, mechanic loop step">SET${esc(setNum)} ONLY · loop</span>`;
  }
  /* How-to-play body fragment; "" when no mechanic data. */
  function howToPlayHTML(row) {
    const m = of(row);
    if (!m) return "";
    const how = howOf(m);
    const steps = how.steps.length ? how.steps : loopSteps(m);
    let out = `<h3>${esc(how.title || labelOf(m))}</h3>`;
    if (isGB(m)) out += setsHTML(m);
    if (steps.length)
      out += `<ol class="steps" data-no-i18n>${steps.map(s =>
        `<li>${esc(s)}</li>`).join("")}</ol>`;
    if (how.mechanic) out += `<p data-no-i18n>${esc(how.mechanic)}</p>`;
    out += factsHTML(m, row);
    if (how.source)
      out += `<p class="note">Source: ${esc(how.source)}</p>`;
    return out;
  }

  function detailsLineHTML(row) {
    const m = of(row);
    if (!m) return "";
    return `<div class="kv"><span class="k">Mechanic archetype</span>`
      + `<span class="v">${esc(labelOf(m))} (${esc(m.id || "")}) · `
      + `Spirit ${esc(spiritText(m, row))} · attributes `
      + `${esc(attrText(m))} · ${esc(costText(m, row))}</span></div>`;
  }
  const isNum = v => v !== null && v !== undefined && v !== "" && Number.isFinite(+v);
  const fmtNum = v => isNum(v) ? Math.round(+v).toLocaleString() : "—";
  function deltaSpan(val, seedVal, pctOverride) {
    let pct = isNum(pctOverride) ? +pctOverride : null;
    if (pct === null && isNum(val) && isNum(seedVal) && +seedVal > 0)
      pct = ((+val - +seedVal) / +seedVal) * 100;
    if (pct === null || !Number.isFinite(pct)) return "";
    const cls = pct > 0.05 ? "mv-pos" : (pct < -0.05 ? "mv-neg" : "mv-zero");
    return ` <span class="mv-delta ${cls}">${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%</span>`;
  }
  function gatePillHTML(v) {
    const inactive = arr(v.inactiveSlots).filter(Boolean);
    const spiritBad = isNum(v.spiritUnreserved) && +v.spiritUnreserved < 0, gateBad = v.gatePass === false;
    if (!gateBad && !spiritBad && !inactive.length) return `<span class="mv-pill pass">Feasible</span>`;
    const r = [];
    if (gateBad) r.push("Resist gate");
    if (spiritBad) r.push("Spirit < 0");
    if (inactive.length) r.push("Inactive slot: " + inactive.join(", "));
    return `<span class="mv-pill fail">${esc(r.join(" · "))}</span>`;
  }
  function variantsTableHTML(result) {
    const variants = arr(result && result.variants).slice(0, 8);
    if (!variants.length) return `<p class="note">No mechanic variants returned by the calc.</p>`;
    const seed = (result && result.seed) || {};
    const metric = (val, sval, pct) => isNum(val) ? `${fmtNum(val)}${deltaSpan(val, sval, pct)}` : "—";
    const rows = variants.map(v => {
      const explain = v.explain ? esc(v.explain) : "", tags = arr(v.noveltyTags).filter(Boolean);
      return `<tr><td><strong title="${explain}">${esc(v.label || v.id || "Variant")}</strong>${explain ? `<div class="mv-explain">${explain}</div>` : ""}</td>`
        + `<td class="num">${metric(v.fullDPS, seed.fullDPS, v.dpsDeltaPct)}</td><td class="num">${metric(v.totalEHP, seed.totalEHP, v.ehpDeltaPct)}</td>`
        + `<td class="num">${fmtNum(v.spiritUnreserved)}</td><td>${gatePillHTML(v)}</td>`
        + `<td>${tags.length ? tags.map(t => `<span class="mv-tag">${esc(t)}</span>`).join("") : "—"}</td></tr>`;
    }).join("");
    return `<div class="tablewrap"><table class="mechanic-variants-table"><thead><tr><th>Variant</th>`
      + `<th class="num">Full DPS</th><th class="num">Total EHP</th><th class="num">Free Spirit</th>`
      + `<th>Constraints</th><th>Novelty</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  function closestWithClass(el, cls) {
    for (let cur = el; cur; cur = cur.parentElement) if (cur.classList && cur.classList.contains(cls)) return cur;
    return null;
  }
  function sleepAbortable(ms, signal) {
    if (signal && signal.aborted) return Promise.reject(new Error("Cancelled"));
    return new Promise((res, rej) => {
      const tid = setTimeout(() => { if (signal) signal.removeEventListener("abort", onA); res(); }, ms);
      const onA = () => { clearTimeout(tid); rej(new Error("Cancelled")); };
      if (signal) signal.addEventListener("abort", onA, { once: true });
    });
  }
  function defaultLeague() {
    const el = typeof document !== "undefined" ? document.getElementById("league") : null;
    if (el && el.value) return el.value;
    return (typeof window !== "undefined" && window.POE2_VERSION && window.POE2_VERSION.getLeagueContext)
      ? window.POE2_VERSION.getLeagueContext().league : "Conquerors of Wraeclast";
  }
  async function runExplore(card, btn, opts) {
    const archId = (btn.dataset && btn.dataset.mechanicId) || (card.dataset && card.dataset.mechanicId) || "";
    const bar = card.querySelector(".mechanic-explore-bar"), statusEl = bar && bar.querySelector(".mechanic-explore-status");
    const host = card.querySelector(".mechanic-variants-host");
    const rawEnd = opts.endpoint || (typeof window !== "undefined" && window.POE2_CALC && window.POE2_CALC.endpoint) || "";
    const fetchImpl = opts.fetchFn || (typeof fetch === "function" ? fetch : null);
    if (!rawEnd || !fetchImpl) { if (statusEl) statusEl.textContent = "Calc service not connected."; return; }
    const base = String(rawEnd).replace(/\/$/, "");
    const sessHdrs = () => (typeof window !== "undefined" && window.POE2SessionHeaders) ? window.POE2SessionHeaders() : {};
    const jsonHdrs = () => (typeof window !== "undefined" && window.POE2JsonHeaders) ? window.POE2JsonHeaders() : { "Content-Type": "application/json" };
    const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
    let cancelled = false, jobId = null, cancelBtn = bar && bar.querySelector(".mechanic-explore-cancel");
    btn.disabled = true;
    if (bar && !cancelBtn && typeof document !== "undefined" && document.createElement) {
      cancelBtn = document.createElement("button"); cancelBtn.type = "button";
      cancelBtn.className = "mechanic-explore-cancel"; cancelBtn.textContent = "Cancel"; bar.appendChild(cancelBtn);
    }
    const finish = (msg, isErr) => {
      btn.disabled = false;
      if (cancelBtn) { cancelBtn.remove(); cancelBtn = null; }
      if (statusEl) { statusEl.textContent = msg; statusEl.classList.toggle("err", !!isErr); }
    };
    if (cancelBtn) cancelBtn.onclick = () => {
      if (cancelled) return; cancelled = true;
      if (ac) ac.abort(); finish("Cancelled", false);
      if (jobId) fetchImpl(`${base}/public/jobs/${encodeURIComponent(jobId)}/cancel`, { method: "POST", headers: jsonHdrs() }).catch(() => {});
    };
    if (statusEl) { statusEl.textContent = "Queued…"; statusEl.classList.remove("err"); }
    const seedReq = (opts.getSeedCalcRequest && opts.getSeedCalcRequest(archId)) || seedReqByArch.get(archId);
    const body = { archetypeId: archId, league: (opts.getLeague && opts.getLeague()) || (card.dataset && card.dataset.league) || defaultLeague(), maxVariants: 12 };
    if (archId === "auto" && card.dataset) {
      if (card.dataset.cls) body.class = card.dataset.cls;
      body.ascendancy = card.dataset.asc || null;
      if (card.dataset.mainSkill) body.mainSkill = card.dataset.mainSkill;
      body.preset = card.dataset.preset || "dps";
    }
    if (seedReq && typeof seedReq === "object") body.seedCalcRequest = seedReq;
    try {
      const r = await fetchImpl(`${base}/public/mechanic-search/async`,
        { method: "POST", headers: jsonHdrs(), body: JSON.stringify(body), signal: ac ? ac.signal : undefined });
      const d = await r.json().catch(() => ({}));
      if (cancelled) return;
      if (!r.ok || !d.jobId) return finish(d.error || ("HTTP " + r.status), true);
      jobId = d.jobId;
      for (let i = 0, pollMs = opts.pollMs != null ? opts.pollMs : POLL_MS; i < MAX_POLLS && !cancelled; i++) {
        const pr = await fetchImpl(`${base}/public/jobs/${encodeURIComponent(jobId)}`,
          { headers: sessHdrs(), signal: ac ? ac.signal : undefined });
        const snap = await pr.json().catch(() => ({}));
        if (cancelled) return;
        if (!pr.ok) return finish(snap.error || ("HTTP " + pr.status), true);
        const st = snap.state || snap.status;
        if (st === "done") {
          if (host) host.innerHTML = variantsTableHTML(snap.result);
          const cnt = arr(snap.result && snap.result.variants).slice(0, 8).length;
          return finish(`Done (${cnt} variant${cnt === 1 ? "" : "s"})`, false);
        }
        if (st === "cancelled" || st === "canceled") return finish("Cancelled", false);
        if (st === "error" || st === "failed") return finish(snap.error || "Variant search failed", true);
        if (statusEl) {
          const p = snap.progress && typeof snap.progress === "object" ? snap.progress : {};
          const ev = snap.evaluated != null ? snap.evaluated : p.evaluated;
          const tot = snap.total != null ? snap.total : p.total;
          statusEl.textContent = st === "queued"
            ? (snap.queuePosition > 0 ? `Queued (position ${snap.queuePosition})…` : "Queued…")
            : (ev != null && tot != null ? `Evaluating variant ${ev}/${tot}…` : (snap.message || "Evaluating variants…"));
        }
        await sleepAbortable(pollMs, ac ? ac.signal : null);
      }
      if (!cancelled) finish("Variant search timed out", true);
    } catch (err) {
      if (!cancelled) finish((err && err.message) || "Variant search failed", true);
    }
  }
  function bindVariantExplorer(rootEl, getLeagueOrOpts) {
    if (!rootEl || !rootEl.addEventListener || (boundRoots && boundRoots.has(rootEl))) return;
    if (boundRoots) boundRoots.add(rootEl);
    const opts = typeof getLeagueOrOpts === "function" ? { getLeague: getLeagueOrOpts } : (getLeagueOrOpts || {});
    rootEl.addEventListener("click", ev => {
      if (ev.__poe2ExploreHandled) return;
      const btn = closestWithClass(ev.target, "mechanic-explore-btn");
      if (!btn) return;
      ev.__poe2ExploreHandled = true;
      const card = closestWithClass(btn, "mechanic-card");
      if (card && !btn.disabled) runExplore(card, btn, opts);
    });
  }
  if (typeof document !== "undefined" && document.addEventListener && !docBound) { docBound = true; bindVariantExplorer(document); }
  const api = { of, isGB, badgeHTML, cardHTML, dynamicCardHTML, equipmentHTML,
    detailsLineHTML, variantsTableHTML, bindVariantExplorer,
    setNoteHTML, stripLabelHTML, skillsHTML, engageBadgeHTML,
    howToPlayHTML, loopSteps, spiritText, attrText, costText,
    comparabilityText };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window !== "undefined") window.POE2_MECHANIC = api;
})();
