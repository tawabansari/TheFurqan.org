// Browser-native Arabic shaping, rendered at print resolution. No remote service.
// Page images preserve Quranic marks; ActualText retains the source for assistive readers.
const encode = value => new TextEncoder().encode(value);
const join = chunks => {const out=new Uint8Array(chunks.reduce((n,c)=>n+c.length,0));let at=0;for(const c of chunks){out.set(c,at);at+=c.length}return out};
const actualText = text => 'FEFF'+Array.from({length:text.length},(_,i)=>text.charCodeAt(i).toString(16).padStart(4,'0')).join('');
function makePDF(pages){
 const count=pages.length,objects=new Map();
 objects.set(1,encode('<< /Type /Catalog /Pages 2 0 R >>'));
 objects.set(2,encode(`<< /Type /Pages /Count ${count} /Kids [${pages.map((_,i)=>`${3+i*3} 0 R`).join(' ')}] >>`));
 pages.forEach((page,i)=>{const id=3+i*3;
 objects.set(id,encode(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Image ${id+1} 0 R >> >> /Contents ${id+2} 0 R >>`));
 objects.set(id+1,join([encode(`<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.bytes.length} >>\nstream\n`),page.bytes,encode('\nendstream')]));
 const content=encode(`/Span << /ActualText <${actualText(page.text)}> >> BDC\nq 595.28 0 0 841.89 0 0 cm /Image Do Q\nEMC`);
 objects.set(id+2,join([encode(`<< /Length ${content.length} >>\nstream\n`),content,encode('\nendstream')]));
 });
 const chunks=[encode('%PDF-1.4\n')],offsets=[0];let offset=chunks[0].length;
 for(let i=1;i<=objects.size;i++){offsets[i]=offset;const chunk=join([encode(`${i} 0 obj\n`),objects.get(i),encode('\nendobj\n')]);chunks.push(chunk);offset+=chunk.length}
 chunks.push(encode(`xref\n0 ${objects.size+1}\n0000000000 65535 f \n${offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${objects.size+1} /Root 1 0 R >>\nstartxref\n${offset}\n%%EOF`));
 return new Blob(chunks,{type:'application/pdf'});
}
export async function downloadVersePDF(verses,filename){
 await document.fonts.load('48px "Amiri Quran"');await document.fonts.ready;
 const canvas=document.createElement('canvas');canvas.width=1240;canvas.height=1754;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
 const pages=[];let y=170,pageText=[];
 function begin(){ctx.fillStyle='#fff';ctx.fillRect(0,0,1240,1754);ctx.fillStyle='#111';ctx.direction='ltr';ctx.textAlign='left';ctx.font='26px sans-serif';ctx.fillText('The Furqan | Qur’an',90,75);ctx.strokeStyle='#aaa';ctx.beginPath();ctx.moveTo(90,100);ctx.lineTo(1150,100);ctx.stroke();y=170;pageText=[];}
 async function finish(){ctx.direction='ltr';ctx.textAlign='left';ctx.font='18px sans-serif';ctx.fillStyle='#444';ctx.fillText('Qur’an text: Tanzil · https://tanzil.net · CC BY 3.0',90,1650);ctx.fillText(`TheFurqan.org · ${pages.length+1}`,90,1685);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94));if(!blob)throw Error('PDF rendering failed');pages.push({bytes:new Uint8Array(await blob.arrayBuffer()),text:pageText.join('\n')});}
 begin();
 for(const verse of verses){
  if(y>1450){await finish();begin()}
  ctx.direction='ltr';ctx.textAlign='left';ctx.font='24px sans-serif';ctx.fillStyle='#444';ctx.fillText(verse.reference,90,y);y+=85;pageText.push(verse.reference);
  const lines=[];let line='';ctx.font='48px "Amiri Quran"';
  for(const word of verse.text.split(/\s+/)){const candidate=line?line+' '+word:word;if(line&&ctx.measureText(candidate).width>1060){lines.push(line);line=word}else line=candidate}if(line)lines.push(line);
  for(const text of lines){if(y>1530){await finish();begin();y+=45}ctx.direction='rtl';ctx.textAlign='right';ctx.font='48px "Amiri Quran"';ctx.fillStyle='#111';ctx.fillText(text,1150,y);pageText.push(text);y+=100}y+=30;
 }
 await finish();const url=URL.createObjectURL(makePDF(pages)),link=document.createElement('a');link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
