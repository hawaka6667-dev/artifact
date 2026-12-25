import { INITIAL_DECK } from '../data/astronomy_deck.js';
import { LUNAR_DECK } from '../data/lunar_deck.js';
import { REGIONS_DECK } from '../data/regions_deck.js';
import { NEURO_DECK } from '../data/neuro_deck.js';
import { LATEX_DECK, LATEX_CAT4_LEXICON } from '../data/latex_deck.js?v=0.41.15';
import { CLAUDE_DECK } from '../data/claude_deck.js';
import { METEO_DECK } from '../data/meteo_deck.js';
import { ACADEMIC_DECK } from '../data/academic_deck.js';
import { LEXICON } from '../data/lexicon_enriched.js';
import { AUDIO_MANIFEST } from '../data/audio_manifest.js';
import { APP_VERSION } from './version.js?v=0.41.15';
import { I18N, tr } from './i18n.js?v=0.41.9';
import { getFormulasForCard, texToMathML } from './latex_formulas.js?v=0.41.15';
import {
  STUBBORN_FORGOT_THRESHOLD,
  STUBBORN_FUZZY_THRESHOLD,
  applyReview,
  buildStudyQueue,
  computeDiagnostics,
  computeRunStats,
  createDefaultState,
  dismissStubbornFlag,
  formatIntervalLabel,
  getCardProgress,
  getIntradayEntry,
  loadState,
  pickNextStudyCard,
  previewButtonHints,
  resetProgressScope,
  restoreReviewSnapshot,
  saveState,
  todayKey,
} from './srs.js?v=0.40.3';
import {
  describeActiveUkVoice,
  getAudioSequence,
  playGradeChime,
  speakSentence,
  speakTerm,
  stopAllAudio,
} from './speech.js?v=0.40.3';
import { BOOK_TO_DOMAIN, DOMAIN_PROFILES, enrichDomainWord, fetchEnglishSemanticStory, fetchWordIllustrations } from './corpora.js?v=0.40.0';
import { decodeHtmlEntities, renderRubySentenceHtml } from './reading.js?v=0.39.1';
import { deckSearchTokens, scoreDeckSearch } from './deck_search.js?v=0.41.12';
import { normalizeCardNeg } from './card_forms.js?v=0.41.12';
import {
  createArtifactLinkEl,
  initArtifactLinks,
  linkifyArtifactTerms,
  resolveChemTerm,
} from '../../shared/artifact-link.js';

function uiLang() {
  return state.uiLang === 'zh' ? 'zh' : 'en';
}

function getBookCfg(bookId) {
  const lang = uiLang();
  const names = tr(lang, 'bookNames');
  const cats = tr(lang, 'bookCats');
  return {
    id: bookId,
    name: names[bookId] || bookId,
    runs: cats[bookId] || cats.astro,
  };
}

function getBookRuns(bookId = activeBook) {
  const runsCfg = getBookCfg(bookId).runs || {};
  const keys = Object.keys(runsCfg)
    .filter((k) => /^\d+$/.test(k))
    .sort((a, b) => Number(a) - Number(b));
  return keys.length ? keys : ['1', '2', '3'];
}

function isValidBookRun(runVal, bookId = activeBook) {
  const s = String(runVal || '');
  return s === 'all' || getBookRuns(bookId).includes(s);
}

const BOOKS = {
  astro: { id: 'astro', name: '天文星辰', runs: I18N.zh.bookCats.astro },
  lunar: { id: 'lunar', name: '月球地形', runs: I18N.zh.bookCats.lunar },
  regions: { id: 'regions', name: '国家与地区', runs: I18N.zh.bookCats.regions },
  neuro: { id: 'neuro', name: '梦境与神经', runs: I18N.zh.bookCats.neuro },
  latex: { id: 'latex', name: 'LaTeX 符号', runs: I18N.zh.bookCats.latex },
  claude: { id: 'claude', name: 'Claude 补充词', runs: I18N.zh.bookCats.claude },
  meteo: { id: 'meteo', name: '大气与观星气象', runs: I18N.zh.bookCats.meteo },
  academic: { id: 'academic', name: '学术研究核心', runs: I18N.zh.bookCats.academic },
};

const EXTERNAL_DICTS = [
  { name: '必应词典', sub: 'Bing Dict', url: (w) => `https://cn.bing.com/dict/search?q=${encodeURIComponent(w)}` },
  { name: '科林斯', sub: 'Collins', url: (w) => `https://www.collinsdictionary.com/dictionary/english/${encodeURIComponent(w.toLowerCase().replace(/\s+/g, '-'))}` },
  { name: '剑桥词典', sub: 'Cambridge', url: (w) => `https://dictionary.cambridge.org/dictionary/english-chinese-simplified/${encodeURIComponent(w.toLowerCase().replace(/\s+/g, '-'))}` },
  { name: '词源词典', sub: 'Etymonline', url: (w) => `https://www.etymonline.com/search?q=${encodeURIComponent(w)}` },
  { name: '牛津高阶', sub: 'Oxford', url: (w) => `https://www.oxfordlearnersdictionaries.com/definition/english/${encodeURIComponent(w.toLowerCase().replace(/\s+/g, '-'))}` },
  { name: '金山词霸', sub: 'iCIBA', url: (w) => `https://www.iciba.com/word?w=${encodeURIComponent(w)}` },
  { name: '有道词典', sub: 'Youdao', url: (w) => `https://dict.youdao.com/result?word=${encodeURIComponent(w)}&lang=en` },
  { name: '海词词典', sub: 'Dict.cn', url: (w) => `https://dict.cn/${encodeURIComponent(w)}` },
  { name: '韦氏词典', sub: 'Merriam', url: (w) => `https://www.merriam-webster.com/dictionary/${encodeURIComponent(w)}` },
  { name: '朗文词典', sub: 'Longman', url: (w) => `https://www.ldoceonline.com/dictionary/${encodeURIComponent(w.toLowerCase().replace(/\s+/g, '-'))}` },
];

const ASTRO_CARDS = INITIAL_DECK.map((c) => ({ ...c, book: 'astro' }));
const LUNAR_CARDS = LUNAR_DECK.map((c) => ({ ...c, book: 'lunar' }));
const REGIONS_CARDS = REGIONS_DECK.map((c) => ({ ...c, book: 'regions' }));
const NEURO_CARDS = NEURO_DECK.map((c) => ({ ...c, book: 'neuro' }));
const LATEX_CARDS = LATEX_DECK.map((c) => ({ ...c, book: 'latex' }));
const CLAUDE_CARDS = CLAUDE_DECK.map((c) => ({ ...c, book: 'claude' }));
const METEO_CARDS = METEO_DECK.map((c) => ({ ...c, book: 'meteo' }));
const ACADEMIC_CARDS = ACADEMIC_DECK.map((c) => ({ ...c, book: 'academic' }));

const BOOK_CARD_MAP = {
  astro: ASTRO_CARDS,
  lunar: LUNAR_CARDS,
  regions: REGIONS_CARDS,
  neuro: NEURO_CARDS,
  latex: LATEX_CARDS,
  claude: CLAUDE_CARDS,
  meteo: METEO_CARDS,
  academic: ACADEMIC_CARDS,
};

const state = loadState();
const latexCategoryById = new Map(LATEX_CARDS.map((card) => [card.id, card.run]));
for (const entry of state.intraday || []) {
  const nextRun = latexCategoryById.get(entry.id);
  if (entry.book === 'latex' && nextRun) entry.run = nextRun;
}
let activeBook = BOOK_CARD_MAP[state.activeBook] ? state.activeBook : 'astro';
let activeView = ['study', 'deck', 'stats', 'import', 'ref'].includes(state.activeView) ? state.activeView : 'study';
let activeRun = state.activeRun || '1';
let starDirection = state.starDirection === 'bayer-to-star' ? 'bayer-to-star' : 'star-to-bayer';
let currentCard = null;
let stage = state.activeStage === 'detail' ? 'detail' : 'recall'; // 'recall' (confirm Space) | 'detail' (grade 1/2/3)
let interpEditorOpen = false;
let interpOptsOpen = false;
let expandedOverflowCardId = null;
let actionHistory = [];
let autoExampleTimer = null;
let pendingAudioUnlock = false;
let lastSpokenExampleCardId = null;
let lastSpokenExampleIdx = -1;
let formulaPreviewCardId = null;
let formulaPreviewIdx = 0;
let deckVisibleLimit = 300;
let lastFilteredDeckCards = [];
let deckLayout = state.deckFilters?.layout === 'grid' ? 'grid' : 'list';
const clampDeckGridSize = (v) =>
  typeof v === 'number' && !Number.isNaN(v) ? Math.min(360, Math.max(190, Math.round(v))) : 250;
let deckGridSize = clampDeckGridSize(state.deckFilters?.gridSize);
const collapsedDeckGroups = new Set();
let isApplyingRoute = false;
let sessionOverrideQueue = null;
let lastGradedId = null;
let recentCardIds = [];
let consecutiveIntraday = 0;
let cardZhPeek = false;
let cardZhPeekCardId = null;
let illusFetchSeq = 0;
let illusPrefetchTimer = null;
const ILLUSTRATION_CACHE_VERSION = 3;
const SEMANTIC_STORY_CACHE_VERSION = 4;
const DOMAIN_CUE_CACHE_VERSION = 1;
const illusInFlight = new Map();
const semanticStoryInFlight = new Map();
const domainCuesInFlight = new Map();
const warmedIllusUrls = new Set();
const brokenIllusUrls = new Set();

const SETTINGS_COPY = {
  zh: {
    tabAppearance: '◫ 外观',
    tabHints: '◐ 提示',
    tabCard: '▣ 卡片',
    tabMedia: '▧ 配图',
    tabAudio: '♪ 音频',
    tabStudy: '↻ 学习',
    tabDicts: '↗ 词典',
    title: '学习偏好',
    subtitle: '调整提示强度、阅读信息、配图与发音，所有更改会立即生效。',
    interfaceTitle: '界面与阅读',
    interfaceSub: '语言、皮肤和文字大小',
    languageSub: '切换界面文案',
    themeSub: '选择更适合当前环境的阅读主题',
    fontSub: '只调整释义和例句，不影响页面布局',
    translationSub: '先用英文回忆，需要时再揭晓中文',
    translationModeSub: '从纯英文到完整双语，选择更接近当前水平的模式',
    tapPeekSub: '只显示当前点击的译文，其他内容保持遮蔽',
    hoverPeekSub: '仅桌面端；鼠标离开后重新遮蔽',
    glossSub: '在例句难词上方补充短提示',
    glossType: '提示内容',
    glossTypeSub: '选择英文释义、中文微注或关闭',
    densitySub: '每句出现多少条辅助提示',
    color: '提示颜色',
    colorSub: '提高辨识度',
    shortcutG: '快捷键 G',
    cardSub: '控制正面与详情页的内容密度',
    ipaSub: '在答题前显示 IPA',
    respellSub: '用近似拼写辅助发音',
    sourceSub: '保留语料来源标签',
    highlightSub: '在上下文中标出当前单词',
    structureSub: '用颜色、粗斜体和波浪线标记结构',
    metaSub: '展开提示后的底部补充信息',
    tagsSub: '在顶部显示更多标签',
    posSub: '选择英文缩写或中文标签',
    mediaTitle: '配图',
    mediaSub: '控制自动联网图片的显示时机',
    illustrationSub: '为合适的词条补充视觉线索',
    illustrationStageSub: '选择提示层显示或从卡片正面显示',
    audioTitle: '发音与音频',
    audioSub: '自动播放、音效与声音来源',
    autoplaySub: '进入下一张卡片时播放',
    autoplayExampleSub: '切词或展开提示后随机播放例句',
    soundEffectsSub: '按 1、2、3 评分时给予简短反馈',
    voiceSub: '选择主播模型、词典音源或浏览器语音',
    studyTitle: '学习流程',
    studySub: '调整队列穿插和记忆信息',
    orderSub: '控制新词、复习和随机顺序',
    fuzzySub: '多次模糊后结词，减少重复压力',
    historySub: '在答案前显示复习次数与上次间隔',
    dictSub: '用权威词典继续查证当前单词',
  },
  en: {
    tabAppearance: '◫ Appearance',
    tabHints: '◐ Hints',
    tabCard: '▣ Card',
    tabMedia: '▧ Images',
    tabAudio: '♪ Audio',
    tabStudy: '↻ Study',
    tabDicts: '↗ Dictionaries',
    title: 'Study Preferences',
    subtitle: 'Tune recall support, card detail, images, and audio. Changes apply immediately.',
    interfaceTitle: 'Interface & Reading',
    interfaceSub: 'Language, theme, and text size',
    languageSub: 'Switch interface copy',
    themeSub: 'Choose a theme for the current environment',
    fontSub: 'Adjust definitions and examples without changing the page layout',
    translationSub: 'Recall in English first, then reveal Chinese when needed',
    translationModeSub: 'Choose the level of bilingual support for your current goal',
    tapPeekSub: 'Reveal only the translation you tap; the rest stays concealed',
    hoverPeekSub: 'Desktop only; conceal again when the pointer leaves',
    glossSub: 'Add short hints above difficult words in examples',
    glossType: 'Hint Content',
    glossTypeSub: 'Choose English, Chinese, or no inline hints',
    densitySub: 'How many hints appear in each sentence',
    color: 'Hint Color',
    colorSub: 'Choose a color that stands out clearly',
    shortcutG: 'Keyboard shortcut G',
    cardSub: 'Control the density of the card front and detail view',
    ipaSub: 'Show IPA before answering',
    respellSub: 'Use approximate spelling to support pronunciation',
    sourceSub: 'Keep source labels on example sentences',
    highlightSub: 'Mark the current word inside its context',
    structureSub: 'Use color, emphasis, and underlines to mark sentence structure',
    metaSub: 'Show supplemental information below expanded hints',
    tagsSub: 'Add more labels to the top of the card',
    posSub: 'Choose English abbreviations or Chinese labels',
    mediaTitle: 'Illustrations',
    mediaSub: 'Control when web images appear',
    illustrationSub: 'Add visual cues to suitable entries',
    illustrationStageSub: 'Show images in the hint layer or directly on the card front',
    audioTitle: 'Pronunciation & Audio',
    audioSub: 'Automatic playback, effects, and voice source',
    autoplaySub: 'Play after moving to the next card',
    autoplayExampleSub: 'Randomly play an example after switching or expanding hints',
    soundEffectsSub: 'Play a short confirmation after grading with 1, 2, or 3',
    voiceSub: 'Choose a host model, dictionary audio, or browser voice',
    studyTitle: 'Study Flow',
    studySub: 'Adjust queue interleaving and memory information',
    orderSub: 'Control the mix of new words, reviews, and random order',
    fuzzySub: 'Let repeated fuzzy reviews graduate to reduce repetition',
    historySub: 'Show review count and previous interval before reveal',
    dictSub: 'Continue checking the current word in a trusted dictionary',
  },
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function allCardsAllBooks() {
  return [...ASTRO_CARDS, ...LUNAR_CARDS, ...REGIONS_CARDS, ...NEURO_CARDS, ...LATEX_CARDS, ...CLAUDE_CARDS, ...METEO_CARDS, ...ACADEMIC_CARDS, ...(state.customCards || [])];
}

function cardsForBook(bookId) {
  const custom = (state.customCards || []).filter((c) => (c.book || 'astro') === bookId);
  const base = BOOK_CARD_MAP[bookId] || [];
  return [...base, ...custom];
}

function activeBookCards() {
  return cardsForBook(activeBook);
}

function isCardFavorite(cardOrId) {
  const id = typeof cardOrId === 'string' ? cardOrId : cardOrId?.id;
  return Boolean(id && (state.favoriteCardIds || []).includes(id));
}

function favoriteCardsAllBooks() {
  const ids = new Set(state.favoriteCardIds || []);
  return allCardsAllBooks().filter((card) => ids.has(card.id));
}

function syncFavoriteUi() {
  const count = favoriteCardsAllBooks().length;
  const countEl = $('#favorites-count-badge');
  if (countEl) countEl.textContent = String(count);
  const button = $('#btn-toggle-favorite');
  if (button && currentCard) {
    const active = isCardFavorite(currentCard);
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
    button.textContent = active ? '★' : '☆';
    const label = tr(uiLang(), active ? 'favoriteRemove' : 'favoriteAdd');
    button.setAttribute('aria-label', label);
    button.title = label;
  }
}

function toggleCardFavorite(card = currentCard) {
  if (!card?.id) return;
  const favorites = new Set(state.favoriteCardIds || []);
  if (favorites.has(card.id)) favorites.delete(card.id);
  else favorites.add(card.id);
  state.favoriteCardIds = [...favorites];
  saveState(state);
  syncFavoriteUi();
  if (activeView === 'deck') renderDeckList();
}

function findCardById(id) {
  return allCardsAllBooks().find((c) => c.id === id) || null;
}

function getLex(card) {
  return (state.customLexicon && state.customLexicon[card.word]) || LEXICON[card.word] || LATEX_CAT4_LEXICON[card.word] || {};
}

function escapeHtml(str) {
  return decodeHtmlEntities(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

const GREEK_ALPHABET_INFO = {
  alpha: { upper: 'Α', lower: 'α', upperCmd: 'A', lowerCmd: '\\alpha', en: 'A / a' },
  beta: { upper: 'Β', lower: 'β', upperCmd: 'B', lowerCmd: '\\beta', en: 'B / b' },
  gamma: { upper: 'Γ', lower: 'γ', upperCmd: '\\Gamma', lowerCmd: '\\gamma', en: 'G / g (Latin C, G)' },
  delta: { upper: 'Δ', lower: 'δ', upperCmd: '\\Delta', lowerCmd: '\\delta', en: 'D / d' },
  epsilon: { upper: 'Ε', lower: 'ϵ', upperCmd: 'E', lowerCmd: '\\epsilon', en: 'E / e' },
  varepsilon: { upper: 'Ε', lower: 'ε', upperCmd: 'E', lowerCmd: '\\varepsilon', en: 'E / e (lunate)' },
  zeta: { upper: 'Ζ', lower: 'ζ', upperCmd: 'Z', lowerCmd: '\\zeta', en: 'Z / z' },
  eta: { upper: 'Η', lower: 'η', upperCmd: 'H', lowerCmd: '\\eta', en: 'H / ē (long e)' },
  theta: { upper: 'Θ', lower: 'θ', upperCmd: '\\Theta', lowerCmd: '\\theta', en: 'Th / th' },
  vartheta: { upper: 'Θ', lower: 'ϑ', upperCmd: '\\Theta', lowerCmd: '\\vartheta', en: 'Th / th (script)' },
  iota: { upper: 'Ι', lower: 'ι', upperCmd: 'I', lowerCmd: '\\iota', en: 'I / i' },
  kappa: { upper: 'Κ', lower: 'κ', upperCmd: 'K', lowerCmd: '\\kappa', en: 'K / k' },
  lambda: { upper: 'Λ', lower: 'λ', upperCmd: '\\Lambda', lowerCmd: '\\lambda', en: 'L / l' },
  mu: { upper: 'Μ', lower: 'μ', upperCmd: 'M', lowerCmd: '\\mu', en: 'M / m' },
  nu: { upper: 'Ν', lower: 'ν', upperCmd: 'N', lowerCmd: '\\nu', en: 'N / n' },
  xi: { upper: 'Ξ', lower: 'ξ', upperCmd: '\\Xi', lowerCmd: '\\xi', en: 'X / x' },
  pi: { upper: 'Π', lower: 'π', upperCmd: '\\Pi', lowerCmd: '\\pi', en: 'P / p' },
  rho: { upper: 'Ρ', lower: 'ρ', upperCmd: 'P', lowerCmd: '\\rho', en: 'R / r' },
  sigma: { upper: 'Σ', lower: 'σ', upperCmd: '\\Sigma', lowerCmd: '\\sigma', en: 'S / s (final ς)' },
  tau: { upper: 'Τ', lower: 'τ', upperCmd: 'T', lowerCmd: '\\tau', en: 'T / t' },
  upsilon: { upper: 'Υ', lower: 'υ', upperCmd: '\\Upsilon', lowerCmd: '\\upsilon', en: 'U, Y / u, y' },
  phi: { upper: 'Φ', lower: 'ϕ', upperCmd: '\\Phi', lowerCmd: '\\phi', en: 'Ph / ph' },
  varphi: { upper: 'Φ', lower: 'φ', upperCmd: '\\Phi', lowerCmd: '\\varphi', en: 'Ph / ph (open)' },
  chi: { upper: 'Χ', lower: 'χ', upperCmd: 'X', lowerCmd: '\\chi', en: 'Ch, Kh / kh' },
  psi: { upper: 'Ψ', lower: 'ψ', upperCmd: '\\Psi', lowerCmd: '\\psi', en: 'Ps / ps' },
  omega: { upper: 'Ω', lower: 'ω', upperCmd: '\\Omega', lowerCmd: '\\omega', en: 'O / ō (long o)' },
};

const BOOK_ORDER = ['astro', 'lunar', 'regions', 'neuro', 'latex', 'claude', 'meteo', 'academic'];

const WORD_ABBR_INFO = {
  // Acronyms / abbreviations -> full expansion (so user immediately knows what it abbreviates)
  dlpfc: { zh: '缩写 · Dorsolateral Prefrontal Cortex', en: 'Expands: Dorsolateral Prefrontal Cortex' },
  vmpfc: { zh: '缩写 · Ventromedial Prefrontal Cortex', en: 'Expands: Ventromedial Prefrontal Cortex' },
  'rem sleep': { zh: 'REM = Rapid Eye Movement', en: 'REM = Rapid Eye Movement' },
  'pgo waves': { zh: 'PGO = Ponto-Geniculo-Occipital', en: 'PGO = Ponto-Geniculo-Occipital' },
  gabaergic: { zh: 'GABA = Gamma-Aminobutyric Acid', en: 'GABA = Gamma-Aminobutyric Acid' },

  // Full terms -> standard abbreviation
  'prefrontal cortex': { zh: 'Abbr · PFC', en: 'Abbr · PFC' },
  'default mode network': { zh: 'Abbr · DMN', en: 'Abbr · DMN' },
  'anterior cingulate cortex': { zh: 'Abbr · ACC', en: 'Abbr · ACC' },
  'locus coeruleus': { zh: 'Abbr · LC', en: 'Abbr · LC' },
  'ventral tegmental area': { zh: 'Abbr · VTA', en: 'Abbr · VTA' },
  'suprachiasmatic nucleus': { zh: 'Abbr · SCN', en: 'Abbr · SCN' },
  'slow-wave sleep': { zh: 'Abbr · SWS / N3', en: 'Abbr · SWS / N3' },
  'sharp-wave ripple': { zh: 'Abbr · SWR', en: 'Abbr · SWR' },
  polysomnography: { zh: 'Abbr · PSG', en: 'Abbr · PSG' },
  electroencephalography: { zh: 'Abbr · EEG', en: 'Abbr · EEG' },
  'signal-to-noise ratio': { zh: 'Abbr · SNR', en: 'Abbr · SNR' },
  'united arab emirates': { zh: 'Abbr · UAE', en: 'Abbr · UAE' },
  'papua new guinea': { zh: 'Abbr · PNG', en: 'Abbr · PNG' },
  'large magellanic cloud': { zh: 'Abbr · LMC', en: 'Abbr · LMC' },
  'small magellanic cloud': { zh: 'Abbr · SMC', en: 'Abbr · SMC' },
  'sagittarius a*': { zh: 'Abbr · Sgr A*', en: 'Abbr · Sgr A*' },
  'cygnus x-1': { zh: 'Abbr · Cyg X-1', en: 'Abbr · Cyg X-1' },
};

function getDeckTitleAndAbbr(card, lang) {
  const src = String(card?.abbrSource || '').trim();
  const eqIdx = src.indexOf(' = ');
  if (eqIdx > 0) {
    return {
      title: src.slice(eqIdx + 3).trim(),
      abbrChip: src.slice(0, eqIdx).trim(),
    };
  }
  if (src) {
    return { title: card.word, abbrChip: '' };
  }
  const badge = card.kind !== 'latex' ? getCardAbbrBadgeText(card, lang) : '';
  return { title: card.word, abbrChip: badge };
}

function getCardAbbrBadgeText(card, lang) {
  if (!card) return '';
  if (card.abbrSource) {
    const eqIdx = card.abbrSource.indexOf(' = ');
    if (eqIdx > 0) return card.abbrSource.slice(0, eqIdx).trim();
    return '';
  }
  if (card.abbr) {
    return `Abbr · ${card.abbr}`;
  }
  const hit = WORD_ABBR_INFO[String(card.word || '').trim().toLowerCase()];
  if (hit) {
    return lang === 'en' ? hit.en : hit.zh;
  }
  return '';
}

function getNextCategoryTarget() {
  const curIdx = BOOK_ORDER.indexOf(activeBook);
  const runs = getBookRuns(activeBook);
  if (activeRun !== 'all') {
    const startIdx = Math.max(0, runs.indexOf(String(activeRun)));
    const curCards = activeBookCards();
    const curStats = computeRunStats(curCards, state);
    for (let i = startIdx + 1; i < runs.length; i++) {
      const r = runs[i];
      if ((curStats[r]?.fresh || 0) + (curStats[r]?.dueNow || 0) > 0) {
        return { book: activeBook, run: r, label: getBookCfg(activeBook).runs[r], isBookSwitch: false };
      }
    }
    if (startIdx + 1 < runs.length) {
      const r = runs[startIdx + 1];
      return { book: activeBook, run: r, label: getBookCfg(activeBook).runs[r], isBookSwitch: false };
    }
  }
  if (BOOK_ORDER.length > 1) {
    for (let offset = 1; offset < BOOK_ORDER.length; offset++) {
      const nextBook = BOOK_ORDER[(Math.max(0, curIdx) + offset) % BOOK_ORDER.length];
      const nextStats = computeRunStats(cardsForBook(nextBook), state);
      for (const r of getBookRuns(nextBook)) {
        if ((nextStats[r]?.fresh || 0) + (nextStats[r]?.dueNow || 0) > 0) {
          return {
            book: nextBook,
            run: r,
            label: `${getBookCfg(nextBook).name} · ${getBookCfg(nextBook).runs[r]}`,
            isBookSwitch: true,
          };
        }
      }
    }
    const fallbackBook = BOOK_ORDER[(Math.max(0, curIdx) + 1) % BOOK_ORDER.length];
    return { book: fallbackBook, run: '1', label: getBookCfg(fallbackBook).name, isBookSwitch: true };
  }
  return null;
}

function buildTargetRegex(word, card = null) {
  const negForms = card?.kind === 'latex' ? normalizeCardNeg(card) : [];
  if (card?.kind === 'latex' && (card.cloakRegex || negForms.length)) {
    try {
      const escWord = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\ /g, '\\s+');
      const patterns = [
        card.cloakRegex,
        ...negForms.flatMap((form) => [
          form.cloakRegex,
          form.word ? form.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\ /g, '\\s+') : '',
          ...form.aliases
            .filter((alias) => !alias.startsWith('\\'))
            .map((alias) => alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\ /g, '\\s+')),
        ]),
        `\\b${escWord}\\b`,
      ].filter(Boolean);
      if (patterns.length) return new RegExp(`(?:${patterns.join('|')})`, 'gi');
    } catch {
      // Fallback cleanly to standard matcher if custom regex fails
    }
  }
  const esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const flex = esc
    .replace(/e$/i, '[eéèê]')
    .replace(/a/gi, '[aä]')
    .replace(/o/gi, '[oö]')
    .replace(/\\-/g, '[- ]')
    .replace(/\\ /g, '\\s+');
  if (word.includes(' ') || word.includes('-')) {
    return new RegExp(`\\b(${flex}[a-z]*)\\b`, 'gi');
  }
  const stem = word.length > 3 && /e$/i.test(word) ? esc.slice(0, -1) : esc;
  return new RegExp(`\\b(${flex}[a-z]*|${stem}(?:s|es|ed|d|ing|ingly|ation))\\b`, 'gi');
}

function extractChineseTokens(card, lex) {
  const rawPieces = [
    card.zh || '',
    ...(lex.ec || []).map((s) => s.tran || ''),
    ...(lex.collins || []).map((s) => s.tran || ''),
  ];
  const tokens = new Set();
  for (const piece of rawPieces) {
    const cleaned = piece.replace(/（[^）]*）|\([^)]*\)/g, ' ');
    for (const seg of cleaned.split(/[；，。、/·\s:：;!?！？【】\[\]]+/)) {
      const zhOnly = seg.replace(/[^\u4e00-\u9fff]/g, '');
      if (zhOnly.length >= 2 && zhOnly.length <= 8) {
        tokens.add(zhOnly);
      }
      if (zhOnly.length >= 3) {
        tokens.add(zhOnly.slice(-2));
        tokens.add(zhOnly.slice(0, 2));
        if (zhOnly.includes('切') && zhOnly.includes('丝')) tokens.add('切丝');
      }
    }
  }
  return Array.from(tokens).sort((a, b) => b.length - a.length).slice(0, 18);
}

function highlightChinese(zhSentence, card, lex) {
  const out = escapeHtml(zhSentence);
  const tokens = extractChineseTokens(card, lex);
  const matched = tokens.filter((tok) => out.includes(tok));
  if (!matched.length) return out;
  const esc = matched.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  return out.replace(new RegExp(`(${esc})`, 'g'), '<mark>$1</mark>');
}

