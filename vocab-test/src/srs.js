/**
 * Spaced Repetition System (SRS), MaiMemo-style intraday consolidation,
 * diagnostics, and localStorage persistence store.
 */

import { APP_VERSION } from './version.js';

const STORAGE_KEY = 'vocab_test_proto_v1';
const LEGACY_KEY = 'astro_memo_state_v1';
const DAY_MS = 86400_000;

export const STUBBORN_FORGOT_THRESHOLD = 3;
export const STUBBORN_FUZZY_THRESHOLD = 4;

const BUILTIN_AUDIT_NOTES = [
  {
    id: 'audit:roadmap:anime-voice',
    category: 'TTS & Audio Cache',
    severity: 'Needs Improvement',
    text: 'Roadmap: add a verifiable original anime-style voice. Changing pitch/rate on Kokoro does not qualify. Require a legally authorized original voice sample, an actually distinct generated voice asset, coverage/fallback validation, and honest UI wording that does not imitate a real actor or character.',
    dayKey: '2026-12-22',
    done: false,
    builtin: true,
  },
];

function createBuiltinAuditNotes(dismissedIds = []) {
  const dismissed = new Set(Array.isArray(dismissedIds) ? dismissedIds : []);
  return BUILTIN_AUDIT_NOTES.filter((note) => !dismissed.has(note.id)).map((note) => ({ ...note }));
}

function mergeBuiltinAuditNotes(notes, dismissedIds = []) {
  const userNotes = Array.isArray(notes) ? notes : [];
  const existingIds = new Set(userNotes.map((note) => note?.id).filter(Boolean));
  return [
    ...userNotes,
    ...createBuiltinAuditNotes(dismissedIds).filter((note) => !existingIds.has(note.id)),
  ];
}

export const INTRADAY_CONFIG = {
  forgotPassesRequired: 2,
  fuzzyPassesRequired: 1,
  forgotInitialGapRange: [3, 5],
  forgotPassGapRange: [7, 10],
  fuzzyInitialGapRange: [5, 8],
  fuzzyPassGapRange: [6, 9],
  maxFuzzyTouchesPerDay: 3,
  minAntiRepeatCooldown: 3,
  maxConsecutiveIntraday: 2,
};

function randomGap([min, max]) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function todayKey(ts = Date.now()) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDefaultState() {
  return {
    version: 5,
    appVersion: APP_VERSION,
    uiLang: 'en',
    theme: 'claude-dark',
    activeBook: 'astro',
    activeRun: '1',
    activeView: 'study',
    activeCardId: null,
    activeStage: 'recall',
    starDirection: 'star-to-bayer',
    sessionOverrideIds: [],
    deckFilters: { search: '', run: '1', status: 'all', sort: 'order', layout: 'list', gridSize: 250 },
    dailyGoal: 30,
    showIpaFront: true,
    showRespell: true,
    showCardTags: false,
    showExSource: true,
    highlightTargetInExamples: false,
    sentenceStructure: true,
    showMetaPanel: true,
    showIllustrations: true,
    illusStage: 'detail', // 'detail' (Hint layer) | 'recall' (Front right away)
    readingScaffoldInCards: true,
    rubyMode: 'en',
    readingDensity: 'normal',
    readingRubyColor: '#10b981',
    fontSize: 14.5,
    zhTransMode: 'veil',
    zhDimLevel: 70,
    zhVeilLevel: 100,
    zhPeekOnClick: true,
    zhHoverPeek: false,
    autoPlayAudio: true,
    autoPlayExample: true,
    allowFuzzyGraduate: true,
    studyOrderMode: 'balanced', // 'balanced' (interleave due/new + jitter) | 'review-first' | 'shuffle'
    showMemoryHistoryBeforeAnswer: true,
    soundEffects: true,
    posDisplayLang: 'en',
    interpContentScope: 'middle', // 'simple' | 'middle' | 'detail'
    interpCountScope: 'middle',   // 'simple' | 'middle' | 'detail'
    interpLang: 'zh_en',          // 'zh' | 'en' | 'zh_en'
    usePhoneticHintSpeech: false,
    voiceMode: 'kokoro-warm',
    progress: {},
    intraday: [],
    appAuditNotes: createBuiltinAuditNotes(),
    feedbackNotes: [],
    dismissedBuiltinAuditIds: [],
    customCards: [],
    customLexicon: {},
    customCorpusEnriched: {},
    customDefinitions: {},
    customIllustrations: {},
    customSemanticStories: {},
    favoriteCardIds: [],
    dailyLogs: {},
  };
}

function getStorage() {
  return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null;
}

