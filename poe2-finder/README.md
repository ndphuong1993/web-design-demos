# POE2 Best Build Finder (static UI)

Static GitHub Pages build of the finder UI, deployed 2026-12-15 with icons
(Phương accepted the licence risk for this public repo).

- Pickers: 10 classes / 27 ascendancies / 568 skills / 658 supports, searchable,
  Pin/Open per placeholder, "What Generate will do" summary.
- Icons: 1,221 bundled webp images (classes 10/10, ascendancies 27/27, skills
  560/568, supports 624/658; 42 monogram fallbacks), embedded as base64 data
  modules (`icons-*.js`) because the push path is UTF-8-only. No hotlinking.
- Reference table: precomputed measured tops for all 27 ascendancies
  (2026-12-14, Floor/mapping/level 90), clearly labelled, not live output.
- Items: template items shown honestly (slice weapon + resist test set);
  pin your own item per slot by pasting item text (game Ctrl+C / PoB
  format) — pinned items replace the template piece, calculated as
  pasted, mod legality not verified. Caps: 4 KB/item, 16 KB total on
  the public route.

## Generate / calc wiring

Pages has no backend. Live Generate needs the hosted calc service
(Oracle Always Free, capacity pending). Wiring is one config change in
`config.js`: set `POE2_CALC.endpoint` to the calc HTTPS URL.

No API key is published: the page calls the calc's unauthenticated
`POST /public/generate` route, CORS-restricted to this Pages origin and
rate-limited server-side (private routes still require a token that never
appears in this repo). Until configured, Generate shows an honest
"calc service not connected yet" state — no invented numbers.

Game art © Grinding Gear Games. Unofficial non-commercial fan tool, not
affiliated with GGG. Icons via poe2db.tw.