function buildContextFallbackExamples(card) {
  if (card.kind === 'constellation') {
    const stars = card.stars?.length ? ` containing ${card.stars.map((s) => `${s.word} (${s.bayerShort})`).slice(0, 3).join(', ')}` : '';
    return [
      {
        source: '',
        en: `Tonight astronomers can locate the constellation ${card.word} (abbr. ${card.abbr})${stars}.`,
        zh: `今晚天文学家可以观测${card.zh}（缩写 ${card.abbr}）。`,
      },
      {
        source: '',
        en: `Bright stars inside ${card.word} carry the Latin genitive ${card.genitive} in Bayer designations.`,
        zh: `${card.zh}内的亮星在拜耳命名法中使用属格 ${card.genitive}。`,
      },
    ];
  }
  if (card.kind === 'star') {
    return [
      {
        source: '',
        en: `${card.word} shines at apparent magnitude ${card.mag} within the constellation ${card.constellation}.`,
        zh: `${card.zh}在${card.constellationZh}中以视星等 ${card.mag} 闪耀。`,
      },
      {
        source: '',
        en: `Astronomers catalog ${card.word} as ${card.bayerFull} (${card.bayerShort}).`,
        zh: `天文学家将${card.zh}编目为 ${card.bayerFull}（${card.bayerShort}）。`,
      },
    ];
  }
  if (card.kind === 'claude-verb') {
    return [
      {
        source: '',
        en: `In this context, to ${card.word} means to ${(card.en || card.zh || '').replace(/^To\s+/i, '')}`,
        zh: `在该语境中，${card.word} 表示“${card.zh}”。`,
      },
    ];
  }
  const lex = getLex(card);
  const englishDefinition = String(card.en || '').trim();
  const semanticDefinition = (lex.ee || [])
    .map((item) => String(item?.tran || '').trim())
    .find((text) => text && /[A-Za-z]{3}/.test(text));
  const normalizedSemanticDefinition = semanticDefinition
    ?.replace(/^.*?\s+—\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
  const out = [];
  const add = (en, zh = '') => {
    const clean = String(en || '').replace(/\s+/g, ' ').trim();
    if (!clean || out.some((item) => item.en === clean)) return;
    out.push({ source: 'EN→EN Definition', en: clean, zh });
  };
  if (englishDefinition) add(englishDefinition, card.zh || '');
  if (normalizedSemanticDefinition) add(normalizedSemanticDefinition, card.zh || '');
  if (!out.length && card.catalogType) {
    add(`${card.word} is a ${card.catalogType} term used in ${card.host || 'this learning domain'}.`, card.zh || '');
  }
  return out.slice(0, 2);
}

function cleanDisplaySource(src) {
  const s = String(src || '').trim();
  if (!s || /^(Context|Astro Ref|Dict|Corpus|语境参考|天文参考)$/i.test(s)) return '';
  return s;
}

function classifyExampleSource(src) {
  const s = cleanDisplaySource(src);
  if (!s) return null;
  if (/^(Math Usage|LaTeX Spec|LaTeX Guide|EN→EN Definition|Stem Context|Domain Context|Symbolic Ref|Neuro Glossary|Systems Note)$/i.test(s)) {
    return { kind: 'note', cls: 'src-note', icon: '📝', label: s };
  }
  if (/^(Youdao|Bing|iCIBA|Collins|Cambridge|Dict\.cn|FreeDict)$/i.test(s)) {
    return { kind: 'dict', cls: 'src-dict', icon: '📘', label: s };
  }
  if (/^(PubMed|PubChem|OpenAlex|arXiv|NASA|Apollo|IAU|Science$|Science\s|Nature|JGR|GRL|SLEEP|Bayer|Icarus|ApJ|MNRAS|A&A)/i.test(s)) {
    return { kind: 'paper', cls: 'src-paper', icon: /^(NASA|Apollo|IAU)/i.test(s) ? '🛰' : '📄', label: s };
  }
  if (/^(Lean 4 Docs)$/i.test(s)) {
    return { kind: 'docs', cls: 'src-docs', icon: '📚', label: s };
  }
  if (/^(Culture|Games|Film|Sports|Science ·|Landmark|Tech ·|Math History|Selenography|Geo Atlas)/i.test(s)) {
    return { kind: 'curated', cls: 'src-curated', icon: '✦', label: s };
  }
  return { kind: 'web', cls: 'src-web', icon: '🌐', label: s };
}

function renderExampleSourceBadge(src, lang = uiLang(), pageUrl = '') {
  if (!state.showExSource) return '';
  const info = classifyExampleSource(src);
  if (!info) return '';
  const prefix = info.kind === 'note' ? (lang === 'en' ? 'Note · ' : '内置 · ') : '';
  const titleMap = {
    note: lang === 'en' ? 'Built-in usage note / template (not an external website)' : '内置用法说明 / 语境模板（非外部网站）',
    dict: lang === 'en' ? 'Authoritative dictionary corpus' : '权威词典例句来源',
    paper: lang === 'en' ? 'Academic paper / research / space agency database' : '学术期刊 / 科研机构数据库',
    docs: lang === 'en' ? 'Official technical documentation' : '官方技术文档',
    curated: lang === 'en' ? 'Curated cultural / historical memory cue' : '精选文化 / 史实记忆线索',
    web: lang === 'en' ? 'External encyclopedia / Q&A website' : '外部百科 / 问答网站',
  };
  const content = `${info.icon} ${escapeHtml(prefix + info.label)}`;
  return pageUrl
    ? ` <a class="ex-src-pill ${info.cls}" href="${escapeHtml(pageUrl)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(`${titleMap[info.kind]} · Open source`)}">${content} ↗</a>`
    : ` <span class="ex-src-pill ${info.cls}" title="${escapeHtml(titleMap[info.kind])}">${content}</span>`;
}

const CORE_HIGH_FREQ_ASTRO = new Set([
  'Sun', 'Earth', 'Moon', 'Andromeda', 'Orion', 'Ursa Major', 'Scorpius', 'Leo', 'Taurus', 'Cassiopeia',
  'Cygnus', 'Lyra', 'Aquila', 'Sirius', 'Polaris', 'Vega', 'Betelgeuse', 'nebula', 'galaxy', 'supernova',
  'black hole', 'pulsar', 'quasar', 'orbit', 'eclipse', 'equinox', 'solstice', 'parallax', 'light-year',
  'comet', 'asteroid', 'meteor', 'aurora', 'constellation', 'zodiac', 'planet', 'dwarf planet', 'nova',
  'red giant', 'white dwarf', 'neutron star', 'planetary nebula', 'solar flare', 'celestial sphere',
  'supernova remnant', 'satellite',
]);

const DOMAIN_LUNAR_FEATURES = new Set([
  'Mare Tranquillitatis', 'Mare Imbrium', 'Mare Serenitatis', 'Oceanus Procellarum', 'Mare Crisium',
  'Tycho', 'Copernicus', 'Kepler', 'Aristarchus', 'Plato', 'Clavius', 'Montes Apenninus',
]);

const HIGH_FREQ_REGIONS = new Set([
  'United Arab Emirates', 'Sri Lanka', 'Lithuania', 'Costa Rica', 'Puerto Rico', 'Balkans',
  'Serbia', 'Tunisia', 'Oman', 'Bahamas', 'Papua New Guinea', 'Barbados', 'Angola', 'Mozambique',
]);

const DOMAIN_REGIONS = new Set([
  'Armenia', 'Azerbaijan', 'Bahrain', 'Belize', 'Bosnia and Herzegovina', 'Cabo Verde', 'Chad',
  'El Salvador', 'Gambia', 'Guyana', 'Kyrgyzstan', 'Moldova', 'Monaco', 'Paraguay',
  'Seychelles', 'Sierra Leone', 'Suriname', 'Trinidad and Tobago', 'Uruguay',
]);

function getWordFrequencyProfile(card, lex = getLex(card)) {
  const star = Number(lex?.star || 0);
  const exams = Array.isArray(lex?.exams) ? lex.exams : [];
  const hasGeneralExam = exams.some((t) => /CET4|CET6|考研|TOEFL|IELTS|GRE|高中|GMAT|SAT|TEM/i.test(String(t)));
  const mag = parseFloat(card?.mag);
  const isBrightStar = card?.kind === 'star' && !Number.isNaN(mag) && mag <= 1.5;

  if (
    star >= 2 ||
    hasGeneralExam ||
    card?.kind === 'lunar-term' ||
    card?.freqTier === 'high' ||
    CORE_HIGH_FREQ_ASTRO.has(card?.word) ||
    HIGH_FREQ_REGIONS.has(card?.word)
  ) {
    return { tier: 'high', badgeClass: 'freq-high', i18nKey: 'freqHigh', budget: 4 };
  }
  if (
    star === 1 ||
    card?.kind === 'constellation' ||
    card?.freqTier === 'domain' ||
    isBrightStar ||
    DOMAIN_LUNAR_FEATURES.has(card?.word) ||
    DOMAIN_REGIONS.has(card?.word) ||
    card?.kind === 'claude-verb'
  ) {
    return { tier: 'domain', badgeClass: 'freq-domain', i18nKey: 'freqDomain', budget: 3 };
  }
  return { tier: 'niche', badgeClass: 'freq-niche', i18nKey: 'freqNiche', budget: 2 };
}

function getCardDomainId(card) {
  return card?.domainId || BOOK_TO_DOMAIN[card?.book] || 'general';
}

function getCardDomainProfile(card) {
  return DOMAIN_PROFILES[getCardDomainId(card)] || DOMAIN_PROFILES.general;
}

function scoreExampleCue(ex, card) {
  const en = String(ex?.en || '').trim();
  const src = String(ex?.source || '').trim();
  const domainId = getCardDomainId(card);
  let score = 0;

  if (domainId === 'regions' || domainId === 'history' || domainId === 'econ') {
    if (/Culture ·|Games ·|Film ·|Science ·|Sports ·|Landmark ·|Tech ·/i.test(src)) score += 65;
    else if (/Wiki · (Culture|Sports|Geography|Etymology|History|Economy)|Wikivoyage|History SE|Politics SE|Economics SE/i.test(src)) score += 45;
    else if (/Wikipedia|Geo Atlas/i.test(src)) score += 26;
    else if (/OpenAlex|Collins/i.test(src)) score += 14;
    else if (/Youdao|iCIBA|Bing/i.test(src)) score -= 24;

    if (/, officially the (?:Republic|Kingdom|Principality|State|Federation|Commonwealth|Sultanate|Emirate) of /i.test(en)) {
      score -= 10;
    }
    if (/origin of the word .* is uncertain|origin is unknown|etymology is disputed/i.test(en)) {
      score -= 48;
    }
    if (/etymolog|named after|derived from|archipelago|peninsula|coast|border|sovereign|republic|independence|colonial|empire|kingdom|plateau|mountain|island|Caribbean|Pacific|Atlantic|Indian Ocean|Caucasus|Balkans|UNESCO|capital/i.test(en)) {
      score += 20;
    }
    if (/landmines|evergreen tree|television screens|Safou/i.test(en)) score -= 40;
  } else if (domainId === 'academic') {
    if (/Academia SE|CrossValidated|Philosophy SE|Wiki · (Method|Context)/i.test(src)) score += 44;
    else if (/Wikipedia|OpenAlex/i.test(src)) score += 26;
    if (/hypothesis|empirical|methodolog|validity|reliability|reproducib|inference|statistical|causal|regression|correlat|peer review|falsifiab|epistemolog|paradigm|bias|confound|effect size/i.test(en)) {
      score += 24;
    }
  } else if (domainId === 'neuro') {
    if (/PubMed|Biology SE|Medical SE|CogSci SE|Wiki · (Function|Anatomy)/i.test(src)) score += 44;
    else if (/Wikipedia|Nature|Frontiers|OpenAlex/i.test(src)) score += 26;
    if (/neuron|synap|cortex|hippocamp|amygdala|REM|sleep|dream|cholinergic|dopamin|consolidation|oscillation|attractor|inference|phenomenol/i.test(en)) {
      score += 24;
    }
  } else if (domainId === 'meteo') {
    if (/WMO|METAR|IMO|AMS|Observing|Windy|ALMA|NASA/i.test(src)) score += 45;
    else if (/Meteor|Optics|Radiative|Wikipedia|OpenAlex/i.test(src)) score += 28;
    if (/troposphere|mesosphere|cumulonimbus|nimbostratus|stratus|optical depth|skyglow|mie scattering|cloud base|dew point|airmass|bortle|seeing|transparency/i.test(en)) {
      score += 24;
    }
  } else if (domainId === 'math' || domainId === 'bio' || domainId === 'med' || domainId === 'chem' || domainId === 'cs') {
    if (/PubMed|PubChem|Math SE|Wiki · Math|Biology SE|Chemistry SE|Medical SE|StackOverflow|CS SE|Oxford|Collins/i.test(src)) score += 40;
    else if (/Lean 4 Docs|arXiv|Wikipedia/i.test(src)) score += 34;
    else if (/OpenAlex|LaTeX Spec|Math Usage|EN→EN Definition/i.test(src)) score += 22;
    if (/theorem|proof|operator|gradient|integral|summation|notation|equation|matrix|molecule|synthesis|clinical|protein|cell|algorithm|complexity|reaction|pathway/i.test(en)) score += 22;
  } else {
    if (/Selenography|IAU|Etymology|Apollo|NASA \/ LRO/i.test(src)) score += 45;
    else if (/Bayer|Icarus|Science|Nature|ApJ|MNRAS|A&A|JGR/i.test(src)) score += 30;
    else if (/Collins|Astronomy SE|NASA/i.test(src)) score += 18;
    else if (/Wikipedia|Youdao|Bing|Cambridge|OpenAlex/i.test(src)) score += 10;

    if (/billion years|million years|basalt|ejecta|magma|albedo|regolith|stratigraph|spectral|luminosity|parsec|light-year|supernova|fusion|orbital|binary|crater|rim|basin|concentric|scarp|terraced|multiring|pyroclastic|tectonic/i.test(en)) {
      score += 24;
    }
    if (/Ptolemy|Riccioli|Greek|Latin|Arabic|myth|named after|naming|Apollo|Chang'e|Surveyor|Nectarian|Imbrian|origin|etymology|early astronomers|ancient astronomers/i.test(en)) {
      score += 22;
    }
    if (card?.kind === 'star' && en.toLowerCase().includes((card.bayerShort || '').toLowerCase())) {
      score += 6;
    }
  }

  if (en.length >= 45 && en.length <= 165) score += 14;
  else if (en.length > 210 || en.length < 30) score -= 12;

  // Demote dry academic boilerplate or noisy first-person forum chatter across all domains
  if (/^\(\d+\)|^(We |Our |Here we|This study|In this paper|So far,|It is located in |Nearer the horizon|View of |Edit:|I really |I do enjoy |I know the answer|Furthermore, I tried|Follow-up:)|alpha-maleness|in this image taken by|unacceptable in Algol|Numbers are unacceptable/i.test(en)) {
    score -= 42;
  }
  if (/\s[.,;:]$/.test(en) || /told by me|tell me that/i.test(en)) {
    score -= 14;
  }
  if (/^(In the Bayer catalog|Tonight astronomers|Astronomers catalog)/i.test(en)) {
    score -= 10;
  }
  return score;
}

function getAllExamples(card) {
  const lex = getLex(card);
  const realExamples = Array.isArray(lex.examples) ? lex.examples : [];
  if (realExamples.length >= 2) return realExamples;
  return [...realExamples, ...buildContextFallbackExamples(card)];
}

function getCuratedExamples(card) {
  const lex = getLex(card);
  const freq = getWordFrequencyProfile(card, lex);
  const raw = getAllExamples(card);
  const scored = raw
    .map((ex, idx) => ({ ex, idx, s: scoreExampleCue(ex, card) }))
    .sort((a, b) => b.s - a.s || a.idx - b.idx);

  const deduped = [];
  const seenKeys = new Set();
  for (const item of scored) {
    const sig = String(item.ex.en || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .trim()
      .split(/\s+/)
      .slice(0, 7)
      .join(' ');
    if (sig && seenKeys.has(sig)) continue;
    if (sig) seenKeys.add(sig);
    deduped.push(item.ex);
  }

  return {
    freq,
    all: deduped,
    primary: deduped.slice(0, freq.budget),
    overflow: deduped.slice(freq.budget, freq.budget + 4),
  };
}

function persistSessionPosition() {
  const nextBook = activeBook || 'astro';
  const nextRun = String(activeRun || '1');
  const nextView = activeView || 'study';
  const nextDir = starDirection === 'bayer-to-star' ? 'bayer-to-star' : 'star-to-bayer';
  const nextCardId = currentCard ? currentCard.id : null;
  const nextStage = currentCard && stage === 'detail' ? 'detail' : 'recall';
  const nextOverride = Array.isArray(sessionOverrideQueue) ? sessionOverrideQueue.map((c) => c.id) : [];

  const prevOverride = Array.isArray(state.sessionOverrideIds) ? state.sessionOverrideIds : [];
  const sameOverride =
    prevOverride.length === nextOverride.length && prevOverride.every((id, i) => id === nextOverride[i]);

  if (
    state.activeBook === nextBook &&
    state.activeRun === nextRun &&
    state.activeView === nextView &&
    state.starDirection === nextDir &&
    (state.activeCardId || null) === nextCardId &&
    state.activeStage === nextStage &&
    sameOverride
  ) {
    return;
  }

  state.activeBook = nextBook;
  state.activeRun = nextRun;
  state.activeView = nextView;
  state.starDirection = nextDir;
  state.activeCardId = nextCardId;
  state.activeStage = nextStage;
  state.sessionOverrideIds = nextOverride;
  saveState(state);
}

function syncDeckGridZoomUi() {
  const wrap = $('#deck-density-wrap');
  const slider = $('#deck-grid-zoom');
  const valEl = $('#deck-grid-zoom-val');
  const listEl = $('#deck-list');
  if (wrap) wrap.classList.toggle('hidden', deckLayout !== 'grid');
  if (slider) slider.value = String(deckGridSize);
  if (valEl) valEl.textContent = `${deckGridSize}px`;
  if (listEl) listEl.style.setProperty('--deck-tile-min', `${deckGridSize}px`);
}

function syncDeckLayoutButtons() {
  $$('#deck-layout-switch [data-layout]').forEach((btn) => {
    const active = btn.dataset.layout === deckLayout;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  syncDeckGridZoomUi();
}

function persistDeckFilters() {
  state.deckFilters = {
    search: $('#deck-search')?.value || '',
    run: $('#deck-filter-run')?.value || 'all',
    status: $('#deck-filter-status')?.value || 'all',
    sort: $('#deck-sort')?.value || 'order',
    layout: deckLayout,
    gridSize: deckGridSize,
  };
  saveState(state);
}

function restorePersistedSession() {
  activeBook = BOOK_CARD_MAP[state.activeBook] ? state.activeBook : 'astro';
  const runsCfg = getBookCfg(activeBook).runs || {};
  activeRun = Object.prototype.hasOwnProperty.call(runsCfg, String(state.activeRun)) ? String(state.activeRun) : '1';
  activeView = ['study', 'deck', 'stats', 'import', 'ref'].includes(state.activeView) ? state.activeView : 'study';
  starDirection = state.starDirection === 'bayer-to-star' ? 'bayer-to-star' : 'star-to-bayer';
  stage = state.activeStage === 'detail' ? 'detail' : 'recall';

  $$('#star-direction-wrap .seg-btn').forEach((btn) =>
    btn.classList.toggle('active', btn.dataset.dir === starDirection)
  );

  const df = state.deckFilters || {};
  syncDeckFilterLabels();
  if ($('#deck-search')) $('#deck-search').value = typeof df.search === 'string' ? df.search : '';
  if ($('#deck-filter-run') && isValidBookRun(df.run, activeBook)) {
    $('#deck-filter-run').value = String(df.run);
  } else if ($('#deck-filter-run')) {
    $('#deck-filter-run').value = activeRun;
  }
  if ($('#deck-filter-status') && ['all', 'new', 'learning', 'mastered', 'stubborn', 'favorites'].includes(df.status)) {
    $('#deck-filter-status').value = df.status;
  }
  if ($('#deck-sort') && ['order', 'hard', 'alpha', 'due'].includes(df.sort)) {
    $('#deck-sort').value = df.sort;
  }
  deckLayout = df.layout === 'grid' ? 'grid' : 'list';
  deckGridSize = clampDeckGridSize(df.gridSize);
  syncDeckLayoutButtons();

  const savedOverrideIds = Array.isArray(state.sessionOverrideIds) ? state.sessionOverrideIds : [];
  if (savedOverrideIds.length) {
    const restoredQueue = savedOverrideIds.map((id) => findCardById(id)).filter(Boolean);
    sessionOverrideQueue = restoredQueue.length ? restoredQueue : null;
  } else {
    sessionOverrideQueue = null;
  }

  if (sessionOverrideQueue?.length) {
    currentCard = sessionOverrideQueue.find((c) => c.id === state.activeCardId) || sessionOverrideQueue[0];
  } else if (state.activeCardId) {
    const savedCard = findCardById(state.activeCardId);
    const matchesBook = savedCard && (savedCard.book || 'astro') === activeBook;
    const matchesRun = savedCard && (activeRun === 'all' || Number(savedCard.run) === Number(activeRun) || stage === 'detail');
    if (matchesBook && matchesRun) {
      currentCard = savedCard;
    } else {
      currentCard = null;
      stage = 'recall';
    }
  } else {
    currentCard = null;
    stage = 'recall';
  }
}

function normalizeRouteRun(raw) {
  if (!raw) return null;
  const s = String(raw).trim().toLowerCase();
  if (s === 'all') return 'all';
  const m = s.match(/^(?:cat-)?([1-9])$/);
  return m ? m[1] : null;
}

function normalizeRouteView(raw) {
  if (!raw) return null;
  const s = String(raw).trim().toLowerCase();
  if (s === 'audit' || s === 'ref') return 'ref';
  if (s === 'favorites' || s === 'fav') return 'favorites';
  return ['study', 'deck', 'stats', 'import'].includes(s) ? s : null;
}

function findCardByRouteToken(token, preferredBook = activeBook) {
  if (!token) return null;
  const raw = String(token).trim();
  const norm = raw.toLowerCase();
  const pools = [cardsForBook(preferredBook), allCardsAllBooks()];
  for (const pool of pools) {
    const hit = pool.find(
      (c) =>
        c.id === raw ||
        String(c.word || '').toLowerCase() === norm ||
        (c.latexCmd && String(c.latexCmd).toLowerCase() === norm)
    );
    if (hit) return hit;
  }
  return null;
}

function parseRouteFromLocation() {
  const hashRaw = String(window.location.hash || '');
  const searchParams = new URLSearchParams(window.location.search || '');
  const hasHashRoute = hashRaw.startsWith('#/');

  let pathPart = '';
  let routeParams = new URLSearchParams();
  if (hasHashRoute) {
    const withoutPrefix = hashRaw.slice(2);
    const qIdx = withoutPrefix.indexOf('?');
    pathPart = qIdx >= 0 ? withoutPrefix.slice(0, qIdx) : withoutPrefix;
    if (qIdx >= 0) routeParams = new URLSearchParams(withoutPrefix.slice(qIdx + 1));
  }

  const getParam = (key) => routeParams.get(key) ?? searchParams.get(key);
  const segs = pathPart
    .split('/')
    .map((s) => {
      try {
        return decodeURIComponent(s).trim();
      } catch {
        return s.trim();
      }
    })
    .filter(Boolean);

  let book = null;
  let run = null;
  let view = null;
  let word = null;

  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i];
    if (!book && BOOK_CARD_MAP[seg]) {
      book = seg;
      continue;
    }
    const maybeRun = normalizeRouteRun(seg);
    if (!run && maybeRun) {
      run = maybeRun;
      continue;
    }
    const maybeView = normalizeRouteView(seg);
    if (!view && maybeView) {
      view = maybeView;
      if (view === 'study' && i + 1 < segs.length) {
        word = segs.slice(i + 1).join('/');
      }
      break;
    }
    if (!word && i === segs.length - 1) {
      word = seg;
    }
  }

  const qBook = getParam('book');
  if (qBook && BOOK_CARD_MAP[qBook]) book = qBook;
  const qRun = normalizeRouteRun(getParam('cat') ?? getParam('run'));
  if (qRun) run = qRun;
  const qView = normalizeRouteView(getParam('view'));
  if (qView) view = qView;
  const qWord = getParam('word') ?? getParam('card');
  if (qWord) word = qWord;

  const layoutParam = getParam('layout');
  const layout = layoutParam === 'grid' || layoutParam === 'list' ? layoutParam : null;
  const statusParam = getParam('status');
  const status = ['all', 'new', 'learning', 'mastered', 'stubborn', 'favorites'].includes(statusParam)
    ? statusParam
    : null;
  const sortParam = getParam('sort');
  const sort = ['order', 'hard', 'alpha', 'due'].includes(sortParam) ? sortParam : null;
  const q = getParam('q');
  const stageParam = getParam('stage');
  const routeStage = stageParam === 'detail' || stageParam === 'recall' ? stageParam : null;
  const langParam = getParam('lang');
  const lang = langParam === 'en' || langParam === 'zh' ? langParam : null;

  const hasRoute = Boolean(
    hasHashRoute || book || run || view || word || layout || status || sort || q !== null || routeStage || lang
  );
  const issue = getParam('issue') === '1' || segs.includes('issue');
  return { hasRoute: hasRoute || issue, book, run, view, word, layout, status, sort, q, stage: routeStage, lang, issue };
}

function buildRouteHash() {
  const statusVal = $('#deck-filter-status')?.value || state.deckFilters?.status || 'all';
  const sortVal = $('#deck-sort')?.value || state.deckFilters?.sort || 'order';
  const searchVal = $('#deck-search')?.value || '';
  const isFav = activeView === 'deck' && statusVal === 'favorites';

  const params = new URLSearchParams();
  if (activeView === 'deck') {
    if (deckLayout === 'grid') params.set('layout', 'grid');
    if (!isFav && statusVal && statusVal !== 'all') params.set('status', statusVal);
    if (sortVal && sortVal !== 'order') params.set('sort', sortVal);
    if (searchVal) params.set('q', searchVal);
  }

  let path = '';
  if (isFav) {
    path = '#/favorites';
  } else if (activeView === 'deck') {
    const deckRunVal = $('#deck-filter-run')?.value || activeRun || '1';
    const runSlug = deckRunVal === 'all' ? 'all' : `cat-${deckRunVal}`;
    path = `#/${activeBook}/${runSlug}/deck`;
  } else if (activeView === 'study') {
    const runSlug = activeRun === 'all' ? 'all' : `cat-${activeRun}`;
    path = `#/${activeBook}/${runSlug}/study`;
    if (currentCard?.word) {
      path += `/${encodeURIComponent(currentCard.word)}`;
    }
  } else {
    const viewSlug = activeView === 'ref' ? 'audit' : activeView;
    path = `#/${activeBook}/${viewSlug}`;
  }

  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

function syncUrlFromState({ replace = false } = {}) {
  if (isApplyingRoute) return;
  const nextHash = buildRouteHash();
  if (window.location.hash === nextHash) return;
  try {
    if (replace) {
      history.replaceState(null, '', nextHash);
    } else {
      history.pushState(null, '', nextHash);
    }
  } catch {
    if (!replace) window.location.hash = nextHash;
  }
}

function applyRouteFromLocation() {
  const route = parseRouteFromLocation();
  if (!route.hasRoute) return false;

  isApplyingRoute = true;
  try {
    if (route.lang) {
      state.uiLang = route.lang;
    }
    if (route.book && BOOK_CARD_MAP[route.book]) {
      activeBook = route.book;
      state.activeBook = activeBook;
      syncImportPreset(activeBook);
    }
    syncDeckFilterLabels();
    if (route.run && isValidBookRun(route.run, activeBook)) {
      activeRun = route.run;
      if ($('#deck-filter-run')) $('#deck-filter-run').value = activeRun;
    } else if (route.book) {
      activeRun = '1';
      if ($('#deck-filter-run')) $('#deck-filter-run').value = '1';
    }

    if (route.view === 'favorites') {
      activeView = 'deck';
      if ($('#deck-filter-status')) $('#deck-filter-status').value = 'favorites';
      if ($('#deck-filter-run')) $('#deck-filter-run').value = 'all';
    } else if (route.view) {
      activeView = route.view;
      if (route.view === 'deck' && !route.status && $('#deck-filter-status')?.value === 'favorites') {
        $('#deck-filter-status').value = 'all';
      }
    }

    if (route.status && $('#deck-filter-status')) {
      $('#deck-filter-status').value = route.status;
    }
    if (route.sort && $('#deck-sort')) {
      $('#deck-sort').value = route.sort;
    }
    if (route.q !== null && $('#deck-search')) {
      $('#deck-search').value = route.q;
    }
    if (route.layout) {
      deckLayout = route.layout;
      syncDeckLayoutButtons();
    }

    if (route.word) {
      const target = findCardByRouteToken(route.word, activeBook);
      if (target) {
        if (target.book && target.book !== activeBook) {
          activeBook = target.book;
          state.activeBook = activeBook;
        }
        if (!route.run && target.run) {
          activeRun = String(target.run);
        }
        currentCard = target;
        stage = route.stage || 'detail';
        if (!route.view) activeView = 'study';
      }
    } else if (route.stage) {
      stage = route.stage;
    }

    persistDeckFilters();
    persistSessionPosition();
    return true;
  } finally {
    isApplyingRoute = false;
  }
}

function switchView(viewName, { syncUrl = true } = {}) {
  activeView = viewName;
  $('.main-canvas')?.classList.toggle('is-deck-view', viewName === 'deck');
  $('.canvas-top-right')?.classList.toggle('hidden', viewName !== 'study');
  $$('.nav-btn[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === viewName));
  $$('.view').forEach((v) => {
    const isTarget = v.id === `view-${viewName}`;
    v.classList.toggle('active', isTarget);
    v.hidden = !isTarget;
  });
  if (viewName === 'deck') {
    syncDeckFilterLabels();
    renderDeckList();
  }
  if (viewName === 'import') syncResetScopeLabels();
  if (viewName === 'stats') renderStats();
  if (viewName === 'ref') renderRefView();
  persistSessionPosition();
  if (syncUrl) syncUrlFromState({ replace: false });
}

function syncResetScopeLabels() {
  const sel = $('#reset-scope-select');
  if (!sel || !sel.options?.length) return;
  const lang = uiLang();
  const cfg = getBookCfg(activeBook);
  const bCards = activeBookCards();
  const rCards = activeRun === 'all' ? bCards : bCards.filter((c) => c.run === Number(activeRun));
  const rLabel = activeRun === 'all' ? cfg.runs.all : cfg.runs[activeRun];
  const intradayCount = (state.intraday || []).length;
  const customCount = (state.customCards || []).length;
  const opts = sel.options;
  if (lang === 'en') {
    opts[0].textContent = `Clear Today's Holds Only (${intradayCount} items)`;
    opts[1].textContent = `Reset Active Category (${rLabel} · ${rCards.length} cards)`;
    opts[2].textContent = `Reset Active Book (${cfg.name} · ${bCards.length} cards)`;
    opts[3].textContent = `Delete Custom Imported Cards (${customCount} cards)`;
    opts[4].textContent = 'Reset All Progress (keep custom words & settings)';
    opts[5].textContent = 'Full Factory Reset (clear everything)';
  } else {
    opts[0].textContent = `仅清空今日巩固队列（当前 ${intradayCount} 项，保留长期记忆）`;
    opts[1].textContent = `仅重置当前分类 (${rLabel} · ${rCards.length} 词)`;
    opts[2].textContent = `仅重置当前词书 (${cfg.name} · ${bCards.length} 词)`;
    opts[3].textContent = `仅删除自建/导入词条 (${customCount} 词)`;
    opts[4].textContent = '清空全部背词记录（保留自建词与设置）';
    opts[5].textContent = '完全恢复出厂设置（含设置与自定义释义）';
  }
}

function syncDeckFilterLabels() {
  const sel = $('#deck-filter-run');
  if (!sel) return;
  const lang = uiLang();
  const cfg = getBookCfg(activeBook);
  const cards = activeBookCards();
  const runs = getBookRuns(activeBook);
  const desiredValues = ['all', ...runs];
  const prevVal = sel.value;
  const currentValues = Array.from(sel.options).map((o) => o.value);
  if (currentValues.length !== desiredValues.length || desiredValues.some((v, idx) => currentValues[idx] !== v)) {
    sel.innerHTML = desiredValues.map((v) => `<option value="${escapeHtml(v)}"></option>`).join('');
  }
  const opts = sel.options;
  opts[0].textContent = tr(lang, 'allCatsFilter', { book: cfg.name, total: cards.length });
  runs.forEach((r, idx) => {
    const count = cards.filter((c) => Number(c.run) === Number(r)).length;
    if (opts[idx + 1]) opts[idx + 1].textContent = `${cfg.runs[r] || `Cat ${r}`} (${count})`;
  });
  sel.value = desiredValues.includes(prevVal) ? prevVal : isValidBookRun(activeRun, activeBook) ? activeRun : '1';
}

function updateRunPills() {
  const cards = activeBookCards();
  const stats = computeRunStats(cards, state);
  const cfg = getBookCfg(activeBook);
  const runs = getBookRuns(activeBook);

  const bookOpts = $('#book-select').options;
  for (const opt of bookOpts) {
    const cname = tr(uiLang(), 'bookNames')[opt.value] || opt.value;
    const bAll = computeRunStats(cardsForBook(opt.value), state).all;
    const bDone = bAll.mastered + bAll.learning;
    opt.textContent = `${cname} (${bDone}/${bAll.total})`;
  }

  $('#total-count-badge').textContent = String(allCardsAllBooks().length);
  syncFavoriteUi();
  $('#book-select').value = activeBook;

  const runSel = $('#run-select');
  const desiredRunValues = [...runs, 'all'];
  const existingRunValues = Array.from(runSel.options).map((o) => o.value);
  if (existingRunValues.length !== desiredRunValues.length || desiredRunValues.some((v, idx) => existingRunValues[idx] !== v)) {
    runSel.innerHTML = desiredRunValues.map((v) => `<option value="${escapeHtml(v)}"></option>`).join('');
  }
  const runOpts = runSel.options;
  runs.forEach((r, idx) => {
    const s = stats[Number(r)] || { mastered: 0, learning: 0, total: 0 };
    if (runOpts[idx]) {
      runOpts[idx].textContent = `${cfg.runs[r] || `Cat ${r}`} (${s.mastered + s.learning}/${s.total})`;
    }
  });
  if (runOpts[runs.length]) {
    runOpts[runs.length].textContent = `${cfg.runs.all} (${stats.all.mastered + stats.all.learning}/${stats.all.total})`;
  }
  if (!isValidBookRun(activeRun, activeBook)) activeRun = '1';
  runSel.value = activeRun;

  $('#star-direction-wrap').classList.toggle('hidden', !(activeBook === 'astro' && activeRun === '2'));
}

function applyUiLang(lang) {
  const norm = lang === 'zh' ? 'zh' : 'en';
  state.uiLang = norm;
  document.documentElement.lang = norm === 'en' ? 'en' : 'zh-CN';
  document.title = tr(norm, 'docTitle', { ver: APP_VERSION });

  $$('#ui-lang-switch [data-lang]').forEach((b) => b.classList.toggle('active', b.dataset.lang === norm));
  $$('[data-settings-copy]').forEach((el) => {
    const copy = SETTINGS_COPY[norm][el.dataset.settingsCopy];
    if (copy) el.textContent = copy;
  });

  const setText = (sel, val) => {
    const el = $(sel);
    if (el) el.textContent = val;
  };
  setText('#nav-study', tr(norm, 'navStudy'));
  setText('#nav-deck-label', tr(norm, 'navDeck'));
  setText('#nav-favorites-label', tr(norm, 'navFavorites'));
  setText('#nav-stats', tr(norm, 'navStats'));
  setText('#nav-import', tr(norm, 'navImport'));
  setText('#nav-audit', tr(norm, 'navAudit'));
  setText('#nav-settings-summary', tr(norm, 'navSettings'));
  setText('#btn-undo', tr(norm, 'prevWord'));
  setText('#btn-dir-s2b', tr(norm, 'starToBayer'));
  setText('#btn-dir-b2s', tr(norm, 'bayerToStar'));
  setText('#empty-queue-title', tr(norm, 'emptyTitle'));
  setText('#empty-queue-sub', tr(norm, 'emptySub'));
  setText('#btn-study-again', tr(norm, 'emptyBtn'));
  $('#book-select')?.setAttribute('aria-label', norm === 'en' ? 'Select Book' : '选择词书');
  $('#run-select')?.setAttribute('aria-label', norm === 'en' ? 'Select Category' : '选择分类');

  setText('#lbl-settings-lang', tr(norm, 'settingsLangTitle'));
  setText('#lbl-settings-theme', tr(norm, 'settingsThemeTitle'));
  const tNames = tr(norm, 'themeNames') || {};
  $$('#theme-pills .theme-pill-btn').forEach((btn) => {
    const lbl = btn.querySelector('.theme-pill-name');
    if (lbl && tNames[btn.dataset.theme]) lbl.textContent = tNames[btn.dataset.theme];
  });
  setText('#lbl-settings-font', tr(norm, 'settingsFontTitle'));
  setText('#btn-font-reset', tr(norm, 'settingsFontReset'));
  setText('#lbl-settings-trans', tr(norm, 'settingsTransTitle'));
  setText('#lbl-settings-zh-trans', tr(norm, 'settingsZhLabel'));
  setText('#lbl-dim-slider', tr(norm, 'settingsDimLabel'));
  setText('#lbl-veil-slider', tr(norm, 'settingsVeilLabel'));
  setText('#lbl-settings-ruby-mode', tr(norm, 'settingsRubyLabel'));
  setText('#lbl-settings-density', tr(norm, 'settingsDensityLabel'));
  setText('#lbl-zh-peek', tr(norm, 'settingsBlurPeek'));
  setText('#lbl-zh-hover-peek', tr(norm, 'settingsHoverPeek'));
  setText('#lbl-scaffold-cards', tr(norm, 'scaffoldCardsLbl'));
  setText('#lbl-settings-display', tr(norm, 'settingsDisplayTitle'));
  setText('#lbl-ipa-front', tr(norm, 'lblIpaFront'));
  setText('#lbl-respell', tr(norm, 'lblRespell'));
  setText('#lbl-ex-source', tr(norm, 'lblExSource'));
  setText('#lbl-highlight-target', tr(norm, 'lblHighlightTarget'));
  setText('#lbl-sentence-structure', tr(norm, 'lblSentenceStructure'));
  setText('#lbl-stage2-meta', tr(norm, 'lblStage2Meta'));
  setText('#lbl-illustrations', tr(norm, 'lblIllustrations'));
  setText('#lbl-illus-stage', tr(norm, 'lblIllusStage'));
  const illusStageLabels = tr(norm, 'illusStageOpts');
  $$('#illus-stage-pills .zh-lvl-btn').forEach((b, i) => {
    if (illusStageLabels[i]) b.textContent = illusStageLabels[i];
  });
  setText('#lbl-card-tags', tr(norm, 'lblCardTags'));
  setText('#lbl-autoplay', tr(norm, 'lblAutoplay'));
  setText('#lbl-autoplay-example', tr(norm, 'lblAutoplayEx'));
  setText('#lbl-allow-fuzzy-graduate', tr(norm, 'lblAllowFuzzyGrad'));
  setText('#lbl-study-order', tr(norm, 'lblStudyOrder'));
  const orderLabels = tr(norm, 'studyOrderOpts');
  $$('#study-order-pills .zh-lvl-btn').forEach((b, i) => {
    if (orderLabels[i]) b.textContent = orderLabels[i];
  });
  setText('#lbl-memory-history', tr(norm, 'lblMemHistory'));
  setText('#lbl-sound-effects', tr(norm, 'lblSoundEffects'));
  setText('#lbl-pos-lang', tr(norm, 'lblPosLang'));
  const posLabels = tr(norm, 'posLangOpts');
  $$('#pos-lang-pills .zh-lvl-btn').forEach((b, i) => {
    if (posLabels[i]) b.textContent = posLabels[i];
  });
  setText('#lbl-voice-source', tr(norm, 'lblVoiceSource'));
  setText('#lbl-ext-dicts', tr(norm, 'lblExtDicts'));
  const vOpts = $('#voice-mode-select')?.options;
  const vLabels = tr(norm, 'voiceOpts');
  if (vOpts && vLabels?.length) {
    vLabels.forEach((lbl, i) => {
      if (vOpts[i]) vOpts[i].textContent = lbl;
    });
  }
  setText('#stats-curve-title', tr(norm, 'statsCurveTitle'));
  setText('#lbl-daily-goal', tr(norm, 'dailyGoalLabel'));
  setText('#lbl-memory-analytics-title', tr(norm, 'auditViewHackTitle'));
  setText('#lbl-app-audit-title', tr(norm, 'auditViewSelfTitle'));
  setText('#lbl-ref-spec-title', tr(norm, 'auditViewRefTitle'));
  setText('#btn-practice-weak', tr(norm, 'practiceWeakBtn'));

  const transPills = tr(norm, 'zhTransPills');
  $$('#zh-trans-pills .zh-lvl-btn').forEach((b, i) => {
    const title = b.querySelector('b');
    const hint = b.querySelector('small');
    const titleParts = norm === 'zh'
      ? ['隐藏', '淡化', '遮罩', '显示']
      : ['Hide', 'Dim', 'Veil', 'Show'];
    const hintParts = norm === 'zh'
      ? ['纯英回忆', '降低存在感', '点一下揭晓', '完整双语']
      : ['Recall in English', 'Reduce emphasis', 'Reveal on tap', 'Full bilingual'];
    if (title) title.textContent = titleParts[i] || transPills[i] || '';
    if (hint) hint.textContent = hintParts[i] || '';
  });
  const rubyPills = tr(norm, 'rubyModePills');
  $$('#ruby-mode-pills .zh-lvl-btn').forEach((b, i) => {
    if (rubyPills[i]) b.textContent = rubyPills[i];
  });
  const densityPills = tr(norm, 'densityPills');
  $$('#ruby-density-pills .zh-lvl-btn').forEach((b, i) => {
    if (densityPills[i]) b.textContent = densityPills[i];
  });
  const ds = $('#deck-search');
  if (ds) ds.placeholder = tr(norm, 'deckSearchPh');
  const stOpts = $('#deck-filter-status')?.options;
  if (stOpts && stOpts.length >= 4) {
    stOpts[0].textContent = tr(norm, 'deckAllStatus');
    stOpts[1].textContent = tr(norm, 'deckNew');
    stOpts[2].textContent = tr(norm, 'deckLearning');
    stOpts[3].textContent = tr(norm, 'deckMastered');
    if (stOpts[4]) stOpts[4].textContent = tr(norm, 'deckStubborn');
    if (stOpts[5]) stOpts[5].textContent = tr(norm, 'deckFavorites');
  }
  const sortOpts = $('#deck-sort')?.options;
  if (sortOpts && sortOpts.length >= 4) {
    sortOpts[0].textContent = tr(norm, 'deckSortOrder');
    sortOpts[1].textContent = tr(norm, 'deckSortHard');
    sortOpts[2].textContent = tr(norm, 'deckSortAlpha');
    sortOpts[3].textContent = tr(norm, 'deckSortDue');
  }
  setText('#btn-deck-study-filtered', tr(norm, 'deckStudyFiltered'));
  setText('#btn-deck-copy-tsv', tr(norm, 'deckCopyTsv'));
  setText('#btn-deck-reset-scope', tr(norm, 'deckResetScope'));
  $('#btn-deck-study-filtered')?.setAttribute('title', tr(norm, 'deckStudyFilteredTitle'));
  $('#btn-deck-copy-tsv')?.setAttribute('title', tr(norm, 'deckCopyTsvTitle'));
  $('#btn-deck-reset-scope')?.setAttribute('title', tr(norm, 'deckResetScopeTitle'));
  setText('#btn-deck-layout-list', tr(norm, 'deckLayoutList'));
  setText('#btn-deck-layout-grid', tr(norm, 'deckLayoutGrid'));
  setText('#lbl-deck-zoom', tr(norm, 'deckZoomLabel'));
  $('#deck-density-wrap')?.setAttribute('title', tr(norm, 'deckZoomTitle'));
  setText('#btn-share-url', tr(norm, 'shareUrlBtn'));
  $('#btn-share-url')?.setAttribute('title', tr(norm, 'shareUrlTitle'));
  setText('#btn-issue-open', tr(norm, 'issueOpenBtn'));
  $('#btn-issue-open')?.setAttribute('title', tr(norm, 'issueOpenTitle'));
  setText('#btn-audit-report-issue', tr(norm, 'issueOpenBtn'));
  syncIssueModalText();
  setText('#btn-mem-copy', norm === 'en' ? 'Copy Report' : '复制报告');
  const goalOpts = $('#daily-goal-select')?.options;
  if (goalOpts) {
    for (const opt of goalOpts) {
      opt.textContent = norm === 'en' ? `${opt.value} / day` : `${opt.value} 词/天`;
    }
  }
  setText('#lbl-import-title', tr(norm, 'importTitle'));
  setText('#lbl-import-auto-enrich', norm === 'en' ? 'Auto-fetch IPA, definitions & scientific examples after import' : '导入后自动联网补全音标、释义与多源科学例句');
  setText('#btn-import-paste', tr(norm, 'importBtn'));
  setText('#btn-study-imported', tr(norm, 'studyImportedBtn'));
  setText('#lbl-backup-title', tr(norm, 'resetSectionTitle'));
  setText('#btn-export-json', tr(norm, 'exportJsonBtn'));
  setText('#lbl-import-json-btn', tr(norm, 'importJsonBtn'));
  setText('#lbl-reset-scope', norm === 'en' ? 'Reset Scope' : '重置进度范围选项');
  setText('#btn-reset-progress', tr(norm, 'resetExecBtn'));
  setText('#lbl-reset-keep-stubborn', tr(norm, 'resetKeepStubbornLbl'));
  setText('#btn-fb-save', norm === 'en' ? 'Save Audit Note' : '记录审计项');
  setText('#btn-fb-copy', norm === 'en' ? 'Copy Audit Markdown' : '复制审计 Markdown');
  setText('#btn-fb-export', norm === 'en' ? 'Export Audit .md' : '导出审计 .md');
  const fbNote = $('#fb-note');
  if (fbNote) {
    fbNote.placeholder =
      norm === 'en'
        ? 'Record app defect audits, SRS/corpus notes, roadmap ideas, or UX feedback...'
        : '记录软件自身缺陷审计、算法或语料问题、版本开发规划与改进建议（个人单词掌握统计已迁移至「统计」页）...';
  }
  syncResetScopeLabels();

  applyTransAndRubyState();
  syncVoiceLabel();
  syncFavoriteUi();
  applyTheme(state.theme);
  syncDeckFilterLabels();
  syncPrevWordButton();
  initArtifactLinks({
    baseRoot: '../',
    fromArtifact: 'vocab-test',
    theme: isLightTheme(state.theme) ? 'light' : 'dark',
    lang: norm,
  });
  refreshQueueAndCard(true);
  if (activeView === 'deck') renderDeckList();
  if (activeView === 'stats') renderStats();
  if (activeView === 'ref') renderRefView();
  return norm;
}

function refreshQueueAndCard(keepCurrent = false) {
  updateRunPills();
  const cards = activeBookCards();
  const { card: pickedCard, queueData } = pickNextStudyCard(cards, state, activeBook, activeRun, {
    lastGradedId,
    recentIds: recentCardIds,
    consecutiveIntraday,
  });
  const log = state.dailyLogs[todayKey()] || { reviewed: 0 };

  const meter = $('.meter-label');
  if (meter) {
    const lang = uiLang();
    meter.innerHTML = lang === 'en'
      ? `Today <strong id="today-reviewed">${log.reviewed || 0}</strong>/<span id="today-goal">${state.dailyGoal}</span> · Due<strong id="queue-due-count">${queueData.dueCards.length}</strong> · Hold<strong id="queue-consolidate-count">${queueData.consolidating.length}</strong> · New<strong id="queue-new-count">${queueData.newCards.length}</strong>`
      : `今日 <strong id="today-reviewed">${log.reviewed || 0}</strong>/<span id="today-goal">${state.dailyGoal}</span> · 复<strong id="queue-due-count">${queueData.dueCards.length}</strong> · 固<strong id="queue-consolidate-count">${queueData.consolidating.length}</strong> · 新<strong id="queue-new-count">${queueData.newCards.length}</strong>`;
  }

  if (sessionOverrideQueue && sessionOverrideQueue.length > 0) {
    if (!keepCurrent || !currentCard) currentCard = sessionOverrideQueue[0];
  } else {
    sessionOverrideQueue = null;
    if (!keepCurrent || !currentCard) {
      currentCard = pickedCard;
    }
  }

  renderCurrentCard();
  scheduleQueueIllustrationPrefetch(currentCard, queueData);
  if (activeView === 'study') {
    syncUrlFromState({ replace: true });
  }
}

function splitCollinsBilingual(tran) {
  const raw = String(tran || '').trim();
  const m = raw.match(/^(.*?)\s+([\u4e00-\u9fff（《「【].*)$/);
  if (m && /[A-Za-z]{2,}/.test(m[1])) {
    return { en: m[1].trim(), zh: m[2].trim() };
  }
  return { en: '', zh: raw };
}

const POS_ZH_MAP = {
  n: '名',
  v: '动',
  vt: '及物',
  vi: '不及物',
  adj: '形',
  adv: '副',
  prep: '介',
  conj: '连',
  pron: '代',
  abbr: '缩',
  num: '数',
  int: '感',
  aux: '助',
  art: '冠',
  phr: '短',
};

function formatPosTag(pos) {
  const raw = String(pos || '').trim();
  if (!raw || state.posDisplayLang !== 'zh') return raw;
  const key = raw.toLowerCase().replace(/\.+$/, '');
  return POS_ZH_MAP[key] || raw;
}

function getBaseMeaningRows(card, lex) {
  const cleanEe = (lex.ee || []).filter((s) => s.tran && !/https?:\/\//i.test(s.tran));
  const rows = [];

  if (lex.collins?.length) {
    for (const s of lex.collins.slice(0, 6)) {
      const { en, zh } = splitCollinsBilingual(s.tran);
      rows.push({ pos: s.pos || 'n.', zh, en });
    }
    return rows;
  }

  if (lex.ec?.length || cleanEe.length) {
    const ecList = lex.ec || [];
    const maxLen = Math.min(6, Math.max(ecList.length, Math.min(3, cleanEe.length)));
    for (let i = 0; i < maxLen; i++) {
      const ec = ecList[i];
      const ee = cleanEe[i] || (i === 0 ? cleanEe[0] : null);
      rows.push({
        pos: ec?.pos || ee?.pos || '',
        zh: ec?.tran || (i === 0 ? card.zh : ''),
        en: ee?.tran || '',
      });
    }
    return rows;
  }

  const fallbackEn =
    card.en ||
    (card.kind === 'constellation'
      ? `Constellation (${card.meaning}), genitive ${card.genitive}, abbr. ${card.abbr}`
      : card.kind === 'star'
      ? `Star designated ${card.bayerFull} (${card.bayerShort}) in ${card.constellation}, magnitude ${card.mag}`
      : card.kind === 'object'
      ? `${card.catalogType || 'Celestial object'} in ${card.host || 'the sky'}${card.mag && card.mag !== '—' ? `, mag ${card.mag}` : ''}`
      : '');
  rows.push({ pos: '', zh: card.zh || '', en: fallbackEn });
  return rows;
}

function getCardDefOverride(word) {
  return (state.customDefinitions && state.customDefinitions[word]) || null;
}

function condenseSenseText(text, scope, isEn = false) {
  const raw = String(text || '').trim();
  if (!raw || scope !== 'simple') return raw;
  const noParen = raw.replace(/（[^）]*）|\([^)]*\)/g, '').trim() || raw;
  if (isEn) {
    const first = noParen.split(/[;]|,\s+(?:which|where|that|especially)\b/i)[0].trim();
    return first.length > 68 ? `${first.slice(0, 65).trim()}…` : first || raw;
  }
  const firstZh = noParen.split(/[；;。]/)[0].trim();
  return firstZh || noParen || raw;
}

function buildUnifiedMeaningRows(card, lex) {
  const baseRows = getBaseMeaningRows(card, lex);
  const override = getCardDefOverride(card.word);
  let pool;
  if (!override) {
    pool = baseRows;
  } else {
    const disabled = new Set(Array.isArray(override.disabledIndices) ? override.disabledIndices : []);
    const custom = Array.isArray(override.customSenses)
      ? override.customSenses.filter((s) => s && (s.zh || s.en)).map((s) => ({ ...s, isCustom: true }))
      : [];
    const activeBase = baseRows
      .map((r, idx) => ({ ...r, baseIdx: idx }))
      .filter((r) => !disabled.has(r.baseIdx));
    pool = [...custom, ...activeBase];
    if (!pool.length) pool = baseRows.slice(0, 1);
  }

  const countScope = state.interpCountScope || 'middle';
  const countLimit = countScope === 'simple' ? 1 : countScope === 'detail' ? pool.length : 3;
  const contentScope = state.interpContentScope || 'middle';
  const interpLang = state.interpLang || 'zh_en';

  const seen = new Set();
  const rendered = [];
  for (const r of pool) {
    const zh = condenseSenseText(r.zh, contentScope, false);
    const en = condenseSenseText(r.en, contentScope, true);
    let out;
    if (interpLang === 'zh') {
      if (!zh) continue;
      out = { ...r, zh, en: '' };
    } else if (interpLang === 'en') {
      if (!en) continue;
      out = { ...r, zh: '', en };
    } else {
      if (!zh && !en) continue;
      out = { ...r, zh, en };
    }
    const sig =
      interpLang === 'en'
        ? en.toLowerCase().replace(/\s+/g, ' ').trim()
        : interpLang === 'zh'
        ? zh.replace(/\s+/g, '').trim()
        : `${zh.replace(/\s+/g, '').trim()}|${en.toLowerCase().replace(/\s+/g, ' ').trim()}`;
    if (sig && seen.has(sig)) continue;
    if (sig) seen.add(sig);
    rendered.push(out);
    if (rendered.length >= countLimit) break;
  }
  return rendered.length ? rendered : pool.slice(0, 1);
}

function renderInterpOptionsPanel(card, hostEl, lang) {
  const contentScope = state.interpContentScope || 'middle';
  const countScope = state.interpCountScope || 'middle';
  const interpLang = state.interpLang || 'zh_en';
  const cOpts = tr(lang, 'interpContentOpts');
  const nOpts = tr(lang, 'interpCountOpts');
  const lOpts = tr(lang, 'interpLangOpts');

  const panel = document.createElement('div');
  panel.className = 'interp-opts-panel';
  panel.innerHTML = `
    <div class="interp-opts-row">
      <span class="interp-opts-lbl">${escapeHtml(tr(lang, 'interpContentLbl'))}</span>
      <button type="button" class="interp-opt-btn${contentScope === 'simple' ? ' active' : ''}" data-icontent="simple">${escapeHtml(cOpts[0])}</button>
      <button type="button" class="interp-opt-btn${contentScope === 'middle' ? ' active' : ''}" data-icontent="middle">${escapeHtml(cOpts[1])}</button>
      <button type="button" class="interp-opt-btn${contentScope === 'detail' ? ' active' : ''}" data-icontent="detail">${escapeHtml(cOpts[2])}</button>
    </div>
    <div class="interp-opts-row">
      <span class="interp-opts-lbl">${escapeHtml(tr(lang, 'interpCountLbl'))}</span>
      <button type="button" class="interp-opt-btn${countScope === 'simple' ? ' active' : ''}" data-icount="simple">${escapeHtml(nOpts[0])}</button>
      <button type="button" class="interp-opt-btn${countScope === 'middle' ? ' active' : ''}" data-icount="middle">${escapeHtml(nOpts[1])}</button>
      <button type="button" class="interp-opt-btn${countScope === 'detail' ? ' active' : ''}" data-icount="detail">${escapeHtml(nOpts[2])}</button>
    </div>
    <div class="interp-opts-row">
      <span class="interp-opts-lbl">${escapeHtml(tr(lang, 'interpLangLbl'))}</span>
      <button type="button" class="interp-opt-btn${interpLang === 'zh' ? ' active' : ''}" data-ilang="zh">${escapeHtml(lOpts[0])}</button>
      <button type="button" class="interp-opt-btn${interpLang === 'en' ? ' active' : ''}" data-ilang="en">${escapeHtml(lOpts[1])}</button>
      <button type="button" class="interp-opt-btn${interpLang === 'zh_en' ? ' active' : ''}" data-ilang="zh_en">${escapeHtml(lOpts[2])}</button>
    </div>
  `;

  panel.querySelectorAll('[data-icontent]').forEach((b) =>
    b.addEventListener('click', () => {
      state.interpContentScope = b.dataset.icontent;
      saveState(state);
      renderStage2Full(card);
    })
  );
  panel.querySelectorAll('[data-icount]').forEach((b) =>
    b.addEventListener('click', () => {
      state.interpCountScope = b.dataset.icount;
      saveState(state);
      renderStage2Full(card);
    })
  );
  panel.querySelectorAll('[data-ilang]').forEach((b) =>
    b.addEventListener('click', () => {
      state.interpLang = b.dataset.ilang;
      saveState(state);
      renderStage2Full(card);
    })
  );

  hostEl.appendChild(panel);
}

function renderInterpEditor(card, lex, hostEl, lang) {
  const baseRows = getBaseMeaningRows(card, lex);
  const override = getCardDefOverride(card.word) || { disabledIndices: [], customSenses: [] };
  const disabled = new Set(Array.isArray(override.disabledIndices) ? override.disabledIndices : []);
  const custom = Array.isArray(override.customSenses) ? override.customSenses : [];
  const activeCount = custom.length + baseRows.filter((_, i) => !disabled.has(i)).length;

  const editor = document.createElement('div');
  editor.className = 'interp-editor';

  const customHtml = custom
    .map(
      (s, idx) => `
      <div class="interp-sense-item" data-custom-idx="${idx}">
        <span class="badge badge-sky">${lang === 'en' ? 'Custom' : '自建'}</span>
        <div class="interp-sense-body">
          ${s.pos ? `<span class="sense-pos">${escapeHtml(formatPosTag(s.pos))}</span>` : ''}
          ${s.zh ? `<strong>${escapeHtml(s.zh)}</strong>` : ''}
          ${s.en ? `<span class="muted">${escapeHtml(s.en)}</span>` : ''}
        </div>
        <div class="interp-sense-ops">
          <button type="button" class="ghost-btn" data-del-custom="${idx}">${lang === 'en' ? 'Del' : '删除'}</button>
        </div>
      </div>`
    )
    .join('');

  const baseHtml = baseRows
    .map((r, idx) => {
      const enabled = !disabled.has(idx);
      return `
      <label class="interp-sense-item${enabled ? '' : ' is-disabled'}">
        <input type="checkbox" data-base-idx="${idx}" ${enabled ? 'checked' : ''} />
        <div class="interp-sense-body">
          ${r.pos ? `<span class="sense-pos">${escapeHtml(formatPosTag(r.pos))}</span>` : ''}
          ${r.zh ? `<span>${escapeHtml(r.zh)}</span>` : ''}
          ${r.en ? `<span class="muted">${escapeHtml(r.en)}</span>` : ''}
        </div>
      </label>`;
    })
    .join('');

  editor.innerHTML = `
    <div class="interp-editor-head">
      <span>${lang === 'en' ? 'Customize active senses or add your own (MaiMemo-style)' : '勾选采纳官方义项，或添加你的自定义释义'}</span>
      <button type="button" class="mini-tool-btn" data-restore-interp="1">${escapeHtml(tr(lang, 'interpRestoreBtn'))}</button>
    </div>
    <div class="interp-sense-list">${customHtml}${baseHtml}</div>
    <div class="interp-add-form">
      <input type="text" id="interp-new-pos" placeholder="${escapeHtml(tr(lang, 'interpPosPlaceholder'))}" value="n." />
      <input type="text" id="interp-new-zh" placeholder="${escapeHtml(tr(lang, 'interpZhPlaceholder'))}" />
      <input type="text" id="interp-new-en" placeholder="${escapeHtml(tr(lang, 'interpEnPlaceholder'))}" />
      <button type="button" class="secondary-btn" data-add-interp="1">${escapeHtml(tr(lang, 'interpAddBtn'))}</button>
    </div>
    <div class="interp-err-msg hidden" id="interp-err-msg"></div>
  `;

  const saveOverride = (nextOverride) => {
    if (!state.customDefinitions) state.customDefinitions = {};
    const hasDisabled = (nextOverride.disabledIndices || []).length > 0;
    const hasCustom = (nextOverride.customSenses || []).length > 0;
    if (!hasDisabled && !hasCustom) {
      delete state.customDefinitions[card.word];
    } else {
      state.customDefinitions[card.word] = nextOverride;
    }
    saveState(state);
    renderStage2Full(card);
  };

  editor.querySelectorAll('[data-base-idx]').forEach((chk) => {
    chk.addEventListener('change', (e) => {
      const idx = Number(e.target.dataset.baseIdx);
      if (!e.target.checked && activeCount <= 1) {
        e.target.checked = true;
        const err = editor.querySelector('#interp-err-msg');
        if (err) {
          err.textContent = tr(lang, 'interpMinWarning');
          err.classList.remove('hidden');
        }
        return;
      }
      const nextSet = new Set(disabled);
      if (e.target.checked) nextSet.delete(idx);
      else nextSet.add(idx);
      saveOverride({ disabledIndices: [...nextSet], customSenses: [...custom] });
    });
  });

  editor.querySelectorAll('[data-del-custom]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const delIdx = Number(btn.dataset.delCustom);
      const nextCustom = custom.filter((_, i) => i !== delIdx);
      if (nextCustom.length === 0 && baseRows.filter((_, i) => !disabled.has(i)).length === 0) {
        saveOverride({ disabledIndices: [], customSenses: [] });
        return;
      }
      saveOverride({ disabledIndices: [...disabled], customSenses: nextCustom });
    });
  });

  editor.querySelector('[data-add-interp]')?.addEventListener('click', () => {
    const pos = editor.querySelector('#interp-new-pos')?.value.trim() || '';
    const zh = editor.querySelector('#interp-new-zh')?.value.trim() || '';
    const en = editor.querySelector('#interp-new-en')?.value.trim() || '';
    if (!zh && !en) {
      const err = editor.querySelector('#interp-err-msg');
      if (err) {
        err.textContent = lang === 'en' ? 'Enter Chinese or English meaning first.' : '请至少输入中文或英文释义。';
        err.classList.remove('hidden');
      }
      return;
    }
    saveOverride({
      disabledIndices: [...disabled],
      customSenses: [{ pos, zh, en }, ...custom],
    });
  });

  editor.querySelector('[data-restore-interp]')?.addEventListener('click', () => {
    saveOverride({ disabledIndices: [], customSenses: [] });
  });

  hostEl.appendChild(editor);
}

function openIllusLightbox(item, word) {
  const lb = $('#illus-lightbox');
  if (!lb || !item) return;
  const img = $('#illus-lightbox-img');
  const cap = $('#illus-lightbox-caption');
  const link = $('#illus-lightbox-link');
  if (img) {
    img.src = item.url || item.thumb || '';
    img.alt = item.title || word || '';
  }
  if (cap) cap.textContent = `${word} — ${item.title || ''} (${item.source || 'Web'})`;
  if (link) {
    link.href = item.pageUrl || item.url || '#';
    link.textContent = uiLang() === 'en' ? 'Open Original ↗' : '查看原图 ↗';
  }
  lb.classList.remove('hidden');
}

function closeIllusLightbox() {
  const lb = $('#illus-lightbox');
  if (!lb) return;
  lb.classList.add('hidden');
  const img = $('#illus-lightbox-img');
  if (img) img.removeAttribute('src');
}

function warmImageBitmap(url) {
  const clean = String(url || '').trim();
  if (!clean || brokenIllusUrls.has(clean) || warmedIllusUrls.has(clean) || typeof Image === 'undefined') return;
  warmedIllusUrls.add(clean);
  const im = new Image();
  im.referrerPolicy = 'no-referrer';
  im.decoding = 'async';
  im.onerror = () => {
    brokenIllusUrls.add(clean);
  };
  im.src = clean;
}

function prefetchCardIllustration(card, { forceRefresh = false, renderIfActive = false } = {}) {
  if (!card || state.showIllustrations === false || card.kind === 'latex') return Promise.resolve();
  const cached = state.customIllustrations?.[card.word];
  if (cached?.schema === ILLUSTRATION_CACHE_VERSION && !forceRefresh) {
    if (!cached.hidden && Array.isArray(cached.items)) {
      cached.items.slice(0, 2).forEach((it) => warmImageBitmap(it?.thumb || it?.url));
    }
    return Promise.resolve();
  }
  if (illusInFlight.has(card.word) && !forceRefresh) {
    const existing = illusInFlight.get(card.word);
    if (renderIfActive) {
      return existing.then(() => {
        if (currentCard?.id === card.id) {
          renderActiveIllustration(card, uiLang());
        }
      });
    }
    return existing;
  }

  const domainProf = getCardDomainProfile(card);
  const job = fetchWordIllustrations(card.word, {
    domainId: domainProf.id,
    domainHint: domainProf.hint,
    card,
  })
    .then((items) => {
      if (!state.customIllustrations || typeof state.customIllustrations !== 'object') {
        state.customIllustrations = {};
      }
      const prev = state.customIllustrations[card.word] || {};
      state.customIllustrations[card.word] = {
        items,
        idx: 0,
        schema: ILLUSTRATION_CACHE_VERSION,
        hidden: forceRefresh ? false : Boolean(prev.hidden),
        fetchedAt: Date.now(),
      };
      saveState(state);
      if (!state.customIllustrations[card.word].hidden) {
        items.slice(0, 2).forEach((it) => warmImageBitmap(it?.thumb || it?.url));
      }
      if (renderIfActive && currentCard?.id === card.id) {
        renderActiveIllustration(card, uiLang());
      }
    })
    .catch(() => {
      if (renderIfActive && currentCard?.id === card.id) {
        renderActiveIllustration(card, uiLang());
      }
    })
    .finally(() => {
      illusInFlight.delete(card.word);
    });

  illusInFlight.set(card.word, job);
  return job;
}

function scheduleQueueIllustrationPrefetch(curCard, queueData) {
  if (illusPrefetchTimer) {
    clearTimeout(illusPrefetchTimer);
    illusPrefetchTimer = null;
  }
  if (!curCard || state.showIllustrations === false || activeView !== 'study') return;

  // Priority 0: prefetch current card immediately during Stage 1 before user hits Space
  const firstPromise = prefetchCardIllustration(curCard, { renderIfActive: true });

  // Priority 1: gently pre-warm the next 2 upcoming cards in queue
  const candidates = sessionOverrideQueue?.length
    ? sessionOverrideQueue.slice(1, 3)
    : (queueData?.queue || []).filter((c) => c && c.id !== curCard.id).slice(0, 2);

  if (!candidates.length) return;
  illusPrefetchTimer = setTimeout(() => {
    illusPrefetchTimer = null;
    firstPromise.finally(async () => {
      for (const nextCard of candidates) {
        if (state.showIllustrations === false) break;
        await prefetchCardIllustration(nextCard, { renderIfActive: false });
      }
    });
  }, 150);
}

async function triggerCardIllustrationFetch(card, forceRefresh = false) {
  if (!card) return;
  const seq = ++illusFetchSeq;
  await prefetchCardIllustration(card, { forceRefresh, renderIfActive: false });
  if (seq === illusFetchSeq && currentCard?.id === card.id) {
    renderActiveIllustration(card, uiLang());
  }
}

function syncIllusSettingsUi() {
  const enabled = state.showIllustrations !== false;
  const stageMode = state.illusStage === 'recall' ? 'recall' : 'detail';
  if ($('#toggle-illustrations')) $('#toggle-illustrations').checked = enabled;
  $('#illus-stage-row')?.classList.toggle('is-disabled', !enabled);
  $$('#illus-stage-pills .zh-lvl-btn').forEach((btn) =>
    btn.classList.toggle('active', btn.dataset.illusStage === stageMode)
  );
}

function renderActiveIllustration(card = currentCard, lang = uiLang()) {
  const s1Wrap = $('#stage1-illus-wrap');
  const s2Wrap = $('#stage2-illus-wrap');
  if (!card || state.showIllustrations === false) {
    if (s1Wrap) {
      s1Wrap.classList.add('hidden');
      s1Wrap.innerHTML = '';
    }
    if (s2Wrap) {
      s2Wrap.classList.add('hidden');
      s2Wrap.innerHTML = '';
    }
    return;
  }
  if (stage === 'detail') {
    if (s1Wrap) {
      s1Wrap.classList.add('hidden');
      s1Wrap.innerHTML = '';
    }
    renderStage2Illustration(card, lang, s2Wrap);
  } else if (state.illusStage === 'recall') {
    if (s2Wrap) {
      s2Wrap.classList.add('hidden');
      s2Wrap.innerHTML = '';
    }
    renderStage2Illustration(card, lang, s1Wrap);
  } else if (s1Wrap) {
    s1Wrap.classList.add('hidden');
    s1Wrap.innerHTML = '';
  }
}

function renderStage2Illustration(card, lang, wrapEl = null) {
  const wrap = wrapEl || $('#stage2-illus-wrap');
  if (!wrap) return;
  if (!card || state.showIllustrations === false) {
    wrap.classList.add('hidden');
    wrap.innerHTML = '';
    return;
  }

  const cached = state.customIllustrations?.[card.word] || null;
  if (card.kind === 'latex' && !cached) {
    wrap.classList.add('hidden');
    wrap.innerHTML = '';
    return;
  }

  wrap.classList.remove('hidden');

  if (cached?.hidden) {
    wrap.innerHTML = `
      <div class="illus-status-bar illus-hidden-bar">
        <span>🖼 ${escapeHtml(lang === 'en' ? 'Illustration hidden for this card' : '已屏蔽当前词条配图')}</span>
        <span class="illus-actions">
          <button type="button" class="mini-tool-btn" data-unhide-illus="1">${escapeHtml(lang === 'en' ? 'Restore' : '恢复显示')}</button>
        </span>
      </div>
    `;
    wrap.querySelector('[data-unhide-illus]')?.addEventListener('click', () => {
      state.customIllustrations[card.word].hidden = false;
      saveState(state);
      renderStage2Illustration(card, lang, wrap);
    });
    return;
  }

  if (!cached) {
    wrap.innerHTML = `
      <div class="illus-status-bar illus-loading">
        <span>⏳ ${escapeHtml(lang === 'en' ? 'Fetching web illustration (NASA / Wikipedia / Openverse)...' : '正在联网检索配图 (NASA / Wikipedia / Openverse)...')}</span>
      </div>
    `;
    triggerCardIllustrationFetch(card, false);
    return;
  }

  const items = Array.isArray(cached.items) ? cached.items : [];
  const validIndices = [];
  for (let i = 0; i < items.length; i += 1) {
    const u = items[i]?.thumb || items[i]?.url || '';
    if (u && !brokenIllusUrls.has(u)) validIndices.push(i);
  }

  if (!validIndices.length) {
    const emptyMsg = items.length
      ? (lang === 'en' ? 'Image host unreachable or blocked; try refetching.' : '外部图床暂不可达（可能需代理），可点重搜或屏蔽。')
      : (lang === 'en' ? 'No matching web illustration found.' : '暂未匹配到合适网络配图');
    wrap.innerHTML = `
      <div class="illus-status-bar illus-empty-bar">
        <span>🖼 ${escapeHtml(emptyMsg)}</span>
        <span class="illus-actions">
          <button type="button" class="mini-tool-btn" data-refetch-illus="1">${escapeHtml(lang === 'en' ? '⚡ Refetch' : '⚡ 重搜')}</button>
          <button type="button" class="mini-tool-btn" data-hide-illus="1">${escapeHtml(lang === 'en' ? '✕ Hide' : '✕ 屏蔽')}</button>
        </span>
      </div>
    `;
    wrap.querySelector('[data-refetch-illus]')?.addEventListener('click', () => {
      items.forEach((it) => {
        brokenIllusUrls.delete(it?.thumb || '');
        brokenIllusUrls.delete(it?.url || '');
      });
      delete state.customIllustrations[card.word];
      saveState(state);
      renderStage2Illustration(card, lang, wrap);
    });
    wrap.querySelector('[data-hide-illus]')?.addEventListener('click', () => {
      state.customIllustrations[card.word] = { ...(cached || {}), items, hidden: true };
      saveState(state);
      renderStage2Illustration(card, lang, wrap);
    });
    return;
  }

  const rawIdx = Math.max(0, Number(cached.idx || 0)) % items.length;
  const activeIdx = validIndices.includes(rawIdx) ? rawIdx : validIndices[0];
  if (activeIdx !== cached.idx) {
    cached.idx = activeIdx;
    saveState(state);
  }
  const activeItem = items[activeIdx];
  const imgUrl = activeItem.thumb || activeItem.url;
  const posInValid = validIndices.indexOf(activeIdx) + 1;
  const countLabel = `${posInValid} / ${validIndices.length}`;

  const miniGalleryHtml =
    validIndices.length > 1
      ? `<div class="illus-mini-strip">${validIndices
          .slice(0, 5)
          .map((idx) => {
            const it = items[idx];
            const u = it?.thumb || it?.url || '';
            return `<button type="button" class="illus-mini-btn${idx === activeIdx ? ' active' : ''}" data-pick-illus="${idx}" title="${escapeHtml(it?.title || card.word)}"><img src="${escapeHtml(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" /></button>`;
          })
          .join('')}</div>`
      : '';

  wrap.innerHTML = `
    <div class="illus-card">
      <button type="button" class="illus-thumb-btn" title="${escapeHtml(lang === 'en' ? 'Click to enlarge' : '点击查看大图')}">
        <img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(activeItem.title || card.word)}" loading="eager" decoding="async" referrerpolicy="no-referrer" />
      </button>
      <div class="illus-body">
        <div class="illus-head">
          <span class="illus-title-grp">
            <span>🖼 ${escapeHtml(lang === 'en' ? 'Illustration' : '词条配图')}</span>
            <span class="illus-src-badge">${escapeHtml(activeItem.source || 'Web')}</span>
            <span>${escapeHtml(countLabel)}</span>
          </span>
        </div>
        <div class="illus-caption">${escapeHtml(activeItem.title || card.word)}</div>
        <div class="illus-actions">
          ${validIndices.length > 1 ? `<button type="button" class="mini-tool-btn" data-cycle-illus="1">${escapeHtml(lang === 'en' ? '🔄 Next Image' : '🔄 换图')}</button>` : ''}
          <button type="button" class="mini-tool-btn" data-refetch-illus="1">${escapeHtml(lang === 'en' ? '⚡ Refetch' : '⚡ 重搜')}</button>
          <button type="button" class="mini-tool-btn" data-hide-illus="1">${escapeHtml(lang === 'en' ? '✕ Hide' : '✕ 屏蔽')}</button>
          <a class="illus-raw-link" href="${escapeHtml(activeItem.pageUrl || activeItem.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(lang === 'en' ? 'Source ↗' : '↗ 原图')}</a>
        </div>
        ${miniGalleryHtml}
      </div>
    </div>
  `;

  const imgEl = wrap.querySelector('.illus-thumb-btn img');
  imgEl?.addEventListener('error', () => {
    brokenIllusUrls.add(imgUrl);
    if (currentCard?.id === card.id) {
      renderStage2Illustration(card, lang, wrap);
    }
  });
  wrap.querySelector('.illus-thumb-btn')?.addEventListener('click', () => openIllusLightbox(activeItem, card.word));
  wrap.querySelectorAll('[data-pick-illus]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const pickedIdx = Number(btn.dataset.pickIllus);
      if (Number.isNaN(pickedIdx)) return;
      state.customIllustrations[card.word].idx = pickedIdx;
      saveState(state);
      renderStage2Illustration(card, lang, wrap);
    })
  );
  wrap.querySelector('[data-cycle-illus]')?.addEventListener('click', () => {
    const curPos = validIndices.indexOf(activeIdx);
    const nextIdx = validIndices[(curPos + 1) % validIndices.length];
    state.customIllustrations[card.word].idx = nextIdx;
    saveState(state);
    renderStage2Illustration(card, lang, wrap);
  });
  wrap.querySelector('[data-refetch-illus]')?.addEventListener('click', () => {
    items.forEach((it) => {
      brokenIllusUrls.delete(it?.thumb || '');
      brokenIllusUrls.delete(it?.url || '');
    });
    delete state.customIllustrations[card.word];
    saveState(state);
    renderStage2Illustration(card, lang, wrap);
  });
  wrap.querySelector('[data-hide-illus]')?.addEventListener('click', () => {
    state.customIllustrations[card.word].hidden = true;
    saveState(state);
    renderStage2Illustration(card, lang, wrap);
  });
}

