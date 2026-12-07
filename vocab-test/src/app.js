import { INITIAL_DECK } from '../data/astronomy_deck.js';
import { LUNAR_DECK } from '../data/lunar_deck.js';
import { REGIONS_DECK } from '../data/regions_deck.js';
import { CLAUDE_DECK } from '../data/claude_deck.js';
import { LEXICON } from '../data/lexicon_enriched.js';
import { AUDIO_MANIFEST } from '../data/audio_manifest.js';
import { APP_VERSION } from './version.js';
import { I18N, tr } from './i18n.js';
import {
  applyReview,
  buildStudyQueue,
  computeDiagnostics,
  computeRunStats,
  createDefaultState,
  formatIntervalLabel,
  getCardProgress,
  getIntradayEntry,
  loadState,
  pickNextStudyCard,
  previewButtonHints,
  restoreReviewSnapshot,
  saveState,
  todayKey,
} from './srs.js';
import { describeActiveUkVoice, getAudioSequence, speakSentence, speakTerm, stopAllAudio } from './speech.js';
import { BOOK_TO_DOMAIN, DOMAIN_PROFILES, enrichDomainWord, fetchWikiArticle, quickLookupWord } from './corpora.js';
import { annotateParagraphWithBYOK, buildCuratedSampleArticles, renderScaffoldedHtml } from './reading.js';

