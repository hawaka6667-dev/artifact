import { INITIAL_DECK } from '../data/astronomy_deck.js';
import { CLAUDE_DECK } from '../data/claude_deck.js';
import {
  applyReview,
  buildStudyQueue,
  computeRunStats,
  getCardProgress,
  loadState,
  previewIntervals,
  saveState,
  todayKey,
} from './srs.js';
import { speakTerm } from './speech.js';

const BOOKS = {
  astro: {
    id: 'astro',
    name: '天文星辰词书',
    runs: {
      1: '一周目 · 88星座 & 音标',
      2: '二周目 · 恒星 ↔ 拜耳 & 星等',
      3: '三周目 · 太阳系 & 深空天体',
      all: '全库混背',
    },
  },
  claude: {
    id: 'claude',
    name: 'Claude Code 动词词书',
    runs: {
      1: '一周目 · 墨墨缺失补全',
      2: '二周目 · 思维与工程',
      3: '三周目 · 趣味与文化词',
      all: '全库混背',
    },
  },
};

const ASTRO_CARDS = INITIAL_DECK.map((c) => ({ ...c, book: 'astro' }));
const CLAUDE_CARDS = CLAUDE_DECK.map((c) => ({ ...c, book: 'claude' }));

const state = loadState();
let activeBook = state.activeBook || 'astro';
let activeView = 'study';
let activeRun = '1'; // '1' | '2' | '3' | 'all'
let starDirection = 'star-to-bayer'; // 'star-to-bayer' | 'bayer-to-star'
let currentCard = null;
let isRevealed = false;
let lastAction = null;
let sessionOverrideQueue = null;

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function allCardsAllBooks() {
  return [...ASTRO_CARDS, ...CLAUDE_CARDS, ...(state.customCards || [])];
}

function activeBookCards() {
  const custom = (state.customCards || []).filter((c) => (c.book || 'astro') === activeBook);
  return activeBook === 'claude' ? [...CLAUDE_CARDS, ...custom] : [...ASTRO_CARDS, ...custom];
}

