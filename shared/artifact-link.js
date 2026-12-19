/**
 * Universal Cross-Artifact Link & Wikipedia-Style Hover Preview Module.
 * Lives at /artifact/shared/artifact-link.js so any sibling /artifact/<slug>/ app
 * can link into other same-origin artifacts:
 *   - Normal click -> opens target deep-link in a new tab (_blank)
 *   - Hover (240ms dwell, or instant with Ctrl/Meta) -> opens live preview card
 */

export const ARTIFACT_TARGETS = {
  'molecule-library': {
    label: 'Molecule Library',
    labelZh: '分子知识库',
    path: 'molecule-library/',
    buildUrl(query, { embed = false, from = '', theme = 'dark', lang = '', placeholder = false } = {}) {
      const params = new URLSearchParams();
      if (query) params.set('mol', query);
      if (embed) params.set('embed', '1');
      if (theme) params.set('theme', theme);
      if (lang) params.set('lang', lang);
      if (from) params.set('from', from);
      if (placeholder) params.set('placeholder', '1');
      return `${this._base}${this.path}?${params.toString()}`;
    },
  },
};

/**
 * Curated chemical / mineral mapping into molecule-library.
 * All listed entries are modeled in 3D inside molecule-library.
 */
export const CHEM_TERM_MAP = {
  // Covered in molecule-library (3D models)
  dopamine: { mol: 'Dopamine', zh: '多巴胺', placeholder: false },
  dopaminergic: { mol: 'Dopamine', zh: '多巴胺能', placeholder: false },
  serotonin: { mol: 'Serotonin', zh: '血清素', placeholder: false },
  melatonin: { mol: 'Melatonin', zh: '褪黑素', placeholder: false },
  adrenaline: { mol: 'Adrenaline', zh: '肾上腺素', placeholder: false },
  epinephrine: { mol: 'Adrenaline', zh: '肾上腺素', placeholder: false },
  cortisol: { mol: 'Cortisol', zh: '皮质醇', placeholder: false },
  testosterone: { mol: 'Testosterone', zh: '睾酮', placeholder: false },
  estradiol: { mol: 'Estradiol', zh: '雌二醇', placeholder: false },
  glutamate: { mol: 'Glutamic acid', zh: '谷氨酸', placeholder: false },
  glutamatergic: { mol: 'Glutamic acid', zh: '谷氨酸能', placeholder: false },
  glycine: { mol: 'Glycine', zh: '甘氨酸', placeholder: false },
  alanine: { mol: 'Alanine', zh: '丙氨酸', placeholder: false },
  ethanol: { mol: 'Ethanol', zh: '乙醇', placeholder: false },
  methanol: { mol: 'Methanol', zh: '甲醇', placeholder: false },
  methane: { mol: 'Methane', zh: '甲烷', placeholder: false },
  ethane: { mol: 'Ethane', zh: '乙烷', placeholder: false },
  benzene: { mol: 'Benzene', zh: '苯', placeholder: false },
  glucose: { mol: 'Glucose', zh: '葡萄糖', placeholder: false },
  atp: { mol: 'ATP', zh: '三磷酸腺苷', placeholder: false },
  dna: { mol: 'DNA', zh: '脱氧核糖核酸', placeholder: false },
  rna: { mol: 'RNA', zh: '核糖核酸', placeholder: false },
  water: { mol: 'Water', zh: '水', placeholder: false },
  'water vapor': { mol: 'Water', zh: '水蒸气', placeholder: false },
  hydrogen: { mol: 'Hydrogen', zh: '氢气', placeholder: false },
  oxygen: { mol: 'Oxygen', zh: '氧气', placeholder: false },
  nitrogen: { mol: 'Nitrogen', zh: '氮气', placeholder: false },
  'carbon dioxide': { mol: 'Carbon dioxide', zh: '二氧化碳', placeholder: false },
  ammonia: { mol: 'Ammonia', zh: '氨', placeholder: false },
  ozone: { mol: 'Ozone', zh: '臭氧', placeholder: false },
  potassium: { mol: 'Potassium', zh: '钾', placeholder: false },
  chlorine: { mol: 'Chlorine', zh: '氯', placeholder: false },
  fluorine: { mol: 'Fluorine', zh: '氟', placeholder: false },
  argon: { mol: 'Argon', zh: '氩', placeholder: false },
  boron: { mol: 'Boron', zh: '硼', placeholder: false },
  acetylcholine: { mol: 'Acetylcholine', zh: '乙酰胆碱', placeholder: false },
  cholinergic: { mol: 'Acetylcholine', zh: '胆碱能', placeholder: false },
  norepinephrine: { mol: 'Norepinephrine', zh: '去甲肾上腺素', placeholder: false },
  gaba: { mol: 'GABA', zh: 'γ-氨基丁酸', placeholder: false },
  gabaergic: { mol: 'GABA', zh: 'GABA能', placeholder: false },
  anorthosite: { mol: 'Anorthosite', zh: '斜长岩', placeholder: false },
  olivine: { mol: 'Olivine', zh: '橄榄石', placeholder: false },
  basalt: { mol: 'Basalt', zh: '玄武岩', placeholder: false },
  helium: { mol: 'Helium', zh: '氦', placeholder: false },
  carbon: { mol: 'Carbon', zh: '碳', placeholder: false },
  silicon: { mol: 'Silicon', zh: '硅', placeholder: false },
  iron: { mol: 'Iron', zh: '铁', placeholder: false },
  titanium: { mol: 'Titanium', zh: '钛', placeholder: false },
};

