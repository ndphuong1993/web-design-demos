"use strict";
/* Generate progress bar + Cancel + control lock (Owner 2026-12-24).
   Stages: queued -> listing pools slot by slot (market-first) ->
   calculating in Path of Building. Percent is determinate ONLY when
   the backend reports a real total (done/total); otherwise the bar
   is indeterminate animated — never an invented percent. Starting
   a Generate wipes the old result sheet immediately (doll, skills,
   stats, tables, hero, tree, expandables) and disables every Finder
   control (pickers/pins/preset/budget/history/New/Generate) so the
   result matches the exact selections sent; done/error/cancel
   restores them. Leave-and-return with a pending job re-enters this
   same progress + Cancel state (generate-async.js resume).
   Pure normalize/html/cancel helpers are exported for node tests. */
(function () {
  const STRINGS = {
    en: {
      title: "Generating your build",
      starting: "Starting Generate on the Pi calc…",
      queued: "Queued on the Pi calc — one Generate at a time.",
      pool: "Pulling real listing pools slot by slot, then " +
        "calculating in Path of Building on the Pi…",
      poolGenerated: "Preparing the generated target, then " +
        "calculating in Path of Building on the Pi…",
      calc: "Calculating live in Path of Building on the Pi…",
      cancelling: "Cancelling — waiting for the calc to stop " +
        "this job…",
      stageQueued: "Queued",
      stagePool: "Listing pools (slot by slot)",
      stageCalc: "Calculating in PoB",
      elapsed: s => s + "s elapsed",
      queue: n => "Queue position " + n + " in line",
      slot: s => "Slot: " + s,
      count: (d, t) => d + " / " + t + " done",
      cancel: "Cancel Generate",
      cancellingBtn: "Cancelling…",
      cancelWait: "Cancel becomes available once the job starts.",
      cancelFailed: m => "Cancel request failed (" + m + ") — " +
        "the job may still finish; try Cancel again.",
      locked: "Finder controls are locked while Generate runs, " +
        "so the result matches these exact selections.",
      leave: "You can leave and come back — this page resumes " +
        "checking the same job, with Cancel.",
      indeterminate: "Progress amount not reported yet",
      rateLimit: (label, wait) => label + " hit — no job started. " +
        "Retrying automatically in " + wait + "s; your " +
        "selections are kept.",
      fallback: "Calc has no async Generate route yet — falling " +
        "back to one direct request (can take 1–2 minutes). " +
        "Cancel is not available for a direct request.",
      resume: "Resuming your Generate job on the Pi calc…",
    },
    vi: {
      title: "Đang tạo build",
      starting: "Đang bắt đầu Generate trên máy tính Pi…",
      queued: "Đang xếp hàng trên máy tính Pi — mỗi lần một Generate.",
      pool: "Đang kéo nhóm vật phẩm thật từng ô, rồi tính trong " +
        "Path of Building trên Pi…",
      poolGenerated: "Đang chuẩn bị mục tiêu tạo sẵn, rồi tính " +
        "trong Path of Building trên Pi…",
      calc: "Đang tính trực tiếp trong Path of Building trên Pi…",
      cancelling: "Đang huỷ — chờ máy tính dừng job này…",
      stageQueued: "Đang xếp hàng",
      stagePool: "Kéo nhóm vật phẩm (từng ô)",
      stageCalc: "Tính trong PoB",
      elapsed: s => "đã chạy " + s + "s",
      queue: n => "Vị trí hàng đợi: " + n,
      slot: s => "Ô: " + s,
      count: (d, t) => d + " / " + t + " đã xong",
      cancel: "Huỷ Generate",
      cancellingBtn: "Đang huỷ…",
      cancelWait: "Huỷ được khi job bắt đầu chạy.",
      cancelFailed: m => "Gửi yêu cầu huỷ thất bại (" + m + ") — " +
        "job có thể vẫn chạy xong; hãy thử huỷ lại.",
      locked: "Các điều khiển Finder đang khoá trong lúc " +
        "Generate để kết quả khớp đúng lựa chọn này.",
      leave: "Anh có thể rời đi rồi quay lại — trang sẽ tiếp tục " +
        "kiểm tra cùng job, vẫn huỷ được.",
      indeterminate: "Chưa có số liệu phần trăm",
      rateLimit: (label, wait) => "Chạm giới hạn tốc độ — chưa " +
        "có job nào bắt đầu. Tự thử lại sau " + wait + "s; lựa " +
        "chọn của anh được giữ nguyên.",
      fallback: "Máy tính chưa có route Generate async — chuyển " +
        "sang một request trực tiếp (có thể mất 1–2 phút). " +
        "Request trực tiếp không huỷ được.",
      resume: "Đang tiếp tục job Generate trên máy tính Pi…",
    },
  };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g,
    c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;",
           '"': "&quot;"}[c]));
  const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);
  const fin = v => (v === null || v === undefined || v === ""
    || !Number.isFinite(+v)) ? null : +v;
  const firstFin = (...vals) => {
    for (const v of vals) { const n = fin(v); if (n !== null) return n; }
    return null;
  };

  /* Backend snapshot -> view. Accepts the documented shapes and
     close aliases (state/status, stage/phase, done/evaluated,
     slot/currentSlot); anything unusable degrades to indeterminate
     rather than a guessed number. */
  function normalize(snap, ctx) {
    ctx = ctx || {};
    const s = isObj(snap) ? snap : {};
    const p = isObj(s.progress) ? s.progress : {};
    const state = String(s.state || s.status || ctx.state
      || "starting").toLowerCase();
    const stageRaw = String(s.stage || s.phase || s.currentStage
      || p.stage || p.phase || "").toLowerCase();
    let stage;
    if (state === "queued" || /queue/.test(stageRaw)) stage = "queued";
    else if (state === "cancelling" || state === "canceling")
      stage = "cancelling";
    else if (state === "done" || state === "complete"
             || state === "completed") stage = "done";
    else if (state === "cancelled" || state === "canceled")
      stage = "cancelled";
    else if (state === "error" || state === "failed") stage = "error";
    else if (/pool|slot|listing|market|fetch|trade|skeleton|assembly/.test(stageRaw))
      stage = "pool";
    else if (/calc|pob|evaluat|build|simulat|finaliz/.test(stageRaw))
      stage = "calc";
    else if (state === "running")
      stage = ctx.mode === "generated" ? "calc" : "pool";
    else stage = "starting";
    const done = firstFin(p.done, p.evaluated, p.completed,
      p.current, s.done, s.evaluated, s.completed);
    const total = firstFin(p.total, s.total);
    /* Determinate only with a real backend total + done count. */
    const percent = (total !== null && total > 0 && done !== null
      && done >= 0)
      ? Math.max(0, Math.min(100, Math.round(100 * done / total)))
      : null;
    const queuePosition = firstFin(s.queuePosition,
      s.queue_position, s.position, p.queuePosition);
    const slotRaw = s.slot || s.currentSlot || s.slotName
      || p.slot || p.currentSlot
      || (p.detail && p.detail.slot) || null;
    const now = fin(ctx.now) !== null ? +ctx.now : Date.now();
    const startedAt = fin(ctx.startedAt) !== null
      ? +ctx.startedAt : now;
    return {
      state, stage, mode: ctx.mode || null,
      queuePosition: queuePosition !== null && queuePosition > 0
        ? Math.round(queuePosition) : 0,
      slot: typeof slotRaw === "string" && slotRaw.trim()
        ? slotRaw.trim().slice(0, 80) : null,
      done: percent === null ? null : Math.min(done, total),
      total: percent === null ? null : total,
      percent,
      elapsedSec: Math.max(0, Math.round((now - startedAt) / 1000)),
    };
  }

  function detailFor(view, t, opts) {
    const meta = (opts && opts.meta) || null;
    if (meta && meta.kind === "rate-limit")
      return t.rateLimit(meta.label || "Rate limit", meta.wait);
    if (meta && meta.kind === "fallback") return t.fallback;
    if (meta && meta.kind === "resume" && view.stage === "starting")
      return t.resume;
    if (view.stage === "pool" && view.mode === "generated")
      return t.poolGenerated;
    return t[view.stage] || t.starting;
  }
  const STAGE_INDEX = { queued: 0, pool: 1, calc: 2 };

  function html(view, opts) {
    opts = opts || {};
    const t = STRINGS[opts.lang === "vi" ? "vi" : "en"];
    const det = view.percent !== null;
    const idx = view.stage === "cancelling"
      ? (STAGE_INDEX[opts.prevStage] ?? 1)
      : (STAGE_INDEX[view.stage] ?? -1);
    const stageLi = (i, label) => `<li data-gen-stage="${i}"` +
      ` class="${i < idx ? "done" : i === idx ? "current" : "todo"}"` +
      (i === idx ? ' aria-current="step"' : "") +
      `><span data-gen-stage-label="${i}">${esc(label)}</span></li>`;
    const metaBits = [];
    if (view.queuePosition > 0) metaBits.push(t.queue(view.queuePosition));
    if (view.slot) metaBits.push(t.slot(view.slot));
    if (det) metaBits.push(t.count(view.done, view.total));
    metaBits.push(t.elapsed(view.elapsedSec));
    const cancelling = !!opts.cancelling
      || view.stage === "cancelling";
    const canCancel = !!(opts.jobId
      || (opts.canCancel && opts.meta && opts.meta.kind === "rate-limit"));
    return `<section class="gen-progress" id="generateProgress"
      data-no-i18n aria-label="${esc(t.title)}">
      <div class="gen-progress-head">
        <strong data-gen-title tabindex="-1">${esc(t.title)}</strong>
        <span class="gen-progress-pct" data-gen-pct>${
          det ? view.percent + "%" : ""}</span>
      </div>
      <ol class="gen-stages">${stageLi(0, t.stageQueued)}${
        stageLi(1, t.stagePool)}${stageLi(2, t.stageCalc)}</ol>
      <div class="genbar-track${det ? "" : " genbar-indeterminate"}"
        data-gen-track role="progressbar" aria-label="${esc(t.title)}"
        aria-valuemin="0" aria-valuemax="100"${
        det ? ` aria-valuenow="${view.percent}"` : ""}
        aria-valuetext="${esc(det ? view.percent + "%"
          : t.indeterminate)}">
        <div class="genbar-fill" data-gen-fill${
          det ? ` style="width:${view.percent}%"` : ""}></div>
      </div>
      <p class="gen-progress-detail" data-gen-detail role="status">${
        esc(detailFor(view, t, opts))}</p>
      <p class="gen-progress-meta" data-gen-meta>${
        esc(metaBits.join(" · "))}</p>
      ${opts.cancelError ? `<p class="gen-progress-error"
        data-gen-cancel-error role="alert">${
        esc(t.cancelFailed(opts.cancelError))}</p>` : ""}
      <div class="gen-progress-actions">
        <button type="button" id="generateCancel"${
          (!canCancel || cancelling) ? " disabled" : ""}>${
          esc(cancelling ? t.cancellingBtn : t.cancel)}</button>
        ${!canCancel ? `<span class="note" data-gen-cancel-wait>${
          esc(t.cancelWait)}</span>` : ""}
      </div>
      <p class="note" data-gen-locked>${esc(t.locked)}</p>
      <p class="note" data-gen-leave>${esc(t.leave)}</p>
    </section>`;
  }

  async function cancelGenerate(endpoint, jobId, fetchFn) {
    const base = String(endpoint || "").replace(/\/$/, "");
    const doFetch = fetchFn || fetch;
    const headers = (typeof window !== "undefined"
      && window.POE2JsonHeaders) ? window.POE2JsonHeaders()
      : { "Content-Type": "application/json" };
    const r = await doFetch(base + "/public/generate/jobs/"
      + encodeURIComponent(jobId) + "/cancel",
      { method: "POST", headers, body: "{}" });
    let d = {};
    try { d = await r.json(); } catch (e) { /* empty body ok */ }
    if (!r.ok) throw new Error(d.error || ("HTTP " + r.status));
    return d;
  }

  const api = { STRINGS, normalize, html, cancelGenerate };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window === "undefined" || typeof document === "undefined")
    return;

  /* ---- Browser controller ---- */
  /* Every Finder control family: pickers/pins/preset/budget/source
     (#view-finder), history + New (sidebar, mobile bar/sheet,
     in-finder details), Generate itself, result pin tools, sort,
     portal import. View nav, theme and language stay usable. */
  const DISABLE_SELECTORS = [
    "#view-finder", "#newFinder", "#finderHistory",
    "#newFinderMobile", "#historyMobileList", "#newFinderBar",
    "#historyBarBtn", "#newFinderSheet", "#historySheetList",
    "#presetCards", "#marketControls", "#placeholders", "#generate",
    "#itemcard", "#skillGroups", "#doll", "#weaponSets",
    "#resultHero", "#resultExpandables", "#treePanel", "#stats",
    "#reference", "[data-portal-import]", ".portal-import",
  ];
  const WIPE_SELECTORS = [
    "#generateResult", "#resultHero", "#doll", "#itemcard",
    "#stats", "#skillGroups", "#treePanel", "#resultExpandables",
    "#weaponSets", "#sessionBanner",
  ];
  let active = false, jobId = null, endpoint = null, mode = null;
  let startedAt = 0, lastSnap = null, lastMeta = null;
  let cancelling = false, cancelError = null, prevStage = null;
  let timer = null, observer = null, onCancel = null;
  const disabledByUs = new Set();

  const lang = () => (window.POE2_I18N
    && window.POE2_I18N.getLang() === "vi") ? "vi" : "en";
  const view = () => normalize(lastSnap,
    { startedAt, mode, now: Date.now() });

  function wipeResult() {
    if (typeof state !== "undefined") {
      state.selectedRow = null; state.resultResp = null;
      state.resultRestoredAt = null; state.topItems = null;
      state.emptySlots = null; state.topJewels = null;
      state.topSpirit = null; state.topGroups = null;
      state.topGearSet = null; state.topSkillDPS = null;
      state.synergyRows = null; state.tradePrices = null;
      state.tradeRowKey = null; state.closest = null;
      state.search = null;
    }
    for (const sel of WIPE_SELECTORS) {
      const el = document.querySelector(sel);
      if (el) el.innerHTML = "";
    }
    document.querySelectorAll(".honesty-details[open]")
      .forEach(d => d.removeAttribute("open"));
  }

  function sweepDisabled() {
    if (!active) return;
    for (const sel of DISABLE_SELECTORS) {
      document.querySelectorAll(sel).forEach(root => {
        const els = [root].concat(Array.from(root.querySelectorAll
          ? root.querySelectorAll(
              "button,input,select,textarea,summary") : []));
        for (const el of els) {
          if (el.id === "generateCancel"
              || el.id === "historySheetClose") continue;
          if ("disabled" in el && !el.disabled) {
            el.disabled = true;
            disabledByUs.add(el);
          }
          if (el.tagName === "SUMMARY")
            el.setAttribute("aria-disabled", "true");
        }
      });
    }
  }
  function setControlsDisabled(on) {
    if (on) { sweepDisabled(); return; }
    disabledByUs.forEach(el => {
      if (el.isConnected && "disabled" in el) el.disabled = false;
      if (el.tagName === "SUMMARY")
        el.removeAttribute("aria-disabled");
    });
    disabledByUs.clear();
  }

  function setText(el, text) {
    if (el && el.textContent !== text) el.textContent = text;
  }
  /* Paint in place after the first render so the Cancel button
     (and its focus) is never destroyed by the 1s elapsed tick. */
  function paint() {
    const host = document.querySelector("#generateResult");
    if (!host) return;
    const v = view();
    if (v.stage !== "cancelling" && v.stage !== "starting")
      prevStage = v.stage;
    const opts = { lang: lang(), jobId, cancelling,
      cancelError, meta: lastMeta, prevStage, canCancel: !!onCancel };
    if (!host.querySelector("#generateProgress")) {
      host.innerHTML = html(v, opts);
      const btn = host.querySelector("#generateCancel");
      if (btn) btn.onclick = cancelCurrent;
      return;
    }
    const t = STRINGS[opts.lang];
    const q = s => host.querySelector(s);
    setText(q("[data-gen-title]"), t.title);
    const det = v.percent !== null;
    setText(q("[data-gen-pct]"), det ? v.percent + "%" : "");
    const idx = v.stage === "cancelling"
      ? (STAGE_INDEX[prevStage] ?? 1)
      : (STAGE_INDEX[v.stage] ?? -1);
    [t.stageQueued, t.stagePool, t.stageCalc].forEach((label, i) => {
      setText(q(`[data-gen-stage-label="${i}"]`), label);
      const li = q(`[data-gen-stage="${i}"]`);
      if (li) {
        li.className = i < idx ? "done" : i === idx ? "current" : "todo";
        if (i === idx) li.setAttribute("aria-current", "step");
        else li.removeAttribute("aria-current");
      }
    });
    const track = q("[data-gen-track]"), fill = q("[data-gen-fill]");
    if (track && fill) {
      track.classList.toggle("genbar-indeterminate", !det);
      track.setAttribute("aria-label", t.title);
      if (det) {
        track.setAttribute("aria-valuenow", String(v.percent));
        track.setAttribute("aria-valuetext", v.percent + "%");
        fill.style.width = v.percent + "%";
      } else {
        track.removeAttribute("aria-valuenow");
        track.setAttribute("aria-valuetext", t.indeterminate);
        fill.style.width = "";
      }
    }
    setText(q("[data-gen-detail]"), detailFor(v, t, opts));
    const bits = [];
    if (v.queuePosition > 0) bits.push(t.queue(v.queuePosition));
    if (v.slot) bits.push(t.slot(v.slot));
    if (det) bits.push(t.count(v.done, v.total));
    bits.push(t.elapsed(v.elapsedSec));
    setText(q("[data-gen-meta]"), bits.join(" · "));
    let err = q("[data-gen-cancel-error]");
    if (cancelError && !err) {
      err = document.createElement("p");
      err.className = "gen-progress-error";
      err.setAttribute("data-gen-cancel-error", "");
      err.setAttribute("role", "alert");
      const actions = q(".gen-progress-actions");
      if (actions) actions.before(err);
    }
    if (err) {
      if (cancelError) setText(err, t.cancelFailed(cancelError));
      else err.remove();
    }
    const canCancel = !!(jobId
      || (onCancel && lastMeta && lastMeta.kind === "rate-limit"));
    const btn = q("#generateCancel");
    if (btn) {
      const isCancelling = cancelling || v.stage === "cancelling";
      btn.disabled = !canCancel || isCancelling;
      setText(btn, isCancelling ? t.cancellingBtn : t.cancel);
      btn.onclick = cancelCurrent;
    }
    const wait = q("[data-gen-cancel-wait]");
    if (wait) {
      if (canCancel) wait.remove();
      else setText(wait, t.cancelWait);
    }
    setText(q("[data-gen-locked]"), t.locked);
    setText(q("[data-gen-leave]"), t.leave);
    const section = q("#generateProgress");
    if (section) section.setAttribute("aria-label", t.title);
  }

  function begin(opts) {
    opts = opts || {};
    endpoint = opts.endpoint || endpoint
      || (window.POE2_CALC || {}).endpoint || null;
    mode = opts.mode || mode || null;
    jobId = opts.jobId || null;
    startedAt = Number.isFinite(opts.startedAt)
      ? opts.startedAt : Date.now();
    lastSnap = opts.snap || null;
    lastMeta = opts.meta || null;
    onCancel = typeof opts.onCancel === "function" ? opts.onCancel : null;
    cancelling = false; cancelError = null; prevStage = null;
    active = true;
    wipeResult();
    document.body.classList.add("generating");
    setControlsDisabled(true);
    paint();
    if (window.POE2_SHELL) window.POE2_SHELL.showView("result");
    const title = document.querySelector("[data-gen-title]");
    if (title && opts.focus !== false) {
      try { title.focus({ preventScroll: true }); } catch (e) {}
    }
    if (timer) clearInterval(timer);
    timer = setInterval(() => { paint(); sweepDisabled(); }, 1000);
    if (observer) observer.disconnect();
    observer = new MutationObserver(() => sweepDisabled());
    observer.observe(document.body, { childList: true, subtree: true });
  }
  function update(snap, text, meta) {
    if (!active) return;
    if (snap) { lastSnap = snap; if (!meta) lastMeta = null; }
    if (meta) lastMeta = meta;
    paint();
    sweepDisabled();
  }
  function setJob(id) {
    jobId = id || jobId;
    if (active) paint();
  }
  function finish(opts) {
    if (active) {
      active = false;
      if (timer) { clearInterval(timer); timer = null; }
      if (observer) { observer.disconnect(); observer = null; }
      document.body.classList.remove("generating");
      setControlsDisabled(false);
      jobId = null; cancelling = false; cancelError = null;
      lastSnap = null; lastMeta = null; onCancel = null;
    }
    if (opts && opts.render && typeof renderAll === "function")
      renderAll();
  }
  async function cancelCurrent() {
    if (!active || cancelling) return;
    if (!jobId) {
      if (onCancel && lastMeta && lastMeta.kind === "rate-limit") {
        cancelling = true; cancelError = null;
        paint();
        try { onCancel(); } catch (e) { /* caller handles abort */ }
      }
      return;
    }
    cancelling = true; cancelError = null;
    paint();
    try {
      const d = await cancelGenerate(endpoint, jobId);
      if (d && (d.state || d.status))
        lastSnap = Object.assign({}, lastSnap, d);
      paint(); /* poll loop delivers the terminal cancelled state */
    } catch (e) {
      cancelling = false;
      cancelError = e && e.message ? e.message : String(e);
      paint();
    }
  }

  window.POE2_GEN_PROGRESS = Object.assign({}, api, {
    begin, update, setJob, finish, cancelCurrent, wipeResult,
    setControlsDisabled, isActive: () => active,
  });
})();
