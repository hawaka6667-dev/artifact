/**
 * Multi-discipline dynamic corpus engine for rapid domain vocabulary mastery & live enrichment.
 * Routes each vocabulary book and custom import to its discipline-matched open CORS corpora:
 *  - Geopolitics / Regions: Wikipedia Sections (Etymology/Geography/History) · Wikivoyage · History SE · OpenAlex (Social/Geo)
 *  - Lunar / Astronomy: NASA · Astronomy SE · Space SE · OpenAlex (Physics/Planetary) · Wikipedia
 *  - Math / Bio / Med / Chem / CS / History / Econ: StackExchange · Lean 4 Docs · PubMed · PubChem · OpenAlex · FreeDict · Wikipedia
 */

import { decodeHtmlEntities } from './reading.js?v=0.29.2';

export const BOOK_TO_DOMAIN = {
  astro: 'astro',
  lunar: 'lunar',
  regions: 'regions',
  neuro: 'neuro',
  latex: 'math',
  claude: 'cs',
  meteo: 'meteo',
  academic: 'academic',
};

export const DOMAIN_PROFILES = {
  regions: {
    id: 'regions',
    shortLabel: 'Geopolitics & Geo',
    sourceTag: 'Wiki Geo/Etym · Wikivoyage · History SE',
    label: '国家地理与政区 (Wiki 地缘/词源 · Wikivoyage · History SE)',
    hint: 'geography country history territory',
    seSites: ['history', 'politics'],
    useWikiSections: ['Culture', 'Sports', 'Geography', 'Etymology', 'Name', 'History', 'Economy'],
    useWikivoyage: true,
    oaField: '33',
  },
  lunar: {
    id: 'lunar',
    shortLabel: 'Lunar Geology',
    sourceTag: 'NASA · Astro SE · IAU/Selenography',
    label: '月球与行星地质 (NASA · Astro SE · OpenAlex)',
    hint: 'moon lunar geology crater mare',
    seSites: ['astronomy', 'space'],
    useNasa: true,
    useWikiSections: ['Geology', 'Description', 'Names', 'Physical geography'],
    oaField: '31',
  },
  astro: {
    id: 'astro',
    shortLabel: 'Astronomy',
    sourceTag: 'NASA · Astro SE · Space SE · ApJ',
    label: '天体物理与深空 (NASA · Astro SE · Space SE)',
    hint: 'astronomy star galaxy nebula orbit',
    seSites: ['astronomy', 'space'],
    useNasa: true,
    useWikiSections: ['History', 'Properties', 'Observation', 'Visibility'],
    oaField: '31',
  },
  math: {
    id: 'math',
    shortLabel: 'Mathematics',
    sourceTag: 'Math SE · Lean 4 Docs · Wikipedia · OpenAlex',
    label: '数学 (Math SE · Lean 4 Docs · Wikipedia · OpenAlex)',
    hint: 'mathematics theorem proof topology',
    seSites: ['math'],
    useLeanDocs: true,
    useWikiSections: ['Definition', 'Properties', 'History', 'Applications'],
    oaField: '26',
  },
  bio: {
    id: 'bio',
    shortLabel: 'Biology',
    sourceTag: 'Biology SE · PubMed · OpenAlex',
    label: '生物学 (Biology SE · PubMed · OpenAlex)',
    hint: 'biology cell protein genetics',
    seSites: ['biology'],
    usePubMed: true,
    useWikiSections: ['Function', 'Structure', 'Mechanism', 'Evolution'],
    oaField: '13',
  },
  med: {
    id: 'med',
    shortLabel: 'Medicine',
    sourceTag: 'Medical SE · PubMed · PubChem',
    label: '医学 (Medical SE · PubMed · PubChem)',
    hint: 'medicine clinical pathology therapy',
    seSites: ['medicalsciences', 'biology'],
    usePubMed: true,
    usePubChem: true,
    useWikiSections: ['Medical uses', 'Mechanism', 'Pathophysiology', 'History'],
    oaField: '27',
  },
  neuro: {
    id: 'neuro',
    shortLabel: 'Neuro & Dream',
    sourceTag: 'PubMed · OpenAlex Neuro/Psych · Wiki',
    label: '梦境与神经科学 (PubMed · Neuro/Psych · Biology SE)',
    hint: 'neuroscience dream sleep cognitive brain',
    seSites: ['biology', 'medicalsciences', 'cogsci'],
    usePubMed: true,
    useWikiSections: ['Function', 'Anatomy', 'Mechanism', 'Sleep', 'Theory'],
    oaField: '28',
  },
  chem: {
    id: 'chem',
    shortLabel: 'Chemistry',
    sourceTag: 'PubChem · Chemistry SE · OpenAlex',
    label: '化学 (PubChem · Chemistry SE · OpenAlex)',
    hint: 'chemistry molecule reaction synthesis',
    seSites: ['chemistry'],
    usePubChem: true,
    useWikiSections: ['Structure', 'Reactions', 'Production', 'Properties'],
    oaField: '16',
  },
  cs: {
    id: 'cs',
    shortLabel: 'CS / Rhetoric',
    sourceTag: 'StackOverflow · CS SE · Lean 4 Docs',
    label: '计算机与表达 (StackOverflow · CS SE · Lean 4 Docs)',
    hint: 'algorithm software distributed computing',
    seSites: ['stackoverflow', 'cs', 'english'],
    useLeanDocs: true,
    useFreeDict: true,
    oaField: '17',
  },
  history: {
    id: 'history',
    shortLabel: 'History & Culture',
    sourceTag: 'History SE · Wiki History/Etym · OpenAlex',
    label: '历史与人文 (History SE · Wiki 历史 · OpenAlex)',
    hint: 'history civilization empire culture',
    seSites: ['history'],
    useWikiSections: ['History', 'Origins', 'Background', 'Legacy'],
    oaField: '12',
  },
  econ: {
    id: 'econ',
    shortLabel: 'Economics',
    sourceTag: 'Economics SE · OpenAlex · Wiki',
    label: '经济与金融 (Economics SE · OpenAlex · Wiki)',
    hint: 'economics trade fiscal monetary market',
    seSites: ['economics'],
    useWikiSections: ['Theory', 'Overview', 'History', 'Criticism'],
    oaField: '20',
  },
  general: {
    id: 'general',
    shortLabel: 'Domain Import',
    sourceTag: 'OpenAlex · FreeDict · Wikipedia',
    label: '通用学术 / 自定义领域 (FreeDict · OpenAlex · Wiki)',
    hint: '',
    seSites: [],
    useFreeDict: true,
    oaField: '',
  },
  meteo: {
    id: 'meteo',
    shortLabel: 'Atmosphere & Meteo',
    sourceTag: 'WMO Cloud Atlas · NASA · Earth/Astro SE',
    label: '大气分层、WMO云属与观星气象 (WMO · NASA · Earth/Astro SE)',
    hint: 'atmosphere meteorology clouds optical depth skyglow',
    seSites: ['astronomy', 'earthscience', 'physics'],
    useNasa: true,
    useWikiSections: ['Formation', 'Appearance', 'Observation', 'Forecasting', 'Properties', 'Etymology'],
    oaField: '19',
  },
  academic: {
    id: 'academic',
    shortLabel: 'Academic Research',
    sourceTag: 'OpenAlex · Academia/Stats/Phil SE · Wiki',
    label: '学术研究核心词汇 (OpenAlex · CrossValidated · Academia SE · Wiki)',
    hint: 'research methodology statistical inference peer review',
    seSites: ['academia', 'stats', 'philosophy'],
    useWikiSections: ['Definition', 'Overview', 'Methodology', 'Properties', 'Theory', 'History', 'Criticism'],
    oaField: '',
  },
};

