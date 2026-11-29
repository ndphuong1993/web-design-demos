(() => {
  'use strict';

  const PRODUCTS = {
    'double-breasted-wool-coat': {
      id: 'double-breasted-wool-coat',
      title: 'Double-Breasted Wool Coat',
      cat: 'Thời trang',
      route: 'Âu',
      image: 'assets/hero-editorial.jpg',
      objectPosition: '50% 20%',
      desc: 'Áo khoác dạ hai hàng khuy chất liệu dạ ép lông cừu, giữ phom đứng và đường ve áo thanh thoát.',
      highlights: [
        'Mua trực tiếp từ store chính hãng tại Pháp và Ý',
        'Kiểm tra hóa đơn gốc và túi bọc bảo quản trước khi gửi bay',
        'Hỗ trợ tư vấn quy đổi bảng size châu Âu theo số đo thực tế'
      ],
      variants: ['S', 'M', 'L']
    },
    'travertine-cashmere-set': {
      id: 'travertine-cashmere-set',
      title: 'Travertine Cashmere Set',
      cat: 'Thời trang',
      route: 'Hàn',
      image: 'assets/cat-apparel.jpg',
      objectPosition: '50% 50%',
      desc: 'Bộ áo khoác tông màu lạc đà và blazer đen tối giản từ các nhà mốt thiết kế tại Seoul.',
      highlights: [
        'Chất liệu len pha cashmere mềm nhẹ, giữ ấm tốt',
        'Đầy đủ tag hãng, khuy dự phòng và móc treo nguyên bản',
        'Gom chuyến hàng tuần từ kho Hàn Quốc về Việt Nam'
      ],
      variants: ['S', 'M', 'L']
    },
    'suede-runner-ankle-boot': {
      id: 'suede-runner-ankle-boot',
      title: 'Suede Runner & Ankle Boot',
      cat: 'Giày dép',
      route: 'Mỹ',
      image: 'assets/cat-footwear.jpg',
      objectPosition: '50% 60%',
      desc: 'Giày thể thao da lộn màu đá tự nhiên kết hợp bốt da cổ thấp cho nhịp di chuyển hằng ngày.',
      highlights: [
        'Kiểm kỹ mũi giày, đường keo và độ cân xứng trước khi đóng kiện',
        'Giữ nguyên hộp hãng, giấy lót và dây thay thế nếu có',
        'Tư vấn chọn size US sang EU/cm chính xác'
      ],
      variants: ['38', '39', '40', '41', '42']
    },
    'sculpted-leather-loafer': {
      id: 'sculpted-leather-loafer',
      title: 'Sculpted Leather Loafer',
      cat: 'Giày dép',
      route: 'Âu',
      image: 'assets/cat-loafer.jpg',
      objectPosition: '50% 55%',
      desc: 'Giày lười da bê thuộc thảo mộc với phần mũi bo gọn và đế da khâu chắc chắn.',
      highlights: [
        'Đặt chính hãng tuyến châu Âu kèm túi vải bảo quản',
        'Đóng gói hai lớp tránh móp gót trong quá trình vận chuyển',
        'Báo giá trọn gói theo tỷ giá ngày đặt hàng'
      ],
      variants: ['38', '39', '40', '41', '42']
    },
    'botanical-daily-complex': {
      id: 'botanical-daily-complex',
      title: 'Botanical Daily Complex',
      cat: 'Thực phẩm chức năng',
      route: 'Nhật',
      image: 'assets/cat-wellness.jpg',
      objectPosition: '50% 50%',
      desc: 'Viên uống bổ sung chiết xuất thảo mộc nội địa Nhật, đựng trong lọ thủy tinh hổ phách chắn sáng.',
      highlights: [
        'Mua tại hệ thống nhà thuốc chuẩn nội địa Nhật Bản',
        'Đối chiếu rõ ngày sản xuất, hạn dùng và tem niêm phong',
        'Bọc chống sốc riêng cho từng lọ thủy tinh'
      ],
      variants: ['Hộp tiêu chuẩn', 'Set 2 lọ']
    },
    'liposomal-vitamin-reserve': {
      id: 'liposomal-vitamin-reserve',
      title: 'Liposomal Vitamin Reserve',
      cat: 'Thực phẩm chức năng',
      route: 'Mỹ',
      image: 'assets/cat-wellness-jp.jpg',
      objectPosition: '50% 50%',
      desc: 'Dòng vitamin hấp thu cao đặt trực tiếp từ nhà phân phối chính thức tại Mỹ.',
      highlights: [
        'Chụp ảnh xác nhận batch code và hạn sử dụng thực tế',
        'Vận chuyển hàng không khép kín hạn chế biến động nhiệt độ',
        'Chốt chuyến cố định mỗi tuần từ Mỹ về Việt Nam'
      ],
      variants: ['Hộp tiêu chuẩn', 'Set 2 lọ']
    },
    'kuro-stoneware-tea-set': {
      id: 'kuro-stoneware-tea-set',
      title: 'Kuro Stoneware Tea Set',
      cat: 'Đồ gia dụng',
      route: 'Nhật',
      image: 'assets/cat-objects.jpg',
      objectPosition: '50% 50%',
      desc: 'Bộ ấm trà gốm men mờ thủ công Kyoto đi kèm ly thủy tinh gân tinh giản.',
      highlights: [
        'Chèn xốp định hình và bọc bọt khí nhiều lớp chống va đập',
        'Kiểm tra bề mặt men và nắp ấm trước khi xuất kho Nhật',
        'Phù hợp bày trí phòng khách hoặc làm quà tặng tân gia'
      ],
      variants: ['Tiêu chuẩn', 'Gói quà']
    },
    'gallery-gift-curation': {
      id: 'gallery-gift-curation',
      title: 'Gallery Gift Curation',
      cat: 'Đồ gia dụng',
      route: 'Âu',
      image: 'assets/editorial-campaign.jpg',
      objectPosition: '86% 74%',
      desc: 'Bộ quà tặng tuyển chọn gồm cốc gốm thủ công và phụ kiện bàn làm việc từ studio châu Âu.',
      highlights: [
        'Hộp cứng cao cấp giữ nguyên nếp gấp và ruy băng của hãng',
        'Có thể kèm thiệp ghi chú theo yêu cầu người gửi',
        'Gom đơn theo đợt hàng tuần từ tuyến châu Âu'
      ],
      variants: ['Tiêu chuẩn', 'Gói quà']
    }
  };

  const HERO_CHAPTERS = {
    apparel: {
      index: '01 / 04',
      caption: 'Paris, Milan',
      src: 'assets/hero-editorial.jpg',
      pos: '50% 14%',
      alt: 'Áo khoác dạ dáng dài màu than trong lookbook Atelier Order'
    },
    footwear: {
      index: '02 / 04',
      caption: 'New York, London',
      src: 'assets/cat-footwear.jpg',
      pos: '50% 58%',
      alt: 'Giày da lộn màu đá và bốt cổ thấp trên nền bê tông'
    },
    wellness: {
      index: '03 / 04',
      caption: 'Tokyo, Los Angeles',
      src: 'assets/cat-wellness.jpg',
      pos: '50% 52%',
      alt: 'Lọ thủy tinh hổ phách và bình gốm mờ dòng chăm sóc sức khỏe'
    },
    objects: {
      index: '04 / 04',
      caption: 'Kyoto, Copenhagen',
      src: 'assets/cat-objects.jpg',
      pos: '50% 48%',
      alt: 'Ấm trà gốm đen mờ, đèn bàn và ly thủy tinh gân'
    }
  };

  const STORAGE_KEY = 'atelier_order_bag_v1';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let bag = loadBag();
  let activeCat = 'all';
  let activeRoute = 'all';
  let activeHeroKey = 'apparel';
  let qvState = { productId: null, variant: '' };
  let lastFocusedEl = null;

  function loadBag() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveBag() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bag));
    } catch {
      /* ignore storage restriction */
    }
  }

  /* 1. Hero Lookbook Curtain Switcher */
  const chapterBtns = Array.from(document.querySelectorAll('.chapter-btn'));
  const heroImgBase = document.getElementById('hero-img-base');
  const heroImgCurtain = document.getElementById('hero-img-curtain');
  const heroCaption = document.getElementById('hero-caption');
  const heroIndex = document.getElementById('hero-index');

  function selectHeroChapter(key) {
    if (!HERO_CHAPTERS[key] || key === activeHeroKey) return;
    activeHeroKey = key;
    const chapter = HERO_CHAPTERS[key];

    chapterBtns.forEach((btn) => {
      const match = btn.dataset.chapter === key;
      btn.classList.toggle('is-active', match);
      btn.setAttribute('aria-pressed', match ? 'true' : 'false');
    });

    if (heroCaption) heroCaption.textContent = chapter.caption;
    if (heroIndex) heroIndex.textContent = chapter.index;

    if (!heroImgBase || !heroImgCurtain) return;

    if (prefersReducedMotion) {
      heroImgBase.src = chapter.src;
      heroImgBase.alt = chapter.alt;
      heroImgBase.style.objectPosition = chapter.pos;
      return;
    }

    heroImgCurtain.classList.remove('is-revealing');
    heroImgCurtain.src = chapter.src;
    heroImgCurtain.style.objectPosition = chapter.pos;
    void heroImgCurtain.offsetWidth;
    heroImgCurtain.classList.add('is-revealing');

    const finalize = () => {
      if (activeHeroKey !== key) return;
      heroImgBase.src = chapter.src;
      heroImgBase.alt = chapter.alt;
      heroImgBase.style.objectPosition = chapter.pos;
      heroImgCurtain.classList.remove('is-revealing');
    };

    heroImgCurtain.addEventListener('animationend', finalize, { once: true });
  }

  /* 1b. Route Marquee Pause/Resume Toggle */
  const marqueeBand = document.getElementById('marquee-band');
  const marqueeToggle = document.getElementById('marquee-toggle');
  if (marqueeBand && marqueeToggle) {
    marqueeToggle.addEventListener('click', () => {
      const paused = marqueeBand.classList.toggle('is-paused');
      marqueeToggle.setAttribute('aria-pressed', paused ? 'true' : 'false');
      marqueeToggle.textContent = paused ? 'Chạy' : 'Tạm dừng';
    });
  }

  /* 1c. Mobile Menu Drawer */
  const menuToggle = document.getElementById('menu-toggle');
  const siteNav = document.getElementById('site-nav');

  function closeMobileNav() {
    if (!siteNav || !menuToggle) return;
    siteNav.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }

  if (menuToggle && siteNav) {
    menuToggle.addEventListener('click', () => {
      const open = siteNav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    siteNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMobileNav);
    });
    document.addEventListener('click', (e) => {
      if (!siteNav.classList.contains('is-open')) return;
      if (!siteNav.contains(e.target) && !menuToggle.contains(e.target)) {
        closeMobileNav();
      }
    });
  }

  /* 1d. Touch Swipe on Hero Frame */
  const heroFrame = document.querySelector('.hero-frame');
  const chapterKeys = Object.keys(HERO_CHAPTERS);
  if (heroFrame) {
    let touchStartX = 0;
    let touchStartY = 0;
    heroFrame.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      },
      { passive: true }
    );
    heroFrame.addEventListener(
      'touchend',
      (e) => {
        if (!e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
        const currentIdx = chapterKeys.indexOf(activeHeroKey);
        const step = dx < 0 ? 1 : -1;
        const nextKey = chapterKeys[(currentIdx + step + chapterKeys.length) % chapterKeys.length];
        selectHeroChapter(nextKey);
      },
      { passive: true }
    );
  }

  chapterBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => selectHeroChapter(btn.dataset.chapter));
    btn.addEventListener('keydown', (e) => {
      let nextIdx = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % chapterBtns.length;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + chapterBtns.length) % chapterBtns.length;
      if (nextIdx >= 0) {
        e.preventDefault();
        chapterBtns[nextIdx].focus();
        selectHeroChapter(chapterBtns[nextIdx].dataset.chapter);
      }
    });
  });

  /* 2. Scroll Reveal */
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-revealed'));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    revealEls.forEach((el) => observer.observe(el));
  }

  /* 3. Catalogue Filtering */
  const catBtns = Array.from(document.querySelectorAll('[data-filter-cat]'));
  const routeBtns = Array.from(document.querySelectorAll('[data-filter-route]'));
  const catalogueGrid = document.getElementById('catalogue-grid');
  const catalogueItems = Array.from(document.querySelectorAll('.catalogue-item'));
  const catalogueEmpty = document.getElementById('catalogue-empty');

  function applyCatalogueFilters() {
    let visibleCount = 0;
    catalogueItems.forEach((item) => {
      const matchCat = activeCat === 'all' || item.dataset.cat === activeCat;
      const matchRoute = activeRoute === 'all' || item.dataset.route === activeRoute;
      const show = matchCat && matchRoute;
      item.hidden = !show;
      if (show) {
        visibleCount += 1;
        item.classList.add('is-revealed');
      }
    });
    if (catalogueGrid) catalogueGrid.dataset.visibleCount = String(visibleCount);
    if (catalogueEmpty) catalogueEmpty.hidden = visibleCount > 0;
  }

  catBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCat = btn.dataset.filterCat || 'all';
      catBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      applyCatalogueFilters();
    });
  });

  routeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeRoute = btn.dataset.filterRoute || 'all';
      routeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      applyCatalogueFilters();
    });
  });

  /* 3b. Mobile Catalogue View Toggle (2-col vs 1-col) */
  const viewBtns = Array.from(document.querySelectorAll('[data-grid-cols]'));
  viewBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cols = btn.dataset.gridCols === '1' ? '1' : '2';
      if (catalogueGrid) catalogueGrid.dataset.mobileCols = cols;
      viewBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    });
  });

  /* 4. Order Bag State & Rendering */
  const headerBagCount = document.getElementById('header-bag-count');
  const stickyOrderBar = document.getElementById('sticky-order-bar');
  const stickyBagCount = document.getElementById('sticky-bag-count');
  const bagList = document.getElementById('bag-list');
  const bagEmpty = document.getElementById('bag-empty');
  const bagCopyBtn = document.getElementById('copy-bag-btn');
  const bagCopyStatus = document.getElementById('bag-copy-status');

  function totalBagCount() {
    return bag.reduce((sum, entry) => sum + entry.qty, 0);
  }

  function addToBag(productId, variant, note) {
    const product = PRODUCTS[productId];
    if (!product) return;
    const chosenVariant = variant || product.variants[0];
    const cleanNote = (note || '').trim();
    const existing = bag.find(
      (item) => item.id === productId && item.variant === chosenVariant && item.note === cleanNote
    );
    if (existing) {
      existing.qty += 1;
    } else {
      bag.push({
        id: productId,
        variant: chosenVariant,
        note: cleanNote,
        qty: 1
      });
    }
    saveBag();
    syncBagUI();
  }

  function updateBagQty(index, delta) {
    if (!bag[index]) return;
    bag[index].qty += delta;
    if (bag[index].qty <= 0) bag.splice(index, 1);
    saveBag();
    syncBagUI();
  }

  function removeBagItem(index) {
    bag.splice(index, 1);
    saveBag();
    syncBagUI();
  }

  function createSvgIcon(pathD) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('viewBox', '0 0 14 14');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', pathD);
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.5');
    svg.appendChild(path);
    return svg;
  }

  function syncBagUI() {
    const total = totalBagCount();
    if (headerBagCount) headerBagCount.textContent = String(total);
    if (stickyBagCount) stickyBagCount.textContent = String(total);
    if (stickyOrderBar) stickyOrderBar.hidden = total === 0;

    document.querySelectorAll('[data-add-bag]').forEach((btn) => {
      const id = btn.dataset.addBag;
      const inBag = bag.some((item) => item.id === id);
      btn.textContent = inBag ? 'Đã có trong túi' : 'Thêm vào túi';
      btn.classList.toggle('btn--added', inBag);
    });

    if (!bagList || !bagEmpty) return;
    bagList.replaceChildren();
    bagEmpty.hidden = bag.length > 0;
    if (bagCopyBtn) bagCopyBtn.disabled = bag.length === 0;

    bag.forEach((entry, index) => {
      const product = PRODUCTS[entry.id];
      if (!product) return;

      const li = document.createElement('li');
      li.className = 'bag-row';

      const thumbWrap = document.createElement('div');
      thumbWrap.className = 'bag-thumb';
      thumbWrap.setAttribute('data-slot', `bag-${index}`);
      const img = document.createElement('img');
      img.src = product.image;
      img.alt = product.title;
      img.style.objectPosition = product.objectPosition || '50% 50%';
      thumbWrap.appendChild(img);

      const info = document.createElement('div');
      info.className = 'bag-row-info';

      const title = document.createElement('div');
      title.className = 'bag-row-title';
      title.textContent = product.title;

      const meta = document.createElement('div');
      meta.className = 'bag-row-meta';
      meta.textContent = `${product.cat}, Tuyến ${product.route}, Phân loại: ${entry.variant}`;
      info.append(title, meta);

      if (entry.note) {
        const noteEl = document.createElement('div');
        noteEl.className = 'bag-row-meta';
        noteEl.textContent = `Ghi chú: ${entry.note}`;
        info.appendChild(noteEl);
      }

      const controls = document.createElement('div');
      controls.className = 'bag-row-controls';

      const qtyBox = document.createElement('div');
      qtyBox.className = 'qty-control';

      const minusBtn = document.createElement('button');
      minusBtn.type = 'button';
      minusBtn.className = 'qty-btn';
      minusBtn.setAttribute('aria-label', `Giảm số lượng ${product.title}`);
      minusBtn.appendChild(createSvgIcon('M3 7H11'));
      minusBtn.addEventListener('click', () => updateBagQty(index, -1));

      const qtyVal = document.createElement('span');
      qtyVal.className = 'qty-val num';
      qtyVal.textContent = String(entry.qty);

      const plusBtn = document.createElement('button');
      plusBtn.type = 'button';
      plusBtn.className = 'qty-btn';
      plusBtn.setAttribute('aria-label', `Tăng số lượng ${product.title}`);
      plusBtn.appendChild(createSvgIcon('M7 3V11M3 7H11'));
      plusBtn.addEventListener('click', () => updateBagQty(index, 1));

      qtyBox.append(minusBtn, qtyVal, plusBtn);

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'btn-link';
      removeBtn.textContent = 'Xóa';
      removeBtn.addEventListener('click', () => removeBagItem(index));

      controls.append(qtyBox, removeBtn);
      info.appendChild(controls);
      li.append(thumbWrap, info);
      bagList.appendChild(li);
    });
  }

  document.querySelectorAll('[data-add-bag]').forEach((btn) => {
    btn.addEventListener('click', () => {
      addToBag(btn.dataset.addBag);
    });
  });

  /* 5. Overlays, Focus Trap, Quick View & Order Bag Drawer */
  const backdrop = document.getElementById('overlay-backdrop');
  const qvModal = document.getElementById('quick-view-modal');
  const qvClose = document.getElementById('qv-close');
  const qvImg = document.getElementById('qv-img');
  const qvMeta = document.getElementById('qv-meta');
  const qvTitle = document.getElementById('qv-title');
  const qvDesc = document.getElementById('qv-desc');
  const qvHighlights = document.getElementById('qv-highlights');
  const qvVariants = document.getElementById('qv-variants');
  const qvNote = document.getElementById('qv-note');
  const qvAddBtn = document.getElementById('qv-add-btn');

  const bagDrawer = document.getElementById('bag-drawer');
  const openBagBtn = document.getElementById('open-bag');
  const stickyOpenBagBtn = document.getElementById('sticky-open-bag');
  const bagCloseBtn = document.getElementById('bag-close');

  function getFocusable(container) {
    return Array.from(
      container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter((el) => !el.hidden && el.offsetParent !== null);
  }

  function trapFocus(e, container) {
    if (e.key !== 'Tab') return;
    const focusables = getFocusable(container);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function closeAllOverlays() {
    closeMobileNav();
    if (backdrop) {
      backdrop.classList.remove('is-open');
      backdrop.hidden = true;
    }
    if (qvModal && !qvModal.hidden) {
      qvModal.classList.remove('is-open');
      qvModal.hidden = true;
    }
    if (bagDrawer && !bagDrawer.hidden) {
      bagDrawer.classList.remove('is-open');
      bagDrawer.hidden = true;
      if (openBagBtn) openBagBtn.setAttribute('aria-expanded', 'false');
    }
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  function openQuickView(productId) {
    const product = PRODUCTS[productId];
    if (!product || !qvModal) return;
    closeAllOverlays();
    lastFocusedEl = document.activeElement;
    qvState = { productId, variant: product.variants[0] };

    if (qvImg) {
      qvImg.src = product.image;
      qvImg.alt = product.title;
      qvImg.style.objectPosition = product.objectPosition || '50% 50%';
    }
    if (qvMeta) qvMeta.textContent = `${product.cat}, Tuyến ${product.route}`;
    if (qvTitle) qvTitle.textContent = product.title;
    if (qvDesc) qvDesc.textContent = product.desc;
    if (qvNote) qvNote.value = '';

    if (qvHighlights) {
      qvHighlights.replaceChildren();
      product.highlights.forEach((text) => {
        const li = document.createElement('li');
        li.textContent = text;
        qvHighlights.appendChild(li);
      });
    }

    if (qvVariants) {
      qvVariants.replaceChildren();
      product.variants.forEach((v, idx) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'size-chip' + (idx === 0 ? ' is-selected' : '');
        chip.textContent = v;
        chip.setAttribute('aria-pressed', idx === 0 ? 'true' : 'false');
        chip.addEventListener('click', () => {
          qvState.variant = v;
          qvVariants.querySelectorAll('.size-chip').forEach((c) => {
            const active = c === chip;
            c.classList.toggle('is-selected', active);
            c.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
        });
        qvVariants.appendChild(chip);
      });
    }

    if (backdrop) {
      backdrop.hidden = false;
      requestAnimationFrame(() => backdrop.classList.add('is-open'));
    }
    qvModal.hidden = false;
    requestAnimationFrame(() => qvModal.classList.add('is-open'));
    if (qvClose) qvClose.focus();
  }

  function openBagDrawer() {
    if (!bagDrawer) return;
    closeAllOverlays();
    lastFocusedEl = document.activeElement;
    if (bagCopyStatus) bagCopyStatus.textContent = '';

    if (backdrop) {
      backdrop.hidden = false;
      requestAnimationFrame(() => backdrop.classList.add('is-open'));
    }
    bagDrawer.hidden = false;
    requestAnimationFrame(() => bagDrawer.classList.add('is-open'));
    if (openBagBtn) openBagBtn.setAttribute('aria-expanded', 'true');
    if (bagCloseBtn) bagCloseBtn.focus();
  }

  document.querySelectorAll('[data-quick-view]').forEach((trigger) => {
    trigger.addEventListener('click', () => openQuickView(trigger.dataset.quickView));
  });

  if (qvAddBtn) {
    qvAddBtn.addEventListener('click', () => {
      if (!qvState.productId) return;
      addToBag(qvState.productId, qvState.variant, qvNote ? qvNote.value : '');
      closeAllOverlays();
      openBagDrawer();
    });
  }

  if (qvClose) qvClose.addEventListener('click', closeAllOverlays);
  if (openBagBtn) openBagBtn.addEventListener('click', openBagDrawer);
  if (stickyOpenBagBtn) stickyOpenBagBtn.addEventListener('click', openBagDrawer);
  if (bagCloseBtn) bagCloseBtn.addEventListener('click', closeAllOverlays);
  if (backdrop) backdrop.addEventListener('click', closeAllOverlays);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (siteNav && siteNav.classList.contains('is-open')) {
        e.preventDefault();
        closeMobileNav();
        if (menuToggle) menuToggle.focus();
        return;
      }
      if ((qvModal && !qvModal.hidden) || (bagDrawer && !bagDrawer.hidden)) {
        e.preventDefault();
        closeAllOverlays();
      }
      return;
    }
    if (qvModal && !qvModal.hidden) trapFocus(e, qvModal);
    if (bagDrawer && !bagDrawer.hidden) trapFocus(e, bagDrawer);
  });

  /* 6. Clipboard Helper & Order Bag Copy */
  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    return false;
  }

  if (bagCopyBtn) {
    bagCopyBtn.addEventListener('click', async () => {
      if (!bag.length) return;
      const lines = ['[ATELIER ORDER] Yêu cầu báo giá danh sách món:'];
      bag.forEach((entry, idx) => {
        const product = PRODUCTS[entry.id];
        if (!product) return;
        const notePart = entry.note ? `, ghi chú: ${entry.note}` : '';
        lines.push(`${idx + 1}. ${product.title} (${product.route}, ${entry.variant}) x${entry.qty}${notePart}`);
      });
      const summary = lines.join('\n');
      try {
        const copied = await copyText(summary);
        if (bagCopyStatus) {
          bagCopyStatus.textContent = copied
            ? 'Đã sao chép danh sách đơn vào bộ nhớ tạm để gửi Zalo hoặc Messenger.'
            : 'Trình duyệt không hỗ trợ sao chép tự động, vui lòng ghi chú các món đã chọn.';
        }
      } catch {
        if (bagCopyStatus) {
          bagCopyStatus.textContent = 'Không thể truy cập bộ nhớ tạm, vui lòng gửi tên sản phẩm qua Zalo.';
        }
      }
    });
  }

  /* 7. Quote Desk Form */
  const quoteForm = document.getElementById('quote-form');
  const quoteUrl = document.getElementById('quote-url');
  const quoteNote = document.getElementById('quote-note');
  const quoteStatus = document.getElementById('quote-status');
  const quoteDraftBox = document.getElementById('quote-draft-box');
  const quoteDraftText = document.getElementById('quote-draft-text');
  const copyQuoteDraftBtn = document.getElementById('copy-quote-draft');
  const quoteCopyFeedback = document.getElementById('quote-copy-feedback');

  if (quoteForm) {
    quoteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (quoteCopyFeedback) quoteCopyFeedback.textContent = '';

      const rawUrl = quoteUrl ? quoteUrl.value.trim() : '';
      let parsedUrl = null;
      try {
        parsedUrl = new URL(rawUrl);
      } catch {
        parsedUrl = null;
      }

      if (!parsedUrl || (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:')) {
        if (quoteStatus) {
          quoteStatus.textContent = 'Vui lòng nhập đường dẫn sản phẩm hợp lệ bắt đầu bằng https:// hoặc http://.';
          quoteStatus.classList.add('is-error');
        }
        if (quoteDraftBox) quoteDraftBox.hidden = true;
        if (quoteUrl) quoteUrl.focus();
        return;
      }

      const routeRadio = quoteForm.querySelector('input[name="route"]:checked');
      const selectedRoute = routeRadio ? routeRadio.value : 'Âu';
      const noteValue = quoteNote ? quoteNote.value.trim() : '';

      const draftLines = [
        '[ATELIER ORDER] Yêu cầu báo giá link sản phẩm',
        `Tuyến xuất xứ: ${selectedRoute}`,
        `Link: ${parsedUrl.href}`,
        `Ghi chú: ${noteValue || 'Không có ghi chú thêm'}`
      ];

      if (quoteDraftText) quoteDraftText.textContent = draftLines.join('\n');
      if (quoteDraftBox) quoteDraftBox.hidden = false;
      if (quoteStatus) {
        quoteStatus.classList.remove('is-error');
        quoteStatus.textContent = 'Bản nháp đã sẵn sàng để sao chép gửi Zalo hoặc Messenger. Cổng gửi tự động chưa được kết nối.';
      }
    });
  }

  if (copyQuoteDraftBtn) {
    copyQuoteDraftBtn.addEventListener('click', async () => {
      const text = quoteDraftText ? quoteDraftText.textContent : '';
      if (!text) return;
      try {
        const copied = await copyText(text);
        if (quoteCopyFeedback) {
          quoteCopyFeedback.textContent = copied
            ? 'Đã sao chép bản nháp.'
            : 'Vui lòng chọn đoạn văn bản phía trên để sao chép.';
        }
      } catch {
        if (quoteCopyFeedback) {
          quoteCopyFeedback.textContent = 'Không thể sao chép tự động, vui lòng sao chép thủ công.';
        }
      }
    });
  }

  syncBagUI();
})();
