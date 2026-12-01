// Fail locally/CI before upload when the Cloudflare Pages file limit is exceeded.
import fs from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve('dist'), limit=20000;
async function count(dir){
  let total=0;
  for(const entry of await fs.readdir(dir,{withFileTypes:true})){
    total+=entry.isDirectory()?await count(path.join(dir,entry.name)):1;
  }
  return total;
}
const total=await count(root);
console.log(`Deployment assets: ${total}/${limit} files (${limit-total} remaining).`);
if(total>limit)throw Error(`Cloudflare Pages file limit exceeded by ${total-limit} files.`);