const SHORT_JOURNAL = {
  'Journal of Geophysical Research Planets': 'JGR Planets',
  'Monthly Notices of the Royal Astronomical Society': 'MNRAS',
  'Astronomy and Astrophysics': 'A&A',
  'The Astrophysical Journal': 'ApJ',
  'Planetary and Space Science': 'Planet. Space Sci.',
  'Earth and Planetary Science Letters': 'EPSL',
};

const SE_LABELS = {
  astronomy: 'Astronomy SE',
  space: 'Space SE',
  math: 'Math SE',
  biology: 'Biology SE',
  chemistry: 'Chemistry SE',
  medicalsciences: 'Medical SE',
  stackoverflow: 'StackOverflow',
  cs: 'CS SE',
  cogsci: 'CogSci SE',
  history: 'History SE',
  politics: 'Politics SE',
  english: 'English SE',
  economics: 'Economics SE',
  academia: 'Academia SE',
  stats: 'CrossValidated',
  philosophy: 'Philosophy SE',
};

const BAD_SENTENCE_RE = /https?:\/\/|www\.|[{}$\\]|copyright|credit:|nasa\.gov|doi:|arxiv:|figure\s+\d|table\s+\d|section\s+\d|\[\d+\]|et al\.|we\s+(?:propose|present|investigate|examine)|in\s+this\s+(?:paper|study)|^what\s|^how\s|^why\s|\ba\.?k\.?a\.?$/i;

const LEAN_DOC_BASE = 'https://raw.githubusercontent.com/leanprover/reference-manual/main/';
const LEAN_DOC_RULES = [
  { re: /\bnatural numbers?\b|\bnat\b/i, path: 'Manual/BasicTypes/Nat.lean', page: 'Basic-Types/Natural-Numbers/' },
  { re: /\bintegers?\b|\bint\b/i, path: 'Manual/BasicTypes/Int.lean', page: 'Basic-Types/Integers/' },
  { re: /\bpropositions?\b|\blogic(?:al)?\b|\bquantifiers?\b/i, path: 'Manual/BasicProps.lean', page: 'Basic-Propositions/' },
  { re: /\bdefinitions?\b|\btheorems?\b|\baxioms?\b/i, path: 'Manual/Defs.lean', page: 'Definitions/' },
  { re: /\bproofs?\b|\bproof term\b|\bprovability\b|\bentailment\b|\btactics?\b/i, path: 'Manual/Tactics.lean', page: 'Tactic-Proofs/' },
  { re: /\btypes?\b|\bdependent\b|\binductive\b|\bsubtype\b|\bquotient\b/i, path: 'Manual/Types.lean', page: 'The-Type-System/' },
  { re: /\bfunctors?\b|\bmonads?\b|\bapplicative\b|\bdo notation\b/i, path: 'Manual/Monads.lean', page: 'Functors___-Monads-and--do--Notation/' },
  { re: /\bsyntax\b|\bnotations?\b|\bmacros?\b|\boperators?\b|\bprecedence\b/i, path: 'Manual/NotationsMacros.lean', page: 'Notations-and-Macros/' },
  { re: /\bcoercions?\b/i, path: 'Manual/Coercions.lean', page: 'Coercions/' },
  { re: /\bnamespaces?\b|\bsections?\b/i, path: 'Manual/Namespaces.lean', page: 'Namespaces-and-Sections/' },
  { re: /\bterms?\b|\bexpressions?\b/i, path: 'Manual/Terms.lean', page: 'Terms/' },
];

const leanDocTextCache = new Map();

function stripMarkup(raw) {
  const noTags = String(raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\$\$[^$]+\$\$|\$[^$]{1,60}\$/g, ' ');
  return decodeHtmlEntities(noTags)
    .replace(/\s+/g, ' ')
    .trim();
}

function buildWordRegex(word) {
  const norm = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\-/g, '[- ]').replace(/\\ /g, '\\s+');
  return new RegExp(`(?<![A-Za-z])${norm}(?:s|es|ed|d|ing)?(?![A-Za-z])`, 'i');
}