function findCardById(id) {
  return allCardsAllBooks().find((c) => c.id === id) || null;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function switchView(viewName) {
  activeView = viewName;
  $$('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === viewName));
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${viewName}`));

  if (viewName === 'deck') {
    syncDeckFilterLabels();
    renderDeckList();
  }
  if (viewName === 'stats') renderStats();
}

function syncDeckFilterLabels() {
  const cfg = BOOKS[activeBook];
  const opts = $('#deck-filter-run').options;
  const total = activeBookCards().length;
  opts[0].textContent = `${cfg.name} · 全部 (${total})`;
  opts[1].textContent = cfg.runs[1];
  opts[2].textContent = cfg.runs[2];
  opts[3].textContent = cfg.runs[3];
}

function updateRunPills() {
  const cards = activeBookCards();
  const stats = computeRunStats(cards, state);
  const cfg = BOOKS[activeBook];

  $('#total-count-badge').textContent = String(allCardsAllBooks().length);
  $$('.book-pill').forEach((b) => b.classList.toggle('active', b.dataset.book === activeBook));

  for (const r of ['1', '2', '3', 'all']) {
    $(`#run-title-${r}`).textContent = cfg.runs[r];
  }
  $('#run-meta-1').textContent = `${stats[1].mastered + stats[1].learning}/${stats[1].total} · 待${stats[1].dueNow + stats[1].fresh}`;
  $('#run-meta-2').textContent = `${stats[2].mastered + stats[2].learning}/${stats[2].total} · 待${stats[2].dueNow + stats[2].fresh}`;
  $('#run-meta-3').textContent = `${stats[3].mastered + stats[3].learning}/${stats[3].total} · 待${stats[3].dueNow + stats[3].fresh}`;
  $('#run-meta-all').textContent = `${stats.all.mastered + stats.all.learning}/${stats.all.total}`;

  $$('.run-pill').forEach((pill) => {
    pill.classList.toggle('active', pill.dataset.run === activeRun);
  });
  $('#star-direction-wrap').classList.toggle('hidden', !(activeBook === 'astro' && activeRun === '2'));
}

function refreshQueueAndCard(keepCurrent = false) {
  updateRunPills();
  const cards = activeBookCards();
  const { dueCards, newCards, queue } = buildStudyQueue(cards, state, activeRun);
  const log = state.dailyLogs[todayKey()] || { reviewed: 0 };

  $('#today-reviewed').textContent = String(log.reviewed);
  $('#today-goal').textContent = String(state.dailyGoal);
  $('#queue-due-count').textContent = String(dueCards.length);
  $('#queue-new-count').textContent = String(newCards.length);

  if (sessionOverrideQueue && sessionOverrideQueue.length > 0) {
    if (!keepCurrent || !currentCard) currentCard = sessionOverrideQueue[0];
  } else {
    sessionOverrideQueue = null;
    if (!keepCurrent || !currentCard || !queue.some((c) => c.id === currentCard.id)) {
      currentCard = queue[0] || null;
    }
  }

  renderCurrentCard();
}

function renderCardDetails(card) {
  const grid = $('#card-detail-grid');
  grid.innerHTML = '';

  if (card.kind === 'constellation') {
    const items = [
      { label: '拉丁属格 (Genitive) + 音标', val: `${card.genitive}  ${card.genitiveIpa}` },
      { label: 'IAU 三字母缩写', val: card.abbr },
      { label: '本座代表亮星 (点击直达)', val: card.stars?.length ? '' : '暂无收录亮星' },
    ];
    for (const item of items) {
      const box = document.createElement('div');
      box.className = 'detail-item';
      box.innerHTML = `<div class="detail-label">${escapeHtml(item.label)}</div>`;
      if (item.label.includes('代表亮星') && card.stars?.length) {
        const chips = document.createElement('div');
        chips.className = 'link-chips';
        for (const st of card.stars) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'link-chip';
          btn.textContent = `${st.bayerShort} ${st.word} (${st.mag})`;
          btn.addEventListener('click', () => inspectCardById(st.id));
          chips.appendChild(btn);
        }
        box.appendChild(chips);
      } else {
        const valDiv = document.createElement('div');
        valDiv.className = 'detail-val';
        valDiv.textContent = item.val;
        box.appendChild(valDiv);
      }
      grid.appendChild(box);
    }
  } else if (card.kind === 'star') {
    const box1 = document.createElement('div');
    box1.className = 'detail-item';
    box1.innerHTML = `<div class="detail-label">拜耳命名法 (Bayer)</div><div class="detail-val">${escapeHtml(card.bayerShort)} · ${escapeHtml(card.bayerFull)}</div>`;

    const box2 = document.createElement('div');
    box2.className = 'detail-item';
    box2.innerHTML = `<div class="detail-label">所属星座 (点击跳转)</div>`;
    const chipWrap = document.createElement('div');
    chipWrap.className = 'link-chips';
    const cBtn = document.createElement('button');
    cBtn.type = 'button';
    cBtn.className = 'link-chip';
    cBtn.textContent = `${card.constellationZh} ${card.constellation} (${card.abbr})`;
    cBtn.addEventListener('click', () => inspectCardById(`const:${card.constellation}`));
    chipWrap.appendChild(cBtn);
    box2.appendChild(chipWrap);

    const box3 = document.createElement('div');
    box3.className = 'detail-item';
    box3.innerHTML = `<div class="detail-label">视星等 (Apparent Mag) · 类别</div><div class="detail-val">mag ${escapeHtml(card.mag)} · ${escapeHtml(card.category)}</div>`;

    grid.append(box1, box2, box3);
  } else if (card.kind === 'claude-verb') {
    const box1 = document.createElement('div');
    box1.className = 'detail-item';
    box1.innerHTML = `<div class="detail-label">Claude 终端状态 (-ing)</div><div class="detail-val">${escapeHtml(card.spinnerForm)}…</div>`;

    const box2 = document.createElement('div');
    box2.className = 'detail-item';
    box2.innerHTML = `<div class="detail-label">主题分类 · 墨墨状态</div><div class="detail-val">${escapeHtml(card.category)} · ${card.maimemoSupported ? '墨墨已收录' : '墨墨未收录 (已补全)'}</div>`;

    const box3 = document.createElement('div');
    box3.className = 'detail-item';
    box3.innerHTML = `<div class="detail-label">语境 / 词源提示</div><div class="detail-val">${escapeHtml(card.note || '—')}</div>`;

    grid.append(box1, box2, box3);
  } else {
    const box1 = document.createElement('div');
    box1.className = 'detail-item';
    box1.innerHTML = `<div class="detail-label">编号 / 分类</div><div class="detail-val">${escapeHtml(card.catalogType || card.group || 'Custom')}</div>`;
    const box2 = document.createElement('div');
    box2.className = 'detail-item';
    box2.innerHTML = `<div class="detail-label">所属天区 / 星座</div><div class="detail-val">${escapeHtml(card.host || 'General')}</div>`;
    const box3 = document.createElement('div');
    box3.className = 'detail-item';
    box3.innerHTML = `<div class="detail-label">视星等 (Apparent Mag)</div><div class="detail-val">${escapeHtml(card.mag || '—')}</div>`;
    grid.append(box1, box2, box3);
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
  const prog = getCardProgress(state, card.id);
  const showIpaFront = $('#toggle-ipa-front').checked;
  const reverseStarMode = card.kind === 'star' && activeBook === 'astro' && activeRun === '2' && starDirection === 'bayer-to-star';

  // Badges
  let runLabel = '';
  if (card.kind === 'constellation') runLabel = '一周目 · 88星座';
  else if (card.kind === 'star') runLabel = `二周目 · ${card.category === 'Navigational' ? '航海星' : '知名亮星'}`;
  else if (card.kind === 'claude-verb') runLabel = `Claude 词书 · ${card.category}`;
  else runLabel = `三周目 · ${card.group || '天体'}`;
  $('#card-badge').textContent = runLabel;

  const magBadge = $('#card-mag-badge');
  if (card.kind === 'claude-verb' && !card.maimemoSupported) {
    magBadge.textContent = '墨墨缺失补全';
    magBadge.classList.remove('hidden');
  } else if (card.mag && card.mag !== '—') {
    magBadge.textContent = `mag ${card.mag}`;
    magBadge.classList.remove('hidden');
  } else {
    magBadge.classList.add('hidden');
  }

  $('#card-status-badge').textContent =
    prog.status === 'new' ? '新词' : prog.status === 'mastered' ? '已掌握' : `复习中 (${prog.reps}次)`;

  // Front prompt
  if (reverseStarMode) {
    $('#card-prompt').textContent = `${card.bayerShort} · ${card.bayerFull}`;
    $('#card-subprompt').textContent = `所属: ${card.constellationZh} (${card.constellation}) · mag ${card.mag}`;
    $('#card-subprompt').classList.remove('hidden');
  } else {
    $('#card-prompt').textContent = card.word;
    if (card.kind === 'star') {
      $('#card-subprompt').textContent = `${card.bayerShort} (${card.constellation})`;
      $('#card-subprompt').classList.remove('hidden');
    } else if (card.kind === 'constellation') {
      $('#card-subprompt').textContent = `gen. ${card.genitive} · ${card.abbr}`;
      $('#card-subprompt').classList.remove('hidden');
    } else if (card.kind === 'claude-verb') {
      $('#card-subprompt').textContent = `Terminal: ${card.spinnerForm}…`;
      $('#card-subprompt').classList.remove('hidden');
    } else {
      $('#card-subprompt').classList.add('hidden');
    }
  }

  // IPA visibility
  const ipaPanel = $('#ipa-panel');
  const shouldShowIpa = (showIpaFront && !reverseStarMode) || isRevealed;
  ipaPanel.classList.toggle('hidden', !shouldShowIpa);
  $('#card-ipa').textContent = card.ipa || '—';
  $('#card-respell').textContent = card.respell ? `(${card.respell})` : '';

  // Back
  $('#card-back').classList.toggle('hidden', !isRevealed);
  if (reverseStarMode) {
    $('#card-zh').textContent = `${card.word} · ${card.zh}`;
    $('#card-extra-en').textContent = `${card.ipa} (${card.respell})`;
  } else {
    $('#card-zh').textContent = card.zh;
    $('#card-extra-en').textContent =
      card.kind === 'constellation'
        ? `${card.meaning} · Abbr: ${card.abbr}`
        : card.kind === 'star'
        ? `${card.bayerFull} · mag ${card.mag}`
        : card.kind === 'claude-verb'
        ? `${card.spinnerForm}… · ${card.category}`
        : `${card.catalogType || ''} · ${card.host || ''}`;
  }

  renderCardDetails(card);
  $('#card-note-input').value = state.notes[card.id] || '';

  $('#btn-reveal').classList.toggle('hidden', isRevealed);
  $('#grade-buttons').classList.toggle('hidden', !isRevealed);
  if (isRevealed) {
    const prev = getCardProgress(state, card.id);
    const nextMap = previewIntervals(prev);
    $('#next-forgot').textContent = nextMap.forgot;
    $('#next-fuzzy').textContent = nextMap.fuzzy;
    $('#next-know').textContent = nextMap.know;
    $('#next-master').textContent = nextMap.master;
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
  isRevealed = true;
  renderCurrentCard();
  if ($('#toggle-autoplay').checked) {
    speakTerm(target.word, target.respell, state.usePhoneticHintSpeech);
  }
}

function revealCard() {
  if (!currentCard || isRevealed) return;
  isRevealed = true;
  renderCurrentCard();
  if ($('#toggle-autoplay').checked) {
    speakTerm(currentCard.word, currentCard.respell, state.usePhoneticHintSpeech);
  }
}

function gradeCurrentCard(rating) {
  if (!currentCard) return;
  const reviewedId = currentCard.id;
  const { prev } = applyReview(state, reviewedId, rating);
  lastAction = { cardId: reviewedId, prevProgress: prev };
  $('#btn-undo').disabled = false;

  if (sessionOverrideQueue) {
    sessionOverrideQueue = sessionOverrideQueue.filter((c) => c.id !== reviewedId);
    if (rating === 'forgot') sessionOverrideQueue.push(currentCard);
  }

  isRevealed = false;
  currentCard = null;
  refreshQueueAndCard(false);

  if (currentCard && $('#toggle-autoplay').checked && !(activeBook === 'astro' && activeRun === '2' && starDirection === 'bayer-to-star')) {
    speakTerm(currentCard.word, currentCard.respell, state.usePhoneticHintSpeech);
  }
}

function undoLastGrade() {
  if (!lastAction) return;
  const { cardId, prevProgress } = lastAction;
  if (prevProgress.status === 'new' && prevProgress.reps === 0 && prevProgress.lapses === 0) {
    delete state.progress[cardId];
  } else {
    state.progress[cardId] = prevProgress;
  }
  saveState(state);
  lastAction = null;
  $('#btn-undo').disabled = true;
  currentCard = findCardById(cardId);
  isRevealed = false;
  refreshQueueAndCard(true);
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
    const hay = [
      c.word,
      c.ipa,
      c.zh,
      c.genitive,
      c.abbr,
      c.bayerShort,
      c.bayerFull,
      c.constellation,
      c.catalogType,
      c.spinnerForm,
      c.category,
      c.note,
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
    const prog = getCardProgress(state, card.id);
    const row = document.createElement('div');
    row.className = 'deck-row';

    let subText = '';
    if (card.kind === 'constellation') {
      subText = `${card.zh} · gen. ${card.genitive} (${card.abbr}) · ${card.stars?.length || 0}颗亮星`;
    } else if (card.kind === 'star') {
      subText = `${card.zh} · ${card.bayerShort} (${card.bayerFull}) · mag ${card.mag}`;
    } else if (card.kind === 'claude-verb') {
      subText = `${card.zh} · ${card.spinnerForm}… · ${card.category}${card.maimemoSupported ? '' : ' · 墨墨缺失补全'}`;
    } else {
      subText = `${card.zh} · ${card.catalogType || ''} · mag ${card.mag || '—'}`;
    }

    const runBadge = card.run === 1 ? '一周目' : card.run === 2 ? '二周目' : '三周目';

    row.innerHTML = `
      <div class="deck-row-main">
        <div class="deck-row-title">
          <strong>${escapeHtml(card.word)}</strong>
          <span class="ipa-text">${escapeHtml(card.ipa || '')}</span>
          <span class="badge">${runBadge}</span>
          <span class="badge badge-muted">${prog.status === 'new' ? '未学' : prog.status === 'mastered' ? '已掌握' : '学习中'}</span>
        </div>
        <div class="deck-row-sub">${escapeHtml(subText)}</div>
      </div>
      <div class="deck-row-actions">
        <button class="speak-btn" type="button" data-action="speak">🔊</button>
        <button class="ghost-btn" type="button" data-action="study">背诵</button>
      </div>
    `;

    row.querySelector('[data-action="speak"]').addEventListener('click', () => {
      speakTerm(card.word, card.respell, state.usePhoneticHintSpeech);
    });
    row.querySelector('[data-action="study"]').addEventListener('click', () => {
      inspectCardById(card.id);
    });
    frag.appendChild(row);
  }

  if (!list.length) {
    container.innerHTML = '<div class="empty-queue"><p>没有匹配的词条。</p></div>';
  } else {
    container.appendChild(frag);
  }
}

function renderStats() {
  const bookCards = activeBookCards();
  const stats = computeRunStats(bookCards, state);
  const allStats = computeRunStats(allCardsAllBooks(), state);
  const cfg = BOOKS[activeBook];
  const log = state.dailyLogs[todayKey()] || { reviewed: 0 };

  $('#stats-summary').innerHTML = `
    <div class="stat-card"><div class="stat-num">${log.reviewed}</div><div class="stat-lbl">今日已背诵</div></div>
    <div class="stat-card"><div class="stat-num">${stats.all.learning + stats.all.mastered}/${stats.all.total}</div><div class="stat-lbl">${escapeHtml(cfg.name)} 已激活</div></div>
    <div class="stat-card"><div class="stat-num">${allStats.all.mastered}/${allStats.all.total}</div><div class="stat-lbl">全站总牢记 (间隔 ≥14天)</div></div>
    <div class="stat-card"><div class="stat-num">${stats.all.dueNow}</div><div class="stat-lbl">当前词书到期复习</div></div>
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
          <span>${s.mastered + s.learning}/${s.total} (${s.pctDone}% · 牢记 ${s.mastered})</span>
        </div>
        <div class="prog-track"><div class="prog-fill" style="width:${s.pctDone}%"></div></div>
      </div>`
    )
    .join('');

  $('#daily-goal-select').value = String(state.dailyGoal);
  renderRetentionSvg();
}

function renderRetentionSvg() {
  const svg = $('#retention-svg');
  svg.innerHTML = `
    <line x1="45" y1="20" x2="45" y2="170" stroke="#334155" stroke-width="1.5" />
    <line x1="45" y1="170" x2="615" y2="170" stroke="#334155" stroke-width="1.5" />
    <text x="14" y="28" fill="#93a4bd" font-size="11">100%</text>
    <text x="20" y="100" fill="#93a4bd" font-size="11">50%</text>
    <text x="24" y="172" fill="#93a4bd" font-size="11">0%</text>
    <text x="50" y="188" fill="#93a4bd" font-size="11">D0</text>
    <text x="150" y="188" fill="#93a4bd" font-size="11">D1</text>
    <text x="280" y="188" fill="#93a4bd" font-size="11">D3</text>
    <text x="420" y="188" fill="#93a4bd" font-size="11">D7</text>
    <text x="560" y="188" fill="#93a4bd" font-size="11">D14+</text>
    <path d="M45,25 Q120,130 260,152 T605,164" fill="none" stroke="#f43f5e" stroke-width="2" stroke-dasharray="5 5" />
    <path d="M45,25 Q95,70 155,82 L155,28 Q215,58 285,68 L285,26 Q350,46 425,52 L425,24 Q515,35 605,38" fill="none" stroke="#10b981" stroke-width="3" />
    <text x="430" y="150" fill="#fda4af" font-size="11">无复习遗忘曲线</text>
    <text x="395" y="18" fill="#10b981" font-size="11">AstroMemo 抗遗忘巩固</text>
  `;
}

function handleImportText() {
  const raw = $('#import-textarea').value.trim();
  const feedback = $('#import-feedback');
  if (!raw) {
    feedback.textContent = '请先粘贴词表内容。';
    return;
  }

  const existingWords = new Set(activeBookCards().map((c) => c.word.toLowerCase()));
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
      run: 3,
      kind: 'object',
      word,
      ipa: '—',
      respell: '',
      catalogType: 'Custom Import',
      host: BOOKS[activeBook].name,
      mag: '—',
      zh: parts[1]?.trim() || '自定义词条',
      group: 'Custom',
      order: allCardsAllBooks().length + added.length + 1,
    });
  }

  state.customCards = [...(state.customCards || []), ...added];
  saveState(state);
  feedback.textContent = `已导入 ${added.length} 条新词条到「${BOOKS[activeBook].name}」（自动去重）。`;
  updateRunPills();
}

