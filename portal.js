/**
 * Artifact Portal Controller
 * - Hydrates live per-artifact versions from `./<slug>/artifact.json`
 * - Decoupled RatingStore adapter (localStorage today; backend-ready interface)
 * - Unobtrusive 0.5-star rating (pointer half-star + ArrowLeft/ArrowRight), short notes, filter & sort
 */

const STORAGE_KEY = 'artifact-portal-ratings-v1';
const VIEW_STORAGE_KEY = 'artifact-portal-view-v1';
const ORDER_STORAGE_KEY = 'artifact-portal-order-v1';

const PORTAL_FALLBACK_META = {
  name: 'artifact-portal',
  version: '0.5.0',
  components: ['index.html', 'portal.css', 'portal.js', 'portal.json'],
  changelog: [
    {
      version: '0.5.0',
      date: '2026-12-07',
      summary: '支持卡片拖拽排序与顺序本地记忆（含排序浮层内一键重置默认顺序）。'
    },
    {
      version: '0.4.0',
      date: '2026-12-06',
      summary: '新增网格/列表视图切换与 −/+ 展示尺寸滑块（调节卡片密度与缩略图大小，自动记忆本地偏好）。'
    },
    {
      version: '0.3.0',
      date: '2026-12-06',
      summary: '主页独立自版本管理 (portal.json + 组件变更弹窗) 与 4:3 大缩略图展示卡片排版。'
    },
    {
      version: '0.2.0',
      date: '2026-12-05',
      summary: '轻量化页头检索/排序/筛选浮层、0.5★ 半星评分与短评备忘、RatingStore 本地适配层与 JSON 备份。'
    },
    {
      version: '0.1.0',
      date: '2026-12-05',
      summary: '扁平化 <slug>/ 入口结构重构与各作品目录 artifact.json 内部版本自动读取。'
    }
  ]
};

const RatingStore = {
  mode: 'local',

  async loadAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  },

  async saveEntry(slug, entry) {
    const all = await this.loadAll();
    if (!entry || (!entry.rating && !entry.note)) {
      delete all[slug];
    } else {
      all[slug] = {
        rating: clampRating(entry.rating || 0),
        note: String(entry.note || '').trim(),
        updatedAt: new Date().toISOString()
      };
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    return all;
  },

  async replaceAll(nextMap) {
    const clean = {};
    if (nextMap && typeof nextMap === 'object') {
      for (const [slug, val] of Object.entries(nextMap)) {
        if (!val || typeof val !== 'object') continue;
        const rating = clampRating(val.rating || 0);
        const note = String(val.note || '').trim();
        if (rating > 0 || note) {
          clean[slug] = {
            rating,
            note,
            updatedAt: val.updatedAt || new Date().toISOString()
          };
        }
      }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    return clean;
  }
};

function clampRating(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  const rounded = Math.round(num * 2) / 2;
  return Math.min(5, Math.max(0, rounded));
}

function formatVersionLabel(rawVersion, versionId) {
  if (rawVersion !== null && rawVersion !== undefined && String(rawVersion).trim() !== '') {
    const str = String(rawVersion).trim();
    return str.startsWith('v') ? str : `v${str}`;
  }
  if (versionId && String(versionId).trim() !== '') {
    return `id ${String(versionId).trim()}`;
  }
  return '';
}

function parseVersionKey(versionText) {
  const clean = String(versionText || '').replace(/^v/i, '').trim();
  const semver = clean.match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?/);
  if (!semver) return [0, 0, 0];
  return [
    Number(semver[1] || 0),
    Number(semver[2] || 0),
    Number(semver[3] || 0)
  ];
}

function compareVersionsDesc(aText, bText) {
  const a = parseVersionKey(aText);
  const b = parseVersionKey(bText);
  for (let i = 0; i < 3; i += 1) {
    if (b[i] !== a[i]) return b[i] - a[i];
  }
  return String(aText).localeCompare(String(bText));
}

const STAR_SVG_PATH =
  'M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.3l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z';

