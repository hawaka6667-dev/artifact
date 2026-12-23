import { getCardFormValues } from './card_forms.js';

export function normalizeDeckSearch(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u0337\u0339-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function deckSearchTokens(value) {
  return normalizeDeckSearch(value).match(/[\p{L}\p{N}]+|\\[a-z]+|[\p{Sm}\p{So}]+/gu) || [];
}

function parseDeckScopeQuery(value) {
  const normalized = normalizeDeckSearch(value);
  if (!normalized.startsWith('/')) return { scope: '', query: normalized };
  const [scope = '', ...rest] = normalized.split(' ');
  const command = scope.slice(1);
  if (['latex', 'math', 'symbol', 'symbols'].includes(command)) {
    return { scope: 'latex', query: rest.join(' ').trim() };
  }
  return { scope: command, query: rest.join(' ').trim() };
}

export function scoreDeckSearch(card, lex, query) {
  const parsed = parseDeckScopeQuery(query);
  if (parsed.scope && parsed.scope !== 'latex') return 0;
  if (parsed.scope === 'latex' && card.kind !== 'latex') return 0;
  if (parsed.scope === 'latex' && !parsed.query) return 1200;

  const normalizedQuery = parsed.query;
  const queryTokens = deckSearchTokens(normalizedQuery);
  if (!normalizedQuery) return 0;
  if (['latex', 'math', 'symbol', 'symbols'].includes(normalizedQuery)) {
    return card.kind === 'latex' ? 1200 : 0;
  }

  const primary = [card.word, card.symbol, card.latexCmd, card.zh]
    .filter(Boolean)
    .map(normalizeDeckSearch);
  const identity = [card.word, card.symbol, card.latexCmd, card.ipa, card.respell, card.abbr, card.bayerShort, card.bayerFull]
    .filter(Boolean)
    .map(normalizeDeckSearch);
  const variants = getCardFormValues(card).map(normalizeDeckSearch);
  const metadata = [
    card.genitive,
    card.en,
    card.meaning,
    card.note,
    card.constellation,
    card.catalogType,
    card.host,
    card.group,
    card.spinnerForm,
    card.category,
    lex?.usphone,
    lex?.ukphone,
    ...(lex?.ec || []).map((item) => `${item?.pos || ''} ${item?.tran || ''}`),
    ...(lex?.ee || []).map((item) => `${item?.pos || ''} ${item?.tran || ''}`),
  ].filter(Boolean).map(normalizeDeckSearch);
  const examples = (lex?.examples || [])
    .flatMap((item) => [item?.en, item?.zh, item?.source])
    .filter(Boolean)
    .map(normalizeDeckSearch);
  const origins = (lex?.etym || [])
    .flatMap((item) => [item?.text, item?.source])
    .filter(Boolean)
    .map(normalizeDeckSearch);

  if (primary.includes(normalizedQuery)) return 10000;
  if (identity.some((value) => value === normalizedQuery)) return 9000;
  if (variants.some((value) => value === normalizedQuery)) return 8800;
  if (primary.some((value) => value.startsWith(normalizedQuery))) return 8000;
  if (identity.some((value) => value.startsWith(normalizedQuery))) return 7200;
  if (variants.some((value) => value.startsWith(normalizedQuery))) return 7000;
  if (normalizedQuery.startsWith('\\')) return 0;

  const primaryTokens = primary.flatMap(deckSearchTokens);
  const identityTokens = identity.flatMap(deckSearchTokens);
  const variantTokens = variants.flatMap(deckSearchTokens);
  const metadataTokens = metadata.flatMap(deckSearchTokens);
  let score = 0;

  if (queryTokens.length) {
    const primaryMatches = queryTokens.filter((token) => primaryTokens.some((value) => value === token));
    const prefixMatches = queryTokens.filter((token) => primaryTokens.some((value) => value.startsWith(token)));
    const identityMatches = queryTokens.filter((token) => identityTokens.some((value) => value.startsWith(token)));
    const variantMatches = queryTokens.filter((token) => variantTokens.some((value) => value.startsWith(token)));
    if (primaryMatches.length === queryTokens.length) score = 6500;
    else if (prefixMatches.length === queryTokens.length) score = 5600;
    else if (identityMatches.length === queryTokens.length) score = 4800;
    else if (variantMatches.length === queryTokens.length) score = 4600;
  }

  if (normalizedQuery.length <= 2) return score;

  if (!score && primary.some((value) => value.includes(normalizedQuery))) score = 4200;
  if (!score && identity.some((value) => value.includes(normalizedQuery))) score = 3600;
  if (!score && variants.some((value) => value.includes(normalizedQuery))) score = 3300;
  if (!score && metadata.some((value) => value.includes(normalizedQuery))) score = 2400;
  if (!score && queryTokens.length && queryTokens.every((token) => metadataTokens.some((value) => value.includes(token)))) score = 1800;

  if (!score && queryTokens.length && queryTokens.every((token) => token.length >= 3)) {
    if (examples.some((value) => value.includes(normalizedQuery))) score = 900;
    else if (examples.some((value) => queryTokens.every((token) => value.includes(token)))) score = 700;
    else if (origins.some((value) => value.includes(normalizedQuery))) score = 500;
  }

  return score;
}
