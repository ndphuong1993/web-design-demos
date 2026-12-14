// Calc service wiring. Empty endpoint = not connected yet (honest down
// state). When the Oracle calc is hosted, set endpoint to its HTTPS URL
// (https://<ip-dashed>.sslip.io) — that one value is the whole wiring.
// NO API key here, ever: this file is public. The page calls the calc's
// unauthenticated POST /public/generate route, which is CORS-restricted
// to https://ndphuong1993.github.io and rate-limited server-side.
window.POE2_CALC = { endpoint: "" };