function pickCleanSentences(blob, word, maxCount = 2, maxLength = 200) {
  const txt = stripMarkup(blob);
  const re = buildWordRegex(word);
  const out = [];
  for (const s of txt.split(/(?<=[.!?])\s+/)) {
    const t = s.trim();
    if (t.length < 32 || t.length > maxLength) continue;
    if (t.endsWith('?') || BAD_SENTENCE_RE.test(t)) continue;
    if (!/^[A-Z"'([]/.test(t) || !/[.!]$/.test(t)) continue;
    if (!re.test(t)) continue;
    out.push(t);
    if (out.length >= maxCount) break;
  }
  return out;
}

function stripLeanMarkup(raw) {
  return String(raw || '')
    .replace(/\/-[\s\S]*?-\//g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/:::.*$/gm, ' ')
    .replace(/#.*$/gm, ' ')
    .replace(/\{[A-Za-z][^}]*\}\s*(`[^`]*`|\[[^\]]*\])/g, '$1')
    .replace(/\{[A-Za-z][^}]*\}/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\[\s*([^\]]+)\]/g, '$1')
    .replace(/\*\*|__|\*|_/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchJsonSafe(url, timeoutMs = 6500) {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchTextSafe(url, timeoutMs = 6500) {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return '';
    return await res.text();
  } catch {
    return '';
  }
}

export async function translateEnToZh(text) {
  const clean = String(text || '').trim();
  if (!clean) return '';
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-CN&dt=t&q=${encodeURIComponent(clean)}`;
  const data = await fetchJsonSafe(url, 5500);
  if (!Array.isArray(data?.[0])) return '';
  return data[0].map((seg) => seg?.[0] || '').join('').trim();
}

async function queryFreeDict(word) {
  if (/\s/.test(word)) return { ipa: '', ee: [], examples: [] };
  const data = await fetchJsonSafe(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`);
  if (!Array.isArray(data) || !data[0]) return { ipa: '', ee: [], examples: [] };
  const entry = data[0];
  let ipa = (entry.phonetic || '').replace(/^\/|\/$/g, '');
  if (!ipa && Array.isArray(entry.phonetics)) {
    ipa = (entry.phonetics.find((p) => p.text)?.text || '').replace(/^\/|\/$/g, '');
  }
  const ee = [];
  const examples = [];
  for (const m of entry.meanings || []) {
    for (const d of (m.definitions || []).slice(0, 2)) {
      if (d.definition && ee.length < 2) {
        ee.push({ pos: m.partOfSpeech || '', tran: d.definition });
      }
      if (d.example) {
        for (const s of pickCleanSentences(d.example, word, 1)) {
          examples.push({ source: 'FreeDict', en: s, zh: '' });
        }
      }
    }
  }
  return { ipa, ee, examples: examples.slice(0, 2) };
}

async function queryNasa(word, domainHint) {
  const q = /\s/.test(word) ? word : `${word} ${(domainHint || 'space').split(/\s+/)[0]}`;
  const data = await fetchJsonSafe(`https://images-api.nasa.gov/search?q=${encodeURIComponent(q)}&media_type=image&page_size=5`);
  const out = [];
  for (const it of data?.collection?.items || []) {
    const desc = it?.data?.[0]?.description || '';
    for (const s of pickCleanSentences(desc, word, 1)) {
      out.push({ source: 'NASA', en: s, zh: '' });
      if (out.length >= 2) return out;
    }
  }
  return out;
}

async function queryPubChem(word) {
  const data = await fetchJsonSafe(
    `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(word)}/description/JSON`
  );
  const infos = data?.InformationList?.Information || [];
  const out = [];
  for (const info of infos) {
    if (!info.Description) continue;
    for (const s of pickCleanSentences(info.Description, word, 2)) {
      out.push({ source: 'PubChem', en: s, zh: '' });
      if (out.length >= 2) return out;
    }
  }
  return out;
}

async function queryPubMed(word) {
  const search = await fetchJsonSafe(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${encodeURIComponent(word)}[Title/Abstract]&retmax=3&retmode=json`
  );
  const ids = search?.esearchresult?.idlist || [];
  if (!ids.length) return [];
  const xml = await fetchTextSafe(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=${ids.slice(0, 2).join(',')}&retmode=xml`
  );
  if (!xml) return [];
  const abstracts = Array.from(xml.matchAll(/<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/g)).map((m) => m[1]);
  const out = [];
  for (const ab of abstracts) {
    for (const s of pickCleanSentences(ab, word, 1)) {
      out.push({ source: 'PubMed', en: s, zh: '' });
      if (out.length >= 2) return out;
    }
  }
  return out;
}

async function queryStackExchange(word, sites) {
  const out = [];
  for (const site of (sites || []).slice(0, 2)) {
    const data = await fetchJsonSafe(
      `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=votes&q=${encodeURIComponent(word)}&site=${site}&pagesize=3&filter=withbody`
    );
    const label = SE_LABELS[site] || site;
    for (const it of data?.items || []) {
      for (const s of pickCleanSentences(it.body || '', word, 1)) {
        out.push({ source: label, en: s, zh: '' });
        if (out.length >= 2) return out;
      }
    }
  }
  return out;
}

export async function queryLeanDocs(word) {
  const rule = LEAN_DOC_RULES.find((entry) => entry.re.test(word));
  if (!rule) return [];
  let textPromise = leanDocTextCache.get(rule.path);
  if (!textPromise) {
    textPromise = fetchTextSafe(`${LEAN_DOC_BASE}${rule.path}`, 15000).then((raw) => stripLeanMarkup(raw));
    leanDocTextCache.set(rule.path, textPromise);
  }
  const prose = await textPromise;
  if (!prose) return [];
  const searchTerms = Array.from(new Set([
    word,
    ...word.toLowerCase().split(/\s+/).filter((term) => !/^(?:number|numbers|set|operator|function|of|the)$/.test(term)),
  ]));
  const seen = new Set();
  const out = [];
  for (const term of searchTerms) {
    for (const sentence of pickCleanSentences(prose, term, 2, 320)) {
      const key = sentence.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        source: 'Lean 4 Docs',
        en: sentence,
        zh: '',
        pageUrl: `https://lean-lang.org/doc/reference/latest/${rule.page}`,
      });
      if (out.length >= 2) return out;
    }
  }
  return out;
}

async function queryOpenAlex(word, oaField, domainHint) {
  const firstTag = (domainHint || '').trim().split(/\s+/).slice(0, 2).join(' ');
  const q = firstTag ? `${word} ${firstTag}` : word;
  const flt = oaField ? `&filter=primary_topic.field.id:${oaField}` : '';
  const data = await fetchJsonSafe(
    `https://api.openalex.org/works?search=${encodeURIComponent(q)}${flt}&per-page=6&select=id,abstract_inverted_index,primary_location`
  );
  const out = [];
  for (const work of data?.results || []) {
    const inv = work.abstract_inverted_index;
    if (!inv) continue;
    const slots = [];
    for (const [tok, idxs] of Object.entries(inv)) {
      for (const idx of idxs) {
        if (idx < 240) slots[idx] = tok;
      }
    }
    const abstract = slots.filter(Boolean).join(' ');
    const rawName = work?.primary_location?.source?.display_name || '';
    const landingUrl = String(work?.primary_location?.landing_page_url || '');
    if (/zenodo|ssrn|hal\.science/i.test(`${rawName} ${landingUrl}`)) continue;
    const isArxiv = /arxiv\.org|e-print/i.test(`${rawName} ${landingUrl}`);
    const source = isArxiv
      ? 'arXiv'
      : SHORT_JOURNAL[rawName] || (rawName && rawName.length <= 20 && !/zenodo|hal|ssrn/i.test(rawName) ? rawName : 'OpenAlex');
    for (const s of pickCleanSentences(abstract, word, 1)) {
      out.push({
        source,
        en: s,
        zh: '',
        pageUrl: landingUrl || (work?.id ? String(work.id) : ''),
      });
      if (out.length >= 2) return out;
    }
  }
  return out;
}

async function queryWikiSections(word, targetSections = []) {
  if (!targetSections.length) return [];
  const slug = encodeURIComponent(word.trim().replace(/\s+/g, '_'));
  const data = await fetchJsonSafe(
    `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&titles=${slug}&redirects=1&origin=*&format=json`,
    7000
  );
  const pages = data?.query?.pages || {};
  let extract = '';
  for (const pg of Object.values(pages)) {
    if (pg?.extract) {
      extract = pg.extract;
      break;
    }
  }
  if (!extract) return [];
  const sections = {};
  let cur = 'Lead';
  let buf = [];
  for (const line of extract.split('\n')) {
    const m = line.trim().match(/^==+\s*(.*?)\s*==+$/);
    if (m) {
      if (buf.length) sections[cur] = buf.join(' ');
      cur = m[1].trim();
      buf = [];
    } else if (line.trim()) {
      buf.push(line.trim());
    }
  }
  if (buf.length) sections[cur] = buf.join(' ');

  const out = [];
  for (const target of targetSections) {
    const hitKey = Object.keys(sections).find((k) => k.toLowerCase() === target.toLowerCase() || k.toLowerCase().includes(target.toLowerCase()));
    if (!hitKey) continue;
    for (const s of pickCleanSentences(sections[hitKey], word, 1)) {
      out.push({ source: `Wiki · ${target}`, en: s, zh: '' });
    }
    if (out.length >= 3) break;
  }
  return out;
}

async function queryWikivoyage(word) {
  const slug = encodeURIComponent(word.trim().replace(/\s+/g, '_'));
  const data = await fetchJsonSafe(`https://en.wikivoyage.org/api/rest_v1/page/summary/${slug}`);
  if (!data?.extract || data.type === 'disambiguation') return [];
  return pickCleanSentences(data.extract, word, 1).map((s) => ({ source: 'Wikivoyage', en: s, zh: '' }));
}

async function queryWiki(word) {
  const slug = encodeURIComponent(word.trim().replace(/\s+/g, '_'));
  const data = await fetchJsonSafe(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`);
  if (data?.extract && data.type !== 'disambiguation') {
    const sents = pickCleanSentences(data.extract, word, 2);
    if (sents.length) {
      return {
        summary: data.description || sents[0] || '',
        examples: sents.map((s) => ({
          source: 'Wikipedia',
          en: s,
          zh: '',
          pageUrl: data.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${slug}`,
        })),
      };
    }
  }

  const search = await fetchJsonSafe(
    `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(word)}&gsrlimit=3&prop=extracts&exintro=1&explaintext=1&redirects=1&origin=*&format=json`,
    7000
  );
  const terms = word.toLowerCase().split(/[\s-]+/).filter((term) => term.length >= 3);
  const pages = Object.values(search?.query?.pages || {}).sort((a, b) => (a.index || 99) - (b.index || 99));
  for (const page of pages) {
    const title = String(page.title || '');
    const extract = String(page.extract || '');
    const relevantTerms = terms.filter((term) =>
      `${title} ${extract}`.toLowerCase().includes(term)
    );
    if (!relevantTerms.length) continue;
    const candidates = relevantTerms.flatMap((term) => pickCleanSentences(extract, term, 1));
    const sentence = candidates.find(Boolean);
    if (!sentence) continue;
    const pageUrl = `https://en.wikipedia.org/?curid=${page.pageid}`;
    return {
      summary: sentence,
      examples: [{ source: 'Wikipedia', en: sentence, zh: '', pageUrl }],
    };
  }
  return { summary: '', examples: [] };
}

