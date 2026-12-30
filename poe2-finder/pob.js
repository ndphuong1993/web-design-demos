"use strict";
/* Open in PoB + PoB code/XML export for the selected Generate row.
   Backend contracts: POST {calc}/public/pob-export
   {calcRequest, name} -> {ok, code, xml, filename, pobHead};
   POST {calc}/public/pob-open {calcRequest, name} -> export +
   server-side pob.codes upload -> {ok, code, xml, filename,
   pobCodesId, url, deepLink}. calcRequest rides each fresh
   generate row (old restored rows lack it -> export honestly
   disabled, Generate again).
   Browser-direct upload is impossible: POST api.pob.codes/pob/plain
   with Origin github.io -> 403 APP_ORIGIN_NOT_ALLOWED (verified
   2026-12-23), so the calc uploads (via its Pi proxy once AG
   extends it). Upload failure -> HTTP 502 {ok:false, error, code,
   xml, filename}: the UI copies the code and says the deep link
   is unavailable until the Pi proxy update. The upload happens
   ONLY on the Open click and is labelled third-party;
   Copy/Download never leave the page. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const safeUrl = u => (typeof window !== "undefined" && window.safeUrl)
    ? window.safeUrl(u)
    : (typeof u === "string" && /^https?:\/\//i.test(u.trim()) ? u.trim() : "");

  function parsePobCodesId(text) {
    const id = String(text == null ? "" : text).trim();
    return /^[A-Za-z0-9_-]+$/.test(id) ? id : null;
  }
  function pobCodesLinks(id) {
    return { https: "https://pob.codes/b/" + id,
             deep: "pob2://pobcodes/" + id };
  }
  function buildName(row, resp, ctx) {
    const main = (resp && resp.input && resp.input.main)
      || (ctx && ctx.main)
      || ((row && row.skillGroups || [])[0] || {}).name || "Build";
    const asc = (row && row.ascendancy)
      || (resp && resp.input && resp.input.asc) || "";
    return [main, asc].filter(Boolean).join(" ") + " (POE2 Finder)";
  }
  function jsonHeaders() {
    if (typeof window !== "undefined" && window.POE2JsonHeaders)
      return window.POE2JsonHeaders();
    return { "Content-Type": "application/json" };
  }
  function exportBody(row, name) {
    const body = { name: name || "Build" };
    if (row && row.calcRequest) body.calcRequest = row.calcRequest;
    else if (row && row.pobCode) body.pobCode = String(row.pobCode).trim();
    return body;
  }
  async function decompressPobCode(code) {
    const raw = String(code || "").trim().replace(/\s+/g, "");
    if (!raw || typeof DecompressionStream === "undefined") return "";
    const b64 = raw.replace(/-/g, "+").replace(/_/g, "/")
      + "=".repeat((4 - (raw.length % 4)) % 4);
    let bytes;
    try { bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); }
    catch (e) { return ""; }
    for (const fmt of ["deflate", "deflate-raw"]) {
      try {
        const out = new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream(fmt)));
        const txt = await out.text();
        if (txt && txt.includes("<PathOfBuilding")) return txt;
      } catch (e) { /* try next */ }
    }
    return "";
  }
  function xmlFilename(name) {
    const clean = String(name || "poe2-build").replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "");
    return (clean || "poe2-build").replace(/\.xml$/i, "") + ".xml";
  }
  async function fetchExport(opts) {
    const row = opts.row || {};
    const hasReq = !!row.calcRequest;
    const hasCode = !!(row.pobCode && String(row.pobCode).trim());
    if (!hasReq && !hasCode)
      throw new Error("Generate again or import a PoB code to enable PoB export.");
    if (hasCode && !hasReq) {
      const localXml = await decompressPobCode(row.pobCode);
      if (localXml)
        return { code: String(row.pobCode).trim(), xml: localXml,
          filename: xmlFilename(opts.name || row.characterName), pobHead: null };
    }
    if (!opts.endpoint)
      throw new Error("Calc service not connected — PoB export "
        + "unavailable, nothing was exported.");
    const fetchFn = opts.fetchFn || fetch;
    let res;
    try {
      res = await fetchFn(
        String(opts.endpoint).replace(/\/+$/, "")
          + "/public/pob-export",
        { method: "POST", headers: jsonHeaders(),
          body: JSON.stringify(exportBody(row, opts.name)) });
    } catch (e) {
      throw new Error("PoB export failed: could not reach the calc ("
        + (e && e.message || e) + ").");
    }
    let data = null;
    try { data = await res.json(); } catch (e) { /* handled below */ }
    const outCode = (data && typeof data.code === "string" && data.code) ? data.code : (hasCode ? String(row.pobCode).trim() : "");
    if (!res.ok || !data || data.ok !== true || !outCode
        || typeof data.xml !== "string" || !data.xml) {
      const why = data && (data.error || data.message);
      throw new Error("PoB export failed (HTTP " + res.status + ")"
        + (why ? ": " + why : " — calc returned no code/XML."));
    }
    return { code: outCode, xml: data.xml,
      filename: typeof data.filename === "string" && data.filename
        ? data.filename : xmlFilename(opts.name),
      pobHead: data.pobHead || null };
  }
  /* Full Open-in-PoB flow via the calc: export + server-side
     pob.codes upload -> deep link. navigate injectable for tests.
     502 (upload failed, export good): err.uploadFailed with
     err.code/err.exported so the UI copies the code instead. */
  async function openInPoB(opts) {
    const row = opts.row || {};
    const hasReq = !!row.calcRequest;
    const hasCode = !!(row.pobCode && String(row.pobCode).trim());
    if (!hasReq && !hasCode)
      throw new Error("Generate again or import a PoB code to enable PoB export.");
    if (!opts.endpoint)
      throw new Error("Calc service not connected — Open in PoB "
        + "unavailable, nothing was uploaded.");
    const fetchFn = opts.fetchFn || fetch;
    let res;
    try {
      res = await fetchFn(
        String(opts.endpoint).replace(/\/+$/, "")
          + "/public/pob-open",
        { method: "POST", headers: jsonHeaders(),
          body: JSON.stringify(exportBody(row, opts.name)) });
    } catch (e) {
      throw new Error("Open in PoB failed: could not reach the calc ("
        + (e && e.message || e) + ").");
    }
    let data = null;
    try { data = await res.json(); } catch (e) { /* handled below */ }
    const outCode = (data && typeof data.code === "string" && data.code)
      ? data.code : (hasCode ? String(row.pobCode).trim() : "");
    const exported = outCode
      ? { code: outCode, xml: (data && typeof data.xml === "string") ? data.xml : "",
          filename: (data && typeof data.filename === "string" && data.filename)
            ? data.filename : xmlFilename(opts.name || row.characterName) }
      : null;
    const id = data && data.ok === true
      ? parsePobCodesId(data.pobCodesId || data.id) : null;
    if (!res.ok || !id || !exported) {
      const why = data && (data.error || data.message);
      const err = new Error("Open in PoB failed (HTTP " + res.status + ")"
        + (why ? ": " + why : " — calc returned no pob.codes id."));
      if (exported) {
        err.code = exported.code;
        err.exported = exported;
        err.uploadFailed = res.status === 502;
      }
      throw err;
    }
    const links = pobCodesLinks(id);
    const navigate = opts.navigate || (u => { window.location.href = u; });
    navigate(links.deep);
    return { id, https: links.https, deep: links.deep,
             code: exported.code, exported };
  }

  function panelHTML(row) {
    const ready = !!(row && (row.calcRequest || row.pobCode));
    const dis = ready ? "" : " disabled";
    return `<section class="build-actions" aria-label="Open or share this build">
      <div class="ba-btns">
        <button type="button" class="generate ba-open" data-pob-open${dis}>Open in PoB</button>
        <button type="button" data-pob-copy${dis}>Copy PoB code</button>
        <button type="button" data-pob-download${dis}>Download .xml</button>
        <button type="button" data-share-copy>Copy share link</button>
      </div>
      <p class="note">Open in PoB uploads this build to pob.codes
      (third party) via the calc service when clicked, then opens
      it in Path of Building via its pob2:// link. Copy PoB code / Download .xml stay on
      this page — paste the code into PoB Import/Export, or open
      the .xml file in PoB.${ready ? ""
        : " <strong>Generate again to enable PoB export</strong> —"
          + " this restored result predates PoB export data;"
          + " the share link still works."}</p>
      <div class="ba-status" data-pob-status role="status"></div>
      <textarea class="ba-fallback" data-pob-fallback rows="4" hidden
        readonly aria-label="PoB code — copy manually"></textarea>
    </section>`;
  }

  /* Browser wiring. ctx: {getRow, getResp, getCtx, endpoint,
     fetchFn?, clipboard?, navigate?, download?} — injectable so
     screenshots/tests stub the export+upload, never real ones. */
  function wire(root, ctx) {
    if (!root) return;
    const host = root.querySelector(".build-actions");
    if (!host) return;
    const status = host.querySelector("[data-pob-status]");
    const fallback = host.querySelector("[data-pob-fallback]");
    const btns = [...host.querySelectorAll("button")];
    let cached = null, cachedFor = null;
    const setStatus = (html, bad) => {
      status.innerHTML = html;
      status.classList.toggle("ba-bad", !!bad);
    };
    const busy = on => btns.forEach(b => {
      if (on) { b.dataset.wasDisabled = b.disabled ? "1" : ""; b.disabled = true; }
      else b.disabled = b.dataset.wasDisabled === "1";
    });
    async function exported() {
      const row = ctx.getRow();
      if (cached && cachedFor === row) return cached;
      cached = await fetchExport({ endpoint: ctx.endpoint, row,
        name: buildName(row, ctx.getResp(), ctx.getCtx()),
        fetchFn: ctx.fetchFn });
      cachedFor = row;
      return cached;
    }
    async function copyText(text, okMsg) {
      const clip = ctx.clipboard
        || (typeof navigator !== "undefined" && navigator.clipboard);
      if (clip && clip.writeText) {
        try { await clip.writeText(text); setStatus(esc(okMsg)); return; }
        catch (e) { /* fall through to manual textarea */ }
      }
      fallback.hidden = false;
      fallback.value = text;
      fallback.focus(); fallback.select();
      let copied = false;
      try { copied = document.execCommand("copy"); } catch (e) {}
      setStatus(copied ? esc(okMsg)
        : "Clipboard unavailable — the text is selected below; "
          + "copy it manually (Ctrl+C).", !copied);
    }
    const run = fn => async () => {
      busy(true);
      try { await fn(); }
      catch (e) {
        setStatus(esc(e && e.message || e), true);
        if (e && e.code) { /* keep copy fallback one click away */
          cached = e.exported || cached;
          cachedFor = ctx.getRow();
        }
      } finally { busy(false); }
    };
    const openBtn = host.querySelector("[data-pob-open]");
    if (openBtn) openBtn.onclick = run(async () => {
      setStatus("Exporting from the calc and uploading to pob.codes…");
      const row = ctx.getRow();
      let opened;
      try {
        opened = await openInPoB({ endpoint: ctx.endpoint, row,
          name: buildName(row, ctx.getResp(), ctx.getCtx()),
          fetchFn: ctx.fetchFn, navigate: ctx.navigate });
      } catch (e) {
        if (e && e.uploadFailed && e.code) {
          /* Export good, upload blocked until AG extends the Pi
             proxy: copy the code, say so honestly, no deep link. */
          cached = e.exported; cachedFor = row;
          await copyText(e.code,
            "Open in PoB: deep link unavailable until Pi proxy update — code copied"
            + ". Paste it into PoB Import/Export.");
          return;
        }
        throw e;
      }
      cached = opened.exported; cachedFor = row;
      const safeHttps = safeUrl(opened.https);
      setStatus(`Uploaded to pob.codes — opening in PoB.` + (safeHttps
        ? ` If nothing happens, open <a href="${esc(safeHttps)}" target="_blank" `
          + `rel="noopener">${esc(safeHttps)}</a> or use Copy PoB code.`
        : ` Use Copy PoB code.`));
    });
    const copyBtn = host.querySelector("[data-pob-copy]");
    if (copyBtn) copyBtn.onclick = run(async () => {
      const row = ctx.getRow();
      if (row && row.pobCode && !row.calcRequest) {
        await copyText(String(row.pobCode).trim(),
          "PoB code copied — paste it into PoB Import/Export.");
        return;
      }
      setStatus("Exporting from the calc…");
      const ex = await exported();
      await copyText(ex.code,
        "PoB code copied — paste it into PoB Import/Export.");
    });
    const dlBtn = host.querySelector("[data-pob-download]");
    if (dlBtn) dlBtn.onclick = run(async () => {
      setStatus("Exporting from the calc…");
      const ex = await exported();
      const name = ex.filename.replace(/[^\w.-]+/g, "_");
      if (ctx.download) { ctx.download(name, ex.xml); }
      else {
        const url = URL.createObjectURL(
          new Blob([ex.xml], { type: "application/xml" }));
        const a = document.createElement("a");
        a.href = url; a.download = name; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      }
      setStatus("Downloaded " + esc(name) + " — open it in PoB.");
    });
    /* Share button wired by share.js (same status line). */
    host.__poe2CopyText = copyText;
    host.__poe2SetStatus = setStatus;
    host.__poe2Busy = busy;
  }

  const api = { panelHTML, wire, fetchExport,
    openInPoB, parsePobCodesId, pobCodesLinks, buildName, decompressPobCode };
  if (typeof module !== "undefined" && module.exports)
    module.exports = api;
  if (typeof window !== "undefined") window.POE2_POB = api;
})();
