"use strict";
/* Phase 5D API client for PoB Doctor, Item Checker, and Safe Market Upgrades. */
(function () {
  const POLL_MS = 2000;
  const MAX_POLLS = 300; /* ~10 min ceiling */

  function resolveEndpoint(override) {
    if (override) return String(override).replace(/\/+$/, "");
    const cfg = (typeof window !== "undefined" && window.POE2_CALC) || {};
    return cfg.endpoint ? String(cfg.endpoint).replace(/\/+$/, "") : "";
  }

  function jsonHeaders() {
    if (typeof window !== "undefined" && typeof window.POE2JsonHeaders === "function")
      return window.POE2JsonHeaders();
    return { "Content-Type": "application/json" };
  }

  function sessionHeaders() {
    if (typeof window !== "undefined" && typeof window.POE2SessionHeaders === "function")
      return window.POE2SessionHeaders();
    return {};
  }

  async function jsonOrEmpty(res) {
    try { return await res.json(); } catch (e) { return {}; }
  }

  function sleep(ms, signal) {
    if (signal && signal.aborted) return Promise.reject(new Error("Request aborted"));
    return new Promise((resolve, reject) => {
      const tid = setTimeout(() => {
        if (signal) signal.removeEventListener("abort", onAbort);
        resolve();
      }, ms);
      function onAbort() {
        clearTimeout(tid);
        reject(new Error("Request aborted"));
      }
      if (signal) signal.addEventListener("abort", onAbort, { once: true });
    });
  }

  async function pollAsyncJob(base, jobId, opts) {
    const o = opts || {};
    const fetchFn = o.fetchFn || fetch;
    const signal = o.signal;
    const startedAt = Date.now();
    let statusPath = `/public/generate/status/${encodeURIComponent(jobId)}`;
    const fallbackPath = `/public/generate/jobs/${encodeURIComponent(jobId)}`;

    for (let i = 0; i < MAX_POLLS; i++) {
      if (signal && signal.aborted) throw new Error("Request aborted");
      const reqOpts = { headers: sessionHeaders() };
      if (signal) reqOpts.signal = signal;
      let res = await fetchFn(base + statusPath, reqOpts);
      if (i === 0 && res.status === 404 && statusPath !== fallbackPath) {
        statusPath = fallbackPath;
        res = await fetchFn(base + statusPath, reqOpts);
      }
      const data = await jsonOrEmpty(res);
      if (res.status === 404)
        throw new Error("Job expired or not found on calc service.");
      if (!res.ok)
        throw new Error(data.error || data.message || `HTTP ${res.status}`);

      const state = String(data.state || data.status || "running").toLowerCase();
      const elapsedSec = Math.max(0, Math.round((Date.now() - startedAt) / 1000));
      if (typeof o.onProgress === "function") o.onProgress(data, elapsedSec);

      if (state === "done" || state === "completed" || state === "complete") {
        const result = data.result !== undefined ? data.result : data;
        if (result && result.ok === false)
          throw new Error(result.error || result.message || "Job completed with error");
        return result;
      }
      if (state === "error" || state === "failed")
        throw new Error(data.error || data.message || `Job ${state}`);
      if (state === "cancelled" || state === "canceled")
        throw new Error(data.error || "Job cancelled");

      await sleep(o.pollMs || POLL_MS, signal);
    }
    throw new Error("Timed out waiting for async job to finish.");
  }

  async function postJson(path, payload, opts) {
    const o = opts || {};
    const base = resolveEndpoint(o.endpoint);
    if (!base) throw new Error("Calc service endpoint is not configured.");
    const fetchFn = o.fetchFn || fetch;
    const reqOpts = {
      method: "POST",
      headers: jsonHeaders(),
      body: JSON.stringify(payload || {}),
    };
    if (o.signal) reqOpts.signal = o.signal;
    const res = await fetchFn(base + path, reqOpts);
    const data = await jsonOrEmpty(res);
    return { base, res, data };
  }

  async function runAsyncEndpoint(path, payload, opts) {
    const { base, res, data } = await postJson(path, payload, opts);
    if (res.status === 429) {
      const wait = Number(data.retryAfterSeconds) || 15;
      throw new Error((data.error || "Rate limit exceeded") + ` — retry in ${wait}s.`);
    }
    if (!res.ok)
      throw new Error(data.error || data.message || `HTTP ${res.status}`);
    if (data && !data.jobId && (data.summary || data.targetSlots || data.ok === true))
      return data;
    if (!data || !data.jobId)
      throw new Error("Calc service returned no jobId.");
    if (opts && typeof opts.onJob === "function") opts.onJob(data.jobId);
    if (opts && typeof opts.onProgress === "function") opts.onProgress(data, 0);
    return pollAsyncJob(base, data.jobId, opts);
  }

  function startPobAudit(payload, opts) {
    return runAsyncEndpoint("/public/pob-audit/async", payload, opts);
  }

  async function checkPobItem(payload, opts) {
    const { res, data } = await postJson("/public/check-item", payload, opts);
    if (res.status === 429) {
      const wait = Number(data.retryAfterSeconds) || 10;
      throw new Error((data.error || "Rate limit exceeded") + ` — retry in ${wait}s.`);
    }
    if (!res.ok || (data && data.ok === false))
      throw new Error((data && (data.error || data.message)) || `HTTP ${res.status}`);
    return data;
  }

  function startPobUpgrade(payload, opts) {
    return runAsyncEndpoint("/public/pob-upgrade/async", payload, opts);
  }

  async function evalPobConfig(payload, opts) {
    const body = {
      pobCode: payload && payload.pobCode,
      calcRequest: payload && payload.calcRequest,
      configPatch: (payload && payload.configPatch) || {},
    };
    if (body.pobCode == null) delete body.pobCode;
    if (body.calcRequest == null) delete body.calcRequest;
    const { res, data } = await postJson("/public/pob-config-eval", body, opts);
    if (res.status === 429) {
      const wait = Number(data.retryAfterSeconds) || 10;
      throw new Error((data.error || "Rate limit exceeded") + ` — retry in ${wait}s.`);
    }
    if (!res.ok || (data && data.ok === false))
      throw new Error((data && (data.error || data.message)) || `HTTP ${res.status}`);
    return data;
  }

  async function inspectPobBuild(payload, opts) {
    const body = {};
    if (payload && payload.pobCode) body.pobCode = String(payload.pobCode).trim();
    if (payload && payload.shareUrl) body.shareUrl = String(payload.shareUrl).trim();
    if (payload && payload.label) body.label = String(payload.label).trim();
    const { res, data } = await postJson("/public/pob-inspect", body, opts);
    if (res.status === 429) {
      const wait = Number(data.retryAfterSeconds) || 10;
      throw new Error((data.error || "Rate limit exceeded") + ` — retry in ${wait}s.`);
    }
    if (!res.ok || (data && data.ok === false))
      throw new Error((data && (data.error || data.message)) || `HTTP ${res.status}`);
    return data;
  }

  async function swapPobItem(payload, opts) {
    const body = {
      itemText: payload && payload.itemText ? String(payload.itemText) : "",
      slot: (payload && payload.slot) || "Auto-Detect",
    };
    if (payload && payload.pobCode) body.pobCode = String(payload.pobCode).trim();
    if (payload && payload.calcRequest) body.calcRequest = payload.calcRequest;
    const { res, data } = await postJson("/public/pob-swap-item", body, opts);
    if (res.status === 429) {
      const wait = Number(data.retryAfterSeconds) || 10;
      throw new Error((data.error || "Rate limit exceeded") + ` — retry in ${wait}s.`);
    }
    if (!res.ok || (data && data.ok === false))
      throw new Error((data && (data.error || data.message)) || `HTTP ${res.status}`);
    return data;
  }

  async function togglePobSkills(payload, opts) {
    const body = {
      toggles: Array.isArray(payload && payload.toggles) ? payload.toggles : [],
    };
    if (payload && payload.pobCode) body.pobCode = String(payload.pobCode).trim();
    if (payload && payload.calcRequest) body.calcRequest = payload.calcRequest;
    if (payload && payload.config != null) body.config = payload.config;
    if (payload && payload.enemyIsBoss != null) body.enemyIsBoss = payload.enemyIsBoss;
    if (payload && payload.enemyLevel != null) body.enemyLevel = payload.enemyLevel;
    if (payload && payload.customMods != null) body.customMods = payload.customMods;
    if (payload && payload.mainSkill != null) body.mainSkill = payload.mainSkill;
    const { res, data } = await postJson("/public/pob-toggle-skill", body, opts);
    if (res.status === 429) {
      const wait = Number(data.retryAfterSeconds) || 10;
      throw new Error((data.error || "Rate limit exceeded") + ` — retry in ${wait}s.`);
    }
    if (!res.ok || (data && data.ok === false))
      throw new Error((data && (data.error || data.message)) || `HTTP ${res.status}`);
    return data;
  }

  const api = {
    POLL_MS,
    resolveEndpoint,
    startPobAudit,
    checkPobItem,
    startPobUpgrade,
    evalPobConfig,
    inspectPobBuild,
    swapPobItem,
    togglePobSkills,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.POE2_API = api;
})();
