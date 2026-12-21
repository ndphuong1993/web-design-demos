// Calc service wiring. Endpoint = Raspberry Pi 4 calc (1 worker) exposed
// via Tailscale Funnel, deployed 2026-12-20. Cold Generate on Pi can take
// ~2 minutes; warm cache is much faster. The page shows progress and
// session recovery covers leaving/returning during a long Generate.
// NO API key here, ever: this file is public. The page calls the calc's
// unauthenticated POST /public/generate route, which is CORS-restricted
// to https://ndphuong1993.github.io and rate-limited server-side.
window.POE2_CALC = { endpoint: "https://anfred-pi.tail85199c.ts.net:10000" };

// Debug-log correlation (2026-12-22): stable random client session id
// in localStorage, sent as X-POE2-Session on calc calls so the calc's
// structured Generate log lines group one browser's runs together.
// Random only — no identity, no personal data, never an API key.
window.POE2SessionHeaders = function () {
  try {
    var k = "poe2-finder-client-id-v1";
    var id = window.localStorage.getItem(k);
    if (!id || !/^[A-Za-z0-9_-]{8,64}$/.test(id)) {
      id = (window.crypto && crypto.randomUUID)
        ? crypto.randomUUID().replace(/-/g, "")
        : "s" + Date.now().toString(36) +
          Math.random().toString(36).slice(2, 14);
      window.localStorage.setItem(k, id);
    }
    return { "X-POE2-Session": id };
  } catch (e) { return {}; }
};
window.POE2JsonHeaders = function () {
  return Object.assign({ "Content-Type": "application/json" },
                       window.POE2SessionHeaders());
};