/**
 * Dynamically routes to the discipline-matched public corpora for any vocabulary book or custom term.
 */
export async function enrichDomainWord(word, { domainId = 'general', domainHint = '', zhHint = '' } = {}) {
  const profile = DOMAIN_PROFILES[domainId] || DOMAIN_PROFILES.general;
  const effectiveHint = (domainHint || profile.hint || '').trim();

  const tasks = [
    queryFreeDict(word),
    profile.useNasa || /moon|lunar|astro|star|planet|nebula|orbit|space/i.test(effectiveHint)
      ? queryNasa(word, effectiveHint)
      : Promise.resolve([]),
    profile.usePubChem ? queryPubChem(word) : Promise.resolve([]),
    profile.usePubMed ? queryPubMed(word) : Promise.resolve([]),
    profile.seSites?.length ? queryStackExchange(word, profile.seSites) : Promise.resolve([]),
    profile.useLeanDocs ? queryLeanDocs(word) : Promise.resolve([]),
    queryOpenAlex(word, profile.oaField || '', effectiveHint),
    queryWiki(word),
    profile.useWikiSections?.length ? queryWikiSections(word, profile.useWikiSections) : Promise.resolve([]),
    profile.useWikivoyage ? queryWikivoyage(word) : Promise.resolve([]),
  ];

  const settled = await Promise.allSettled(tasks);
  const val = (idx, fallback) => (settled[idx]?.status === 'fulfilled' ? settled[idx].value : fallback);

  const fd = val(0, { ipa: '', ee: [], examples: [] });
  const nasa = val(1, []);
  const pubchem = val(2, []);
  const pubmed = val(3, []);
  const se = val(4, []);
  const leanDocs = val(5, []);
  const oa = val(6, []);
  const wiki = val(7, { summary: '', examples: [] });
  const wikiSec = val(8, []);
  const wikivoyage = val(9, []);

  // Order fetched sentences by domain fit (avoid generic FreeDict/dictionary filler for geopolitics/science terms)
  const rawPool =
    domainId === 'regions'
      ? [...wikiSec, ...wikivoyage, ...se, ...wiki.examples, ...oa]
      : [...leanDocs, ...nasa, ...pubchem, ...pubmed, ...se, ...wikiSec, ...oa, ...(profile.useFreeDict ? fd.examples : []), ...wiki.examples];

  const bySource = new Map();
  for (const ex of rawPool) {
    const list = bySource.get(ex.source) || [];
    list.push(ex);
    bySource.set(ex.source, list);
  }
  const seen = new Set();
  const examples = [];
  for (let depth = 0; depth < 6 && examples.length < 6; depth += 1) {
    let added = 0;
    for (const list of bySource.values()) {
      const ex = list[depth];
      if (!ex) continue;
      const key = ex.en.toLowerCase().replace(/\W+/g, '').slice(0, 60);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      examples.push({ ...ex });
      added += 1;
      if (examples.length >= 6) break;
    }
    if (!added) break;
  }

  const ee = fd.ee.length ? fd.ee : wiki.summary ? [{ pos: '', tran: wiki.summary }] : [];
  let zh = (zhHint || '').trim();
  if (!zh && (ee[0]?.tran || wiki.summary)) {
    zh = await translateEnToZh(ee[0]?.tran || wiki.summary);
  }

  const zhTranslations = await Promise.all(examples.map((ex) => translateEnToZh(ex.en)));
  examples.forEach((ex, i) => {
    ex.zh = zhTranslations[i] || '';
  });

  const sourcesHit = Array.from(new Set(examples.map((e) => e.source).filter(Boolean)));
  return {
    ipa: fd.ipa ? `/${fd.ipa}/` : '—',
    zh: zh || '领域自建词条',
    catalogType: profile.shortLabel,
    lex: {
      ukphone: fd.ipa || '',
      usphone: fd.ipa || '',
      ec: zh ? [{ pos: ee[0]?.pos || '', tran: zh }] : [],
      ee,
      examples,
    },
    sourcesHit,
  };
}

