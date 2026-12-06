function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function stem(token) {
  if (token.length > 4 && token.endsWith('ies')) return `${token.slice(0, -3)}y`;
  if (token.length > 4 && token.endsWith('es')) return token.slice(0, -2);
  if (token.length > 3 && token.endsWith('s')) return token.slice(0, -1);
  return token;
}

function tokens(value) {
  return normalize(value).split(' ').filter(Boolean).map(stem);
}

function tokenMatches(token, candidates, normalizedText) {
  if (!token) return false;

  const hasToken = candidates.some((candidate) => {
    if (candidate === token) return true;
    if (token.length >= 2 && candidate.startsWith(token)) return true;
    if (token.length >= 3 && candidate.includes(token)) return true;
    return candidate.length >= 3 && token.includes(candidate);
  });

  if (hasToken) return true;
  if (token.length >= 2 && normalizedText.replace(/\s/g, '').includes(token)) return true;

  const initials = candidates.map((candidate) => candidate[0]).join('');
  return token.length >= 2 && initials.includes(token);
}

function scoreEntry(entry, query, fields) {
  const queryTokens = tokens(query);
  if (queryTokens.length === 0) return 0;

  const normalizedFields = fields.map(normalize);
  const searchableText = normalizedFields.join(' ');
  const searchableTokens = tokens(searchableText);

  if (!queryTokens.every((token) => tokenMatches(token, searchableTokens, searchableText))) {
    return 0;
  }

  const [name = '', description = '', category = ''] = normalizedFields;
  let score = 1;

  queryTokens.forEach((token) => {
    if (name.includes(token)) score += 3;
    else if (category.includes(token)) score += 2;
    else if (description.includes(token)) score += 1;
  });

  if (searchableText.includes(normalize(query))) score += 4;

  return score;
}

export function filterProducts(products, query) {
  if (!String(query || '').trim()) return [];

  return products
    .map((product) => ({
      product,
      score: scoreEntry(product, query, [product.name, product.description, product.categoryName]),
    }))
    .filter((entry) => entry.score > 0)
    .sort((left, right) => right.score - left.score)
    .map((entry) => entry.product);
}

export function filterCategories(categories, query) {
  if (!String(query || '').trim()) return [];

  return categories
    .map((category) => ({
      category,
      score: scoreEntry(category, query, [category.name]),
    }))
    .filter((entry) => entry.score > 0)
    .sort((left, right) => right.score - left.score)
    .map((entry) => entry.category);
}
