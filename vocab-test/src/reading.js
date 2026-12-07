/**
 * Cognitive Reading Scaffolding Engine (v0.20.0)
 * Inspired by immersive-translate-mod's Scheme 1 v6 dual-track scaffolding:
 *   1. Syntactic Backbone Emphasis (Subject + Verb + Core Complement)
 *   2. Precision Word-Top Ruby Micro-Gloss (<ruby><rt>2-4字</rt></ruby> on hard/C1-C2 words only)
 * Works 100% offline with zero external keys, and optionally upgrades via BYOK LLM (DeepSeek/Gemini/OpenAI).
 */

import { LEXICON } from '../data/lexicon_enriched.js';

export const RUBY_COLOR_OPTIONS = [
  { id: '#10b981', labelZh: '翠绿 Emerald', labelEn: 'Emerald' },
  { id: '#38bdf8', labelZh: '天蓝 Sky', labelEn: 'Sky Cyan' },
  { id: '#f59e0b', labelZh: '琥珀 Amber', labelEn: 'Amber' },
  { id: '#a78bfa', labelZh: '紫罗兰 Violet', labelEn: 'Violet' },
  { id: '#94a3b8', labelZh: '素灰 Slate', labelEn: 'Slate' },
];

// Curated C1/C2 + Academic + Geopolitical + Astrophysics + Selenography micro-glossary (2–4 chars max)
export const CEFR_C1_C2_GLOSSARY = {
  // Academic / General C1-C2
  epistemology: '认识论', epistemological: '认识论的', paradigms: '范式', paradigm: '范式',
  ontological: '本体论', ontology: '本体论', immutable: '不可动摇', anomalous: '反常的',
  anomaly: '异常', anomalies: '异常', precipitate: '加速引发', crises: '危机',
  juxtaposition: '并列对照', juxtapose: '并列', hypotheses: '假说', hypothesis: '假说',
  scrutiny: '严格审查', scrutinize: '细审', meticulous: '严谨细致', meticulously: '严谨地',
  elucidate: '阐明', elucidated: '阐明', phenomena: '现象', phenomenon: '现象',
  substantiate: '证实', substantiated: '证实', postulations: '假定', postulate: '假定',
  inertia: '惰性', assimilation: '同化', assimilate: '同化', corroboration: '确证',
  corroborate: '确证', ubiquitous: '无处不在', ubiquity: '普遍存在', consensus: '共识',
  ephemeral: '短暂的', pervasive: '遍布的', dichotomy: '二分对立', delineate: '界定',
  delineated: '勾勒', equivocal: '含糊', unequivocal: '明确', ameliorate: '改善',
  exacerbate: '恶化', salient: '显著的', pragmatic: '务实的', concomitant: '伴随的',
  intrinsic: '内在的', extrinsic: '外在的', heuristic: '启发式', antithetical: '对立的',
  quintessential: '典型的', idiosyncratic: '特异的', obfuscate: '混淆', proliferate: '激增',
  tenuous: '脆弱的', esoteric: '深奥的', vicissitudes: '变迁', pedagogical: '教学法的',
  precursor: '先驱', precursors: '先驱', catalyst: '催化剂', divergence: '分歧',
  convergence: '趋同', empirical: '实证的', plausible: '合理的', rudimentary: '粗浅的',
  unprecedented: '空前的', indispensable: '不可或缺', culmination: '顶点', trajectory: '轨迹',
  mitigate: '缓解', mitigated: '缓解了', perpetuate: '延续', coalesce: '聚拢',
  predominantly: '主要地', ostensibly: '表面上', persisted: '存续', persistent: '持久的',
  disseminate: '传播', dissemination: '传播', nomenclature: '命名法', taxonomy: '分类学',
  etymology: '词源', etymological: '词源的',

  // Geopolitics / History / Geography
  sovereignty: '主权', sovereign: '主权国', archipelago: '群岛', enclave: '飞地',
  exclave: '外飞地', landlocked: '内陆的', maritime: '海上的', littoral: '沿岸的',
  peninsula: '半岛', isthmus: '地峡', strait: '海峡', tributary: '支流',
  estuary: '河口', alluvial: '冲积的', plateau: '高原', basin: '盆地',
  topography: '地形', topographic: '地形的', equatorial: '赤道的', hemisphere: '半球',
  latitude: '纬度', longitude: '经度', meridian: '子午线', archipelago: '群岛',
  endemic: '特有的', indigenous: '原住民', colonial: '殖民的', decolonization: '非殖民化',
  independence: '独立', autonomous: '自治的', federation: '联邦', republic: '共和国',
  monarchy: '君主制', parliamentary: '议会制', insurgency: '叛乱', armistice: '停战协定',
  treaty: '条约', treaties: '条约', diplomacy: '外交', diplomatic: '外交的',
  arable: '可耕的', agrarian: '农业的', pastoral: '畜牧的', subterranean: '地下的',
  periphery: '边缘', peripheral: '周边的', metropolitan: '大都市的', populous: '人口稠密的',
  demographics: '人口结构', diaspora: '离散群体', lingua: '通用语',vernacular: '白话',
  protectorate: '保护国', annexation: '吞并', annexed: '吞并', ceded: '割让',
  contiguous: '毗邻的', bordering: '接壤', sparsely: '稀疏地', densely: '稠密地',
  sedimentary: '沉积的', arid: '干旱的', 'semi-arid': '半干旱', temperate: '温带的',
  subtropical: '亚热带', elevation: '海拔', precipitation: '降水',
  exports: '出口', commodities: '大宗商品', petroleum: '石油', extraction: '开采',

  // Astronomy / Selenography / Physics
  luminosity: '光度', spectral: '光谱的', spectrometer: '光谱仪', spectroscopy: '光谱学',
  perturbation: '摄动', perturbations: '摄动', eccentricity: '偏心率', inclination: '倾角',
  perihelion: '近日点', aphelion: '远日点', periapsis: '近拱点', apoapsis: '远拱点',
  nebula: '星云', nebulae: '星云', supernova: '超新星', supergiant: '超巨星',
  hypergiant: '特超巨星', parallax: '视差', parsec: '秒差距', magnitude: '星等',
  declination: '赤纬', ascension: '赤经', ecliptic: '黄道', zodiac: '黄道带',
  constellation: '星座', asterism: '星群', circumpolar: '拱极的', accretion: '吸积',
  nucleosynthesis: '核合成', redshift: '红移', interferometer: '干涉仪', occultation: '掩星',
  conjunction: '合相', opposition: '冲日', albedo: '反照率', regolith: '月壤',
  basalt: '玄武岩', basaltic: '玄武岩的', anorthosite: '斜长岩', breccia: '角砾岩',
  ejecta: '喷出物', escarpment: '陡崖', graben: '地堑', rille: '月溪',
  promontory: '海角', sinuous: '蜿蜒的', mare: '月海', maria: '月海',
  impactite: '撞击岩', stratigraphy: '地层学', stratigraphic: '地层的', cratering: '成坑作用',
  morphological: '形态学的', morphology: '形态学', selenography: '月面学', radiometric: '放射性',

  // Computing / Science
  deterministic: '确定性的', heuristic_s: '启发法', asynchronous: '异步的', concurrency: '并发',
  idempotent: '幂等的', serialization: '序列化', deprecation: '弃用', deprecated: '已弃用',
  recursion: '递归', recursive: '递归的', polymorphic: '多态的', heuristicly: '启发地',
  latency: '延迟', throughput: '吞吐量', bottleneck: '瓶颈', telemetry: '遥测',
  orchestration: '编排', encapsulation: '封装', abstraction: '抽象', inference: '推理',
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'these', 'those', 'which', 'what', 'when',
  'where', 'while', 'about', 'after', 'before', 'between', 'into', 'over', 'under', 'through',
  'during', 'around', 'there', 'their', 'they', 'them', 'were', 'was', 'are', 'is', 'been',
  'have', 'has', 'had', 'will', 'would', 'could', 'should', 'other', 'more', 'most', 'some',
  'such', 'only', 'also', 'than', 'then', 'very', 'first', 'second', 'third', 'largest', 'known',
  'called', 'used', 'made', 'country', 'region', 'people', 'world', 'area', 'year', 'years',
  'century', 'earth', 'moon', 'star', 'stars', 'space', 'time', 'part', 'many', 'several',
  'found', 'include', 'including', 'located', 'situated', 'system', 'surface', 'south', 'north',
  'east', 'west', 'northern', 'southern', 'eastern', 'western', 'central', 'official', 'name',
  'state', 'city', 'coast', 'border', 'ocean', 'africa', 'europe', 'asia', 'america',
]);