function createStarButton(starIndex) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'star-btn';
  btn.dataset.star = String(starIndex);
  btn.dataset.fill = '0';
  btn.setAttribute('aria-label', `评分 ${starIndex} 星`);
  btn.title = `左半 ${starIndex - 0.5}★ / 右半 ${starIndex}★（方向键可微调 0.5★）`;

  btn.innerHTML =
    `<svg class="star-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${STAR_SVG_PATH}"/></svg>` +
    `<span class="star-fill-layer" aria-hidden="true"><svg class="star-svg" viewBox="0 0 24 24" fill="currentColor"><path d="${STAR_SVG_PATH}"/></svg></span>`;
  return btn;
}

function paintStars(starWrap, rating) {
  const buttons = starWrap.querySelectorAll('.star-btn');
  buttons.forEach((btn) => {
    const idx = Number(btn.dataset.star);
    if (rating >= idx) {
      btn.dataset.fill = '1';
    } else if (rating >= idx - 0.5) {
      btn.dataset.fill = '0.5';
    } else {
      btn.dataset.fill = '0';
    }
  });
}

function computeStarFromPointer(btn, clientX) {
  const idx = Number(btn.dataset.star);
  if (!clientX) return idx;
  const rect = btn.getBoundingClientRect();
  return clientX - rect.left < rect.width / 2 ? idx - 0.5 : idx;
}

async function hydrateArtifactVersions(cards) {
  if (location.protocol === 'file:') return;
  await Promise.allSettled(
    cards.map(async (card) => {
      const slug = card.dataset.slug;
      const badge = card.querySelector('.ver-badge');
      if (!slug || !badge) return;
      try {
        const res = await fetch(`./${slug}/artifact.json`, { cache: 'no-cache' });
        if (!res.ok) return;
        const meta = await res.json();
        const label = formatVersionLabel(meta.version, meta.versionId);
        if (!label) return;
        card.dataset.version = label;
        badge.textContent = label;
        badge.title = meta.updatedAt ? `内部版本 ${label} · ${meta.updatedAt}` : `内部版本 ${label}`;
      } catch {
        // Keep static fallback when offline or blocked.
      }
    })
  );
}

