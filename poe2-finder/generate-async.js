"use strict";
/* Async Generate client (2026-12-20): Pi 1-worker cold Generate
   64-125s dies as one synchronous browser/Funnel request, so the
   page starts a job (202 + jobId), polls every ~3s with queue
   position + elapsed, and persists the jobId (session.js) so
   leave-and-return resumes polling the same job. Expired/unknown
   job (404 on poll) is an honest interrupted state, never invented
   numbers. Old calc without the async route (404 on start) falls
   back once to the sync POST, labelled in progress copy. */
(function () {
  const POLL_MS = 3000;
  const jsonHeaders = () => (typeof window !== "undefined" &&
    window.POE2JsonHeaders) ? window.POE2JsonHeaders()
    : { "Content-Type": "application/json" };
  const MAX_POLLS = 200; /* ~10 min ceiling, then honest timeout */
  const esc = s => (typeof window !== "undefined" && window.esc)
    ? window.esc(s)
    : String(s == null ? "" : s).replace(/[&<>"']/g,
        c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function cancelledError(msg) {
    const e = new Error(msg || "Generate cancelled");
    e.cancelled = true; e.code = "cancelled";
    return e;
  }
  function abortableSleep(ms, signal, sleepFn) {
    if (signal && signal.aborted) return Promise.reject(cancelledError());
    if (sleepFn) {
      if (!signal) return sleepFn(ms);
      return new Promise((resolve, reject) => {
        const onAbort = () => reject(cancelledError());
        signal.addEventListener("abort", onAbort, { once: true });
        Promise.resolve(sleepFn(ms)).then(
          v => { signal.removeEventListener("abort", onAbort); resolve(v); },
          err => { signal.removeEventListener("abort", onAbort); reject(err); }
        );
      });
    }
    return new Promise((resolve, reject) => {
      const tid = setTimeout(() => {
        if (signal) signal.removeEventListener("abort", onAbort);
        resolve();
      }, ms);
      const onAbort = () => {
        clearTimeout(tid);
        reject(cancelledError());
      };
      if (signal) signal.addEventListener("abort", onAbort, { once: true });
    });
  }

  function progressText(snap, startedAt, now, mode) {
    const elapsed = Math.max(0, Math.round(
      ((now || Date.now()) - (startedAt || Date.now())) / 1000));
    const state = (snap && (snap.state || snap.status)) || "queued";
    if (state === "queued")
      return `Queued on the Pi calc — position ${
        snap.queuePosition || 1} in line · ${elapsed}s elapsed. ` +
        "One Generate at a time; you can leave and come back, " +
        "this page resumes checking the same job.";
    if (state === "running")
      return mode === "market"
        ? `Market-first: pulling real listing pools slot by slot, then calculating in Path of Building on the Pi… ${elapsed}s elapsed (cold market runs can take ~3 minutes). You can leave and come back — polling resumes.`
        : `Calculating live in Path of Building on the Pi… ${elapsed}s elapsed (cold Generate can take 1–2 minutes). You can leave and come back — polling resumes.`;
    return `Generate ${state} · ${elapsed}s elapsed.`;
  }

  async function jsonOrEmpty(r) {
    try { return await r.json(); } catch (e) { return {}; }
  }

  /* hooks: {onJob(jobId), onProgress(text, snap), fetchFn, sleepFn} */
  async function pollJob(base, jobId, startedAt, hooks) {
    const fetchFn = hooks.fetchFn || fetch;
    const sleepFn = hooks.sleepFn;
    const signal = hooks.signal;
    for (let i = 0; i < MAX_POLLS; i++) {
      if (signal && signal.aborted) throw cancelledError();
      const r = await fetchFn(
        `${base}/public/generate/jobs/${encodeURIComponent(jobId)}`);
      const d = await jsonOrEmpty(r);
      if (r.status === 404) {
        const e = new Error(
          "Generate job expired or calc restarted — nothing was " +
          "calculated while you were away. Run Generate again.");
        e.expiredJob = true;
        throw e;
      }
      if (!r.ok) throw new Error(d.error || ("HTTP " + r.status));
      const state = d.state || d.status;
      if (hooks.onProgress)
        hooks.onProgress(progressText(d, startedAt, null, hooks.mode), d);
      if (state === "done") return d.result;
      if (state === "cancelled" || state === "canceled")
        throw cancelledError(d.error || "Generate cancelled");
      if (state === "error" || state === "failed")
        throw new Error(d.error || `Generate ${state}`);
      await abortableSleep(POLL_MS, signal, sleepFn);
    }
    throw new Error(
      "Generate still not finished after ~10 minutes of polling; " +
      "the job may still complete on the calc — reload to resume " +
      "checking it, or run Generate again.");
  }

  /* 429 on start (Owner UAT 2026-12-24): no job was created, so
     one auto-retry after the server retryAfter is safe and cannot
     duplicate a job. Selections/history are untouched — this only
     re-sends the same payload once. Second 429 fails honestly
     with retryAfterSeconds attached. */
  async function startGenerate(base, payload, hooks) {
    const fetchFn = hooks.fetchFn || fetch;
    const signal = hooks && hooks.signal;
    for (let attempt = 0; attempt < 2; attempt++) {
      if (signal && signal.aborted) throw cancelledError();
      const opts = {
        method: "POST",
        headers: jsonHeaders(),
        body: JSON.stringify(payload),
      };
      if (signal) opts.signal = signal;
      let r;
      try {
        r = await fetchFn(base + "/public/generate/async", opts);
      } catch (err) {
        if (signal && signal.aborted) throw cancelledError();
        throw err;
      }
      if (signal && signal.aborted) throw cancelledError();
      const d = await jsonOrEmpty(r);
      if (r.status !== 429) return { r, d };
      const wait = Math.min(75, Math.max(1,
        Number(d.retryAfterSeconds) || 15));
      if (attempt === 1) {
        const e = new Error((d.error || "rate limit exceeded") +
          ` — wait ${wait}s and press Generate again; your ` +
          "selections and history are kept.");
        e.code = d.code || "rate_limited";
        e.limit = d.limit || null;
        e.retryAfterSeconds = wait;
        throw e;
      }
      const label = d.limit === "public-generate"
        ? "Public Generate rate limit" : "Calc rate limit";
      if (hooks.sleepFn) {
        if (hooks.onProgress) hooks.onProgress(
          `${label} hit — no job started. Retrying automatically ` +
          `in ${wait}s; your selections are kept.`, null,
          { kind: "rate-limit", label, wait });
        await abortableSleep(wait * 1000, signal, hooks.sleepFn);
      } else {
        for (let s = wait; s > 0; s--) {
          if (signal && signal.aborted) throw cancelledError();
          if (hooks.onProgress) hooks.onProgress(
            `${label} hit — no job started. Retrying ` +
            `automatically in ${s}s; your selections are kept.`,
            null, { kind: "rate-limit", label, wait: s });
          await abortableSleep(1000, signal);
        }
      }
    }
  }

  async function runAsyncGenerate(endpoint, payload, hooks) {
    hooks = hooks || {};
    const fetchFn = hooks.fetchFn || fetch;
    const base = String(endpoint).replace(/\/$/, "");
    const startedAt = Date.now();
    const { r, d } = await startGenerate(base, payload, hooks);
    if (r.status === 404) {
      /* Old calc build: one labelled sync fallback attempt. */
      if (hooks.onProgress) hooks.onProgress(
        "Calc has no async Generate route yet — falling back to " +
        "one direct request (can take 1–2 minutes)…", null,
        { kind: "fallback" });
      const sr = await fetchFn(base + "/public/generate", {
        method: "POST",
        headers: jsonHeaders(),
        body: JSON.stringify(payload),
      });
      const sd = await jsonOrEmpty(sr);
      if (!sr.ok) throw new Error(sd.error || ("HTTP " + sr.status));
      return sd;
    }
    if (!r.ok) throw new Error(d.error || ("HTTP " + r.status));
    if (!d.jobId) throw new Error("calc returned no jobId");
    if (hooks.onJob) hooks.onJob(d.jobId);
    if (hooks.onProgress)
      hooks.onProgress(progressText(d, startedAt, null, payload && payload.mode), d);
    return pollJob(base, d.jobId, startedAt, Object.assign({}, hooks, { mode: payload && payload.mode }));
  }

  async function resumeAsyncGenerate(endpoint, jobId, startedAt,
                                     hooks) {
    hooks = hooks || {};
    const base = String(endpoint).replace(/\/$/, "");
    if (hooks.onProgress) hooks.onProgress(
      "Resuming your Generate job on the Pi calc…", null,
      { kind: "resume" });
    return pollJob(base, jobId, startedAt || Date.now(), hooks);
  }

  const api = { POLL_MS, progressText, runAsyncGenerate,
                resumeAsyncGenerate };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window !== "undefined") {
    window.POE2_ASYNC_GEN = api;
    /* Leave-and-return: pending marker carries the async jobId, so
       resume polling the same job, showing the same progress bar +
       Cancel with controls locked and the stale sheet wiped.
       Expired job -> honest interrupted banner (session.js). */
    async function resumeGenerateJob() {
      const pending = window.pendingGenerate && pendingGenerate();
      const cfg = window.POE2_CALC || {};
      if (!pending || !pending.jobId || !cfg.endpoint) return;
      const out = document.querySelector("#generateResult");
      const prog = window.POE2_GEN_PROGRESS;
      window.markGenerating();
      if (prog) window.POE2_GEN_PROGRESS.begin({ endpoint: cfg.endpoint,
        mode: pending.payload && pending.payload.mode,
        jobId: pending.jobId, startedAt: pending.startedAt,
        meta: { kind: "resume" } });
      try {
        const d = await window.POE2_ASYNC_GEN.resumeAsyncGenerate(
          cfg.endpoint, pending.jobId, pending.startedAt, {
            mode: pending.payload && pending.payload.mode,
            onProgress: (text, snap, meta) => {
              if (prog) window.POE2_GEN_PROGRESS.update(snap, text, meta);
              else out.innerHTML = `<p class="note" role="status">${esc(text)}</p>`;
            },
          });
        if (prog) window.POE2_GEN_PROGRESS.finish();
        window.endGenerate(d);
      } catch (e) {
        window.failGenerate(e);
        if (prog) window.POE2_GEN_PROGRESS.finish({ render: true });
        if (e && e.expiredJob) {
          out.innerHTML = "";
          window.interruptedBanner();
          return;
        }
        out.innerHTML = e && e.cancelled
          ? `<div class="downbox" role="alert"><strong>Generate cancelled.</strong>
            No result was calculated and no numbers are shown; your
            selections and pins are kept exactly as they were.</div>`
          : `<div class="downbox" role="alert"><strong>Generate failed:</strong>
          ${esc(e && e.message || e)}. No numbers shown rather than invented ones.</div>`;
      }
    }
    window.resumeGenerateJob = resumeGenerateJob;
  }
})();
