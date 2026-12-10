/**
 * Spaced Repetition System (SRS), MaiMemo-style intraday consolidation,
 * diagnostics, and localStorage persistence store.
 */

import { APP_VERSION } from './version.js';

const STORAGE_KEY = 'vocab_test_proto_v1';
const LEGACY_KEY = 'astro_memo_state_v1';
const DAY_MS = 86400_000;

export const INTRADAY_CONFIG = {
  passesRequired: 2,
  forgotInitialGap: 1,
  forgotPassGap: 4,
  fuzzyInitialGap: 3,
  fuzzyPassGap: 6,
};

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
    uiLang: 'zh',
    activeBook: 'astro',
    dailyGoal: 30,
    showIpaFront: true,
    showRespell: true,
    showCardTags: false,
    showExSource: true,
    showMetaPanel: true,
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
    fastKnow: false,
    showMemoryHistoryBeforeAnswer: true,
    soundEffects: true,
    posDisplayLang: 'en',
    usePhoneticHintSpeech: false,
    voiceMode: 'uk-neural',
    progress: {},
    intraday: [],
    appAuditNotes: [],
    feedbackNotes: [],
    customCards: [],
    customLexicon: {},
    customDefinitions: {},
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
      uiLang: parsed?.uiLang === 'en' ? 'en' : 'zh',
      fontSize: typeof parsed?.fontSize === 'number' && parsed.fontSize >= 12 && parsed.fontSize <= 19 ? parsed.fontSize : 14.5,
      zhTransMode: ['hide', 'dim', 'veil', 'show'].includes(parsed?.zhTransMode) ? parsed.zhTransMode : migratedTrans,
      zhDimLevel: clampPct(parsed?.zhDimLevel, defaultDim),
      zhVeilLevel: clampPct(parsed?.zhVeilLevel, defaultVeil),
      zhPeekOnClick: parsed?.zhPeekOnClick !== undefined ? Boolean(parsed.zhPeekOnClick) : true,
      zhHoverPeek: parsed?.zhHoverPeek !== undefined ? Boolean(parsed.zhHoverPeek) : false,
      autoPlayExample: parsed?.autoPlayExample !== undefined ? Boolean(parsed.autoPlayExample) : true,
      fastKnow: Boolean(parsed?.fastKnow),
      showMemoryHistoryBeforeAnswer: parsed?.showMemoryHistoryBeforeAnswer !== undefined ? Boolean(parsed.showMemoryHistoryBeforeAnswer) : true,
      soundEffects: parsed?.soundEffects !== undefined ? Boolean(parsed.soundEffects) : true,
      posDisplayLang: parsed?.posDisplayLang === 'zh' ? 'zh' : 'en',
      readingScaffoldInCards: parsed?.readingScaffoldInCards !== undefined ? Boolean(parsed.readingScaffoldInCards) : true,
      rubyMode: migratedRuby,
      readingDensity: ['light', 'normal', 'dense'].includes(parsed?.readingDensity) ? parsed.readingDensity : 'normal',
      readingRubyColor: typeof parsed?.readingRubyColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.readingRubyColor) ? parsed.readingRubyColor : '#10b981',
      usePhoneticHintSpeech: false,
      progress: parsed?.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
      intraday: rawIntraday.filter((item) => item && item.id && item.dayKey === today),
      appAuditNotes: rawAudit,
      feedbackNotes: rawAudit,
      customCards: Array.isArray(parsed?.customCards) ? parsed.customCards : [],
      customLexicon: parsed?.customLexicon && typeof parsed.customLexicon === 'object' ? parsed.customLexicon : {},
      customDefinitions: parsed?.customDefinitions && typeof parsed.customDefinitions === 'object' ? parsed.customDefinitions : {},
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

