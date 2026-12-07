/**
 * In-Card Cognitive Reading & Trans Micro-Gloss Engine (v0.21.0)
 * Adapts immersive-translate-mod's inline typography:
 *   1. Syntactic Backbone Emphasis (.vt-spine / .vt-mod): Subject + Finite Verb + Core Complement
 *   2. Unified Inline Ruby Micro-Gloss (<ruby class="vt-ruby"><rt class="vt-rt">...</rt></ruby>):
 *      - 'en' (default): EN -> EN plain-English synonym glossing for direct English comprehension
 *      - 'zh': concise 2-4 char ZH Trans gloss strictly over rare C1/C2/domain terms
 *      - 'off': disabled
 * Pure offline zero-latency implementation (strictly never spoils tested target words).
 */

import { LEXICON } from '../data/lexicon_enriched.js';

export const RUBY_COLOR_OPTIONS = [
  { id: '#10b981', labelZh: '翠绿', labelEn: 'Emerald' },
  { id: '#38bdf8', labelZh: '天蓝', labelEn: 'Sky' },
  { id: '#f59e0b', labelZh: '琥珀', labelEn: 'Amber' },
  { id: '#a78bfa', labelZh: '紫罗兰', labelEn: 'Violet' },
  { id: '#94a3b8', labelZh: '素灰', labelEn: 'Slate' },
];

