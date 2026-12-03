/**
 * MaiMemo-inspired Spaced Repetition System (SRS) & persistence store.
 * Grades: 'forgot' (1), 'fuzzy' (2), 'know' (3), 'master' (4).
 */

const STORAGE_KEY = 'astro_memo_state_v1';

export function todayKey(ts = Date.now()) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDefaultState() {
  return {
    version: 1,
    dailyGoal: 30,
    autoPlayAudio: true,
    usePhoneticHintSpeech: true,
    progress: {}, // cardId -> { reps, intervalDays, ease, lapses, dueAt, status, lastRating, updatedAt }
    notes: {},    // cardId -> custom user mnemonic note
    customCards: [], // user-imported extra cards
    dailyLogs: {}, // YYYY-MM-DD -> { reviewed, newLearned, forgot, fuzzy, know }
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    return { ...createDefaultState(), ...parsed };
  } catch {
    return createDefaultState();
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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

/**
 * Compute next interval (in days, fractional for intraday steps) and updated SRS fields.
 */
export function computeNextProgress(prev, rating, now = Date.now()) {
  const DAY_MS = 86400_000;
  let { reps, intervalDays, ease, lapses } = prev;
  let status = 'learning';

  if (rating === 'forgot') {
    reps = 0;
    lapses += 1;
    ease = Math.max(1.3, ease - 0.2);
    intervalDays = 10 / 1440; // ~10 minutes in session / intraday
  } else if (rating === 'fuzzy') {
    ease = Math.max(1.3, ease - 0.08);
    if (reps === 0) {
      intervalDays = 0.5; // 12 hours
      reps = 1;
    } else {
      intervalDays = Math.max(1, Math.round(intervalDays * 1.2 * 10) / 10);
      reps += 1;
    }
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
  } else if (rating === 'master') {
    reps = Math.max(reps + 1, 4);
    intervalDays = 30;
    ease = Math.min(2.8, ease + 0.1);
    status = 'mastered';
  }

  return {
    reps,
    intervalDays,
    ease,
    lapses,
    dueAt: now + intervalDays * DAY_MS,
    status,
    lastRating: rating,
    updatedAt: now,
  };
}

export function formatIntervalLabel(days) {
  if (days < 1 / 24) {
    return `${Math.max(1, Math.round(days * 1440))}分钟后`;
  }
  if (days < 1) {
    return `${Math.round(days * 24)}小时后`;
  }
  const rounded = Math.round(days);
  return `${rounded}天后`;
}

export function previewIntervals(prev) {
  return {
    forgot: formatIntervalLabel(computeNextProgress(prev, 'forgot').intervalDays),
    fuzzy: formatIntervalLabel(computeNextProgress(prev, 'fuzzy').intervalDays),
    know: formatIntervalLabel(computeNextProgress(prev, 'know').intervalDays),
    master: '斩 (30天后)',
  };
}

export function applyReview(state, cardId, rating, now = Date.now()) {
  const prev = getCardProgress(state, cardId);
  const wasNew = prev.status === 'new';
  const next = computeNextProgress(prev, rating, now);

  state.progress[cardId] = next;

  const key = todayKey(now);
  const log = state.dailyLogs[key] || { reviewed: 0, newLearned: 0, forgot: 0, fuzzy: 0, know: 0 };
  log.reviewed += 1;
  if (wasNew) log.newLearned += 1;
  if (rating === 'forgot') log.forgot += 1;
  else if (rating === 'fuzzy') log.fuzzy += 1;
  else log.know += 1;
  state.dailyLogs[key] = log;

  saveState(state);
  return { prev, next };
}

export function buildStudyQueue(cards, state, runFilter, now = Date.now()) {
  const scoped = runFilter === 'all' ? cards : cards.filter((c) => c.run === Number(runFilter));
  const due = [];
  const fresh = [];

  for (const card of scoped) {
    const p = getCardProgress(state, card.id);
    if (p.status === 'new') {
      fresh.push(card);
    } else if (p.dueAt <= now) {
      due.push({ card, dueAt: p.dueAt });
    }
  }

  due.sort((a, b) => a.dueAt - b.dueAt);
  return {
    dueCards: due.map((x) => x.card),
    newCards: fresh,
    queue: [...due.map((x) => x.card), ...fresh],
  };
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
