"use strict";
/* Preset-only controls (Phase 1, 2026-12-22): one choice derives
   enemy model, backend preset, gear tier and resist gate. Payload
   tuples are exactly the legacy backend fields; goldens unchanged.
   Balanced/Tanky gearTier=floor in payload because backend adds
   T15-ready candidates beside Floor for those presets. */
(function () {
  const PRESETS = [
    { id: "full-dps", name: "Full DPS", blurb: "Highest feasible damage",
      detail: "Mapping 82 · Spirit/attribute/resist feasible · excess DPS labelled",
      tuple: { useCase: "mapping", preset: "dps",
               gearTier: "floor", resistGate: false } },
    { id: "bossing", name: "Bossing", blurb: "Pinnacle ≥400k + survival",
      detail: "Pinnacle 82 · sufficient DPS floor · then EHP, excess capped",
      tuple: { useCase: "pinnacle", preset: "dps",
               gearTier: "t15-ready", resistGate: true } },
    { id: "balanced", name: "Balanced", blurb: "≥350k DPS, then EHP 30–50k",
      detail: "Juiced-T15 sufficient damage floor · feasible · Pareto knee",
      tuple: { useCase: "mapping", preset: "balanced",
               gearTier: "floor", resistGate: false } },
    { id: "tanky", name: "Tanky", blurb: "≥250k DPS + ≥50k EHP",
      detail: "Damage floor kept · feasible · labelled if below",
      tuple: { useCase: "mapping", preset: "tanky",
               gearTier: "floor", resistGate: false } },
  ];
  const DEFAULT_ID = "balanced";
  const byId = id => PRESETS.find(p => p.id === id)
    || PRESETS.find(p => p.id === DEFAULT_ID);
  const esc = s => String(s).replace(/[&<>"]/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;",
            '"': "&quot;" }[c]));

  function payload(id) { return Object.assign({}, byId(id).tuple); }
  /* Sync legacy derived fields other modules read (search/items/
     panels): state.presetId is the only user choice. */
  function apply(state, id) {
    if (!PRESETS.some(x => x.id === id)) {
      /* Blank New finder: no preset chosen; derived fields stay
         neutral and Generate is blocked until one is picked. */
      state.presetId = null; state.enemy = "mapping";
      state.preset = "balanced"; state.gearTier = "floor";
      state.resistGate = false; return null;
    }
    const p = byId(id), t = p.tuple;
    state.presetId = p.id;
    state.enemy = t.useCase; state.preset = t.preset;
    state.gearTier = t.gearTier; state.resistGate = t.resistGate;
    return p;
  }
  function summary(id, opts) {
    if (!PRESETS.some(x => x.id === id))
      return "No preset chosen — choose Full DPS, Bossing, "
        + "Balanced or Tanky before Generate.";
    const p = byId(id), o = opts || {};
    const bits = [p.name, p.detail];
    if (o.level) bits.push("Level " + o.level);
    if (o.league) bits.push(o.league);
    if (p.id === "balanced" || p.id === "tanky")
      bits.push("resists 75/75/75 · chaos ≥40 · pool ≥3,500 · "
        + "EHP ≥30,000 or labelled exception");
    return bits.join(" · ");
  }
  /* Old session (enemy/preset/gearTier/resistGate) -> nearest preset.
     Exact tuples map cleanly; unrepresentable combos get a notice. */
  function migrate(raw) {
    const r = raw || {};
    if (r.presetId === null) return { id: null, notice: null };
    if (PRESETS.some(p => p.id === r.presetId))
      return { id: r.presetId, notice: typeof r.presetNotice === "string" ? r.presetNotice.slice(0,300) : null };
    let id = DEFAULT_ID;
    if (r.preset === "balanced") id = "balanced";
    else if (r.preset === "tanky") id = "tanky";
    else if (r.enemy === "pinnacle" || r.enemy === "boss") id = "bossing";
    else if (r.preset === "dps") id = "full-dps";
    const t = byId(id).tuple;
    const exact = r.preset === t.preset
      && (r.enemy || "mapping") === t.useCase
      && (r.gearTier || "floor") === t.gearTier
      && (r.resistGate === true) === t.resistGate;
    /* Balanced/Tanky + t15-ready was silently ignored before:
       identical candidates, so that is exact too. */
    const ignoredGear = (id === "balanced" || id === "tanky")
      && r.enemy === "mapping" && r.resistGate !== true;
    return { id, notice: exact || ignoredGear ? null
      : "Your old enemy/preset/gear settings were mapped to the "
        + byId(id).name + " preset. Nothing was generated." };
  }
  function cardsHTML(selectedId) {
    const sel = PRESETS.some(p => p.id === selectedId)
      ? selectedId : null;
    return PRESETS.map(p =>
      `<button type="button" class="preset-card" data-preset-id="${p.id}"
        aria-pressed="${p.id === sel}">
        <strong>${esc(p.name)}</strong><span>${esc(p.blurb)}</span>
        <small>${esc(p.detail)}</small></button>`).join("");
  }
  const api = { PRESETS, DEFAULT_ID, byId, payload, apply, summary,
                migrate, cardsHTML };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window !== "undefined") window.POE2_PRESET = api;
})();