// Curated C1/C2 & Domain Micro-Glossary with concise EN->EN synonyms + ZH Trans glosses
export const CEFR_C1_C2_GLOSSARY = {
  // Academic / Rhetoric C1-C2
  epistemology: { en: 'theory of knowing', zh: '认识论' },
  epistemological: { en: 'knowledge-based', zh: '认识论的' },
  paradigm: { en: 'model', zh: '范式' },
  paradigms: { en: 'models', zh: '范式' },
  ontological: { en: 'of being', zh: '本体论的' },
  ontology: { en: 'study of being', zh: '本体论' },
  immutable: { en: 'unchangeable', zh: '不可动摇' },
  anomalous: { en: 'unusual', zh: '反常的' },
  anomaly: { en: 'irregularity', zh: '异常' },
  anomalies: { en: 'irregularities', zh: '异常' },
  precipitate: { en: 'trigger suddenly', zh: '加速引发' },
  juxtaposition: { en: 'side-by-side', zh: '并列对照' },
  juxtapose: { en: 'compare', zh: '并列' },
  hypothesis: { en: 'working theory', zh: '假说' },
  hypotheses: { en: 'theories', zh: '假说' },
  scrutiny: { en: 'close review', zh: '严格审查' },
  scrutinize: { en: 'inspect', zh: '细审' },
  meticulous: { en: 'very careful', zh: '严谨细致' },
  meticulously: { en: 'carefully', zh: '严谨地' },
  elucidate: { en: 'clarify', zh: '阐明' },
  elucidated: { en: 'clarified', zh: '阐明了' },
  phenomena: { en: 'events', zh: '现象' },
  phenomenon: { en: 'event', zh: '现象' },
  substantiate: { en: 'prove', zh: '证实' },
  substantiated: { en: 'proven', zh: '证实了' },
  postulate: { en: 'assume', zh: '假定' },
  postulations: { en: 'assumptions', zh: '假定' },
  inertia: { en: 'inactivity', zh: '惰性' },
  assimilation: { en: 'absorption', zh: '同化' },
  assimilate: { en: 'absorb', zh: '同化' },
  corroborate: { en: 'confirm', zh: '确证' },
  corroboration: { en: 'proof', zh: '确证' },
  ubiquitous: { en: 'everywhere', zh: '无处不在' },
  ubiquity: { en: 'presence', zh: '普遍存在' },
  consensus: { en: 'agreement', zh: '共识' },
  ephemeral: { en: 'short-lived', zh: '短暂的' },
  pervasive: { en: 'widespread', zh: '遍布的' },
  dichotomy: { en: 'sharp split', zh: '二分对立' },
  delineate: { en: 'outline', zh: '界定' },
  delineated: { en: 'outlined', zh: '勾勒' },
  equivocal: { en: 'unclear', zh: '含糊' },
  unequivocal: { en: 'clear-cut', zh: '明确' },
  ameliorate: { en: 'improve', zh: '改善' },
  exacerbate: { en: 'worsen', zh: '恶化' },
  salient: { en: 'key / notable', zh: '显著的' },
  pragmatic: { en: 'practical', zh: '务实的' },
  concomitant: { en: 'accompanying', zh: '伴随的' },
  intrinsic: { en: 'built-in', zh: '内在的' },
  extrinsic: { en: 'external', zh: '外在的' },
  heuristic: { en: 'rule of thumb', zh: '启发式' },
  antithetical: { en: 'opposed', zh: '对立的' },
  quintessential: { en: 'classic', zh: '典型的' },
  idiosyncratic: { en: 'peculiar', zh: '特异的' },
  obfuscate: { en: 'obscure', zh: '混淆' },
  proliferate: { en: 'multiply', zh: '激增' },
  tenuous: { en: 'weak / thin', zh: '脆弱的' },
  esoteric: { en: 'obscure', zh: '深奥的' },
  vicissitudes: { en: 'ups & downs', zh: '变迁' },
  pedagogical: { en: 'teaching', zh: '教学法的' },
  precursor: { en: 'forerunner', zh: '先驱' },
  precursors: { en: 'forerunners', zh: '先驱' },
  catalyst: { en: 'spark / agent', zh: '催化剂' },
  divergence: { en: 'split', zh: '分歧' },
  convergence: { en: 'merging', zh: '趋同' },
  empirical: { en: 'observed', zh: '实证的' },
  plausible: { en: 'believable', zh: '合理的' },
  rudimentary: { en: 'basic', zh: '粗浅的' },
  unprecedented: { en: 'never seen', zh: '空前的' },
  indispensable: { en: 'essential', zh: '不可或缺' },
  culmination: { en: 'peak', zh: '顶点' },
  trajectory: { en: 'path / arc', zh: '轨迹' },
  mitigate: { en: 'reduce / ease', zh: '缓解' },
  mitigated: { en: 'reduced', zh: '缓解了' },
  perpetuate: { en: 'prolong', zh: '延续' },
  coalesce: { en: 'merge', zh: '聚拢' },
  predominantly: { en: 'mainly', zh: '主要地' },
  ostensibly: { en: 'apparently', zh: '表面上' },
  disseminate: { en: 'spread', zh: '传播' },
  nomenclature: { en: 'naming rules', zh: '命名法' },
  taxonomy: { en: 'classification', zh: '分类学' },
  etymology: { en: 'word origin', zh: '词源' },
  charter: { en: 'royal grant', zh: '特许状' },
  persisted: { en: 'endured', zh: '存续' },

  // Geopolitics / History / Geography
  sovereignty: { en: 'self-rule', zh: '主权' },
  sovereign: { en: 'self-ruled', zh: '主权国' },
  archipelago: { en: 'island chain', zh: '群岛' },
  enclave: { en: 'enclosed area', zh: '飞地' },
  exclave: { en: 'detached area', zh: '外飞地' },
  landlocked: { en: 'no sea coast', zh: '内陆的' },
  maritime: { en: 'sea-based', zh: '海上的' },
  littoral: { en: 'coastal', zh: '沿岸的' },
  peninsula: { en: 'sea tongue', zh: '半岛' },
  isthmus: { en: 'land bridge', zh: '地峡' },
  strait: { en: 'narrow sea', zh: '海峡' },
  tributary: { en: 'branch river', zh: '支流' },
  estuary: { en: 'river mouth', zh: '河口' },
  alluvial: { en: 'river-silt', zh: '冲积的' },
  plateau: { en: 'high flatland', zh: '高原' },
  plateaus: { en: 'highlands', zh: '高原' },
  topography: { en: 'terrain shape', zh: '地形' },
  topographic: { en: 'terrain', zh: '地形的' },
  equatorial: { en: 'near equator', zh: '赤道的' },
  meridian: { en: 'north-south line', zh: '子午线' },
  endemic: { en: 'native-only', zh: '特有的' },
  indigenous: { en: 'native', zh: '原住民' },
  colonial: { en: 'imperial', zh: '殖民的' },
  decolonization: { en: 'colonial exit', zh: '非殖民化' },
  autonomous: { en: 'self-governing', zh: '自治的' },
  insurgency: { en: 'rebellion', zh: '叛乱' },
  armistice: { en: 'truce', zh: '停战协定' },
  treaty: { en: 'formal pact', zh: '条约' },
  treaties: { en: 'pacts', zh: '条约' },
  arable: { en: 'farmable', zh: '可耕的' },
  agrarian: { en: 'farming', zh: '农业的' },
  pastoral: { en: 'herding', zh: '畜牧的' },
  subterranean: { en: 'underground', zh: '地下的' },
  periphery: { en: 'outer edge', zh: '边缘' },
  peripheral: { en: 'outer', zh: '周边的' },
  protectorate: { en: 'guided state', zh: '保护国' },
  annexation: { en: 'takeover', zh: '吞并' },
  annexed: { en: 'absorbed', zh: '吞并了' },
  ceded: { en: 'handed over', zh: '割让' },
  contiguous: { en: 'touching', zh: '毗邻的' },
  sparsely: { en: 'thinly', zh: '稀疏地' },
  sedimentary: { en: 'layered rock', zh: '沉积的' },
  arid: { en: 'very dry', zh: '干旱的' },
  'semi-arid': { en: 'dryish', zh: '半干旱' },
  precipitation: { en: 'rain / snow', zh: '降水' },
  commodities: { en: 'raw goods', zh: '大宗商品' },
  petroleum: { en: 'crude oil', zh: '石油' },
  refugees: { en: 'displaced', zh: '难民' },

  // Astronomy / Selenography / Physics
  luminosity: { en: 'true brightness', zh: '光度' },
  spectral: { en: 'light-band', zh: '光谱的' },
  spectrometer: { en: 'light sensor', zh: '光谱仪' },
  spectroscopy: { en: 'spectrum study', zh: '光谱学' },
  perturbation: { en: 'orbit shift', zh: '摄动' },
  perturbations: { en: 'orbit shifts', zh: '摄动' },
  eccentricity: { en: 'orbit stretch', zh: '偏心率' },
  perihelion: { en: 'nearest Sun', zh: '近日点' },
  aphelion: { en: 'farthest Sun', zh: '远日点' },
  nebula: { en: 'gas cloud', zh: '星云' },
  nebulae: { en: 'gas clouds', zh: '星云' },
  supergiant: { en: 'huge star', zh: '超巨星' },
  hypergiant: { en: 'giant star', zh: '特超巨星' },
  parallax: { en: 'angle shift', zh: '视差' },
  parsec: { en: '3.26 ly unit', zh: '秒差距' },
  declination: { en: 'sky latitude', zh: '赤纬' },
  ecliptic: { en: 'Sun path', zh: '黄道' },
  constellation: { en: 'star pattern', zh: '星座' },
  asterism: { en: 'star group', zh: '星群' },
  circumpolar: { en: 'never setting', zh: '拱极的' },
  accretion: { en: 'matter buildup', zh: '吸积' },
  nucleosynthesis: { en: 'element birth', zh: '核合成' },
  redshift: { en: 'light stretch', zh: '红移' },
  occultation: { en: 'sky eclipse', zh: '掩星' },
  albedo: { en: 'reflectivity', zh: '反照率' },
  regolith: { en: 'loose dust', zh: '月壤' },
  basalt: { en: 'lava rock', zh: '玄武岩' },
  basaltic: { en: 'volcanic', zh: '玄武岩的' },
  anorthosite: { en: 'pale crust rock', zh: '斜长岩' },
  breccia: { en: 'fused rock', zh: '角砾岩' },
  ejecta: { en: 'thrown debris', zh: '喷出物' },
  escarpment: { en: 'steep cliff', zh: '陡崖' },
  graben: { en: 'crust trough', zh: '地堑' },
  rille: { en: 'lava groove', zh: '月溪' },
  sinuous: { en: 'winding', zh: '蜿蜒的' },
  stratigraphy: { en: 'rock layers', zh: '地层学' },
  stratigraphic: { en: 'rock-layer', zh: '地层的' },
  selenography: { en: 'moon mapping', zh: '月面学' },
  radiometric: { en: 'decay-dated', zh: '放射性' },
  concentric: { en: 'same-center', zh: '同心的' },
  scarp: { en: 'cliff edge', zh: '崖壁' },

  // Computing
  deterministic: { en: 'predictable', zh: '确定性的' },
  asynchronous: { en: 'non-blocking', zh: '异步的' },
  idempotent: { en: 'repeatable', zh: '幂等的' },
  deprecated: { en: 'phased out', zh: '已弃用' },
  polymorphic: { en: 'multi-form', zh: '多态的' },
  latency: { en: 'delay', zh: '延迟' },
  throughput: { en: 'flow rate', zh: '吞吐量' },
  telemetry: { en: 'live metrics', zh: '遥测' },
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
  'state', 'city', 'coast', 'border', 'ocean', 'africa', 'europe', 'asia', 'america', 'republic',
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
  'recruited', 'appeared', 'spans', 'spanned', 'borders', 'lies',
]);

