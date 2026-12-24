"use strict";
/* Mechanic archetype Phase 1: row.mechanicArchetype
   {id,label,loop,howToPlay,spirit,attributeRequirements,cost,
   comparability} + synergySet id giants-blood+greentusk-loop.
   Badge/card in hero, equipment, weapon-set pair cards, skills.
   Backend field shapes are normalised defensively; absent values
   stay unknown, never invented. Legacy synergy ids (giants-blood
   alone) do not trigger the Greentusk loop card. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g,
    c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const arr = v => Array.isArray(v) ? v : [];
  const GB_ID = "giants-blood+greentusk-loop";
  const GB_LOOP = [
    "Engage in Weapon Set 2 to build Frenzy Charges.",
    "Swap to Weapon Set 1 — Eviscerate spends the charges.",
    "Swap back to Set 2 and Engage again."];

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
    if (!isGB(m)) return "";
    return `<div class="mechanic-sets">
      <div class="mechanic-set mechanic-set1"><strong>${SET1_LINE}</strong>
        <span>two two-handed weapons (Weapon 1 + Weapon 2)</span></div>
      <div class="mechanic-set mechanic-set2"><strong>${SET2_LINE}</strong>
        <span>Engage — SET2 only: granted by Greentusk, usable only
        while Set 2 is active</span></div></div>`;
  }
  function loopHTML(m) {
    const steps = loopSteps(m);
    if (!steps.length) return "";
    return `<div class="mechanic-loop"><strong>Loop steps</strong>
      <ol class="steps" data-no-i18n>${steps.map(s =>
        `<li>${esc(s)}</li>`).join("")}</ol></div>`;
  }
  function factsHTML(m, row) {
    const fact = (k, v) => `<div class="mechanic-fact">
      <span class="k">${k}</span><span class="v">${esc(v)}</span></div>`;
    return `<div class="mechanic-facts">
      ${fact("Spirit", spiritText(m, row))}
      ${fact("Attribute requirements", attrText(m))}
      ${fact("Cost", costText(m, row))}
      ${fact("Comparability", comparabilityText(m))}</div>`;
  }
  function cardHTML(row) {
    const m = of(row);
    if (!m) return "";
    const how = howOf(m);
    return `<section class="mechanic-card" data-mechanic-id="${
        esc(m.id || "")}" aria-label="Mechanic archetype">
      <div class="mechanic-head"><strong>Mechanic archetype</strong>
        <span data-no-i18n>${esc(labelOf(m))}</span>
        <span class="mechanic-id">${esc(m.id || "")}</span></div>
      ${setsHTML(m)}${loopHTML(m)}
      ${how.mechanic ? `<p class="mechanic-how" data-no-i18n>${esc(how.mechanic)}</p>` : ""}
      ${factsHTML(m, row)}</section>`;
  }
  function equipmentHTML(row) {
    const m = of(row);
    if (!m) return "";
    if (!isGB(m))
      return `<div class="mechanic-equipment">${badgeHTML(row)}</div>`;
    return `<div class="mechanic-equipment" role="note">
      <strong>Mechanic archetype</strong>
      <span>${SET1_LINE}</span><span>${SET2_LINE}</span></div>`;
  }
  function setNoteHTML(row, set) {
    const m = of(row);
    if (!isGB(m)) return "";
    return `<p class="note mechanic-set-note">${set === 1
      ? SET1_LINE + " — two two-handed weapons"
      : SET2_LINE + " — Engage SET2 only"}</p>`;
  }
  function stripLabelHTML(row, set, fallback) {
    const m = of(row);
    if (!isGB(m)) return esc(fallback);
    return esc(set === 1
      ? SET1_LINE + " (Weapon 1 · Weapon 2) · Outside the doll: "
        + "Ring 3 · passive-tree jewels"
      : SET2_LINE + " — swap pair");
  }
  function skillsHTML(row) {
    const m = of(row);
    if (!m) return "";
    const steps = loopSteps(m);
    return `<div class="mechanic-skills" role="note">
      ${badgeHTML(row)}
      ${isGB(m) ? `<strong>Engage — SET2 only</strong>
        <span>Engage works only in Weapon Set 2 (Greentusk ×2);
        swap to Set 1 for the Giant's Blood two-handed pair.</span>`
        : ""}
      ${steps.length ? `<ol class="steps" data-no-i18n>${steps.map(s =>
        `<li>${esc(s)}</li>`).join("")}</ol>` : ""}</div>`;
  }
  function engageBadgeHTML(row, groupName) {
    const m = of(row);
    if (!isGB(m) || groupName !== "Engage") return "";
    return `<span class="mechanic-engage-badge" tabindex="0"
      title="Engage is granted by Greentusk and only works in Weapon Set 2"
      aria-label="Engage: SET2 only, mechanic loop step">SET2 ONLY · loop</span>`;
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
  const api = { of, isGB, badgeHTML, cardHTML, equipmentHTML,
    detailsLineHTML,
    setNoteHTML, stripLabelHTML, skillsHTML, engageBadgeHTML,
    howToPlayHTML, loopSteps, spiritText, attrText, costText,
    comparabilityText };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window !== "undefined") window.POE2_MECHANIC = api;
})();
