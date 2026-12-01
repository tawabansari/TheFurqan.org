import {digits, normalize} from '../lib/search-core.mjs';
import {resolveReaderVerse} from '../lib/reader.mjs';
import {searchChapter} from '../lib/chapter-search.mjs';
const root=document.querySelector('.quran-reader');
if(root){
 const {c,surahs,labels}=JSON.parse(document.querySelector('#reader-config').textContent);
 const $=id=>document.getElementById(id), ch=Number(root.dataset.chapter), lang=root.dataset.lang, single=Number(root.dataset.single), max=surahs[ch-1].ayahs;
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
 const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
 const defaults={arabicSize:0,transliterationSize:0,translationSize:0,lines:0,gap:0,width:'normal',theme:'system',coloredMarks:'true'};
 let prefs={...defaults,...read('furqan-reader-settings',{})}, current=single||Number(location.hash.match(/verse-(\d+)/)?.[1])||1, actionVerse=current;
 try{prefs.theme=localStorage.getItem('furqan-theme')||'system'}catch{}
 let bookmarks=read('furqan-reader-bookmarks',[]); if(!Array.isArray(bookmarks))bookmarks=[];
 const url=(chapter,verse)=>`/${lang}/${chapter}/#verse-${verse}`;
 const announce=text=>{$('reader-status').textContent=text};
 const close=()=>document.querySelector('dialog[id^="reader-"][open]')?.close();
 function setCurrent(v){current=v;
  save('furqan-reader-position',{chapter:ch,verse:v});
  for(const a of document.querySelectorAll('[data-language]')){if(!single)a.href=a.href.split('#')[0]+`#verse-${v}`;}
 }
 function jump(chapter,v,remember=true){
  if(!surahs[chapter-1]||!Number.isInteger(v)){announce(c.error);return}
  const requested=v;v=resolveReaderVerse(v,surahs[chapter-1].ayahs);$('reader-verse-input').value=String(v);
  if(requested!==v)announce(lang==='fa'?`این سوره ${surahs[chapter-1].ayahs} آیه دارد؛ آخرین آیه انتخاب شد.`:lang==='ar'?`تضم هذه السورة ${surahs[chapter-1].ayahs} آية؛ اختيرت الآية الأخيرة.`:`This chapter has ${surahs[chapter-1].ayahs} verses. Selected its last verse.`);
  close(); if(chapter!==ch||single){location.href=url(chapter,v);return}
  history.pushState(null,'',`#verse-${v}`);setCurrent(v);$('verse-'+v).scrollIntoView({block:'start'});
 }
 function activateVerse(el){root.querySelectorAll('[data-active]').forEach(v=>v.removeAttribute('data-active'));root.querySelectorAll('.verse-reference[aria-current]').forEach(a=>a.removeAttribute('aria-current'));el.dataset.active='true';if(!single)history.replaceState(null,'',`#verse-${el.dataset.verse}`);el.querySelector('.verse-reference').setAttribute('aria-current','location');setCurrent(Number(el.dataset.verse))}
 root.addEventListener('click',e=>{const el=e.target.closest('.reader-verse');if(!el||e.target.closest('button,a,input,select')||window.getSelection()?.toString())return;activateVerse(el)});
 root.addEventListener('keydown',e=>{if(e.target.matches('.reader-verse')&&['Enter',' '].includes(e.key)){e.preventDefault();activateVerse(e.target)}});
 function apply(preserve=false){
  root.dataset.coloredMarks=String(prefs.coloredMarks)!=='false'?'true':'false';
  document.querySelector('[data-setting="coloredMarks"]').value=root.dataset.coloredMarks;
  const anchor=$('verse-'+current), before=anchor?.getBoundingClientRect().top;
  for(const key of ['arabicSize','transliterationSize','translationSize','lines','gap']){prefs[key]=Math.max(-5,Math.min(5,Number(prefs[key])||0));document.querySelector(`[data-setting="${key}"]`).value=prefs[key];document.querySelector(`[data-output="${key}"]`).textContent=prefs[key]===0?c.default:(prefs[key]>0?'+':'')+prefs[key]}
  root.style.setProperty('--reader-arabic-size',`${1.8+prefs.arabicSize*.12}rem`);
  root.style.setProperty('--reader-transliteration-size',`${1+prefs.transliterationSize*.06}rem`);
  root.style.setProperty('--reader-translation-size',`${1+prefs.translationSize*.06}rem`);
  root.style.setProperty('--reader-lines',2.15+prefs.lines*.12);
  root.style.setProperty('--reader-gap',`${1+prefs.gap*.13}rem`);
  root.dataset.width=prefs.width==='wide'?'wide':'normal';
  for(const key of ['width','theme'])document.querySelector(`[data-setting="${key}"]`).value=prefs[key];
  if(!['system','dark','light'].includes(prefs.theme))prefs.theme='system';
  document.documentElement.dataset.theme=prefs.theme==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):prefs.theme;
  try{if(prefs.theme==='system')localStorage.removeItem('furqan-theme');else localStorage.setItem('furqan-theme',prefs.theme)}catch{}
  save('furqan-reader-settings',prefs);
  if(preserve&&anchor)requestAnimationFrame(()=>window.scrollBy(0,anchor.getBoundingClientRect().top-before));
 }
 apply();setCurrent(current);
 matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(prefs.theme==='system')apply()});
 document.querySelectorAll('[data-setting]').forEach(el=>el.addEventListener('input',()=>{prefs[el.dataset.setting]=el.value;apply(true)}));
 $('reader-reset').onclick=()=>{prefs={...defaults};apply(true)};
 const toolbar=root.querySelector('.reader-toolbar');new ResizeObserver(()=>root.style.setProperty('--reader-toolbar-height',`${toolbar.offsetHeight+12}px`)).observe(toolbar);
 const mode=m=>{root.dataset.mode=m;document.querySelectorAll('[data-reader-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.readerMode===m)));$('reflection-notice').hidden=m!=='reflection';save('furqan-reader-mode',m)};
 mode(read('furqan-reader-mode','reading'));
 document.querySelectorAll('[data-reader-mode]').forEach(b=>b.onclick=()=>{const a=$('verse-'+current),top=a.getBoundingClientRect().top;mode(b.dataset.readerMode);window.scrollBy(0,a.getBoundingClientRect().top-top)});
 function showBookmarks(){const list=$('reader-bookmark-list');list.replaceChildren();for(const ref of bookmarks){if(!/^\d+:\d+$/.test(ref))continue;const [chapter,v]=ref.split(':').map(Number);if(!surahs[chapter-1]||v<1||v>surahs[chapter-1].ayahs)continue;const a=document.createElement('a');a.href=url(chapter,v);a.textContent=ref;a.dir='ltr';list.append(a)}if(!list.children.length)list.textContent=c.empty}
 document.querySelectorAll('[data-reader-open]').forEach(b=>b.onclick=()=>{if(b.dataset.readerOpen==='reader-bookmarks')showBookmarks();if(b.dataset.readerOpen==='reader-navigation'){$('reader-chapter-search').value='';document.querySelectorAll('[data-chapter-option]').forEach(el=>el.hidden=false)}const panel=$(b.dataset.readerOpen);if(b.dataset.readerOpen==='reader-settings'){const anchor=$('verse-'+current),top=anchor?.getBoundingClientRect().top;if(panel.open){panel.close();return}panel.show();document.body.classList.add('reader-settings-open');requestAnimationFrame(()=>{if(anchor){if(matchMedia('(max-width:700px)').matches)anchor.scrollIntoView({block:'start'});else window.scrollBy(0,anchor.getBoundingClientRect().top-top)}panel.scrollTop=0;panel.querySelector('[data-reader-close]').focus({preventScroll:true})})}else panel.showModal()});
 $('reader-settings').addEventListener('close',()=>document.body.classList.remove('reader-settings-open'));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('reader-settings').open)$('reader-settings').close()});
 document.querySelectorAll('[data-reader-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
 $('reader-jump').onsubmit=e=>{e.preventDefault();const raw=digits($('reader-verse-input').value.trim());if(!/^(?:\d+:)?-?\d+$/.test(raw)){announce(c.error);return}const parts=raw.split(':').map(Number);jump(parts.length===2?parts[0]:Number($('reader-surah').value),parts.at(-1))};
 document.querySelectorAll('[data-select-chapter]').forEach(b=>b.onclick=()=>{const n=Number(b.dataset.selectChapter),s=surahs[n-1];$('reader-surah').value=String(n);$('reader-surah').textContent=`${n}. ${lang==='fa'?s.faName:lang==='ar'?s.arName:s.enName} ⌄`;$('reader-verse-input').value='1';document.querySelectorAll('[data-select-chapter]').forEach(el=>{if(el===b)el.setAttribute('aria-current','true');else el.removeAttribute('aria-current')});$('reader-navigation').close();$('reader-verse-input').focus({preventScroll:true})});
 $('reader-chapter-search').oninput=e=>{const q=normalize(e.target.value);document.querySelectorAll('[data-chapter-option]').forEach(a=>a.hidden=!normalize(a.dataset.chapterOption).includes(q))};
 let chapterData;
 let searchVersion=0;
 async function findInChapter(){const version=++searchVersion,query=$('reader-find-input').value;const list=$('reader-find-results');list.replaceChildren();$('reader-find-suggestion').replaceChildren();if(!query.trim()){$('reader-find-count').textContent='';return}try{
 chapterData??=await fetch(`/data/quran/${ch}.json`).then(r=>{if(!r.ok)throw Error();return r.json()});if(version!==searchVersion)return;
 const {hits,suggestion,outside}=searchChapter(chapterData,query,ch,surahs,$('reader-find-exact').checked);
 $('reader-find-count').textContent=outside?(lang==='fa'?'این مرجع بیرون از سوره انتخاب‌شده است.':lang==='ar'?'هذا المرجع خارج السورة المحددة.':'This reference is outside the selected chapter.'):hits.length?`${hits.length} · ${c.verses}`:c.none;
 if(suggestion){const b=document.createElement('button');b.textContent=(lang==='fa'?'منظور شما: ':lang==='ar'?'هل تقصد: ':'Did you mean: ')+suggestion;b.onclick=()=>{$('reader-find-input').value=suggestion;findInChapter()};$('reader-find-suggestion').append(b)}
 for(const hit of hits){const b=document.createElement('button');b.dir='rtl';b.append(`${ch}:${hit.v} · `);for(const part of hit.text.split(/(\s+)/)){const mark=document.createElement(normalize(query).split(' ').some(t=>t&&normalize(part).includes(t))?'mark':'span');mark.textContent=part;b.append(mark)}b.onclick=()=>jump(ch,hit.v);list.append(b)}
 }catch{$('reader-find-count').textContent=c.unavailable}}
 $('reader-find-input').oninput=findInChapter;$('reader-find-exact').onchange=findInChapter;
 async function copy(text){try{await navigator.clipboard.writeText(text);announce(c.copied)}catch{announce(c.failed)}}
 document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>{actionVerse=Number(b.dataset.copy);$('reader-copy-title').textContent=`${c.copy} · ${ch}:${actionVerse}`;$('reader-copy').showModal()});
 $('reader-copy-arabic').onclick=()=>{copy(`${$('verse-'+actionVerse).querySelector('.quran-result-text').textContent}\n${ch}:${actionVerse} · Tanzil · CC BY 3.0\n${location.origin}/${lang}/${ch}/${actionVerse}/`);close()};
 function refreshBookmarks(){document.querySelectorAll('[data-verse-bookmark]').forEach(b=>b.setAttribute('aria-pressed',String(bookmarks.includes(`${ch}:${b.dataset.verseBookmark}`))))}
 function toggleBookmark(v){const ref=`${ch}:${v}`,exists=bookmarks.includes(ref);bookmarks=exists?bookmarks.filter(r=>r!==ref):[...bookmarks,ref];save('furqan-reader-bookmarks',bookmarks);announce(exists?c.removed:c.saved);refreshBookmarks()}
 refreshBookmarks();document.querySelectorAll('[data-verse-bookmark]').forEach(b=>b.onclick=()=>toggleBookmark(Number(b.dataset.verseBookmark)));
 function openExport(v,kind){actionVerse=v;$('reader-more-title').textContent=`${kind==='pdf'?labels.pdf:labels.print} · ${ch}:${v}`;$('reader-from').value=v;$('reader-to').value=v;$('reader-print').hidden=kind==='pdf';$('reader-pdf').hidden=kind!=='pdf';$('reader-export-status').textContent='';$('reader-more').showModal()}
 document.querySelectorAll('[data-more]').forEach(b=>b.onclick=()=>openExport(Number(b.dataset.more),'print'));
 document.querySelectorAll('[data-pdf]').forEach(b=>b.onclick=()=>openExport(Number(b.dataset.pdf),'pdf'));
 $('reader-copy-link').onclick=()=>{copy(`${location.origin}/${lang}/${ch}/${actionVerse}/`);close()};
 let selected=null;
 function range(){const a=Number($('reader-from').value),b=Number($('reader-to').value);if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||b<a||b>max){$('reader-from').setCustomValidity(c.error);$('reader-from').reportValidity();return null}$('reader-from').setCustomValidity('');return [a,b]}
 $('reader-select').onclick=()=>{selected=range();if(!selected)return;if(single){location.href=`/${lang}/${ch}/?selection=${selected.join('-')}#verse-${selected[0]}`;return}mark();close()};
 function mark(){root.querySelectorAll('[data-verse]').forEach(el=>{const active=selected&&Number(el.dataset.verse)>=selected[0]&&Number(el.dataset.verse)<=selected[1];el.dataset.selected=active?'true':'false';el.querySelector('.selection-label').hidden=!active})}
 const initialSelection=new URLSearchParams(location.search).get('selection');if(initialSelection&&/^\d+-\d+$/.test(initialSelection)){const r=initialSelection.split('-').map(Number);if(r[0]>=1&&r[1]>=r[0]&&r[1]<=max){selected=r;mark()}}
 $('reader-clear').onclick=()=>{selected=null;mark();close()};
 $('reader-print').onclick=async()=>{const r=range();if(!r)return;try{chapterData??=await fetch(`/data/quran/${ch}.json`).then(r=>{if(!r.ok)throw Error();return r.json()});let print=document.getElementById('reader-print-content');print?.remove();print=document.createElement('article');print.id='reader-print-content';const heading=document.createElement('h1');heading.textContent=`${ch}:${r[0]}–${r[1]}`;print.append(heading);for(let v=r[0];v<=r[1];v++){const text=document.createElement('p');text.lang='ar';text.dir='rtl';text.textContent=`${chapterData[v-1]} (${ch}:${v})`;print.append(text)}const source=document.createElement('p');source.textContent='Qur’an text: Tanzil · https://tanzil.net · CC BY 3.0';print.append(source);document.body.append(print);document.body.classList.add('reader-printing');close();window.print()}catch{announce(c.unavailable);close()}};
 $('reader-pdf').onclick=async()=>{const r=range();if(!r)return;const button=$('reader-pdf');button.disabled=true;$('reader-export-status').textContent=lang==='fa'?'در حال آماده‌سازی PDF…':lang==='ar'?'جارٍ إعداد PDF…':'Preparing PDF…';try{
 chapterData??=await fetch(`/data/quran/${ch}.json`).then(r=>{if(!r.ok)throw Error();return r.json()});
 const {downloadVersePDF}=await import('./reader-pdf.js');await downloadVersePDF(chapterData.slice(r[0]-1,r[1]).map((text,i)=>({text,reference:`${ch}:${r[0]+i}`})),`furqan-${ch}-${r[0]}-${r[1]}.pdf`);close();
 }catch{$('reader-export-status').textContent=lang==='fa'?'ساخت PDF انجام نشد؛ دوباره امتحان کنید.':'PDF could not be created. Please try again.'}finally{button.disabled=false}};
 window.addEventListener('afterprint',()=>document.body.classList.remove('reader-printing'));
 document.addEventListener('click',e=>{const b=e.target.closest('[data-info]');if(!b||!['bookmarks','resume'].includes(b.dataset.info))return;e.stopImmediatePropagation();document.querySelector('dialog[open]')?.close();if(b.dataset.info==='bookmarks'){showBookmarks();$('reader-bookmarks').showModal()}else{const pos=read('furqan-reader-position',null);if(pos)jump(pos.chapter,pos.verse)}},true);
 $('theme')?.addEventListener('click',()=>queueMicrotask(()=>{prefs.theme=document.documentElement.dataset.theme;save('furqan-reader-settings',prefs);document.querySelector('[data-setting="theme"]').value=prefs.theme}));
 let scheduled=false;window.addEventListener('scroll',()=>{if(scheduled||document.querySelector('dialog[open]'))return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;const edge=toolbar.getBoundingClientRect().bottom+16;const verses=[...root.querySelectorAll('[data-verse]')];const active=verses.find(el=>el.getBoundingClientRect().bottom>edge);if(active)setCurrent(Number(active.dataset.verse))})},{passive:true});
 window.addEventListener('popstate',()=>{const v=Number(location.hash.match(/verse-(\d+)/)?.[1]);if(v&&$('verse-'+v)){setCurrent(v);$('verse-'+v).scrollIntoView()}});
 requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.add('reader-colors-ready')));
 document.fonts.ready.then(()=>requestAnimationFrame(()=>{if(location.hash&&$('verse-'+current))$('verse-'+current).scrollIntoView()}));
}