function attachOverflowCues(container, overflowExs, baseCount, renderRowFn, lang, { footerLeftEl = null, insertBeforeEl = null } = {}) {
  if (!overflowExs.length) return;
  const isExpanded = Boolean(currentCard && expandedOverflowCardId === currentCard.id);
  const extraWrap = document.createElement('div');
  extraWrap.className = isExpanded ? 'ex-overflow-list' : 'ex-overflow-list hidden';
  overflowExs.forEach((ex, idx) => extraWrap.appendChild(renderRowFn(ex, baseCount + idx)));

  const toggleMoreBtn = document.createElement('button');
  toggleMoreBtn.type = 'button';
  toggleMoreBtn.className = 'ex-overflow-toggle';
  const expandLabel = tr(lang, 'exExpandMore', { n: overflowExs.length });
  const collapseLabel = tr(lang, 'exCollapseMore');
  toggleMoreBtn.textContent = isExpanded ? collapseLabel : expandLabel;
  toggleMoreBtn.addEventListener('click', () => {
    const opening = extraWrap.classList.contains('hidden');
    extraWrap.classList.toggle('hidden', !opening);
    toggleMoreBtn.textContent = opening ? collapseLabel : expandLabel;
    expandedOverflowCardId = opening && currentCard ? currentCard.id : null;
  });

  if (footerLeftEl) {
    footerLeftEl.prepend(toggleMoreBtn);
    if (insertBeforeEl) {
      container.insertBefore(extraWrap, insertBeforeEl);
    } else {
      container.appendChild(extraWrap);
    }
  } else {
    container.appendChild(toggleMoreBtn);
    container.appendChild(extraWrap);
  }
}

