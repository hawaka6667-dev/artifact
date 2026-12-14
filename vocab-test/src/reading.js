/**
 * Clean Word-Top Ruby Micro-Gloss Engine (v0.22.0)
 * Applies lightweight superscript glosses (<ruby class="vt-ruby"><rt class="vt-rt">...</rt></ruby>)
 * over C1/C2 & domain context words without syntactic backbone clutter:
 *   - 'en' (default): EN -> EN plain-English synonym glosses for English immersion
 *   - 'zh': concise 2-4 char ZH Trans glosses
 *   - 'off': plain English text
 * Strictly excludes the tested target word and inflections so Stage 1/2 stays spoiler-free.
 */

import { LEXICON } from '../data/lexicon_enriched.js';

export const RUBY_COLOR_OPTIONS = [
  { id: '#10b981', labelZh: '翠绿', labelEn: 'Emerald' },
  { id: '#38bdf8', labelZh: '天蓝', labelEn: 'Sky' },
  { id: '#f59e0b', labelZh: '琥珀', labelEn: 'Amber' },
  { id: '#a78bfa', labelZh: '紫罗兰', labelEn: 'Violet' },
  { id: '#94a3b8', labelZh: '素灰', labelEn: 'Slate' },
];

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

  // Dreaming / Neurobiology / Systems
  neuromodulator: { en: 'brain chemical', zh: '神经调质' },
  postsynaptic: { en: 'receiving cell', zh: '突触后' },
  presynaptic: { en: 'sending cell', zh: '突触前' },
  subcortical: { en: 'deep-brain', zh: '皮层下' },
  thalamocortical: { en: 'thalamus-cortex', zh: '丘脑皮层' },
  noradrenergic: { en: 'adrenaline-like', zh: '去甲肾上腺能' },
  lucidity: { en: 'clear awareness', zh: '清明觉知' },
  atonia: { en: 'muscle slack', zh: '肌张力丧失' },
  synaptic: { en: 'junction', zh: '突触的' },
  cortical: { en: 'outer-brain', zh: '皮层的' },
  limbic: { en: 'emotion circuit', zh: '边缘系统的' },
  circadian: { en: '24-hour cycle', zh: '昼夜节律的' },
  metacognitive: { en: 'self-aware', zh: '元认知的' },
  variational: { en: 'approx. bound', zh: '变分的' },
  hippocampal: { en: 'memory hub', zh: '海马的' },
  homeostatic: { en: 'self-balancing', zh: '稳态的' },
  modulation: { en: 'gain control', zh: '调制' },
  oscillatory: { en: 'rhythmic wave', zh: '振荡的' },
  recombination: { en: 'remixing', zh: '重组' },
  desynchronized: { en: 'unaligned fast', zh: '去同步的' },
  neurotransmitter: { en: 'brain messenger', zh: '神经递质' },
  neurotransmitters: { en: 'brain signals', zh: '神经递质' },
  obliterated: { en: 'wiped out', zh: '消除殆尽' },
  obliterate: { en: 'wipe out', zh: '彻底消除' },
  lesion: { en: 'tissue damage', zh: '病灶损伤' },
  lesions: { en: 'tissue damage', zh: '局灶损伤' },
  forebrain: { en: 'front brain', zh: '前脑' },
  substrate: { en: 'underlying base', zh: '基础底物' },
  substrates: { en: 'neural bases', zh: '神经基底' },
  correlates: { en: 'linked markers', zh: '相关物' },
  amplitude: { en: 'wave height', zh: '振幅' },
  efficacy: { en: 'potency', zh: '效能' },
  inhibition: { en: 'suppression', zh: '抑制' },
  excitation: { en: 'activation', zh: '兴奋激活' },
  inhibitory: { en: 'suppressing', zh: '抑制性的' },
  excitatory: { en: 'activating', zh: '兴奋性的' },
  reactivation: { en: 're-firing', zh: '再激活' },
  transient: { en: 'brief burst', zh: '瞬态的' },
  transients: { en: 'brief bursts', zh: '瞬态信号' },
  propagating: { en: 'spreading out', zh: '传播中的' },
  manifestation: { en: 'visible sign', zh: '表现形式' },
  spontaneous: { en: 'self-arising', zh: '自发的' },
  autonomic: { en: 'involuntary', zh: '自主神经的' },
  visceral: { en: 'internal-organ', zh: '内脏的' },
  pathology: { en: 'disease state', zh: '病理学' },
  pathological: { en: 'abnormal', zh: '病理性的' },
  dorsal: { en: 'upper / back', zh: '背侧的' },
  ventral: { en: 'lower / front', zh: '腹侧的' },
  medial: { en: 'inner / mid', zh: '内侧的' },
  lateral: { en: 'outer side', zh: '外侧的' },
  anterior: { en: 'frontward', zh: '前部的' },
  posterior: { en: 'rearward', zh: '后部的' },
  afferent: { en: 'incoming signal', zh: '传入的' },
  efferent: { en: 'outgoing signal', zh: '传出的' },
  tonic: { en: 'steady baseline', zh: '持续张力的' },
  phasic: { en: 'bursting phase', zh: '时相性的' },
  synchrony: { en: 'aligned timing', zh: '同步性' },

  // Mathematics / LaTeX / Formal Notation
  asymptotic: { en: 'limiting growth', zh: '渐近的' },
  monotonic: { en: 'single-direction', zh: '单调的' },
  orthogonal: { en: 'right-angle', zh: '正交的' },
  orthonormal: { en: 'unit-orthogonal', zh: '标准正交的' },
  bijection: { en: '1-to-1 pairing', zh: '双射' },
  isomorphism: { en: 'structure match', zh: '同构' },
  isomorphic: { en: 'same structure', zh: '同构的' },
  surjective: { en: 'onto mapping', zh: '满射的' },
  injective: { en: 'one-to-one', zh: '单射的' },
  eigenvalue: { en: 'scaling factor', zh: '特征值' },
  eigenvalues: { en: 'scaling factors', zh: '特征值' },
  eigenvector: { en: 'invariant axis', zh: '特征向量' },
  covariance: { en: 'joint variance', zh: '协方差' },
  topological: { en: 'shape-invariant', zh: '拓扑的' },
  manifold: { en: 'curved space', zh: '流形' },
  discretization: { en: 'grid slicing', zh: '离散化' },
  quotient: { en: 'division ratio', zh: '商' },
  codomain: { en: 'target space', zh: '陪域' },
  quantifier: { en: 'scope operator', zh: '量词' },
  biconditional: { en: 'two-way logic', zh: '双条件' },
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
    if (zh || en) map.set(lw, { en, zh });
  }
  for (const [word, entry] of Object.entries(customLexicon || {})) {
    const lw = String(word || '').toLowerCase();
    if (!lw || lw.length < 4 || lw.includes(' ') || STOP_WORDS.has(lw) || map.has(lw)) continue;
    const zh = cleanMiniZhGloss(entry?.ec?.[0]?.tran || '');
    const en = cleanMiniEnGloss(entry?.ee?.[0]?.tran || '');
    if (zh || en) map.set(lw, { en, zh });
  }
  if (!customLexicon || !Object.keys(customLexicon).length) {
    cachedGlossary = map;
  }
  return map;
}