const VERB_WORDS = new Set([
  'is', 'are', 'was', 'were', 'be', 'been', 'being', 'has', 'have', 'had', 'can', 'could',
  'may', 'might', 'must', 'shall', 'should', 'will', 'would', 'do', 'does', 'did',
  'become', 'becomes', 'became', 'remain', 'remains', 'remained', 'appear', 'appears', 'appeared',
  'seem', 'seems', 'seemed', 'consist', 'consists', 'consisted', 'comprise', 'comprises', 'comprised',
  'contain', 'contains', 'contained', 'include', 'includes', 'included', 'cover', 'covers', 'covered',
  'border', 'borders', 'bordered', 'lie', 'lies', 'lay', 'define', 'defines', 'defined',
  'mark', 'marks', 'marked', 'rank', 'ranks', 'ranked', 'serve', 'serves', 'served',
  'represent', 'represents', 'represented', 'produce', 'produces', 'produced', 'export', 'exports',
  'form', 'forms', 'formed', 'create', 'creates', 'created', 'derive', 'derives', 'derived',
  'originate', 'originates', 'originated', 'extend', 'extends', 'extended', 'stretch', 'stretches',
  'orbit', 'orbits', 'orbited', 'rotate', 'rotates', 'rotated', 'shine', 'shines', 'shone',
  'glow', 'glows', 'glowed', 'emit', 'emits', 'emitted', 'measure', 'measures', 'measured',
  'reveal', 'reveals', 'revealed', 'show', 'shows', 'showed', 'suggest', 'suggests', 'suggested',
  'indicate', 'indicates', 'indicated', 'demonstrate', 'demonstrates', 'demonstrated',
  'provide', 'provides', 'provided', 'support', 'supports', 'supported', 'allow', 'allows', 'allowed',
  'enable', 'enables', 'enabled', 'develop', 'develops', 'developed', 'gain', 'gains', 'gained',
  'reach', 'reaches', 'reached', 'declare', 'declares', 'declared', 'establish', 'establishes', 'established',
  'took', 'take', 'takes', 'gave', 'give', 'gives', 'found', 'find', 'finds', 'discovered', 'observed',
]);