const ILLUS_QUERY_ALIASES = {
  dlpfc: 'Dorsolateral prefrontal cortex',
  vmpfc: 'Ventromedial prefrontal cortex',
  'pgo waves': 'Ponto-geniculo-occipital',
  'rem sleep': 'Rapid eye movement sleep',
  ablation: 'Meteoroid ablation upper atmosphere meteor',
  radiant: 'Meteor shower radiant night sky diagram',
  gabaergic: 'GABA',
  glutamatergic: 'Glutamate',
  dopaminergic: 'Dopamine',
  cholinergic: 'Acetylcholine',
  noradrenergic: 'Norepinephrine',
  nimbostratus: 'Nimbostratus cloud',
  cumulonimbus: 'Cumulonimbus cloud',
  stratus: 'Stratus cloud',
  stratocumulus: 'Stratocumulus cloud',
  altostratus: 'Altostratus cloud',
  altocumulus: 'Altocumulus cloud',
  cirrus: 'Cirrus cloud',
  cirrostratus: 'Cirrostratus halo cloud',
  cirrocumulus: 'Cirrocumulus cloud',
  cumulus: 'Cumulus cloud',
  virga: 'Virga cloud rain',
  'cloud base': 'Cloud base altitude aviation meteorology',
  ceiling: 'Ceilometer airport',
  overcast: 'Overcast cloud deck meteorology sky',
  'cloud-free corridor': 'Cloud break corridor sky meteorology clear gap',
  'low clouds': 'Low clouds stratus meteorology sky',
  'lapse rate': 'Atmospheric lapse rate temperature altitude diagram',
  zhr: 'Meteor shower zenithal hourly rate radiant',
  'limiting magnitude': 'Limiting magnitude naked eye stars night sky',
  skyglow: 'Light pollution skyglow Milky Way',
  'bortle scale': 'Bortle scale night sky Milky Way',
  'meteor train': 'Persistent meteor train Perseids',
  'optical depth': 'Atmospheric scattering sunlight clouds',
  'mie scattering': 'Crepuscular rays Mie scattering',
  'rayleigh scattering': 'Rayleigh scattering blue sky sunset',
  'infrared imagery': 'Satellite infrared weather cloud map',
  'visible imagery': 'Earth clouds satellite visible view',
  'astronomical seeing': 'Astronomical observatory telescope night sky',
  'temperature inversion': 'Temperature inversion valley fog clouds',
  'dew point': 'Dew drops morning condensation',
  'precipitable water': 'Atmospheric precipitable water meteorology satellite',
  oktas: 'Cloud cover oktas meteorology sky',
  metar: 'METAR aviation weather station clouds',
  airmass: 'Atmospheric airmass astronomy telescope',
  'optical thickness': 'Atmospheric optical thickness clouds aerosol',
  scintillation: 'Atmospheric scintillation twinkling stars',
  transparency: 'Atmospheric transparency astronomy sky',
};

