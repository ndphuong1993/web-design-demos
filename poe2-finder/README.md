# POE2 Best Build Finder (static UI)

Static GitHub Pages build of the finder UI, deployed 2026-12-15 with icons
(Phương accepted the licence risk for this public repo).

- Pickers: 10 classes / 27 ascendancies / 569 skills / 658 supports, searchable,
  Pin/Open per placeholder, "What Generate will do" summary.
- Icons: 1,294 bundled webp images (classes 10/10, ascendancies 27/27, skills
  560/569, supports 624/658, item bases/uniques 73 keyed by base/unique name;
  monogram fallbacks), embedded as base64 data
  modules (`icons-*.js`) because the push path is UTF-8-only. No hotlinking.
- Reference table: precomputed measured tops for all 27 ascendancies
  (2026-12-14, Floor/mapping/level 90), clearly labelled, not live output.
- Items: template items shown honestly (slice weapon + resist test set);
  pin your own item per slot by pasting item text (game Ctrl+C / PoB
  format) — pinned items replace the template piece, calculated as
  pasted, mod legality not verified. Caps: 4 KB/item, 16 KB total on
  the public route.
- Uniques catalog: 499 uniques from pinned Path of Building data
  (`uniques-data.js`, generated — do not edit by hand), 499 pinnable
  incl. 10 tree jewels into Jewel 1.
  Search/filter by slot + name (incl. 12 charms, slot-specific
  life/mana flasks); pinning feeds the same pinned-items
  flow. Rolls use the mid-roll assumption (every range at its
  midpoint) and the PoB-default variant (Current where versioned);
  cost unknown in catalog rows. Empty categories at this pin (axe,
  claw, sword, …) are shown honestly, never filled from memory.
- Search upgrades (Wave 4 C1): per open slot, catalog uniques ranked
  by delta DPS/EHP vs the top Generate candidate baseline (best
  single swap), budget caps ≤10/≤100/≤1000 exalted (cached trade
  prices only), prices from the trade site instant-buyout
  (securable, current league, fetched async, listing count +
  timestamp shown) or cost unknown. No poe.ninja pricing. Applying a result only pins it. Search runs as
  an async job: progress bar with evaluated/total, partial ranked
  results labelled partial as evaluations complete, and a cancel
  button; repeats are cached.

- Result sheet (UAT2, `result.js` + `panels.js`): in-game paper-doll
  silhouette (Ring 3 / passive-tree jewels / weapon-swap in the strip
  under the doll), hero stat chips, compact stats, skill groups with
  supports socketed, "How to play / Build mechanic" (damage bars from
  per-skill DPS; damage-type bars only when the calc reports them) and
  "Details & assumptions" expandables carrying all model honesty text,
  slim alternatives strip + full ranked table behind an expandable.
  Item cards use poe.ninja tooltip layout (layout only, own colours):
  centred name → base/type → item level → implicit → prefix/suffix-
  marked mod groups → source footer → item icon. Supports are
  socketed (icon+name+level/quality) with hover/tap info cards
  (pinned PoB descriptions, 629/658). Trade prices fill in async
  after Generate (`trade.js`), per item, totals per currency,
  unpriced named. Closest real items (`closest.js`): "Find closest
  real items" in the result starts `POST /public/closest-listings/async`
  `{league, items, budget?}` and polls the job, filling a per-slot
  target-vs-listing card progressively (score/label, deltas with
  missing mods, original-currency price + calc divine-equiv, listed
  age, sample size, fetched-at, may-have-sold, trade link). Budget
  caps are divine-denominated total + per-slot inputs, default
  uncapped (blank = uncapped), persisted in the session, sent with
  the search, and annotated within / over / unverified / uncapped;
  unpriced slots are unverified, never counted as 0, and no FX rate
  is invented client-side. Editing caps re-annotates only.
  Item cards render display fields when the calc sends them
  (display name, target label, quality, sockets/runes, implicits,
  item level, requirements, effects-inactive); absent fields are
  tagged "not in calc data yet", never invented.
- Session recovery (`session.js`): pins, picker choices, theme, and
  the last Generate result persist in versioned localStorage and
  restore on return, the result labelled by when it was calculated.
  A Generate interrupted by leaving is reported honestly with an
  exact re-run (no server cache on this page); a crash shows a themed
  recovery screen with Reload, and first paint is themed, never white.
  Corrupt/tampered saved state degrades to defaults.

## Passive tree viewer

Compact summary card under the doll/stats (points, ascendancy,
keystone, jewels) with an "Open full tree" expand: canvas of the
pinned PoB tree (1_0, head 868135ae; main tree + the build's
ascendancy subtree, other ascendancies hidden as in game) beside a
jewel-sockets/keystones/notables list — click a list item to jump to
and highlight the node. Zoom in/out buttons, Fit allocated / Whole
tree, wheel + pinch zoom, drag pan, hover/tap tooltip with real
stat lines, search-by-name jump. Real icon per node (4,986/4,987
drawn nodes; 1 jewel socket has no icon in PoB data and renders as a
ring), allocated lit / unallocated dimmed. `tree-data.js` +
`tree-icons.js` are bundled locally and lazy-loaded on first open
(1,127,593 B raw / 571,427 B gzip combined); no hotlinking. Rows
from before the viewer show an honest re-run note, never a guessed
tree.

## Generate / calc wiring

Pages has no backend. Live Generate needs the hosted calc service
(Raspberry Pi 4 isolated netns calc service behind Tailscale Funnel). Wiring is one config change in
`config.js`: set `POE2_CALC.endpoint` to the calc HTTPS URL.

No API key is published: the page calls the calc's unauthenticated
`POST /public/generate` and `POST /public/search-items/async` routes
(poll/cancel under `/public/search-items/jobs/<id>`),
CORS-restricted to this Pages origin and rate-limited server-side
(search stricter: 40 evaluations, 2/min) (private routes still require a token that never
appears in this repo). Until configured, Generate shows an honest
"calc service not connected yet" state — no invented numbers.

Game art © Grinding Gear Games. Unofficial non-commercial fan tool, not
affiliated with GGG. Icons via poe2db.tw.


## Balanced preset + T15-ready gear tier (Wave B)

Generate preset DPS / Balanced / Tanky plus gear tier Floor /
T15-ready. Floor is unchanged (budget archetype, goldens
bit-identical). T15-ready is a legal rare target set above Floor:
T2-T1 life/ES rolls, Ring 3 filled, recovery layer (leech / ES
recharge / life regen), shield for wand/sceptre casters,
deflection for evasion kinds, active flask/charm labelled (their
mods are not credited in EHP) — a target to gear toward, not a
market listing. Balanced: T15-ready benchmark hard floors
(resists 75/75/75, chaos >= 40, effective pool life+ES+mana
behind Mind over Matter >= 3,500, EHP >= 30,000 — 30-50k quite
okay plain + juiced T15 per Phương calibration — or an explicit
mechanic-exception tag with reason: leech, MoM/Archmage mana,
totem/minion screen, channel invulnerability), then DPS >= 90%
of the top among passing, max EHP, trade-off line shown. Tanky
aims toward 50,000 EHP at DPS >= 75% of passing top. None pass:
honest note + closest, bar never silently lowered. Stats show
effective pool, lowest MaximumHitTaken, recovery summary,
mechanic tags, benchmark PASS/FAIL. Mechanics verified in pinned
PoB head 868135ae (pre-1.0.0c); Eviscerate channel
invulnerability is Phương-reported and labelled as such (pinned
PoB does not model it).