function renderLatexSymbolHtml(card) {
  const cmd = String(card?.latexCmd || '').trim();
  const sym = String(card?.symbol || '').trim();
  const needsMathMl =
    Boolean(card?.renderMathMl) ||
    /\\not(?:\s|\\|\{)/.test(cmd) ||
    /^\\n[a-zA-Z]+(?:\b|\{)/.test(cmd) ||
    /^\\(?:vec|hat|widehat|bar|overline|tilde|dot|ddot)\{/.test(cmd) ||
    /[\u0300-\u036f\u20d0-\u20ff]/.test(sym);
  if (needsMathMl && cmd) {
    return texToMathML(cmd, { display: false });
  }
  return escapeHtml(sym || card?.word || '');
}

function renderLatexNegChip(card, lang, { compact = false } = {}) {
  const forms = normalizeCardNeg(card);
  if (!forms.length) return '';
  return forms
    .map((form) => {
      const symbol = renderLatexSymbolHtml(form);
      const cmd = form.latexCmd ? `<code class="deck-latex-cmd">${escapeHtml(form.latexCmd)}</code>` : '';
      const label = lang === 'en' ? 'Negated form' : '否定形式';
      const word = form.word && !compact ? `<span class="latex-neg-word">${escapeHtml(form.word)}</span>` : '';
      return `<span class="latex-neg-chip" title="${escapeHtml(label)}">${symbol}${cmd}${word}</span>`;
    })
    .join('');
}

function renderLatexNegStoryRow(card, lang) {
  const forms = normalizeCardNeg(card);
  if (!forms.length) return '';
  const label = lang === 'en' ? 'Negated' : '否定形式';
  const values = forms
    .map((form) => {
      const symbol = renderLatexSymbolHtml(form);
      const cmd = form.latexCmd ? `<code class="deck-latex-cmd">${escapeHtml(form.latexCmd)}</code>` : '';
      const word = form.word ? `<span class="latex-neg-word">${escapeHtml(form.word)}</span>` : '';
      return `<span class="latex-neg-entry">${symbol}${cmd}${word}</span>`;
    })
    .join('');
  return `<div class="etym-row neg-form-row"><span class="etym-src neg-form-label">${escapeHtml(label)}</span><span class="etym-text neg-form-text">${values}</span></div>`;
}

function renderDeckNegLine(card, lang) {
  const content = renderLatexNegChip(card, lang, { compact: true });
  if (!content) return '';
  const label = lang === 'en' ? 'Negated' : '否定形式';
  return `<div class="deck-neg-line"><span class="deck-neg-label">${escapeHtml(label)}</span><span class="deck-neg-content">${content}</span></div>`;
}

function renderCardFormulaPreview(card, lang) {
  const wrap = $('#card-formula-wrap');
  if (!wrap) return;
  if (card?.kind !== 'latex') {
    wrap.classList.add('hidden');
    wrap.innerHTML = '';
    return;
  }
  const formulas = getFormulasForCard(card);
  if (!formulas.length) {
    wrap.classList.add('hidden');
    wrap.innerHTML = '';
    return;
  }
  if (formulaPreviewCardId !== card.id) {
    formulaPreviewCardId = card.id;
    formulaPreviewIdx = Math.floor(Math.random() * formulas.length);
  } else if (formulaPreviewIdx >= formulas.length || formulaPreviewIdx < 0) {
    formulaPreviewIdx = 0;
  }
  const f = formulas[formulaPreviewIdx];
  const countStr = `${formulaPreviewIdx + 1} / ${formulas.length}`;
  const shuffleLbl = lang === 'en' ? '🎲 Random Formula' : '🎲 换个公式';
  const copyLbl = lang === 'en' ? '📋 Copy TeX' : '📋 复制 TeX';
  wrap.innerHTML = `
    <div class="formula-head">
      <span class="formula-title"><span>📐 ${escapeHtml(lang === 'en' ? 'Formula Preview' : '公式实战预览')}</span><span class="formula-counter">${escapeHtml(countStr)}</span></span>
      <code class="formula-tex-code">${escapeHtml(f.tex)}</code>
      <span class="formula-actions">
        ${formulas.length > 1 ? `<button type="button" class="mini-tool-btn" data-shuffle-formula="1" title="${escapeHtml(lang === 'en' ? 'Show another random formula (F)' : '随机切换示例公式 (F)')}">${escapeHtml(shuffleLbl)} <kbd>F</kbd></button>` : ''}
        <button type="button" class="mini-tool-btn" data-copy-formula="1">${escapeHtml(copyLbl)}</button>
      </span>
    </div>
    <div class="formula-math-box">${texToMathML(f.tex)}</div>
    ${
      f.en || f.zh
        ? `<div class="formula-caption">
      <span class="formula-role">
        ${f.en ? `<span>${escapeHtml(f.en)}</span>` : ''}
        ${f.zh ? `<span class="zh-maskable">${escapeHtml(f.zh)}</span>` : ''}
      </span>
    </div>`
        : ''
    }
  `;
  wrap.querySelector('[data-shuffle-formula]')?.addEventListener('click', () => cycleRandomFormula());
  wrap.querySelector('[data-copy-formula]')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(f.tex).catch(() => {});
    }
    btn.textContent = lang === 'en' ? '✓ Copied' : '✓ 已复制';
    setTimeout(() => {
      if (btn.isConnected) btn.textContent = copyLbl;
    }, 1000);
  });
  wrap.classList.remove('hidden');
}

function cycleRandomFormula() {
  if (!currentCard || currentCard.kind !== 'latex') return;
  const formulas = getFormulasForCard(currentCard);
  if (formulas.length <= 1) return;
  const candidates = formulas.map((_, i) => i).filter((i) => i !== formulaPreviewIdx);
  formulaPreviewIdx = candidates[Math.floor(Math.random() * candidates.length)];
  renderCardFormulaPreview(currentCard, uiLang());
}

function renderStage2Full(card) {
  const lex = getLex(card);

  // 1. Single Unified ZH-EN Bilingual Definition (Chinese wrapped in .zh-maskable to prevent ZH dependency)
  const metaSubTail =
    card.kind === 'constellation'
      ? `${card.meaning} · gen. ${card.genitive} · ${card.abbr}`
      : card.kind === 'star'
      ? `${card.bayerShort} (${card.bayerFull}) · ${card.constellation} · mag ${card.mag}`
      : card.kind === 'latex'
      ? `${card.latexCmd || ''} · ${card.word || ''} · ${card.catalogType || ''}`.replace(/^ · | · $/g, '')
      : card.kind === 'object' || card.kind === 'region' || card.kind === 'neuro' || card.kind === 'meteo' || card.kind === 'academic' || String(card.kind || '').startsWith('lunar')
      ? `${card.catalogType || ''} · ${card.host || ''}`.replace(/^ · | · $/g, '')
      : '';
  const rows = buildUnifiedMeaningRows(card, lex);
  const contentScope = state.interpContentScope || 'middle';
  const interpLang = state.interpLang || 'zh_en';
  const showMetaZh = contentScope !== 'simple' && interpLang !== 'en' && card.zh && !rows.some((r) => r.zh && r.zh.includes(card.zh));
  const showTail = contentScope === 'detail' && metaSubTail;
  const metaSubHtml = showMetaZh || showTail
    ? `<span class="core-meta-sub">${showMetaZh ? `<span class="zh-maskable">${escapeHtml(card.zh)}</span>` : ''}${showMetaZh && showTail ? ' · ' : ''}${showTail ? escapeHtml(metaSubTail) : ''}</span>`
    : '';
  const sensesHtml = rows
    .map(
      (r) => `
      <div class="sense-line">
        ${r.pos ? `<span class="sense-pos">${escapeHtml(formatPosTag(r.pos))}</span>` : ''}
        <span class="sense-pair">
          ${r.zh ? `<span class="sense-zh zh-maskable">${escapeHtml(r.zh)}</span>` : ''}
          ${r.en ? `<span class="sense-en">${escapeHtml(r.en)}</span>` : ''}
        </span>
      </div>`
    )
    .join('');

  const lang = uiLang();
  const transMode = state.zhTransMode || 'veil';
  const showZhToggle = transMode !== 'show' && interpLang !== 'en';
  const zhToggleHtml = showZhToggle
    ? `<button type="button" class="mini-tool-btn${cardZhPeek ? ' active' : ''}" data-toggle-card-zh="1" title="${escapeHtml(tr(lang, 'peekBtnTitle'))}">${escapeHtml(tr(lang, 'peekBtnLabel'))} <kbd>T</kbd></button>`
    : '';
  const hasCustomDef = Boolean(getCardDefOverride(card.word));
  const hasNonDefaultOpt = (state.interpContentScope || 'middle') !== 'middle' || (state.interpCountScope || 'middle') !== 'middle' || (state.interpLang || 'zh_en') !== 'zh_en';
  const interpOptsBtnHtml = `<button type="button" class="mini-tool-btn${interpOptsOpen || hasNonDefaultOpt ? ' active' : ''}" data-toggle-interp-opts="1">${escapeHtml(tr(lang, 'interpOptBtn'))}</button>`;
  const interpEditBtnHtml = `<button type="button" class="mini-tool-btn${interpEditorOpen || hasCustomDef ? ' active' : ''}" data-toggle-interp-edit="1">${escapeHtml(tr(lang, 'interpEditBtn'))}</button>`;
  const kickerText = interpLang === 'en' ? 'English Definition · EN' : interpLang === 'zh' ? '中文释义 · ZH' : transMode !== 'show' ? tr(lang, 'coreKickerEnFirst') : tr(lang, 'coreKicker');

  $('#core-meaning').innerHTML = `
    <div class="core-head-row">
      <span class="core-kicker">${escapeHtml(kickerText)}${lex.star ? ` · Collins ★×${escapeHtml(lex.star)}` : ''}</span>
      <span class="core-head-tools">${metaSubHtml}${interpOptsBtnHtml}${interpEditBtnHtml}${zhToggleHtml}</span>
    </div>
    <div class="core-ec-list"></div>
  `;
  const coreEl = $('#core-meaning');
  if (interpOptsOpen) {
    renderInterpOptionsPanel(card, coreEl, lang);
  }
  coreEl.querySelector('.core-ec-list').innerHTML = sensesHtml;
  coreEl.querySelector('[data-toggle-card-zh]')?.addEventListener('click', toggleCardZhPeek);
  coreEl.querySelector('[data-toggle-interp-opts]')?.addEventListener('click', () => {
    interpOptsOpen = !interpOptsOpen;
    renderStage2Full(card);
  });
  coreEl.querySelector('[data-toggle-interp-edit]')?.addEventListener('click', () => {
    interpEditorOpen = !interpEditorOpen;
    renderStage2Full(card);
  });
  if (interpEditorOpen) {
    renderInterpEditor(card, lex, coreEl, lang);
  }

  // 2. Frequency-Budgeted High-Signal Cues + Dynamic Domain Fetch + Collapsible Overflow
  const { freq, all: curatedAll, primary: primaryExs, overflow: overflowExs } = getCuratedExamples(card);
  const exWrap = $('#stage2-examples-wrap');
  const shownCount = primaryExs.length;
  const totalCount = curatedAll.length;
  const domainProf = getCardDomainProfile(card);
  const headText = tr(lang, 'exHeadStage2', { shown: shownCount, total: totalCount });
  const dynLabel = tr(lang, 'dynFetchBtn', { src: domainProf.shortLabel });

  const rubyActive = state.readingScaffoldInCards !== false && (state.rubyMode || 'en') !== 'off';
  const wordRegex = buildTargetRegex(card.word, card);
  exWrap.innerHTML = `
    <div class="section-heading">
      <span>${escapeHtml(headText)}</span>
      <span class="ex-head-tools">
        <button type="button" class="mini-tool-btn${state.readingScaffoldInCards !== false ? ' active' : ''}" data-toggle-scaffold="1" title="${escapeHtml(tr(lang, 'scaffoldTitle'))}">${escapeHtml(tr(lang, 'scaffoldBtn'))} <kbd>G</kbd></button>
        <button type="button" class="mini-tool-btn" data-dyn-fetch="1" title="${escapeHtml(domainProf.sourceTag)}">${escapeHtml(dynLabel)}</button>
        <button type="button" class="mini-tool-btn" data-speak-ex1="1" title="${lang === 'en' ? 'Play top cue (S)' : '朗读第 1 条线索 (S)'}">${escapeHtml(tr(lang, 'speakEx1'))} <kbd>S</kbd></button>
      </span>
    </div>
  `;

  const makeExampleCard = (ex, idx) => {
    const item = document.createElement('div');
    item.className = 'example-card';
    item.dataset.exIdx = String(idx);
    const inlineSrc = renderExampleSourceBadge(ex.source, lang, ex.pageUrl);
    const enHtml = renderRubySentenceHtml(ex.en || '', {
      rubyMode: rubyActive ? (state.rubyMode || 'en') : 'off',
      density: state.readingDensity || 'normal',
      excludeWords: [card.word, ...String(card.word || '').split(/[\s-]+/)],
      customLexicon: state.customLexicon,
      targetRegex: wordRegex,
      cloakTarget: false,
      highlightTarget: Boolean(state.highlightTargetInExamples),
      structureHighlight: state.sentenceStructure !== false,
    });
    item.innerHTML = `
      <div class="example-top">
        <div class="example-en${rubyActive ? ' vt-scaffolded' : ''}">${enHtml}${inlineSrc}</div>
        <button type="button" class="sent-speak-btn" title="${lang === 'en' ? 'Play UK audio' : '英音朗读例句'}">🔊</button>
      </div>
      ${ex.zh ? `<div class="example-zh zh-maskable">${highlightChinese(ex.zh, card, lex)}</div>` : ''}
    `;
    linkifyArtifactTerms(item.querySelector('.example-en'));
    item.querySelector('.sent-speak-btn').addEventListener('click', () => playExampleRow(item, ex.en, ex.source));
    return item;
  };

  const exList = document.createElement('div');
  exList.className = 'examples-list';
  primaryExs.forEach((ex, idx) => exList.appendChild(makeExampleCard(ex, idx)));
  exWrap.appendChild(exList);

  attachOverflowCues(exWrap, overflowExs, shownCount, makeExampleCard, lang);

  bindExampleHeadTools(exWrap);

  // 3. Compact Full-Width Bottom Meta (wfs, Etymology, Word Family, Phrases) — external dicts stay cleanly in topbar popover
  const metaWrap = $('#stage2-meta-wrap');
  const metaCards = [];
  const wfsItems = [
    ...normalizeCardNeg(card).map((form) => ({
      name: lang === 'en' ? 'Negated' : '否定形式',
      value: [form.symbol, form.latexCmd, form.word].filter(Boolean).join(' · '),
    })),
    ...(lex.wfs || []),
  ];
  if (card.kind === 'constellation') {
    wfsItems.unshift({ name: lang === 'en' ? 'Genitive' : '属格', value: `${card.genitive} ${card.genitiveIpa || ''}`.trim() });
  }
  if (wfsItems.length) {
    metaCards.push(`
      <div class="detail-item">
        <div class="detail-label">${escapeHtml(lang === 'en' ? 'Word Forms' : '词形变化')}</div>
        <div class="wfs-inline">${wfsItems.map((w) => `<span class="wf-chip">${escapeHtml(w.name)}: <strong>${escapeHtml(w.value)}</strong></span>`).join('')}</div>
      </div>
    `);
  }
  if (lex.rel?.length) {
    const relGroups = new Map();
    for (const r of lex.rel) {
      const w = String(r?.word || '').trim();
      if (!w) continue;
      const posList = relGroups.get(w) || [];
      const posTag = r.pos ? formatPosTag(r.pos) : '';
      if (posTag && !posList.includes(posTag)) posList.push(posTag);
      relGroups.set(w, posList);
    }
    if (relGroups.size) {
      const relChips = Array.from(relGroups.entries())
        .map(
          ([w, posList]) =>
            `<span class="wf-chip"><strong>${escapeHtml(w)}</strong>${posList.length ? ` <span>(${escapeHtml(posList.join('/'))})</span>` : ''}</span>`
        )
        .join('');
      metaCards.push(`
        <div class="detail-item">
          <div class="detail-label">${escapeHtml(lang === 'en' ? 'Word Family' : '同根词族')}</div>
          <div class="wfs-inline">${relChips}</div>
        </div>
      `);
    }
  }
  if (lex.phrases?.length) {
    metaCards.push(`
      <div class="detail-item">
        <div class="detail-label">${escapeHtml(lang === 'en' ? 'Collocations' : '常用搭配')}</div>
        <div class="detail-val">${lex.phrases.map((p) => `<strong>${escapeHtml(p.phrase)}</strong> — <span class="zh-maskable">${escapeHtml(p.tran)}</span>`).join(' · ')}</div>
      </div>
    `);
  }
  if (lex.discriminate?.length) {
    metaCards.push(`
      <div class="detail-item">
        <div class="detail-label">${escapeHtml(lang === 'en' ? 'Usage Notes' : '近义辨析')}</div>
        <div class="detail-val">${lex.discriminate.map((d) => `<strong>${escapeHtml(d.word)}</strong>: ${escapeHtml(d.usage)}`).join(' · ')}</div>
      </div>
    `);
  }
  if (state.showMetaPanel && metaCards.length) {
    metaWrap.classList.remove('hidden');
    metaWrap.innerHTML = metaCards.join('');
  } else {
    metaWrap.classList.add('hidden');
    metaWrap.innerHTML = '';
  }
}