const BAD_ILLUS_URL_RE = /\.(ogv|webm|mp3|ogg|pdf|tif|tiff)(\?|$)|commons-logo|wikipedia-logo|ambox|padlock|edit-clear|question_book|symbol_book|nuvola_apps|crystal_clear/i;

function isUsableIllusUrl(url, allowSvg = false) {
  const s = String(url || '').trim();
  if (!/^https?:\/\//i.test(s)) return false;
  if (BAD_ILLUS_URL_RE.test(s)) return false;
  if (!allowSvg && /\.svg(\?|$)/i.test(s)) return false;
  return true;
}

function buildIllusQuery(word, domainId, card = null) {
  const clean = String(word || '').replace(/\*$/, '').trim();
  const alias = ILLUS_QUERY_ALIASES[clean.toLowerCase()];
  if (alias) return alias;
  if (card?.kind === 'constellation') return `${clean} constellation`;
  if (card?.kind === 'star') return `${clean} star`;
  if (card?.kind === 'meteo' || domainId === 'meteo') return `${clean} meteorology atmosphere weather`;
  if (domainId === 'lunar' && !/mare|oceanus|montes|vallis|sinus|rupes|rima|basin|crater/i.test(clean)) {
    return `${clean} moon crater`;
  }
  return clean;
}

function cleanStoryText(text, maxLength = 520) {
  const normalized = String(text || '')
    .replace(/\[[^\]]+\]/g, '')
    .replace(/(\d)\.(?=\d)/g, '$1<DECIMAL>')
    .replace(/\s+/g, ' ')
    .trim();
  const sentences = normalized.match(/[^.!?]+(?:[.!?](?=\s|$)|$)/g) || [normalized];
  const complete = [];
  let length = 0;
  for (const sentence of sentences) {
    const clean = sentence.trim().replaceAll('<DECIMAL>', '.');
    if (!clean) continue;
    if (complete.length && length + clean.length + 1 > maxLength) break;
    complete.push(clean);
    length += clean.length + 1;
    if (complete.length >= 3) break;
  }
  return complete.join(' ').trim();
}

function buildEnglishStoryQuery(word, domainId, card = null) {
  const clean = String(word || '').trim();
  if (card?.kind === 'constellation') return `${clean} constellation mythology`;
  if (card?.kind === 'star') return `${clean} star astronomy`;
  if (domainId === 'lunar') return `${clean} Moon crater lunar`;
  if (domainId === 'meteo') return `${clean} meteorology atmosphere`;
  if (domainId === 'neuro') return `${clean} neuroscience brain`;
  if (domainId === 'regions') return `${clean} country history etymology`;
  if (domainId === 'bio' || domainId === 'med') return `${clean} biology medical`;
  if (domainId === 'chem') return `${clean} chemistry molecule`;
  if (domainId === 'cs') return `${clean} computing software`;
  if (card?.kind === 'latex') return `${clean} mathematics history`;
  return `${clean} word etymology`;
}

export async function fetchEnglishSemanticStory(word, { domainId = 'general', card = null } = {}) {
  const query = buildEnglishStoryQuery(word, domainId, card);
  const raw = String(word || '').trim();
  const data = await fetchJsonSafe(
    `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=8&prop=extracts|info&inprop=url&exintro=1&explaintext=1&redirects=1&origin=*&format=json`,
    7000
  );
  const pages = Object.values(data?.query?.pages || {}).sort((a, b) => (a.index || 99) - (b.index || 99));
  const rawTokens = illusTokens(raw);
  const anchors = ILLUS_DOMAIN_ANCHORS[domainId] || [];
  const candidates = pages
    .filter((page) =>
      page?.extract &&
      !/may (also )?refer to:|most commonly refers to|disambiguation|list of articles associated/i.test(page.extract)
    )
    .map((page) => {
      const title = String(page.title || '');
      const extract = cleanStoryText(page.extract);
      const hay = ` ${`${title} ${extract}`.toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `;
      const rawHits = rawTokens.filter((token) => hay.includes(` ${token} `)).length;
      const anchorHits = anchors.filter((anchor) => hay.includes(` ${anchor} `)).length;
      let score = rawHits * 16 + anchorHits * 7 - (page.index || 0);
      if (card?.kind === 'constellation') {
        if (/\bmythology|mythological\b/i.test(title)) score += 22;
        if (/\bconstellation\b/i.test(title)) score += 22;
        if (/\bmythology|mythological|constellation\b/i.test(`${title} ${extract}`)) score += 12;
        if (title.toLowerCase() === raw.toLowerCase()) score -= 18;
        if (/\bgalaxy\b/i.test(title) && !/\bmythology\b/i.test(title)) score -= 30;
      }
      if (domainId === 'meteo' && /\broom|building|interior|ceiling fan\b/i.test(extract) && !/\bweather|cloud|atmosphere|aviation\b/i.test(extract)) score -= 40;
      if (domainId === 'regions' && /\bpeople|ethnic group|population|language\b/i.test(title)) score -= 40;
      return {
        source: 'Wikipedia EN',
        title,
        text: extract,
        pageUrl: page.fullurl || `https://en.wikipedia.org/?curid=${page.pageid}`,
        score,
        rawHits,
      };
    })
    .filter((item) => item.rawHits >= Math.min(rawTokens.length || 1, 1) && item.score >= 8 && item.text)
    .sort((a, b) => b.score - a.score);

  return candidates[0] || null;
}

