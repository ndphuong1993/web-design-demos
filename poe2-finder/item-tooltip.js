/* Game-style item tooltip: hover/focus/tap a doll slot and the
   full item card floats beside it (poe.ninja / in-game layout),
   viewport-clamped. Click still selects the detail card below. */
(function () {
  "use strict";
  let tip = null, current = null, currentSlot = null, pinned = false;
  let liveRoot = null, liveEntries = null;
  function findSlotButton(root, slot) {
    if (!root || !slot) return null;
    const btns = root.querySelectorAll("[data-slot]");
    for (let i = 0; i < btns.length; i++)
      if (btns[i].dataset && btns[i].dataset.slot === slot) return btns[i];
    return null;
  }
  function ensure() {
    if (tip) return tip;
    tip = document.createElement("div");
    tip.id = "itemTooltip";
    tip.className = "item-tooltip";
    tip.setAttribute("role", "tooltip"); /* role="tooltip" */
    tip.hidden = true;
    tip.innerHTML = `<button type="button" class="item-tooltip-close"
      aria-label="Close item tooltip">×</button><div class="item-tooltip-body"></div>`;
    document.body.appendChild(tip);
    tip.querySelector(".item-tooltip-close").onclick = e => {
      e.stopPropagation(); hide(true);
    };
    tip.addEventListener("mouseenter", () => { pinned = true; });
    tip.addEventListener("mouseleave", () => { pinned = false; hide(); });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape") hide(true);
    });
    document.addEventListener("pointerdown", e => {
      if (!tip.hidden && !tip.contains(e.target)
          && !(current && current.contains(e.target))) hide(true);
    }, true);
    window.addEventListener("resize", () => {
      if (current && !tip.hidden) {
        if (!current.isConnected) hide(true);
        else place(current);
      }
    });
    window.addEventListener("scroll", () => {
      if (current && !tip.hidden) {
        if (!current.isConnected) hide(true);
        else place(current);
      }
    }, true);
    return tip;
  }
  function place(anchor) {
    if (!anchor || !anchor.isConnected) { hide(true); return; }
    const r = anchor.getBoundingClientRect();
    const w = Math.min(430, window.innerWidth * 0.94);
    tip.style.width = w + "px";
    tip.hidden = false;
    const h = Math.min(tip.scrollHeight, window.innerHeight * 0.88);
    let x = r.right + 12;
    if (x + w > window.innerWidth - 8) x = r.left - w - 12;
    if (x < 8) x = Math.max(8, (window.innerWidth - w) / 2);
    let y = r.top + r.height / 2 - h / 2;
    y = Math.max(8, Math.min(y, window.innerHeight - h - 8));
    tip.style.left = x + "px";
    tip.style.top = y + "px";
    tip.style.maxHeight = (window.innerHeight * 0.88) + "px";
  }
  function show(anchor, html) {
    if (!anchor || !anchor.isConnected) { hide(true); return; }
    ensure();
    current = anchor;
    currentSlot = anchor.dataset ? (anchor.dataset.slot || null) : null;
    tip.querySelector(".item-tooltip-body").innerHTML = html;
    if (typeof window !== "undefined" && window.POE2_ICON_LOADER)
      window.POE2_ICON_LOADER.hydrate(tip);
    anchor.setAttribute("aria-describedby", "itemTooltip");
    place(anchor);
  }
  function hide(force) {
    if (!tip || (pinned && !force)) return;
    tip.hidden = true;
    if (current) current.removeAttribute("aria-describedby");
    current = null; currentSlot = null; pinned = false;
  }
  /* entries: Map key -> {slotName, html} ; root: doll element */
  function wire(root, entries) {
    if (!root) return;
    liveRoot = root; liveEntries = entries;
    if (pinned && currentSlot) {
      const nextBtn = findSlotButton(root, currentSlot);
      const nextEntry = entries && entries.get(currentSlot);
      if (nextBtn && nextBtn.isConnected && nextEntry && nextEntry.html) {
        ensure();
        current = nextBtn;
        nextBtn.setAttribute("aria-describedby", "itemTooltip");
        tip.querySelector(".item-tooltip-body").innerHTML = nextEntry.html;
        if (typeof window !== "undefined" && window.POE2_ICON_LOADER)
          window.POE2_ICON_LOADER.hydrate(tip);
        place(nextBtn);
        if (typeof requestAnimationFrame === "function")
          requestAnimationFrame(() => {
            if (current === nextBtn && nextBtn.isConnected && tip && !tip.hidden)
              place(nextBtn);
          });
      } else {
        hide(true);
      }
    } else if (current && !current.isConnected) {
      hide(true);
    }
    root.querySelectorAll("[data-slot]").forEach(b => {
      const e = entries.get(b.dataset.slot);
      if (!e) return;
      b.addEventListener("mouseenter", () => show(b, e.html));
      b.addEventListener("mouseleave", () => hide());
      b.addEventListener("focus", () => show(b, e.html));
      b.addEventListener("blur", () => hide());
      b.addEventListener("click", () => {
        /* tap/click: rebind if renderDoll detached b before this listener ran */
        const slot = b.dataset.slot;
        const target = b.isConnected ? b : findSlotButton(liveRoot, slot);
        const liveEntry = (liveEntries && liveEntries.get(slot)) || e;
        if (currentSlot === slot && tip && !tip.hidden && pinned) { hide(true); return; }
        if (!target || !target.isConnected || !liveEntry) { hide(true); return; }
        pinned = true; show(target, liveEntry.html);
      });
    });
  }
  const api = { wire, show, hide };
  if (typeof window !== "undefined") window.POE2_ITEM_TOOLTIP = api;
  if (typeof module !== "undefined") module.exports = api;
})();