function normalizeDefKey(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function renderEnglishSemanticStory(wrap, stories, card) {
  const icon = '🧬';
  const defKey = normalizeDefKey(card?.en || '');
  const lexDefKey = normalizeDefKey(getLex(card)?.ee?.[0]?.tran || '');
  const rowsHtml = stories
    .filter((story) => {
      const txt = String(story?.text || '').trim();
      if (!txt) return false;
      const key = normalizeDefKey(txt);
      if (defKey && key === defKey) return false;
      if (lexDefKey && key === lexDefKey) return false;
      return true;
    })
    .slice(0, 2)
    .map((story, index) => {
      const source = escapeHtml(story.source || 'English Semantic Story');
      const sourceHtml = story.pageUrl
        ? `<a href="${escapeHtml(story.pageUrl)}" target="_blank" rel="noopener">${index === 0 ? `${icon} ` : ''}${source} ↗</a>`
        : `${index === 0 ? `${icon} ` : ''}${source}`;
      return `<div class="etym-row"><span class="etym-src">${sourceHtml}</span><span class="etym-text">${escapeHtml(String(story.text).trim())}</span></div>`;
    })
    .join('');
  const negRowHtml = renderLatexNegStoryRow(card, uiLang());
  if (!negRowHtml && !rowsHtml) {
    wrap.classList.add('hidden');
    wrap.innerHTML = '';
    return;
  }
  wrap.classList.remove('hidden');
  wrap.innerHTML = `<div class="etym-list">${negRowHtml}${rowsHtml}</div>`;
  wrap.querySelectorAll('.etym-text').forEach((el) => {
    linkifyArtifactTerms(el, {
      excludeWords: [card.word, ...String(card.word || '').split(/[\s-]+/)],
    });
  });
}

function fetchAndRenderEnglishSemanticStory(card, wrap) {
  if (semanticStoryInFlight.has(card.id)) return;
  const domainId = getCardDomainId(card);
  const task = fetchEnglishSemanticStory(card.word, { domainId, card })
    .then((story) => {
      if (!story?.text) return null;
      if (!state.customSemanticStories || typeof state.customSemanticStories !== 'object') {
        state.customSemanticStories = {};
      }
      const cached = { ...story, schema: SEMANTIC_STORY_CACHE_VERSION };
      state.customSemanticStories[card.id] = cached;
      saveState(state);
      if (currentCard?.id === card.id) {
        renderEnglishSemanticStory(wrap, [cached], card);
      }
      return cached;
    })
    .catch(() => null)
    .finally(() => semanticStoryInFlight.delete(card.id));
  semanticStoryInFlight.set(card.id, task);
}

function isStoredEnglishStoryRelevant(card, story) {
  const text = String(story?.text || '').trim();
  if (!text || /�|\bOld Tupi\b/i.test(text)) return false;
  const source = String(story?.source || '').toLowerCase();
  const lower = text.toLowerCase();
  const kind = String(card?.kind || '').toLowerCase();
  const domainId = getCardDomainId(card);

  if (kind === 'constellation') {
    const positive = /(constellation|astronom|celestial|myth|altar|latin|greek|star|sky|zodiac)/i.test(lower);
    const wrongHomonym = /\b(bird|tupi|room|building|company|band|album)\b/i.test(lower);
    if (!positive || wrongHomonym) return false;
  } else if (kind === 'star') {
    if (!/(star|stellar|constellation|arabic|persian|greek|latin|sky|astronom)/i.test(lower)) return false;
  } else if (domainId === 'meteo') {
    if (!/(cloud|weather|atmospher|meteor|aviation|sky|rain|climat|observ)/i.test(lower)) return false;
    if (/\b(room ceiling|interior|building|fan)\b/i.test(lower)) return false;
  } else if (domainId === 'regions') {
    if (/\b(ethnic group|people|population|language|tribe)\b/i.test(lower) && !/(country|nation|region|island|geograph)/i.test(lower)) return false;
  }

  return text.length >= 24 || !/wiktionary/i.test(source);
}

function buildCardEnglishStoryFallback(card) {
  if (card.kind === 'constellation') {
    const depiction = String(card.meaning || '').trim();
    const pieces = [
      `${card.word} is one of the 88 official constellations.`,
      depiction ? `Its traditional depiction is ${depiction.toLowerCase()}.` : '',
      card.abbr ? `Its IAU abbreviation is ${card.abbr}.` : '',
      card.genitive ? `Stars in this region use the Latin genitive ${card.genitive}.` : '',
    ];
    return pieces.filter(Boolean).join(' ');
  }
  if (card.kind === 'star') {
    return [
      `${card.word} is a named star in the constellation ${card.constellation}.`,
      card.bayerFull ? `It is cataloged as ${card.bayerFull}.` : '',
      card.mag ? `Its apparent magnitude is ${card.mag}.` : '',
    ].filter(Boolean).join(' ');
  }
  const structured = String(card.en || '').trim();
  if (structured) return structured;
  if (card.catalogType) return `${card.word} is a ${card.catalogType.toLowerCase()} term in this learning deck.`;
  if (card.host) return `${card.word} is studied in the ${card.host} topic.`;
  return `English semantic context for ${card.word} is being prepared.`;
}

function renderCurrentCard() {
  const flashcard = $('#flashcard');
  const emptyEl = $('#empty-queue');
  const dock = $('#action-dock');

  if (!currentCard) {
    flashcard.classList.add('hidden');
    dock.classList.add('hidden');
    emptyEl.classList.remove('hidden');
    const nextBtn = $('#btn-next-cat');
    const nextTarget = getNextCategoryTarget();
    if (nextBtn) {
      if (nextTarget) {
        const key = nextTarget.isBookSwitch ? 'nextBookBtn' : 'nextCatBtn';
        nextBtn.textContent = tr(uiLang(), key, { target: nextTarget.label });
        nextBtn.dataset.nextBook = nextTarget.book;
        nextBtn.dataset.nextRun = nextTarget.run;
        nextBtn.classList.remove('hidden');
      } else {
        nextBtn.classList.add('hidden');
      }
    }
    persistSessionPosition();
    return;
  }

  persistSessionPosition();
  syncVoiceLabel();
  flashcard.classList.remove('hidden');
  dock.classList.remove('hidden');
  emptyEl.classList.add('hidden');

  const card = currentCard;
  syncFavoriteUi();
  if (cardZhPeekCardId !== card.id) {
    cardZhPeek = false;
    cardZhPeekCardId = card.id;
  }
  syncCardZhPeek();
  const lex = getLex(card);
  const prog = getCardProgress(state, card.id);
  const showIpaFront = Boolean(state.showIpaFront);
  const reverseStarMode = card.kind === 'star' && activeBook === 'astro' && activeRun === '2' && starDirection === 'bayer-to-star';
  const isLatexCard = card.kind === 'latex';

  const lang = uiLang();
  const tags = [];
  if (card.kind === 'constellation') tags.push(`<span class="badge">${lang === 'en' ? 'Constellation' : '星座'}</span>`);
  else if (card.kind === 'star') tags.push(`<span class="badge">${lang === 'en' ? 'Star' : '恒星'}</span>`);
  else if (card.kind === 'lunar-term') tags.push(`<span class="badge">${lang === 'en' ? 'Lunar Term' : '月面通名/地质'}</span>`);
  else if (card.kind === 'lunar-feature') tags.push(`<span class="badge">${lang === 'en' ? 'Mare / Basin / Range' : '月海/盆地/山脉'}</span>`);
  else if (card.kind === 'lunar-crater') tags.push(`<span class="badge">${lang === 'en' ? 'Lunar Crater' : '月球环形山'}</span>`);
  else if (card.kind === 'claude-verb') tags.push(`<span class="badge">${lang === 'en' ? 'Claude Verb' : 'Claude 词汇'}</span>`);
  else if (card.kind === 'region') tags.push(`<span class="badge">${lang === 'en' ? 'Country / Region' : '国家/地区'}</span>`);
  else if (card.kind === 'neuro') tags.push(`<span class="badge">${lang === 'en' ? 'Neuro / Dream' : '神经/认知/梦境'}</span>`);
  else if (card.kind === 'academic') tags.push(`<span class="badge">${lang === 'en' ? 'Academic' : '学术研究'}</span>`);
  else if (card.kind === 'latex') tags.push(`<span class="badge">${lang === 'en' ? 'LaTeX Symbol' : 'LaTeX 符号'}</span>`);
  else tags.push(`<span class="badge">${escapeHtml(card.group || (lang === 'en' ? 'Celestial' : '天体'))}</span>`);

  if (stage === 'detail') {
    if (lex.star) tags.push(`<span class="badge badge-amber">${lang === 'en' ? 'Collins' : '柯林斯'} ★×${escapeHtml(lex.star)}</span>`);
    for (const exTag of (lex.exams || []).slice(0, 4)) {
      tags.push(`<span class="badge badge-sky">${escapeHtml(exTag)}</span>`);
    }
  }
  $('#card-tags').innerHTML = state.showCardTags ? tags.join('') : '';
  $('#card-tags').classList.toggle('hidden', !state.showCardTags);

  const intradayEntry = getIntradayEntry(state, card.id);
  const memPct = prog.status === 'mastered' ? 100 : prog.status === 'new' ? 0 : Math.min(95, Math.round(prog.reps * 22 + 15));
  $('#card-status-text').textContent = intradayEntry
    ? tr(lang, 'statusConsolidating', { done: intradayEntry.passesDone, req: intradayEntry.passesRequired })
    : prog.status === 'new'
    ? tr(lang, 'statusNew')
    : prog.status === 'mastered'
    ? tr(lang, 'statusMastered')
    : tr(lang, 'statusMem', { pct: memPct });
  $('#card-mem-fill').style.width = `${memPct}%`;

  const freq = getWordFrequencyProfile(card, lex);
  const freqPill = $('#card-freq-badge');
  if (freqPill) {
    freqPill.textContent = tr(lang, freq.i18nKey);
    freqPill.className = `freq-pill ${freq.badgeClass}`;
  }

  const memHistPill = $('#card-mem-history');
  if (memHistPill) {
    const showMemHist = state.showMemoryHistoryBeforeAnswer !== false || stage === 'detail';
    if (showMemHist && (prog.reps > 0 || prog.lapses > 0 || intradayEntry)) {
      let agoText = '';
      if (prog.updatedAt) {
        const diffDays = Math.floor((Date.now() - prog.updatedAt) / 86400_000);
        if (diffDays <= 0) {
          const diffHrs = Math.max(1, Math.floor((Date.now() - prog.updatedAt) / 3600_000));
          agoText = lang === 'en' ? `${diffHrs}h ago` : `${diffHrs}小时前`;
        } else {
          agoText = lang === 'en' ? `${diffDays}d ago` : `${diffDays}天前`;
        }
      }
      const totalMem = Math.max(prog.reps || 0, intradayEntry ? 1 : 0);
      memHistPill.textContent =
        prog.reps > 0 && agoText
          ? tr(lang, 'memHistoryFmt', { count: totalMem, ago: agoText })
          : tr(lang, 'memHistoryNewToday');
      memHistPill.classList.remove('hidden');
    } else {
      memHistPill.classList.add('hidden');
      memHistPill.textContent = '';
    }
  }

  const consPill = $('#card-consolidate-pill');
  if (consPill) {
    if (intradayEntry) {
      const modeKey = intradayEntry.mode === 'forgot' ? 'consForgot' : 'consFuzzy';
      consPill.textContent = tr(lang, modeKey, { done: intradayEntry.passesDone, req: intradayEntry.passesRequired });
      consPill.className = `consolidate-pill ${intradayEntry.mode === 'forgot' ? 'consolidate-forgot' : 'consolidate-fuzzy'}`;
    } else {
      consPill.className = 'consolidate-pill hidden';
      consPill.textContent = '';
    }
  }

  const stubbornPill = $('#card-stubborn-pill');
  if (stubbornPill) {
    if (prog.stubborn) {
      const nForgot = Math.max(prog.forgotCount || 0, prog.lapses || 0);
      const nFuzzy = Number(prog.fuzzyCount || 0);
      const partsZh = [];
      const partsEn = [];
      if (nForgot > 0) {
        partsZh.push(`忘×${nForgot}`);
        partsEn.push(`Forgot×${nForgot}`);
      }
      if (nFuzzy > 0) {
        partsZh.push(`模×${nFuzzy}`);
        partsEn.push(`Fuzzy×${nFuzzy}`);
      }
      stubbornPill.textContent =
        lang === 'en' ? `🧱 Stubborn · ${partsEn.join(' ')}` : `🧱 顽固词 · ${partsZh.join(' ')}`;
      stubbornPill.title =
        lang === 'en'
          ? `Forgot ×${nForgot}, Fuzzy ×${nFuzzy} (threshold: Forgot >=${STUBBORN_FORGOT_THRESHOLD} or Fuzzy >=${STUBBORN_FUZZY_THRESHOLD}). Saved in Stats to surface missing foundational EN words for your next dictionary.`
          : `不认识 ×${nForgot} · 模糊 ×${nFuzzy}（达到 不认识>=${STUBBORN_FORGOT_THRESHOLD} 或 模糊>=${STUBBORN_FUZZY_THRESHOLD} 即记为顽固词）：已沉淀底层词汇缺口至「统计」页。`;
      stubbornPill.classList.remove('hidden');
    } else {
      stubbornPill.classList.add('hidden');
      stubbornPill.textContent = '';
    }
  }

  const promptEl = $('#card-prompt');
  promptEl.classList.remove('card-latex-sym', 'card-latex-cmd');
  if (reverseStarMode) {
    promptEl.textContent = `${card.bayerShort} · ${card.bayerFull}`;
    $('#card-subprompt').innerHTML =
      stage === 'detail'
        ? `${escapeHtml(card.word)} · <span class="zh-maskable">${escapeHtml(card.zh)}</span>`
        : escapeHtml(`所属星座: ${card.constellation} (${card.constellationZh})`);
    $('#card-subprompt').classList.remove('hidden');
  } else if (isLatexCard) {
    const greekKey = String(card.word || '').replace(/^capital\s+/i, '').toLowerCase();
    const gInfo = GREEK_ALPHABET_INFO[greekKey];
    if (gInfo) {
      promptEl.innerHTML = `<span class="greek-case-pair"><span class="greek-upper">${escapeHtml(gInfo.upper)}</span><span class="greek-case-sep">/</span><span class="greek-lower">${escapeHtml(gInfo.lower)}</span></span>`;
      promptEl.classList.add('card-latex-sym');
      const cmdHtml = `<code class="latex-cmd-chip" title="Uppercase / Lowercase LaTeX commands">${escapeHtml(gInfo.upperCmd)} / ${escapeHtml(gInfo.lowerCmd)}</code>`;
      const wordHtml = `<strong class="latex-en-word">${escapeHtml(card.word)}</strong>`;
      const greekHtml = `<span class="greek-en-map">EN: ${escapeHtml(gInfo.en)} · ${escapeHtml(card.catalogType || '')}</span>`;
      $('#card-subprompt').innerHTML = [cmdHtml, wordHtml, greekHtml].join(' ');
    } else {
      promptEl.innerHTML = renderLatexSymbolHtml(card);
      promptEl.classList.add('card-latex-sym');
      const cmdHtml = card.latexCmd ? `<code class="latex-cmd-chip" title="LaTeX command">${escapeHtml(card.latexCmd)}</code>` : '';
      const wordHtml = `<strong class="latex-en-word">${escapeHtml(card.word)}</strong>`;
      $('#card-subprompt').innerHTML = [cmdHtml, wordHtml].filter(Boolean).join(' ');
    }
    $('#card-subprompt').classList.remove('hidden');
  } else {
    const { title: promptTitle, abbrChip: promptAbbr } = getDeckTitleAndAbbr(card, lang);
    promptEl.textContent = promptTitle;
    const abbrChip = promptAbbr ? `<span class="abbr-chip">${escapeHtml(promptAbbr)}</span>` : '';
    let tailText = '';
    if (stage === 'detail' && card.kind === 'star') {
      tailText = `${card.bayerShort} · mag ${card.mag}`;
    } else if (stage === 'detail' && card.kind === 'constellation') {
      tailText = `gen. ${card.genitive}`;
    } else if (stage === 'detail' && (card.kind === 'region' || card.kind === 'neuro' || card.kind === 'academic' || String(card.kind || '').startsWith('lunar'))) {
      if (card.abbrSource) {
        tailText = '';
      } else {
        const hostVal = lang === 'en' && /[\u4e00-\u9fff]/.test(String(card.host || '')) ? '' : (card.host || '');
        tailText = [card.catalogType || '', hostVal].filter(Boolean).join(' · ');
      }
    }
    if (abbrChip || tailText) {
      $('#card-subprompt').innerHTML = [abbrChip, tailText ? `<span>${escapeHtml(tailText)}</span>` : ''].filter(Boolean).join(' ');
      $('#card-subprompt').classList.remove('hidden');
    } else {
      $('#card-subprompt').classList.add('hidden');
      $('#card-subprompt').textContent = '';
    }
  }

  const dictPopGrid = $('#dict-pop-grid');
  if (dictPopGrid) {
    dictPopGrid.innerHTML = EXTERNAL_DICTS.map(
      (d) => `<a class="dict-link" href="${d.url(card.word)}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(d.name)}</span><small>${escapeHtml(d.sub)} ↗</small></a>`
    ).join('');
  }

  const usIpa = lex.usphone ? `/${lex.usphone}/` : card.ipa || '—';
  const ukIpa = lex.ukphone ? `/${lex.ukphone}/` : card.ipa || '—';
  const hideSpoilerStage1 = reverseStarMode;

  const artLinkHost = $('#card-artifact-link');
  if (artLinkHost) {
    artLinkHost.innerHTML = '';
    const chemHit = !(hideSpoilerStage1 && stage === 'recall') ? resolveChemTerm(card.word) : null;
    if (chemHit) {
      const label = chemHit.placeholder
        ? (lang === 'en' ? '⬡ 3D Molecule (Soon)' : '⬡ 分子占位')
        : (lang === 'en' ? '⬡ 3D Molecule' : '⬡ 3D 分子');
      artLinkHost.appendChild(
        createArtifactLinkEl({
          target: 'molecule-library',
          query: chemHit.mol,
          text: label,
          placeholder: chemHit.placeholder,
          pill: true,
        })
      );
      artLinkHost.classList.remove('hidden');
    } else {
      artLinkHost.classList.add('hidden');
    }
  }
  const showIpa = (showIpaFront && !hideSpoilerStage1) || stage === 'detail';
  $('#phonetic-bar').classList.toggle('hidden', !showIpa);
  $('#ipa-uk').textContent = ukIpa;
  $('#ipa-us').textContent = usIpa;
  $('#card-respell').textContent = state.showRespell && card.respell ? `(${card.respell})` : '';

  const etymWrap = $('#card-etym-wrap');
  if (etymWrap) {
    const seenEtymTexts = new Set();
    const realEtyms = (lex.etym || []).filter((et) => {
      const text = String(et?.text || '').trim();
      const key = text.toLocaleLowerCase();
      if (!et || et.source === 'Geo Atlas' || !text || seenEtymTexts.has(key)) return false;
      seenEtymTexts.add(key);
      return true;
    });
    const showStoryDirect =
      state.showMetaPanel !== false &&
      !(hideSpoilerStage1 && stage === 'recall');
    if (showStoryDirect) {
      const englishEtyms = realEtyms
        .filter((et) => !/[\u4e00-\u9fff]/.test(String(et.text || '')))
        .filter((et) => isStoredEnglishStoryRelevant(card, et));
      const cachedStory = state.customSemanticStories?.[card.id];
      if (englishEtyms.length) {
        renderEnglishSemanticStory(etymWrap, englishEtyms.map((et) => ({
          source: et.source || 'Etymology EN',
          text: et.text,
          pageUrl: et.url || '',
        })), card);
      } else if (cachedStory?.schema === SEMANTIC_STORY_CACHE_VERSION && cachedStory.text) {
        renderEnglishSemanticStory(etymWrap, [cachedStory], card);
      } else {
        const fallbackText = buildCardEnglishStoryFallback(card);
        renderEnglishSemanticStory(etymWrap, [{
          source: 'EN→EN Context',
          text: fallbackText,
        }], card);
        fetchAndRenderEnglishSemanticStory(card, etymWrap);
      }
    } else {
      renderEnglishSemanticStory(etymWrap, [], card);
    }

  }

  renderCardFormulaPreview(card, lang);
  maybeAutoEnrichDomainCues(card);

  const exBox = $('#stage1-example-box');
  if (stage === 'recall') {
    const { all: s1All, primary: examples, overflow: s1Overflow } = getCuratedExamples(card);
    const wordRegex = buildTargetRegex(card.word, card);

    const rubyActive = state.readingScaffoldInCards !== false && (state.rubyMode || 'en') !== 'off';
    exBox.innerHTML = `
      <div class="stage1-ex-grid"></div>
      <div class="stage1-ex-footer">
        <span class="stage1-ex-footer-left">
          <span class="stage1-ex-caption">${escapeHtml(tr(lang, 'exHeadStage1', { shown: examples.length, total: s1All.length }))}</span>
        </span>
        <span class="ex-head-tools">
          <button type="button" class="mini-tool-btn${state.readingScaffoldInCards !== false ? ' active' : ''}" data-toggle-scaffold="1" title="${escapeHtml(tr(lang, 'scaffoldTitle'))}">${escapeHtml(tr(lang, 'scaffoldBtn'))} <kbd>G</kbd></button>
          <button type="button" class="mini-tool-btn" data-speak-ex1="1" title="${lang === 'en' ? 'Play top cue (S)' : '朗读第 1 条线索 (S)'}">${escapeHtml(tr(lang, 'speakEx1'))} <kbd>S</kbd></button>
        </span>
      </div>
    `;
    const grid = exBox.querySelector('.stage1-ex-grid');
    const footerEl = exBox.querySelector('.stage1-ex-footer');
    const footerLeftEl = exBox.querySelector('.stage1-ex-footer-left');

    const makeStage1Row = (ex, idx) => {
      const rawSentence = ex.en || '';
      const displayHtml = renderRubySentenceHtml(rawSentence, {
        rubyMode: rubyActive ? (state.rubyMode || 'en') : 'off',
        density: state.readingDensity || 'normal',
        excludeWords: [card.word, ...String(card.word || '').split(/[\s-]+/)],
        customLexicon: state.customLexicon,
        targetRegex: wordRegex,
        cloakTarget: hideSpoilerStage1,
        highlightTarget: Boolean(state.highlightTargetInExamples),
        structureHighlight: state.sentenceStructure !== false,
      });
      const speakable = hideSpoilerStage1 ? rawSentence.replace(wordRegex, 'blank') : rawSentence;

      const inlineSrc = renderExampleSourceBadge(ex.source, lang, ex.pageUrl);
      const row = document.createElement('div');
      row.className = 'stage1-ex-row';
      row.dataset.exIdx = String(idx);
      row.innerHTML = `
        <div class="stage1-ex-body${rubyActive ? ' vt-scaffolded' : ''}">${displayHtml}${inlineSrc}</div>
        <button type="button" class="sent-speak-btn" title="${lang === 'en' ? 'Play UK audio' : '英音朗读例句'}">🔊</button>
      `;
      linkifyArtifactTerms(row.querySelector('.stage1-ex-body'), {
        excludeWords: hideSpoilerStage1 ? [card.word, ...String(card.word || '').split(/[\s-]+/)] : [],
      });
      row.querySelector('.sent-speak-btn').addEventListener('click', () => playExampleRow(row, speakable, ex.source));
      return row;
    };

    examples.forEach((ex, idx) => grid.appendChild(makeStage1Row(ex, idx)));
    attachOverflowCues(exBox, s1Overflow, examples.length, makeStage1Row, lang, {
      footerLeftEl,
      insertBeforeEl: footerEl,
    });
    bindExampleHeadTools(exBox);
    exBox.classList.remove('hidden');
  } else {
    exBox.classList.add('hidden');
    exBox.innerHTML = '';
  }

  const detailEl = $('#card-detail');
  detailEl.classList.toggle('hidden', stage !== 'detail');
  if (stage === 'detail') {
    renderStage2Full(card);
  }
  renderActiveIllustration(card, lang);

  const hints = previewButtonHints(prog, intradayEntry, lang, {
    allowFuzzyGraduate: state.allowFuzzyGraduate !== false,
  });
  const isFreshFirst = prog.status === 'new' && !intradayEntry;
  const hintBtn = $('#btn-toggle-hint');
  const hintTxt = $('#btn-toggle-hint-text');
  if (hintBtn && hintTxt) {
    hintBtn.classList.toggle('active', stage === 'detail');
    hintTxt.textContent = tr(lang, stage === 'detail' ? 'hintHideBtn' : 'hintShowBtn');
  }

  const wfBtn = $('#btn-well-familiar');
  const wfTxt = $('#btn-well-familiar-text');
  if (wfBtn && wfTxt) {
    const alreadyWf = Boolean(prog.wellFamiliar);
    wfBtn.classList.toggle('active', alreadyWf);
    wfTxt.textContent = tr(lang, alreadyWf ? 'wellFamiliarDone' : 'wellFamiliarBtn');
  }

  $('#know-btn-label').innerHTML = `${tr(lang, 'gradeKnow')} <kbd>1</kbd>`;
  $('#fuzzy-btn-label').innerHTML = `${isFreshFirst ? tr(lang, 'gradeUnsure') : tr(lang, 'gradeFuzzy')} <kbd>2</kbd>`;
  $('#forgot-btn-label').innerHTML = `${isFreshFirst ? tr(lang, 'gradeUnknown') : tr(lang, 'gradeForgot')} <kbd>3</kbd>`;
  $('#next-know').textContent = hints.know;
  $('#next-fuzzy').textContent = hints.fuzzy;
  $('#next-forgot').textContent = hints.forgot;
}

function clearAudioTimers() {
  if (autoExampleTimer) {
    clearTimeout(autoExampleTimer);
    autoExampleTimer = null;
  }
  $$('.playing').forEach((el) => el.classList.remove('playing'));
}

function playExampleRow(rowEl, text, source = '') {
  clearAudioTimers();
  if (currentCard && rowEl?.dataset?.exIdx !== undefined) {
    lastSpokenExampleCardId = currentCard.id;
    lastSpokenExampleIdx = Number(rowEl.dataset.exIdx);
  }
  if (rowEl) rowEl.classList.add('playing');
  const seqAtStart = getAudioSequence() + 1;
  speakSentence(
    text,
    state.voiceMode || 'kokoro-warm',
    () => {
      if (rowEl && getAudioSequence() === seqAtStart) rowEl.classList.remove('playing');
    },
    {
      preferAudio: source === 'Youdao',
      onBlocked: () => {
        pendingAudioUnlock = true;
      },
    }
  );
}

function playExampleAt(idx = 0) {
  if (!currentCard) return;
  const { primary, all } = getCuratedExamples(currentCard);
  const pool = primary.length ? primary : all;
  if (!pool.length) return;
  const safeIdx = idx >= 0 && idx < pool.length ? idx : 0;
  const chosen = pool[safeIdx];
  if (!chosen) return;
  lastSpokenExampleCardId = currentCard.id;
  lastSpokenExampleIdx = safeIdx;
  const reverseHidden =
    (currentCard.kind === 'star' &&
      activeBook === 'astro' &&
      activeRun === '2' &&
      starDirection === 'bayer-to-star') &&
    stage === 'recall';
  const raw = chosen.en || '';
  const text = reverseHidden ? raw.replace(buildTargetRegex(currentCard.word, currentCard), 'blank') : raw;
  const selector =
    stage === 'detail'
      ? `#stage2-examples-wrap [data-ex-idx="${safeIdx}"]`
      : `#stage1-example-box [data-ex-idx="${safeIdx}"]`;
  playExampleRow($(selector), text, chosen.source);
}

function playFirstExample() {
  playExampleAt(0);
}

function playRandomExample() {
  if (!currentCard) return;
  const { primary, all } = getCuratedExamples(currentCard);
  const pool = primary.length ? primary : all;
  if (!pool.length) return;
  if (pool.length === 1) {
    playExampleAt(0);
    return;
  }
  const sameCard = lastSpokenExampleCardId === currentCard.id;
  const candidates = pool
    .map((_, i) => i)
    .filter((i) => !(sameCard && i === lastSpokenExampleIdx));
  const list = candidates.length ? candidates : pool.map((_, i) => i);
  const picked = list[Math.floor(Math.random() * list.length)];
  playExampleAt(picked);
}

function syncCardZhPeek() {
  document.documentElement.dataset.cardZhPeek = cardZhPeek ? '1' : '0';
  $$('[data-toggle-card-zh]').forEach((btn) => btn.classList.toggle('active', cardZhPeek));
}

function toggleCardZhPeek() {
  if ((state.zhTransMode || 'veil') === 'show' || stage !== 'detail') return;
  cardZhPeek = !cardZhPeek;
  syncCardZhPeek();
}

function applyTransAndRubyState() {
  const transMode = ['hide', 'dim', 'veil', 'show'].includes(state.zhTransMode) ? state.zhTransMode : 'veil';
  const dimPct = Math.min(100, Math.max(0, Math.round(Number(state.zhDimLevel ?? 70))));
  const veilPct = Math.min(100, Math.max(0, Math.round(Number(state.zhVeilLevel ?? 100))));
  const rubyMode = ['en', 'zh', 'off'].includes(state.rubyMode) ? state.rubyMode : 'en';
  const density = ['light', 'normal', 'dense'].includes(state.readingDensity) ? state.readingDensity : 'normal';
  const color = state.readingRubyColor || '#10b981';
  const peek = state.zhPeekOnClick !== false;
  const hover = Boolean(state.zhHoverPeek);

  const dimRatio = dimPct / 100;
  const veilRatio = veilPct / 100;
  const textAlpha = transMode === 'show' ? 1 : Math.max(0, (1 - dimRatio) * (1 - veilRatio));
  const hasVeil = transMode !== 'show' && transMode !== 'hide' && veilRatio > 0.02;

  const root = document.documentElement;
  root.dataset.zhTrans = transMode;
  root.dataset.hasVeil = hasVeil ? '1' : '0';
  root.dataset.zhPeek = peek ? '1' : '0';
  root.dataset.zhHover = hover ? '1' : '0';
  root.dataset.highlightTarget = state.highlightTargetInExamples ? '1' : '0';
  root.dataset.sentenceStructure = state.sentenceStructure !== false ? '1' : '0';
  const isHeimuVeil = transMode === 'veil';
  root.style.setProperty('--ruby-color', color);
  root.style.setProperty('--zh-text-alpha', textAlpha.toFixed(3));
  root.style.setProperty(
    '--zh-veil-bg',
    !hasVeil
      ? 'transparent'
      : isHeimuVeil
      ? `rgba(6, 8, 12, ${(0.28 + 0.72 * veilRatio).toFixed(3)})`
      : `rgba(148, 163, 184, ${(0.12 * veilRatio).toFixed(3)})`
  );
  root.style.setProperty(
    '--zh-veil-border',
    !hasVeil
      ? 'transparent'
      : isHeimuVeil
      ? `rgba(255, 255, 255, ${(0.09 * veilRatio).toFixed(3)})`
      : `rgba(148, 163, 184, ${(0.2 * veilRatio).toFixed(3)})`
  );
  root.style.setProperty('--zh-veil-pad', hasVeil ? (isHeimuVeil ? '0 5px' : '1px 7px') : '0px');
  root.style.setProperty('--zh-mark-line', `rgba(56, 189, 248, ${(0.65 * textAlpha).toFixed(3)})`);

  $$('#zh-trans-pills .zh-lvl-btn').forEach((btn) =>
    btn.classList.toggle('active', btn.dataset.trans === transMode)
  );
  if ($('#zh-dim-range')) $('#zh-dim-range').value = String(dimPct);
  if ($('#zh-dim-val')) $('#zh-dim-val').textContent = `${dimPct}%`;
  if ($('#zh-veil-range')) $('#zh-veil-range').value = String(veilPct);
  if ($('#zh-veil-val')) $('#zh-veil-val').textContent = `${veilPct}%`;
  $('#zh-linear-sliders')?.classList.toggle('is-hidden', transMode === 'hide');

  $$('#ruby-mode-pills .zh-lvl-btn').forEach((btn) =>
    btn.classList.toggle('active', btn.dataset.ruby === rubyMode)
  );
  $$('#ruby-density-pills .zh-lvl-btn').forEach((btn) =>
    btn.classList.toggle('active', btn.dataset.density === density)
  );
  $$('#ruby-color-swatches .swatch-btn').forEach((btn) =>
    btn.classList.toggle('active', btn.dataset.color?.toLowerCase() === color.toLowerCase())
  );
  if ($('#toggle-zh-peek')) $('#toggle-zh-peek').checked = peek;
  if ($('#toggle-zh-hover')) $('#toggle-zh-hover').checked = hover;
  if ($('#toggle-scaffold-cards')) $('#toggle-scaffold-cards').checked = state.readingScaffoldInCards !== false;

  if (stage === 'detail' || stage === 'recall') {
    if (currentCard) renderCurrentCard();
  }
}

function applyFontSize(px) {
  const clamped = Math.min(19, Math.max(12, Number(px) || 14.5));
  const root = document.documentElement.style;
  root.setProperty('--ex-en-size', `${clamped}px`);
  root.setProperty('--ex-zh-size', `${Math.max(11, clamped - 1.5)}px`);
  root.setProperty('--def-size', `${Math.max(12, clamped - 0.5)}px`);
  root.setProperty('--word-hero-size', `${Math.round(clamped * 1.55)}px`);
  const rangeEl = $('#font-size-range');
  const valEl = $('#font-size-val');
  if (rangeEl) rangeEl.value = String(clamped);
  if (valEl) valEl.textContent = `${clamped}px`;
  return clamped;
}

const THEME_ORDER = ['claude-dark', 'claude-light', 'paper-dict', 'linear-dark', 'everforest', 'nord-deep', 'solarized-light', 'rose-pine'];

function isLightTheme(themeId) {
  return themeId === 'claude-light' || themeId === 'paper-dict' || themeId === 'solarized-light';
}

function applyTheme(themeId) {
  const norm = THEME_ORDER.includes(themeId) ? themeId : 'claude-dark';
  state.theme = norm;
  document.documentElement.dataset.theme = norm;
  $$('#theme-pills .theme-pill-btn').forEach((btn) =>
    btn.classList.toggle('active', btn.dataset.theme === norm)
  );
  const lang = uiLang();
  const names = tr(lang, 'themeNames') || {};
  const label = names[norm] || norm;
  const nextId = THEME_ORDER[(THEME_ORDER.indexOf(norm) + 1) % THEME_ORDER.length];
  const nextLabel = names[nextId] || nextId;
  const cycleLbl = $('#btn-cycle-theme-label');
  if (cycleLbl) cycleLbl.textContent = label;
  const cycleBtn = $('#btn-cycle-theme');
  if (cycleBtn) cycleBtn.title = tr(lang, 'cycleThemeTitle', { name: nextLabel });
  return norm;
}

function bindExampleHeadTools(rootEl) {
  rootEl.querySelector('[data-speak-ex1]')?.addEventListener('click', playFirstExample);
  rootEl.querySelector('[data-dyn-fetch]')?.addEventListener('click', (e) => fetchDynamicDomainCues(e.currentTarget));
  rootEl.querySelector('[data-toggle-scaffold]')?.addEventListener('click', toggleInCardScaffold);
}

function toggleInCardScaffold() {
  state.readingScaffoldInCards = !(state.readingScaffoldInCards !== false);
  const toggleEl = $('#toggle-scaffold-cards');
  if (toggleEl) toggleEl.checked = Boolean(state.readingScaffoldInCards);
  saveState(state);
  renderCurrentCard();
  scheduleQueueIllustrationPrefetch(currentCard, queueData);
  if (activeView === 'study') {
    syncUrlFromState({ replace: true });
  }
}

async function fetchDynamicDomainCues(btnEl) {
  if (!currentCard || !btnEl || btnEl.disabled) return;
  const card = currentCard;
  const lang = uiLang();
  const domainId = getCardDomainId(card);
  const prof = getCardDomainProfile(card);
  btnEl.disabled = true;
  btnEl.textContent = tr(lang, 'dynFetching', { src: prof.shortLabel });

  try {
    const res = await Promise.race([
      enrichDomainWord(card.word, {
        domainId,
        domainHint: `${prof.hint} ${card.host || ''} ${card.catalogType || ''}`.trim(),
        zhHint: card.zh || '',
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('domain_fetch_timeout')), 9000)),
    ]);
    const baseLex = getLex(card);
    const prevExs = Array.isArray(baseLex.examples) ? baseLex.examples : [];
    const seen = new Set(prevExs.map((x) => String(x.en || '').toLowerCase().replace(/\W+/g, '').slice(0, 60)));
    const fresh = (res.lex?.examples || []).filter((ex) => {
      const k = String(ex.en || '').toLowerCase().replace(/\W+/g, '').slice(0, 60);
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    if (fresh.length) {
      if (!state.customLexicon) state.customLexicon = {};
      state.customLexicon[card.word] = {
        ...baseLex,
        ee: baseLex.ee?.length ? baseLex.ee : res.lex?.ee || [],
        examples: [...fresh, ...prevExs].slice(0, 8),
      };
      saveState(state);
      if (currentCard?.id === card.id && stage === 'detail') {
        renderStage2Full(card);
        const nb = $('#stage2-examples-wrap [data-dyn-fetch]');
        if (nb) nb.textContent = tr(lang, 'dynAdded', { n: fresh.length });
        return;
      }
    }
    btnEl.textContent = tr(lang, 'dynNoNew');
  } catch {
    btnEl.textContent = tr(lang, 'dynNoNew');
  } finally {
    if (btnEl.isConnected) btnEl.disabled = false;
  }
}

async function maybeAutoEnrichDomainCues(card) {
  if (!card || domainCuesInFlight.has(card.id)) return;
  if (state.customCorpusEnriched?.[card.id] === DOMAIN_CUE_CACHE_VERSION) return;
  const baseLex = getLex(card);
  const examples = Array.isArray(baseLex.examples) ? baseLex.examples : [];
  const hasExternalSource = examples.some((ex) =>
    !/^(Math Usage|LaTeX Spec|LaTeX Guide|EN→EN Definition|Domain Context|Symbolic Ref)$/i.test(String(ex?.source || ''))
  );
  if (hasExternalSource) return;

  const task = (async () => {
    const options = {
      domainId: getCardDomainId(card),
      domainHint: `${getCardDomainProfile(card).hint} ${card.host || ''} ${card.catalogType || ''}`.trim(),
      zhHint: card.zh || '',
    };
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const result = await enrichDomainWord(card.word, options);
      if (result.lex?.examples?.length || attempt === 1) return result;
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
    return { lex: { examples: [] } };
  })()
    .then((res) => {
      const fresh = (res.lex?.examples || []).filter((ex) => String(ex?.en || '').trim());
      if (!fresh.length) return;
      if (!state.customLexicon) state.customLexicon = {};
      if (!state.customCorpusEnriched) state.customCorpusEnriched = {};
      const seen = new Set(examples.map((ex) => String(ex?.en || '').toLowerCase().replace(/\W+/g, '').slice(0, 60)));
      const unique = fresh.filter((ex) => {
        const key = String(ex.en || '').toLowerCase().replace(/\W+/g, '').slice(0, 60);
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      if (unique.length) {
        state.customLexicon[card.word] = {
          ...baseLex,
          ee: baseLex.ee?.length ? baseLex.ee : res.lex?.ee || [],
          examples: [...unique, ...examples].slice(0, 8),
        };
      }
      state.customCorpusEnriched[card.id] = DOMAIN_CUE_CACHE_VERSION;
      saveState(state);
      if (currentCard?.id === card.id && activeView === 'study') renderCurrentCard();
    })
    .catch(() => {})
    .finally(() => domainCuesInFlight.delete(card.id));
  domainCuesInFlight.set(card.id, task);
}

function getCardSpokenTerm(card) {
  if (!card) return '';
  const src = String(card.abbrSource || '').trim();
  const eqIdx = src.indexOf(' = ');
  if (eqIdx > 0) {
    return src.slice(eqIdx + 3).split(/\s*\/\s*/)[0].trim();
  }
  return card.word;
}

function playCardAudio(card, accent = 'uk', onDone = null, onBlocked = null) {
  if (!card) return;
  clearAudioTimers();
  speakTerm(getCardSpokenTerm(card), '', accent, false, state.voiceMode || 'kokoro-warm', onDone, onBlocked);
}

function playStudyAudioSequence(card, { withExample = true } = {}) {
  clearAudioTimers();
  stopAllAudio();
  pendingAudioUnlock = false;
  if (!card) return;
  const reverseHidden =
    (card.kind === 'star' &&
      activeBook === 'astro' &&
      activeRun === '2' &&
      starDirection === 'bayer-to-star') &&
    stage === 'recall';
  if (reverseHidden) return;

  const shouldExample = Boolean(withExample && state.autoPlayExample && getAllExamples(card).length);
  if (state.autoPlayAudio) {
    playCardAudio(
      card,
      'uk',
      shouldExample
        ? () => {
            if (!currentCard || currentCard.id !== card.id) return;
            const seqNow = getAudioSequence();
            autoExampleTimer = setTimeout(() => {
              if (currentCard?.id === card.id && getAudioSequence() === seqNow && state.autoPlayExample) {
                playFirstExample();
              }
            }, 240);
          }
        : null,
      () => {
        pendingAudioUnlock = true;
      }
    );
  } else if (shouldExample) {
    playFirstExample();
  }
}

function inspectCardById(cardId) {
  const target = findCardById(cardId);
  if (!target) return;
  if (target.book && target.book !== activeBook) {
    activeBook = target.book;
    state.activeBook = activeBook;
    saveState(state);
    updateRunPills();
  }
  switchView('study', { syncUrl: false });
  currentCard = target;
  stage = 'detail';
  lastSpokenExampleCardId = null;
  lastSpokenExampleIdx = -1;
  interpEditorOpen = false;
  expandedOverflowCardId = null;
  renderCurrentCard();
  persistSessionPosition();
  syncUrlFromState({ replace: false });
  playStudyAudioSequence(target, { withExample: true });
}

function toggleHintDetail() {
  if (!currentCard) return;
  const unlockedNow = pendingAudioUnlock;
  pendingAudioUnlock = false;
  stage = stage === 'detail' ? 'recall' : 'detail';
  interpEditorOpen = false;
  renderCurrentCard();
  if (state.autoPlayExample || unlockedNow) {
    playRandomExample();
  }
}

function playFeedbackChime(rating) {
  if (state.soundEffects !== false) {
    playGradeChime(rating);
  }
}

function gradeWellFamiliar() {
  if (!currentCard) return;
  interpEditorOpen = false;
  gradeAndAdvance('wellFamiliar');
}

function syncPrevWordButton() {
  const btn = $('#btn-undo');
  if (!btn) return;
  const lang = uiLang();
  const top = actionHistory[actionHistory.length - 1];
  btn.disabled = !top;
  btn.textContent = tr(lang, 'prevWord');
  btn.title = top ? tr(lang, 'prevWordTitle', { word: top.word }) : tr(lang, 'noPrevWord');
}

function gradeAndAdvance(rating) {
  if (!currentCard) return;
  playFeedbackChime(rating);
  const reviewedId = currentCard.id;
  const wasIntradayCard = Boolean(getIntradayEntry(state, reviewedId));
  const prevOverride = sessionOverrideQueue ? [...sessionOverrideQueue] : null;
  const prevLastGraded = lastGradedId;
  const prevRecentIds = [...recentCardIds];
  const prevConsecIntraday = consecutiveIntraday;
  const { prev, prevLogSnapshot, prevIntradaySnapshot, dayKey } = applyReview(
    state,
    currentCard,
    rating,
    Date.now(),
    { book: activeBook, runFilter: activeRun }
  );
  actionHistory.push({
    cardId: reviewedId,
    word: currentCard.word,
    book: activeBook,
    run: activeRun,
    prevProgress: prev,
    prevLog: prevLogSnapshot,
    prevIntraday: prevIntradaySnapshot,
    prevOverrideQueue: prevOverride,
    prevLastGradedId: prevLastGraded,
    prevRecentIds,
    prevConsecIntraday,
    dayKey,
  });
  if (actionHistory.length > 30) actionHistory.shift();
  lastGradedId = reviewedId;
  recentCardIds = [...recentCardIds.filter((id) => id !== reviewedId), reviewedId].slice(-6);
  consecutiveIntraday = wasIntradayCard ? consecutiveIntraday + 1 : 0;
  syncPrevWordButton();

  if (sessionOverrideQueue) {
    sessionOverrideQueue = sessionOverrideQueue.filter((c) => c.id !== reviewedId);
    if (getIntradayEntry(state, reviewedId)) {
      sessionOverrideQueue.push(currentCard);
    }
  }

  advanceNextWord();
}

function advanceNextWord() {
  stage = 'recall';
  lastSpokenExampleCardId = null;
  lastSpokenExampleIdx = -1;
  interpEditorOpen = false;
  expandedOverflowCardId = null;
  currentCard = null;
  refreshQueueAndCard(false);
  playStudyAudioSequence(currentCard, { withExample: true });
}

function undoLastGrade() {
  if (!actionHistory.length) return;
  const snap = actionHistory.pop();
  restoreReviewSnapshot(state, snap.cardId, snap);
  if (snap.book && snap.book !== activeBook) {
    activeBook = snap.book;
    state.activeBook = activeBook;
    saveState(state);
    syncDeckFilterLabels();
  }
  if (snap.run !== undefined) {
    activeRun = snap.run;
  }
  sessionOverrideQueue = snap.prevOverrideQueue ? [...snap.prevOverrideQueue] : null;
  lastGradedId = snap.prevLastGradedId ?? null;
  recentCardIds = Array.isArray(snap.prevRecentIds) ? [...snap.prevRecentIds] : [];
  consecutiveIntraday = Number(snap.prevConsecIntraday || 0);
  syncPrevWordButton();
  currentCard = findCardById(snap.cardId);
  stage = 'detail';
  lastSpokenExampleCardId = null;
  lastSpokenExampleIdx = -1;
  interpEditorOpen = false;
  expandedOverflowCardId = null;
  refreshQueueAndCard(true);
  playStudyAudioSequence(currentCard, { withExample: true });
}

function hasCjkText(str) {
  return /[\u4e00-\u9fff]/.test(String(str || ''));
}

function getDeckCardMeaning(card, lex, lang) {
  const customRows = getCardDefOverride(card.word) ? buildUnifiedMeaningRows(card, lex) : null;
  if (lang === 'en') {
    if (customRows?.length) {
      const enCustom = customRows.map((r) => r.en).filter(Boolean).slice(0, 2).join('; ');
      if (enCustom) return enCustom;
    }
    if (card.en) return card.en;
    if (card.meaning) {
      return card.kind === 'constellation' && card.genitive
        ? `${card.meaning} · gen. ${card.genitive}`
        : card.meaning;
    }
    if (card.kind === 'star') {
      return `${card.bayerFull || card.bayerShort || card.word}${card.constellation ? ` in ${card.constellation}` : ''}`;
    }
    const baseEn = getBaseMeaningRows(card, lex)
      .map((r) => r.en)
      .find((txt) => txt && !hasCjkText(txt));
    if (baseEn) return baseEn;
    if (card.kind === 'object') {
      return `${card.catalogType || 'Deep-Sky Object'}${card.host && !hasCjkText(card.host) ? ` in ${card.host}` : ''}`;
    }
    if (card.kind === 'claude-verb') {
      return `${card.category || 'Verb'} (${card.spinnerForm || card.word})`;
    }
    return card.catalogType || card.group || '';
  }

  if (customRows?.length) {
    return customRows.map((r) => r.zh || r.en).filter(Boolean).slice(0, 2).join('；');
  }
  return card.zh || card.en || '';
}

function getDeckCardHost(card, lang) {
  const candidates = [card.host, card.group, card.catalogType];
  for (const val of candidates) {
    if (!val) continue;
    if (lang === 'en' && hasCjkText(val)) continue;
    return val;
  }
  return '';
}

function getDeckCardMeta(card, lang) {
  const lex = getLex(card);
  const prog = getCardProgress(state, card.id);
  const ipaStr = lex.ukphone ? `/${lex.ukphone}/` : card.ipa || '';
  const displayMeaning = getDeckCardMeaning(card, lex, lang);
  const hostLabel = getDeckCardHost(card, lang);
  const catNames = tr(lang, 'catShort');
  const rIdx = Math.max(0, (Number(card.run) || 1) - 1);
  const runBadge = catNames[rIdx] || `Cat ${card.run || 1}`;
  const freq = getWordFrequencyProfile(card, lex);
  const stLabel =
    prog.status === 'new'
      ? tr(lang, 'deckNew')
      : prog.status === 'mastered'
      ? tr(lang, 'deckMastered')
      : tr(lang, 'deckLearning');
  const isCustom = String(card.id || '').startsWith('custom:');
  const canReset = prog.status !== 'new' || prog.stubborn || (prog.forgotCount || 0) > 0 || (prog.fuzzyCount || 0) > 0;
  const stubbornLabel = formatStubbornCounts(Math.max(prog.forgotCount || 0, prog.lapses || 0), prog.fuzzyCount || 0, lang);
  const fav = isCardFavorite(card);
  return { lex, prog, ipaStr, displayMeaning, hostLabel, runBadge, freq, stLabel, isCustom, canReset, stubbornLabel, fav };
}

function wireDeckItemActions(el, card, lang) {
  el.querySelector('[data-action="copy"]')?.addEventListener('click', async (e) => {
    e.stopPropagation();
    const btn = e.currentTarget;
    const text = card.latexCmd || card.word || '';
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = '✓';
      btn.classList.add('copied');
      setTimeout(() => {
        if (btn.isConnected) {
          btn.textContent = '⧉';
          btn.classList.remove('copied');
        }
      }, 1100);
    } catch {
      /* ignore clipboard denial */
    }
  });
  el.querySelector('[data-action="speak"]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    playCardAudio(card, 'uk');
  });
  el.querySelector('[data-action="favorite"]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleCardFavorite(card);
  });
  el.querySelector('[data-action="study"]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    inspectCardById(card.id);
  });
  el.querySelector('[data-action="reset"]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    resetProgressScope(state, { scope: 'cards', cardIds: [card.id], keepStubborn: false });
    renderDeckList();
    refreshQueueAndCard(true);
    renderStats();
  });
  el.querySelector('[data-action="delete"]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!window.confirm(lang === 'en' ? `Delete custom card "${card.word}"?` : `确认删除自定义词条「${card.word}」？`)) return;
    state.customCards = (state.customCards || []).filter((c) => c.id !== card.id);
    state.favoriteCardIds = (state.favoriteCardIds || []).filter((id) => id !== card.id);
    if (state.customLexicon && state.customLexicon[card.word]) {
      delete state.customLexicon[card.word];
    }
    resetProgressScope(state, { scope: 'cards', cardIds: [card.id], keepStubborn: false });
    if (currentCard?.id === card.id) currentCard = null;
    syncDeckFilterLabels();
    renderDeckList();
    refreshQueueAndCard(false);
    renderStats();
  });
}

