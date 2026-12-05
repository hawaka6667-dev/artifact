/**
 * Multi-discipline scientific & academic corpus enricher for rapid domain vocabulary imports.
 * Covers Astronomy, Lunar Geology, Mathematics, Biology, Medicine, Chemistry, and CS
 * using public CORS-enabled endpoints (NASA, PubChem, NCBI PubMed, StackExchange, OpenAlex, FreeDict, Wikipedia).
 */

export const DOMAIN_PROFILES = {
  lunar: {
    id: 'lunar',
    shortLabel: 'Lunar Geology',
    label: '月球与行星地质 (NASA · Astro SE · OpenAlex)',
    hint: 'moon lunar geology crater mare',
    seSites: ['astronomy', 'space'],
    useNasa: true,
    oaField: '31',
  },
  astro: {
    id: 'astro',
    shortLabel: 'Astronomy',
    label: '天体物理与深空 (NASA · Astro SE · Space SE)',
    hint: 'astronomy star galaxy nebula orbit',
    seSites: ['astronomy', 'space'],
    useNasa: true,
    oaField: '31',
  },
  math: {
    id: 'math',
    shortLabel: 'Mathematics',
    label: '数学 (Math SE · OpenAlex · FreeDict)',
    hint: 'mathematics theorem proof topology',
    seSites: ['math'],
    oaField: '26',
  },
  bio: {
    id: 'bio',
    shortLabel: 'Biology',
    label: '生物学 (Biology SE · PubMed · OpenAlex)',
    hint: 'biology cell protein genetics',
    seSites: ['biology'],
    usePubMed: true,
    oaField: '13',
  },
  med: {
    id: 'med',
    shortLabel: 'Medicine',
    label: '医学 (Medical SE · PubMed · PubChem)',
    hint: 'medicine clinical pathology therapy',
    seSites: ['medicalsciences', 'biology'],
    usePubMed: true,
    usePubChem: true,
    oaField: '27',
  },
  chem: {
    id: 'chem',
    shortLabel: 'Chemistry',
    label: '化学 (PubChem · Chemistry SE · OpenAlex)',
    hint: 'chemistry molecule reaction synthesis',
    seSites: ['chemistry'],
    usePubChem: true,
    oaField: '16',
  },
  cs: {
    id: 'cs',
    shortLabel: 'CS / AI',
    label: '计算机与 AI (StackOverflow · CS SE · FreeDict)',
    hint: 'algorithm software distributed computing',
    seSites: ['stackoverflow', 'cs'],
    oaField: '17',
  },
  general: {
    id: 'general',
    shortLabel: 'Domain Import',
    label: '通用学术 / 自定义领域 (FreeDict · OpenAlex · Wiki)',
    hint: '',
    seSites: [],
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
};

const BAD_SENTENCE_RE = /https?:\/\/|www\.|[{}$\\]|copyright|credit:|nasa\.gov|doi:|arxiv:|figure\s+\d|table\s+\d|section\s+\d|\[\d+\]|et al\.|we\s+(?:propose|present|investigate|examine)|in\s+this\s+(?:paper|study)|^what\s|^how\s|^why\s/i;

function stripMarkup(raw) {
  return String(raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\$\$[^$]+\$\$|\$[^$]{1,60}\$/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function buildWordRegex(word) {
  const norm = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\-/g, '[- ]').replace(/\\ /g, '\\s+');
  return new RegExp(`(?<![A-Za-z])${norm}(?:s|es|ed|d|ing)?(?![A-Za-z])`, 'i');
}

function pickCleanSentences(blob, word, maxCount = 2) {
  const txt = stripMarkup(blob);
  const re = buildWordRegex(word);
  const out = [];
  for (const s of txt.split(/(?<=[.!?])\s+/)) {
    const t = s.trim();
    if (t.length < 32 || t.length > 200) continue;
    if (t.endsWith('?') || BAD_SENTENCE_RE.test(t)) continue;
    if (!/^[A-Z"'([]/.test(t) || !/[.!]$/.test(t)) continue;
    if (!re.test(t)) continue;
    out.push(t);
    if (out.length >= maxCount) break;
  }
  return out;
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

async function queryOpenAlex(word, oaField, domainHint) {
  const firstTag = (domainHint || '').trim().split(/\s+/).slice(0, 2).join(' ');
  const q = firstTag ? `${word} ${firstTag}` : word;
  const flt = oaField ? `&filter=primary_topic.field.id:${oaField}` : '';
  const data = await fetchJsonSafe(
    `https://api.openalex.org/works?search=${encodeURIComponent(q)}${flt}&per-page=4&select=abstract_inverted_index,primary_location`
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
    const source = SHORT_JOURNAL[rawName] || (rawName && rawName.length <= 20 && !/zenodo|hal|ssrn/i.test(rawName) ? rawName : 'OpenAlex');
    for (const s of pickCleanSentences(abstract, word, 1)) {
      out.push({ source, en: s, zh: '' });
      if (out.length >= 2) return out;
    }
  }
  return out;
}

async function queryWiki(word) {
  const slug = encodeURIComponent(word.trim().replace(/\s+/g, '_'));
  const data = await fetchJsonSafe(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`);
  if (!data?.extract || data.type === 'disambiguation') return { summary: '', examples: [] };
  const sents = pickCleanSentences(data.extract, word, 2);
  return {
    summary: data.description || sents[0] || '',
    examples: sents.map((s) => ({ source: 'Wikipedia', en: s, zh: '' })),
  };
}

/**
 * Queries discipline-appropriate open scientific corpora in parallel to hydrate any domain term.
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
    queryOpenAlex(word, profile.oaField || '', effectiveHint),
    queryWiki(word),
  ];

  const settled = await Promise.allSettled(tasks);
  const val = (idx, fallback) => (settled[idx]?.status === 'fulfilled' ? settled[idx].value : fallback);

  const fd = val(0, { ipa: '', ee: [], examples: [] });
  const nasa = val(1, []);
  const pubchem = val(2, []);
  const pubmed = val(3, []);
  const se = val(4, []);
  const oa = val(5, []);
  const wiki = val(6, { summary: '', examples: [] });

  const seen = new Set();
  const examples = [];
  for (const ex of [...nasa, ...pubchem, ...pubmed, ...se, ...oa, ...fd.examples, ...wiki.examples]) {
    const key = ex.en.toLowerCase().replace(/\W+/g, '').slice(0, 60);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    examples.push({ ...ex });
    if (examples.length >= 6) break;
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