export function loadState(now = Date.now()) {
  const storage = getStorage();
  if (!storage) return createDefaultState();
  try {
    const raw = storage.getItem(STORAGE_KEY) || storage.getItem(LEGACY_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const today = todayKey(now);
    const rawIntraday = Array.isArray(parsed?.intraday) ? parsed.intraday : [];
    const rawAudit = Array.isArray(parsed?.appAuditNotes)
      ? parsed.appAuditNotes
      : Array.isArray(parsed?.feedbackNotes)
      ? parsed.feedbackNotes
      : [];
    const dismissedBuiltinAuditIds = Array.isArray(parsed?.dismissedBuiltinAuditIds)
      ? parsed.dismissedBuiltinAuditIds.filter((id) => typeof id === 'string')
      : [];
    const mergedAuditNotes = mergeBuiltinAuditNotes(rawAudit, dismissedBuiltinAuditIds);
    const legacyBlur = typeof parsed?.zhBlurLevel === 'number' ? Math.round(parsed.zhBlurLevel) : 2;
    const migratedTrans = ['hide', 'veil', 'show'].includes(parsed?.zhTransMode)
      ? parsed.zhTransMode
      : legacyBlur === 0
      ? 'show'
      : legacyBlur >= 4
      ? 'hide'
      : 'veil';
    const migratedRuby = ['en', 'zh', 'off'].includes(parsed?.rubyMode)
      ? parsed.rubyMode
      : parsed?.readingRuby === false
      ? 'off'
      : 'en';
    const defaultDim = migratedTrans === 'show' ? 0 : migratedTrans === 'dim' ? 68 : 75;
    const defaultVeil = migratedTrans === 'veil' ? 100 : 0;
    const clampPct = (v, fb) => (typeof v === 'number' && !Number.isNaN(v) ? Math.min(100, Math.max(0, Math.round(v))) : fb);
    return {
      ...createDefaultState(),
      ...parsed,
      uiLang: parsed?.uiLang === 'zh' ? 'zh' : 'en',
      theme: ['claude-dark', 'claude-light', 'paper-dict', 'linear-dark', 'everforest', 'nord-deep', 'solarized-light', 'rose-pine'].includes(parsed?.theme)
        ? parsed.theme
        : 'claude-dark',
      activeBook: typeof parsed?.activeBook === 'string' && parsed.activeBook ? parsed.activeBook : 'astro',
      activeRun: /^(?:all|[1-9])$/.test(String(parsed?.activeRun)) ? String(parsed.activeRun) : '1',
      activeView: ['study', 'deck', 'stats', 'import', 'ref'].includes(parsed?.activeView) ? parsed.activeView : 'study',
      activeCardId: typeof parsed?.activeCardId === 'string' && parsed.activeCardId ? parsed.activeCardId : null,
      activeStage: parsed?.activeStage === 'detail' ? 'detail' : 'recall',
      starDirection: parsed?.starDirection === 'bayer-to-star' ? 'bayer-to-star' : 'star-to-bayer',
      sessionOverrideIds: Array.isArray(parsed?.sessionOverrideIds) ? parsed.sessionOverrideIds.filter((x) => typeof x === 'string') : [],
      deckFilters: {
        search: typeof parsed?.deckFilters?.search === 'string' ? parsed.deckFilters.search : '',
        run: /^(?:all|[1-9])$/.test(String(parsed?.deckFilters?.run))
          ? String(parsed.deckFilters.run)
          : /^(?:all|[1-9])$/.test(String(parsed?.activeRun))
          ? String(parsed.activeRun)
          : '1',
        status: ['all', 'new', 'learning', 'mastered', 'stubborn', 'favorites'].includes(parsed?.deckFilters?.status) ? parsed.deckFilters.status : 'all',
        sort: ['order', 'hard', 'alpha', 'due'].includes(parsed?.deckFilters?.sort) ? parsed.deckFilters.sort : 'order',
        layout: parsed?.deckFilters?.layout === 'grid' ? 'grid' : 'list',
        gridSize:
          typeof parsed?.deckFilters?.gridSize === 'number' && !Number.isNaN(parsed.deckFilters.gridSize)
            ? Math.min(360, Math.max(190, Math.round(parsed.deckFilters.gridSize)))
            : 250,
      },
      fontSize: typeof parsed?.fontSize === 'number' && parsed.fontSize >= 12 && parsed.fontSize <= 19 ? parsed.fontSize : 14.5,
      zhTransMode: ['hide', 'dim', 'veil', 'show'].includes(parsed?.zhTransMode) ? parsed.zhTransMode : migratedTrans,
      zhDimLevel: clampPct(parsed?.zhDimLevel, defaultDim),
      zhVeilLevel: clampPct(parsed?.zhVeilLevel, defaultVeil),
      zhPeekOnClick: parsed?.zhPeekOnClick !== undefined ? Boolean(parsed.zhPeekOnClick) : true,
      zhHoverPeek: parsed?.zhHoverPeek !== undefined ? Boolean(parsed.zhHoverPeek) : false,
      autoPlayExample: parsed?.autoPlayExample !== undefined ? Boolean(parsed.autoPlayExample) : true,
      allowFuzzyGraduate: parsed?.allowFuzzyGraduate !== undefined ? Boolean(parsed.allowFuzzyGraduate) : true,
      studyOrderMode: ['balanced', 'review-first', 'shuffle'].includes(parsed?.studyOrderMode) ? parsed.studyOrderMode : 'balanced',
      showMemoryHistoryBeforeAnswer: parsed?.showMemoryHistoryBeforeAnswer !== undefined ? Boolean(parsed.showMemoryHistoryBeforeAnswer) : true,
      soundEffects: parsed?.soundEffects !== undefined ? Boolean(parsed.soundEffects) : true,
      posDisplayLang: parsed?.posDisplayLang === 'zh' ? 'zh' : 'en',
      interpContentScope: ['simple', 'middle', 'detail'].includes(parsed?.interpContentScope) ? parsed.interpContentScope : 'middle',
      interpCountScope: ['simple', 'middle', 'detail'].includes(parsed?.interpCountScope) ? parsed.interpCountScope : 'middle',
      interpLang: ['zh', 'en', 'zh_en'].includes(parsed?.interpLang) ? parsed.interpLang : 'zh_en',
      readingScaffoldInCards: parsed?.readingScaffoldInCards !== undefined ? Boolean(parsed.readingScaffoldInCards) : true,
      showIllustrations: parsed?.showIllustrations !== undefined ? Boolean(parsed.showIllustrations) : true,
      illusStage: parsed?.illusStage === 'recall' ? 'recall' : 'detail',
      highlightTargetInExamples: Boolean(parsed?.highlightTargetInExamples),
      sentenceStructure: parsed?.sentenceStructure !== undefined ? Boolean(parsed.sentenceStructure) : true,
      rubyMode: migratedRuby,
      readingDensity: ['light', 'normal', 'dense'].includes(parsed?.readingDensity) ? parsed.readingDensity : 'normal',
      readingRubyColor: typeof parsed?.readingRubyColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.readingRubyColor) ? parsed.readingRubyColor : '#10b981',
      usePhoneticHintSpeech: false,
      voiceMode: ['kokoro-warm', 'kokoro-uk', 'kokoro-bright', 'kokoro-bella', 'kokoro-anime', 'uk-neural', 'uk-dict', 'uk-google'].includes(parsed?.voiceMode)
        ? (parsed.voiceMode === 'uk-neural' && (!parsed?.appVersion || String(parsed.appVersion).localeCompare('0.29.4', undefined, { numeric: true }) < 0)
          ? 'kokoro-warm'
          : parsed.voiceMode === 'kokoro-anime'
          ? 'kokoro-bella'
          : parsed.voiceMode)
        : 'kokoro-warm',
      progress: parsed?.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
      intraday: rawIntraday.filter((item) => item && item.id && item.dayKey === today),
      appAuditNotes: mergedAuditNotes,
      feedbackNotes: mergedAuditNotes,
      dismissedBuiltinAuditIds,
      customCards: Array.isArray(parsed?.customCards) ? parsed.customCards : [],
      customLexicon: parsed?.customLexicon && typeof parsed.customLexicon === 'object' ? parsed.customLexicon : {},
      customCorpusEnriched:
        parsed?.customCorpusEnriched && typeof parsed.customCorpusEnriched === 'object'
          ? parsed.customCorpusEnriched
          : {},
      customDefinitions: parsed?.customDefinitions && typeof parsed.customDefinitions === 'object' ? parsed.customDefinitions : {},
      customIllustrations: parsed?.customIllustrations && typeof parsed.customIllustrations === 'object' ? parsed.customIllustrations : {},
      customSemanticStories: parsed?.customSemanticStories && typeof parsed.customSemanticStories === 'object' ? parsed.customSemanticStories : {},
      favoriteCardIds: Array.isArray(parsed?.favoriteCardIds)
        ? [...new Set(parsed.favoriteCardIds.filter((id) => typeof id === 'string'))]
        : [],
      dailyLogs: parsed?.dailyLogs && typeof parsed.dailyLogs === 'object' ? parsed.dailyLogs : {},
      appVersion: APP_VERSION,
    };
  } catch {
    return createDefaultState();
  }
}