const CHEM_REGEX = new RegExp(
  `\\b(${Object.keys(CHEM_TERM_MAP)
    .sort((a, b) => b.length - a.length)
    .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|')})\\b`,
  'gi'
);

let runtimeOpts = {
  baseRoot: '../',
  fromArtifact: 'vocab-test',
  theme: 'dark',
  lang: 'zh',
};

let initialized = false;
let ctrlDown = false;
let hoveredLinkEl = null;
let cardEl = null;
let hoverOpenTimer = null;
let hideTimer = null;
let currentEmbedUrl = '';

function ensureStylesheet() {
  if (document.getElementById('artifact-link-css')) return;
  const link = document.createElement('link');
  link.id = 'artifact-link-css';
  link.rel = 'stylesheet';
  link.href = new URL('./artifact-link.css', import.meta.url).href;
  document.head.appendChild(link);
}

function buildTargetUrl(targetId, query, { embed = false, placeholder = false } = {}) {
  const cfg = ARTIFACT_TARGETS[targetId];
  if (!cfg) return '#';
  cfg._base = runtimeOpts.baseRoot;
  return cfg.buildUrl(query, {
    embed,
    from: runtimeOpts.fromArtifact,
    theme: runtimeOpts.theme,
    lang: runtimeOpts.lang,
    placeholder,
  });
}

export function resolveChemTerm(word) {
  const clean = String(word || '').trim().toLowerCase();
  return CHEM_TERM_MAP[clean] || null;
}

export function createArtifactLinkEl({
  target = 'molecule-library',
  query,
  text,
  placeholder = false,
  pill = false,
} = {}) {
  const a = document.createElement('a');
  a.className = `${pill ? 'al-pill' : 'al-link'}${placeholder ? ' al-placeholder' : ''}`;
  a.href = buildTargetUrl(target, query, { embed: false, placeholder });
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.dataset.alTarget = target;
  a.dataset.alQuery = query;
  a.dataset.alPlaceholder = placeholder ? '1' : '0';
  a.title =
    runtimeOpts.lang === 'en'
      ? `${query}${placeholder ? ' (Placeholder)' : ''} · Hover to preview / Click to open in new tab`
      : `${query}${placeholder ? ' (占位)' : ''} · 悬停预览 / 点击新标签页打开`;
  a.textContent = text || query;
  return a;
}

/**
 * Safely linkifies chemical terms inside already-rendered DOM elements (e.g., containing <ruby>/<mark>)
 * by scanning only Text nodes and avoiding nested anchors, <rt>, <code>, or cloaked blocks.
 */
