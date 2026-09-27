export function parseMaster(master, surahs) {
  const verses = new Map();
  for (const line of master.split(/\r?\n/)) {
    const match = line.match(/^(\d+)\|(\d+)\|(.+)$/);
    if (!match) continue;
    const chapter = Number(match[1]), verse = Number(match[2]), id = `${chapter}:${verse}`;
    if (!surahs[chapter - 1] || verse < 1 || verse > surahs[chapter - 1].ayahs || verses.has(id)) throw Error(`Invalid Quran reference ${id}`);
    verses.set(id, match[3]);
  }
  if (verses.size !== 6236) throw Error('Incomplete Quran master');
  return verses;
}