function createDeckRowElement(card, lang) {
  const m = getDeckCardMeta(card, lang);
  const row = document.createElement('div');
  row.className = 'deck-row';
  const exCount = getAllExamples(card).length;
  const exText = lang === 'en' ? `${exCount} ex` : `例句 ${exCount} 条`;
  const srsNote =
    m.prog.status !== 'new'
      ? ` · ${lang === 'en' ? 'Next' : '下次'} ${formatIntervalLabel(m.prog.intervalDays || 1, lang)} · ease ${(m.prog.ease || 2.5).toFixed(2)}`
      : '';
  const subText =
    (card.kind === 'constellation'
      ? `${m.displayMeaning} · gen. ${card.genitive} (${card.abbr})`
      : card.kind === 'star'
      ? `${m.displayMeaning} · ${card.bayerShort} · mag ${card.mag}`
      : card.kind === 'region' || String(card.kind || '').startsWith('lunar')
      ? `${m.displayMeaning}${m.hostLabel ? ` · ${m.hostLabel}` : ''} · ${exText}`
      : `${m.displayMeaning} · ${exText}`) + srsNote;

  const copyTarget = card.latexCmd || card.word || '';
  const { title: rowTitle, abbrChip: rowAbbr } = getDeckTitleAndAbbr(card, lang);
  const abbrPillHtml = rowAbbr ? ` <code class="deck-latex-cmd deck-inline-abbr">${highlightDeckSearch(rowAbbr)}</code>` : '';
  const titleHead =
    card.kind === 'latex'
      ? `<span class="deck-latex-badge">${renderLatexSymbolHtml(card)}</span> <code class="deck-latex-cmd">${highlightDeckSearch(card.latexCmd || '')}</code> <strong>${highlightDeckSearch(card.word)}</strong>`
      : `<strong>${highlightDeckSearch(rowTitle)}</strong>${abbrPillHtml}`;
  row.innerHTML = `
      <div class="deck-row-main">
        <div class="deck-row-title">
          ${titleHead}
          <span class="ipa-text">${escapeHtml(m.ipaStr)}</span>
          <span class="freq-pill ${m.freq.badgeClass}">${escapeHtml(tr(lang, m.freq.i18nKey))}</span>
          <span class="badge">${escapeHtml(m.runBadge)}</span>
          <span class="badge badge-muted">${escapeHtml(m.stLabel)}</span>
          ${m.prog.stubborn ? `<span class="badge badge-rose">🧱 ${escapeHtml(m.stubbornLabel)}</span>` : ''}
        </div>
        <div class="deck-row-sub">${highlightDeckSearch(subText)}</div>
        ${renderDeckNegLine(card, lang)}
      </div>
      <div class="deck-row-actions">
        <button class="ghost-btn deck-copy-btn" type="button" data-action="copy" title="${escapeHtml(lang === 'en' ? `Copy ${copyTarget}` : `复制 ${copyTarget}`)}">⧉</button>
        <button class="phone-btn" type="button" data-action="speak" title="${lang === 'en' ? 'Pronounce' : '朗读'}">🔊</button>
        <button class="ghost-btn favorite-row-btn ${m.fav ? 'active' : ''}" type="button" data-action="favorite" aria-pressed="${m.fav ? 'true' : 'false'}" title="${escapeHtml(tr(lang, m.fav ? 'favoriteRemove' : 'favoriteAdd'))}">${m.fav ? '★' : '☆'}</button>
        <button class="ghost-btn" type="button" data-action="study">${escapeHtml(tr(lang, 'deckInspect'))}</button>
        ${m.canReset ? `<button class="ghost-btn" type="button" data-action="reset">${escapeHtml(tr(lang, 'deckResetCard'))}</button>` : ''}
        ${m.isCustom ? `<button class="ghost-btn danger-outline" type="button" data-action="delete">${escapeHtml(tr(lang, 'deckDeleteCard'))}</button>` : ''}
      </div>
    `;
  wireDeckItemActions(row, card, lang);
  return row;
}

function createDeckTileElement(card, lang, { showCatBadge = false } = {}) {
  const m = getDeckCardMeta(card, lang);
  const tile = document.createElement('div');
  const isMatrixCard = /\\begin\{(?:matrix|[pbBvV]matrix|smallmatrix|array)\}/.test(String(card.latexCmd || ''));
  tile.className = `deck-tile${isMatrixCard ? ' deck-tile-matrix' : ''}`;
  tile.setAttribute('role', 'button');
  tile.setAttribute('tabindex', '0');
  tile.title = lang === 'en' ? `Open "${card.word}" in Study` : `点击进入「${card.word}」精学`;
  const copyTarget = card.latexCmd || card.word || '';
  const subMeta =
    card.kind === 'constellation'
      ? `${card.abbr || ''} · ${card.genitive || ''}`.replace(/^\s*·\s*|\s*·\s*$/g, '')
      : card.kind === 'star'
      ? `${card.bayerShort || ''} · mag ${card.mag}`
      : card.kind === 'region' || String(card.kind || '').startsWith('lunar')
      ? m.hostLabel || m.ipaStr
      : m.ipaStr;
  const { title: tileTitle, abbrChip: tileAbbr } = getDeckTitleAndAbbr(card, lang);
  const headHtml =
    card.kind === 'latex'
      ? `<span class="deck-tile-sym">${renderLatexSymbolHtml(card)}</span>
         <div class="deck-tile-title-block">
           <code class="deck-latex-cmd deck-tile-cmd">${highlightDeckSearch(card.latexCmd || '')}</code>
           <strong class="deck-tile-word">${highlightDeckSearch(card.word)}</strong>
         </div>`
      : `<div class="deck-tile-title-block">
           <div class="deck-tile-word-row">
             <strong class="deck-tile-word">${highlightDeckSearch(tileTitle)}</strong>
             ${tileAbbr ? `<code class="deck-latex-cmd deck-inline-abbr">${highlightDeckSearch(tileAbbr)}</code>` : ''}
           </div>
           ${subMeta ? `<span class="deck-tile-submeta">${escapeHtml(subMeta)}</span>` : ''}
         </div>`;
  const pillsHtml =
    showCatBadge || m.prog.stubborn
      ? `<div class="deck-tile-pills">
           ${showCatBadge ? `<span class="badge">${escapeHtml(m.runBadge)}</span>` : ''}
           ${m.prog.stubborn ? `<span class="badge badge-rose" title="${escapeHtml(m.stubbornLabel)}">🧱</span>` : ''}
         </div>`
      : '';

  tile.innerHTML = `
      <div class="deck-tile-body">
        <div class="deck-tile-head">${headHtml}</div>
        <div class="deck-tile-meaning" title="${escapeHtml(m.displayMeaning || '')}">${highlightDeckSearch(m.displayMeaning || '')}</div>
        ${renderDeckNegLine(card, lang)}
        ${pillsHtml}
      </div>
      <div class="deck-tile-quick">
        <button class="ghost-btn deck-copy-btn" type="button" data-action="copy" title="${escapeHtml(lang === 'en' ? `Copy ${copyTarget}` : `复制 ${copyTarget}`)}">⧉</button>
        <button class="phone-btn" type="button" data-action="speak" title="${lang === 'en' ? 'Pronounce' : '朗读'}">🔊</button>
        <button class="ghost-btn favorite-row-btn ${m.fav ? 'active' : ''}" type="button" data-action="favorite" aria-pressed="${m.fav ? 'true' : 'false'}" title="${escapeHtml(tr(lang, m.fav ? 'favoriteRemove' : 'favoriteAdd'))}">${m.fav ? '★' : '☆'}</button>
      </div>
    `;
  wireDeckItemActions(tile, card, lang);
  tile.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    inspectCardById(card.id);
  });
  tile.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      inspectCardById(card.id);
    }
  });
  return tile;
}

function createDeckItemElement(card, lang, opts = {}) {
  return deckLayout === 'grid' ? createDeckTileElement(card, lang, opts) : createDeckRowElement(card, lang);
}

function buildDeckGroups(list, { favoriteView, sortMode, lang }) {
  if (sortMode !== 'order') return null;

  if (favoriteView) {
    const bookNames = tr(lang, 'bookNames') || {};
    const byBook = new Map();
    for (const card of list) {
      const b = card.book || 'astro';
      if (!byBook.has(b)) byBook.set(b, []);
      byBook.get(b).push(card);
    }
    return Array.from(byBook.entries()).map(([bookId, cards]) => ({
      key: `fav:${bookId}`,
      title: bookNames[bookId] || bookId,
      cards,
      runKey: null,
    }));
  }

  const cfg = getBookCfg(activeBook);
  const catNames = tr(lang, 'catShort');
  const bookRuns = getBookRuns(activeBook).map(Number);
  const byRun = new Map();
  for (const card of list) {
    const rawR = Number(card.run);
    const r = bookRuns.includes(rawR) ? rawR : bookRuns[0] || 1;
    if (!byRun.has(r)) byRun.set(r, []);
    byRun.get(r).push(card);
  }
  return bookRuns
    .filter((r) => byRun.has(r))
    .map((r) => ({
      key: `${activeBook}:run:${r}`,
      title: cfg.runs[r] || catNames[r - 1] || `Cat ${r}`,
      cards: byRun.get(r),
      runKey: r,
    }));
}

function highlightDeckSearch(value, query = $('#deck-search')?.value || '') {
  const text = String(value || '');
  const terms = Array.from(new Set(deckSearchTokens(query)))
    .filter((term) => term.length > 0)
    .sort((a, b) => b.length - a.length);
  const rawQuery = String(query || '').trim();
  if (!terms.length && rawQuery && rawQuery.length <= 12) terms.push(rawQuery);
  if (!terms.length) return escapeHtml(text);
  const pattern = terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const regex = new RegExp(pattern, 'giu');
  let result = '';
  let offset = 0;
  for (const match of text.matchAll(regex)) {
    const index = match.index || 0;
    result += escapeHtml(text.slice(offset, index));
    result += `<mark>${escapeHtml(match[0])}</mark>`;
    offset = index + match[0].length;
  }
  return result + escapeHtml(text.slice(offset));
}

function renderDeckList() {
  const q = $('#deck-search').value.trim();
  const runF = $('#deck-filter-run').value;
  const statusF = $('#deck-filter-status').value;

  const requestedSortMode = $('#deck-sort')?.value || 'order';
  const sortMode = q ? 'relevance' : requestedSortMode;
  const lang = uiLang();
  const favoriteView = statusF === 'favorites';
  $('#nav-favorites')?.classList.toggle('active', favoriteView && activeView === 'deck');
  $('#nav-deck')?.classList.toggle('active', !(favoriteView && activeView === 'deck'));
  const bookAll = favoriteView ? allCardsAllBooks() : activeBookCards();
  const searchScores = new Map();
  const runFilter = $('#deck-filter-run');
  if (runFilter) {
    runFilter.disabled = favoriteView || Boolean(q);
    runFilter.title = q
      ? (lang === 'en' ? 'Search spans every category in this book' : '搜索时将跨当前词书的全部分类')
      : '';
  }

  let list = bookAll.filter((c) => {
    if (!favoriteView && !q && runF !== 'all' && c.run !== Number(runF)) return false;
    const prog = getCardProgress(state, c.id);
    if (favoriteView) {
      if (!isCardFavorite(c)) return false;
    } else if (statusF === 'stubborn') {
      if (!prog.stubborn) return false;
    } else if (statusF !== 'all' && prog.status !== statusF) {
      return false;
    }
    if (!q) return true;
    const score = scoreDeckSearch(c, getLex(c), q);
    searchScores.set(c.id, score);
    return score > 0;
  });

  if (sortMode === 'relevance') {
    list = [...list].sort((a, b) =>
      (searchScores.get(b.id) || 0) - (searchScores.get(a.id) || 0) || (a.order || 0) - (b.order || 0)
    );
  } else if (sortMode === 'hard') {
    list = [...list].sort((a, b) => {
      const pa = getCardProgress(state, a.id);
      const pb = getCardProgress(state, b.id);
      const sa = (pa.stubborn ? 100 : 0) + Math.max(pa.forgotCount || 0, pa.lapses || 0) * 5 + (pa.fuzzyCount || 0) * 2 + (2.5 - (pa.ease || 2.5)) * 4;
      const sb = (pb.stubborn ? 100 : 0) + Math.max(pb.forgotCount || 0, pb.lapses || 0) * 5 + (pb.fuzzyCount || 0) * 2 + (2.5 - (pb.ease || 2.5)) * 4;
      return sb - sa || (a.order || 0) - (b.order || 0);
    });
  } else if (sortMode === 'alpha') {
    list = [...list].sort((a, b) => String(a.word || '').localeCompare(String(b.word || '')));
  } else if (sortMode === 'due') {
    list = [...list].sort((a, b) => {
      const pa = getCardProgress(state, a.id);
      const pb = getCardProgress(state, b.id);
      const da = pa.status === 'new' ? Number.MAX_SAFE_INTEGER : pa.dueAt || 0;
      const db = pb.status === 'new' ? Number.MAX_SAFE_INTEGER : pb.dueAt || 0;
      return da - db || (a.order || 0) - (b.order || 0);
    });
  }

  lastFilteredDeckCards = list;

  let cntNew = 0;
  let cntLearn = 0;
  let cntMast = 0;
  let cntStubborn = 0;
  for (const c of list) {
    const p = getCardProgress(state, c.id);
    if (p.status === 'new') cntNew += 1;
    else if (p.status === 'mastered') cntMast += 1;
    else cntLearn += 1;
    if (p.stubborn) cntStubborn += 1;
  }

  const sumEl = $('#deck-mgmt-summary');
  if (sumEl) {
    const scopeTotal = favoriteView ? allCardsAllBooks().length : bookAll.length;
    sumEl.textContent =
      lang === 'en'
        ? `${favoriteView ? 'Fav' : 'Matched'} ${list.length}/${scopeTotal}${q ? ' · Relevance' : ''}${cntStubborn ? ` · 🧱${cntStubborn}` : ''}`
        : `${favoriteView ? '收藏' : '匹配'} ${list.length}/${scopeTotal}${q ? ' · 相关度' : ''}${cntStubborn ? ` · 🧱${cntStubborn}` : ''}`;
    sumEl.title =
      lang === 'en'
        ? `New ${cntNew} · Learning ${cntLearn} · Mastered ${cntMast} · Stubborn ${cntStubborn}`
        : `未学 ${cntNew} · 在学 ${cntLearn} · 牢记 ${cntMast} · 顽固 ${cntStubborn}`;
  }
  const hasMatches = list.length > 0;
  if ($('#btn-deck-study-filtered')) $('#btn-deck-study-filtered').disabled = !hasMatches;
  if ($('#btn-deck-copy-tsv')) $('#btn-deck-copy-tsv').disabled = !hasMatches;
  if ($('#btn-deck-reset-scope')) $('#btn-deck-reset-scope').disabled = !hasMatches;

  const container = $('#deck-list');
  const prevScrollTop = container.scrollTop;
  container.innerHTML = '';

  if (!list.length) {
    container.innerHTML = `<div class="empty-queue"><p>${escapeHtml(tr(lang, 'deckEmpty'))}</p></div>`;
    return;
  }

  const frag = document.createDocumentFragment();
  const groups = buildDeckGroups(list, { favoriteView, runF, sortMode, lang });
  let totalVisibleCapable = 0;
  let renderedRows = 0;

  if (groups) {
    for (const grp of groups) {
      const isCollapsed = collapsedDeckGroups.has(grp.key);
      let gMast = 0;
      let gLearn = 0;
      for (const c of grp.cards) {
        const p = getCardProgress(state, c.id);
        if (p.status === 'mastered') gMast += 1;
        else if (p.status !== 'new') gLearn += 1;
      }

      const section = document.createElement('section');
      section.className = 'deck-cat-section';

      const header = document.createElement('div');
      header.className = 'deck-cat-header';

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'deck-cat-toggle';
      toggleBtn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
      const countMeta =
        lang === 'en'
          ? `${grp.cards.length} cards · ${gLearn + gMast} active · ${gMast} mastered`
          : `${grp.cards.length} 词 · 已学 ${gLearn + gMast} · 牢记 ${gMast}`;
      toggleBtn.innerHTML = `
        <span class="deck-cat-chevron">${isCollapsed ? '▸' : '▾'}</span>
        <span>${escapeHtml(grp.title)}</span>
        <span class="deck-cat-meta">${escapeHtml(countMeta)}</span>
      `;
      toggleBtn.addEventListener('click', () => {
        if (collapsedDeckGroups.has(grp.key)) collapsedDeckGroups.delete(grp.key);
        else collapsedDeckGroups.add(grp.key);
        renderDeckList();
      });
      header.appendChild(toggleBtn);

      if (!favoriteView && grp.runKey) {
        const actions = document.createElement('div');
        actions.className = 'deck-cat-actions';

        const scopeBtn = document.createElement('button');
        scopeBtn.type = 'button';
        scopeBtn.className = 'mini-tool-btn deck-cat-btn';
        if (runF === 'all') {
          scopeBtn.textContent = lang === 'en' ? 'Only this' : '仅看本类';
          scopeBtn.addEventListener('click', () => {
            if ($('#deck-filter-run')) $('#deck-filter-run').value = String(grp.runKey);
            deckVisibleLimit = 300;
            persistDeckFilters();
            renderDeckList();
            container.scrollTop = 0;
            syncUrlFromState({ replace: false });
          });
        } else {
          scopeBtn.textContent = lang === 'en' ? 'All categories' : '全部分类';
          scopeBtn.addEventListener('click', () => {
            if ($('#deck-filter-run')) $('#deck-filter-run').value = 'all';
            deckVisibleLimit = 300;
            persistDeckFilters();
            renderDeckList();
            container.scrollTop = 0;
            syncUrlFromState({ replace: false });
          });
        }
        actions.appendChild(scopeBtn);

        const studyBtn = document.createElement('button');
        studyBtn.type = 'button';
        studyBtn.className = 'mini-tool-btn deck-cat-btn';
        studyBtn.textContent = lang === 'en' ? '▶ Study' : '▶ 背本类';
        studyBtn.addEventListener('click', () => {
          sessionOverrideQueue = [...grp.cards];
          lastGradedId = null;
          switchView('study');
          stage = 'recall';
          currentCard = null;
          refreshQueueAndCard(false);
          playStudyAudioSequence(currentCard, { withExample: true });
        });
        actions.appendChild(studyBtn);
        header.appendChild(actions);
      }

      section.appendChild(header);

      if (!isCollapsed) {
        totalVisibleCapable += grp.cards.length;
        const remaining = Math.max(0, deckVisibleLimit - renderedRows);
        const slice = grp.cards.slice(0, remaining);
        if (slice.length) {
          const rowsWrap = document.createElement('div');
          rowsWrap.className = `deck-cat-rows ${deckLayout === 'grid' ? 'is-grid' : ''}`.trim();
          for (const card of slice) {
            rowsWrap.appendChild(createDeckItemElement(card, lang, { showCatBadge: favoriteView }));
            renderedRows += 1;
          }
          section.appendChild(rowsWrap);
        }
      }

      frag.appendChild(section);
    }
  } else {
    totalVisibleCapable = list.length;
    const flatWrap = document.createElement('div');
    flatWrap.className = `deck-cat-rows ${deckLayout === 'grid' ? 'is-grid' : ''}`.trim();
    for (const card of list.slice(0, deckVisibleLimit)) {
      flatWrap.appendChild(createDeckItemElement(card, lang, { showCatBadge: true }));
      renderedRows += 1;
    }
    frag.appendChild(flatWrap);
  }

  container.appendChild(frag);
  if (totalVisibleCapable > renderedRows) {
    const moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.className = 'secondary-btn deck-load-more';
    moreBtn.textContent =
      lang === 'en'
        ? `Show more (${renderedRows}/${totalVisibleCapable})`
        : `展开更多词条 (${renderedRows}/${totalVisibleCapable})`;
    moreBtn.addEventListener('click', () => {
      deckVisibleLimit += 200;
      renderDeckList();
    });
    container.appendChild(moreBtn);
  }
  container.scrollTop = Math.min(prevScrollTop, Math.max(0, container.scrollHeight - container.clientHeight));
}

function renderStats() {
  const lang = uiLang();
  const bookCards = activeBookCards();
  const stats = computeRunStats(bookCards, state);
  const allStats = computeRunStats(allCardsAllBooks(), state);
  const cfg = getBookCfg(activeBook);
  const log = state.dailyLogs[todayKey()] || { reviewed: 0, consolidationTaps: 0, graduated: 0 };

  $('#stats-summary').innerHTML =
    lang === 'en'
      ? `
    <div class="stat-card"><div class="stat-num">${log.reviewed || 0}</div><div class="stat-lbl">Studied Today (Hold ${log.consolidationTaps || 0}×)</div></div>
    <div class="stat-card"><div class="stat-num">${stats.all.learning + stats.all.mastered}/${stats.all.total}</div><div class="stat-lbl">${escapeHtml(cfg.name)} Active</div></div>
    <div class="stat-card"><div class="stat-num">${allStats.all.mastered}/${allStats.all.total}</div><div class="stat-lbl">Total Mastered (≥14d)</div></div>
    <div class="stat-card"><div class="stat-num">${stats.all.dueNow}</div><div class="stat-lbl">Current Book Due</div></div>
  `
      : `
    <div class="stat-card"><div class="stat-num">${log.reviewed || 0}</div><div class="stat-lbl">今日已背单词 (巩固 ${log.consolidationTaps || 0} 次)</div></div>
    <div class="stat-card"><div class="stat-num">${stats.all.learning + stats.all.mastered}/${stats.all.total}</div><div class="stat-lbl">${escapeHtml(cfg.name)} 已激活</div></div>
    <div class="stat-card"><div class="stat-num">${allStats.all.mastered}/${allStats.all.total}</div><div class="stat-lbl">全站总牢记 (≥14天)</div></div>
    <div class="stat-card"><div class="stat-num">${stats.all.dueNow}</div><div class="stat-lbl">当前词书到期</div></div>
  `;

  const bars = getBookRuns(activeBook).map((r) => ({
    label: cfg.runs[r] || `Cat ${r}`,
    s: stats[Number(r)] || { mastered: 0, learning: 0, total: 0, pctDone: 0 },
  }));
  $('#run-progress-bars').innerHTML = bars
    .map(
      ({ label, s }) => `
      <div>
        <div class="prog-row-head">
          <span>${escapeHtml(label)}</span>
          <span>${s.mastered + s.learning}/${s.total} (${s.pctDone}% · ${lang === 'en' ? 'Mastered' : '牢记'} ${s.mastered})</span>
        </div>
        <div class="prog-track"><div class="prog-fill" style="width:${s.pctDone}%"></div></div>
      </div>`
    )
    .join('');

  $('#daily-goal-select').value = String(state.dailyGoal);
  renderRetentionSvg();
  renderWordAnalytics();
}

function renderWordAnalytics() {
  const lang = uiLang();
  const all = allCardsAllBooks();
  const diag = computeDiagnostics(all, state);

  $('#ref-diag-cards').innerHTML =
    lang === 'en'
      ? `
    <div class="stat-card"><div class="stat-num">${diag.knowRate === null ? '—' : `${diag.knowRate}%`}</div><div class="stat-lbl">Initial Know Rate</div></div>
    <div class="stat-card"><div class="stat-num">${diag.activeIntradayCount}</div><div class="stat-lbl">Active Holds Today</div></div>
    <div class="stat-card"><div class="stat-num">${diag.totalLapses}</div><div class="stat-lbl">Total Lapses</div></div>
    <div class="stat-card"><div class="stat-num">${diag.hardCards.length}</div><div class="stat-lbl">Hard Bottlenecks</div></div>
  `
      : `
    <div class="stat-card"><div class="stat-num">${diag.knowRate === null ? '—' : `${diag.knowRate}%`}</div><div class="stat-lbl">今日初见认识率</div></div>
    <div class="stat-card"><div class="stat-num">${diag.activeIntradayCount}</div><div class="stat-lbl">当前待巩固词数</div></div>
    <div class="stat-card"><div class="stat-num">${diag.totalLapses}</div><div class="stat-lbl">累计遗忘次数</div></div>
    <div class="stat-card"><div class="stat-num">${diag.hardCards.length}</div><div class="stat-lbl">高频高难词数</div></div>
  `;

  const advisoryTips = buildWordAdvisory(diag);
  $('#word-advisory-box').innerHTML = `
    <strong>${lang === 'en' ? 'Study Advisory' : '学习诊断与策略建议'}</strong>
    <ul>${advisoryTips.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
  `;

  const weakWrap = $('#ref-weak-wrap');
  const practiceBtn = $('#btn-practice-weak');
  if (practiceBtn) practiceBtn.disabled = diag.hardCards.length === 0;

  if (!diag.hardCards.length) {
    weakWrap.innerHTML = `<div class="muted" style="margin-top:8px">${lang === 'en' ? 'No high-lapse/fuzzy words yet. Grading Fuzzy/Forgot accumulates hotspots here.' : '暂无高频遗忘/模糊词，背词过程中点击「模糊 / 忘记」会自动沉淀到这里。'}</div>`;
  } else {
    weakWrap.innerHTML = `
      <div class="detail-label" style="margin-top:8px">${lang === 'en' ? 'Hard / Fuzzy Hotspots (Click to inspect)' : '高频易错 / 模糊热点词（点击跳转精学）'}</div>
      <div class="weak-pills">
        ${diag.hardCards
          .map(
            ({ card, prog }) =>
              `<button type="button" class="weak-pill" data-card-id="${escapeHtml(card.id)}">
                <strong>${escapeHtml(card.word)}</strong>
                <span>${escapeHtml(formatStubbornCounts(Math.max(prog.forgotCount || 0, prog.lapses || 0), prog.fuzzyCount || 0, lang))} · ${escapeHtml(prog.lastRating === 'forgot' ? (lang === 'en' ? 'Forgot' : '忘') : prog.lastRating === 'fuzzy' ? (lang === 'en' ? 'Fuzzy' : '模') : formatIntervalLabel(prog.intervalDays, lang))}</span>
              </button>`
          )
          .join('')}
      </div>
    `;
    weakWrap.querySelectorAll('.weak-pill').forEach((btn) =>
      btn.addEventListener('click', () => inspectCardById(btn.dataset.cardId))
    );
  }

  renderStubbornGapPanel(diag, all, lang);
}

const GAP_BASIC_STOPWORDS = new Set([
  'that', 'this', 'with', 'from', 'they', 'them', 'their', 'these', 'those', 'which', 'what', 'when', 'where',
  'while', 'were', 'been', 'being', 'have', 'having', 'will', 'would', 'could', 'should', 'into', 'onto',
  'upon', 'about', 'over', 'under', 'through', 'during', 'before', 'after', 'between', 'among', 'within',
  'without', 'also', 'only', 'just', 'very', 'more', 'most', 'some', 'such', 'than', 'then', 'each', 'every',
  'both', 'other', 'another', 'many', 'much', 'well', 'even', 'still', 'like', 'used', 'using', 'uses',
  'make', 'made', 'makes', 'take', 'takes', 'taken', 'give', 'gives', 'given', 'call', 'called', 'known',
  'form', 'forms', 'part', 'parts', 'type', 'types', 'kind', 'word', 'words', 'name', 'named', 'term',
  'often', 'usually', 'especially', 'commonly', 'generally', 'typically', 'related', 'relating', 'associated',
  'denoting', 'denote', 'referring', 'refers', 'refer', 'indicating', 'indicates', 'representing', 'represents',
  'found', 'located', 'situated', 'first', 'second', 'third', 'large', 'small', 'high', 'long', 'main', 'one',
  'two', 'three', 'four', 'five', 'same', 'including', 'includes', 'include', 'consists', 'consisting',
]);

function analyzeStubbornLexicalGaps(stubbornCards, allCards, currentState) {
  if (!stubbornCards.length) return [];
  const deckByWord = new Map();
  for (const c of allCards) {
    const key = String(c.word || '').trim().toLowerCase();
    if (!key) continue;
    const p = getCardProgress(currentState, c.id);
    if (!deckByWord.has(key) || p.status === 'mastered') {
      deckByWord.set(key, { card: c, prog: p });
    }
  }

  const gapMap = new Map();
  const collectTokens = (text, excludeSet, sourceKind, stubbornWord) => {
    const tokens = String(text || '').toLowerCase().match(/[a-z]{4,}/g) || [];
    const seenInField = new Set();
    for (const tok of tokens) {
      if (GAP_BASIC_STOPWORDS.has(tok) || excludeSet.has(tok) || seenInField.has(tok)) continue;
      seenInField.add(tok);
      const existingDeck = deckByWord.get(tok);
      if (existingDeck && existingDeck.prog.status === 'mastered') continue;

      let rec = gapMap.get(tok);
      if (!rec) {
        rec = {
          word: tok,
          defHits: 0,
          exHits: 0,
          inDeck: Boolean(existingDeck),
          stubbornSet: new Set(),
        };
        gapMap.set(tok, rec);
      }
      if (sourceKind === 'def') rec.defHits += 1;
      else rec.exHits += 1;
      rec.stubbornSet.add(stubbornWord);
    }
  };

  for (const { card } of stubbornCards) {
    const lex = getLex(card);
    const ownParts = new Set(
      String(card.word || '')
        .toLowerCase()
        .split(/[\s-]+/)
        .filter((x) => x.length >= 3)
    );
    const defText = [
      card.en || '',
      ...(lex.ee || []).map((x) => x.tran || ''),
      ...(lex.collins || []).map((x) => x.tran || ''),
    ].join(' ');
    collectTokens(defText, ownParts, 'def', card.word);

    const exText = getCuratedExamples(card)
      .all.slice(0, 4)
      .map((ex) => ex.en || '')
      .join(' ');
    collectTokens(exText, ownParts, 'ex', card.word);
  }

  return Array.from(gapMap.values())
    .map((r) => ({
      ...r,
      sources: Array.from(r.stubbornSet),
      score:
        r.defHits * 3.5 +
        r.exHits * 1.4 +
        r.stubbornSet.size * 2.5 +
        (r.inDeck ? 0 : 2.2),
    }))
    .sort((a, b) => b.score - a.score || b.defHits - a.defHits || a.word.localeCompare(b.word))
    .slice(0, 24);
}

function formatStubbornCounts(forgotCount, fuzzyCount, lang) {
  const parts = [];
  if (forgotCount > 0) parts.push(lang === 'en' ? `F${forgotCount}` : `忘×${forgotCount}`);
  if (fuzzyCount > 0) parts.push(lang === 'en' ? `Z${fuzzyCount}` : `模×${fuzzyCount}`);
  return parts.join('·') || (lang === 'en' ? 'Stubborn' : '顽固');
}

function buildNextDictSeedTsv(stubbornCards, gaps) {
  const lines = ['# word\tcategory\tsource_context'];
  for (const { card, forgotCount, fuzzyCount = 0 } of stubbornCards) {
    lines.push(`${card.word}\tstubborn_word (forgot:${forgotCount}, fuzzy:${fuzzyCount})\t${card.zh || ''}`);
  }
  for (const g of gaps) {
    const bucket = g.inDeck ? 'in_deck_unmastered' : 'missing_foundational_candidate';
    lines.push(`${g.word}\t${bucket} (def:${g.defHits}, ex:${g.exHits})\tfrom: ${g.sources.slice(0, 4).join(', ')}`);
  }
  return lines.join('\n');
}