const NAMED_HTML_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ensp: ' ',
  emsp: ' ',
  thinsp: ' ',
  ndash: '–',
  mdash: '—',
  minus: '−',
  times: '×',
  divide: '÷',
  plusmn: '±',
  deg: '°',
  sup1: '¹',
  sup2: '²',
  sup3: '³',
  frac12: '½',
  frac14: '¼',
  frac34: '¾',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  hellip: '…',
  bull: '•',
  middot: '·',
  prime: '′',
  Prime: '″',
  le: '≤',
  ge: '≥',
  ne: '≠',
  approx: '≈',
  equiv: '≡',
  congruent: '≡',
  sim: '∼',
  prop: '∝',
  infin: '∞',
  sum: '∑',
  prod: '∏',
  radic: '√',
  int: '∫',
  part: '∂',
  nabla: '∇',
  forall: '∀',
  exist: '∃',
  isin: '∈',
  notin: '∉',
  sub: '⊂',
  sup: '⊃',
  cup: '∪',
  cap: '∩',
  and: '∧',
  or: '∨',
  not: '¬',
  rarr: '→',
  larr: '←',
  harr: '↔',
  uarr: '↑',
  darr: '↓',
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  epsilon: 'ε',
  zeta: 'ζ',
  eta: 'η',
  theta: 'θ',
  iota: 'ι',
  kappa: 'κ',
  lambda: 'λ',
  mu: 'μ',
  nu: 'ν',
  xi: 'ξ',
  omicron: 'ο',
  pi: 'π',
  rho: 'ρ',
  sigma: 'σ',
  tau: 'τ',
  upsilon: 'υ',
  phi: 'φ',
  chi: 'χ',
  psi: 'ψ',
  omega: 'ω',
  Alpha: 'Α',
  Beta: 'Β',
  Gamma: 'Γ',
  Delta: 'Δ',
  Theta: 'Θ',
  Lambda: 'Λ',
  Sigma: 'Σ',
  Phi: 'Φ',
  Psi: 'Ψ',
  Omega: 'Ω',
  eacute: 'é',
  egrave: 'è',
  ecirc: 'ê',
  euml: 'ë',
  aacute: 'á',
  agrave: 'à',
  acirc: 'â',
  auml: 'ä',
  iacute: 'í',
  igrave: 'ì',
  icirc: 'î',
  iuml: 'ï',
  oacute: 'ó',
  ograve: 'ò',
  ocirc: 'ô',
  ouml: 'ö',
  uacute: 'ú',
  ugrave: 'ù',
  ucirc: 'û',
  uuml: 'ü',
  ccedil: 'ç',
  ntilde: 'ñ',
};

