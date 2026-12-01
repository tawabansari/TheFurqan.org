import catalog from "../data/research/catalog.json";
import { createResearch } from "./research.mjs";
import master from "../data/quran-uthmani.txt?raw";
import surahs from "../data/surahs.json";
import { parseMaster } from "./quran-data.mjs";
// Preserve the supplied Tanzil Uthmani Minimal master verbatim.
const verses = parseMaster(master, surahs);
export const research = createResearch(catalog, verses);
export function quranText(reference: string, excerpt?: string): string {
  const text = verses.get(reference);
  if (!text) throw new Error(`Unknown Quran verse ${reference}`);
  if (excerpt && !text.includes(excerpt))
    throw new Error(`Excerpt differs from master: ${reference}`);
  return excerpt || text;
}
export function renderQuran(content: string): string {
  return content.replace(
    /\{\{quran:(\d+:\d+)(?:\|([^}]+))?\}\}/g,
    (_, reference, excerpt) => quranText(reference, excerpt),
  );
}
