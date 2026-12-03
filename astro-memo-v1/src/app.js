import { INITIAL_DECK } from '../data/astronomy_deck.js';
import { CLAUDE_DECK } from '../data/claude_deck.js';
import { LEXICON } from '../data/lexicon_enriched.js';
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
import { speakTerm, speakViaTTS } from './speech.js';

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
    name: 'Claude Spinner 缺失词',
    runs: {
      1: '一周目 · 烹饪/生物/科幻',
      2: '二周目 · 动作/舞蹈/工程',
      3: '三周目 · 幽默/俚语/长难词',
      all: '全部缺失词',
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
  { name: '韦氏词典', sub: 'Merriam-Webster', url: (w) => `https://www.merriam-webster.com/dictionary/${encodeURIComponent(w)}` },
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
let stage = 'recall'; // 'recall' | 'detail'
let hintShown = false;
let activeLexTab = 'examples';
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

function highlightTarget(sentence, target) {
  const safe = escapeHtml(sentence);
  const escWord = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return safe.replace(new RegExp(`\\b(${escWord}[a-z]*)\\b`, 'gi'), '<mark>$1</mark>');
}

function buildContextFallbackExample(card) {
  if (card.kind === 'constellation') {
    const stars = card.stars?.length ? ` containing ${card.stars.map((s) => `${s.word} (${s.bayerShort})`).slice(0, 3).join(', ')}` : '';
    return {
      source: '天文语境例句 (Context)',
      en: `Tonight we can locate the constellation ${card.word} (abbr. ${card.abbr}, genitive ${card.genitive})${stars}.`,
      zh: `今晚我们可以定位${card.zh}（缩写 ${card.abbr}，属格 ${card.genitive}）${card.stars?.length ? '及其主要亮星' : ''}。`,
    };
  }
  if (card.kind === 'star') {
    return {
      source: '天文语境例句 (Context)',
      en: `${card.word}, designated ${card.bayerFull} (${card.bayerShort}), shines at apparent magnitude ${card.mag} in ${card.constellation}.`,
      zh: `${card.zh}（拜耳命名 ${card.bayerFull} / ${card.bayerShort}）位于${card.constellationZh}，视星等为 ${card.mag}。`,
    };
  }
  if (card.kind === 'claude-verb') {
    return {
      source: 'Claude 终端语境 (Context)',
      en: `Claude Code displays "${card.spinnerForm}..." while it continues to ${card.word} through the problem.`,
      zh: `Claude Code 在处理任务时终端会显示 "${card.spinnerForm}..."（${card.zh}）。`,
    };
  }
  return {
    source: '天文语境例句 (Context)',
    en: `${card.word} (${card.catalogType || 'celestial object'}) is cataloged in ${card.host || 'the sky'} at magnitude ${card.mag || '—'}.`,
    zh: `${card.zh}（${card.catalogType || ''}）位于 ${card.host || ''}，视星等 ${card.mag || '—'}。`,
  };
}

function getAllExamples(card) {
  const lex = getLex(card);
  const realExamples = Array.isArray(lex.examples) ? lex.examples : [];
  return realExamples.length ? realExamples : [buildContextFallbackExample(card)];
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

function switchLexTab(tabName) {
  activeLexTab = tabName;
  $$('.lex-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === tabName));
  $$('.lex-panel').forEach((p) => p.classList.toggle('active', p.id === `panel-${tabName}`));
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

  $$('.run-pill').forEach((pill) => pill.classList.toggle('active', pill.dataset.run === activeRun));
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

function renderDetailPanels(card) {
  const lex = getLex(card);

  // 1. Primary Senses (Concise EC + Collins + EE)
  const primaryEl = $('#senses-primary');
  const blocks = [];

  // Always show curated domain sense + Youdao EC
  const domainTag =
    card.kind === 'constellation'
      ? `${card.zh}（${card.meaning} · 属格 ${card.genitive} · 缩写 ${card.abbr}）`
      : card.kind === 'star'
      ? `${card.zh}（${card.bayerShort} / ${card.bayerFull} · 视星等 ${card.mag}）`
      : card.kind === 'claude-verb'
      ? `${card.zh}（终端 ${card.spinnerForm}…）`
      : `${card.zh}（${card.catalogType || ''} · ${card.host || ''}）`;

  const ecLines = (lex.ec || [])
    .map((s) => `<div class="sense-line"><span class="sense-pos">${escapeHtml(s.pos || '释义')}</span><span>${escapeHtml(s.tran)}</span></div>`)
    .join('');

  blocks.push(`
    <div class="sense-group">
      <div class="sense-source">核心释义 · 简明词典 &amp; 词书精解</div>
      <div class="sense-line"><span class="sense-pos">词书</span><span><strong>${escapeHtml(domainTag)}</strong></span></div>
      ${ecLines}
    </div>
  `);

  if (lex.collins?.length) {
    blocks.push(`
      <div class="sense-group">
        <div class="sense-source">柯林斯英汉双解 (Collins${lex.star ? ` · ★×${lex.star}` : ''})</div>
        ${lex.collins
          .map((s) => `<div class="sense-line"><span class="sense-pos">${escapeHtml(s.pos || 'n.')}</span><span>${escapeHtml(s.tran)}</span></div>`)
          .join('')}
      </div>
    `);
  }

  if (lex.ee?.length) {
    blocks.push(`
      <div class="sense-group">
        <div class="sense-source">英英释义 (WordNet / Wiktionary)</div>
        ${lex.ee
          .map((s) => `<div class="sense-line"><span class="sense-pos">${escapeHtml(s.pos || '')}</span><span>${escapeHtml(s.tran)}</span></div>`)
          .join('')}
      </div>
    `);
  }

  primaryEl.innerHTML = blocks.join('');

  // Inflections / Word Forms
  const wfsEl = $('#wfs-strip');
  const wfsItems = [...(lex.wfs || [])];
  if (card.kind === 'constellation') {
    wfsItems.unshift({ name: '拉丁属格', value: `${card.genitive} ${card.genitiveIpa || ''}` });
  }
  if (wfsItems.length) {
    wfsEl.classList.remove('hidden');
    wfsEl.innerHTML = wfsItems
      .map((w) => `<span class="wf-chip">${escapeHtml(w.name)}: <strong>${escapeHtml(w.value)}</strong></span>`)
      .join('');
  } else {
    wfsEl.classList.add('hidden');
    wfsEl.innerHTML = '';
  }

  // 2. Tab 1: Examples
  const examples = getAllExamples(card);
  $('#tab-cnt-examples').textContent = String(examples.length);
  const exPanel = $('#panel-examples');
  exPanel.innerHTML = '';
  for (const ex of examples) {
    const item = document.createElement('div');
    item.className = 'example-card';
    item.innerHTML = `
      <div class="example-top">
        <div class="example-en">${highlightTarget(ex.en, card.word)}</div>
        <button type="button" class="sent-speak-btn" title="朗读例句">🔊</button>
      </div>
      ${ex.zh ? `<div class="example-zh">${escapeHtml(ex.zh)}</div>` : ''}
      <div class="example-src">来源: ${escapeHtml(ex.source)}</div>
    `;
    item.querySelector('.sent-speak-btn').addEventListener('click', () => speakViaTTS(ex.en));
    exPanel.appendChild(item);
  }

  // 3. Tab 2: Etymology & Word Family
  const etymPanel = $('#panel-etym');
  const etymParts = [];
  if (lex.etym?.length) {
    for (const et of lex.etym) {
      etymParts.push(`
        <div class="detail-item">
          <div class="detail-label">词源拆解 (${escapeHtml(et.source)})</div>
          <div class="detail-val">${escapeHtml(et.text)}</div>
        </div>
      `);
    }
  } else if (card.note) {
    etymParts.push(`
      <div class="detail-item">
        <div class="detail-label">语境与词源备注</div>
        <div class="detail-val">${escapeHtml(card.note)}</div>
      </div>
    `);
  }

  if (lex.rel?.length) {
    etymParts.push(`
      <div class="detail-item">
        <div class="detail-label">同根派生词 (Word Family)</div>
        <div class="detail-val">${lex.rel.map((r) => `<strong>${escapeHtml(r.word)}</strong> (${escapeHtml(r.pos)} ${escapeHtml(r.tran)})`).join(' · ')}</div>
      </div>
    `);
  }

  if (lex.phrases?.length) {
    etymParts.push(`
      <div class="detail-item">
        <div class="detail-label">常用搭配 (Phrases)</div>
        <div class="detail-val">${lex.phrases.map((p) => `<strong>${escapeHtml(p.phrase)}</strong> — ${escapeHtml(p.tran)}`).join('<br>')}</div>
      </div>
    `);
  }

  if (lex.discriminate?.length) {
    etymParts.push(`
      <div class="detail-item">
        <div class="detail-label">近义词辨析 (Synonyms)</div>
        <div class="detail-val">${lex.discriminate.map((d) => `<strong>${escapeHtml(d.word)}</strong>: ${escapeHtml(d.usage)}`).join('<br>')}</div>
      </div>
    `);
  }

  etymPanel.innerHTML = etymParts.length
    ? etymParts.join('')
    : `<div class="detail-item"><div class="detail-val">本地词库暂无词源记录，可切至「十大权威词典直达」点击 <strong>词源词典 Etymonline</strong> 查看。</div></div>`;

  // 4. Tab 3: Domain Context Links
  const ctxPanel = $('#panel-context');
  ctxPanel.innerHTML = '';
  const grid = document.createElement('div');
  grid.className = 'detail-grid';

  if (card.kind === 'constellation') {
    const b1 = document.createElement('div');
    b1.className = 'detail-item';
    b1.innerHTML = `<div class="detail-label">拉丁属格 &amp; 缩写</div><div class="detail-val">${escapeHtml(card.genitive)} ${escapeHtml(card.genitiveIpa || '')} · <strong>${escapeHtml(card.abbr)}</strong></div>`;
    const b2 = document.createElement('div');
    b2.className = 'detail-item';
    b2.innerHTML = `<div class="detail-label">本座亮星 (点击直达精学)</div>`;
    if (card.stars?.length) {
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
      b2.appendChild(chips);
    } else {
      b2.innerHTML += '<div class="detail-val">暂无收录亮星</div>';
    }
    grid.append(b1, b2);
  } else if (card.kind === 'star') {
    const b1 = document.createElement('div');
    b1.className = 'detail-item';
    b1.innerHTML = `<div class="detail-label">拜耳命名 &amp; 视星等</div><div class="detail-val">${escapeHtml(card.bayerShort)} · ${escapeHtml(card.bayerFull)} · <strong>mag ${escapeHtml(card.mag)}</strong></div>`;
    const b2 = document.createElement('div');
    b2.className = 'detail-item';
    b2.innerHTML = `<div class="detail-label">所属星座 (点击跳转)</div>`;
    const chips = document.createElement('div');
    chips.className = 'link-chips';
    const cBtn = document.createElement('button');
    cBtn.type = 'button';
    cBtn.className = 'link-chip';
    cBtn.textContent = `${card.constellationZh} ${card.constellation} (${card.abbr})`;
    cBtn.addEventListener('click', () => inspectCardById(`const:${card.constellation}`));
    chips.appendChild(cBtn);
    b2.appendChild(chips);
    grid.append(b1, b2);
  } else if (card.kind === 'claude-verb') {
    const b1 = document.createElement('div');
    b1.className = 'detail-item';
    b1.innerHTML = `<div class="detail-label">Claude 终端状态 &amp; 分类</div><div class="detail-val">${escapeHtml(card.spinnerForm)}… · ${escapeHtml(card.category)}</div>`;
    const b2 = document.createElement('div');
    b2.className = 'detail-item';
    b2.innerHTML = `<div class="detail-label">墨墨收录状态</div><div class="detail-val">${card.maimemoSupported ? '墨墨官方词库已收录' : '墨墨未收录（AstroMemo 已补全音标与双语例句）'}</div>`;
    grid.append(b1, b2);
  } else {
    const b1 = document.createElement('div');
    b1.className = 'detail-item';
    b1.innerHTML = `<div class="detail-label">天体类别 / 编号</div><div class="detail-val">${escapeHtml(card.catalogType || 'Custom')}</div>`;
    const b2 = document.createElement('div');
    b2.className = 'detail-item';
    b2.innerHTML = `<div class="detail-label">所属天区 &amp; 星等</div><div class="detail-val">${escapeHtml(card.host || '—')} · mag ${escapeHtml(card.mag || '—')}</div>`;
    grid.append(b1, b2);
  }
  ctxPanel.appendChild(grid);

  // 5. Tab 4: 10 External Dictionaries Hub
  const dictsPanel = $('#panel-dicts');
  dictsPanel.innerHTML = `<div class="dict-grid">${EXTERNAL_DICTS.map(
    (d) => `<a class="dict-link" href="${d.url(card.word)}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(d.name)}</span><small>${escapeHtml(d.sub)} ↗</small></a>`
  ).join('')}</div>`;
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
  const showIpaFront = $('#toggle-ipa-front').checked;
  const reverseStarMode = card.kind === 'star' && activeBook === 'astro' && activeRun === '2' && starDirection === 'bayer-to-star';

  // Header Tags (ONLY non-spoiler tags in Stage 1, full tags in Stage 2!)
  const tags = [];
  if (card.kind === 'constellation') tags.push(`<span class="badge">一周目 · 星座</span>`);
  else if (card.kind === 'star') tags.push(`<span class="badge">二周目 · ${card.category === 'Navigational' ? '航海星' : '亮星'}</span>`);
  else if (card.kind === 'claude-verb') tags.push(`<span class="badge">Claude · ${escapeHtml(card.category)}</span>`);
  else tags.push(`<span class="badge">三周目 · ${escapeHtml(card.group || '天体')}</span>`);

  if (lex.star) tags.push(`<span class="badge badge-amber">柯林斯 ★×${escapeHtml(lex.star)}</span>`);
  for (const exTag of (lex.exams || []).slice(0, 4)) {
    tags.push(`<span class="badge badge-sky">${escapeHtml(exTag)}</span>`);
  }
  if (stage === 'detail' && card.mag && card.mag !== '—') {
    tags.push(`<span class="badge badge-amber">mag ${escapeHtml(card.mag)}</span>`);
  }
  if (card.kind === 'claude-verb' && !card.maimemoSupported) {
    tags.push(`<span class="badge badge-amber">墨墨未收录补全</span>`);
  }
  $('#card-tags').innerHTML = tags.join('');

  // Memory Strength Bar
  const memPct = prog.status === 'mastered' ? 100 : prog.status === 'new' ? 0 : Math.min(95, Math.round(prog.reps * 22 + 15));
  $('#card-status-text').textContent = prog.status === 'new' ? '新词' : prog.status === 'mastered' ? '已牢记' : `记忆度 ${memPct}%`;
  $('#card-mem-fill').style.width = `${memPct}%`;

  // Stage 1 Hero: ZERO SPOILERS!
  if (reverseStarMode) {
    $('#card-prompt').textContent = `${card.bayerShort} · ${card.bayerFull}`;
    if (stage === 'detail') {
      $('#card-subprompt').textContent = `${card.word} · ${card.zh} (${card.constellationZh} · mag ${card.mag})`;
      $('#card-subprompt').classList.remove('hidden');
    } else {
      $('#card-subprompt').textContent = `所属星座: ${card.constellation} (${card.constellationZh}) · mag ${card.mag}`;
      $('#card-subprompt').classList.remove('hidden');
    }
  } else {
    $('#card-prompt').textContent = card.word;
    if (stage === 'detail') {
      if (card.kind === 'star') {
        $('#card-subprompt').textContent = `${card.bayerShort} (${card.bayerFull}) · mag ${card.mag}`;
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
    } else {
      $('#card-subprompt').classList.add('hidden');
    }
  }

  // US / UK IPA
  const usIpa = lex.usphone ? `/${lex.usphone}/` : card.ipa || '—';
  const ukIpa = lex.ukphone ? `/${lex.ukphone}/` : card.ipa || '—';
  const showIpa = (showIpaFront && !reverseStarMode) || stage === 'detail';
  $('#phonetic-bar').classList.toggle('hidden', !showIpa);
  $('#ipa-us').textContent = usIpa;
  $('#ipa-uk').textContent = ukIpa;
  $('#card-respell').textContent = card.respell ? `(${card.respell})` : '';

  // Hint Box (Stage 1 fuzzy peek)
  const hintBox = $('#recall-hint-box');
  if (stage === 'recall' && hintShown) {
    const firstEx = getAllExamples(card)[0];
    hintBox.innerHTML = `<strong>例句线索：</strong>${highlightTarget(firstEx.en, card.word)}`;
    hintBox.classList.remove('hidden');
  } else {
    hintBox.classList.add('hidden');
    hintBox.innerHTML = '';
  }

  // Stage 2 Word Detail
  const detailEl = $('#card-detail');
  detailEl.classList.toggle('hidden', stage !== 'detail');
  if (stage === 'detail') {
    renderDetailPanels(card);
    switchLexTab(activeLexTab);
    $('#card-note-input').value = state.notes[card.id] || '';
  }

  // Bottom Dock
  $('#stage1-actions').classList.toggle('hidden', stage !== 'recall');
  $('#stage2-actions').classList.toggle('hidden', stage !== 'detail');

  if (stage === 'recall') {
    const nextMap = previewIntervals(prog);
    $('#next-know').textContent = nextMap.know;
    $('#next-forgot').textContent = nextMap.forgot;
    $('#fuzzy-btn-label').innerHTML = hintShown ? `模糊确认 <kbd>2</kbd>` : `提示 / 模糊 <kbd>2</kbd>`;
    $('#next-fuzzy').textContent = hintShown ? nextMap.fuzzy : '先看例句线索';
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
  hintShown = false;
  renderCurrentCard();
  if ($('#toggle-autoplay').checked) {
    speakTerm(target.word, target.respell, 'us', state.usePhoneticHintSpeech);
  }
}

function submitRecall(rating) {
  if (!currentCard) return;
  const reviewedId = currentCard.id;
  const { prev } = applyReview(state, reviewedId, rating);
  lastAction = { cardId: reviewedId, prevProgress: prev };
  $('#btn-undo').disabled = false;

  if (sessionOverrideQueue) {
    sessionOverrideQueue = sessionOverrideQueue.filter((c) => c.id !== reviewedId);
    if (rating === 'forgot') sessionOverrideQueue.push(currentCard);
  }

  // Fast mode: if 'know' & toggle enabled, skip Stage 2 directly to next word!
  if (rating === 'know' && $('#toggle-fast-know').checked) {
    advanceNextWord();
    return;
  }

  stage = 'detail';
  hintShown = false;
  renderCurrentCard();
  if ($('#toggle-autoplay').checked) {
    speakTerm(currentCard.word, currentCard.respell, 'us', state.usePhoneticHintSpeech);
  }
}

function advanceNextWord() {
  stage = 'recall';
  hintShown = false;
  activeLexTab = 'examples';
  currentCard = null;
  refreshQueueAndCard(false);
  if (currentCard && $('#toggle-autoplay').checked && !(activeBook === 'astro' && activeRun === '2' && starDirection === 'bayer-to-star')) {
    speakTerm(currentCard.word, currentCard.respell, 'us', state.usePhoneticHintSpeech);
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
  stage = 'recall';
  hintShown = false;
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

    const ipaStr = lex.usphone ? `/${lex.usphone}/` : card.ipa || '';
    let subText = '';
    if (card.kind === 'constellation') {
      subText = `${card.zh} · gen. ${card.genitive} (${card.abbr}) · ${card.stars?.length || 0}颗亮星`;
    } else if (card.kind === 'star') {
      subText = `${card.zh} · ${card.bayerShort} (${card.bayerFull}) · mag ${card.mag}`;
    } else if (card.kind === 'claude-verb') {
      subText = `${card.zh} · ${card.spinnerForm}… · 例句 ${lex.examples?.length || 1} 条`;
    } else {
      subText = `${card.zh} · ${card.catalogType || ''} · mag ${card.mag || '—'}`;
    }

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
    row.querySelector('[data-action="speak"]').addEventListener('click', () => {
      speakTerm(card.word, card.respell, 'us', state.usePhoneticHintSpeech);
    });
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
  $('#retention-svg').innerHTML = `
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
      stage = 'recall';
      hintShown = false;
      activeLexTab = 'examples';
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
      stage = 'recall';
      hintShown = false;
      currentCard = null;
      refreshQueueAndCard(false);
    })
  );

  $$('#star-direction-wrap .seg-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      starDirection = btn.dataset.dir;
      $$('#star-direction-wrap .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      stage = 'recall';
      hintShown = false;
      renderCurrentCard();
    })
  );

  $('#toggle-ipa-front').addEventListener('change', renderCurrentCard);
  $('#toggle-autoplay').addEventListener('change', (e) => {
    state.autoPlayAudio = e.target.checked;
    saveState(state);
  });

  $('#btn-speak-us').addEventListener('click', () => {
    if (currentCard) speakTerm(currentCard.word, currentCard.respell, 'us', state.usePhoneticHintSpeech);
  });
  $('#btn-speak-uk').addEventListener('click', () => {
    if (currentCard) speakTerm(currentCard.word, currentCard.respell, 'uk', state.usePhoneticHintSpeech);
  });

  // Stage 1 Buttons
  $('[data-action="know"]').addEventListener('click', () => submitRecall('know'));
  $('[data-action="forgot"]').addEventListener('click', () => submitRecall('forgot'));
  $('[data-action="hint-or-fuzzy"]').addEventListener('click', () => {
    if (!hintShown) {
      hintShown = true;
      renderCurrentCard();
    } else {
      submitRecall('fuzzy');
    }
  });

  // Stage 2 Buttons
  $('#btn-next-word').addEventListener('click', advanceNextWord);
  $('#btn-regrade-forgot').addEventListener('click', () => {
    if (!currentCard) return;
    applyReview(state, currentCard.id, 'forgot');
    advanceNextWord();
  });
  $('#btn-master-word').addEventListener('click', () => {
    if (!currentCard) return;
    applyReview(state, currentCard.id, 'master');
    advanceNextWord();
  });

  $$('.lex-tab').forEach((t) =>
    t.addEventListener('click', () => switchLexTab(t.dataset.tab))
  );

  $('#btn-undo').addEventListener('click', undoLastGrade);
  $('#btn-study-again').addEventListener('click', () => {
    const cards = activeBookCards();
    sessionOverrideQueue = activeRun === 'all' ? [...cards] : cards.filter((c) => c.run === Number(activeRun));
    stage = 'recall';
    hintShown = false;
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

    if (e.key === 'r' || e.key === 'R') {
      if (currentCard) speakTerm(currentCard.word, currentCard.respell, 'us', state.usePhoneticHintSpeech);
    } else if (e.key === 'e' || e.key === 'E') {
      if (currentCard) speakTerm(currentCard.word, currentCard.respell, 'uk', state.usePhoneticHintSpeech);
    } else if (e.key === 'z' || e.key === 'Z') {
      undoLastGrade();
    } else if (stage === 'recall') {
      if (e.key === '1') submitRecall('know');
      else if (e.key === '2') {
        if (!hintShown) {
          hintShown = true;
          renderCurrentCard();
        } else {
          submitRecall('fuzzy');
        }
      } else if (e.key === '3') submitRecall('forgot');
    } else if (stage === 'detail') {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        advanceNextWord();
      } else if (e.key === '4') {
        if (currentCard) {
          applyReview(state, currentCard.id, 'master');
          advanceNextWord();
        }
      }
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