export function saveState(state) {
  const storage = getStorage();
  if (storage) {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
}

export function isCardStubborn(prog) {
  if (!prog || prog.stubbornDismissed) return false;
  const forgotCount = Math.max(Number(prog.forgotCount || 0), Number(prog.lapses || 0));
  const fuzzyCount = Number(prog.fuzzyCount || 0);
  return Boolean(
    prog.stubborn ||
      forgotCount >= STUBBORN_FORGOT_THRESHOLD ||
      fuzzyCount >= STUBBORN_FUZZY_THRESHOLD ||
      forgotCount * 2 + fuzzyCount >= 6
  );
}

export function getCardProgress(state, cardId) {
  const raw = state.progress[cardId];
  if (!raw) {
    return {
      reps: 0,
      intervalDays: 0,
      ease: 2.5,
      lapses: 0,
      forgotCount: 0,
      fuzzyCount: 0,
      stubborn: false,
      stubbornDismissed: false,
      dueAt: 0,
      status: 'new', // 'new' | 'learning' | 'mastered'
      lastRating: null,
      updatedAt: 0,
    };
  }
  const forgotCount = Math.max(Number(raw.forgotCount || 0), Number(raw.lapses || 0));
  const fuzzyCount = Number(raw.fuzzyCount || 0);
  return {
    ...raw,
    forgotCount,
    fuzzyCount,
    stubbornDismissed: Boolean(raw.stubbornDismissed),
    stubborn: isCardStubborn({ ...raw, forgotCount, fuzzyCount }),
  };
}

export function dismissStubbornFlag(state, cardId) {
  const cur = state.progress[cardId];
  if (!cur) return;
  state.progress[cardId] = {
    ...cur,
    stubborn: false,
    stubbornDismissed: true,
  };
  saveState(state);
}

/**
 * Resets SRS progress across a chosen scope ('intraday' | 'cards' | 'custom' | 'all' | 'factory')
 * while optionally preserving stubborn-word & lapse telemetry for foundational dictionary building.
 */
export function resetProgressScope(state, { scope = 'all', cardIds = [], keepStubborn = false } = {}) {
  const clearCardEntry = (id) => {
    const cur = state.progress?.[id];
    if (!cur) return false;
    if (keepStubborn && (cur.stubborn || (cur.forgotCount || 0) > 0 || (cur.fuzzyCount || 0) > 0 || (cur.lapses || 0) > 0)) {
      const fCount = Math.max(Number(cur.forgotCount || 0), Number(cur.lapses || 0));
      const zCount = Number(cur.fuzzyCount || 0);
      state.progress[id] = {
        reps: 0,
        intervalDays: 0,
        ease: 2.5,
        lapses: Number(cur.lapses || 0),
        forgotCount: fCount,
        fuzzyCount: zCount,
        stubborn: Boolean(cur.stubborn),
        stubbornDismissed: Boolean(cur.stubbornDismissed),
        dueAt: 0,
        status: 'new',
        lastRating: null,
        updatedAt: 0,
      };
    } else {
      delete state.progress[id];
    }
    return true;
  };

  let affected = 0;
  if (scope === 'intraday') {
    affected = (state.intraday || []).length;
    state.intraday = [];
    saveState(state);
    return affected;
  }

  if (scope === 'cards') {
    const idSet = new Set(cardIds);
    const beforeIntraday = (state.intraday || []).length;
    state.intraday = (state.intraday || []).filter((item) => !idSet.has(item.id));
    for (const id of idSet) {
      if (clearCardEntry(id)) affected += 1;
    }
    if (affected === 0) affected = beforeIntraday - state.intraday.length;
    saveState(state);
    return affected;
  }

  if (scope === 'custom') {
    const customList = Array.isArray(state.customCards) ? state.customCards : [];
    const customIds = new Set(customList.map((c) => c.id));
    state.intraday = (state.intraday || []).filter((item) => !customIds.has(item.id));
    for (const id of customIds) {
      delete state.progress[id];
    }
    state.customCards = [];
    state.customLexicon = {};
    state.customCorpusEnriched = {};
    affected = customList.length;
    saveState(state);
    return affected;
  }

  if (scope === 'factory') {
    const fresh = createDefaultState();
    for (const k of Object.keys(state)) delete state[k];
    Object.assign(state, fresh);
    saveState(state);
    return 1;
  }

  // Default: scope === 'all' (keeps customCards & UI settings)
  state.intraday = [];
  state.dailyLogs = {};
  for (const id of Object.keys(state.progress || {})) {
    if (clearCardEntry(id)) affected += 1;
  }
  saveState(state);
  return affected;
}

export function getIntradayEntry(state, cardId, now = Date.now()) {
  const today = todayKey(now);
  return (state.intraday || []).find((item) => item.id === cardId && item.dayKey === today) || null;
}

export function pruneStaleIntraday(state, now = Date.now()) {
  const today = todayKey(now);
  if (!Array.isArray(state.intraday)) {
    state.intraday = [];
    return;
  }
  const next = state.intraday.filter((item) => item && item.id && item.dayKey === today);
  if (next.length !== state.intraday.length) {
    state.intraday = next;
  }
}

/**
 * Computes long-term SRS transition on the first encounter of a day.
 * Subsequent intraday consolidation taps do not re-run long-term spacing,
 * matching MaiMemo's principle: intraday feedback adjusts today's gaps only.
 */
export function computeNextProgress(prev, rating, now = Date.now()) {
  let { reps, intervalDays, ease, lapses } = prev;
  let forgotCount = Math.max(Number(prev.forgotCount || 0), Number(lapses || 0));
  let fuzzyCount = Number(prev.fuzzyCount || 0);
  let stubbornDismissed = Boolean(prev.stubbornDismissed);
  let status = 'learning';

  if (rating === 'forgot') {
    reps = 0;
    lapses += 1;
    forgotCount += 1;
    stubbornDismissed = false;
    ease = Math.max(1.3, ease - 0.2);
    intervalDays = 1;
  } else if (rating === 'fuzzy') {
    fuzzyCount += 1;
    stubbornDismissed = false;
    ease = Math.max(1.3, ease - 0.08);
    if (reps === 0) {
      reps = 1;
      intervalDays = 1;
    } else {
      intervalDays = Math.max(1, Math.round(intervalDays * 0.65 * 10) / 10);
      reps += 1;
    }
  } else if (rating === 'wellFamiliar') {
    reps = Math.max(reps, 5);
    ease = Math.min(2.8, Math.max(ease, 2.6));
    intervalDays = Math.max(intervalDays || 0, 30);
    status = 'mastered';
  } else if (rating === 'know') {
    ease = Math.min(2.8, ease + 0.05);
    if (reps === 0) {
      intervalDays = 1;
    } else if (reps === 1) {
      intervalDays = 3;
    } else {
      intervalDays = Math.round(intervalDays * ease * 10) / 10;
    }
    reps += 1;
    if (intervalDays >= 14) status = 'mastered';
  }

  return {
    reps,
    intervalDays,
    ease,
    lapses,
    forgotCount,
    fuzzyCount,
    stubbornDismissed,
    stubborn: isCardStubborn({ forgotCount, lapses, fuzzyCount, stubbornDismissed }),
    dueAt: now + intervalDays * DAY_MS,
    status,
    wellFamiliar: rating === 'wellFamiliar' ? true : false,
    lastRating: rating,
    updatedAt: now,
  };
}

export function formatIntervalLabel(days, lang = 'zh') {
  if (lang === 'en') {
    if (days < 1 / 24) return `${Math.max(1, Math.round(days * 1440))}m`;
    if (days < 1) return `${Math.round(days * 24)}h`;
    return `${Math.round(days)}d`;
  }
  if (days < 1 / 24) {
    return `${Math.max(1, Math.round(days * 1440))}分钟后`;
  }
  if (days < 1) {
    return `${Math.round(days * 24)}小时后`;
  }
  return `${Math.round(days)}天后`;
}

export function previewIntervals(prev, lang = 'zh') {
  return {
    forgot: formatIntervalLabel(computeNextProgress(prev, 'forgot').intervalDays, lang),
    fuzzy: formatIntervalLabel(computeNextProgress(prev, 'fuzzy').intervalDays, lang),
    know: formatIntervalLabel(computeNextProgress(prev, 'know').intervalDays, lang),
  };
}

export function previewButtonHints(prev, intradayEntry, lang = 'zh', opts = {}) {
  const allowFuzzyGrad = opts.allowFuzzyGraduate !== false;
  if (lang === 'en') {
    if (intradayEntry) {
      const remainingAfterKnow = intradayEntry.passesRequired - (intradayEntry.passesDone + 1);
      const passRange =
        intradayEntry.mode === 'forgot' ? INTRADAY_CONFIG.forgotPassGapRange : INTRADAY_CONFIG.fuzzyPassGapRange;
      const lockedDays = formatIntervalLabel(prev.intervalDays || 1, 'en');
      const fuzzyTouches = (intradayEntry.fuzzyTouches || 0) + 1;
      const fuzzyGradNow = allowFuzzyGrad && fuzzyTouches >= INTRADAY_CONFIG.maxFuzzyTouchesPerDay;
      return {
        know:
          remainingAfterKnow <= 0
            ? `Graduated (${lockedDays} next)`
            : `Pass ${intradayEntry.passesDone + 1}/${intradayEntry.passesRequired} · In ${passRange[0]}–${passRange[1]} cards`,
        fuzzy: fuzzyGradNow
          ? `Max fuzzy (${fuzzyTouches}/${INTRADAY_CONFIG.maxFuzzyTouchesPerDay}) · Done today`
          : `In ${INTRADAY_CONFIG.fuzzyPassGapRange[0]}–${INTRADAY_CONFIG.fuzzyPassGapRange[1]} cards`,
        forgot: `Reset · In ${INTRADAY_CONFIG.forgotInitialGapRange[0]}–${INTRADAY_CONFIG.forgotInitialGapRange[1]} cards`,
      };
    }
    const nextMap = previewIntervals(prev, 'en');
    return {
      know: `${nextMap.know} · Done today`,
      fuzzy: `In ${INTRADAY_CONFIG.fuzzyInitialGapRange[0]}–${INTRADAY_CONFIG.fuzzyInitialGapRange[1]} cards · ${INTRADAY_CONFIG.fuzzyPassesRequired}× pass`,
      forgot: `In ${INTRADAY_CONFIG.forgotInitialGapRange[0]}–${INTRADAY_CONFIG.forgotInitialGapRange[1]} cards · ${INTRADAY_CONFIG.forgotPassesRequired}× pass`,
    };
  }
  if (intradayEntry) {
    const remainingAfterKnow = intradayEntry.passesRequired - (intradayEntry.passesDone + 1);
    const passRange =
      intradayEntry.mode === 'forgot' ? INTRADAY_CONFIG.forgotPassGapRange : INTRADAY_CONFIG.fuzzyPassGapRange;
    const lockedDays = formatIntervalLabel(prev.intervalDays || 1, 'zh');
    const fuzzyTouches = (intradayEntry.fuzzyTouches || 0) + 1;
    const fuzzyGradNow = allowFuzzyGrad && fuzzyTouches >= INTRADAY_CONFIG.maxFuzzyTouchesPerDay;
    return {
      know:
        remainingAfterKnow <= 0
          ? `巩固完成 · 今日结束 (${lockedDays}复)`
          : `巩固 ${intradayEntry.passesDone + 1}/${intradayEntry.passesRequired} · 隔${passRange[0]}~${passRange[1]}词再检`,
      fuzzy: fuzzyGradNow
        ? `模糊达${INTRADAY_CONFIG.maxFuzzyTouchesPerDay}次 · 今日结词 (${lockedDays}复)`
        : `隔${INTRADAY_CONFIG.fuzzyPassGapRange[0]}~${INTRADAY_CONFIG.fuzzyPassGapRange[1]}词再见`,
      forgot: `重置巩固 · 隔${INTRADAY_CONFIG.forgotInitialGapRange[0]}~${INTRADAY_CONFIG.forgotInitialGapRange[1]}词重背`,
    };
  }
  const nextMap = previewIntervals(prev, 'zh');
  return {
    know: `${nextMap.know} · 今日结束`,
    fuzzy: `隔${INTRADAY_CONFIG.fuzzyInitialGapRange[0]}~${INTRADAY_CONFIG.fuzzyInitialGapRange[1]}词再见 · 巩固${INTRADAY_CONFIG.fuzzyPassesRequired}次`,
    forgot: `隔${INTRADAY_CONFIG.forgotInitialGapRange[0]}~${INTRADAY_CONFIG.forgotInitialGapRange[1]}词重背 · 巩固${INTRADAY_CONFIG.forgotPassesRequired}次`,
  };
}

function emptyDailyLog() {
  return {
    reviewed: 0,
    newLearned: 0,
    forgot: 0,
    fuzzy: 0,
    know: 0,
    consolidationTaps: 0,
    graduated: 0,
  };
}

/**
 * Applies a study grade with MaiMemo-style intraday separation:
 * - Decrements gaps of all active intraday items in the current scope.
 * - First encounter of a card enters consolidation if 'forgot'/'fuzzy', or graduates if 'know'.
 * - Active intraday card updates passesDone / gap without corrupting long-term SRS interval or inflating daily word count.
 */
export function applyReview(state, cardMetaOrId, rating, now = Date.now(), scope = null) {
  const cardId = typeof cardMetaOrId === 'string' ? cardMetaOrId : cardMetaOrId.id;
  const book = (typeof cardMetaOrId === 'object' && cardMetaOrId.book) || scope?.book || state.activeBook || 'astro';
  const run = Number((typeof cardMetaOrId === 'object' && cardMetaOrId.run) || 1);
  const scopeRun = scope?.runFilter ?? 'all';

  pruneStaleIntraday(state, now);
  const key = todayKey(now);
  const prev = getCardProgress(state, cardId);
  const prevLogSnapshot = { ...emptyDailyLog(), ...(state.dailyLogs[key] || {}) };
  const prevIntradaySnapshot = JSON.parse(JSON.stringify(state.intraday || []));

  const existingIdx = state.intraday.findIndex((item) => item.id === cardId && item.dayKey === key);
  const inIntraday = existingIdx >= 0;

  // Step gap counters forward for peer intraday items in the active scope
  for (const item of state.intraday) {
    if (item.id === cardId) continue;
    const sameBook = (item.book || 'astro') === book;
    const sameRun = scopeRun === 'all' || Number(item.run) === Number(scopeRun);
    if (sameBook && sameRun) {
      item.gap = Math.max(0, Number(item.gap || 0) - 1);
    }
  }

  const log = { ...prevLogSnapshot };
  let next = prev;

  if (rating === 'wellFamiliar') {
    const wasNew = prev.status === 'new';
    next = computeNextProgress(prev, 'wellFamiliar', now);
    state.progress[cardId] = next;
    if (inIntraday) {
      state.intraday.splice(existingIdx, 1);
      log.graduated = (log.graduated || 0) + 1;
    } else {
      log.reviewed += 1;
      if (wasNew) log.newLearned += 1;
      log.know += 1;
    }
  } else if (!inIntraday) {
    const wasNew = prev.status === 'new';
    next = computeNextProgress(prev, rating, now);
    state.progress[cardId] = next;

    log.reviewed += 1;
    if (wasNew) log.newLearned += 1;
    if (rating === 'forgot') log.forgot += 1;
    else if (rating === 'fuzzy') log.fuzzy += 1;
    else log.know += 1;

    if (rating === 'forgot' || rating === 'fuzzy') {
      const isForgot = rating === 'forgot';
      state.intraday.push({
        id: cardId,
        book,
        run,
        mode: rating,
        initialRating: rating,
        passesDone: 0,
        passesRequired: isForgot ? INTRADAY_CONFIG.forgotPassesRequired : INTRADAY_CONFIG.fuzzyPassesRequired,
        fuzzyTouches: isForgot ? 0 : 1,
        forgotTouches: isForgot ? 1 : 0,
        gap: randomGap(isForgot ? INTRADAY_CONFIG.forgotInitialGapRange : INTRADAY_CONFIG.fuzzyInitialGapRange),
        dayKey: key,
        updatedAt: now,
      });
    }
  } else {
    const entry = { ...state.intraday[existingIdx] };
    log.consolidationTaps = (log.consolidationTaps || 0) + 1;

    if (rating === 'know') {
      entry.passesDone += 1;
      if (entry.passesDone >= entry.passesRequired) {
        state.intraday.splice(existingIdx, 1);
        log.graduated = (log.graduated || 0) + 1;
      } else {
        const range = entry.mode === 'forgot' ? INTRADAY_CONFIG.forgotPassGapRange : INTRADAY_CONFIG.fuzzyPassGapRange;
        entry.gap = randomGap(range);
        entry.updatedAt = now;
        state.intraday[existingIdx] = entry;
      }
    } else if (rating === 'fuzzy') {
      entry.fuzzyTouches = (entry.fuzzyTouches || 0) + 1;
      const curProg = { ...getCardProgress(state, cardId) };
      const nextFuzzy = Number(curProg.fuzzyCount || 0) + 1;
      state.progress[cardId] = {
        ...curProg,
        fuzzyCount: nextFuzzy,
        stubbornDismissed: false,
        stubborn: isCardStubborn({ ...curProg, fuzzyCount: nextFuzzy, stubbornDismissed: false }),
        lastRating: 'fuzzy',
        updatedAt: now,
      };
      // MaiMemo "允许模糊完成复习": avoid endless 0/2 reset loops when fuzzy repeats
      if (state.allowFuzzyGraduate !== false && entry.fuzzyTouches >= INTRADAY_CONFIG.maxFuzzyTouchesPerDay) {
        state.intraday.splice(existingIdx, 1);
        log.graduated = (log.graduated || 0) + 1;
      } else {
        entry.passesDone = 0;
        entry.passesRequired = INTRADAY_CONFIG.fuzzyPassesRequired;
        entry.gap = randomGap(INTRADAY_CONFIG.fuzzyPassGapRange);
        entry.updatedAt = now;
        state.intraday[existingIdx] = entry;
      }
    } else {
      entry.forgotTouches = (entry.forgotTouches || 0) + 1;
      entry.passesDone = 0;
      entry.mode = 'forgot';
      entry.passesRequired = INTRADAY_CONFIG.forgotPassesRequired;
      // Gently widen gap after >=3 misses so learner isn't trapped hammering 1 card
      const range =
        entry.forgotTouches >= 3 ? [6, 9] : INTRADAY_CONFIG.forgotInitialGapRange;
      entry.gap = randomGap(range);
      entry.updatedAt = now;
      state.intraday[existingIdx] = entry;

      const curProg = { ...getCardProgress(state, cardId) };
      const nextForgot = Math.max(Number(curProg.forgotCount || 0), Number(curProg.lapses || 0)) + 1;
      state.progress[cardId] = {
        ...curProg,
        forgotCount: nextForgot,
        stubbornDismissed: false,
        stubborn: isCardStubborn({ ...curProg, forgotCount: nextForgot, stubbornDismissed: false }),
        lastRating: 'forgot',
        updatedAt: now,
      };
    }
  }

  state.dailyLogs[key] = log;
  saveState(state);
  return {
    prev,
    prevLogSnapshot,
    prevIntradaySnapshot,
    dayKey: key,
    next,
    wasIntraday: inIntraday,
  };
}

export function restoreReviewSnapshot(state, cardId, snapshot) {
  if (!snapshot) return;
  const { prevProgress, prevLog, prevIntraday, dayKey } = snapshot;
  if (prevProgress.status === 'new' && prevProgress.reps === 0 && prevProgress.lapses === 0) {
    delete state.progress[cardId];
  } else {
    state.progress[cardId] = { ...prevProgress };
  }
  if (dayKey && prevLog) {
    state.dailyLogs[dayKey] = { ...prevLog };
  }
  if (Array.isArray(prevIntraday)) {
    state.intraday = JSON.parse(JSON.stringify(prevIntraday));
  }
  saveState(state);
}

export function getScopedIntradayItems(state, book, runFilter, now = Date.now()) {
  const today = todayKey(now);
  return (state.intraday || []).filter(
    (item) =>
      item.dayKey === today &&
      (item.book || 'astro') === book &&
      (runFilter === 'all' || Number(item.run) === Number(runFilter))
  );
}

function interleaveBalancedQueue(dueCards, newCards, mode = 'balanced') {
  if (mode === 'shuffle') {
    const combined = [...dueCards, ...newCards];
    for (let i = combined.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [combined[i], combined[j]] = [combined[j], combined[i]];
    }
    return combined;
  }
  if (mode === 'review-first' || !dueCards.length || !newCards.length) {
    return [...dueCards, ...newCards];
  }
  // Balanced MaiMemo-style cross-interleaving: 2–3 due reviews, then 1 new card
  const out = [];
  let di = 0;
  let ni = 0;
  while (di < dueCards.length || ni < newCards.length) {
    for (let k = 0; k < 2 && di < dueCards.length; k++) {
      out.push(dueCards[di++]);
    }
    if (ni < newCards.length) {
      out.push(newCards[ni++]);
    }
  }
  return out;
}

export function buildStudyQueue(cards, state, runFilter, now = Date.now(), book = state.activeBook || 'astro') {
  pruneStaleIntraday(state, now);
  const scoped = runFilter === 'all' ? cards : cards.filter((c) => c.run === Number(runFilter));
  const intradayIds = new Set(getScopedIntradayItems(state, book, runFilter, now).map((i) => i.id));
  const due = [];
  const fresh = [];

  for (const card of scoped) {
    if (intradayIds.has(card.id)) continue;
    const p = getCardProgress(state, card.id);
    if (p.status === 'new') {
      fresh.push(card);
    } else if (p.dueAt <= now) {
      due.push({ card, dueAt: p.dueAt, ease: p.ease ?? 2.5 });
    }
  }

  // Prioritize lower ease / more overdue cards without locking into strict static order
  due.sort((a, b) => a.dueAt - b.dueAt || a.ease - b.ease);
  const dueCards = due.map((x) => x.card);
  const consolidating = getScopedIntradayItems(state, book, runFilter, now);
  const queue = interleaveBalancedQueue(dueCards, fresh, state.studyOrderMode || 'balanced');
  return {
    dueCards,
    newCards: fresh,
    consolidating,
    queue,
  };
}

/**
 * Selects next study card with MaiMemo intraday spacing & anti-repeat protection:
 * 1. Ready intraday items (gap <= 0) not seen in the recent cooldown window, capped by maxConsecutiveIntraday
 *    so fresh/due words keep flowing instead of trapping the user in an A-B-A-B loop.
 * 2. Interleaved due/new queue cards.
 * 3. Tail-end fallback when main queue is empty: avoid immediate back-to-back repeats whenever alternatives exist.
 */
export function pickNextStudyCard(cards, state, book, runFilter, lastGradedIdOrCtx = null, now = Date.now()) {
  const ctx =
    lastGradedIdOrCtx && typeof lastGradedIdOrCtx === 'object'
      ? lastGradedIdOrCtx
      : { lastGradedId: lastGradedIdOrCtx, recentIds: lastGradedIdOrCtx ? [lastGradedIdOrCtx] : [], consecutiveIntraday: 0 };
  const lastGradedId = ctx.lastGradedId || null;
  const recentIds = Array.isArray(ctx.recentIds) ? ctx.recentIds : lastGradedId ? [lastGradedId] : [];
  const consecutiveIntraday = Number(ctx.consecutiveIntraday || 0);
  const recentCooldown = new Set(recentIds.slice(-INTRADAY_CONFIG.minAntiRepeatCooldown));

  const queueData = buildStudyQueue(cards, state, runFilter, now, book);
  const findById = (id) => cards.find((c) => c.id === id) || null;
  const items = queueData.consolidating;

  const canPullIntraday =
    queueData.queue.length === 0 || consecutiveIntraday < INTRADAY_CONFIG.maxConsecutiveIntraday;

  if (canPullIntraday) {
    const ready = items
      .filter((i) => i.gap <= 0 && i.id !== lastGradedId && !recentCooldown.has(i.id))
      .sort((a, b) => a.gap - b.gap || a.updatedAt - b.updatedAt);
    if (ready.length > 0) {
      const picked = findById(ready[0].id);
      if (picked) return { card: picked, queueData, isIntraday: true };
    }
  }

  if (queueData.queue.length > 0) {
    const nextMain = queueData.queue.find((c) => c.id !== lastGradedId) || queueData.queue[0];
    return { card: nextMain, queueData, isIntraday: false };
  }

  if (items.length > 0) {
    const cooled = items
      .filter((i) => i.id !== lastGradedId && !recentCooldown.has(i.id))
      .sort((a, b) => a.gap - b.gap || a.updatedAt - b.updatedAt);
    const nonSame = items
      .filter((i) => i.id !== lastGradedId)
      .sort((a, b) => a.gap - b.gap || a.updatedAt - b.updatedAt);
    const chosen = cooled[0] || nonSame[0] || items[0];
    const picked = findById(chosen.id);
    if (picked) return { card: picked, queueData, isIntraday: true };
  }

  return { card: null, queueData, isIntraday: false };
}

export function computeRunStats(cards, state, now = Date.now()) {
  const groups = { 1: [], 2: [], 3: [], all: cards };
  const dynamicKeys = [1, 2, 3];
  for (const c of cards) {
    const r = Number(c.run);
    if (!Number.isFinite(r) || r <= 0) continue;
    if (!groups[r]) {
      groups[r] = [];
      dynamicKeys.push(r);
    }
    groups[r].push(c);
  }
  dynamicKeys.sort((a, b) => a - b);

  const summarize = (list) => {
    let mastered = 0;
    let learning = 0;
    let fresh = 0;
    let dueNow = 0;
    for (const c of list) {
      const p = getCardProgress(state, c.id);
      if (p.status === 'new') fresh += 1;
      else if (p.status === 'mastered') {
        mastered += 1;
        if (p.dueAt <= now) dueNow += 1;
      } else {
        learning += 1;
        if (p.dueAt <= now) dueNow += 1;
      }
    }
    return {
      total: list.length,
      mastered,
      learning,
      fresh,
      dueNow,
      pctDone: list.length ? Math.round(((mastered + learning) / list.length) * 100) : 0,
      pctMastered: list.length ? Math.round((mastered / list.length) * 100) : 0,
    };
  };

  const out = { all: summarize(groups.all) };
  for (const k of dynamicKeys) {
    out[k] = summarize(groups[k]);
  }
  return out;
}

export function computeDiagnostics(allCards, state, now = Date.now()) {
  let totalLapses = 0;
  const hardCards = [];
  const stubbornCards = [];

  for (const card of allCards) {
    const p = getCardProgress(state, card.id);
    if (p.status === 'new' && !p.stubborn && (p.forgotCount || 0) === 0 && (p.fuzzyCount || 0) === 0) continue;
    totalLapses += p.lapses || 0;
    const fCount = Math.max(p.forgotCount || 0, p.lapses || 0);
    const zCount = Number(p.fuzzyCount || 0);
    if (p.stubborn) {
      stubbornCards.push({
        card,
        prog: p,
        forgotCount: fCount,
        fuzzyCount: zCount,
        weight: fCount * 2 + zCount,
      });
    }
    if ((p.lapses || 0) >= 1 || p.lastRating === 'fuzzy' || p.lastRating === 'forgot' || p.ease <= 2.25 || p.stubborn) {
      hardCards.push({
        card,
        prog: p,
        difficultyScore: fCount * 3 + zCount * 1.4 + (p.lastRating === 'forgot' ? 2 : p.lastRating === 'fuzzy' ? 1 : 0) + (2.5 - p.ease) * 2,
      });
    }
  }

  hardCards.sort((a, b) => b.difficultyScore - a.difficultyScore || a.prog.ease - b.prog.ease);
  stubbornCards.sort((a, b) => b.weight - a.weight || b.forgotCount - a.forgotCount || b.fuzzyCount - a.fuzzyCount || a.prog.ease - b.prog.ease);

  const today = todayKey(now);
  const activeIntraday = (state.intraday || []).filter((i) => i.dayKey === today);
  const log = state.dailyLogs[today] || emptyDailyLog();
  const totalFirstTouches = (log.know || 0) + (log.fuzzy || 0) + (log.forgot || 0);
  const knowRate = totalFirstTouches > 0 ? Math.round(((log.know || 0) / totalFirstTouches) * 100) : null;

  return {
    totalLapses,
    activeIntradayCount: activeIntraday.length,
    activeIntraday,
    hardCards: hardCards.slice(0, 15),
    stubbornCards,
    knowRate,
    log,
  };
}