const PREPS = new Set([
  'in', 'on', 'at', 'by', 'to', 'of', 'for', 'from', 'with', 'without', 'as', 'into', 'through',
  'across', 'between', 'among', 'during', 'along', 'near', 'around', 'toward', 'towards', 'against',
  'which', 'that', 'who', 'where', 'when', 'while', 'although', 'though', 'because', 'since',
]);

let cachedGlossary = null;

function cleanMiniZhGloss(raw) {
  let s = String(raw || '').split(/[；;，,（(【\[]/)[0].trim();
  s = s.replace(/^[a-zA-Z]+\.\s*/, '').replace(/^的/, '').trim();
  if (!/[\u4e00-\u9fff]/.test(s)) return '';
  return s.length > 5 ? s.slice(0, 4) : s;
}

function cleanMiniEnGloss(raw) {
  let s = String(raw || '')
    .replace(/^(?:a|an|the|to|one|any|something)\s+/i, '')
    .split(/[;,.(]/)[0]
    .trim();
  const words = s.split(/\s+/).slice(0, 2).join(' ');
  if (!words || words.length > 15 || !/[a-zA-Z]{3,}/.test(words)) return '';
  return words.toLowerCase();
}

function getDynamicGlossary(customLexicon = {}) {
  if (cachedGlossary && (!customLexicon || !Object.keys(customLexicon).length)) {
    return cachedGlossary;
  }
  const map = new Map();
  for (const [k, v] of Object.entries(CEFR_C1_C2_GLOSSARY)) {
    map.set(k.toLowerCase(), { en: v.en, zh: v.zh });
  }
  for (const [word, entry] of Object.entries(LEXICON || {})) {
    const lw = String(word || '').toLowerCase();
    if (!lw || lw.length < 5 || lw.includes(' ') || STOP_WORDS.has(lw) || map.has(lw)) continue;
    const zh = cleanMiniZhGloss(entry?.ec?.[0]?.tran || '');
    const en = cleanMiniEnGloss(entry?.ee?.[0]?.tran || '');
    if (zh || en) {
      map.set(lw, { en, zh });
    }
  }
  for (const [word, entry] of Object.entries(customLexicon || {})) {
    const lw = String(word || '').toLowerCase();
    if (!lw || lw.length < 4 || lw.includes(' ') || STOP_WORDS.has(lw) || map.has(lw)) continue;
    const zh = cleanMiniZhGloss(entry?.ec?.[0]?.tran || '');
    const en = cleanMiniEnGloss(entry?.ee?.[0]?.tran || '');
    if (zh || en) {
      map.set(lw, { en, zh });
    }
  }
  if (!customLexicon || !Object.keys(customLexicon).length) {
    cachedGlossary = map;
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
 * Offline Syntactic Backbone segmenter: isolates Subject + Finite Verb + Core Complement.
 */
function segmentSentenceSyntactic(sentence) {
  const s = sentence;
  const len = s.length;
  if (len < 36) {
    return [{ start: 0, end: len, role: 'spine' }];
  }

  let clauseStart = 0;
  const commaMatch = s.match(/^([^,;:.!?]{8,68}),\s+(?=[A-Za-z"'([]{2,})/);
  if (commaMatch) {
    const prefix = commaMatch[1];
    const prefixHasFinite = /\b(is|are|was|were|has|have|had|became|created|declared|covers|borders)\b/i.test(prefix);
    const prefixSubord = /^(in|on|at|by|during|since|after|before|from|with|despite|although|though|while|when|where|as|for|between|flanked|located|situated|named|derived|originally|historically|geographically|chemically|physically)\b/i.test(prefix.trim());
    if (prefixSubord || !prefixHasFinite) {
      clauseStart = commaMatch[0].length;
    }
  }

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
    const openParens = (s.slice(clauseStart, absIdx).match(/\(/g) || []).length;
    const closeParens = (s.slice(clauseStart, absIdx).match(/\)/g) || []).length;
    if (openParens > closeParens) continue;

    wordsSeen += 1;
    if (wordsSeen >= 2 && (VERB_WORDS.has(lower) || (wordsSeen <= 8 && /(?:ates|izes|ifies|ed|ings?)$/i.test(lower) && !PREPS.has(lower) && beforeChar !== '- '))) {
      if (VERB_WORDS.has(lower) || /(?:ates|izes|ifies)$/i.test(lower) || /\b(?:was|were|is|are|has|have|had)\s+$/i.test(s.slice(Math.max(0, absIdx - 10), absIdx))) {
        verbStart = absIdx;
        verbEnd = absIdx + tok.length;
        const afterVerb = s.slice(verbEnd);
        const compMatch = afterVerb.match(/^(?:\s+[A-Za-z0-9'-]+){1,4}/);
        if (compMatch) {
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
    const fallback = s.slice(clauseStart).match(/^.{1,42}(?=\s|$)/);
    const end = fallback ? Math.min(len, clauseStart + fallback[0].length) : Math.min(len, clauseStart + 36);
    const out = [];
    if (clauseStart > 0) out.push({ start: 0, end: clauseStart, role: 'mod' });
    out.push({ start: clauseStart, end, role: 'spine' });
    if (end < len) out.push({ start: end, end: len, role: 'mod' });
    return out;
  }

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
 * Renders an example cue sentence with:
 * - Syntactic Backbone emphasis (.vt-spine / .vt-mod)
 * - Word-top Ruby micro-gloss (<ruby class="vt-ruby">) according to rubyMode: 'en' | 'zh' | 'off'
 * - Non-spoiler protection on target words (never annotates excludeWords/targetRegex)
 */
export function renderScaffoldedHtml(text, options = {}) {
  const {
    bolding = true,
    rubyMode = 'en', // 'en' | 'zh' | 'off'
    density = 'normal',
    excludeWords = [],
    customLexicon = {},
    targetRegex = null,
    cloakTarget = false,
  } = options;

  const raw = String(text || '');
  if (!raw) return '';

  const excluded = buildExcludedSet(excludeWords);
  const glossary = getDynamicGlossary(customLexicon);
  const maxRuby = density === 'light' ? 2 : density === 'dense' ? 6 : 4;
  const activeRubyMode = rubyMode === 'zh' || rubyMode === 'en' ? rubyMode : 'off';
  let rubyUsed = 0;
  const seenRubyWords = new Set();

  const sentenceChunks = raw.split(/(?<=[.!?])\s+/);
  const htmlParts = [];

  for (const sent of sentenceChunks) {
    const spans = bolding
      ? segmentSentenceSyntactic(sent)
      : [{ start: 0, end: sent.length, role: 'plain' }];

    let sentHtml = '';
    for (const seg of spans) {
      const slice = sent.slice(seg.start, seg.end);
      const innerHtml = decorateTextTokens(slice, {
        rubyMode: activeRubyMode,
        glossary,
        excluded,
        maxRuby,
        getRubyCount: () => rubyUsed,
        incRubyCount: () => {
          rubyUsed += 1;
        },
        seenRubyWords,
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
    if (safeTargetRe && safeTargetRe.test(tok)) {
      inner = `<mark>${safeTok}</mark>`;
    }

    if (
      ctx.rubyMode !== 'off' &&
      !isTargetWord &&
      !STOP_WORDS.has(lower) &&
      ctx.getRubyCount() < ctx.maxRuby &&
      !ctx.seenRubyWords.has(lower)
    ) {
      const entry = ctx.glossary.get(lower);
      const gloss = entry ? (ctx.rubyMode === 'en' ? entry.en : entry.zh) : '';
      if (gloss && gloss.toLowerCase() !== lower) {
        ctx.seenRubyWords.add(lower);
        ctx.incRubyCount();
        const rtCls = ctx.rubyMode === 'en' ? 'vt-rt vt-rt-en' : 'vt-rt vt-rt-zh';
        out.push(`<ruby class="vt-ruby">${inner}<rt class="${rtCls}">${escapeHtmlSafe(gloss)}</rt></ruby>`);
        continue;
      }
    }

    out.push(inner);
  }

  return out.join('');
}