async function queryNasaImages(query) {
  const data = await fetchJsonSafe(
    `https://images-api.nasa.gov/search?q=${encodeURIComponent(query)}&media_type=image&page_size=6`,
    6500
  );
  const out = [];
  for (const it of data?.collection?.items || []) {
    const meta = it?.data?.[0] || {};
    const links = (it?.links || []).filter((l) => /image/i.test(l?.render || l?.rel || '') && isUsableIllusUrl(l?.href));
    if (!links.length) continue;
    const thumbLink =
      links.find((l) => l.rel === 'preview' || /~thumb\./i.test(l.href)) ||
      links.find((l) => /~small\./i.test(l.href)) ||
      links[0];
    const fullLink =
      links.find((l) => /~medium\./i.test(l.href)) ||
      links.find((l) => /~large\./i.test(l.href)) ||
      thumbLink;
    const nasaId = meta.nasa_id || '';
    out.push({
      url: fullLink.href,
      thumb: thumbLink.href,
      title: String(meta.title || query).trim(),
      source: 'NASA',
      pageUrl: nasaId ? `https://images.nasa.gov/details-${encodeURIComponent(nasaId)}` : fullLink.href,
    });
    if (out.length >= 4) break;
  }
  return out;
}

async function queryWikiSummaryImage(query, allowSvg = false) {
  const q = String(query || '').trim();
  if (!q) return [];
  const data = await fetchJsonSafe(
    `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=6&prop=pageimages|info|extracts&inprop=url&exintro=1&explaintext=1&piprop=thumbnail|original&pithumbsize=480&origin=*&format=json`,
    6000
  );
  const pages = Object.values(data?.query?.pages || {}).sort((a, b) => (a.index || 99) - (b.index || 99));
  const out = [];
  for (const pg of pages) {
    const thumb = pg?.thumbnail?.source || '';
    const orig = pg?.original?.source || thumb;
    if (!isUsableIllusUrl(thumb, allowSvg)) continue;
    out.push({
      url: isUsableIllusUrl(orig, allowSvg) ? orig : thumb,
      thumb,
      title: String(pg.title || q).trim(),
      description: String(pg.extract || '').trim().slice(0, 500),
      source: 'Wikipedia',
      pageUrl: pg.fullurl || `https://en.wikipedia.org/?curid=${pg.pageid}`,
    });
    if (out.length >= 3) break;
  }
  return out;
}