function bindEvents() {
  $$('.nav-btn').forEach((btn) =>
    btn.addEventListener('click', () => switchView(btn.dataset.view))
  );

  $$('.book-pill').forEach((pill) =>
    pill.addEventListener('click', () => {
      activeBook = pill.dataset.book;
      state.activeBook = activeBook;
      saveState(state);
      activeRun = '1';
      sessionOverrideQueue = null;
      isRevealed = false;
      currentCard = null;
      refreshQueueAndCard(false);
      if (activeView === 'deck') {
        syncDeckFilterLabels();
        renderDeckList();
      }
      if (activeView === 'stats') renderStats();
    })
  );

  $$('.run-pill').forEach((pill) =>
    pill.addEventListener('click', () => {
      activeRun = pill.dataset.run;
      sessionOverrideQueue = null;
      isRevealed = false;
      currentCard = null;
      refreshQueueAndCard(false);
    })
  );

  $$('#star-direction-wrap .seg-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      starDirection = btn.dataset.dir;
      $$('#star-direction-wrap .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      isRevealed = false;
      renderCurrentCard();
    })
  );

  $('#toggle-ipa-front').addEventListener('change', renderCurrentCard);
  $('#toggle-autoplay').addEventListener('change', (e) => {
    state.autoPlayAudio = e.target.checked;
    saveState(state);
  });

  $('#btn-speak').addEventListener('click', () => {
    if (currentCard) speakTerm(currentCard.word, currentCard.respell, state.usePhoneticHintSpeech);
  });
  $('#btn-reveal').addEventListener('click', revealCard);
  $('#btn-undo').addEventListener('click', undoLastGrade);
  $$('.grade-btn').forEach((btn) =>
    btn.addEventListener('click', () => gradeCurrentCard(btn.dataset.grade))
  );

  $('#btn-study-again').addEventListener('click', () => {
    const cards = activeBookCards();
    sessionOverrideQueue = activeRun === 'all' ? [...cards] : cards.filter((c) => c.run === Number(activeRun));
    isRevealed = false;
    currentCard = null;
    refreshQueueAndCard(false);
  });

  $('#card-note-input').addEventListener('input', (e) => {
    if (!currentCard) return;
    state.notes[currentCard.id] = e.target.value;
    saveState(state);
  });

  $('#deck-search').addEventListener('input', renderDeckList);
  $('#deck-filter-run').addEventListener('change', renderDeckList);
  $('#deck-filter-status').addEventListener('change', renderDeckList);

  $('#daily-goal-select').addEventListener('change', (e) => {
    state.dailyGoal = Number(e.target.value);
    saveState(state);
    refreshQueueAndCard(true);
  });

  $('#btn-import-paste').addEventListener('click', handleImportText);
  $('#btn-export-json').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `astromemo-backup-${todayKey()}.json`;
    a.click();
  });
  $('#input-import-json').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const parsed = JSON.parse(await file.text());
    Object.assign(state, parsed);
    saveState(state);
    refreshQueueAndCard(false);
    renderStats();
  });
  $('#btn-reset-progress').addEventListener('click', () => {
    state.progress = {};
    state.dailyLogs = {};
    saveState(state);
    refreshQueueAndCard(false);
    renderStats();
  });

  window.addEventListener('keydown', (e) => {
    if (activeView !== 'study') return;
    const tag = document.activeElement?.tagName;
    if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;

    if (e.code === 'Space') {
      e.preventDefault();
      if (!isRevealed) revealCard();
    } else if (e.key === 'r' || e.key === 'R') {
      if (currentCard) speakTerm(currentCard.word, currentCard.respell, state.usePhoneticHintSpeech);
    } else if (e.key === 'z' || e.key === 'Z') {
      undoLastGrade();
    } else if (isRevealed) {
      if (e.key === '1') gradeCurrentCard('forgot');
      else if (e.key === '2') gradeCurrentCard('fuzzy');
      else if (e.key === '3') gradeCurrentCard('know');
      else if (e.key === '4') gradeCurrentCard('master');
    }
  });
}

function init() {
  $('#toggle-autoplay').checked = state.autoPlayAudio;
  bindEvents();
  syncDeckFilterLabels();
  refreshQueueAndCard(false);
}

init();