export function getCardProgress(state, cardId) {
  return (
    state.progress[cardId] || {
      reps: 0,
      intervalDays: 0,
      ease: 2.5,
      lapses: 0,
      dueAt: 0,
      status: 'new', // 'new' | 'learning' | 'mastered'
      lastRating: null,
      updatedAt: 0,
    }
  );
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
  let status = 'learning';

  if (rating === 'forgot') {
    reps = 0;
    lapses += 1;
    ease = Math.max(1.3, ease - 0.2);
    intervalDays = 1;
  } else if (rating === 'fuzzy') {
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

export function previewButtonHints(prev, intradayEntry, lang = 'zh') {
  if (lang === 'en') {
    if (intradayEntry) {
      const remainingAfterKnow = intradayEntry.passesRequired - (intradayEntry.passesDone + 1);
      const passGap = intradayEntry.mode === 'forgot' ? INTRADAY_CONFIG.forgotPassGap : INTRADAY_CONFIG.fuzzyPassGap;
      const lockedDays = formatIntervalLabel(prev.intervalDays || 1, 'en');
      return {
        know:
          remainingAfterKnow <= 0
            ? `Graduated (${lockedDays} next)`
            : `Pass ${intradayEntry.passesDone + 1}/${intradayEntry.passesRequired} · In ${passGap} cards`,
        fuzzy: `Reset · In ${INTRADAY_CONFIG.fuzzyInitialGap} cards`,
        forgot: `Reset · In ${INTRADAY_CONFIG.forgotInitialGap} card`,
      };
    }
    const nextMap = previewIntervals(prev, 'en');
    return {
      know: `${nextMap.know} · Done today`,
      fuzzy: `In ${INTRADAY_CONFIG.fuzzyInitialGap} cards · Need ${INTRADAY_CONFIG.passesRequired}×`,
      forgot: `In ${INTRADAY_CONFIG.forgotInitialGap} card · Need ${INTRADAY_CONFIG.passesRequired}×`,
    };
  }
  if (intradayEntry) {
    const remainingAfterKnow = intradayEntry.passesRequired - (intradayEntry.passesDone + 1);
    const passGap = intradayEntry.mode === 'forgot' ? INTRADAY_CONFIG.forgotPassGap : INTRADAY_CONFIG.fuzzyPassGap;
    const lockedDays = formatIntervalLabel(prev.intervalDays || 1, 'zh');
    return {
      know:
        remainingAfterKnow <= 0
          ? `巩固完成 · 今日结束 (${lockedDays}复)`
          : `巩固 ${intradayEntry.passesDone + 1}/${intradayEntry.passesRequired} · 隔${passGap}词再检`,
      fuzzy: `重置进度 · 隔${INTRADAY_CONFIG.fuzzyInitialGap}词再见`,
      forgot: `重置进度 · 隔${INTRADAY_CONFIG.forgotInitialGap}词重背`,
    };
  }
  const nextMap = previewIntervals(prev, 'zh');
  return {
    know: `${nextMap.know} · 今日结束`,
    fuzzy: `隔${INTRADAY_CONFIG.fuzzyInitialGap}词再见 · 需巩固${INTRADAY_CONFIG.passesRequired}次`,
    forgot: `隔${INTRADAY_CONFIG.forgotInitialGap}词重背 · 需巩固${INTRADAY_CONFIG.passesRequired}次`,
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
      state.intraday.push({
        id: cardId,
        book,
        run,
        mode: rating,
        initialRating: rating,
        passesDone: 0,
        passesRequired: INTRADAY_CONFIG.passesRequired,
        gap: rating === 'forgot' ? INTRADAY_CONFIG.forgotInitialGap : INTRADAY_CONFIG.fuzzyInitialGap,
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
        entry.gap = entry.mode === 'forgot' ? INTRADAY_CONFIG.forgotPassGap : INTRADAY_CONFIG.fuzzyPassGap;
        entry.updatedAt = now;
        state.intraday[existingIdx] = entry;
      }
    } else if (rating === 'fuzzy') {
      entry.passesDone = 0;
      entry.gap = INTRADAY_CONFIG.fuzzyInitialGap;
      entry.updatedAt = now;
      state.intraday[existingIdx] = entry;
    } else {
      entry.passesDone = 0;
      entry.mode = 'forgot';
      entry.gap = INTRADAY_CONFIG.forgotInitialGap;
      entry.updatedAt = now;
      state.intraday[existingIdx] = entry;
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
      due.push({ card, dueAt: p.dueAt });
    }
  }

  due.sort((a, b) => a.dueAt - b.dueAt);
  const consolidating = getScopedIntradayItems(state, book, runFilter, now);
  return {
    dueCards: due.map((x) => x.card),
    newCards: fresh,
    consolidating,
    queue: [...due.map((x) => x.card), ...fresh],
  };
}

/**
 * Selects next study card with MaiMemo intraday priority:
 * 1. Intraday items whose buffer gap <= 0 (avoiding the just-graded card if alternatives exist).
 * 2. Scheduled due cards, then fresh new cards.
 * 3. If main queue is empty, pull remaining intraday consolidation cards sorted by smallest gap.
 */
export function pickNextStudyCard(cards, state, book, runFilter, lastGradedId = null, now = Date.now()) {
  const queueData = buildStudyQueue(cards, state, runFilter, now, book);
  const findById = (id) => cards.find((c) => c.id === id) || null;
  const items = queueData.consolidating;

  const ready = items
    .filter((i) => i.gap <= 0 && i.id !== lastGradedId)
    .sort((a, b) => a.updatedAt - b.updatedAt);
  if (ready.length > 0) {
    const picked = findById(ready[0].id);
    if (picked) return { card: picked, queueData, isIntraday: true };
  }

  if (queueData.queue.length > 0) {
    return { card: queueData.queue[0], queueData, isIntraday: false };
  }

  if (items.length > 0) {
    const nonSame = items.filter((i) => i.id !== lastGradedId).sort((a, b) => a.gap - b.gap || a.updatedAt - b.updatedAt);
    const chosen = nonSame[0] || items[0];
    const picked = findById(chosen.id);
    if (picked) return { card: picked, queueData, isIntraday: true };
  }

  return { card: null, queueData, isIntraday: false };
}

export function computeRunStats(cards, state, now = Date.now()) {
  const groups = { 1: [], 2: [], 3: [], all: cards };
  for (const c of cards) {
    if (groups[c.run]) groups[c.run].push(c);
  }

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

  return {
    1: summarize(groups[1]),
    2: summarize(groups[2]),
    3: summarize(groups[3]),
    all: summarize(groups.all),
  };
}

export function computeDiagnostics(allCards, state, now = Date.now()) {
  let totalLapses = 0;
  const hardCards = [];

  for (const card of allCards) {
    const p = getCardProgress(state, card.id);
    if (p.status === 'new') continue;
    totalLapses += p.lapses || 0;
    if ((p.lapses || 0) >= 1 || p.lastRating === 'fuzzy' || p.lastRating === 'forgot' || p.ease <= 2.25) {
      hardCards.push({
        card,
        prog: p,
        difficultyScore: (p.lapses || 0) * 3 + (p.lastRating === 'forgot' ? 2 : p.lastRating === 'fuzzy' ? 1 : 0) + (2.5 - p.ease) * 2,
      });
    }
  }

  hardCards.sort((a, b) => b.difficultyScore - a.difficultyScore || a.prog.ease - b.prog.ease);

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
    knowRate,
    log,
  };
}