const PREPS = new Set([
  'in', 'on', 'at', 'by', 'to', 'of', 'for', 'from', 'with', 'without', 'as', 'into', 'through',
  'across', 'between', 'among', 'during', 'along', 'near', 'around', 'toward', 'towards', 'against',
  'which', 'that', 'who', 'where', 'when', 'while', 'although', 'though', 'because', 'since',
]);

let cachedDynamicGloss = null;

function cleanMiniGloss(raw) {
  let s = String(raw || '').split(/[；;，,（(【\[]/)[0].trim();
  s = s.replace(/^[a-zA-Z]+\.\s*/, '').replace(/^的/, '').trim();
  if (!/[\u4e00-\u9fff]/.test(s)) return '';
  // Cap to <= 5 chars for crisp non-wrapping <rt> tags
  return s.length > 5 ? s.slice(0, 4) : s;
}

function getDynamicGlossary(customLexicon = {}) {
  if (cachedDynamicGloss && (!customLexicon || !Object.keys(customLexicon).length)) {
    return cachedDynamicGloss;
  }
  const map = new Map();
  for (const [k, v] of Object.entries(CEFR_C1_C2_GLOSSARY)) {
    map.set(k.toLowerCase(), v);
  }
  for (const [word, entry] of Object.entries(LEXICON || {})) {
    const lw = String(word || '').toLowerCase();
    if (!lw || lw.length < 5 || lw.includes(' ') || STOP_WORDS.has(lw) || map.has(lw)) continue;
    const rawTran = entry?.ec?.[0]?.tran || '';
    const mini = cleanMiniGloss(rawTran);
    if (mini && mini.length >= 2) {
      map.set(lw, mini);
    }
  }
  for (const [word, entry] of Object.entries(customLexicon || {})) {
    const lw = String(word || '').toLowerCase();
    if (!lw || lw.length < 4 || lw.includes(' ') || STOP_WORDS.has(lw)) continue;
    const rawTran = entry?.ec?.[0]?.tran || '';
    const mini = cleanMiniGloss(rawTran);
    if (mini && mini.length >= 2 && !map.has(lw)) {
      map.set(lw, mini);
    }
  }
  if (!customLexicon || !Object.keys(customLexicon).length) {
    cachedDynamicGloss = map;
  }
  return map;
}

function escapeHtmlSafe(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeRegExp(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildExcludedSet(excludeWords = []) {
  const out = new Set();
  for (const w of excludeWords) {
    const clean = String(w || '').trim().toLowerCase();
    if (!clean) continue;
    for (const part of clean.split(/\s+/)) {
      if (part.length >= 3) {
        out.add(part);
        out.add(part + 's');
        out.add(part + 'es');
        out.add(part + 'ed');
        out.add(part + 'ing');
      }
    }
  }
  return out;
}

/**
 * Offline heuristic Syntactic Backbone detector for a single sentence:
 * Returns [{ start, end, role: 'lead'|'spine'|'tail' }] slices covering [0..sentence.length].
 */
function segmentSentenceSyntactic(sentence) {
  const s = sentence;
  const len = s.length;
  if (len < 36) {
    return [{ start: 0, end: len, role: 'spine' }];
  }

  // Skip leading adverbial/participial phrase ending with a comma before char 70
  let clauseStart = 0;
  const commaMatch = s.match(/^([^,;:.!?]{8,68}),\s+(?=[A-Za-z"'([]{2,})/);
  if (commaMatch) {
    const prefix = commaMatch[1];
    // Only treat as leading modifier if prefix doesn't already clearly contain a finite verb unless subordinated
    const prefixHasFinite = /\b(is|are|was|were|has|have|had|became|created|declared|covers|borders)\b/i.test(prefix);
    const prefixSubord = /^(in|on|at|by|during|since|after|before|from|with|despite|although|though|while|when|where|as|for|between|flanked|located|situated|named|derived|originally|historically|geographically|chemically|physically)\b/i.test(prefix.trim());
    if (prefixSubord || !prefixHasFinite) {
      clauseStart = commaMatch[0].length;
    }
  }

  // Scan tokens after clauseStart (jumping over a parenthetical appositive like ", officially the Republic of Angola, ")
  let workOffset = clauseStart;
  const rest = s.slice(clauseStart);
  const parenSkip = rest.match(/^(\([^)]{2,90}\)|“[^”]+”)\s+/);
  const apposSkip = rest.match(/^([A-Z][A-Za-z'-]+(?:\s+[A-Z][A-Za-z'-]+){0,2}),\s+(?:officially|also known as|formerly|often called|commonly)\s+[^,]{3,75},\s+/i);

  let subjEnd = -1;
  if (apposSkip) {
    subjEnd = clauseStart + apposSkip[1].length;
    workOffset = clauseStart + apposSkip[0].length;
  } else if (parenSkip) {
    workOffset = clauseStart + parenSkip[0].length;
  }

  // Find finite verb token inside s.slice(workOffset)
  const tail = s.slice(workOffset);
  const tokRe = /\b([A-Za-z][A-Za-z'-]*)\b/g;
  let match;
  let verbStart = -1;
  let verbEnd = -1;
  let wordsSeen = 0;

  while ((match = tokRe.exec(tail)) !== null) {
    const tok = match[1];
    const lower = tok.toLowerCase();
    const absIdx = workOffset + match.index;
    const beforeChar = tail.slice(Math.max(0, match.index - 2), match.index);
    // Avoid catching verbs inside early "(...)" if unskipped
    const openParens = (s.slice(clauseStart, absIdx).match(/\(/g) || []).length;
    const closeParens = (s.slice(clauseStart, absIdx).match(/\)/g) || []).length;
    if (openParens > closeParens) continue;

    wordsSeen += 1;
    if (wordsSeen >= 2 && (VERB_WORDS.has(lower) || (wordsSeen <= 8 && /(?:ates|izes|ifies|ed|ings?)$/i.test(lower) && !PREPS.has(lower) && beforeChar !== '- '))) {
      // Wait — avoid picking adjectives ending in -ed before nouns if next token is noun; check common -ed verbs or explicit VERB_WORDS
      if (VERB_WORDS.has(lower) || /(?:ates|izes|ifies)$/i.test(lower) || /\b(?:was|were|is|are|has|have|had)\s+$/i.test(s.slice(Math.max(0, absIdx - 10), absIdx))) {
        verbStart = absIdx;
        verbEnd = absIdx + tok.length;
        // Extend through compound verb / passive / copula + 3–5 core complement words
        const afterVerb = s.slice(verbEnd);
        const compMatch = afterVerb.match(/^(?:\s+(?:not|also|often|now|widely|officially|commonly|historically|traditionally|a|an|the|one|both|[A-Za-z0-9'-]+)){1,4}/);
        if (compMatch) {
          // Trim trailing prep/conjunction if cut at preposition boundary
          let chunk = compMatch[0];
          const prepCut = chunk.match(/^(.*?)\s+(?:in|on|at|by|for|with|from|which|that|where|while|and|or)$/i);
          if (prepCut && prepCut[1].trim().split(/\s+/).length >= 1) {
            chunk = prepCut[1];
          }
          verbEnd += chunk.length;
        }
        break;
      }
    }
    if (wordsSeen > 12) break;
  }

  if (verbStart === -1) {
    // Fallback: emphasize first ~5 content words from clauseStart
    const fallback = s.slice(clauseStart).match(/^.{1,42}(?=\s|$)/);
    const end = fallback ? Math.min(len, clauseStart + fallback[0].length) : Math.min(len, clauseStart + 36);
    const out = [];
    if (clauseStart > 0) out.push({ start: 0, end: clauseStart, role: 'mod' });
    out.push({ start: clauseStart, end, role: 'spine' });
    if (end < len) out.push({ start: end, end: len, role: 'mod' });
    return out;
  }

  // Expand spine safely across [Subject .. Verb+CoreComplement] or split if appositive intervened
  const out = [];
  if (clauseStart > 0) out.push({ start: 0, end: clauseStart, role: 'mod' });
  if (subjEnd > clauseStart && verbStart > subjEnd) {
    out.push({ start: clauseStart, end: subjEnd, role: 'spine' });
    out.push({ start: subjEnd, end: verbStart, role: 'mod' });
    out.push({ start: verbStart, end: Math.min(len, verbEnd), role: 'spine' });
  } else {
    out.push({ start: clauseStart, end: Math.min(len, verbEnd), role: 'spine' });
  }
  if (verbEnd < len) {
    out.push({ start: verbEnd, end: len, role: 'mod' });
  }
  return out;
}

/**
 * Renders a sentence or paragraph segment with optional:
 * - Syntactic Backbone highlighting (.vt-spine / .vt-mod)
 * - Floating Ruby glossing (<ruby class="vt-ruby">word<rt class="vt-rt">...</rt></ruby>)
 * - Optional Deck Word radar underlining (data-deck-word="...")
 * - Target word emphasis (<mark>...</mark>) or cloze blank without spoiling target word's ZH!
 */
export function renderScaffoldedHtml(text, options = {}) {
  const {
    bolding = true,
    ruby = true,
    density = 'normal',
    excludeWords = [],
    customLexicon = {},
    deckWordMap = null,
    targetRegex = null,
    cloakTarget = false,
  } = options;

  const raw = String(text || '');
  if (!raw) return '';

  const excluded = buildExcludedSet(excludeWords);
  const glossary = getDynamicGlossary(customLexicon);
  const maxRuby = density === 'light' ? 2 : density === 'dense' ? 7 : 4;
  let rubyUsed = 0;
  const seenRubyWords = new Set();

  // Split into sentences while keeping whitespace
  const sentenceChunks = raw.split(/(?<=[.!?])\s+/);
  const htmlParts = [];

  for (let sIdx = 0; sIdx < sentenceChunks.length; sIdx++) {
    const sent = sentenceChunks[sIdx];
    const spans = bolding
      ? segmentSentenceSyntactic(sent)
      : [{ start: 0, end: sent.length, role: 'plain' }];

    let sentHtml = '';
    for (const seg of spans) {
      const slice = sent.slice(seg.start, seg.end);
      const innerHtml = decorateTextTokens(slice, {
        ruby,
        glossary,
        excluded,
        maxRuby,
        getRubyCount: () => rubyUsed,
        incRubyCount: () => {
          rubyUsed += 1;
        },
        seenRubyWords,
        deckWordMap,
        targetRegex,
        cloakTarget,
      });
      if (seg.role === 'spine') {
        sentHtml += `<span class="vt-spine">${innerHtml}</span>`;
      } else if (seg.role === 'mod') {
        sentHtml += `<span class="vt-mod">${innerHtml}</span>`;
      } else {
        sentHtml += innerHtml;
      }
    }
    htmlParts.push(sentHtml);
  }

  return htmlParts.join(' ');
}

function decorateTextTokens(fragment, ctx) {
  const tokenRe = /[A-Za-z][A-Za-z'-]{1,}|[^A-Za-z]+/g;
  const safeTargetRe = ctx.targetRegex
    ? new RegExp(ctx.targetRegex.source, ctx.targetRegex.flags.replace(/g/g, ''))
    : null;
  const out = [];
  let m;
  while ((m = tokenRe.exec(fragment)) !== null) {
    const tok = m[0];
    if (!/^[A-Za-z]/.test(tok)) {
      out.push(escapeHtmlSafe(tok));
      continue;
    }

    const lower = tok.toLowerCase();
    const safeTok = escapeHtmlSafe(tok);

    if (ctx.cloakTarget && safeTargetRe && safeTargetRe.test(tok)) {
      out.push('<mark>______</mark>');
      continue;
    }

    const isTargetWord = ctx.excluded.has(lower) || Boolean(safeTargetRe && safeTargetRe.test(tok));
    let inner = safeTok;

    // Subtle target mark inside non-cloaked examples
    if (safeTargetRe && safeTargetRe.test(tok)) {
      inner = `<mark>${safeTok}</mark>`;
    }

    // SRS Deck Word radar underline (for Reading Lab)
    const deckEntry = ctx.deckWordMap ? ctx.deckWordMap.get(lower) : null;
    if (deckEntry) {
      inner = `<span class="vt-deck-word vt-srs-${deckEntry.status || 'new'}" data-deck-word="${escapeHtmlSafe(deckEntry.word)}" data-card-id="${escapeHtmlSafe(deckEntry.id)}">${inner}</span>`;
    } else if (ctx.deckWordMap && tok.length >= 4 && !STOP_WORDS.has(lower)) {
      inner = `<span class="vt-tap-word" data-tap-word="${escapeHtmlSafe(tok)}">${inner}</span>`;
    }

    // Ruby annotation strictly on hard/C1-C2/domain words, never on target word or stop words
    if (
      ctx.ruby &&
      !isTargetWord &&
      !STOP_WORDS.has(lower) &&
      ctx.getRubyCount() < ctx.maxRuby &&
      !ctx.seenRubyWords.has(lower)
    ) {
      const gloss = ctx.glossary.get(lower);
      if (gloss) {
        ctx.seenRubyWords.add(lower);
        ctx.incRubyCount();
        out.push(`<ruby class="vt-ruby">${inner}<rt class="vt-rt">${escapeHtmlSafe(gloss)}</rt></ruby>`);
        continue;
      }
    }

    out.push(inner);
  }
  return out.join('');
}

/**
 * Optional BYOK LLM annotation following immersive-translate-mod Scheme 1 v6 prompt architecture.
 * Never runs unless user explicitly chooses a BYOK provider and pastes their own API key in Settings.
 */
export async function annotateParagraphWithBYOK(rawText, {
  provider = 'deepseek',
  apiKey = '',
  customUrl = '',
  model = '',
  bolding = true,
  ruby = true,
  density = 'normal',
  excludeWords = [],
  signal,
} = {}) {
  const key = String(apiKey || '').trim();
  if (!key) throw new Error('Missing BYOK API key');

  let url = String(customUrl || '').trim();
  let chosenModel = String(model || '').trim();
  if (provider === 'deepseek') {
    if (!url) url = 'https://api.deepseek.com/chat/completions';
    if (!chosenModel) chosenModel = 'deepseek-chat';
  } else if (provider === 'gemini') {
    if (!url) url = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
    if (!chosenModel) chosenModel = 'gemini-2.5-flash';
  } else {
    if (!url) url = 'https://api.openai.com/v1/chat/completions';
    if (!chosenModel) chosenModel = 'gpt-4o-mini';
  }

  const densityDesc = density === 'light' ? '1 to 2 words max' : density === 'dense' ? '5 to 8 words max' : '3 to 5 words max';
  const excludeNote = excludeWords.length ? `Strictly DO NOT annotate or translate: ${excludeWords.join(', ')}.` : '';

  const promptParts = [
    'You are an elite English reading coach providing cognitive scaffolding for English-first immersion.',
    'Transform ONLY with inline HTML scaffolds inside the original English text:',
  ];
  if (bolding) {
    promptParts.push(
      '1. Syntactic Backbone (<span class="vt-spine">...</span>):',
      '   - Wrap the core Subject + Verb + Core Complement (3 to 6 words per main clause) inside <span class="vt-spine">...</span>.',
      '   - Do NOT wrap long prepositional modifiers or subordinate clauses.'
    );
  }
  if (ruby) {
    promptParts.push(
      '2. Precision Word-Top Ruby (<ruby class="vt-ruby">word<rt class="vt-rt">简明中文</rt></ruby>):',
      `   - Annotate ONLY genuinely difficult CEFR C1/C2 or technical terms (${densityDesc} per paragraph).`,
      '   - <rt> MUST be strictly 2 to 4 Chinese characters, NO slashes, NO explanations.',
      '   - STRICTLY FORBIDDEN to annotate common A1-B2 words.'
    );
  }
  if (excludeNote) promptParts.push(`3. ${excludeNote}`);
  promptParts.push('4. Preserve 100% of original English words and punctuation. Return ONLY raw HTML (no markdown fences, no commentary).');

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    signal,
    body: JSON.stringify({
      model: chosenModel,
      messages: [
        { role: 'system', content: promptParts.join('\n') },
        { role: 'user', content: String(rawText || '').trim() },
      ],
      temperature: 0.1,
    }),
  });

  if (!res.ok) throw new Error(`LLM HTTP ${res.status}`);
  const data = await res.json();
  let reply = data?.choices?.[0]?.message?.content?.trim() || '';
  if (reply.startsWith('```')) {
    reply = reply.replace(/^```[a-zA-Z]*\s*/, '').replace(/```$/, '').trim();
  }
  if (!reply || !/[A-Za-z]{4,}/.test(reply)) throw new Error('Empty LLM response');

  // Sanitize strictly to safe inline scaffold tags
  const doc = new DOMParser().parseFromString(reply, 'text/html');
  const walkClean = (node) => {
    const frag = document.createDocumentFragment();
    for (const ch of Array.from(node.childNodes)) {
      if (ch.nodeType === Node.TEXT_NODE) {
        frag.appendChild(document.createTextNode(ch.nodeValue));
      } else if (ch.nodeType === Node.ELEMENT_NODE) {
        const tag = ch.tagName.toLowerCase();
        if (tag === 'b' || tag === 'strong' || (tag === 'span' && ch.classList.contains('vt-spine'))) {
          const sp = document.createElement('span');
          sp.className = 'vt-spine';
          sp.appendChild(walkClean(ch));
          frag.appendChild(sp);
        } else if (tag === 'ruby') {
          const rb = document.createElement('ruby');
          rb.className = 'vt-ruby';
          rb.appendChild(walkClean(ch));
          frag.appendChild(rb);
        } else if (tag === 'rt') {
          const rt = document.createElement('rt');
          rt.className = 'vt-rt';
          rt.textContent = (ch.textContent || '').trim().slice(0, 6);
          frag.appendChild(rt);
        } else {
          frag.appendChild(walkClean(ch));
        }
      }
    }
    return frag;
  };
  const wrap = document.createElement('div');
  wrap.appendChild(walkClean(doc.body));
  return wrap.innerHTML;
}

export function buildCuratedSampleArticles() {
  return [
    {
      id: 'angola-geo',
      title: 'Angola — Geography, Etymology & Economic Transition',
      domain: 'regions',
      source: 'Wikipedia · Etymology & Geography',
      sections: [
        {
          heading: 'Etymology & Early Diplomacy',
          paragraphs: [
            'The name Angola comes from the Portuguese colonial name Reino de Angola, which appeared as early as Paulo Dias de Novais\'s 1571 charter. Derived from the title ngola held by the kings of Ndongo, the designation persisted through centuries of maritime trade along the southern Atlantic littoral before gaining sovereign independence in 1975.',
            'Located on the western coast of Southern Africa, Angola borders Namibia to the south, the Democratic Republic of the Congo to the north, and Zambia to the east, while its oil-rich exclave of Cabinda lies separated to the north along the Congo estuary.',
          ],
        },
        {
          heading: 'Economy & Resource Structure',
          paragraphs: [
            'Despite holding fertile arable plateaus and vast mineral reserves of diamonds, iron ore, and offshore petroleum, prolonged civil insurgency historically disrupted rural agriculture and infrastructure. Subsequent economic reforms have gradually sought to mitigate dependency on crude exports and cultivate broader regional commerce.',
          ],
        },
      ],
    },
    {
      id: 'selenography-mare',
      title: 'Lunar Maria — Basaltic Flood Volcanism & Regolith Stratigraphy',
      domain: 'lunar',
      source: 'NASA / Selenography Survey',
      sections: [
        {
          heading: 'Origin & Morphology',
          paragraphs: [
            'The lunar maria are dark, extensive basaltic plains formed by ancient volcanic eruptions inside giant impact basins on the Moon. Because iron-rich basalt reflects far less sunlight than highlands composed of pale anorthosite, these low-albedo basins stand out vividly to terrestrial observers.',
            'Stratigraphic ejecta blankets and winding sinuous rilles across Mare Nectaris and Mare Serenitatis preserve radiometric records spanning nearly four billion years of solar-system bombardment, while rugged escarpments mark tectonic subsidence along basin rims.',
          ],
        },
      ],
    },
  ];
}