function renderStubbornGapPanel(diag, allCards, lang) {
  const host = $('#ref-stubborn-wrap');
  if (!host) return;
  const stubborn = diag.stubbornCards || [];
  if (!stubborn.length) {
    host.innerHTML = `
      <div class="detail-label" style="margin-top:6px">${escapeHtml(lang === 'en' ? `🧱 Stubborn Words & Next-Dict Foundation (Forgot >=${STUBBORN_FORGOT_THRESHOLD} or Fuzzy >=${STUBBORN_FUZZY_THRESHOLD})` : `🧱 顽固词沉淀与下版词典底层词汇缺口 (不认识≥${STUBBORN_FORGOT_THRESHOLD} / 模糊≥${STUBBORN_FUZZY_THRESHOLD})`)}</div>
      <div class="muted" style="font-size:11px;margin-top:4px">${escapeHtml(lang === 'en' ? `Words marked Forgot ${STUBBORN_FORGOT_THRESHOLD}+ times or Fuzzy ${STUBBORN_FUZZY_THRESHOLD}+ times automatically collect here, extracting underlying EN definition/example words to guide your next foundational dictionary.` : `累计标为「不认识」≥${STUBBORN_FORGOT_THRESHOLD} 次或「模糊」≥${STUBBORN_FUZZY_THRESHOLD} 次的词会自动沉淀于此，并提取其英文释义与例句中的未掌握底层词，作为下一次构建更基础词典的参考。`)}</div>
    `;
    return;
  }

  const gaps = analyzeStubbornLexicalGaps(stubborn, allCards, state);
  const pillsHtml = stubborn
    .map(
      ({ card, forgotCount, fuzzyCount = 0 }) => `
      <span class="stubborn-pill-item">
        <button type="button" class="stubborn-jump-btn" data-stubborn-id="${escapeHtml(card.id)}">
          <strong>${escapeHtml(card.word)}</strong>
          <span class="stubborn-count">${escapeHtml(formatStubbornCounts(forgotCount, fuzzyCount, lang))}</span>
        </button>
        <button type="button" class="stubborn-dismiss-btn" data-dismiss-stubborn="${escapeHtml(card.id)}" title="${escapeHtml(lang === 'en' ? 'Dismiss stubborn tag' : '移出顽固词清单')}">✕</button>
      </span>`
    )
    .join('');

  const gapsHtml = gaps.length
    ? `<div class="gap-list">${gaps
        .map((g) => {
          const badge = g.inDeck
            ? `<span class="gap-status-deck">${escapeHtml(lang === 'en' ? 'In Deck · Unmastered' : '在库未熟')}</span>`
            : `<span class="gap-status-missing">${escapeHtml(lang === 'en' ? 'Missing · Add Next' : '未入库 · 下版候选')}</span>`;
          const hits = lang === 'en' ? `Def×${g.defHits} · Ex×${g.exHits}` : `释义×${g.defHits} · 例句×${g.exHits}`;
          const from = `← ${g.sources.slice(0, 3).join(', ')}`;
          return `
            <div class="gap-chip">
              <div class="gap-chip-top"><span class="gap-word">${escapeHtml(g.word)}</span>${badge}</div>
              <div class="gap-meta">${escapeHtml(hits)} · ${escapeHtml(from)}</div>
            </div>`;
        })
        .join('')}</div>`
    : `<div class="muted" style="font-size:11px">${escapeHtml(lang === 'en' ? 'No missing foundational tokens detected yet.' : '暂未提取到未掌握的底层词条。')}</div>`;

  host.innerHTML = `
    <div class="stubborn-head-row">
      <div class="detail-label">${escapeHtml(lang === 'en' ? `🧱 Stubborn Words (${stubborn.length}) & Foundational Gaps` : `🧱 顽固词沉淀 (${stubborn.length} 词) · 下版建典参考`)}</div>
      <div class="stubborn-actions">
        <button type="button" class="mini-tool-btn" id="btn-drill-stubborn">${escapeHtml(lang === 'en' ? '🧱 Drill Stubborn' : '🧱 专项抽背')}</button>
        <button type="button" class="mini-tool-btn" id="btn-copy-gap-tsv">${escapeHtml(lang === 'en' ? '📋 Copy Next-Dict TSV' : '📋 复制建典词表')}</button>
      </div>
    </div>
    <div class="weak-pills">${pillsHtml}</div>
    <p class="gap-sub-note">${escapeHtml(lang === 'en' ? 'Underlying words extracted from EN definitions & example sentences of your stubborn words (prioritized for building your next foundational dictionary):' : '从上述顽固词的英文释义与例句中提取的高频底层词汇（EN→EN 语义卡壳时建议优先纳入下一版基础词典）：')}</p>
    ${gapsHtml}
  `;

  host.querySelectorAll('[data-stubborn-id]').forEach((btn) =>
    btn.addEventListener('click', () => inspectCardById(btn.dataset.stubbornId))
  );
  host.querySelectorAll('[data-dismiss-stubborn]').forEach((btn) =>
    btn.addEventListener('click', () => {
      dismissStubbornFlag(state, btn.dataset.dismissStubborn);
      renderWordAnalytics();
      if (currentCard?.id === btn.dataset.dismissStubborn) renderCurrentCard();
    })
  );
  host.querySelector('#btn-drill-stubborn')?.addEventListener('click', () => {
    sessionOverrideQueue = stubborn.map((x) => x.card);
    lastGradedId = null;
    switchView('study');
    stage = 'recall';
    currentCard = null;
    refreshQueueAndCard(false);
    playStudyAudioSequence(currentCard, { withExample: true });
  });
  host.querySelector('#btn-copy-gap-tsv')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const tsv = buildNextDictSeedTsv(stubborn, gaps);
    try {
      await navigator.clipboard.writeText(tsv);
      btn.textContent = lang === 'en' ? '✓ Copied TSV' : '✓ 已复制词表';
    } catch {
      btn.textContent = lang === 'en' ? 'Clipboard Blocked' : '剪贴板受限';
    }
    setTimeout(() => {
      if (btn.isConnected) btn.textContent = lang === 'en' ? '📋 Copy Next-Dict TSV' : '📋 复制建典词表';
    }, 1200);
  });
}

function renderRetentionSvg() {
  const lang = uiLang();
  $('#retention-svg').innerHTML = `
    <line x1="45" y1="20" x2="45" y2="160" stroke="#334155" stroke-width="1.5" />
    <line x1="45" y1="160" x2="615" y2="160" stroke="#334155" stroke-width="1.5" />
    <text x="14" y="28" fill="#93a4bd" font-size="11">100%</text>
    <text x="20" y="92" fill="#93a4bd" font-size="11">50%</text>
    <text x="24" y="162" fill="#93a4bd" font-size="11">0%</text>
    <text x="50" y="178" fill="#93a4bd" font-size="11">D0</text>
    <text x="150" y="178" fill="#93a4bd" font-size="11">D1</text>
    <text x="280" y="178" fill="#93a4bd" font-size="11">D3</text>
    <text x="420" y="178" fill="#93a4bd" font-size="11">D7</text>
    <text x="560" y="178" fill="#93a4bd" font-size="11">D14+</text>
    <path d="M45,24 Q120,122 260,144 T605,156" fill="none" stroke="#f43f5e" stroke-width="2" stroke-dasharray="5 5" />
    <path d="M45,24 Q95,66 155,78 L155,27 Q215,55 285,64 L285,25 Q350,43 425,49 L425,23 Q515,34 605,36" fill="none" stroke="#10b981" stroke-width="3" />
    <text x="430" y="142" fill="#fda4af" font-size="11">${lang === 'en' ? 'Forgetting curve (no review)' : '无复习遗忘曲线'}</text>
    <text x="415" y="18" fill="#10b981" font-size="11">${lang === 'en' ? 'SRS retention curve' : '间隔重复巩固曲线'}</text>
  `;
}

let lastImportedBatch = [];

async function handleImportText() {
  const lang = uiLang();
  const cfg = getBookCfg(activeBook);
  const raw = $('#import-textarea').value.trim();
  const feedback = $('#import-feedback');
  const logEl = $('#import-enrich-log');
  const studyBtn = $('#btn-study-imported');
  const importBtn = $('#btn-import-paste');
  if (!raw) {
    feedback.textContent = lang === 'en' ? 'Paste vocabulary lines first.' : '请先粘贴词表内容。';
    return;
  }

  const existingWords = new Set(activeBookCards().map((c) => c.word.toLowerCase()));
  const domainId = $('#import-domain-preset')?.value || BOOK_TO_DOMAIN[activeBook] || 'general';
  const added = [];
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const parts = trimmed.split('\t');
    const word = parts[0].trim();
    if (!word || existingWords.has(word.toLowerCase())) continue;
    existingWords.add(word.toLowerCase());
    added.push({
      id: `custom:${activeBook}:${word}`,
      book: activeBook,
      domainId,
      run: 3,
      kind: domainId === 'regions' ? 'region' : 'object',
      word,
      ipa: '—',
      respell: '',
      catalogType: 'Domain Import',
      host: $('#import-domain-hint')?.value.trim() || cfg.name,
      mag: '—',
      zh: parts[1]?.trim() || (lang === 'en' ? 'Custom Entry' : '自定义词条'),
      group: 'Custom',
      order: allCardsAllBooks().length + added.length + 1,
    });
  }

  if (!added.length) {
    feedback.textContent = lang === 'en' ? 'No new non-duplicate entries found.' : '没有检测到新的不重复词条。';
    return;
  }

  state.customCards = [...(state.customCards || []), ...added];
  state.customLexicon = state.customLexicon && typeof state.customLexicon === 'object' ? state.customLexicon : {};
  saveState(state);
  lastImportedBatch = added;
  syncDeckFilterLabels();
  updateRunPills();
  studyBtn?.classList.remove('hidden');

  const autoEnrich = $('#toggle-import-auto-enrich')?.checked;
  if (!autoEnrich) {
    feedback.textContent =
      lang === 'en'
        ? `Imported ${added.length} cards into "${cfg.name}" (auto-enrich off).`
        : `已导入 ${added.length} 条新词条到「${cfg.name}」（未开启联网补全）。`;
    return;
  }

  const domainHint = ($('#import-domain-hint')?.value || '').trim();
  importBtn.disabled = true;
  logEl.classList.remove('hidden');
  logEl.innerHTML = '';
  feedback.textContent =
    lang === 'en'
      ? `Added ${added.length} cards; fetching domain corpora...`
      : `已入库 ${added.length} 词，正在并发拉取多源科学语料...`;

  let done = 0;
  for (let i = 0; i < added.length; i += 3) {
    const chunk = added.slice(i, i + 3);
    await Promise.all(
      chunk.map(async (card) => {
        const res = await enrichDomainWord(card.word, {
          domainId,
          domainHint,
          zhHint: card.zh === '自定义词条' || card.zh === 'Custom Entry' ? '' : card.zh,
        });
        if (res.ipa && res.ipa !== '—') card.ipa = res.ipa;
        if (res.zh && res.zh !== '领域自建词条') card.zh = res.zh;
        if (res.catalogType) card.catalogType = res.catalogType;
        state.customLexicon[card.word] = res.lex;
        done += 1;
        const srcTxt = res.sourcesHit.length ? res.sourcesHit.join(' · ') : (lang === 'en' ? 'No matching cues yet' : '暂无匹配例句');
        const row = document.createElement('div');
        row.innerHTML = `<strong>${escapeHtml(card.word)}</strong> ${escapeHtml(card.ipa)} (${done}/${added.length}) — ${escapeHtml(srcTxt)} (+${res.lex.examples.length} ${lang === 'en' ? 'ex' : '句'})`;
        logEl.appendChild(row);
      })
    );
    saveState(state);
  }

  importBtn.disabled = false;
  feedback.textContent =
    lang === 'en'
      ? `Done! Imported and enriched ${added.length} multi-corpus cards.`
      : `完成！已导入并补全 ${added.length} 条多源例句词条。`;
  renderDeckList();
}

function syncVoiceLabel() {
  const el = $('#active-uk-voice-label');
  const lang = uiLang();
  const mode = state.voiceMode || 'kokoro-warm';
  if (el) {
    el.textContent =
      (lang === 'en' ? 'Active: ' : '当前: ') +
      describeActiveUkVoice(mode, currentCard?.word || '', lang);
  }
}

function buildWordAdvisory(diag) {
  const lang = uiLang();
  const tips = [];
  if (diag.knowRate !== null && diag.knowRate < 65) {
    tips.push(
      lang === 'en'
        ? 'Initial recognition is below 65%: keep Sentence ZH Trans on Veil or Pure EN with EN→EN Micro-Gloss so you parse English sentences directly.'
        : '今日初见认识率低于 65%：建议在「⚙ 设置」开启「遮罩 Veil」或「纯英 Hide」+「EN→EN 微上标」，优先用英文建构理解。'
    );
  }
  if (diag.activeIntradayCount >= 5) {
    tips.push(
      lang === 'en'
        ? `Intraday consolidation queue holds ${diag.activeIntradayCount} words: finish remaining Hold passes before switching categories.`
        : `当前巩固队列积压 ${diag.activeIntradayCount} 词：建议先消化完当日待巩固词（固）再切换新分类。`
    );
  }
  if (diag.hardCards.length >= 4) {
    tips.push(
      lang === 'en'
        ? `Found ${diag.hardCards.length} repeated-lapse/fuzzy words: launch a targeted Drill Hard Words pass.`
        : `检测到 ${diag.hardCards.length} 个高频遗忘/模糊词：可点击右上「抽背易错词」做一轮定向集中突破。`
    );
  }
  if (diag.stubbornCards?.length) {
    tips.push(
      lang === 'en'
        ? `Detected ${diag.stubbornCards.length} Stubborn Words (>=${STUBBORN_FORGOT_THRESHOLD}× Forgot): check the foundational EN definition/example vocabulary gaps below before building your next dictionary.`
        : `沉淀了 ${diag.stubbornCards.length} 个顽固词（≥${STUBBORN_FORGOT_THRESHOLD} 次不认识）：若 EN→EN 语义搭不起来，可优先查看下方「底层词汇缺口」并将未入库词纳入下版基础词典。`
    );
  }
  if (!tips.length) {
    tips.push(
      lang === 'en'
        ? 'Pace looks healthy: no abnormal lapse spike or consolidation backlog detected.'
        : '当前记忆节奏健康，暂无遗忘堆积或高风险易错集群，可按当前节奏继续推进。'
    );
  }
  return tips;
}

function buildWordMemoryMarkdown() {
  const all = allCardsAllBooks();
  const diag = computeDiagnostics(all, state);
  const tips = buildWordAdvisory(diag);
  const gaps = analyzeStubbornLexicalGaps(diag.stubbornCards || [], all, state);
  return [
    `# VocabTest [HACK] v${APP_VERSION} 单词记忆分析与建议 (${todayKey()})`,
    '',
    `- 今日学习: ${diag.log.reviewed || 0} 词 (巩固操作 ${diag.log.consolidationTaps || 0} 次, 结业 ${diag.log.graduated || 0} 词)`,
    `- 今日初见认识率: ${diag.knowRate === null ? '—' : `${diag.knowRate}%`} | 待巩固: ${diag.activeIntradayCount} 词 | 累计遗忘: ${diag.totalLapses} | 顽固词: ${(diag.stubbornCards || []).length} 词`,
    '',
    '## 学习策略建议 (HACK)',
    ...tips.map((t) => `- ${t}`),
    '',
    '## 高频遗忘 / 模糊热点词',
    ...(diag.hardCards.length
      ? diag.hardCards.map(
          ({ card, prog }) =>
            `- **${card.word}** (${card.zh || ''}) · 忘 ${Math.max(prog.forgotCount || 0, prog.lapses || 0)} 次 · ease ${prog.ease.toFixed(2)} · 下次 ${formatIntervalLabel(prog.intervalDays || 1, uiLang())}`
        )
      : ['- 暂无高难词条']),
    '',
    `## 顽固词沉淀 (>=${STUBBORN_FORGOT_THRESHOLD}次不认识) 与下版词典底层基础词缺口`,
    ...(diag.stubbornCards?.length
      ? [
          ...diag.stubbornCards.map(
            ({ card, forgotCount }) => `- **${card.word}** (${card.zh || ''}) · 累计不认识 ${forgotCount} 次`
          ),
          '',
          '### 释义/例句底层未掌握候选词',
          ...(gaps.length
            ? gaps.map(
                (g) =>
                  `- \`${g.word}\` [${g.inDeck ? '在库未熟' : '未入库 · 下版候选'}] (释义×${g.defHits} · 例句×${g.exHits} · ← ${g.sources.slice(0, 3).join(', ')})`
              )
            : ['- 暂无缺口词条']),
        ]
      : ['- 暂无顽固词']),
  ].join('\n');
}

function runAppSelfAudit(allCards) {
  let multiExCards = 0;
  let totalEx = 0;
  let nonWikiEx = 0;
  for (const c of allCards) {
    const exs = getLex(c).examples || [];
    totalEx += exs.length;
    if (exs.length >= 2) multiExCards += 1;
    for (const ex of exs) {
      if (ex.source && ex.source !== 'Wikipedia') nonWikiEx += 1;
    }
  }
  const mp3Total =
    Object.keys(AUDIO_MANIFEST.uk || {}).length +
    Object.keys(AUDIO_MANIFEST.us || {}).length +
    Object.keys(AUDIO_MANIFEST.ex || {}).length;
  const staleIntraday = (state.intraday || []).filter((i) => i.dayKey !== todayKey()).length;
  const lang = uiLang();
  return [
    {
      title: lang === 'en' ? 'Corpus Coverage' : '词库与例句覆盖',
      ok: multiExCards >= allCards.length - (state.customCards || []).length,
      badge: `${multiExCards}/${allCards.length}`,
      sub: lang === 'en' ? `${totalEx} total examples (avg ${(totalEx / allCards.length).toFixed(1)}/card)` : `共 ${totalEx} 条双语例句（均值 ${(totalEx / allCards.length).toFixed(1)}/词）`,
    },
    {
      title: lang === 'en' ? 'Non-Wiki Scientific Sources' : '非 Wiki 科学语料占比',
      ok: nonWikiEx > 0,
      badge: `${totalEx ? Math.round((nonWikiEx / totalEx) * 100) : 0}%`,
      sub: lang === 'en' ? `${nonWikiEx} examples from NASA, Journals, SE, etc.` : `${nonWikiEx} 条源自 NASA / 学术期刊 / SE / Selenography`,
    },
    {
      title: lang === 'en' ? 'Offline Neural Audio' : '离线语音资产审计',
      ok: mp3Total >= 500,
      badge: `${mp3Total} MP3`,
      sub: lang === 'en' ? 'Sonia UK / Jenny US bundled cleanly' : 'Sonia 英音 + Jenny 美音 + 例句全覆盖',
    },
    {
      title: lang === 'en' ? 'SRS & UI State Health' : '队列与界面状态一致性',
      ok: staleIntraday === 0,
      badge: staleIntraday === 0 ? 'OK' : `${staleIntraday} stale`,
      sub: lang === 'en' ? `UI: ${lang.toUpperCase()} · Trans: ${(state.zhTransMode || 'veil').toUpperCase()} · Ruby: ${(state.rubyMode || 'en').toUpperCase()} · v${APP_VERSION}` : `语言: ${lang.toUpperCase()} · 译文: ${state.zhTransMode || 'veil'} · 微注音: ${state.rubyMode || 'en'} · v${APP_VERSION}`,
    },
  ];
}

function buildAppAuditMarkdown() {
  const all = allCardsAllBooks();
  const checks = runAppSelfAudit(all);
  const notes = state.appAuditNotes || state.feedbackNotes || [];
  return [
    `# VocabTest [HACK] v${APP_VERSION} 软件自审计与工程迭代报告 (${todayKey()})`,
    '',
    '## 运行时系统自检 (Auto-Audit)',
    ...checks.map((c) => `- [${c.ok ? 'PASS' : 'WARN'}] **${c.title}** (\`${c.badge}\`): ${c.sub}`),
    '',
    '## 软件工程问题与迭代记录',
    ...(notes.length
      ? notes.map(
          (n) =>
            `- [${n.done ? 'x' : ' '}] **[${n.category} · ${n.severity}]** (${n.dayKey}): ${n.text}`
        )
      : ['- 暂无软件审计条目']),
  ].join('\n');
}

function renderRefView() {
  const lang = uiLang();
  const all = allCardsAllBooks();

  // MODULE 1 (Dev View Left): Software Self-Audit & Engineering Log
  const checks = runAppSelfAudit(all);
  $('#app-audit-checks').innerHTML = checks
    .map(
      (c) => `
    <div class="audit-check-card">
      <div class="audit-check-head">
        <span>${escapeHtml(c.title)}</span>
        <span class="badge ${c.ok ? 'badge-emerald' : 'badge-amber'}">${escapeHtml(c.badge)}</span>
      </div>
      <div class="audit-check-sub">${escapeHtml(c.sub)}</div>
    </div>`
    )
    .join('');

  const fbList = $('#fb-list');
  const notes = state.appAuditNotes || state.feedbackNotes || [];
  if (!notes.length) {
    fbList.innerHTML = `<div class="muted" style="margin-top:8px">${lang === 'en' ? 'No app audit entries yet. Record UX, SRS, speech, or feature findings above.' : '暂无软件审计条目，可在上方专门记录产品 Bug、交互或架构建议。'}</div>`;
  } else {
    fbList.innerHTML = notes
      .map(
        (item) => `
      <div class="fb-item ${item.done ? 'fb-done' : ''}" data-fb-id="${escapeHtml(item.id)}">
        <div class="fb-item-head">
          <div class="fb-item-tags">
            <span class="badge">${escapeHtml(item.category)}</span>
            <span class="badge ${String(item.severity).includes('Bug') ? 'badge-rose' : String(item.severity).includes('通过') ? 'badge-emerald' : 'badge-amber'}">${escapeHtml(item.severity)}</span>
            <span class="muted">${escapeHtml(item.dayKey)}</span>
          </div>
          <div class="fb-item-ops">
            <button type="button" class="ghost-btn" data-op="toggle">${item.done ? (lang === 'en' ? 'Reopen' : '重开') : (lang === 'en' ? 'Resolved' : '已解决')}</button>
            <button type="button" class="ghost-btn" data-op="del">${lang === 'en' ? 'Delete' : '删除'}</button>
          </div>
        </div>
        <div class="fb-item-body">${escapeHtml(item.text)}</div>
      </div>`
      )
      .join('');

    fbList.querySelectorAll('[data-op="toggle"]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const id = btn.closest('.fb-item').dataset.fbId;
        const target = (state.appAuditNotes || []).find((n) => n.id === id);
        if (target) {
          target.done = !target.done;
          state.feedbackNotes = state.appAuditNotes;
          saveState(state);
          renderRefView();
        }
      })
    );
    fbList.querySelectorAll('[data-op="del"]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const id = btn.closest('.fb-item').dataset.fbId;
        state.appAuditNotes = (state.appAuditNotes || []).filter((n) => n.id !== id);
        state.feedbackNotes = state.appAuditNotes;
        saveState(state);
        renderRefView();
      })
    );
  }

  // MODULE 3: Bottom Reference Spec
  $('#ref-spec-content').innerHTML =
    lang === 'en'
      ? `
    <div class="ref-card">
      <h4>1. MaiMemo-Style Intraday Consolidation vs. Long-Term SRS</h4>
      <table class="ref-table">
        <thead><tr><th>Stage</th><th>Know (1)</th><th>Unsure / Fuzzy (2)</th><th>Unknown / Forgot (3)</th></tr></thead>
        <tbody>
          <tr>
            <td><strong>Initial Daily Review</strong><br/><span class="muted">(Updates long-term interval)</span></td>
            <td>Done today;<br/>Interval <code>1d → 3d → I×E</code> (<code>≥14d</code> Mastered)</td>
            <td>Short review (<code>1d</code> or <code>×0.65</code>); enters Hold queue after <strong>5–8 cards</strong> (1 pass)</td>
            <td>Resets to <code>1d</code> + <code>lapses+1</code>; enters Hold queue after <strong>3–5 cards</strong> (2 passes)</td>
          </tr>
          <tr>
            <td><strong>Intraday Hold Queue</strong><br/><span class="muted">(Adaptive spacing + cooldown)</span></td>
            <td>Forgot 1st pass → recheck after <strong>7–10 cards</strong>;<br/>Target met → <strong>Done today</strong></td>
            <td>Reappears after <strong>6–9 cards</strong>; when Fuzzy Graduation is enabled, <strong>3×</strong> fuzzy graduates safely</td>
            <td>Resets hold progress, reappears after <strong>3–5 cards</strong> (<strong>6–9</strong> after 3×), guarded by 3-card cooldown</td>
          </tr>
        </tbody>
      </table>
      <p class="muted" style="margin-top:6px">Hold queue and interleaving are persisted and capped at 2 consecutive holds before mixing in due/new cards.</p>
    </div>

    <div class="ref-card">
      <h4>2. Keyboard Shortcuts &amp; Audio Flow</h4>
      <div class="ref-kv-grid">
        <div><kbd>Space</kbd><span>Toggle Hint / Meaning detail (does not grade)</span></div>
        <div><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd><span>Grade Know / Unsure / Unknown and advance</span></div>
        <div><kbd>W</kbd> / <kbd>4</kbd><span>✓ Familiar (mark Mastered immediately; undo with ←)</span></div>
        <div><kbd>R</kbd> / <kbd>E</kbd><span>Play UK / US word pronunciation</span></div>
        <div><kbd>S</kbd> / <kbd>G</kbd> / <kbd>T</kbd> / <kbd>Z</kbd><span>Play example / Ruby gloss / Reveal ZH / Previous card</span></div>
      </div>
    </div>

    <div class="ref-card">
      <h4>3. Multi-Corpus &amp; Bilingual Architecture (v${escapeHtml(APP_VERSION)})</h4>
      <ul class="ref-ul">
        <li><strong>Dynamic Domain Corpora (v${escapeHtml(APP_VERSION)})</strong>: Routes each book and custom import to matching open sources — Astro/Lunar (<code>NASA · Astro SE · Selenography</code>), Geo/Regions (<code>Wiki · Wikivoyage · History SE</code>), STEM/Med (<code>PubMed · PubChem · Math/Bio/Chem SE · Lean 4 Docs · Wikipedia · arXiv/OpenAlex</code>), and CS (<code>SO · CS SE · Lean 4 Docs</code>) with background enrichment and live <code>⚡ Fetch</code>.</li>
        <li><strong>Translation &amp; Custom Meanings</strong>: Supports <code>Hide / Dim / Veil / Show</code>, inline <code>EN→EN / ZH</code> micro-glosses, and Stage 2 <code>✎ Adjust Defs</code> for custom senses and POS formats.</li>
      </ul>
    </div>
  `
      : `
    <div class="ref-card">
      <h4>1. 墨墨风格 · 防机械循环当日巩固与长期调度分离规则</h4>
      <table class="ref-table">
        <thead><tr><th>点击时机</th><th>认识 (1)</th><th>模糊 / 不确定 (2)</th><th>忘记 / 不认识 (3)</th></tr></thead>
        <tbody>
          <tr>
            <td><strong>当日初次判定</strong><br/><span class="muted">(决定长期天数)</span></td>
            <td>当日结束；<br/>间隔 <code>1d → 3d → I×E</code> (<code>≥14d</code> 牢记)</td>
            <td>锁定短期复习 (<code>1d</code> 或原间隔 <code>×0.65</code>)；入巩固队列 <strong>隔 5~8 词</strong> 再现，巩固 <strong>1 次</strong> 即可</td>
            <td>锁定 <code>1天后</code> 重检 + <code>lapses+1</code>；入巩固队列 <strong>隔 3~5 词</strong> 再现，需巩固 2 次</td>
          </tr>
          <tr>
            <td><strong>当日巩固队列中</strong><br/><span class="muted">(弹性间距 + 冷却防连撞)</span></td>
            <td>忘记词第1次通过 → <strong>隔 7~10 词</strong>再检；<br/>达标 → <strong>当日巩固完成</strong></td>
            <td><strong>隔 6~9 词</strong>再见；开启「允许模糊完成」时，连续模糊达 <strong>3 次</strong>自动结词，避免死循环</td>
            <td>重置巩固进度，<strong>隔 3~5 词</strong>（≥3次放宽至 <strong>6~9 词</strong>）再现；受最近3词冷却与穿插上限保护</td>
          </tr>
        </tbody>
      </table>
      <p class="muted" style="margin-top:6px">巩固队列与出词穿插均持久化/受最近冷却窗口保护（最多连出 2 条巩固词后穿插新词/待复习词，绝不机械死磕 A→B→A→B）。</p>
    </div>

    <div class="ref-card">
      <h4>2. 键盘快捷键与语音流程</h4>
      <div class="ref-kv-grid">
        <div><kbd>Space</kbd><span>看提示 / 收起释义详情（不触发评分）</span></div>
        <div><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd><span>认识 / 不确定 / 不认识 专用直接 Pass 并推进下一词</span></div>
        <div><kbd>W</kbd> / <kbd>4</kbd><span>✓ 熟知（直接标为已牢记并移出复习队列，支持 ← 撤销）</span></div>
        <div><kbd>R</kbd> / <kbd>E</kbd><span>英音 (Sonia) / 美音 (Jenny) 读单词</span></div>
        <div><kbd>S</kbd> / <kbd>G</kbd> / <kbd>T</kbd> / <kbd>Z</kbd><span>读例句 / 微上标 / 揭晓中文 / 返回上一词</span></div>
      </div>
    </div>

    <div class="ref-card">
      <h4>3. 多学科语料与界面体系 (v${escapeHtml(APP_VERSION)})</h4>
      <ul class="ref-ul">
        <li><strong>动态领域语料引擎 (v${escapeHtml(APP_VERSION)})</strong>：每个词库与自定义导入自动绑定对应权威领域源——天文地质 (<code>NASA · Astro SE · Selenography</code>)、国家政区 (<code>Wiki Etymology/Geography/History · Wikivoyage · History SE</code>)、数理生化医 (<code>PubMed · PubChem · Math/Bio/Chem SE · Lean 4 Docs · Wikipedia · arXiv/OpenAlex</code>) 与计算机 (<code>SO · CS SE · Lean 4 Docs</code>)；卡片支持后台补源与 <code>⚡ 动态扩充</code> 实时拉取（9s 超时保护）。</li>
        <li><strong>译文策略与自定义释义 (v${escapeHtml(APP_VERSION)})</strong>：支持 <code>纯英 Hide / 淡化 Dim / 遮罩 Veil / 清晰 Show</code> 四态 + 线性微调与 <code>EN→EN / ZH</code> 微上标；Stage 2 内置 <code>✎ 调整释义</code>，支持勾选采纳官方义项、增删自定义释义及切换中/英文词性标签。</li>
      </ul>
    </div>
  `;
}

function resolveGithubRepoSlug() {
  const host = String(window.location.hostname || '').toLowerCase();
  const pathSegs = String(window.location.pathname || '').split('/').filter(Boolean);
  if (host.endsWith('.github.io')) {
    const owner = host.slice(0, -'.github.io'.length);
    if (owner && pathSegs.length && pathSegs[0] !== 'vocab-test') {
      return `${owner}/${pathSegs[0]}`;
    }
  }
  return 'hawaka6667-dev/artifact';
}

function buildIssueContextLines() {
  const cfg = getBookCfg(activeBook);
  const runLabel = activeRun === 'all' ? cfg.runs.all : cfg.runs[activeRun] || activeRun;
  const lines = [
    `- App: VocabTest v${APP_VERSION}`,
    `- View: ${activeView}${activeView === 'deck' ? ` (${deckLayout})` : ''}`,
    `- Book / Cat: ${activeBook} (${cfg.name}) · ${runLabel}`,
  ];
  if (currentCard) {
    lines.push(`- Card: ${currentCard.word}${currentCard.latexCmd ? ` (${currentCard.latexCmd})` : ''} [${currentCard.id}]`);
  }
  lines.push(`- UI / Theme: ${uiLang()} · ${state.theme || 'claude-dark'}`);
  lines.push(`- Viewport: ${window.innerWidth}×${window.innerHeight}`);
  lines.push(`- Route: ${window.location.href}`);
  return lines;
}

function syncIssueContextPreview() {
  const pre = $('#issue-context-preview');
  const includeCtx = $('#issue-include-context')?.checked ?? true;
  if (pre) {
    pre.classList.toggle('hidden', !includeCtx);
    if (includeCtx) pre.textContent = buildIssueContextLines().join('\n');
  }
  const useCardBtn = $('#btn-issue-use-card');
  if (useCardBtn) {
    useCardBtn.classList.toggle('hidden', !currentCard);
  }
}

function syncIssueModalText() {
  const lang = uiLang();
  const repoSlug = resolveGithubRepoSlug();
  const setText = (sel, val) => {
    const el = $(sel);
    if (el) el.textContent = val;
  };
  setText('#lbl-issue-modal-title', tr(lang, 'issueModalTitle'));
  setText('#lbl-issue-modal-sub', tr(lang, 'issueModalSub'));
  setText('#link-issue-browse', tr(lang, 'issueBrowseBtn'));
  $('#link-issue-browse')?.setAttribute('href', `https://github.com/${repoSlug}/issues?q=is%3Aissue+vocab-test`);
  setText('#lbl-issue-type', tr(lang, 'issueTypeLabel'));
  const tMap = tr(lang, 'issueTypes') || {};
  const tSel = $('#issue-type');
  if (tSel?.options) {
    for (const opt of tSel.options) {
      if (tMap[opt.value]) opt.textContent = tMap[opt.value];
    }
  }
  setText('#lbl-issue-title', tr(lang, 'issueTitleLabel'));
  if ($('#issue-title')) $('#issue-title').placeholder = tr(lang, 'issueTitlePh');
  setText('#lbl-issue-body', tr(lang, 'issueBodyLabel'));
  if ($('#issue-body')) $('#issue-body').placeholder = tr(lang, 'issueBodyPh');
  setText('#lbl-issue-include-ctx', tr(lang, 'issueIncludeCtx'));
  setText('#btn-issue-use-card', tr(lang, 'issueUseCardBtn'));
  setText('#btn-issue-github', tr(lang, 'issueSubmitGithub'));
  setText('#btn-issue-copy', tr(lang, 'issueCopyMd'));
  syncIssueContextPreview();
}

function openIssueModal() {
  const modal = $('#issue-modal');
  if (!modal) return;
  syncIssueModalText();
  if ($('#issue-status-msg')) $('#issue-status-msg').textContent = '';
  modal.classList.remove('hidden');
  $('#issue-title')?.focus();
}

function closeIssueModal() {
  $('#issue-modal')?.classList.add('hidden');
}

function buildIssuePayload() {
  const lang = uiLang();
  const typeVal = $('#issue-type')?.value || 'bug';
  const typeMap = tr(lang, 'issueTypes') || {};
  const typeLabel = typeMap[typeVal] || typeVal;
  const rawTitle = ($('#issue-title')?.value || '').trim();
  const rawBody = ($('#issue-body')?.value || '').trim();
  const includeCtx = $('#issue-include-context')?.checked ?? true;

  const prefix = `[VocabTest v${APP_VERSION}]`;
  const title = rawTitle
    ? rawTitle.startsWith('[VocabTest')
      ? rawTitle
      : `${prefix} ${rawTitle}`
    : `${prefix} ${typeLabel}`;

  const sections = [`**Type:** ${typeLabel}`];
  if (rawBody) sections.push(rawBody);
  if (includeCtx) {
    sections.push(`### Context\n${buildIssueContextLines().join('\n')}`);
  }
  const body = sections.join('\n\n');
  const labelMap = { bug: 'bug', content: 'content', feature: 'enhancement', ui: 'ui' };
  const labels = ['vocab-test', labelMap[typeVal]].filter(Boolean).join(',');
  return { rawTitle, rawBody, title, body, labels };
}

