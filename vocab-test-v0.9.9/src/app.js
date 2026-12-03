import { INITIAL_DECK } from '../data/astronomy_deck.js';
import { CLAUDE_DECK } from '../data/claude_deck.js';
import { LEXICON } from '../data/lexicon_enriched.js';
import { APP_VERSION } from './version.js';
import {
  applyReview,
  buildStudyQueue,
  computeRunStats,
  createDefaultState,
  getCardProgress,
  loadState,
  previewIntervals,
  restoreReviewSnapshot,
  saveState,
  todayKey,
} from './srs.js';
import { describeActiveUkVoice, getAudioSequence, speakSentence, speakTerm, stopAllAudio } from './speech.js';

const BOOKS = {
  astro: {
    id: 'astro',
    name: '天文星辰',
    runs: {
      1: '一周目 · 88星座',
      2: '二周目 · 恒星拜耳',
      3: '三周目 · 其他天体',
      all: '全库',
    },
  },
  claude: {
    id: 'claude',
    name: 'Claude 补充词',
    runs: {
      1: '一周目 · 烹饪科幻',
      2: '二周目 · 动作工程',
      3: '三周目 · 幽默俚语',
      all: '全部',
    },
  },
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
const CLAUDE_CARDS = CLAUDE_DECK.map((c) => ({ ...c, book: 'claude' }));

const state = loadState();
let activeBook = state.activeBook || 'astro';
let activeView = 'study';
let activeRun = '1';
let starDirection = 'star-to-bayer';
let currentCard = null;
let stage = 'recall'; // 'recall' (confirm Space) | 'detail' (grade 1/2/3/4)
let lastAction = null;
let autoExampleTimer = null;
let pendingAudioUnlock = false;
let sessionOverrideQueue = null;
let intradayQueue = [];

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

function getLex(card) {
  return LEXICON[card.word] || {};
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

function getAllExamples(card) {
  const lex = getLex(card);
  const realExamples = Array.isArray(lex.examples) ? lex.examples : [];
  if (realExamples.length >= 2) return realExamples;
  return [...realExamples, ...buildContextFallbackExamples(card)];
}

function switchView(viewName) {
  activeView = viewName;
  $$('.nav-btn[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === viewName));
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
  $('#book-select').value = activeBook;

  const runOpts = $('#run-select').options;
  runOpts[0].textContent = `${cfg.runs[1]} (${stats[1].mastered + stats[1].learning}/${stats[1].total})`;
  runOpts[1].textContent = `${cfg.runs[2]} (${stats[2].mastered + stats[2].learning}/${stats[2].total})`;
  runOpts[2].textContent = `${cfg.runs[3]} (${stats[3].mastered + stats[3].learning}/${stats[3].total})`;
  runOpts[3].textContent = `${cfg.runs.all} (${stats.all.mastered + stats.all.learning}/${stats.all.total})`;
  $('#run-select').value = activeRun;

  $('#star-direction-wrap').classList.toggle('hidden', !(activeBook === 'astro' && activeRun === '2'));
}

function pickFromIntradayQueue(allowPositiveCountdown = false) {
  const scoped = intradayQueue.filter(
    (item) => item.book === activeBook && (activeRun === 'all' || item.run === Number(activeRun))
  );
  if (!scoped.length) return null;
  const ready = scoped.filter((item) => item.countdown <= 0);
  const picked = ready.length
    ? ready[0]
    : allowPositiveCountdown
    ? [...scoped].sort((a, b) => a.countdown - b.countdown)[0]
    : null;
  if (!picked) return null;
  intradayQueue = intradayQueue.filter((item) => item !== picked);
  return findCardById(picked.id);
}

function refreshQueueAndCard(keepCurrent = false) {
  updateRunPills();
  const cards = activeBookCards();
  const { dueCards, newCards, queue } = buildStudyQueue(cards, state, activeRun);
  const log = state.dailyLogs[todayKey()] || { reviewed: 0 };

  const intradayCount = intradayQueue.filter(
    (item) => item.book === activeBook && (activeRun === 'all' || item.run === Number(activeRun))
  ).length;
  $('#today-reviewed').textContent = String(log.reviewed);
  $('#today-goal').textContent = String(state.dailyGoal);
  $('#queue-due-count').textContent = String(dueCards.length + intradayCount);
  $('#queue-new-count').textContent = String(newCards.length);

  if (sessionOverrideQueue && sessionOverrideQueue.length > 0) {
    if (!keepCurrent || !currentCard) currentCard = sessionOverrideQueue[0];
  } else {
    sessionOverrideQueue = null;
    if (!keepCurrent || !currentCard) {
      const readyIntraday = pickFromIntradayQueue(false);
      if (readyIntraday) {
        currentCard = readyIntraday;
      } else if (queue.length > 0) {
        currentCard = queue[0];
      } else {
        currentCard = pickFromIntradayQueue(true);
      }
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

function renderStage2Full(card) {
  const lex = getLex(card);

  // 1. Single Unified ZH-EN Bilingual Definition (replaces redundant zh + separate 词典详释 split)
  const metaSub =
    card.kind === 'constellation'
      ? `${card.zh} · ${card.meaning} · gen. ${card.genitive} · ${card.abbr}`
      : card.kind === 'star'
      ? `${card.zh} · ${card.bayerShort} (${card.bayerFull}) · ${card.constellation} · mag ${card.mag}`
      : card.kind === 'object'
      ? `${card.zh} · ${card.catalogType || ''} · ${card.host || ''}`
      : '';

  const rows = buildUnifiedMeaningRows(card, lex);
  const sensesHtml = rows
    .map(
      (r) => `
      <div class="sense-line">
        ${r.pos ? `<span class="sense-pos">${escapeHtml(r.pos)}</span>` : ''}
        <span class="sense-pair">
          ${r.zh ? `<span class="sense-zh">${escapeHtml(r.zh)}</span>` : ''}
          ${r.en ? `<span class="sense-en">${escapeHtml(r.en)}</span>` : ''}
        </span>
      </div>`
    )
    .join('');

  $('#core-meaning').innerHTML = `
    <div class="core-head-row">
      <span class="core-kicker">双解释义 · Bilingual${lex.star ? ` · Collins ★×${escapeHtml(lex.star)}` : ''}</span>
      ${metaSub ? `<span class="core-meta-sub">${escapeHtml(metaSub)}</span>` : ''}
    </div>
    <div class="core-ec-list">${sensesHtml}</div>
  `;

  // 2. Full Bilingual Examples in Single Reading Column (source badge on EN line only when showExSource is enabled)
  const examples = getAllExamples(card);
  const exWrap = $('#stage2-examples-wrap');
  exWrap.innerHTML = `
    <div class="section-heading">
      <span>双语例句 (${examples.length})</span>
      <span class="ex-head-tools">
        <button type="button" class="mini-tool-btn" data-speak-ex1="1" title="朗读第一条例句 (S)">🔊 读例句 <kbd>S</kbd></button>
      </span>
    </div>
  `;
  const exList = document.createElement('div');
  exList.className = 'examples-list';
  examples.forEach((ex, idx) => {
    const item = document.createElement('div');
    item.className = 'example-card';
    item.dataset.exIdx = String(idx);
    const srcLabel = state.showExSource ? cleanDisplaySource(ex.source) : '';
    const inlineSrc = srcLabel ? ` <span class="example-src-inline">${escapeHtml(srcLabel)}</span>` : '';
    item.innerHTML = `
      <div class="example-top">
        <div class="example-en">${escapeHtml(ex.en)}${inlineSrc}</div>
        <button type="button" class="sent-speak-btn" title="英音朗读例句">🔊</button>
      </div>
      ${ex.zh ? `<div class="example-zh">${highlightChinese(ex.zh, card, lex)}</div>` : ''}
    `;
    item.querySelector('.sent-speak-btn').addEventListener('click', () => playExampleRow(item, ex.en, ex.source));
    exList.appendChild(item);
  });
  exWrap.appendChild(exList);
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
      metaCards.push(`
        <div class="detail-item detail-item-wide">
          <div class="detail-label">词源 (${escapeHtml(et.source)})</div>
          <div class="detail-val">${escapeHtml(et.text)}</div>
        </div>
      `);
    }
  }
  if (lex.rel?.length) {
    metaCards.push(`
      <div class="detail-item">
        <div class="detail-label">同根词族</div>
        <div class="detail-val">${lex.rel.map((r) => `<strong>${escapeHtml(r.word)}</strong> (${escapeHtml(r.pos)} ${escapeHtml(r.tran)})`).join(' · ')}</div>
      </div>
    `);
  }
  if (lex.phrases?.length) {
    metaCards.push(`
      <div class="detail-item">
        <div class="detail-label">常用搭配</div>
        <div class="detail-val">${lex.phrases.map((p) => `<strong>${escapeHtml(p.phrase)}</strong> — ${escapeHtml(p.tran)}`).join(' · ')}</div>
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
  const lex = getLex(card);
  const prog = getCardProgress(state, card.id);
  const showIpaFront = Boolean(state.showIpaFront);
  const reverseStarMode = card.kind === 'star' && activeBook === 'astro' && activeRun === '2' && starDirection === 'bayer-to-star';

  const tags = [];
  if (card.kind === 'constellation') tags.push(`<span class="badge">星座</span>`);
  else if (card.kind === 'star') tags.push(`<span class="badge">恒星</span>`);
  else if (card.kind === 'claude-verb') tags.push(`<span class="badge">Claude 词汇</span>`);
  else tags.push(`<span class="badge">${escapeHtml(card.group || '天体')}</span>`);

  if (stage === 'detail') {
    if (lex.star) tags.push(`<span class="badge badge-amber">柯林斯 ★×${escapeHtml(lex.star)}</span>`);
    for (const exTag of (lex.exams || []).slice(0, 4)) {
      tags.push(`<span class="badge badge-sky">${escapeHtml(exTag)}</span>`);
    }
  }
  $('#card-tags').innerHTML = state.showCardTags ? tags.join('') : '';
  $('#card-tags').classList.toggle('hidden', !state.showCardTags);

  const memPct = prog.status === 'mastered' ? 100 : prog.status === 'new' ? 0 : Math.min(95, Math.round(prog.reps * 22 + 15));
  $('#card-status-text').textContent = prog.status === 'new' ? '新词' : prog.status === 'mastered' ? '已牢记' : `记忆度 ${memPct}%`;
  $('#card-mem-fill').style.width = `${memPct}%`;

  if (reverseStarMode) {
    $('#card-prompt').textContent = `${card.bayerShort} · ${card.bayerFull}`;
    $('#card-subprompt').textContent =
      stage === 'detail'
        ? `${card.word} · ${card.zh}`
        : `所属星座: ${card.constellation} (${card.constellationZh})`;
    $('#card-subprompt').classList.remove('hidden');
  } else {
    $('#card-prompt').textContent = card.word;
    if (stage === 'detail' && card.kind === 'star') {
      $('#card-subprompt').textContent = `${card.bayerShort} · mag ${card.mag}`;
      $('#card-subprompt').classList.remove('hidden');
    } else if (stage === 'detail' && card.kind === 'constellation') {
      $('#card-subprompt').textContent = `gen. ${card.genitive} · ${card.abbr}`;
      $('#card-subprompt').classList.remove('hidden');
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
    const examples = getAllExamples(card);
    const wordRegex = buildTargetRegex(card.word);

    exBox.innerHTML = `
      <div class="stage1-ex-head">
        <span>语境回想 (${examples.length} 条 · 确认后揭示释义与对照)</span>
        <span class="ex-head-tools">
          <button type="button" class="mini-tool-btn" data-speak-ex1="1" title="朗读第一条例句 (S)">🔊 读例句 <kbd>S</kbd></button>
        </span>
      </div>
      <div class="stage1-ex-grid"></div>
    `;
    const grid = exBox.querySelector('.stage1-ex-grid');

    examples.forEach((ex, idx) => {
      const rawSentence = ex.en || '';
      const displayHtml = reverseStarMode
        ? escapeHtml(rawSentence).replace(wordRegex, '<mark>______</mark>')
        : escapeHtml(rawSentence);
      const speakable = reverseStarMode ? rawSentence.replace(wordRegex, 'blank') : rawSentence;

      const srcLabel = state.showExSource ? cleanDisplaySource(ex.source) : '';
      const row = document.createElement('div');
      row.className = 'stage1-ex-row';
      row.dataset.exIdx = String(idx);
      row.innerHTML = `
        <div class="stage1-ex-body">${displayHtml}${srcLabel ? `<span class="stage1-src-inline">${escapeHtml(srcLabel)}</span>` : ''}</div>
        <button type="button" class="sent-speak-btn" title="英音朗读例句">🔊</button>
      `;
      row.querySelector('.sent-speak-btn').addEventListener('click', () => playExampleRow(row, speakable, ex.source));
      grid.appendChild(row);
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

  $('#stage1-actions').classList.toggle('hidden', stage !== 'recall');
  $('#stage2-actions').classList.toggle('hidden', stage !== 'detail');

  if (stage === 'detail') {
    const nextMap = previewIntervals(prog);
    const isNew = prog.status === 'new';
    $('#know-btn-label').innerHTML = `认识 <kbd>1</kbd>`;
    $('#fuzzy-btn-label').innerHTML = `${isNew ? '不确定' : '模糊'} <kbd>2</kbd>`;
    $('#forgot-btn-label').innerHTML = `${isNew ? '不认识' : '忘记'} <kbd>3</kbd>`;
    $('#next-know').textContent = nextMap.know;
    $('#next-fuzzy').textContent = '本轮再记';
    $('#next-forgot').textContent = '马上重记';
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
  const examples = getAllExamples(currentCard);
  if (!examples.length) return;
  const reverseHidden =
    currentCard.kind === 'star' &&
    activeBook === 'astro' &&
    activeRun === '2' &&
    starDirection === 'bayer-to-star' &&
    stage === 'recall';
  const raw = examples[0].en || '';
  const text = reverseHidden ? raw.replace(buildTargetRegex(currentCard.word), 'blank') : raw;
  const selector = stage === 'detail' ? '#stage2-examples-wrap [data-ex-idx="0"]' : '#stage1-example-box [data-ex-idx="0"]';
  playExampleRow($(selector), text, examples[0].source);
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

function enqueueIntraday(card, rating) {
  intradayQueue = intradayQueue.filter((item) => item.id !== card.id);
  if (rating === 'forgot') {
    intradayQueue.push({ id: card.id, book: card.book || activeBook, run: card.run, countdown: 1 });
  } else if (rating === 'fuzzy') {
    intradayQueue.push({ id: card.id, book: card.book || activeBook, run: card.run, countdown: 3 });
  }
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

function gradeAndAdvance(rating) {
  if (!currentCard) return;
  const reviewedId = currentCard.id;
  const { prev, prevLogSnapshot, dayKey } = applyReview(state, reviewedId, rating);
  lastAction = { cardId: reviewedId, prevProgress: prev, prevLog: prevLogSnapshot, dayKey };
  $('#btn-undo').disabled = false;

  for (const item of intradayQueue) item.countdown = Math.max(0, item.countdown - 1);
  enqueueIntraday(currentCard, rating);

  if (sessionOverrideQueue) {
    sessionOverrideQueue = sessionOverrideQueue.filter((c) => c.id !== reviewedId);
    if (rating === 'forgot' || rating === 'fuzzy') sessionOverrideQueue.push(currentCard);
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
  if (!lastAction) return;
  const snap = lastAction;
  restoreReviewSnapshot(state, snap.cardId, snap);
  intradayQueue = intradayQueue.filter((item) => item.id !== snap.cardId);
  lastAction = null;
  $('#btn-undo').disabled = true;
  currentCard = findCardById(snap.cardId);
  stage = 'recall';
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
        : `${card.zh} · 例句 ${getAllExamples(card).length} 条`;

    const runBadge = card.run === 1 ? '一周目' : card.run === 2 ? '二周目' : '三周目';
    row.innerHTML = `
      <div class="deck-row-main">
        <div class="deck-row-title">
          <strong>${escapeHtml(card.word)}</strong>
          <span class="ipa-text">${escapeHtml(ipaStr)}</span>
          <span class="badge">${runBadge}</span>
          <span class="badge badge-muted">${prog.status === 'new' ? '未学' : prog.status === 'mastered' ? '已掌握' : '学习中'}</span>
        </div>
        <div class="deck-row-sub">${escapeHtml(subText)}</div>
      </div>
      <div class="deck-row-actions">
        <button class="phone-btn" type="button" data-action="speak">🔊</button>
        <button class="ghost-btn" type="button" data-action="study">精学</button>
      </div>
    `;
    row.querySelector('[data-action="speak"]').addEventListener('click', () => playCardAudio(card, 'uk'));
    row.querySelector('[data-action="study"]').addEventListener('click', () => inspectCardById(card.id));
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
  syncDeckFilterLabels();
  updateRunPills();
}

function syncVoiceLabel() {
  const el = $('#active-uk-voice-label');
  if (el) el.textContent = `当前: ${describeActiveUkVoice()}`;
}

function bindEvents() {
  $$('.nav-btn[data-view]').forEach((btn) =>
    btn.addEventListener('click', () => switchView(btn.dataset.view))
  );

  $('#book-select').addEventListener('change', (e) => {
    activeBook = e.target.value;
    state.activeBook = activeBook;
    saveState(state);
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
    stage = 'recall';
    currentCard = null;
    refreshQueueAndCard(false);
    playStudyAudioSequence(currentCard, { withExample: false });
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
      intradayQueue = [];
      sessionOverrideQueue = null;
      lastAction = null;
      currentCard = null;
      $('#btn-undo').disabled = true;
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
    intradayQueue = [];
    sessionOverrideQueue = null;
    lastAction = null;
    currentCard = null;
    stage = 'recall';
    $('#btn-undo').disabled = true;
    saveState(state);
    refreshQueueAndCard(false);
    renderStats();
    $('#backup-feedback').textContent = '已清空学习记录。';
  });

  window.addEventListener('keydown', (e) => {
    if (activeView !== 'study') return;
    const tag = document.activeElement?.tagName;
    if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;
    if (e.key === 'Enter' && (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY')) return;

    if (e.key === 'r' || e.key === 'R') {
      playCardAudio(currentCard, 'uk');
    } else if (e.key === 'e' || e.key === 'E') {
      playCardAudio(currentCard, 'us');
    } else if (e.key === 's' || e.key === 'S') {
      playFirstExample();
    } else if (e.key === 'z' || e.key === 'Z') {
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
    }
  });
}

function init() {
  $('#app-version-badge').textContent = `v${APP_VERSION}`;
  applyFontSize(state.fontSize || 14.5);
  $('#toggle-ipa-front').checked = Boolean(state.showIpaFront);
  $('#toggle-respell').checked = state.showRespell !== false;
  $('#toggle-ex-source').checked = state.showExSource !== false;
  $('#toggle-stage2-meta').checked = state.showMetaPanel !== false;
  $('#toggle-card-tags').checked = Boolean(state.showCardTags);
  $('#toggle-autoplay').checked = Boolean(state.autoPlayAudio);
  $('#toggle-autoplay-example').checked = Boolean(state.autoPlayExample);
  $('#voice-mode-select').value = state.voiceMode || 'uk-neural';
  syncVoiceLabel();
  bindEvents();
  syncDeckFilterLabels();
  refreshQueueAndCard(false);
  playStudyAudioSequence(currentCard, { withExample: false });
}

init();