async function initPortal() {
  const grid = document.getElementById('artifact-grid');
  const cards = Array.from(grid.querySelectorAll('.artifact-card'));
  const defaultSlugs = cards.map((card) => card.dataset.slug || '');

  function applyOrderList(slugOrder) {
    const pos = new Map();
    slugOrder.forEach((slug, idx) => {
      if (slug && !pos.has(slug)) pos.set(slug, idx);
    });
    let nextIdx = pos.size;
    cards.forEach((card) => {
      const slug = card.dataset.slug || '';
      if (!pos.has(slug)) {
        pos.set(slug, nextIdx);
        nextIdx += 1;
      }
      card.dataset.order = String(pos.get(slug));
    });
  }

  let initialOrder = defaultSlugs;
  try {
    const savedOrder = JSON.parse(localStorage.getItem(ORDER_STORAGE_KEY) || 'null');
    if (Array.isArray(savedOrder) && savedOrder.length > 0) {
      initialOrder = [...savedOrder, ...defaultSlugs];
    }
  } catch {
    // Ignore storage read issues.
  }
  applyOrderList(initialOrder);

  const searchInput = document.getElementById('search-input');
  const sortSelect = document.getElementById('sort-select');
  const filterChips = Array.from(document.querySelectorAll('.chip[data-filter]'));
  const exportBtn = document.getElementById('btn-export-ratings');
  const importInput = document.getElementById('input-import-ratings');
  const resetOrderBtn = document.getElementById('btn-reset-order');
  const summaryLabel = document.getElementById('rating-summary-label');
  const statCountEl = document.getElementById('stat-rated-count');
  const statAvgEl = document.getElementById('stat-avg-score');
  const managePop = document.getElementById('manage-pop');
  const emptyStateEl = document.getElementById('empty-state');
  const toastEl = document.getElementById('portal-toast');

  let ratingsMap = await RatingStore.loadAll();
  let activeFilter = 'all';
  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2400);
  }

  document.addEventListener('click', (e) => {
    if (managePop.open && !managePop.contains(e.target)) {
      managePop.open = false;
    }
  });

  function buildCardControls(card) {
    const slug = card.dataset.slug;
    const metaBox = card.querySelector('.card-quiet-meta');
    const ratingRow = metaBox.querySelector('.rating-row');
    const starsWrap = metaBox.querySelector('.stars-wrap');
    starsWrap.tabIndex = 0;

    for (let i = 1; i <= 5; i += 1) {
      starsWrap.appendChild(createStarButton(i));
    }

    const scoreEl = metaBox.querySelector('.rating-score');
    const noteBtn = metaBox.querySelector('.note-trigger');
    const notePreview = metaBox.querySelector('.note-preview');
    const noteEditor = metaBox.querySelector('.note-editor');
    const noteInput = metaBox.querySelector('.note-input');
    const noteSaveBtn = metaBox.querySelector('.note-save-btn');
    const noteCancelBtn = metaBox.querySelector('.note-cancel-btn');

    function syncCardState() {
      const entry = ratingsMap[slug] || { rating: 0, note: '' };
      const rating = clampRating(entry.rating || 0);
      const note = String(entry.note || '').trim();

      card.dataset.rating = String(rating);
      card.dataset.updatedAt = entry.updatedAt || '';
      paintStars(starsWrap, rating);
      scoreEl.textContent = rating > 0 ? rating.toFixed(1) : '';
      ratingRow.classList.toggle('is-rated', rating > 0 || Boolean(note));

      noteBtn.classList.toggle('has-note', Boolean(note));
      noteBtn.textContent = note ? '改评语' : '备忘';
      notePreview.textContent = note;
      notePreview.hidden = !note || !noteEditor.hidden;
    }

    async function setRating(nextValue, allowToggleReset = true) {
      const current = clampRating((ratingsMap[slug] && ratingsMap[slug].rating) || 0);
      const target = clampRating(nextValue);
      const finalRating = allowToggleReset && target === current ? 0 : target;
      const prevNote = (ratingsMap[slug] && ratingsMap[slug].note) || '';
      ratingsMap = await RatingStore.saveEntry(slug, { rating: finalRating, note: prevNote });
      syncCardState();
      updateSummaryAndView();
    }

    starsWrap.addEventListener('pointermove', (e) => {
      const btn = e.target.closest('.star-btn');
      if (!btn) return;
      paintStars(starsWrap, computeStarFromPointer(btn, e.clientX));
    });

    starsWrap.addEventListener('pointerleave', () => {
      const current = clampRating((ratingsMap[slug] && ratingsMap[slug].rating) || 0);
      paintStars(starsWrap, current);
    });

    starsWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('.star-btn');
      if (!btn) return;
      setRating(computeStarFromPointer(btn, e.clientX), true);
    });

    starsWrap.addEventListener('keydown', (e) => {
      const cur = clampRating((ratingsMap[slug] && ratingsMap[slug].rating) || 0);
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        setRating(Math.min(5, cur + 0.5), false);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        setRating(Math.max(0, cur - 0.5), false);
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        setRating(0, false);
      }
    });

    function openEditor() {
      noteInput.value = (ratingsMap[slug] && ratingsMap[slug].note) || '';
      noteEditor.hidden = false;
      notePreview.hidden = true;
      noteInput.focus();
    }

    function closeEditor() {
      noteEditor.hidden = true;
      syncCardState();
    }

    async function commitNote() {
      const curRating = clampRating((ratingsMap[slug] && ratingsMap[slug].rating) || 0);
      ratingsMap = await RatingStore.saveEntry(slug, {
        rating: curRating,
        note: noteInput.value.trim()
      });
      noteEditor.hidden = true;
      syncCardState();
      updateSummaryAndView();
      showToast(`已保存 ${slug} 评语`);
    }

    noteBtn.addEventListener('click', () => {
      if (noteEditor.hidden) openEditor();
      else closeEditor();
    });
    notePreview.addEventListener('click', openEditor);
    noteSaveBtn.addEventListener('click', commitNote);
    noteCancelBtn.addEventListener('click', closeEditor);
    noteInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitNote();
      } else if (e.key === 'Escape') {
        closeEditor();
      }
    });

    syncCardState();
    return syncCardState;
  }

  const syncAllCards = cards.map(buildCardControls);

  function updateSummaryAndView() {
    let ratedCount = 0;
    let sum = 0;
    for (const card of cards) {
      const r = Number(card.dataset.rating || 0);
      if (r > 0) {
        ratedCount += 1;
        sum += r;
      }
    }
    const avgText = ratedCount > 0 ? `${(sum / ratedCount).toFixed(1)}★` : '—';
    summaryLabel.textContent = ratedCount > 0 ? `评分 ${ratedCount}/${cards.length} · ${avgText}` : '评分 ▾';
    statCountEl.textContent = `${ratedCount}/${cards.length}`;
    statAvgEl.textContent = avgText;

    const query = searchInput.value.trim().toLowerCase();
    let visibleCount = 0;

    cards.forEach((card) => {
      const slug = card.dataset.slug || '';
      const rating = Number(card.dataset.rating || 0);
      const note = ((ratingsMap[slug] && ratingsMap[slug].note) || '').toLowerCase();
      const title = (card.querySelector('.card-title')?.textContent || '').toLowerCase();
      const desc = (card.querySelector('.card-desc')?.textContent || '').toLowerCase();
      const ver = (card.dataset.version || '').toLowerCase();

      let passFilter = true;
      if (activeFilter === 'rated') passFilter = rating > 0;
      else if (activeFilter === 'unrated') passFilter = rating === 0;
      else if (activeFilter === 'top') passFilter = rating >= 4;

      const passQuery =
        !query ||
        slug.toLowerCase().includes(query) ||
        title.includes(query) ||
        desc.includes(query) ||
        note.includes(query) ||
        ver.includes(query);

      const show = passFilter && passQuery;
      card.hidden = !show;
      if (show) visibleCount += 1;
    });

    const sortMode = sortSelect.value;
    const sorted = [...cards].sort((a, b) => {
      const ra = Number(a.dataset.rating || 0);
      const rb = Number(b.dataset.rating || 0);
      const oa = Number(a.dataset.order || 0);
      const ob = Number(b.dataset.order || 0);

      if (sortMode === 'rating-desc') {
        if (rb !== ra) return rb - ra;
        return oa - ob;
      }
      if (sortMode === 'rating-asc') {
        if (ra === 0 && rb > 0) return 1;
        if (rb === 0 && ra > 0) return -1;
        if (ra !== rb) return ra - rb;
        return oa - ob;
      }
      if (sortMode === 'version-desc') {
        return compareVersionsDesc(a.dataset.version, b.dataset.version) || oa - ob;
      }
      if (sortMode === 'recent') {
        const ta = Date.parse(a.dataset.updatedAt || '') || 0;
        const tb = Date.parse(b.dataset.updatedAt || '') || 0;
        return tb - ta || oa - ob;
      }
      if (sortMode === 'title') {
        const ta = a.querySelector('.card-title')?.textContent || '';
        const tb = b.querySelector('.card-title')?.textContent || '';
        return ta.localeCompare(tb, 'zh-CN');
      }
      return oa - ob;
    });

    sorted.forEach((card) => grid.appendChild(card));
    emptyStateEl.hidden = visibleCount > 0;
  }

  searchInput.addEventListener('input', updateSummaryAndView);
  sortSelect.addEventListener('change', updateSummaryAndView);

  filterChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      activeFilter = chip.dataset.filter || 'all';
      filterChips.forEach((c) => c.classList.toggle('is-active', c === chip));
      updateSummaryAndView();
    });
  });

  exportBtn.addEventListener('click', async () => {
    const data = await RatingStore.loadAll();
    const blob = new Blob([JSON.stringify({ schema: 'artifact-ratings-v1', ratings: data }, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `artifact-ratings-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    managePop.open = false;
    showToast('已导出评分与评语备份 JSON');
  });

  importInput.addEventListener('change', async () => {
    const file = importInput.files && importInput.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const map = parsed && parsed.ratings ? parsed.ratings : parsed;
      ratingsMap = await RatingStore.replaceAll(map);
      syncAllCards.forEach((fn) => fn());
      updateSummaryAndView();
      managePop.open = false;
      showToast('已导入评分备份 JSON');
    } catch {
      showToast('导入失败：JSON 格式无效');
    } finally {
      importInput.value = '';
    }
  });

  updateSummaryAndView();
  initViewControls(grid);
  initDragSort(grid, cards, {
    onCommitOrder: (nextSlugs) => {
      applyOrderList(nextSlugs);
      try {
        localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(nextSlugs));
      } catch {
        // Ignore storage write issues.
      }
      if (sortSelect.value !== 'default') {
        sortSelect.value = 'default';
      }
      updateSummaryAndView();
      showToast('已更新卡片顺序');
    }
  });
  resetOrderBtn?.addEventListener('click', () => {
    try {
      localStorage.removeItem(ORDER_STORAGE_KEY);
    } catch {
      // Ignore storage remove issues.
    }
    applyOrderList(defaultSlugs);
    sortSelect.value = 'default';
    updateSummaryAndView();
    managePop.open = false;
    showToast('已恢复默认顺序');
  });
  await Promise.allSettled([
    initPortalSelfVersion(),
    hydrateArtifactVersions(cards)
  ]);
  if (sortSelect.value === 'version-desc') {
    updateSummaryAndView();
  }
}

function initDragSort(grid, cards, { onCommitOrder }) {
  let draggedCard = null;
  let orderChanged = false;

  cards.forEach((card) => {
    card.draggable = true;
    const link = card.querySelector('.card-main');
    const img = card.querySelector('.card-main img');
    if (link) link.draggable = false;
    if (img) img.draggable = false;

    card.addEventListener('pointerdown', (e) => {
      const interactive = e.target.closest('button, input, select, textarea, .stars-wrap, .note-editor, .note-preview');
      card.draggable = !interactive;
    });

    const restoreDraggable = () => {
      card.draggable = true;
    };
    card.addEventListener('pointerup', restoreDraggable);
    card.addEventListener('pointercancel', restoreDraggable);

    card.addEventListener('dragstart', (e) => {
      if (!card.draggable) {
        e.preventDefault();
        return;
      }
      draggedCard = card;
      orderChanged = false;
      card.classList.add('is-dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', card.dataset.slug || '');
      }
    });

    card.addEventListener('dragend', () => {
      card.classList.remove('is-dragging');
      card.draggable = true;
      const didChange = orderChanged;
      draggedCard = null;
      orderChanged = false;
      if (didChange) {
        const nextSlugs = Array.from(grid.querySelectorAll('.artifact-card')).map(
          (el) => el.dataset.slug || ''
        );
        onCommitOrder(nextSlugs);
      }
    });
  });

  grid.addEventListener('dragover', (e) => {
    if (!draggedCard) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    const target = e.target.closest('.artifact-card');
    if (!target || target === draggedCard || target.hidden) return;

    const children = Array.from(grid.children);
    const dragIdx = children.indexOf(draggedCard);
    const targetIdx = children.indexOf(target);
    if (dragIdx < 0 || targetIdx < 0) return;

    if (dragIdx < targetIdx) target.after(draggedCard);
    else target.before(draggedCard);
    orderChanged = true;
  });

  grid.addEventListener('drop', (e) => {
    if (draggedCard) e.preventDefault();
  });
}

function initViewControls(grid) {
  const viewBtns = Array.from(document.querySelectorAll('.view-btn[data-view-mode]'));
  const sizeRange = document.getElementById('size-range');
  const decBtn = document.getElementById('btn-size-dec');
  const incBtn = document.getElementById('btn-size-inc');
  if (!grid || !sizeRange) return;

  let prefs = { view: 'grid', size: 35 };
  try {
    const saved = JSON.parse(localStorage.getItem(VIEW_STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (saved.view === 'grid' || saved.view === 'list') prefs.view = saved.view;
      if (Number.isFinite(Number(saved.size))) {
        prefs.size = Math.min(100, Math.max(0, Number(saved.size)));
      }
    }
  } catch {
    // Ignore storage read issues.
  }

  function applyAndSave() {
    const size = Math.min(100, Math.max(0, Math.round(prefs.size)));
    prefs.size = size;
    const cardMin = Math.round(178 + (size / 100) * (440 - 178));
    const listThumb = Math.round(96 + (size / 100) * (240 - 96));

    grid.dataset.view = prefs.view;
    document.documentElement.style.setProperty('--card-min', `${cardMin}px`);
    document.documentElement.style.setProperty('--list-thumb', `${listThumb}px`);
    document.documentElement.style.setProperty('--slider-pct', `${size}%`);
    sizeRange.value = String(size);

    viewBtns.forEach((btn) => {
      const active = btn.dataset.viewMode === prefs.view;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    try {
      localStorage.setItem(VIEW_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage write issues.
    }
  }

  viewBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.viewMode;
      if (next === 'grid' || next === 'list') {
        prefs.view = next;
        applyAndSave();
      }
    });
  });

  sizeRange.addEventListener('input', () => {
    prefs.size = Number(sizeRange.value);
    applyAndSave();
  });

  decBtn?.addEventListener('click', () => {
    prefs.size = Math.max(0, prefs.size - 10);
    applyAndSave();
  });

  incBtn?.addEventListener('click', () => {
    prefs.size = Math.min(100, prefs.size + 10);
    applyAndSave();
  });

  applyAndSave();
}

async function initPortalSelfVersion() {
  let meta = PORTAL_FALLBACK_META;
  if (location.protocol !== 'file:') {
    try {
      const res = await fetch('./portal.json', { cache: 'no-cache' });
      if (res.ok) {
        const remote = await res.json();
        if (remote && remote.version) meta = remote;
      }
    } catch {
      // Fall back to embedded portal metadata when offline.
    }
  }

  const verText = formatVersionLabel(meta.version);
  const headerBtn = document.getElementById('portal-ver-trigger');
  const footerBtn = document.getElementById('portal-ver-footer');
  const dialog = document.getElementById('portal-changelog-dialog');
  const closeBtn = document.getElementById('portal-dialog-close');
  const compEl = document.getElementById('portal-dialog-components');
  const listEl = document.getElementById('portal-changelog-list');

  if (headerBtn && verText) headerBtn.textContent = verText;
  if (footerBtn && verText) footerBtn.textContent = `主页组件 ${verText}`;
  if (!dialog || !listEl || !compEl) return;

  const comps = Array.isArray(meta.components) ? meta.components.join(' · ') : '';
  compEl.textContent = comps ? `核心组件: ${comps}` : '';

  listEl.innerHTML = '';
  const entries = Array.isArray(meta.changelog) ? meta.changelog : [];
  entries.forEach((item) => {
    const li = document.createElement('li');
    const head = document.createElement('div');
    head.className = 'portal-cl-head';
    const verStrong = document.createElement('strong');
    verStrong.textContent = formatVersionLabel(item.version);
    const dateSpan = document.createElement('span');
    dateSpan.className = 'portal-cl-date';
    dateSpan.textContent = item.date || '';
    head.append(verStrong, dateSpan);

    const summary = document.createElement('p');
    summary.className = 'portal-cl-summary';
    summary.textContent = item.summary || '';
    li.append(head, summary);
    listEl.appendChild(li);
  });

  const openDialog = () => {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  };
  const closeDialog = () => {
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  };

  headerBtn?.addEventListener('click', openDialog);
  footerBtn?.addEventListener('click', openDialog);
  closeBtn?.addEventListener('click', closeDialog);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) closeDialog();
  });
}

document.addEventListener('DOMContentLoaded', initPortal);