function uiLang() {
  return state.uiLang === 'en' ? 'en' : 'zh';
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

const BOOKS = {
  astro: { id: 'astro', name: '天文星辰', runs: I18N.zh.bookCats.astro },
  lunar: { id: 'lunar', name: '月球地形', runs: I18N.zh.bookCats.lunar },
  regions: { id: 'regions', name: '国家与地区', runs: I18N.zh.bookCats.regions },
  claude: { id: 'claude', name: 'Claude 补充词', runs: I18N.zh.bookCats.claude },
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
const CLAUDE_CARDS = CLAUDE_DECK.map((c) => ({ ...c, book: 'claude' }));

const BOOK_CARD_MAP = {
  astro: ASTRO_CARDS,
  lunar: LUNAR_CARDS,
  regions: REGIONS_CARDS,
  claude: CLAUDE_CARDS,
};

const state = loadState();
let activeBook = state.activeBook || 'astro';
let activeView = 'study';
let activeRun = '1';
let starDirection = 'star-to-bayer';
let currentCard = null;
let stage = 'recall'; // 'recall' (confirm Space) | 'detail' (grade 1/2/3)
let actionHistory = [];
let autoExampleTimer = null;
let pendingAudioUnlock = false;
let sessionOverrideQueue = null;
let lastGradedId = null;
let cardZhPeek = false;
let cardZhPeekCardId = null;

// Reading Lab (immersive-translate-mod Scheme 1 architecture)
let readingScaffoldOn = true;
let currentReadingArticle = null;
let readingObserver = null;
let readingAbortCtrl = null;
let readingQueue = [];
let readingWorkerRunning = false;
const READING_SAMPLES = buildCuratedSampleArticles();

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function allCardsAllBooks() {
  return [...ASTRO_CARDS, ...LUNAR_CARDS, ...REGIONS_CARDS, ...CLAUDE_CARDS, ...(state.customCards || [])];
}

function activeBookCards() {
  const custom = (state.customCards || []).filter((c) => (c.book || 'astro') === activeBook);
  const base = BOOK_CARD_MAP[activeBook] || ASTRO_CARDS;
  return [...base, ...custom];
}

function findCardById(id) {
  return allCardsAllBooks().find((c) => c.id === id) || null;
}

function getLex(card) {
  return (state.customLexicon && state.customLexicon[card.word]) || LEXICON[card.word] || {};
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function buildTargetRegex(word) {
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
  return [
    {
      source: '',
      en: `${card.word} (${card.catalogType || 'celestial object'}) is cataloged in ${card.host || 'the sky'} at magnitude ${card.mag || '—'}.`,
      zh: `${card.zh}（${card.catalogType || ''}）位于 ${card.host || ''}，视星等 ${card.mag || '—'}。`,
    },
  ];
}

function cleanDisplaySource(src) {
  const s = String(src || '').trim();
  if (!s || /^(Context|Astro Ref|Dict|Corpus|语境参考|天文参考)$/i.test(s)) return '';
  return s;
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
    CORE_HIGH_FREQ_ASTRO.has(card?.word) ||
    HIGH_FREQ_REGIONS.has(card?.word)
  ) {
    return { tier: 'high', badgeClass: 'freq-high', i18nKey: 'freqHigh', budget: 4 };
  }
  if (
    star === 1 ||
    card?.kind === 'constellation' ||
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
    if (/Wiki · (Etymology|Geography|History|Economy)|Wikivoyage|History SE|Politics SE|Economics SE/i.test(src)) score += 45;
    else if (/Wikipedia|Geo Atlas/i.test(src)) score += 26;
    else if (/OpenAlex|Collins/i.test(src)) score += 14;
    else if (/Youdao|iCIBA|Bing/i.test(src)) score -= 24;

    if (/etymolog|named after|derived from|archipelago|peninsula|coast|border|sovereign|republic|independence|colonial|empire|kingdom|plateau|mountain|island|Caribbean|Pacific|Atlantic|Indian Ocean|Caucasus|Balkans|UNESCO|capital/i.test(en)) {
      score += 24;
    }
    if (/landmines|evergreen tree|television screens|Safou/i.test(en)) score -= 40;
  } else if (domainId === 'math' || domainId === 'bio' || domainId === 'med' || domainId === 'chem' || domainId === 'cs') {
    if (/PubMed|PubChem|Math SE|Biology SE|Chemistry SE|Medical SE|StackOverflow|CS SE|Oxford|Collins/i.test(src)) score += 40;
    else if (/Wikipedia|OpenAlex/i.test(src)) score += 20;
    if (/theorem|proof|molecule|synthesis|clinical|protein|cell|algorithm|complexity|reaction|pathway/i.test(en)) score += 22;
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

  // Demote dry academic boilerplate or generic weak photo/locator captions across all domains
  if (/^\(\d+\)|^(We |Our |Here we|This study|In this paper|So far,|It is located in |Nearer the horizon|View of )|in this image taken by|unacceptable in Algol|Numbers are unacceptable/i.test(en)) {
    score -= 35;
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

function switchView(viewName) {
  activeView = viewName;
  $$('.nav-btn[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === viewName));
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${viewName}`));
  if (viewName === 'reading') {
    ensureInitialReadingArticle();
  } else {
    teardownReadingQueue();
  }
  if (viewName === 'deck') {
    syncDeckFilterLabels();
    renderDeckList();
  }
  if (viewName === 'stats') renderStats();
  if (viewName === 'ref') renderRefView();
}

function syncDeckFilterLabels() {
  const lang = uiLang();
  const cfg = getBookCfg(activeBook);
  const opts = $('#deck-filter-run').options;
  const total = activeBookCards().length;
  opts[0].textContent = tr(lang, 'allCatsFilter', { book: cfg.name, total });
  opts[1].textContent = cfg.runs[1];
  opts[2].textContent = cfg.runs[2];
  opts[3].textContent = cfg.runs[3];
}

function updateRunPills() {
  const cards = activeBookCards();
  const stats = computeRunStats(cards, state);
  const cfg = getBookCfg(activeBook);

  const bookOpts = $('#book-select').options;
  const allCounts = {
    astro: ASTRO_CARDS.length,
    lunar: LUNAR_CARDS.length,
    regions: REGIONS_CARDS.length,
    claude: CLAUDE_CARDS.length,
  };
  for (const opt of bookOpts) {
    const cname = tr(uiLang(), 'bookNames')[opt.value] || opt.value;
    const cnt = allCounts[opt.value] || 0;
    opt.textContent = `${cname} (${cnt})`;
  }

  $('#total-count-badge').textContent = String(allCardsAllBooks().length);
  $('#book-select').value = activeBook;

  const runOpts = $('#run-select').options;
  runOpts[0].textContent = `${cfg.runs[1]} (${stats[1].mastered + stats[1].learning}/${stats[1].total})`;
  runOpts[1].textContent = `${cfg.runs[2]} (${stats[2].mastered + stats[2].learning}/${stats[2].total})`;
  runOpts[2].textContent = `${cfg.runs[3]} (${stats[3].mastered + stats[3].learning}/${stats[3].total})`;
  runOpts[3].textContent = `${cfg.runs.all} (${stats.all.mastered + stats.all.learning}/${stats.all.total})`;
  $('#run-select').value = activeRun;

  $('#star-direction-wrap').classList.toggle('hidden', !(activeBook === 'astro' && activeRun === '2'));
}

function applyUiLang(lang) {
  const norm = lang === 'en' ? 'en' : 'zh';
  state.uiLang = norm;
  document.documentElement.lang = norm === 'en' ? 'en' : 'zh-CN';
  document.title = tr(norm, 'docTitle', { ver: APP_VERSION });

  $$('#ui-lang-switch [data-lang]').forEach((b) => b.classList.toggle('active', b.dataset.lang === norm));

  const setText = (sel, val) => {
    const el = $(sel);
    if (el) el.textContent = val;
  };
  setText('#nav-study', tr(norm, 'navStudy'));
  setText('#nav-reading', tr(norm, 'navReading'));
  setText('#nav-deck-label', tr(norm, 'navDeck'));
  setText('#nav-stats', tr(norm, 'navStats'));
  setText('#nav-import', tr(norm, 'navImport'));
  setText('#nav-audit', tr(norm, 'navAudit'));
  setText('#nav-settings-summary', tr(norm, 'navSettings'));
  setText('#btn-undo', tr(norm, 'prevWord'));
  setText('#btn-dir-s2b', tr(norm, 'starToBayer'));
  setText('#btn-dir-b2s', tr(norm, 'bayerToStar'));
  setText('#reveal-btn-text', tr(norm, 'revealBtn'));
  setText('#empty-queue-title', tr(norm, 'emptyTitle'));
  setText('#empty-queue-sub', tr(norm, 'emptySub'));
  setText('#btn-study-again', tr(norm, 'emptyBtn'));

  setText('#lbl-settings-lang', tr(norm, 'settingsLangTitle'));
  setText('#lbl-settings-font', tr(norm, 'settingsFontTitle'));
  setText('#btn-font-reset', tr(norm, 'settingsFontReset'));
  setText('#lbl-settings-blur', tr(norm, 'settingsBlurTitle'));
  setText('#lbl-zh-peek', tr(norm, 'settingsBlurPeek'));
  setText('#lbl-zh-hover-peek', tr(norm, 'settingsHoverPeek'));
  setText('#stats-curve-title', tr(norm, 'statsCurveTitle'));
  setText('#lbl-daily-goal', tr(norm, 'dailyGoalLabel'));
  setText('#lbl-memory-analytics-title', tr(norm, 'auditViewHackTitle'));
  setText('#lbl-app-audit-title', tr(norm, 'auditViewSelfTitle'));
  setText('#lbl-ref-spec-title', tr(norm, 'auditViewRefTitle'));
  setText('#btn-practice-weak', tr(norm, 'practiceWeakBtn'));

  const blurPills = tr(norm, 'blurPills');
  $$('#zh-blur-levels .zh-lvl-btn').forEach((b, i) => {
    if (blurPills[i]) b.textContent = blurPills[i];
  });
  const ds = $('#deck-search');
  if (ds) ds.placeholder = tr(norm, 'deckSearchPh');
  const stOpts = $('#deck-filter-status')?.options;
  if (stOpts && stOpts.length >= 4) {
    stOpts[0].textContent = tr(norm, 'deckAllStatus');
    stOpts[1].textContent = tr(norm, 'deckNew');
    stOpts[2].textContent = tr(norm, 'deckLearning');
    stOpts[3].textContent = tr(norm, 'deckMastered');
  }

  document.documentElement.style.setProperty('--zh-fold-label', norm === 'en' ? '"ZH"' : '"译"');
  applyZhBlur(state.zhBlurLevel ?? 2, state.zhPeekOnClick !== false, Boolean(state.zhHoverPeek));
  syncDeckFilterLabels();
  syncPrevWordButton();
  refreshQueueAndCard(true);
  if (activeView === 'deck') renderDeckList();
  if (activeView === 'stats') renderStats();
  if (activeView === 'ref') renderRefView();
  return norm;
}

function refreshQueueAndCard(keepCurrent = false) {
  updateRunPills();
  const cards = activeBookCards();
  const { card: pickedCard, queueData } = pickNextStudyCard(cards, state, activeBook, activeRun, lastGradedId);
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
}

function splitCollinsBilingual(tran) {
  const raw = String(tran || '').trim();
  const m = raw.match(/^(.*?)\s+([\u4e00-\u9fff（《「【].*)$/);
  if (m && /[A-Za-z]{2,}/.test(m[1])) {
    return { en: m[1].trim(), zh: m[2].trim() };
  }
  return { en: '', zh: raw };
}

function buildUnifiedMeaningRows(card, lex) {
  const cleanEe = (lex.ee || []).filter((s) => s.tran && !/https?:\/\//i.test(s.tran));
  const rows = [];

  if (lex.collins?.length) {
    for (const s of lex.collins.slice(0, 3)) {
      const { en, zh } = splitCollinsBilingual(s.tran);
      rows.push({ pos: s.pos || 'n.', zh, en });
    }
    return rows;
  }

  if (lex.ec?.length || cleanEe.length) {
    const ecList = lex.ec || [];
    const maxLen = Math.min(3, Math.max(ecList.length, Math.min(2, cleanEe.length)));
    for (let i = 0; i < maxLen; i++) {
      const ec = ecList[i];
      const ee = cleanEe[i] || cleanEe[0] || null;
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

function attachOverflowCues(container, overflowExs, baseCount, renderRowFn, lang) {
  if (!overflowExs.length) return;
  const extraWrap = document.createElement('div');
  extraWrap.className = 'ex-overflow-list hidden';
  overflowExs.forEach((ex, idx) => extraWrap.appendChild(renderRowFn(ex, baseCount + idx)));

  const toggleMoreBtn = document.createElement('button');
  toggleMoreBtn.type = 'button';
  toggleMoreBtn.className = 'ex-overflow-toggle';
  const expandLabel = tr(lang, 'exExpandMore', { n: overflowExs.length });
  const collapseLabel = tr(lang, 'exCollapseMore');
  toggleMoreBtn.textContent = expandLabel;
  toggleMoreBtn.addEventListener('click', () => {
    const opening = extraWrap.classList.contains('hidden');
    extraWrap.classList.toggle('hidden', !opening);
    toggleMoreBtn.textContent = opening ? collapseLabel : expandLabel;
  });

  container.appendChild(toggleMoreBtn);
  container.appendChild(extraWrap);
}

function renderStage2Full(card) {
  const lex = getLex(card);

  // 1. Single Unified ZH-EN Bilingual Definition (Chinese wrapped in .zh-maskable to prevent ZH dependency)
  const metaSubTail =
    card.kind === 'constellation'
      ? `${card.meaning} · gen. ${card.genitive} · ${card.abbr}`
      : card.kind === 'star'
      ? `${card.bayerShort} (${card.bayerFull}) · ${card.constellation} · mag ${card.mag}`
      : card.kind === 'object' || card.kind === 'region' || String(card.kind || '').startsWith('lunar')
      ? `${card.catalogType || ''} · ${card.host || ''}`.replace(/^ · | · $/g, '')
      : '';
  const rows = buildUnifiedMeaningRows(card, lex);
  const showMetaZh = card.zh && !rows.some((r) => r.zh && r.zh.includes(card.zh));
  const metaSubHtml = showMetaZh || metaSubTail
    ? `<span class="core-meta-sub">${showMetaZh ? `<span class="zh-maskable">${escapeHtml(card.zh)}</span>` : ''}${showMetaZh && metaSubTail ? ' · ' : ''}${escapeHtml(metaSubTail)}</span>`
    : '';
  const sensesHtml = rows
    .map(
      (r) => `
      <div class="sense-line">
        ${r.pos ? `<span class="sense-pos">${escapeHtml(r.pos)}</span>` : ''}
        <span class="sense-pair">
          ${r.zh ? `<span class="sense-zh zh-maskable">${escapeHtml(r.zh)}</span>` : ''}
          ${r.en ? `<span class="sense-en">${escapeHtml(r.en)}</span>` : ''}
        </span>
      </div>`
    )
    .join('');

  const lang = uiLang();
  const lvl = Number(state.zhBlurLevel ?? 2);
  const showZhToggle = lvl > 0;
  const zhToggleHtml = showZhToggle
    ? `<button type="button" class="mini-tool-btn${cardZhPeek ? ' active' : ''}" data-toggle-card-zh="1" title="${escapeHtml(tr(lang, 'peekBtnTitle'))}">${escapeHtml(tr(lang, 'peekBtnLabel'))} <kbd>T</kbd></button>`
    : '';
  const kickerText = lvl > 0 ? tr(lang, 'coreKickerEnFirst') : tr(lang, 'coreKicker');

  $('#core-meaning').innerHTML = `
    <div class="core-head-row">
      <span class="core-kicker">${escapeHtml(kickerText)}${lex.star ? ` · Collins ★×${escapeHtml(lex.star)}` : ''}</span>
      <span class="core-head-tools">${metaSubHtml}${zhToggleHtml}</span>
    </div>
    <div class="core-ec-list">${sensesHtml}</div>
  `;
  $('#core-meaning').querySelector('[data-toggle-card-zh]')?.addEventListener('click', toggleCardZhPeek);

  // 2. Frequency-Budgeted High-Signal Cues + Dynamic Domain Fetch + Collapsible Overflow
  const { freq, all: curatedAll, primary: primaryExs, overflow: overflowExs } = getCuratedExamples(card);
  const exWrap = $('#stage2-examples-wrap');
  const shownCount = primaryExs.length;
  const totalCount = curatedAll.length;
  const domainProf = getCardDomainProfile(card);
  const headText = tr(lang, 'exHeadStage2', { shown: shownCount, total: totalCount });
  const dynLabel = tr(lang, 'dynFetchBtn', { src: domainProf.shortLabel });

  const scaffoldOn = state.readingScaffoldInCards !== false;
  const wordRegex = buildTargetRegex(card.word);
  exWrap.innerHTML = `
    <div class="section-heading">
      <span>${escapeHtml(headText)}</span>
      <span class="ex-head-tools">
        <button type="button" class="mini-tool-btn${scaffoldOn ? ' active' : ''}" data-toggle-scaffold="1" title="${escapeHtml(tr(lang, 'scaffoldTitle'))}">${escapeHtml(tr(lang, 'scaffoldBtn'))} <kbd>G</kbd></button>
        <button type="button" class="mini-tool-btn" data-dyn-fetch="1" title="${escapeHtml(domainProf.sourceTag)}">${escapeHtml(dynLabel)}</button>
        <button type="button" class="mini-tool-btn" data-speak-ex1="1" title="${lang === 'en' ? 'Play top cue (S)' : '朗读第 1 条线索 (S)'}">${escapeHtml(tr(lang, 'speakEx1'))} <kbd>S</kbd></button>
      </span>
    </div>
  `;

  const makeExampleCard = (ex, idx) => {
    const item = document.createElement('div');
    item.className = 'example-card';
    item.dataset.exIdx = String(idx);
    const srcLabel = state.showExSource ? cleanDisplaySource(ex.source) : '';
    const inlineSrc = srcLabel ? ` <span class="example-src-inline">${escapeHtml(srcLabel)}</span>` : '';
    const enHtml = scaffoldOn
      ? renderScaffoldedHtml(ex.en || '', {
          bolding: state.readingBackbone !== false,
          ruby: state.readingRuby !== false,
          density: state.readingDensity || 'normal',
          excludeWords: [card.word, ...String(card.word || '').split(/[\s-]+/)],
          customLexicon: state.customLexicon,
          targetRegex: wordRegex,
          cloakTarget: false,
        })
      : escapeHtml(ex.en);
    item.innerHTML = `
      <div class="example-top">
        <div class="example-en${scaffoldOn ? ' vt-scaffolded' : ''}">${enHtml}${inlineSrc}</div>
        <button type="button" class="sent-speak-btn" title="${lang === 'en' ? 'Play UK audio' : '英音朗读例句'}">🔊</button>
      </div>
      ${ex.zh ? `<div class="example-zh zh-maskable">${highlightChinese(ex.zh, card, lex)}</div>` : ''}
    `;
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
  const wfsItems = [...(lex.wfs || [])];
  if (card.kind === 'constellation') {
    wfsItems.unshift({ name: '属格', value: `${card.genitive} ${card.genitiveIpa || ''}`.trim() });
  }
  if (wfsItems.length) {
    metaCards.push(`
      <div class="detail-item">
        <div class="detail-label">词形变化</div>
        <div class="wfs-inline">${wfsItems.map((w) => `<span class="wf-chip">${escapeHtml(w.name)}: <strong>${escapeHtml(w.value)}</strong></span>`).join('')}</div>
      </div>
    `);
  }
  if (lex.etym?.length) {
    for (const et of lex.etym) {
      const hasZh = /[\u4e00-\u9fff]/.test(et.text || '');
      metaCards.push(`
        <div class="detail-item detail-item-wide">
          <div class="detail-label">词源 (${escapeHtml(et.source)})</div>
          <div class="detail-val${hasZh ? ' zh-maskable' : ''}">${escapeHtml(et.text)}</div>
        </div>
      `);
    }
  }
  if (lex.rel?.length) {
    metaCards.push(`
      <div class="detail-item">
        <div class="detail-label">同根词族</div>
        <div class="detail-val">${lex.rel.map((r) => `<strong>${escapeHtml(r.word)}</strong> (${escapeHtml(r.pos)} <span class="zh-maskable">${escapeHtml(r.tran)}</span>)`).join(' · ')}</div>
      </div>
    `);
  }
  if (lex.phrases?.length) {
    metaCards.push(`
      <div class="detail-item">
        <div class="detail-label">常用搭配</div>
        <div class="detail-val">${lex.phrases.map((p) => `<strong>${escapeHtml(p.phrase)}</strong> — <span class="zh-maskable">${escapeHtml(p.tran)}</span>`).join(' · ')}</div>
      </div>
    `);
  }
  if (lex.discriminate?.length) {
    metaCards.push(`
      <div class="detail-item">
        <div class="detail-label">近义辨析</div>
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

function renderCurrentCard() {
  const flashcard = $('#flashcard');
  const emptyEl = $('#empty-queue');
  const dock = $('#action-dock');

  if (!currentCard) {
    flashcard.classList.add('hidden');
    dock.classList.add('hidden');
    emptyEl.classList.remove('hidden');
    return;
  }

  flashcard.classList.remove('hidden');
  dock.classList.remove('hidden');
  emptyEl.classList.add('hidden');

  const card = currentCard;
  if (cardZhPeekCardId !== card.id) {
    cardZhPeek = false;
    cardZhPeekCardId = card.id;
  }
  syncCardZhPeek();
  const lex = getLex(card);
  const prog = getCardProgress(state, card.id);
  const showIpaFront = Boolean(state.showIpaFront);
  const reverseStarMode = card.kind === 'star' && activeBook === 'astro' && activeRun === '2' && starDirection === 'bayer-to-star';

  const tags = [];
  if (card.kind === 'constellation') tags.push(`<span class="badge">星座</span>`);
  else if (card.kind === 'star') tags.push(`<span class="badge">恒星</span>`);
  else if (card.kind === 'lunar-term') tags.push(`<span class="badge">月面通名/地质</span>`);
  else if (card.kind === 'lunar-feature') tags.push(`<span class="badge">月海/盆地/山脉</span>`);
  else if (card.kind === 'lunar-crater') tags.push(`<span class="badge">月球环形山</span>`);
  else if (card.kind === 'claude-verb') tags.push(`<span class="badge">Claude 词汇</span>`);
  else if (card.kind === 'region') tags.push(`<span class="badge">国家/地区</span>`);
  else tags.push(`<span class="badge">${escapeHtml(card.group || '天体')}</span>`);

  if (stage === 'detail') {
    if (lex.star) tags.push(`<span class="badge badge-amber">柯林斯 ★×${escapeHtml(lex.star)}</span>`);
    for (const exTag of (lex.exams || []).slice(0, 4)) {
      tags.push(`<span class="badge badge-sky">${escapeHtml(exTag)}</span>`);
    }
  }
  $('#card-tags').innerHTML = state.showCardTags ? tags.join('') : '';
  $('#card-tags').classList.toggle('hidden', !state.showCardTags);

  const lang = uiLang();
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

  if (reverseStarMode) {
    $('#card-prompt').textContent = `${card.bayerShort} · ${card.bayerFull}`;
    $('#card-subprompt').innerHTML =
      stage === 'detail'
        ? `${escapeHtml(card.word)} · <span class="zh-maskable">${escapeHtml(card.zh)}</span>`
        : escapeHtml(`所属星座: ${card.constellation} (${card.constellationZh})`);
    $('#card-subprompt').classList.remove('hidden');
  } else {
    $('#card-prompt').textContent = card.word;
    if (stage === 'detail' && card.kind === 'star') {
      $('#card-subprompt').textContent = `${card.bayerShort} · mag ${card.mag}`;
      $('#card-subprompt').classList.remove('hidden');
    } else if (stage === 'detail' && card.kind === 'constellation') {
      $('#card-subprompt').textContent = `gen. ${card.genitive} · ${card.abbr}`;
      $('#card-subprompt').classList.remove('hidden');
    } else if (stage === 'detail' && (card.kind === 'region' || String(card.kind || '').startsWith('lunar'))) {
      $('#card-subprompt').textContent = `${card.catalogType || ''} · ${card.host || ''}`.replace(/^ · | · $/g, '');
      $('#card-subprompt').classList.toggle('hidden', !$('#card-subprompt').textContent);
    } else {
      $('#card-subprompt').classList.add('hidden');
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
  const showIpa = (showIpaFront && !reverseStarMode) || stage === 'detail';
  $('#phonetic-bar').classList.toggle('hidden', !showIpa);
  $('#ipa-uk').textContent = ukIpa;
  $('#ipa-us').textContent = usIpa;
  $('#card-respell').textContent = state.showRespell && card.respell ? `(${card.respell})` : '';

  const exBox = $('#stage1-example-box');
  if (stage === 'recall') {
    const { all: s1All, primary: examples, overflow: s1Overflow } = getCuratedExamples(card);
    const wordRegex = buildTargetRegex(card.word);

    const scaffoldOn = state.readingScaffoldInCards !== false;
    exBox.innerHTML = `
      <div class="stage1-ex-head">
        <span>${escapeHtml(tr(lang, 'exHeadStage1', { shown: examples.length, total: s1All.length }))}</span>
        <span class="ex-head-tools">
          <button type="button" class="mini-tool-btn${scaffoldOn ? ' active' : ''}" data-toggle-scaffold="1" title="${escapeHtml(tr(lang, 'scaffoldTitle'))}">${escapeHtml(tr(lang, 'scaffoldBtn'))} <kbd>G</kbd></button>
          <button type="button" class="mini-tool-btn" data-speak-ex1="1" title="${lang === 'en' ? 'Play top cue (S)' : '朗读第 1 条线索 (S)'}">${escapeHtml(tr(lang, 'speakEx1'))} <kbd>S</kbd></button>
        </span>
      </div>
      <div class="stage1-ex-grid"></div>
    `;
    const grid = exBox.querySelector('.stage1-ex-grid');

    const makeStage1Row = (ex, idx) => {
      const rawSentence = ex.en || '';
      const displayHtml = scaffoldOn
        ? renderScaffoldedHtml(rawSentence, {
            bolding: state.readingBackbone !== false,
            ruby: state.readingRuby !== false,
            density: state.readingDensity || 'normal',
            excludeWords: [card.word, ...String(card.word || '').split(/[\s-]+/)],
            customLexicon: state.customLexicon,
            targetRegex: wordRegex,
            cloakTarget: reverseStarMode,
          })
        : reverseStarMode
        ? escapeHtml(rawSentence).replace(wordRegex, '<mark>______</mark>')
        : escapeHtml(rawSentence);
      const speakable = reverseStarMode ? rawSentence.replace(wordRegex, 'blank') : rawSentence;

      const srcLabel = state.showExSource ? cleanDisplaySource(ex.source) : '';
      const row = document.createElement('div');
      row.className = 'stage1-ex-row';
      row.dataset.exIdx = String(idx);
      row.innerHTML = `
        <div class="stage1-ex-body${scaffoldOn ? ' vt-scaffolded' : ''}">${displayHtml}${srcLabel ? `<span class="stage1-src-inline">${escapeHtml(srcLabel)}</span>` : ''}</div>
        <button type="button" class="sent-speak-btn" title="${lang === 'en' ? 'Play UK audio' : '英音朗读例句'}">🔊</button>
      `;
      row.querySelector('.sent-speak-btn').addEventListener('click', () => playExampleRow(row, speakable, ex.source));
      return row;
    };

    examples.forEach((ex, idx) => grid.appendChild(makeStage1Row(ex, idx)));
    attachOverflowCues(exBox, s1Overflow, examples.length, makeStage1Row, lang);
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

  $('#stage1-actions').classList.toggle('hidden', stage !== 'recall');
  $('#stage2-actions').classList.toggle('hidden', stage !== 'detail');

  if (stage === 'detail') {
    const lang = uiLang();
    const hints = previewButtonHints(prog, intradayEntry, lang);
    const isFreshFirst = prog.status === 'new' && !intradayEntry;
    $('#know-btn-label').innerHTML = `${tr(lang, 'gradeKnow')} <kbd>1</kbd>`;
    $('#fuzzy-btn-label').innerHTML = `${isFreshFirst ? tr(lang, 'gradeUnsure') : tr(lang, 'gradeFuzzy')} <kbd>2</kbd>`;
    $('#forgot-btn-label').innerHTML = `${isFreshFirst ? tr(lang, 'gradeUnknown') : tr(lang, 'gradeForgot')} <kbd>3</kbd>`;
    $('#next-know').textContent = hints.know;
    $('#next-fuzzy').textContent = hints.fuzzy;
    $('#next-forgot').textContent = hints.forgot;
  }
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
  if (rowEl) rowEl.classList.add('playing');
  const seqAtStart = getAudioSequence() + 1;
  speakSentence(
    text,
    state.voiceMode || 'uk-neural',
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

function playFirstExample() {
  if (!currentCard) return;
  const { primary } = getCuratedExamples(currentCard);
  const first = primary[0] || getAllExamples(currentCard)[0];
  if (!first) return;
  const reverseHidden =
    currentCard.kind === 'star' &&
    activeBook === 'astro' &&
    activeRun === '2' &&
    starDirection === 'bayer-to-star' &&
    stage === 'recall';
  const raw = first.en || '';
  const text = reverseHidden ? raw.replace(buildTargetRegex(currentCard.word), 'blank') : raw;
  const selector = stage === 'detail' ? '#stage2-examples-wrap [data-ex-idx="0"]' : '#stage1-example-box [data-ex-idx="0"]';
  playExampleRow($(selector), text, first.source);
}

function syncCardZhPeek() {
  document.documentElement.dataset.cardZhPeek = cardZhPeek ? '1' : '0';
  $$('[data-toggle-card-zh]').forEach((btn) => btn.classList.toggle('active', cardZhPeek));
}

function toggleCardZhPeek() {
  if (Number(state.zhBlurLevel ?? 2) === 0 || stage !== 'detail') return;
  cardZhPeek = !cardZhPeek;
  syncCardZhPeek();
}

function applyZhBlur(level, peekOnClick = state.zhPeekOnClick !== false, hoverPeek = Boolean(state.zhHoverPeek)) {
  const lvl = Math.min(4, Math.max(0, Math.round(Number(level) ?? 2)));
  const peek = Boolean(peekOnClick);
  const hover = Boolean(hoverPeek);
  document.documentElement.dataset.zhBlur = String(lvl);
  document.documentElement.dataset.zhPeek = peek ? '1' : '0';
  document.documentElement.dataset.zhHover = hover ? '1' : '0';
  const labels = tr(uiLang(), 'blurLevels');
  const rangeEl = $('#zh-blur-range');
  const valEl = $('#zh-blur-val');
  const peekEl = $('#toggle-zh-peek');
  const hoverEl = $('#toggle-zh-hover');
  if (rangeEl) rangeEl.value = String(lvl);
  if (valEl) valEl.textContent = labels[lvl] || String(lvl);
  if (peekEl) peekEl.checked = peek;
  if (hoverEl) hoverEl.checked = hover;
  $$('#zh-blur-levels .zh-lvl-btn').forEach((btn) =>
    btn.classList.toggle('active', Number(btn.dataset.lvl) === lvl)
  );
  if (stage === 'detail' && currentCard) renderStage2Full(currentCard);
  return lvl;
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
}

function applyReadingStyleVars() {
  const color = state.readingRubyColor || '#10b981';
  document.documentElement.style.setProperty('--ruby-color', color);
  const byokWrap = $('#reading-byok-wrap');
  if (byokWrap) {
    byokWrap.classList.toggle('hidden', !state.readingEngine || state.readingEngine === 'offline');
  }
  const enginePill = $('#reading-engine-pill');
  if (enginePill) {
    const map = { offline: 'Offline NLP', deepseek: 'BYOK DeepSeek', gemini: 'BYOK Gemini', openai: 'BYOK OpenAI' };
    enginePill.textContent = map[state.readingEngine || 'offline'] || 'Offline NLP';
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
    const res = await enrichDomainWord(card.word, {
      domainId,
      domainHint: `${prof.hint} ${card.host || ''} ${card.catalogType || ''}`.trim(),
      zhHint: card.zh || '',
    });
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

function playCardAudio(card, accent = 'uk', onDone = null, onBlocked = null) {
  if (!card) return;
  clearAudioTimers();
  speakTerm(card.word, '', accent, false, state.voiceMode || 'uk-neural', onDone, onBlocked);
}

function playStudyAudioSequence(card, { withExample = true } = {}) {
  clearAudioTimers();
  stopAllAudio();
  pendingAudioUnlock = false;
  if (!card) return;
  const reverseHidden =
    card.kind === 'star' &&
    activeBook === 'astro' &&
    activeRun === '2' &&
    starDirection === 'bayer-to-star' &&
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
  switchView('study');
  currentCard = target;
  stage = 'detail';
  renderCurrentCard();
  playStudyAudioSequence(target, { withExample: true });
}

function revealAnswer() {
  if (!currentCard || stage === 'detail') return;
  const unlockedNow = pendingAudioUnlock;
  stage = 'detail';
  renderCurrentCard();
  if (unlockedNow) {
    playStudyAudioSequence(currentCard, { withExample: true });
  } else if (state.autoPlayExample) {
    playFirstExample();
  } else if (state.autoPlayAudio) {
    playCardAudio(currentCard, 'uk');
  }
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
  const reviewedId = currentCard.id;
  const prevOverride = sessionOverrideQueue ? [...sessionOverrideQueue] : null;
  const prevLastGraded = lastGradedId;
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
    dayKey,
  });
  if (actionHistory.length > 30) actionHistory.shift();
  lastGradedId = reviewedId;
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
  currentCard = null;
  refreshQueueAndCard(false);
  playStudyAudioSequence(currentCard, { withExample: false });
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
  syncPrevWordButton();
  currentCard = findCardById(snap.cardId);
  stage = 'detail';
  refreshQueueAndCard(true);
  playStudyAudioSequence(currentCard, { withExample: false });
}

function renderDeckList() {
  const q = $('#deck-search').value.trim().toLowerCase();
  const runF = $('#deck-filter-run').value;
  const statusF = $('#deck-filter-status').value;

  const list = activeBookCards().filter((c) => {
    if (runF !== 'all' && c.run !== Number(runF)) return false;
    const prog = getCardProgress(state, c.id);
    if (statusF !== 'all' && prog.status !== statusF) return false;
    if (!q) return true;
    const lex = getLex(c);
    const hay = [
      c.word,
      c.ipa,
      lex.usphone,
      c.zh,
      c.genitive,
      c.abbr,
      c.bayerShort,
      c.bayerFull,
      c.constellation,
      c.catalogType,
      c.host,
      c.group,
      c.spinnerForm,
      c.category,
      ...(lex.examples || []).map((e) => e.en),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  const container = $('#deck-list');
  container.innerHTML = '';
  const frag = document.createDocumentFragment();

  for (const card of list.slice(0, 300)) {
    const lex = getLex(card);
    const prog = getCardProgress(state, card.id);
    const row = document.createElement('div');
    row.className = 'deck-row';

    const ipaStr = lex.ukphone ? `/${lex.ukphone}/` : card.ipa || '';
    const subText =
      card.kind === 'constellation'
        ? `${card.zh} · gen. ${card.genitive} (${card.abbr})`
        : card.kind === 'star'
        ? `${card.zh} · ${card.bayerShort} · mag ${card.mag}`
        : card.kind === 'region' || String(card.kind || '').startsWith('lunar')
        ? `${card.zh} · ${card.host || card.group} · 例句 ${getAllExamples(card).length} 条`
        : `${card.zh} · 例句 ${getAllExamples(card).length} 条`;

    const catNames = tr(uiLang(), 'catShort');
    const runBadge = card.run === 1 ? catNames[0] : card.run === 2 ? catNames[1] : catNames[2];
    const freq = getWordFrequencyProfile(card, lex);
    const stLabel =
      prog.status === 'new'
        ? tr(uiLang(), 'deckNew')
        : prog.status === 'mastered'
        ? tr(uiLang(), 'deckMastered')
        : tr(uiLang(), 'deckLearning');
    row.innerHTML = `
      <div class="deck-row-main">
        <div class="deck-row-title">
          <strong>${escapeHtml(card.word)}</strong>
          <span class="ipa-text">${escapeHtml(ipaStr)}</span>
          <span class="freq-pill ${freq.badgeClass}">${escapeHtml(tr(uiLang(), freq.i18nKey))}</span>
          <span class="badge">${escapeHtml(runBadge)}</span>
          <span class="badge badge-muted">${escapeHtml(stLabel)}</span>
        </div>
        <div class="deck-row-sub">${escapeHtml(subText)}</div>
      </div>
      <div class="deck-row-actions">
        <button class="phone-btn" type="button" data-action="speak">🔊</button>
        <button class="ghost-btn" type="button" data-action="study">${escapeHtml(tr(uiLang(), 'deckInspect'))}</button>
      </div>
    `;
    row.querySelector('[data-action="speak"]').addEventListener('click', () => playCardAudio(card, 'uk'));
    row.querySelector('[data-action="study"]').addEventListener('click', () => inspectCardById(card.id));
    frag.appendChild(row);
  }

  if (!list.length) {
    container.innerHTML = `<div class="empty-queue"><p>${escapeHtml(tr(uiLang(), 'deckEmpty'))}</p></div>`;
  } else {
    container.appendChild(frag);
  }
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

  const bars = [
    { label: cfg.runs[1], s: stats[1] },
    { label: cfg.runs[2], s: stats[2] },
    { label: cfg.runs[3], s: stats[3] },
  ];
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
                <span>${lang === 'en' ? 'L' : '忘'}${prog.lapses} · ${escapeHtml(prog.lastRating === 'forgot' ? (lang === 'en' ? 'Forgot' : '忘') : prog.lastRating === 'fuzzy' ? (lang === 'en' ? 'Fuzzy' : '模') : formatIntervalLabel(prog.intervalDays, lang))}</span>
              </button>`
          )
          .join('')}
      </div>
    `;
    weakWrap.querySelectorAll('.weak-pill').forEach((btn) =>
      btn.addEventListener('click', () => inspectCardById(btn.dataset.cardId))
    );
  }
}

function renderRetentionSvg() {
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
    <text x="430" y="142" fill="#fda4af" font-size="11">无复习遗忘曲线</text>
    <text x="415" y="18" fill="#10b981" font-size="11">间隔重复巩固曲线</text>
  `;
}

let lastImportedBatch = [];

async function handleImportText() {
  const raw = $('#import-textarea').value.trim();
  const feedback = $('#import-feedback');
  const logEl = $('#import-enrich-log');
  const studyBtn = $('#btn-study-imported');
  const importBtn = $('#btn-import-paste');
  if (!raw) {
    feedback.textContent = '请先粘贴词表内容。';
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
      host: $('#import-domain-hint')?.value.trim() || BOOKS[activeBook].name,
      mag: '—',
      zh: parts[1]?.trim() || '自定义词条',
      group: 'Custom',
      order: allCardsAllBooks().length + added.length + 1,
    });
  }

  if (!added.length) {
    feedback.textContent = '没有检测到新的不重复词条。';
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
    feedback.textContent = `已导入 ${added.length} 条新词条到「${BOOKS[activeBook].name}」（未开启联网补全）。`;
    return;
  }

  const domainHint = ($('#import-domain-hint')?.value || '').trim();
  importBtn.disabled = true;
  logEl.classList.remove('hidden');
  logEl.innerHTML = '';
  feedback.textContent = `已入库 ${added.length} 词，正在并发拉取多源科学语料...`;

  let done = 0;
  for (let i = 0; i < added.length; i += 3) {
    const chunk = added.slice(i, i + 3);
    await Promise.all(
      chunk.map(async (card) => {
        const res = await enrichDomainWord(card.word, {
          domainId,
          domainHint,
          zhHint: card.zh === '自定义词条' ? '' : card.zh,
        });
        if (res.ipa && res.ipa !== '—') card.ipa = res.ipa;
        if (res.zh && res.zh !== '领域自建词条') card.zh = res.zh;
        if (res.catalogType) card.catalogType = res.catalogType;
        state.customLexicon[card.word] = res.lex;
        done += 1;
        const srcTxt = res.sourcesHit.length ? res.sourcesHit.join(' · ') : '暂无匹配例句';
        const row = document.createElement('div');
        row.innerHTML = `<strong>${escapeHtml(card.word)}</strong> ${escapeHtml(card.ipa)} (${done}/${added.length}) — ${escapeHtml(srcTxt)} (+${res.lex.examples.length}句)`;
        logEl.appendChild(row);
      })
    );
    saveState(state);
  }

  importBtn.disabled = false;
  feedback.textContent = `完成！已导入并补全 ${added.length} 条多源例句词条。`;
  renderDeckList();
}

function syncVoiceLabel() {
  const el = $('#active-uk-voice-label');
  if (el) el.textContent = `当前: ${describeActiveUkVoice()}`;
}

function buildWordAdvisory(diag) {
  const lang = uiLang();
  const tips = [];
  if (diag.knowRate !== null && diag.knowRate < 65) {
    tips.push(
      lang === 'en'
        ? 'Initial recognition is below 65%: consider Anti-ZH Mode 2 (Spoiler Veil) or 3 (Clean Fold) so you process English sentences first without glare strain.'
        : '今日初见认识率低于 65%：建议在「⚙ 设置」将防依赖调至「2 遮罩」或「3 折叠」，以零炫光护眼模式优先读取英文释义与例句线索。'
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
  return [
    `# VocabTest [HACK] v${APP_VERSION} 单词记忆分析与建议 (${todayKey()})`,
    '',
    `- 今日学习: ${diag.log.reviewed || 0} 词 (巩固操作 ${diag.log.consolidationTaps || 0} 次, 结业 ${diag.log.graduated || 0} 词)`,
    `- 今日初见认识率: ${diag.knowRate === null ? '—' : `${diag.knowRate}%`} | 待巩固: ${diag.activeIntradayCount} 词 | 累计遗忘: ${diag.totalLapses}`,
    '',
    '## 学习策略建议 (HACK)',
    ...tips.map((t) => `- ${t}`),
    '',
    '## 高频遗忘 / 模糊热点词',
    ...(diag.hardCards.length
      ? diag.hardCards.map(
          ({ card, prog }) =>
            `- **${card.word}** (${card.zh || ''}) · 遗忘 ${prog.lapses} 次 · ease ${prog.ease.toFixed(2)} · 下次 ${formatIntervalLabel(prog.intervalDays || 1, uiLang())}`
        )
      : ['- 暂无高难词条']),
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
      sub: lang === 'en' ? `UI: ${lang.toUpperCase()} · Anti-ZH: L${state.zhBlurLevel ?? 2} · v${APP_VERSION}` : `语言: ${lang.toUpperCase()} · 护眼防依赖: L${state.zhBlurLevel ?? 2} · v${APP_VERSION}`,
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
  $('#ref-spec-content').innerHTML = `
    <div class="ref-card">
      <h4>1. 墨墨风格 · 当日巩固与长期调度分离规则</h4>
      <table class="ref-table">
        <thead><tr><th>点击时机</th><th>认识 (1)</th><th>模糊 / 不确定 (2)</th><th>忘记 / 不认识 (3)</th></tr></thead>
        <tbody>
          <tr>
            <td><strong>当日初次判定</strong><br/><span class="muted">(决定长期天数)</span></td>
            <td>当日结束；<br/>间隔 <code>1d → 3d → I×E</code> (<code>≥14d</code> 牢记)</td>
            <td>锁定短期复习 (<code>1d</code> 或原间隔 <code>×0.65</code>)；入巩固队列 <strong>隔 3 词</strong> 再现，需认识 2 次</td>
            <td>锁定 <code>1天后</code> 重检 + <code>lapses+1</code>；入巩固队列 <strong>隔 1 词</strong> 快现，需认识 2 次</td>
          </tr>
          <tr>
            <td><strong>当日巩固队列中</strong><br/><span class="muted">(仅调当日间距)</span></td>
            <td>第1次通过 → <strong>隔 4/6 词</strong>再检；<br/>第2次通过 → <strong>当日巩固完成</strong></td>
            <td>重置巩固计数 (<code>0/2</code>)，<strong>隔 3 词</strong> 再现；不二次破坏长期天数</td>
            <td>重置巩固计数 (<code>0/2</code>)，降为急巩固 <strong>隔 1 词</strong> 快现；不重复累计遗忘</td>
          </tr>
        </tbody>
      </table>
      <p class="muted" style="margin-top:6px">所有巩固队列持久化于浏览器 <code>localStorage</code>（切换分类/刷新不丢失），顶栏 <code>← 上一词 (← / Z)</code> 支持连续多步返回前一个单词并完整回滚快照。</p>
    </div>

    <div class="ref-card">
      <h4>2. 键盘快捷键与语音流程</h4>
      <div class="ref-kv-grid">
        <div><kbd>Space</kbd> / <kbd>Enter</kbd><span>确认回忆，进入释义与对照并自动播第 1 条例句</span></div>
        <div><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd><span>认识 / 模糊 / 忘记 评分推进</span></div>
        <div><kbd>R</kbd> / <kbd>E</kbd><span>英音 (Sonia) / 美音 (Jenny) 读单词</span></div>
        <div><kbd>S</kbd> / <kbd>T</kbd> / <kbd>←</kbd> <kbd>Z</kbd><span>重播第 1 条例句 / 一键揭晓或收起中文 / 返回前一个单词</span></div>
      </div>
    </div>

    <div class="ref-card">
      <h4>3. 多学科语料与界面体系 (v${escapeHtml(APP_VERSION)})</h4>
      <ul class="ref-ul">
        <li><strong>动态领域语料引擎 (v${escapeHtml(APP_VERSION)})</strong>：每个词库与自定义导入自动绑定对应权威领域源——天文地质 (<code>NASA · Astro SE · Selenography</code>)、国家政区 (<code>Wiki Etymology/Geography/History · Wikivoyage · History SE</code>)、数理生化医 (<code>PubMed · PubChem · Math/Bio/Chem SE</code>) 与计算机 (<code>SO · CS SE</code>)；卡片内支持 <code>⚡ 动态扩充</code> 实时拉取。</li>
        <li><strong>EN 精读脚手架与长文伴读 (v${escapeHtml(APP_VERSION)})</strong>：借鉴 <code>immersive-translate-mod</code> 双轨方案，在例句与「精读」长文页同步提供 <code>句子主干结构高亮</code> + <code>难词头顶微注音 &lt;ruby&gt;&lt;rt&gt;</code>（防剧透目标词），解决「只读中文忽略英文训练」的依赖问题；支持纯离线零配置运行与可选 BYOK AI，含视口优先队列与点词一键收录。</li>
        <li><strong>人体工学防依赖与双语管理</strong>：<code>⚙ 设置</code> 支持「简体中文 / English」切换，并采用 <strong>EN-First 排序 + 零模糊哑光遮罩 / 纯英折叠 / 单键 <kbd>T</kbd> 窥视</strong>（消除暗色多行糊斑视疲劳）。</li>
      </ul>
    </div>
  `;
}

function bindEvents() {
  $$('.nav-btn[data-view]').forEach((btn) =>
    btn.addEventListener('click', () => switchView(btn.dataset.view))
  );

  $('#book-select').addEventListener('change', (e) => {
    activeBook = e.target.value;
    state.activeBook = activeBook;
    saveState(state);
    syncImportPreset(activeBook);
    activeRun = '1';
    sessionOverrideQueue = null;
    stage = 'recall';
    currentCard = null;
    refreshQueueAndCard(false);
    playStudyAudioSequence(currentCard, { withExample: false });
    if (activeView === 'deck') {
      syncDeckFilterLabels();
      renderDeckList();
    }
    if (activeView === 'stats') renderStats();
  });

  $('#run-select').addEventListener('change', (e) => {
    activeRun = e.target.value;
    sessionOverrideQueue = null;
    stage = 'recall';
    currentCard = null;
    refreshQueueAndCard(false);
    playStudyAudioSequence(currentCard, { withExample: false });
  });

  document.addEventListener('click', (e) => {
    const pop = $('#settings-pop');
    if (pop?.open && !pop.contains(e.target)) pop.open = false;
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

  $('#zh-blur-range').addEventListener('input', (e) => {
    state.zhBlurLevel = applyZhBlur(e.target.value, state.zhPeekOnClick !== false, Boolean(state.zhHoverPeek));
    saveState(state);
  });
  $$('#zh-blur-levels .zh-lvl-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.zhBlurLevel = applyZhBlur(btn.dataset.lvl, state.zhPeekOnClick !== false, Boolean(state.zhHoverPeek));
      saveState(state);
    })
  );
  $('#toggle-zh-peek').addEventListener('change', (e) => {
    state.zhPeekOnClick = e.target.checked;
    applyZhBlur(state.zhBlurLevel ?? 2, state.zhPeekOnClick, Boolean(state.zhHoverPeek));
    saveState(state);
  });
  $('#toggle-zh-hover')?.addEventListener('change', (e) => {
    state.zhHoverPeek = e.target.checked;
    applyZhBlur(state.zhBlurLevel ?? 2, state.zhPeekOnClick !== false, state.zhHoverPeek);
    saveState(state);
  });
  $('#flashcard').addEventListener('click', (e) => {
    if (state.zhPeekOnClick === false || Number(state.zhBlurLevel ?? 2) === 0) return;
    const target = e.target.closest('.zh-maskable');
    if (target) target.classList.toggle('zh-peeked');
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
  $('#toggle-stage2-meta').addEventListener('change', (e) => {
    state.showMetaPanel = e.target.checked;
    saveState(state);
    renderCurrentCard();
  });
  $('#toggle-card-tags').addEventListener('change', (e) => {
    state.showCardTags = e.target.checked;
    saveState(state);
    renderCurrentCard();
  });

  // Reading Scaffold settings (immersive-translate-mod Scheme 1)
  const refreshScaffoldSurfaces = () => {
    applyReadingStyleVars();
    if (stage === 'recall' || stage === 'detail') renderCurrentCard();
    if (activeView === 'reading' && currentReadingArticle) renderReadingArticle(currentReadingArticle);
  };
  $('#toggle-scaffold-cards')?.addEventListener('change', (e) => {
    state.readingScaffoldInCards = e.target.checked;
    saveState(state);
    refreshScaffoldSurfaces();
  });
  $('#toggle-scaffold-backbone')?.addEventListener('change', (e) => {
    state.readingBackbone = e.target.checked;
    saveState(state);
    refreshScaffoldSurfaces();
  });
  $('#toggle-scaffold-ruby')?.addEventListener('change', (e) => {
    state.readingRuby = e.target.checked;
    saveState(state);
    refreshScaffoldSurfaces();
  });
  $('#reading-density-select')?.addEventListener('change', (e) => {
    state.readingDensity = e.target.value;
    saveState(state);
    refreshScaffoldSurfaces();
  });
  $('#reading-color-select')?.addEventListener('change', (e) => {
    state.readingRubyColor = e.target.value;
    saveState(state);
    refreshScaffoldSurfaces();
  });
  $('#reading-engine-select')?.addEventListener('change', (e) => {
    state.readingEngine = e.target.value;
    saveState(state);
    applyReadingStyleVars();
    if (activeView === 'reading' && currentReadingArticle) renderReadingArticle(currentReadingArticle);
  });
  $('#reading-byok-key')?.addEventListener('change', (e) => {
    state.readingByokKey = e.target.value.trim();
    saveState(state);
  });

  // Reading Lab controls
  $('#reading-sample-select')?.addEventListener('change', async (e) => {
    const val = e.target.value;
    if (val === 'current-card') {
      await loadReadingForCurrentCard();
    } else {
      const sample = READING_SAMPLES.find((s) => s.id === val);
      if (sample) renderReadingArticle(sample);
    }
  });
  $('#btn-reading-fetch')?.addEventListener('click', handleFetchReadingTopic);
  $('#reading-topic-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleFetchReadingTopic();
  });
  $('#btn-reading-toggle-scaffold')?.addEventListener('click', toggleReadingLabScaffold);
  $('#btn-reading-paste-toggle')?.addEventListener('click', () => {
    $('#reading-paste-panel')?.classList.toggle('hidden');
  });
  $('#btn-reading-load-paste')?.addEventListener('click', handleLoadPastedReading);
  $('#reading-article-body')?.addEventListener('click', handleReadingPaperClick);
  $('#toggle-autoplay').addEventListener('change', (e) => {
    state.autoPlayAudio = e.target.checked;
    saveState(state);
  });
  $('#toggle-autoplay-example').addEventListener('change', (e) => {
    state.autoPlayExample = e.target.checked;
    saveState(state);
  });
  $('#voice-mode-select').addEventListener('change', (e) => {
    state.voiceMode = e.target.value;
    saveState(state);
    syncVoiceLabel();
    if (currentCard) playCardAudio(currentCard, 'uk');
  });

  window.addEventListener('vocabtest-voices-updated', syncVoiceLabel);

  $('#btn-speak-uk').addEventListener('click', () => playCardAudio(currentCard, 'uk'));
  $('#btn-speak-us').addEventListener('click', () => playCardAudio(currentCard, 'us'));

  $('#btn-reveal-answer').addEventListener('click', revealAnswer);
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
    playStudyAudioSequence(currentCard, { withExample: false });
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
    playStudyAudioSequence(currentCard, { withExample: false });
  });

  $$('#ui-lang-switch [data-lang]').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.uiLang = applyUiLang(btn.dataset.lang);
      saveState(state);
    })
  );

  $('#btn-mem-copy').addEventListener('click', async () => {
    const md = buildWordMemoryMarkdown();
    try {
      await navigator.clipboard.writeText(md);
      $('#word-advisory-box')?.setAttribute('title', '已复制报告');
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

  $('#deck-search').addEventListener('input', renderDeckList);
  $('#deck-filter-run').addEventListener('change', renderDeckList);
  $('#deck-filter-status').addEventListener('change', renderDeckList);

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
    playStudyAudioSequence(currentCard, { withExample: false });
  });
  $('#btn-export-json').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `vocab-test-backup-${todayKey()}.json`;
    a.click();
    $('#backup-feedback').textContent = '已导出进度 JSON 文件。';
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
      state.zhBlurLevel = applyZhBlur(state.zhBlurLevel ?? 2, state.zhPeekOnClick !== false, Boolean(state.zhHoverPeek));
      state.uiLang = applyUiLang(state.uiLang || 'zh');
      sessionOverrideQueue = null;
      actionHistory = [];
      lastGradedId = null;
      currentCard = null;
      syncPrevWordButton();
      refreshQueueAndCard(false);
      renderStats();
      fb.textContent = '已恢复本地备份进度。';
    } catch {
      fb.textContent = '导入失败：请确认文件是有效的 JSON 备份。';
    } finally {
      e.target.value = '';
    }
  });
  $('#btn-reset-progress').addEventListener('click', () => {
    if (!window.confirm('确认清空全部背词学习记录？')) return;
    state.progress = {};
    state.dailyLogs = {};
    state.intraday = [];
    sessionOverrideQueue = null;
    actionHistory = [];
    lastGradedId = null;
    currentCard = null;
    stage = 'recall';
    syncPrevWordButton();
    saveState(state);
    refreshQueueAndCard(false);
    renderStats();
    $('#backup-feedback').textContent = '已清空学习记录。';
  });

  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;
    if (e.altKey && (e.key === 'r' || e.key === 'R')) {
      e.preventDefault();
      if (activeView === 'reading') toggleReadingLabScaffold();
      else toggleInCardScaffold();
      return;
    }
    if (activeView === 'reading' && (e.key === 'r' || e.key === 'R')) {
      toggleReadingLabScaffold();
      return;
    }
    if (activeView !== 'study') return;
    if (e.key === 'Enter' && (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY')) return;

    if (e.key === 'r' || e.key === 'R') {
      playCardAudio(currentCard, 'uk');
    } else if (e.key === 'e' || e.key === 'E') {
      playCardAudio(currentCard, 'us');
    } else if (e.key === 's' || e.key === 'S') {
      playFirstExample();
    } else if (e.key === 'g' || e.key === 'G') {
      toggleInCardScaffold();
    } else if (e.key === 'z' || e.key === 'Z' || e.key === 'ArrowLeft') {
      undoLastGrade();
    } else if (stage === 'recall') {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        revealAnswer();
      }
    } else if (stage === 'detail') {
      if (e.key === '1') gradeAndAdvance('know');
      else if (e.key === '2') gradeAndAdvance('fuzzy');
      else if (e.key === '3') gradeAndAdvance('forgot');
      else if (e.key === 't' || e.key === 'T') toggleCardZhPeek();
    }
  });
}

function buildDeckWordMap() {
  const map = new Map();
  for (const c of allCardsAllBooks()) {
    const w = String(c.word || '').trim().toLowerCase();
    if (!w || w.includes(' ')) continue;
    const prog = getCardProgress(state, c.id);
    map.set(w, { id: c.id, word: c.word, status: prog.status || 'new' });
  }
  return map;
}

function teardownReadingQueue() {
  if (readingAbortCtrl) {
    try { readingAbortCtrl.abort(); } catch {}
    readingAbortCtrl = null;
  }
  if (readingObserver) {
    readingObserver.disconnect();
    readingObserver = null;
  }
  readingQueue.length = 0;
  readingWorkerRunning = false;
}

async function ensureInitialReadingArticle() {
  if (currentReadingArticle) {
    renderReadingArticle(currentReadingArticle);
    return;
  }
  if (currentCard?.word) {
    await loadReadingForCurrentCard();
  } else {
    renderReadingArticle(READING_SAMPLES[0]);
  }
}

async function loadReadingForCurrentCard() {
  const topic = currentCard?.word || 'Angola';
  const inputEl = $('#reading-topic-input');
  if (inputEl) inputEl.value = topic;
  const metaEl = $('#reading-article-meta');
  if (metaEl) metaEl.textContent = `正在抓取 Wikipedia: ${topic} ...`;
  const fetched = await fetchWikiArticle(topic);
  if (fetched && fetched.sections?.length) {
    renderReadingArticle(fetched);
  } else {
    const fallbackSample =
      activeBook === 'lunar'
        ? READING_SAMPLES.find((s) => s.id === 'selenography-mare') || READING_SAMPLES[0]
        : READING_SAMPLES[0];
    renderReadingArticle(fallbackSample);
    if (metaEl) metaEl.textContent = `离线范例 · 当前网络未拉取到「${topic}」，已切换领域长文范例`;
  }
}

async function handleFetchReadingTopic() {
  const topic = ($('#reading-topic-input')?.value || '').trim();
  if (!topic) return;
  const btn = $('#btn-reading-fetch');
  if (btn) btn.disabled = true;
  try {
    const art = await fetchWikiArticle(topic);
    if (art && art.sections?.length) {
      renderReadingArticle(art);
    } else {
      $('#reading-article-meta').textContent = `未检索到「${topic}」正文，请换一个英文维基词条名（如 Mare Imbrium / Portugal）。`;
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

function handleLoadPastedReading() {
  const raw = ($('#reading-paste-input')?.value || '').trim();
  if (!raw) return;
  const paras = raw
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length >= 20);
  if (!paras.length) return;
  renderReadingArticle({
    title: 'Custom Long Passage · 英文自选精读',
    source: 'User Pasted Text',
    url: '',
    sections: [{ heading: 'Full Passage', paragraphs: paras }],
  });
  $('#reading-paste-panel')?.classList.add('hidden');
}

function toggleReadingLabScaffold() {
  readingScaffoldOn = !readingScaffoldOn;
  const btn = $('#btn-reading-toggle-scaffold');
  if (btn) {
    btn.classList.toggle('active', readingScaffoldOn);
    btn.textContent = readingScaffoldOn ? '📖 脚手架已开启' : '📄 纯净原文';
  }
  if (currentReadingArticle) renderReadingArticle(currentReadingArticle);
}

function renderReadingArticle(article) {
  teardownReadingQueue();
  currentReadingArticle = article;
  applyReadingStyleVars();

  const titleEl = $('#reading-article-title');
  const metaEl = $('#reading-article-meta');
  const linkEl = $('#reading-source-link');
  const bodyEl = $('#reading-article-body');
  if (!bodyEl) return;

  if (titleEl) titleEl.textContent = article.title || 'Reading Passage';
  if (linkEl) {
    if (article.url) {
      linkEl.href = article.url;
      linkEl.classList.remove('hidden');
    } else {
      linkEl.classList.add('hidden');
    }
  }

  const deckWordMap = buildDeckWordMap();
  const paras = [];
  bodyEl.innerHTML = '';

  let totalWords = 0;
  for (const sec of article.sections || []) {
    if (sec.heading) {
      const h = document.createElement('h4');
      h.className = 'reading-sec-head';
      h.textContent = sec.heading;
      bodyEl.appendChild(h);
    }
    for (const rawP of sec.paragraphs || []) {
      totalWords += rawP.split(/\s+/).length;
      const pEl = document.createElement('p');
      pEl.className = 'vt-reading-p';
      pEl.dataset.rawText = rawP;
      pEl.dataset.scaffold = readingScaffoldOn ? '1' : '0';
      if (readingScaffoldOn) {
        const titleExclude = String(article.title || '')
          .split(/[^A-Za-z-]+/)
          .filter((w) => w.length >= 4);
        pEl.innerHTML = renderScaffoldedHtml(rawP, {
          bolding: state.readingBackbone !== false,
          ruby: state.readingRuby !== false,
          density: state.readingDensity || 'normal',
          excludeWords: titleExclude,
          customLexicon: state.customLexicon,
          deckWordMap,
        });
      } else {
        pEl.innerHTML = renderScaffoldedHtml(rawP, {
          bolding: false,
          ruby: false,
          deckWordMap,
        });
      }
      bodyEl.appendChild(pEl);
      paras.push(pEl);
    }
  }

  // Update meta & Deck Word Radar sidebar
  const hitWords = new Map();
  bodyEl.querySelectorAll('.vt-deck-word').forEach((el) => {
    const w = el.dataset.deckWord;
    if (w && !hitWords.has(w)) {
      hitWords.set(w, { word: w, id: el.dataset.cardId, status: el.className });
    }
  });
  const radarCount = $('#reading-radar-count');
  if (radarCount) radarCount.textContent = `${hitWords.size} 词库命中`;
  const hitsBox = $('#reading-deck-hits');
  if (hitsBox) {
    hitsBox.innerHTML = hitWords.size
      ? Array.from(hitWords.values())
          .slice(0, 24)
          .map(
            (h) =>
              `<button type="button" class="weak-pill" data-jump-card="${escapeHtml(h.id)}">${escapeHtml(h.word)}</button>`
          )
          .join('')
      : '<span class="muted">本文暂无当前词库命中词（可直接点击任意生词收录）</span>';
    hitsBox.querySelectorAll('[data-jump-card]').forEach((b) =>
      b.addEventListener('click', () => inspectCardById(b.dataset.jumpCard))
    );
  }
  if (metaEl) {
    metaEl.textContent = `${article.source || 'Wikipedia'} · ${paras.length} 段 · 约 ${totalWords} 词`;
  }

  // Optional BYOK viewport-sorted IntersectionObserver queue (immersive-translate-mod Scheme 1 v6)
  if (readingScaffoldOn && state.readingEngine && state.readingEngine !== 'offline' && state.readingByokKey) {
    setupReadingIntersectionQueue(paras);
  }
}

function setupReadingIntersectionQueue(paragraphs) {
  readingAbortCtrl = new AbortController();
  const signal = readingAbortCtrl.signal;
  const vpCenter = window.innerHeight / 2;
  const sorted = [...paragraphs].sort((a, b) => {
    const ra = a.getBoundingClientRect();
    const rb = b.getBoundingClientRect();
    return Math.abs(ra.top + ra.height / 2 - vpCenter) - Math.abs(rb.top + rb.height / 2 - vpCenter);
  });

  const runWorkerPool = async () => {
    if (readingWorkerRunning) return;
    readingWorkerRunning = true;
    const worker = async () => {
      while (readingQueue.length > 0 && !signal.aborted && readingScaffoldOn) {
        const pEl = readingQueue.shift();
        if (!pEl || !pEl.isConnected || pEl.dataset.byokDone === '1') continue;
        pEl.dataset.byokDone = '1';
        try {
          const llmHtml = await annotateParagraphWithBYOK(pEl.dataset.rawText || '', {
            provider: state.readingEngine,
            apiKey: state.readingByokKey,
            bolding: state.readingBackbone !== false,
            ruby: state.readingRuby !== false,
            density: state.readingDensity || 'normal',
            signal,
          });
          if (!signal.aborted && readingScaffoldOn && pEl.isConnected && llmHtml) {
            pEl.innerHTML = llmHtml;
          }
        } catch {
          // Graceful fallback keeps deterministic offline scaffold intact
        }
      }
    };
    await Promise.allSettled([worker(), worker()]);
    readingWorkerRunning = false;
  };

  readingObserver = new IntersectionObserver(
    (entries) => {
      if (!readingScaffoldOn) return;
      for (const entry of entries) {
        if (entry.isIntersecting) {
          readingObserver.unobserve(entry.target);
          if (!readingQueue.includes(entry.target)) {
            readingQueue.push(entry.target);
          }
          runWorkerPool();
        }
      }
    },
    { rootMargin: '400px 0px 400px 0px' }
  );

  for (const p of sorted) {
    readingObserver.observe(p);
  }
}

async function handleReadingPaperClick(e) {
  const deckEl = e.target.closest('.vt-deck-word');
  if (deckEl) {
    const card = findCardById(deckEl.dataset.cardId);
    if (card) {
      playCardAudio(card, 'uk');
      const box = $('#reading-word-inspector');
      if (box) {
        const lex = getLex(card);
        const ipa = lex.ukphone ? `/${lex.ukphone}/` : card.ipa || '';
        box.innerHTML = `
          <div class="reading-inspect-head">
            <span class="reading-inspect-word">${escapeHtml(card.word)}</span>
            <span class="ipa-text">${escapeHtml(ipa)}</span>
          </div>
          <div class="muted">${escapeHtml(lex.ee?.[0]?.tran || card.en || '')}</div>
          <div><span class="zh-maskable">${escapeHtml(card.zh || '')}</span></div>
          <div class="btn-row" style="margin-top:4px">
            <button type="button" class="ghost-btn" id="btn-rinsp-speak">🔊 英音</button>
            <button type="button" class="primary-btn" id="btn-rinsp-jump">跳转背词卡片</button>
          </div>
        `;
        box.querySelector('#btn-rinsp-speak')?.addEventListener('click', () => playCardAudio(card, 'uk'));
        box.querySelector('#btn-rinsp-jump')?.addEventListener('click', () => inspectCardById(card.id));
      }
    }
    return;
  }

  const tapEl = e.target.closest('.vt-tap-word');
  if (!tapEl) return;
  const word = tapEl.dataset.tapWord;
  if (!word) return;
  speakTerm(word, '', 'uk', false, state.voiceMode || 'uk-neural');
  const box = $('#reading-word-inspector');
  if (!box) return;
  box.innerHTML = `<div class="reading-inspect-head"><span class="reading-inspect-word">${escapeHtml(word)}</span><span class="muted">查询中...</span></div>`;
  const info = await quickLookupWord(word);
  if (!info) {
    box.innerHTML = `<div class="reading-inspect-word">${escapeHtml(word)}</div><div class="muted">未能离线命中更多详情，可点击下方直接收入生词本。</div>`;
    return;
  }
  box.innerHTML = `
    <div class="reading-inspect-head">
      <span class="reading-inspect-word">${escapeHtml(info.word)}</span>
      <span class="ipa-text">${escapeHtml(info.ipa || '')}</span>
    </div>
    ${info.en ? `<div class="muted">${escapeHtml(info.pos ? info.pos + ' · ' : '')}${escapeHtml(info.en)}</div>` : ''}
    ${info.zh ? `<div><span class="zh-maskable">${escapeHtml(info.zh)}</span></div>` : ''}
    <div class="btn-row" style="margin-top:4px">
      <button type="button" class="ghost-btn" id="btn-rinsp-uk">🔊 朗读</button>
      <button type="button" class="secondary-btn" id="btn-rinsp-add">+ 加入生词本</button>
    </div>
  `;
  box.querySelector('#btn-rinsp-uk')?.addEventListener('click', () => speakTerm(info.word, '', 'uk', false, state.voiceMode || 'uk-neural'));
  box.querySelector('#btn-rinsp-add')?.addEventListener('click', async (ev) => {
    const addBtn = ev.currentTarget;
    addBtn.disabled = true;
    addBtn.textContent = '补全中...';
    const domainId = BOOK_TO_DOMAIN[activeBook] || 'general';
    const prof = DOMAIN_PROFILES[domainId] || DOMAIN_PROFILES.general;
    const enriched = await enrichDomainWord(info.word, { domainId, domainHint: prof.hint, zhHint: info.zh });
    const cardId = `custom:${info.word.toLowerCase().replace(/\s+/g, '-')}:${Date.now()}`;
    const newCard = {
      id: cardId,
      book: activeBook,
      run: 3,
      kind: 'imported',
      word: info.word,
      ipa: enriched.ipa || info.ipa || '—',
      respell: '',
      zh: enriched.zh || info.zh || '自选生词',
      en: enriched.lex?.ee?.[0]?.tran || info.en || '',
      catalogType: `${prof.shortLabel} · 精读`,
      host: enriched.sourcesHit.join(' / ') || 'Reading Lab',
    };
    if (!state.customCards) state.customCards = [];
    if (!state.customLexicon) state.customLexicon = {};
    state.customCards.unshift(newCard);
    state.customLexicon[info.word] = enriched.lex;
    saveState(state);
    updateRunPills();
    addBtn.textContent = '✓ 已入库';
    if (currentReadingArticle) renderReadingArticle(currentReadingArticle);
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
  state.zhBlurLevel = applyZhBlur(state.zhBlurLevel ?? 2, state.zhPeekOnClick !== false, Boolean(state.zhHoverPeek));
  $('#toggle-ipa-front').checked = Boolean(state.showIpaFront);
  $('#toggle-respell').checked = state.showRespell !== false;
  $('#toggle-ex-source').checked = state.showExSource !== false;
  $('#toggle-stage2-meta').checked = state.showMetaPanel !== false;
  $('#toggle-card-tags').checked = Boolean(state.showCardTags);
  $('#toggle-autoplay').checked = Boolean(state.autoPlayAudio);
  $('#toggle-autoplay-example').checked = Boolean(state.autoPlayExample);
  $('#voice-mode-select').value = state.voiceMode || 'uk-neural';
  if ($('#toggle-scaffold-cards')) $('#toggle-scaffold-cards').checked = state.readingScaffoldInCards !== false;
  if ($('#toggle-scaffold-backbone')) $('#toggle-scaffold-backbone').checked = state.readingBackbone !== false;
  if ($('#toggle-scaffold-ruby')) $('#toggle-scaffold-ruby').checked = state.readingRuby !== false;
  if ($('#reading-density-select')) $('#reading-density-select').value = state.readingDensity || 'normal';
  if ($('#reading-color-select')) $('#reading-color-select').value = state.readingRubyColor || '#10b981';
  if ($('#reading-engine-select')) $('#reading-engine-select').value = state.readingEngine || 'offline';
  if ($('#reading-byok-key')) $('#reading-byok-key').value = state.readingByokKey || '';
  applyReadingStyleVars();
  syncVoiceLabel();
  bindEvents();
  applyUiLang(state.uiLang || 'zh');
  syncPrevWordButton();
  refreshQueueAndCard(false);
  playStudyAudioSequence(currentCard, { withExample: false });
}

init();
