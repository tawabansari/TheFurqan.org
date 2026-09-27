// Search keys are derived from text; displayed Qur'an and authored prose stay intact.
export function normalize(value) {
  return String(value).normalize('NFKD')
    .replace(/[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06edـ]/g, '')
    .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[أإآٱ]/g, 'ا')
    .replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632))
    .replace(/[\u200c\u200d]/g, ' ').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
}

export function digits(value) {
  return String(value).replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632));
}

export function parseReference(value, surahs) {
  const raw = digits(value).trim().replace(/：/g, ':');
  const numeric = raw.match(/^(\d{1,3})\s*[:/\-]\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?$/);
  let chapter, verse, end;
  if (numeric) { chapter = Number(numeric[1]); verse = Number(numeric[2]); end = numeric[3] === undefined ? verse : Number(numeric[3]); }
  else {
    const named = raw.match(/^(.+?)\s+(?:verse\s+|آیه\s+|آية\s+)?(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?$/i);
    if (!named) return null;
    const name = normalize(named[1]);
    const compact = s => normalize(s).replace(/^al /, '').replace(/ /g, '');
    const surah = surahs.find(s => [s.enName, s.faName, s.arName, s.enMeaning, s.faMeaning, ...s.aliases.split(' ')]
      .some(alias => normalize(alias) === name || compact(alias) === compact(name)));
    if (!surah) return null;
    chapter = surah.number; verse = Number(named[2]); end = Number(named[3] || verse);
  }
  const max = surahs[chapter - 1]?.ayahs;
  return { chapter, verse, end, valid: Boolean(max && verse >= 1 && verse <= max && end >= verse && end <= max), max: max || 0 };
}

export const chapterUrl = (lang, chapter) => `/${lang}/${chapter}/`;
export const verseUrl = (lang, chapter, verse) => `${chapterUrl(lang, chapter)}#verse-${verse}`;
export const kinds = ['quran', 'root', 'term', 'topic', 'article', 'commentary'];

// Extend this registry with reviewed aliases when real content is added.
// A concept may have aliases before publication, but cannot create a search result by itself.
export function validateCatalog(catalog, records) {
  if (catalog.version !== 1 || !Array.isArray(catalog.entities)) throw Error('Unsupported search catalog');
  const ids = new Set(), recordIds = new Set(records.filter(r => r.published).map(r => r.id));
  for (const entity of catalog.entities) {
    if (!entity.id || ids.has(entity.id) || !['root','term','topic'].includes(entity.kind)) throw Error('Invalid or duplicate concept ID');
    ids.add(entity.id);
    if (!entity.labels || !entity.aliases || !Array.isArray(entity.recordIds)) throw Error(`Incomplete concept ${entity.id}`);
    for (const aliases of Object.values(entity.aliases)) if (!Array.isArray(aliases) || aliases.some(a => typeof a !== 'string')) throw Error('Invalid aliases');
    for (const id of entity.recordIds) if (!recordIds.has(id)) throw Error(`Unpublished search target ${id}`);
  }
  return catalog;
}

export function aliasMatches(query, catalog, records, lang) {
  const q = normalize(query);
  const ids = new Set(catalog.entities.filter(entity => [...Object.values(entity.labels), ...Object.values(entity.aliases).flat()]
    .some(alias => normalize(alias) === q)).flatMap(entity => entity.recordIds));
  return records.filter(r => ids.has(r.id) && r.published && r.lang === lang);
}

export function excerpt(text, query, limit = 230) {
  const words = String(text).split(/\s+/), tokens = normalize(query).split(' ').filter(Boolean);
  let best = '', bestScore = -1;
  const starts = new Set([0]);
  words.forEach((word, i) => { if (tokens.some(t => normalize(word).includes(t))) starts.add(Math.max(0, i - 6)); });
  for (const start of starts) {
    let out = '', end = start;
    while (end < words.length && (out.length + words[end].length < limit || end === start)) out += (out ? ' ' : '') + words[end++];
    const n = normalize(out), score = tokens.filter(t => n.includes(t)).length * 10 + (n.includes(normalize(query)) ? 20 : 0);
    if (score > bestScore) { bestScore = score; best = (start ? '… ' : '') + out + (end < words.length ? ' …' : ''); }
  }
  return best;
}

export function editDistance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const rows = Array.from({length:a.length + 1}, (_, i) => [i]);
  for (let j = 0; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    rows[i][j] = Math.min(rows[i-1][j] + 1, rows[i][j-1] + 1, rows[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i-1] === b[j-2] && a[i-2] === b[j-1]) rows[i][j] = Math.min(rows[i][j], rows[i-2][j-2] + 1);
  }
  return rows[a.length][b.length];
}

export function suggest(query, vocabulary) {
  const known = new Map(vocabulary), words = normalize(query).split(' ');
  const proposal = words.map(word => {
    if (word.length < 4 || known.has(word) || !/^\p{L}+$/u.test(word)) return word;
    const limit = word.length >= 8 ? 2 : 1;
    const matches = vocabulary.filter(([candidate]) => Math.abs(candidate.length - word.length) <= limit)
      .map(([candidate, count]) => ({candidate, count, distance:editDistance(word, candidate)}))
      .filter(m => m.distance <= limit).sort((a,b) => a.distance - b.distance || b.count - a.count);
    return matches[0]?.candidate || word;
  }).join(' ');
  return proposal !== normalize(query) ? proposal : null;
}

export function exactPhrase(text, query) {
  const phrase = normalize(query);
  return Boolean(phrase) && (` ${normalize(text)} `).includes(` ${phrase} `);
}

// Pagefind can match metadata as well as body text. A passage result must have
// a body match, so a guide title never makes every paragraph/verse a match.
export const hasBodyMatch = result => Array.isArray(result.words) && result.words.length > 0;