export function linkifyArtifactTerms(rootEl, { excludeWords = [] } = {}) {
  if (!rootEl) return;
  const excludeSet = new Set(
    excludeWords
      .filter(Boolean)
      .map((w) => String(w).trim().toLowerCase())
  );

  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      const p = node.parentElement;
      if (!p) return NodeFilter.FILTER_REJECT;
      if (p.closest('a, rt, button, code, script, style, .al-link, .al-pill')) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const textNodes = [];
  let cur;
  while ((cur = walker.nextNode())) textNodes.push(cur);

  for (const textNode of textNodes) {
    const val = textNode.nodeValue;
    CHEM_REGEX.lastIndex = 0;
    let match;
    let lastIdx = 0;
    let frag = null;

    while ((match = CHEM_REGEX.exec(val)) !== null) {
      const matchedText = match[0];
      const norm = matchedText.toLowerCase();
      if (excludeSet.has(norm)) continue;
      const entry = CHEM_TERM_MAP[norm];
      if (!entry) continue;

      if (!frag) frag = document.createDocumentFragment();
      if (match.index > lastIdx) {
        frag.appendChild(document.createTextNode(val.slice(lastIdx, match.index)));
      }
      frag.appendChild(
        createArtifactLinkEl({
          target: 'molecule-library',
          query: entry.mol,
          text: matchedText,
          placeholder: entry.placeholder,
          pill: false,
        })
      );
      lastIdx = match.index + matchedText.length;
    }

    if (frag) {
      if (lastIdx < val.length) {
        frag.appendChild(document.createTextNode(val.slice(lastIdx)));
      }
      textNode.parentNode.replaceChild(frag, textNode);
    }
  }
}

function ensureHoverCard() {
  if (cardEl) return cardEl;
  cardEl = document.createElement('aside');
  cardEl.className = 'al-hover-card hidden';
  cardEl.setAttribute('aria-label', 'Cross-Artifact Preview');
  cardEl.innerHTML = `
    <div class="al-card-head">
      <div class="al-card-title-wrap">
        <span class="al-card-badge" data-al-badge>Molecule Library</span>
        <span class="al-card-title" data-al-title></span>
      </div>
      <div class="al-card-actions">
        <button type="button" class="al-card-btn" data-al-expand title="放大/还原预览">⤢</button>
        <a class="al-card-btn" data-al-open target="_blank" rel="noopener noreferrer" title="在新标签页打开">↗</a>
        <button type="button" class="al-card-btn" data-al-close title="关闭 (Esc)">✕</button>
      </div>
    </div>
    <div class="al-card-body">
      <div class="al-card-loading" data-al-loading>Loading preview…</div>
      <iframe class="al-card-frame" data-al-frame title="Artifact Slice Preview"></iframe>
    </div>
  `;

  cardEl.addEventListener('pointerenter', () => {
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
  });
  cardEl.addEventListener('pointerleave', () => {
    scheduleHideCard();
  });
  cardEl.querySelector('[data-al-expand]').addEventListener('click', () => {
    cardEl.classList.toggle('al-expanded');
    if (hoveredLinkEl) positionCardNear(hoveredLinkEl);
  });
  cardEl.querySelector('[data-al-close]').addEventListener('click', hideCardNow);

  const iframe = cardEl.querySelector('[data-al-frame]');
  iframe.addEventListener('load', () => {
    cardEl?.querySelector('[data-al-loading]')?.classList.add('hidden');
  });

  document.body.appendChild(cardEl);
  return cardEl;
}

function positionCardNear(anchorEl) {
  if (!cardEl || !anchorEl) return;
  const rect = anchorEl.getBoundingClientRect();
  const margin = 10;
  const cardW = cardEl.classList.contains('al-expanded')
    ? Math.min(680, window.innerWidth - 20)
    : Math.min(460, window.innerWidth - 16);
  const cardH = cardEl.classList.contains('al-expanded')
    ? Math.min(540, window.innerHeight - 20)
    : Math.min(390, window.innerHeight - 16);

  let top = rect.bottom + 8;
  if (top + cardH > window.innerHeight - margin) {
    top = Math.max(margin, rect.top - cardH - 8);
  }
  let left = rect.left;
  if (left + cardW > window.innerWidth - margin) {
    left = Math.max(margin, window.innerWidth - cardW - margin);
  }
  cardEl.style.top = `${Math.round(top)}px`;
  cardEl.style.left = `${Math.round(Math.max(margin, left))}px`;
}

