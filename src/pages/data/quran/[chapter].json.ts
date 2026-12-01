import {splitOpening} from '../../../lib/reader.mjs';
import surahs from '../../../data/surahs.json';
import { quranText } from '../../../lib/quran';
export function getStaticPaths() {
  return surahs.map(s => ({params:{chapter:String(s.number)}, props:{surah:s}}));
}
export function GET({props}) {
  const s = props.surah;
  return new Response(JSON.stringify(Array.from({length:s.ayahs}, (_, i) => splitOpening(quranText(`${s.number}:${i+1}`), s.number, i+1, quranText('1:1')).text)), {
    headers:{'Content-Type':'application/json; charset=utf-8'},
  });
}
