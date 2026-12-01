// Presentation only: preserve the original Tanzil source verbatim.
export function splitOpening(text, chapter, verse, basmala) {
  if (chapter === 1 || chapter === 9 || verse !== 1) return {opening: '', text};
  basmala = text.startsWith('بِّسْمِ ') ? basmala.replace('بِسْمِ', 'بِّسْمِ') : basmala;
  if (!text.startsWith(basmala + ' ')) throw Error(`Missing opening basmala in ${chapter}:1`);
  return {opening: basmala, text: text.slice(basmala.length + 1)};
}
export function digits(value) {
  return value.replace(/[۰-۹٠-٩]/g, c => String(c.charCodeAt(0) - (c >= '۰' ? 1776 : 1632)));
}

export function resolveReaderVerse(verse, lastVerse) {
  if (!Number.isInteger(verse) || !Number.isInteger(lastVerse) || lastVerse < 1) return null;
  return verse < 1 || verse > lastVerse ? lastVerse : verse;
}