async function queryWikimediaCommonsImages(query, allowSvg = false) {
  const data = await fetchJsonSafe(
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(`${query} filetype:bitmap`)}&gsrlimit=10&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=480&origin=*&format=json`,
    6500
  );
  const pages = Object.values(data?.query?.pages || {});
  const out = [];
  for (const pg of pages) {
    const ii = pg?.imageinfo?.[0];
    if (!ii) continue;
    const mime = String(ii.mime || '');
    if (!mime.startsWith('image/')) continue;
    if (!allowSvg && mime.includes('svg')) continue;
    const thumb = ii.thumburl || ii.url || '';
    const full = ii.url || thumb;
    if (!isUsableIllusUrl(thumb, allowSvg)) continue;
    const rawDesc = ii?.extmetadata?.ImageDescription?.value || pg?.title || query;
    const cleanTitle = stripMarkup(String(rawDesc).replace(/^File:/i, '').replace(/\.[a-z]{2,5}$/i, '')).slice(0, 90);
    out.push({
      url: full,
      thumb,
      title: cleanTitle || query,
      description: stripMarkup(
        String(
          ii?.extmetadata?.ImageDescription?.value ||
          ii?.extmetadata?.ObjectName?.value ||
          ''
        )
      ).slice(0, 500),
      source: 'Commons',
      pageUrl: ii.descriptionurl || full,
    });
    if (out.length >= 4) break;
  }
  return out;
}

async function queryOpenverseImages(query) {
  const data = await fetchJsonSafe(
    `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=6`,
    6500
  );
  const out = [];
  for (const r of data?.results || []) {
    const thumb = r?.thumbnail || r?.url || '';
    const full = r?.url || thumb;
    if (!isUsableIllusUrl(thumb)) continue;
    out.push({
      url: full,
      thumb,
      title: String(r.title || query).trim().slice(0, 90),
      description: String(r.description || '').trim().slice(0, 500),
      tags: Array.isArray(r.tags) ? r.tags.map((tag) => tag?.name || '').filter(Boolean).join(' ') : '',
      source: 'Openverse',
      pageUrl: r?.foreign_landing_url || full,
    });
    if (out.length >= 4) break;
  }
  return out;
}

const ILLUS_DOMAIN_ANCHORS = {
  astro: ['astronomy', 'astronomical', 'constellation', 'galaxy', 'nebula', 'planet', 'star', 'space', 'telescope', 'universe', 'celestial', 'lunar'],
  lunar: ['moon', 'lunar', 'crater', 'mare', 'sinus', 'basin', 'selenography'],
  meteo: ['atmosphere', 'atmospheric', 'aviation', 'cloud', 'clouds', 'meteor', 'meteorology', 'weather', 'sky', 'rain', 'satellite', 'airmass', 'observatory'],
  regions: ['country', 'capital', 'region', 'city', 'province', 'geography', 'landscape', 'history'],
  neuro: ['brain', 'cortex', 'neural', 'neuron', 'sleep', 'cognitive', 'neuroscience', 'neurotransmitter'],
  bio: ['biology', 'cell', 'species', 'organism', 'anatomy', 'gene', 'protein'],
  med: ['medicine', 'medical', 'anatomy', 'clinical', 'disease', 'health', 'brain', 'cell'],
  chem: ['chemistry', 'chemical', 'molecule', 'atom', 'compound', 'reaction'],
  cs: ['computer', 'software', 'code', 'programming', 'algorithm', 'computing', 'data', 'interface'],
};

const ILLUS_STOP_WORDS = new Set([
  'a', 'an', 'and', 'or', 'the', 'of', 'for', 'in', 'on', 'at', 'to', 'from', 'with',
  'image', 'photo', 'file', 'jpg', 'jpeg', 'png', 'webp', 'definition',
]);

function illusTokens(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 2 && !ILLUS_STOP_WORDS.has(token));
}

function scoreIllustrationCandidate(item, { rawQuery, primaryQuery, domainId, card }) {
  const title = String(item?.title || '');
  const description = String(item?.description || '');
  const tags = String(item?.tags || '');
  const candidateText = `${title} ${description} ${tags}`;
  const hay = ` ${candidateText.toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `;
  const queryTokens = illusTokens(primaryQuery);
  const rawTokens = illusTokens(rawQuery);
  const anchors = ILLUS_DOMAIN_ANCHORS[domainId] || [];
  const kind = String(card?.kind || '').toLowerCase();
  const senseAnchors =
    kind === 'constellation'
      ? ['constellation', 'star chart', 'sky chart']
      : kind === 'star'
      ? ['star', 'stellar', 'sun', 'astronomical object']
      : kind.includes('lunar') || domainId === 'lunar'
      ? ['moon', 'lunar', 'crater', 'mare', 'basin', 'selenographic']
      : [];
  const semanticWords = [
    ...illusTokens(card?.catalogType),
    ...illusTokens(card?.host),
    ...illusTokens(card?.en),
  ].slice(0, 40);
  const exactRawHits = rawTokens.filter((token) => hay.includes(` ${token} `)).length;
  const queryHits = queryTokens.filter((token) => hay.includes(` ${token} `)).length;
  const anchorHits = anchors.filter((anchor) => hay.includes(` ${anchor} `)).length;
  const semanticHits = semanticWords.filter((token) => hay.includes(` ${token} `)).length;
  const humanNoise = /\b(band|singer|musician|rock|concert|album|actor|actress|celebrity|model|portrait|wedding|football|soccer|ethnic|ethnicity|people|population|tribe|tribal|tamils|community)\b/i.test(candidateText);
  const obviousMismatch =
    humanNoise &&
    !/\b(anatomy|brain|cortex|neural|medical|person|portrait)\b/i.test(`${card?.catalogType || ''} ${card?.host || ''} ${card?.en || ''}`);

  let score = exactRawHits * 12 + queryHits * 4 + anchorHits * 6 + semanticHits * 2;
  if (obviousMismatch) score -= 30;
  if (title.length < 3) score -= 8;

  const hasSpecificEvidence = exactRawHits > 0 || queryHits >= 2 || (queryHits >= 1 && anchorHits >= 1);
  const hasDomainEvidence = anchorHits > 0 || semanticHits > 0 || !anchors.length;
  const hasSenseEvidence = !senseAnchors.length || senseAnchors.some((anchor) => candidateText.toLowerCase().includes(anchor));
  const kindMismatch =
    kind === 'constellation' &&
    /\b(galaxy|galaxies|nebula|star cluster|dwarf galaxy)\b/i.test(candidateText) &&
    !/\bconstellation\b/i.test(title);
  return {
    ...item,
    relevanceScore: score,
    relevant: !obviousMismatch && !kindMismatch && hasSpecificEvidence && hasDomainEvidence && hasSenseEvidence && score >= 8,
  };
}

/**
 * Fetches domain-matched illustrations from NASA, Wikipedia, Wikimedia Commons, and Openverse.
 */
export async function fetchWordIllustrations(word, { domainId = 'general', domainHint = '', card = null } = {}) {
  const primaryQuery = buildIllusQuery(word, domainId, card);
  const rawQuery = String(word || '').replace(/\*$/, '').trim();
  const isSpace = domainId === 'astro' || domainId === 'lunar' || /moon|lunar|astro|star|nebula|space/i.test(domainHint);
  const allowSvg = domainId === 'regions' || domainId === 'neuro' || domainId === 'bio' || domainId === 'med';

  const summaryQuery = domainId === 'meteo' ? primaryQuery : rawQuery;
  const settled = await Promise.allSettled([
    isSpace ? queryNasaImages(primaryQuery) : Promise.resolve([]),
    queryWikiSummaryImage(summaryQuery, allowSvg),
    primaryQuery !== summaryQuery ? queryWikiSummaryImage(primaryQuery, allowSvg) : Promise.resolve([]),
    queryWikimediaCommonsImages(primaryQuery, allowSvg),
    queryOpenverseImages(primaryQuery),
  ]);

  const val = (idx) => (settled[idx]?.status === 'fulfilled' ? settled[idx].value : []);
  const nasa = val(0);
  const wiki = [...val(1), ...val(2)];
  const commons = val(3);
  const openverse = val(4);

  const ordered = isSpace
    ? [...nasa, ...wiki, ...commons, ...openverse]
    : domainId === 'meteo'
    ? [...commons, ...openverse, ...wiki]
    : domainId === 'cs' || domainId === 'general'
    ? [...openverse, ...wiki, ...commons]
    : [...wiki, ...commons, ...openverse];

  const scored = ordered
    .map((item) => scoreIllustrationCandidate(item, { rawQuery, primaryQuery, domainId, card }))
    .filter((item) => item.relevant)
    .sort((a, b) => b.relevanceScore - a.relevanceScore);

  const seen = new Set();
  const items = [];
  for (const it of scored) {
    const key = String(it.thumb || it.url).split('?')[0];
    if (!key || seen.has(key)) continue;
    seen.add(key);
    items.push(it);
    if (items.length >= 10) break;
  }
  return items;
}
