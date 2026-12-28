"use strict";
/* Version-scoped known PoB calculation warnings. Warning only:
   never adjust DPS/numbers. Active only for the exact affected
   PoB release in version.js; updating PoB removes it automatically.
   Evidence: PathOfBuilding-PoE2 issue #3014 — Pure Brutality's
   support_brutality_physical_damage_+%_final stat has no statMap
   in v0.27.0, so its 30% more Physical Damage is not calculated
   (drawback still applies). */
(function () {
  const WARNINGS = [{
    support: "Pure Brutality",
    pobVersion: "v0.27.0",
    issue: "https://github.com/PathOfBuildingCommunity/"
      + "PathOfBuilding-PoE2/issues/3014",
    badge: { en: "PoB v0.27.0 DPS bug",
      vi: "Lỗi DPS PoB v0.27.0" },
    text: {
      en: "PoB v0.27.0 bug: Pure Brutality's 30% more Physical "
        + "Damage is not calculated, so DPS understated. "
        + "Numbers are shown unchanged (no manual patch).",
      vi: "Lỗi PoB v0.27.0: 30% more Physical Damage của Pure "
        + "Brutality chưa được tính, nên DPS thấp hơn thực tế. "
        + "Số liệu giữ nguyên, không vá tay.",
    },
  }];
  const esc = s => String(s == null ? "" : s).replace(/[&<>\"']/g,
    c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const safeUrl = u => (typeof window !== "undefined" && window.safeUrl)
    ? window.safeUrl(u)
    : (typeof u === "string" && /^https?:\/\//i.test(u.trim()) ? u.trim() : "");
  function currentVersion() {
    return (typeof window !== "undefined" && window.POE2_VERSION
      && window.POE2_VERSION.FACTS
      && window.POE2_VERSION.FACTS.upstreamPob) || "";
  }
  function warningFor(name, version) {
    const v = version || currentVersion();
    return WARNINGS.find(w => w.support === name
      && w.pobVersion === v) || null;
  }
  function activeFor(name, version) {
    return !!warningFor(name, version);
  }
  function langOf(lang) {
    if (lang) return lang === "vi" ? "vi" : "en";
    if (typeof window !== "undefined" && window.POE2_I18N
        && window.POE2_I18N.getLang)
      return window.POE2_I18N.getLang() === "vi" ? "vi" : "en";
    try {
      return localStorage.getItem("poe2-finder-lang") === "vi"
        ? "vi" : "en";
    } catch (e) { return "en"; }
  }
  function text(name, lang, version) {
    const w = warningFor(name, version);
    return w ? w.text[langOf(lang)] : "";
  }
  function badgeHTML(name, lang, version) {
    const w = warningFor(name, version);
    if (!w) return "";
    const l = langOf(lang);
    return `<span class="support-warning-badge" role="note" `
      + `title="${esc(w.text[l])}">⚠ ${esc(w.badge[l])}</span>`;
  }
  function cardHTML(name, lang, version) {
    const w = warningFor(name, version);
    if (!w) return "";
    const l = langOf(lang);
    const issueUrl = safeUrl(w.issue);
    return `<p class="support-warning" role="note">⚠ `
      + `${esc(w.text[l])}${issueUrl ? ` <a href="${esc(issueUrl)}" `
      + `target="_blank" rel="noopener noreferrer">PoB #3014</a>` : ""}</p>`;
  }
  /* Estimated DPS if PoB fixed (Owner 2026-12-24): backend recalc
     same build with equivalent custom modifier; display only. */
  function estimateHTML(est, lang, version) {
    if (!est || !activeFor("Pure Brutality", version)) return "";
    const l = langOf(lang);
    const fmt = n => Math.round(n).toLocaleString("en-US");
    const pct = (est.estimatedPct >= 0 ? "+" : "")
      + Number(est.estimatedPct).toFixed(1) + "%";
    const label = l === "vi"
      ? "DPS ước lượng nếu PoB sửa lỗi Pure Brutality"
      : "DPS estimated if fixed (Pure Brutality)";
    const note = l === "vi"
      ? "ước lượng bằng custom modifier tương đương trong PoB, "
        + "không vá PoB, xếp hạng giữ nguyên"
      : "estimate via equivalent PoB custom modifier, PoB not "
        + "patched, ranking unchanged";
    return `<p class="support-warning support-estimate" role="note">⚠ `
      + `${esc(label)}: <b>${fmt(est.currentFullDPS)} → `
      + `${fmt(est.estimatedFullDPS)} (${esc(pct)})</b> · `
      + `${esc(note)}</p>`;
  }
  /* Picker dropdown options are rendered by app.js; annotate the
     affected option in place (idempotent, version-scoped). */
  function annotate(root) {
    if (typeof document === "undefined") return;
    const scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('button[data-v="Pure Brutality"]')
      .forEach(b => {
        if (!activeFor("Pure Brutality")) return;
        if (!b.querySelector(".support-warning-badge"))
          b.insertAdjacentHTML("beforeend",
            badgeHTML("Pure Brutality"));
        b.title = text("Pure Brutality");
      });
  }
  const api = { WARNINGS, warningFor, activeFor, text,
    badgeHTML, cardHTML, estimateHTML, annotate };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window !== "undefined") {
    window.POE2_SUPPORT_WARNINGS = api;
    if (typeof document !== "undefined") {
      let pending = false;
      const run = () => { pending = false; annotate(document); };
      new MutationObserver(() => {
        if (pending) return; pending = true;
        requestAnimationFrame(run);
      }).observe(document.documentElement,
        { childList: true, subtree: true });
      document.addEventListener("click", e => {
        if (e.target.closest
            && e.target.closest("#langToggle,#langToggleMobile"))
          setTimeout(() => {
            document.querySelectorAll(
              ".support-warning-badge,.support-warning")
              .forEach(n => n.remove());
            annotate(document);
            if (typeof renderAll === "function") renderAll();
          }, 0);
      });
    }
  }
})();
