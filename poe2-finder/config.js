// Calc service wiring. Endpoint = Raspberry Pi 4 calc (1 worker) exposed
// via Tailscale Funnel, deployed 2026-12-20. Cold Generate on Pi can take
// ~2 minutes; warm cache is much faster. The page shows progress and
// session recovery covers leaving/returning during a long Generate.
// NO API key here, ever: this file is public. The page calls the calc's
// unauthenticated POST /public/generate route, which is CORS-restricted
// to https://ndphuong1993.github.io and rate-limited server-side.
window.POE2_CALC = { endpoint: "https://anfred-pi.tail85199c.ts.net:10000" };