/**
 * Decodes HTML named, decimal, and hex entities (including double-encoded cases like &amp;sup2;)
 * cleanly before HTML-escaping for DOM output.
 */
export function decodeHtmlEntities(str) {
  let out = String(str ?? '');
  if (!out) return '';
  for (let pass = 0; pass < 2; pass += 1) {
    if (!out.includes('&')) break;
    const next = out.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z][a-zA-Z0-9]{1,12});/g, (full, body) => {
      if (body[0] === '#') {
        const isHex = body[1] === 'x' || body[1] === 'X';
        const cp = parseInt(isHex ? body.slice(2) : body.slice(1), isHex ? 16 : 10);
        if (Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff) {
          return String.fromCodePoint(cp);
        }
        return full;
      }
      if (Object.prototype.hasOwnProperty.call(NAMED_HTML_ENTITIES, body)) {
        return NAMED_HTML_ENTITIES[body];
      }
      const lower = body.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(NAMED_HTML_ENTITIES, lower)) {
        return NAMED_HTML_ENTITIES[lower];
      }
      return full;
    });
    if (next === out) break;
    out = next;
  }
  return out.replace(/[\u00A0\u2009\u202F]/g, ' ');
}

function escapeHtmlSafe(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const CONTRAST_PIVOT_WORDS = new Set([
  'however', 'although', 'though', 'whereas', 'while', 'despite', 'unless',
  'nevertheless', 'nonetheless', 'conversely', 'instead', 'otherwise',
]);

const FLOW_PIVOT_WORDS = new Set([
  'therefore', 'moreover', 'furthermore', 'consequently', 'specifically',
  'importantly', 'notably', 'meanwhile', 'thus', 'hence', 'because', 'since',
]);

const LATIN_PHRASE_SRC =
  '(?:in\\s+vivo|in\\s+vitro|in\\s+situ|de\\s+novo|per\\s+se|vice\\s+versa|ad\\s+hoc|a\\s+priori|et\\s+al\\.?|e\\.g\\.,?|i\\.e\\.,?|viz\\.,?|vs\\.?)';
const CONTRAST_MULTI_SRC =
  '(?:in\\s+contrast|on\\s+the\\s+other\\s+hand|rather\\s+than|instead\\s+of|even\\s+though|even\\s+if|by\\s+contrast)';
const FLOW_MULTI_SRC =
  '(?:as\\s+a\\s+result|in\\s+addition|for\\s+example|for\\s+instance|due\\s+to|such\\s+as|in\\s+particular|as\\s+well\\s+as)';
const QUANT_METRIC_SRC =
  '(?:[<>≤≥≈±~]\\s*)?(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?(?:\\s*(?:%|°|Hz|kHz|ms|min|hrs?|days?|yrs?|years?|ly|km|nm|mm|mg|mV|µV|μV|th|st|nd|rd))?';
const QUANT_SIGNIFICANT_RE =
  /\d{2,}|[<>≤≥≈±~.,%°]|(?:Hz|kHz|ms|min|hrs?|days?|yrs?|years?|ly|km|nm|mm|mg|mV|µV|μV|th|st|nd|rd)$/i;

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
 * Renders an English sentence cleanly with decoded HTML entities, optional word-top Ruby micro-glosses,
 * optional bold/italic sentence-structure readability cues, and target-word highlighting or cloze masking.
 */
export function renderRubySentenceHtml(text, options = {}) {
  const {
    rubyMode = 'en', // 'en' | 'zh' | 'off'
    density = 'normal',
    excludeWords = [],
    customLexicon = {},
    targetRegex = null,
    cloakTarget = false,
    highlightTarget = true,
    structureHighlight = true,
  } = options;

  const decoded = decodeHtmlEntities(text).replace(/(\d),\s+(?=\d{3}\b)/g, '$1,');
  if (!decoded) return '';

  const excluded = buildExcludedSet(excludeWords);
  const glossary = getDynamicGlossary(customLexicon);
  const maxRuby = density === 'light' ? 2 : density === 'dense' ? 6 : 4;
  const activeRubyMode = rubyMode === 'zh' || rubyMode === 'en' ? rubyMode : 'off';
  const safeTargetRe = targetRegex
    ? new RegExp(targetRegex.source, targetRegex.flags.replace(/g/g, ''))
    : null;

  let rubyUsed = 0;
  const seenRubyWords = new Set();

  const renderWordToken = (tok, insideSubSpan, followingText = '') => {
    const lower = tok.toLowerCase();
    const safeTok = escapeHtmlSafe(tok);
    const startsProperCompound =
      /^[A-Z][\p{L}\p{M}]+$/u.test(tok) &&
      /^\s+[A-Z][\p{L}\p{M}]+(?:\s|$|[,.])/u.test(followingText);

    if (cloakTarget && safeTargetRe && safeTargetRe.test(tok)) {
      return '<mark>______</mark>';
    }

    const isTargetWord = excluded.has(lower) || Boolean(safeTargetRe && safeTargetRe.test(tok));
    let inner = safeTok;
    if (highlightTarget && safeTargetRe && safeTargetRe.test(tok)) {
      inner = `<mark>${safeTok}</mark>`;
    }

    if (
      activeRubyMode !== 'off' &&
      !isTargetWord &&
      !startsProperCompound &&
      !STOP_WORDS.has(lower) &&
      rubyUsed < maxRuby &&
      !seenRubyWords.has(lower)
    ) {
      const entry = glossary.get(lower);
      const gloss = entry ? (activeRubyMode === 'en' ? entry.en : entry.zh) : '';
      if (gloss && gloss.toLowerCase() !== lower) {
        seenRubyWords.add(lower);
        rubyUsed += 1;
        const rtCls = activeRubyMode === 'en' ? 'vt-rt vt-rt-en' : 'vt-rt vt-rt-zh';
        inner = `<ruby class="vt-ruby">${inner}<rt class="${rtCls}">${escapeHtmlSafe(gloss)}</rt></ruby>`;
      }
    }

    if (structureHighlight && !isTargetWord && !insideSubSpan) {
      if (CONTRAST_PIVOT_WORDS.has(lower)) {
        return `<strong class="vt-conn vt-conn-contrast">${inner}</strong>`;
      }
      if (FLOW_PIVOT_WORDS.has(lower)) {
        return `<strong class="vt-conn vt-conn-flow">${inner}</strong>`;
      }
    }
    return inner;
  };

  if (!structureHighlight) {
    const tokenRe = /[\p{L}][\p{L}\p{M}'-]*|[^\p{L}]+/gu;
    const out = [];
    let m;
    while ((m = tokenRe.exec(decoded)) !== null) {
      const tok = m[0];
      out.push(/^\p{L}/u.test(tok) ? renderWordToken(tok, false, decoded.slice(tokenRe.lastIndex)) : escapeHtmlSafe(tok));
    }
    return out.join('');
  }

  const inlineRe = new RegExp(
    `(\\b${LATIN_PHRASE_SRC}(?![\\p{L}\\p{M}]))|(\\b${CONTRAST_MULTI_SRC}\\b)|(\\b${FLOW_MULTI_SRC}\\b)|(${QUANT_METRIC_SRC}(?![A-Za-z0-9]))|([\\p{L}][\\p{L}\\p{M}'-]*)|([^\\p{L}\\d<>≤≥≈±~]+|.)`,
    'giu'
  );

  const renderInlineRun = (segment, insideSubSpan) => {
    const out = [];
    inlineRe.lastIndex = 0;
    let m;
    while ((m = inlineRe.exec(segment)) !== null) {
      const [full, latinTok, contrastMultiTok, flowMultiTok, quantTok, wordTok] = m;
      if (latinTok && !(safeTargetRe && safeTargetRe.test(full))) {
        out.push(`<em class="vt-latin">${escapeHtmlSafe(full)}</em>`);
      } else if (contrastMultiTok && !(safeTargetRe && safeTargetRe.test(full))) {
        out.push(`<strong class="vt-conn vt-conn-contrast">${escapeHtmlSafe(full)}</strong>`);
      } else if (flowMultiTok && !(safeTargetRe && safeTargetRe.test(full))) {
        out.push(`<strong class="vt-conn vt-conn-flow">${escapeHtmlSafe(full)}</strong>`);
      } else if (quantTok) {
        if (cloakTarget && safeTargetRe && safeTargetRe.test(full)) {
          out.push('<mark>______</mark>');
        } else if (QUANT_SIGNIFICANT_RE.test(full)) {
          out.push(`<span class="vt-num">${escapeHtmlSafe(full)}</span>`);
        } else {
          out.push(escapeHtmlSafe(full));
        }
      } else if (wordTok) {
        out.push(renderWordToken(full, insideSubSpan, segment.slice(inlineRe.lastIndex)));
      } else {
        out.push(escapeHtmlSafe(full));
      }
    }
    return out.join('');
  };

  const parts = [];
  let cursor = 0;
  const leadMatch = decoded.match(/^((?:Explanation|Summary|Note|Example|Definition|Tip|Context)\s*:)/);
  if (leadMatch && !(safeTargetRe && safeTargetRe.test(leadMatch[1]))) {
    parts.push(`<strong class="vt-lead">${escapeHtmlSafe(leadMatch[1])}</strong>`);
    cursor = leadMatch[1].length;
  }

  const rest = decoded.slice(cursor);
  const spanRe = /(\([^()\n]{1,75}\))|("[^"\n]{1,65}"|“[^”\n]{1,65}”)/g;
  let lastIdx = 0;
  let sm;
  while ((sm = spanRe.exec(rest)) !== null) {
    if (sm.index > lastIdx) {
      parts.push(renderInlineRun(rest.slice(lastIdx, sm.index), false));
    }
    const [full, parenSpan] = sm;
    if (parenSpan) {
      parts.push(`<span class="vt-paren">${renderInlineRun(full, true)}</span>`);
    } else {
      parts.push(`<em class="vt-quote">${renderInlineRun(full, true)}</em>`);
    }
    lastIdx = spanRe.lastIndex;
  }
  if (lastIdx < rest.length) {
    parts.push(renderInlineRun(rest.slice(lastIdx), false));
  }

  return parts.join('');
}
