function clean(value) {
  return String(value || '').trim();
}

export function normalizeCardNeg(card) {
  const raw = card?.neg;
  if (!raw) return [];
  const forms = Array.isArray(raw) ? raw : [raw];
  return forms
    .map((form) => {
      if (typeof form === 'string') return { word: clean(form), aliases: [] };
      if (!form || typeof form !== 'object') return null;
      return {
        ...form,
        word: clean(form.word),
        symbol: clean(form.symbol),
        latexCmd: clean(form.latexCmd),
        cloakRegex: clean(form.cloakRegex),
        aliases: Array.isArray(form.aliases) ? form.aliases.map(clean).filter(Boolean) : [],
      };
    })
    .filter(Boolean);
}

export function getCardFormValues(card) {
  const values = [];
  for (const form of normalizeCardNeg(card)) {
    values.push(form.word, form.symbol, form.latexCmd, ...form.aliases);
  }
  if (Array.isArray(card?.forms)) {
    for (const form of card.forms) {
      if (typeof form === 'string') values.push(form);
      else if (form && typeof form === 'object') values.push(form.name, form.value);
    }
  }
  return [...new Set(values.map(clean).filter(Boolean))];
}
