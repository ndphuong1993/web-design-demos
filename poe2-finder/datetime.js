"use strict";
/* Vietnam date/time SSOT (Owner 2026-12-24): stored finder and
   result dates always render in Asia/Ho_Chi_Minh, never in the
   viewer's device timezone. Format: dd/MM/yyyy HH:mm:ss ICT. */
(function () {
  const FORMAT = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit",
    year: "numeric", hour: "2-digit", minute: "2-digit",
    second: "2-digit", hourCycle: "h23" });
  function formatVietnamDateTime(epochMs) {
    if (!Number.isFinite(epochMs) || epochMs <= 0)
      return "unknown time";
    const p = {};
    for (const part of FORMAT.formatToParts(new Date(epochMs)))
      p[part.type] = part.value;
    return `${p.day}/${p.month}/${p.year} `
      + `${p.hour}:${p.minute}:${p.second} ICT (Vietnam)`;
  }
  const api = { formatVietnamDateTime };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window !== "undefined") window.POE2_DATETIME = api;
})();