function showPreviewFor(linkEl) {
  if (!linkEl) return;
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }
  const target = linkEl.dataset.alTarget || 'molecule-library';
  const query = linkEl.dataset.alQuery || linkEl.textContent.trim();
  const isPh = linkEl.dataset.alPlaceholder === '1';
  const cfg = ARTIFACT_TARGETS[target];
  if (!cfg) return;

  const card = ensureHoverCard();
  const badge = card.querySelector('[data-al-badge]');
  const titleEl = card.querySelector('[data-al-title]');
  const openBtn = card.querySelector('[data-al-open]');
  const loading = card.querySelector('[data-al-loading]');
  const frame = card.querySelector('[data-al-frame]');

  badge.textContent = isPh ? `${cfg.labelZh} · 占位` : cfg.labelZh;
  badge.classList.toggle('is-ph', isPh);
  titleEl.textContent = query;
  openBtn.href = buildTargetUrl(target, query, { embed: false, placeholder: isPh });

  const embedUrl = buildTargetUrl(target, query, { embed: true, placeholder: isPh });
  if (currentEmbedUrl !== embedUrl) {
    currentEmbedUrl = embedUrl;
    loading.classList.remove('hidden');
    frame.src = embedUrl;
  }

  card.classList.remove('hidden');
  positionCardNear(linkEl);
}

function clearHoverOpenTimer() {
  if (hoverOpenTimer) {
    clearTimeout(hoverOpenTimer);
    hoverOpenTimer = null;
  }
}

function scheduleShowCard(linkEl, delayMs = 240) {
  clearHoverOpenTimer();
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }
  if (!linkEl) return;
  if (delayMs <= 0) {
    showPreviewFor(linkEl);
    return;
  }
  hoverOpenTimer = setTimeout(() => {
    hoverOpenTimer = null;
    if (hoveredLinkEl === linkEl && linkEl.isConnected) {
      showPreviewFor(linkEl);
    }
  }, delayMs);
}

function scheduleHideCard() {
  clearHoverOpenTimer();
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    hideCardNow();
  }, 240);
}

function hideCardNow() {
  clearHoverOpenTimer();
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }
  if (cardEl) cardEl.classList.add('hidden');
}

export function initArtifactLinks({ baseRoot = '../', fromArtifact = 'vocab-test', theme = 'dark', lang = 'zh' } = {}) {
  runtimeOpts = { baseRoot, fromArtifact, theme, lang };
  ensureStylesheet();
  document.querySelectorAll('[data-al-target]').forEach((linkEl) => {
    const target = linkEl.dataset.alTarget;
    const query = linkEl.dataset.alQuery || linkEl.textContent.trim();
    const placeholder = linkEl.dataset.alPlaceholder === '1';
    linkEl.href = buildTargetUrl(target, query, { embed: false, placeholder });
  });
  if (initialized) return;
  initialized = true;

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Control' || e.key === 'Meta') {
      ctrlDown = true;
      if (hoveredLinkEl) scheduleShowCard(hoveredLinkEl, 0);
    } else if (e.key === 'Escape') {
      hideCardNow();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'Control' || e.key === 'Meta') {
      ctrlDown = false;
    }
  });

  window.addEventListener('blur', () => {
    ctrlDown = false;
    clearHoverOpenTimer();
  });

  document.addEventListener('pointerover', (e) => {
    const link = e.target?.closest?.('[data-al-target]');
    if (!link) return;
    hoveredLinkEl = link;
    const instant = e.ctrlKey || e.metaKey || ctrlDown;
    scheduleShowCard(link, instant ? 0 : 240);
  });

  document.addEventListener('pointerout', (e) => {
    const link = e.target?.closest?.('[data-al-target]');
    if (!link) return;
    if (e.relatedTarget && link.contains(e.relatedTarget)) return;
    clearHoverOpenTimer();
    if (hoveredLinkEl === link) hoveredLinkEl = null;
    scheduleHideCard();
  });

  document.addEventListener('click', (e) => {
    const link = e.target?.closest?.('[data-al-target]');
    if (!link) return;
    hideCardNow();
  });
}