function positionSettingsPopover() {
  const pop = $('#settings-pop');
  const menu = pop?.querySelector('.pop-menu');
  const sum = $('#nav-settings-summary');
  if (!pop?.open || !menu || !sum) return;
  const rect = sum.getBoundingClientRect();
  const margin = 8;
  const maxW = Math.min(760, window.innerWidth - margin * 2);
  const top = Math.min(window.innerHeight - 140, Math.round(rect.bottom + 7));
  const left = Math.max(margin, Math.min(window.innerWidth - maxW - margin, Math.round(rect.right - maxW)));
  menu.style.width = `${maxW}px`;
  menu.style.top = `${Math.max(margin, top)}px`;
  menu.style.left = `${left}px`;
  menu.style.maxHeight = `${Math.max(200, window.innerHeight - Math.max(margin, top) - 10)}px`;
}

function bindEvents() {
  $('#nav-favorites')?.addEventListener('click', () => {
    const status = $('#deck-filter-status');
    const run = $('#deck-filter-run');
    if (status) status.value = 'favorites';
    if (run) run.value = 'all';
    state.deckFilters = {
      ...(state.deckFilters || {}),
      run: 'all',
      status: 'favorites',
    };
    persistDeckFilters();
    switchView('deck', { syncUrl: false });
    renderDeckList();
    syncUrlFromState({ replace: false });
  });
  $('#btn-share-url')?.addEventListener('click', async () => {
    const btn = $('#btn-share-url');
    const lang = uiLang();
    syncUrlFromState({ replace: true });
    try {
      await navigator.clipboard.writeText(window.location.href);
      if (btn) {
        btn.textContent = tr(lang, 'shareUrlCopied');
        btn.classList.add('copied');
        setTimeout(() => {
          if (btn.isConnected) {
            btn.textContent = tr(uiLang(), 'shareUrlBtn');
            btn.classList.remove('copied');
          }
        }, 1400);
      }
    } catch {
      window.prompt(lang === 'en' ? 'Copy share link:' : '复制分享链接：', window.location.href);
    }
  });
  $('#btn-issue-open')?.addEventListener('click', openIssueModal);
  $('#btn-audit-report-issue')?.addEventListener('click', openIssueModal);
  $('#btn-issue-close')?.addEventListener('click', closeIssueModal);
  $('#issue-modal')?.addEventListener('click', (e) => {
    if (e.target === $('#issue-modal')) closeIssueModal();
  });
  $('#issue-include-context')?.addEventListener('change', syncIssueContextPreview);
  $('#btn-issue-use-card')?.addEventListener('click', () => {
    if (!currentCard) return;
    const titleEl = $('#issue-title');
    if (!titleEl) return;
    const cardTag = `[${activeBook}] ${currentCard.latexCmd || currentCard.word}: `;
    if (!titleEl.value.includes(currentCard.word)) {
      titleEl.value = `${cardTag}${titleEl.value}`.slice(0, 140);
    }
    titleEl.focus();
  });
  $('#btn-issue-github')?.addEventListener('click', () => {
    const lang = uiLang();
    const msgEl = $('#issue-status-msg');
    const payload = buildIssuePayload();
    if (!payload.rawTitle && !payload.rawBody) {
      if (msgEl) msgEl.textContent = tr(lang, 'issueNeedInput');
      $('#issue-title')?.focus();
      return;
    }
    const repoSlug = resolveGithubRepoSlug();
    const params = new URLSearchParams({
      title: payload.title,
      body: payload.body.slice(0, 5500),
      labels: payload.labels,
    });
    const url = `https://github.com/${repoSlug}/issues/new?${params.toString()}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    if (msgEl) msgEl.textContent = tr(lang, 'issueOpenedMsg');
  });
  $('#btn-issue-copy')?.addEventListener('click', async () => {
    const lang = uiLang();
    const msgEl = $('#issue-status-msg');
    const payload = buildIssuePayload();
    if (!payload.rawTitle && !payload.rawBody) {
      if (msgEl) msgEl.textContent = tr(lang, 'issueNeedInput');
      $('#issue-title')?.focus();
      return;
    }
    const md = `# ${payload.title}\n\n${payload.body}`;
    try {
      await navigator.clipboard.writeText(md);
      if (msgEl) msgEl.textContent = tr(lang, 'issueCopiedMsg');
    } catch {
      window.prompt(lang === 'en' ? 'Copy Issue Markdown:' : '复制 Issue Markdown：', md);
    }
  });
  $$('.settings-tab').forEach((btn) =>
    btn.addEventListener('click', () => {
      const next = btn.dataset.settingsTab;
      $$('.settings-tab').forEach((tab) => {
        const selected = tab === btn;
        tab.classList.toggle('active', selected);
        tab.setAttribute('aria-selected', selected ? 'true' : 'false');
      });
      $$('[data-settings-panel]').forEach((panel) => {
        panel.hidden = panel.dataset.settingsPanel !== next;
      });
      $('.pop-settings-menu')?.scrollTo({ top: 0, behavior: 'smooth' });
    })
  );

  $$('.nav-btn[data-view]').forEach((btn) =>
    btn.addEventListener('click', () => {
      if (btn.dataset.view === 'deck') {
        if ($('#deck-filter-status')?.value === 'favorites') {
          $('#deck-filter-status').value = 'all';
        }
        if ($('#deck-filter-run') && isValidBookRun(activeRun, activeBook)) {
          $('#deck-filter-run').value = String(activeRun);
        }
        deckVisibleLimit = 300;
        persistDeckFilters();
      }
      switchView(btn.dataset.view);
    })
  );

  $('#book-select').addEventListener('change', (e) => {
    activeBook = e.target.value;
    state.activeBook = activeBook;
    saveState(state);
    syncImportPreset(activeBook);
    activeRun = '1';
    collapsedDeckGroups.clear();
    syncDeckFilterLabels();
    if ($('#deck-filter-run')) $('#deck-filter-run').value = '1';
    if ($('#deck-filter-status')?.value === 'favorites') $('#deck-filter-status').value = 'all';
    deckVisibleLimit = 300;
    persistDeckFilters();
    sessionOverrideQueue = null;
    stage = 'recall';
    interpEditorOpen = false;
    expandedOverflowCardId = null;
    currentCard = null;
    refreshQueueAndCard(false);
    playStudyAudioSequence(currentCard, { withExample: true });
    if (activeView === 'deck') {
      syncDeckFilterLabels();
      renderDeckList();
      if ($('#deck-list')) $('#deck-list').scrollTop = 0;
    }
    if (activeView === 'stats') renderStats();
    syncUrlFromState({ replace: false });
  });

  $('#run-select').addEventListener('change', (e) => {
    activeRun = e.target.value;
    if ($('#deck-filter-run') && isValidBookRun(activeRun, activeBook)) {
      $('#deck-filter-run').value = String(activeRun);
    }
    if ($('#deck-filter-status')?.value === 'favorites') $('#deck-filter-status').value = 'all';
    deckVisibleLimit = 300;
    persistDeckFilters();
    sessionOverrideQueue = null;
    stage = 'recall';
    interpEditorOpen = false;
    expandedOverflowCardId = null;
    currentCard = null;
    refreshQueueAndCard(false);
    playStudyAudioSequence(currentCard, { withExample: true });
    if (activeView === 'deck') {
      renderDeckList();
      if ($('#deck-list')) $('#deck-list').scrollTop = 0;
    }
    syncUrlFromState({ replace: false });
  });

  $('#settings-pop')?.addEventListener('toggle', () => {
    if ($('#settings-pop')?.open) positionSettingsPopover();
  });
  window.addEventListener('resize', () => {
    if ($('#settings-pop')?.open) positionSettingsPopover();
  });

  document.addEventListener('click', (e) => {
    const pop = $('#settings-pop');
    if (pop?.open && !pop.contains(e.target)) pop.open = false;
  });
  $('#btn-close-settings')?.addEventListener('click', () => {
    const pop = $('#settings-pop');
    if (pop) pop.open = false;
    $('#nav-settings-summary')?.focus();
  });

  $$('#star-direction-wrap .seg-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      starDirection = btn.dataset.dir;
      $$('#star-direction-wrap .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      stage = 'recall';
      renderCurrentCard();
    })
  );

  $('#font-size-range').addEventListener('input', (e) => {
    state.fontSize = applyFontSize(e.target.value);
    saveState(state);
  });
  $('#btn-font-dec').addEventListener('click', () => {
    state.fontSize = applyFontSize((state.fontSize || 14.5) - 0.5);
    saveState(state);
  });
  $('#btn-font-inc').addEventListener('click', () => {
    state.fontSize = applyFontSize((state.fontSize || 14.5) + 0.5);
    saveState(state);
  });
  $('#btn-font-reset').addEventListener('click', () => {
    state.fontSize = applyFontSize(14.5);
    saveState(state);
  });

  $$('#zh-trans-pills .zh-lvl-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      const m = btn.dataset.trans;
      state.zhTransMode = m;
      if (m === 'show') {
        state.zhDimLevel = 0;
        state.zhVeilLevel = 0;
      } else if (m === 'dim') {
        state.zhDimLevel = state.zhDimLevel > 0 && state.zhDimLevel < 100 ? state.zhDimLevel : 68;
        state.zhVeilLevel = 0;
      } else if (m === 'veil') {
        state.zhDimLevel = state.zhDimLevel > 0 ? state.zhDimLevel : 70;
        state.zhVeilLevel = state.zhVeilLevel >= 20 ? state.zhVeilLevel : 100;
      }
      saveState(state);
      applyTransAndRubyState();
    })
  );
  $('#zh-dim-range')?.addEventListener('input', (e) => {
    state.zhDimLevel = Number(e.target.value);
    state.zhTransMode = (state.zhVeilLevel || 0) > 4 ? 'veil' : state.zhDimLevel === 0 ? 'show' : 'dim';
    saveState(state);
    applyTransAndRubyState();
  });
  $('#zh-veil-range')?.addEventListener('input', (e) => {
    state.zhVeilLevel = Number(e.target.value);
    state.zhTransMode = state.zhVeilLevel > 4 ? 'veil' : (state.zhDimLevel || 0) > 0 ? 'dim' : 'show';
    saveState(state);
    applyTransAndRubyState();
  });
  $('#toggle-zh-peek').addEventListener('change', (e) => {
    state.zhPeekOnClick = e.target.checked;
    saveState(state);
    applyTransAndRubyState();
  });
  $('#toggle-zh-hover')?.addEventListener('change', (e) => {
    state.zhHoverPeek = e.target.checked;
    saveState(state);
    applyTransAndRubyState();
  });
  $('#flashcard').addEventListener('click', (e) => {
    if (state.zhPeekOnClick === false || (state.zhTransMode || 'veil') === 'show') return;
    const target = e.target.closest('.zh-maskable');
    if (target) target.classList.toggle('zh-peeked');
  });

  $$('#ruby-mode-pills .zh-lvl-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.rubyMode = btn.dataset.ruby;
      saveState(state);
      applyTransAndRubyState();
    })
  );
  $$('#ruby-density-pills .zh-lvl-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.readingDensity = btn.dataset.density;
      saveState(state);
      applyTransAndRubyState();
    })
  );
  $$('#ruby-color-swatches .swatch-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.readingRubyColor = btn.dataset.color;
      saveState(state);
      applyTransAndRubyState();
    })
  );
  $('#toggle-scaffold-cards')?.addEventListener('change', (e) => {
    state.readingScaffoldInCards = e.target.checked;
    saveState(state);
    applyTransAndRubyState();
  });

  $('#toggle-ipa-front').addEventListener('change', (e) => {
    state.showIpaFront = e.target.checked;
    saveState(state);
    renderCurrentCard();
  });
  $('#toggle-respell').addEventListener('change', (e) => {
    state.showRespell = e.target.checked;
    saveState(state);
    renderCurrentCard();
  });
  $('#toggle-ex-source').addEventListener('change', (e) => {
    state.showExSource = e.target.checked;
    saveState(state);
    renderCurrentCard();
  });
  $('#toggle-highlight-target')?.addEventListener('change', (e) => {
    state.highlightTargetInExamples = e.target.checked;
    document.documentElement.dataset.highlightTarget = state.highlightTargetInExamples ? '1' : '0';
    saveState(state);
    renderCurrentCard();
  });
  $('#toggle-sentence-structure')?.addEventListener('change', (e) => {
    state.sentenceStructure = e.target.checked;
    document.documentElement.dataset.sentenceStructure = state.sentenceStructure ? '1' : '0';
    saveState(state);
    renderCurrentCard();
  });
  $('#toggle-stage2-meta').addEventListener('change', (e) => {
    state.showMetaPanel = e.target.checked;
    saveState(state);
    renderCurrentCard();
  });
  $('#toggle-illustrations')?.addEventListener('change', (e) => {
    state.showIllustrations = e.target.checked;
    syncIllusSettingsUi();
    saveState(state);
    renderCurrentCard();
  });
  $$('#illus-stage-pills .zh-lvl-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.illusStage = btn.dataset.illusStage === 'recall' ? 'recall' : 'detail';
      syncIllusSettingsUi();
      saveState(state);
      renderCurrentCard();
    })
  );
  $('#illus-lightbox-close')?.addEventListener('click', closeIllusLightbox);
  $('#illus-lightbox')?.addEventListener('click', (e) => {
    if (e.target === $('#illus-lightbox')) closeIllusLightbox();
  });
  $('#toggle-card-tags').addEventListener('change', (e) => {
    state.showCardTags = e.target.checked;
    saveState(state);
    renderCurrentCard();
  });
  $('#toggle-autoplay').addEventListener('change', (e) => {
    state.autoPlayAudio = e.target.checked;
    saveState(state);
  });
  $('#toggle-autoplay-example').addEventListener('change', (e) => {
    state.autoPlayExample = e.target.checked;
    saveState(state);
  });
  $('#toggle-allow-fuzzy-graduate')?.addEventListener('change', (e) => {
    state.allowFuzzyGraduate = e.target.checked;
    saveState(state);
    renderCurrentCard();
  });
  $$('#study-order-pills .zh-lvl-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.studyOrderMode = ['balanced', 'review-first', 'shuffle'].includes(btn.dataset.order) ? btn.dataset.order : 'balanced';
      $$('#study-order-pills .zh-lvl-btn').forEach((b) => b.classList.toggle('active', b === btn));
      saveState(state);
      refreshQueueAndCard(true);
    })
  );
  $('#toggle-memory-history')?.addEventListener('change', (e) => {
    state.showMemoryHistoryBeforeAnswer = e.target.checked;
    saveState(state);
    renderCurrentCard();
  });
  $('#toggle-sound-effects')?.addEventListener('change', (e) => {
    state.soundEffects = e.target.checked;
    saveState(state);
  });
  $$('#pos-lang-pills .zh-lvl-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.posDisplayLang = btn.dataset.posLang === 'zh' ? 'zh' : 'en';
      $$('#pos-lang-pills .zh-lvl-btn').forEach((b) => b.classList.toggle('active', b === btn));
      saveState(state);
      renderCurrentCard();
    })
  );
  $('#voice-mode-select').addEventListener('change', (e) => {
    state.voiceMode = e.target.value;
    saveState(state);
    syncVoiceLabel();
    if (currentCard) playCardAudio(currentCard, 'uk');
  });

  window.addEventListener('vocabtest-voices-updated', syncVoiceLabel);

  $('#btn-speak-uk').addEventListener('click', () => playCardAudio(currentCard, 'uk'));
  $('#btn-speak-us').addEventListener('click', () => playCardAudio(currentCard, 'us'));
  $('#btn-toggle-favorite')?.addEventListener('click', () => toggleCardFavorite());

  $('#btn-toggle-hint')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    toggleHintDetail();
  });
  $('#btn-well-familiar')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    gradeWellFamiliar();
  });
  $('#stage2-actions [data-action="know"]').addEventListener('click', () => gradeAndAdvance('know'));
  $('#stage2-actions [data-action="fuzzy"]').addEventListener('click', () => gradeAndAdvance('fuzzy'));
  $('#stage2-actions [data-action="forgot"]').addEventListener('click', () => gradeAndAdvance('forgot'));

  $('#btn-undo').addEventListener('click', undoLastGrade);
  $('#btn-study-again').addEventListener('click', () => {
    const cards = activeBookCards();
    sessionOverrideQueue = activeRun === 'all' ? [...cards] : cards.filter((c) => c.run === Number(activeRun));
    lastGradedId = null;
    stage = 'recall';
    currentCard = null;
    refreshQueueAndCard(false);
    playStudyAudioSequence(currentCard, { withExample: true });
  });

  $('#btn-next-cat')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const nextBook = btn.dataset.nextBook || activeBook;
    const nextRun = btn.dataset.nextRun || '1';
    sessionOverrideQueue = null;
    if (nextBook !== activeBook) {
      activeBook = nextBook;
      state.activeBook = nextBook;
      saveState(state);
    }
    activeRun = nextRun;
    stage = 'recall';
    lastSpokenExampleCardId = null;
    lastSpokenExampleIdx = -1;
    currentCard = null;
    syncDeckFilterLabels();
    syncResetScopeLabels();
    refreshQueueAndCard(false);
    playStudyAudioSequence(currentCard, { withExample: true });
  });

  $('#btn-practice-weak').addEventListener('click', () => {
    const diag = computeDiagnostics(allCardsAllBooks(), state);
    if (!diag.hardCards.length) return;
    sessionOverrideQueue = diag.hardCards.map((x) => x.card);
    lastGradedId = null;
    switchView('study');
    stage = 'recall';
    currentCard = null;
    refreshQueueAndCard(false);
    playStudyAudioSequence(currentCard, { withExample: true });
  });

  $$('#ui-lang-switch [data-lang]').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.uiLang = applyUiLang(btn.dataset.lang);
      saveState(state);
    })
  );

  $$('#theme-pills .theme-pill-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.theme = applyTheme(btn.dataset.theme);
      saveState(state);
      initArtifactLinks({
        baseRoot: '../',
        fromArtifact: 'vocab-test',
        theme: isLightTheme(state.theme) ? 'light' : 'dark',
        lang: uiLang(),
      });
    })
  );

  $('#btn-cycle-theme')?.addEventListener('click', () => {
    const idx = THEME_ORDER.indexOf(state.theme);
    const nextId = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    state.theme = applyTheme(nextId);
    saveState(state);
    initArtifactLinks({
      baseRoot: '../',
      fromArtifact: 'vocab-test',
      theme: isLightTheme(state.theme) ? 'light' : 'dark',
      lang: uiLang(),
    });
  });

  $('#btn-mem-copy').addEventListener('click', async () => {
    const md = buildWordMemoryMarkdown();
    try {
      await navigator.clipboard.writeText(md);
      $('#word-advisory-box')?.setAttribute('title', uiLang() === 'en' ? 'Copied report' : '已复制报告');
    } catch {
      /* ignore */
    }
  });

  $('#btn-fb-save').addEventListener('click', () => {
    const text = $('#fb-note').value.trim();
    const msg = $('#fb-status-msg');
    if (!text) {
      msg.textContent = uiLang() === 'en' ? 'Enter audit note first.' : '请先填写审计或迭代建议内容。';
      return;
    }
    const entry = {
      id: `audit:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`,
      category: $('#fb-category').value,
      severity: $('#fb-severity').value,
      text,
      dayKey: todayKey(),
      done: false,
    };
    state.appAuditNotes = [entry, ...(state.appAuditNotes || [])];
    state.feedbackNotes = state.appAuditNotes;
    saveState(state);
    $('#fb-note').value = '';
    msg.textContent = uiLang() === 'en' ? 'Saved to App Audit Log.' : '已保存到软件审计日志。';
    renderRefView();
  });

  $('#btn-fb-copy').addEventListener('click', async () => {
    const md = buildAppAuditMarkdown();
    try {
      await navigator.clipboard.writeText(md);
      $('#fb-status-msg').textContent = uiLang() === 'en' ? 'Copied App Audit Markdown.' : '已复制软件审计 Markdown。';
    } catch {
      $('#fb-status-msg').textContent = uiLang() === 'en' ? 'Clipboard unavailable, use Export .md.' : '剪贴板受限，请改用「导出审计 .md」。';
    }
  });

  $('#btn-fb-export').addEventListener('click', () => {
    const md = buildAppAuditMarkdown();
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `vocab-test-app-audit-${todayKey()}.md`;
    a.click();
    $('#fb-status-msg').textContent = uiLang() === 'en' ? 'Exported Audit Markdown.' : '已导出软件审计报告。';
  });

  $('#deck-search').addEventListener('input', () => {
    deckVisibleLimit = 300;
    persistDeckFilters();
    renderDeckList();
    syncUrlFromState({ replace: true });
  });
  $('#deck-filter-run').addEventListener('change', () => {
    deckVisibleLimit = 300;
    persistDeckFilters();
    renderDeckList();
    if ($('#deck-list')) $('#deck-list').scrollTop = 0;
    syncUrlFromState({ replace: false });
  });
  $('#deck-filter-status').addEventListener('change', () => {
    deckVisibleLimit = 300;
    persistDeckFilters();
    renderDeckList();
    if ($('#deck-list')) $('#deck-list').scrollTop = 0;
    syncUrlFromState({ replace: false });
  });
  $('#deck-sort')?.addEventListener('change', () => {
    persistDeckFilters();
    renderDeckList();
    syncUrlFromState({ replace: false });
  });
  $$('#deck-layout-switch [data-layout]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const next = btn.dataset.layout === 'grid' ? 'grid' : 'list';
      if (next === deckLayout) return;
      deckLayout = next;
      syncDeckLayoutButtons();
      persistDeckFilters();
      renderDeckList();
      syncUrlFromState({ replace: false });
    })
  );
  $('#deck-grid-zoom')?.addEventListener('input', (e) => {
    deckGridSize = clampDeckGridSize(Number(e.target.value));
    syncDeckGridZoomUi();
  });
  $('#deck-grid-zoom')?.addEventListener('change', () => {
    persistDeckFilters();
  });
  const resetDeckZoom = () => {
    deckGridSize = 250;
    syncDeckGridZoomUi();
    persistDeckFilters();
  };
  $('#deck-grid-zoom')?.addEventListener('dblclick', resetDeckZoom);
  $('#deck-grid-zoom-val')?.addEventListener('dblclick', resetDeckZoom);

  const onRouteNav = () => {
    if (isApplyingRoute) return;
    const prevLang = uiLang();
    if (!applyRouteFromLocation()) return;
    if (uiLang() !== prevLang) {
      applyUiLang(state.uiLang || 'en');
    } else {
      updateRunPills();
      syncDeckFilterLabels();
    }
    switchView(activeView, { syncUrl: false });
    if (activeView === 'study') refreshQueueAndCard(true);
  };
  window.addEventListener('hashchange', onRouteNav);
  window.addEventListener('popstate', onRouteNav);

  $('#btn-deck-study-filtered')?.addEventListener('click', () => {
    if (!lastFilteredDeckCards.length) return;
    sessionOverrideQueue = [...lastFilteredDeckCards];
    lastGradedId = null;
    switchView('study');
    stage = 'recall';
    currentCard = null;
    refreshQueueAndCard(false);
    playStudyAudioSequence(currentCard, { withExample: true });
  });

  $('#btn-deck-copy-tsv')?.addEventListener('click', async (e) => {
    if (!lastFilteredDeckCards.length) return;
    const btn = e.currentTarget;
    const lang = uiLang();
    const tsv = [
      '# word\tipa\tmeaning\tstatus',
      ...lastFilteredDeckCards.map((c) => {
        const p = getCardProgress(state, c.id);
        const meaning = getDeckCardMeaning(c, getLex(c), lang);
        return `${c.word}\t${c.ipa || ''}\t${meaning}\t${p.stubborn ? `stubborn(${p.forgotCount})` : p.status}`;
      }),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(tsv);
      btn.textContent = lang === 'en' ? '✓ Copied TSV' : '✓ 已复制词表';
    } catch {
      btn.textContent = lang === 'en' ? 'Clipboard Blocked' : '剪贴板受限';
    }
    setTimeout(() => {
      if (btn.isConnected) btn.textContent = tr(lang, 'deckCopyTsv');
    }, 1200);
  });

  $('#btn-deck-reset-scope')?.addEventListener('click', () => {
    if (!lastFilteredDeckCards.length) return;
    const lang = uiLang();
    const keepStubborn = Boolean($('#toggle-reset-keep-stubborn')?.checked ?? true);
    const msg =
      lang === 'en'
        ? `Reset progress for the ${lastFilteredDeckCards.length} filtered cards in "${getBookCfg(activeBook).name}"?`
        : `确认重置当前筛选出的 ${lastFilteredDeckCards.length} 条词卡进度（「${getBookCfg(activeBook).name}」）？`;
    if (!window.confirm(msg)) return;
    resetProgressScope(state, {
      scope: 'cards',
      cardIds: lastFilteredDeckCards.map((c) => c.id),
      keepStubborn,
    });
    sessionOverrideQueue = null;
    actionHistory = [];
    lastGradedId = null;
    currentCard = null;
    syncPrevWordButton();
    renderDeckList();
    refreshQueueAndCard(false);
    renderStats();
  });

  $('#daily-goal-select').addEventListener('change', (e) => {
    state.dailyGoal = Number(e.target.value);
    saveState(state);
    refreshQueueAndCard(true);
  });

  $('#import-domain-preset').addEventListener('change', (e) => {
    const hintEl = $('#import-domain-hint');
    const prof = DOMAIN_PROFILES[e.target.value];
    if (hintEl && prof) hintEl.value = prof.hint;
  });
  $('#btn-import-paste').addEventListener('click', handleImportText);
  $('#btn-study-imported').addEventListener('click', () => {
    if (!lastImportedBatch.length) return;
    sessionOverrideQueue = [...lastImportedBatch];
    lastGradedId = null;
    switchView('study');
    stage = 'recall';
    currentCard = null;
    refreshQueueAndCard(false);
    playStudyAudioSequence(currentCard, { withExample: true });
  });
  $('#btn-export-json').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `vocab-test-backup-${todayKey()}.json`;
    a.click();
    $('#backup-feedback').textContent = uiLang() === 'en' ? 'Exported progress JSON.' : '已导出进度 JSON 文件。';
  });
  $('#input-import-json').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    const fb = $('#backup-feedback');
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      Object.assign(state, createDefaultState(), parsed);
      saveState(state);
      applyFontSize(state.fontSize || 14.5);
      applyTransAndRubyState();
      state.uiLang = applyUiLang(state.uiLang || 'en');
      sessionOverrideQueue = null;
      actionHistory = [];
      lastGradedId = null;
      currentCard = null;
      syncPrevWordButton();
      refreshQueueAndCard(false);
      renderStats();
      fb.textContent = uiLang() === 'en' ? 'Restored local JSON backup.' : '已恢复本地备份进度。';
    } catch {
      fb.textContent = uiLang() === 'en' ? 'Import failed: please select a valid JSON backup.' : '导入失败：请确认文件是有效的 JSON 备份。';
    } finally {
      e.target.value = '';
    }
  });
  $('#btn-reset-progress').addEventListener('click', () => {
    const scope = $('#reset-scope-select')?.value || 'all';
    const keepStubborn = Boolean($('#toggle-reset-keep-stubborn')?.checked);
    const lang = uiLang();
    const cfg = getBookCfg(activeBook);
    const bCards = activeBookCards();
    const rCards = activeRun === 'all' ? bCards : bCards.filter((c) => c.run === Number(activeRun));

    const confirmMap = {
      intraday: lang === 'en' ? "Clear today's consolidation queue only?" : '确认仅清空今日待巩固队列（保留所有长期记忆）？',
      run: lang === 'en' ? `Reset progress for active category (${rCards.length} cards)?` : `确认仅重置当前分类进度（共 ${rCards.length} 词）？`,
      book: lang === 'en' ? `Reset progress for active book "${cfg.name}" (${bCards.length} cards)?` : `确认仅重置当前词书「${cfg.name}」（共 ${bCards.length} 词）的进度？`,
      custom: lang === 'en' ? 'Delete all custom imported cards and lexicon entries?' : '确认删除全部自定义导入词条与扩展语料？',
      all: lang === 'en' ? 'Reset ALL word learning progress (keeping custom cards & settings)?' : '确认清空全部背词学习记录（保留自建词与界面设置）？',
      factory: lang === 'en' ? 'Full factory reset (clears ALL progress, custom words, custom defs, and settings)?' : '确认完全恢复出厂设置（将清除所有学习进度、自建词、自定义释义与设置）？',
    };
    if (!window.confirm(confirmMap[scope] || confirmMap.all)) return;

    let affected = 0;
    if (scope === 'run') {
      affected = resetProgressScope(state, { scope: 'cards', cardIds: rCards.map((c) => c.id), keepStubborn });
    } else if (scope === 'book') {
      affected = resetProgressScope(state, { scope: 'cards', cardIds: bCards.map((c) => c.id), keepStubborn });
    } else {
      affected = resetProgressScope(state, { scope, keepStubborn });
    }

    if (scope === 'factory') {
      applyFontSize(state.fontSize || 14.5);
      applyTransAndRubyState();
      state.uiLang = applyUiLang(state.uiLang || 'en');
      activeBook = state.activeBook || 'astro';
      activeRun = '1';
      activeView = 'study';
      starDirection = 'star-to-bayer';
    } else if (scope === 'all') {
      activeRun = '1';
    }

    sessionOverrideQueue = null;
    actionHistory = [];
    lastGradedId = null;
    lastSpokenExampleCardId = null;
    lastSpokenExampleIdx = -1;
    currentCard = null;
    stage = 'recall';
    persistSessionPosition();
    syncPrevWordButton();
    syncDeckFilterLabels();
    syncResetScopeLabels();
    refreshQueueAndCard(false);
    renderDeckList();
    renderStats();
    $('#backup-feedback').textContent =
      lang === 'en'
        ? `Reset complete (${scope}, ${affected} affected).`
        : `已完成选中重置（${scope}，影响 ${affected} 项）。`;
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#issue-modal')?.classList.contains('hidden')) {
      closeIssueModal();
      return;
    }
    if (e.key === 'Escape' && !$('#illus-lightbox')?.classList.contains('hidden')) {
      closeIllusLightbox();
      return;
    }
    const settingsPop = $('#settings-pop');
    if (e.key === 'Escape' && settingsPop?.open) {
      settingsPop.open = false;
      $('#nav-settings-summary')?.focus();
      return;
    }
    if (activeView === 'deck') {
      const search = $('#deck-search');
      const tag = document.activeElement?.tagName;
      const isEditable = tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT' || document.activeElement?.isContentEditable;
      if (e.key === '/' && !isEditable) {
        e.preventDefault();
        search?.focus();
        search?.select();
        return;
      }
      if (e.key === 'Escape' && search?.value) {
        e.preventDefault();
        search.value = '';
        search.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
    }
    if (activeView !== 'study') return;
    const tag = document.activeElement?.tagName;
    if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;
    if (e.key === 'Enter' && (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY')) return;
    if (e.repeat) return;

    if (e.code === 'Space') {
      e.preventDefault();
      toggleHintDetail();
    } else if (e.key === '1') {
      gradeAndAdvance('know');
    } else if (e.key === '2') {
      gradeAndAdvance('fuzzy');
    } else if (e.key === '3') {
      gradeAndAdvance('forgot');
    } else if (e.key === '4' || e.key === 'w' || e.key === 'W') {
      gradeWellFamiliar();
    } else if (e.key === 'r' || e.key === 'R') {
      playCardAudio(currentCard, 'uk');
    } else if (e.key === 'e' || e.key === 'E') {
      playCardAudio(currentCard, 'us');
    } else if (e.key === 's' || e.key === 'S') {
      playFirstExample();
    } else if (e.key === 'g' || e.key === 'G') {
      toggleInCardScaffold();
    } else if (e.key === 'z' || e.key === 'Z' || e.key === 'ArrowLeft') {
      undoLastGrade();
    } else if ((e.key === 'f' || e.key === 'F') && currentCard?.kind === 'latex') {
      cycleRandomFormula();
    } else if (stage === 'detail' && (e.key === 't' || e.key === 'T')) {
      toggleCardZhPeek();
    }
  });
}

function syncImportPreset(bookId) {
  const mappedDomain = BOOK_TO_DOMAIN[bookId] || 'general';
  const presetSel = $('#import-domain-preset');
  const hintEl = $('#import-domain-hint');
  if (presetSel && DOMAIN_PROFILES[mappedDomain]) {
    presetSel.value = mappedDomain;
    if (hintEl) hintEl.value = DOMAIN_PROFILES[mappedDomain].hint;
  }
}

function init() {
  $('#app-version-badge').textContent = `v${APP_VERSION}`;
  syncImportPreset(activeBook);
  applyFontSize(state.fontSize || 14.5);
  $('#toggle-ipa-front').checked = Boolean(state.showIpaFront);
  $('#toggle-respell').checked = state.showRespell !== false;
  $('#toggle-ex-source').checked = state.showExSource !== false;
  if ($('#toggle-highlight-target')) $('#toggle-highlight-target').checked = Boolean(state.highlightTargetInExamples);
  if ($('#toggle-sentence-structure')) $('#toggle-sentence-structure').checked = state.sentenceStructure !== false;
  $('#toggle-stage2-meta').checked = state.showMetaPanel !== false;
  syncIllusSettingsUi();
  $('#toggle-card-tags').checked = Boolean(state.showCardTags);
  $('#toggle-autoplay').checked = Boolean(state.autoPlayAudio);
  $('#toggle-autoplay-example').checked = Boolean(state.autoPlayExample);
  if ($('#toggle-allow-fuzzy-graduate')) $('#toggle-allow-fuzzy-graduate').checked = state.allowFuzzyGraduate !== false;
  $$('#study-order-pills .zh-lvl-btn').forEach((btn) =>
    btn.classList.toggle('active', btn.dataset.order === (state.studyOrderMode || 'balanced'))
  );
  if ($('#toggle-memory-history')) $('#toggle-memory-history').checked = state.showMemoryHistoryBeforeAnswer !== false;
  if ($('#toggle-sound-effects')) $('#toggle-sound-effects').checked = state.soundEffects !== false;
  $$('#pos-lang-pills .zh-lvl-btn').forEach((btn) =>
    btn.classList.toggle('active', btn.dataset.posLang === (state.posDisplayLang === 'zh' ? 'zh' : 'en'))
  );
  $('#voice-mode-select').value = state.voiceMode || 'kokoro-warm';
  applyTheme(state.theme);
  applyTransAndRubyState();
  syncVoiceLabel();
  initArtifactLinks({
    baseRoot: '../',
    fromArtifact: 'vocab-test',
    theme: isLightTheme(state.theme) ? 'light' : 'dark',
    lang: state.uiLang || 'en',
  });
  restorePersistedSession();
  const hasInitialRoute = applyRouteFromLocation();
  bindEvents();
  applyUiLang(state.uiLang || 'en');
  if (activeView !== 'study') {
    switchView(activeView, { syncUrl: false });
  }
  syncPrevWordButton();
  refreshQueueAndCard(true);
  if (!hasInitialRoute || !window.location.hash.startsWith('#/')) {
    syncUrlFromState({ replace: true });
  }
  if (hasInitialRoute && parseRouteFromLocation().issue) {
    openIssueModal();
  }
  if (activeView === 'study' && currentCard) {
    playStudyAudioSequence(currentCard, { withExample: true });
  }
}

init();
