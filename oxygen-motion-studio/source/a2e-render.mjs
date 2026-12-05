import {fork} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
export async function renderA2E(board,folder,audios,onProgress){
 const props={board,audioSources:await Promise.all(audios.map(async file=>file?'data:audio/wav;base64,'+(await fs.readFile(file)).toString('base64'):null))};
 const input=path.join(folder,'remotion-input.json');await fs.writeFile(input,JSON.stringify(props));
 await new Promise((resolve,reject)=>{
  const child=fork(path.join(root,'a2e-worker.mjs'),[input,folder],{silent:true});let error='',pending=Promise.resolve();
  child.stderr.on('data',d=>{error=(error+d).slice(-6000);});
  child.on('message',m=>{if(typeof m.progress==='number')pending=pending.then(()=>onProgress(m.progress));if(m.error)error=m.error;});
  child.on('error',reject);child.on('close',code=>{pending.then(()=>code===0?resolve():reject(Error(error||'Remotion worker exited '+code))).catch(reject);});
 });
}
