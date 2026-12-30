/* 6-Stage Workbench Shell: one single-focus stage at a time. Selection != execution. */
(function () {
  "use strict";
  var TABS = ["overview", "finder", "tree", "skills", "lab", "portal"];
  var current = "finder";

  function normalize(name) {
    if (name === "result") return "overview";
    return TABS.indexOf(name) >= 0 ? name : "finder";
  }

  function showView(name, focus) {
    name = normalize(name);
    current = name;
    var showResult = name === "overview" || name === "tree" || name === "skills";
    var views = {
      finder: name === "finder",
      result: showResult,
      lab: name === "lab",
      portal: name === "portal",
    };
    Object.keys(views).forEach(function (v) {
      var el = document.getElementById("view-" + v);
      if (el) el.hidden = !views[v];
    });
    document.querySelectorAll("[data-wb-subpane]").forEach(function (sp) {
      sp.hidden = sp.dataset.wbSubpane !== name;
    });
    document.querySelectorAll("[data-wb-tab]").forEach(function (b) {
      var on = b.dataset.wbTab === name;
      b.setAttribute("aria-selected", on ? "true" : "false");
      if (on) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    document.querySelectorAll("[data-view-btn]").forEach(function (b) {
      var match = normalize(b.dataset.viewBtn) === name;
      if (match) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    document.querySelectorAll("[data-workspace-tab]").forEach(function (b) {
      var active = b.dataset.workspaceTab === "lab" ? name === "lab" : name !== "lab";
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });
    try {
      if (location.hash.indexOf("#s=") !== 0) history.replaceState(null, "", "#" + name);
    } catch (e) {}
    if (focus) {
      var stage = document.getElementById("wbCenterStage");
      if (stage) stage.scrollTop = 0;
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    try {
      document.dispatchEvent(new CustomEvent("poe2:tab-change", { detail: { tab: name } }));
    } catch (e) {}
    if (window.POE2_I18N) window.POE2_I18N.apply();
  }

  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    var wb = t.closest("[data-wb-tab]");
    if (wb) { showView(wb.dataset.wbTab, true); return; }
    var wt = t.closest("[data-workspace-tab]");
    if (wt) {
      var tgt = wt.dataset.workspaceTab;
      showView(tgt === "lab" ? "lab" : (current === "lab" ? "finder" : current), true);
      return;
    }
    var b = t.closest("[data-view-btn]");
    if (b) { showView(b.dataset.viewBtn, true); return; }
    if (t.closest("#generate")) {
      setTimeout(function () {
        var blockers = document.getElementById("blockers");
        if (!blockers || !blockers.textContent.trim()) showView("overview", true);
      }, 60);
      return;
    }
    if (t.closest("[data-portal-import],.portal-import") || t.closest("#refTable tbody tr")) {
      setTimeout(function () { showView("finder", true); }, 60);
    }
  });

  window.POE2_SHELL = { showView: showView, getView: function () { return current; } };

  document.addEventListener("DOMContentLoaded", function () {
    var h = location.hash.replace("#", "");
    if (document.getElementById("generateProgress") || h.indexOf("s=") === 0) showView("overview");
    else if (h === "result" || TABS.indexOf(h) >= 0) showView(h);
    else showView("finder");
    setTimeout(function () {
      var hero = document.getElementById("resultHero");
      var banner = document.getElementById("sessionBanner");
      if (document.getElementById("generateProgress")) showView("overview");
      else if (current === "finder" && hero && hero.textContent.trim()
               && banner && /restor|shared|khôi phục/i.test(banner.textContent))
        showView("overview");
    }, 900);
  });
})();
