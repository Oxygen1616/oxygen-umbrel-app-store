import {bundle} from '@remotion/bundler';
import {selectComposition,renderMedia,renderStill} from '@remotion/renderer';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {createHash} from 'node:crypto';
const root=path.dirname(fileURLToPath(import.meta.url));
process.on('disconnect',()=>process.exit(1));
try{
 const [input,folder]=process.argv.slice(2);const inputProps=JSON.parse(await fs.readFile(input,'utf8'));
 const hash=createHash('sha256').update(await fs.readFile(path.join(root,'remotion/index.tsx'))).update(await fs.readFile(path.join(root,'package-lock.json'))).digest('hex').slice(0,16);
 const cache=path.resolve(folder,'../..','remotion-cache',hash);let serveUrl;
 try{await fs.access(path.join(cache,'index.html'));serveUrl=cache;}catch{serveUrl=await bundle({entryPoint:path.join(root,'remotion/index.tsx'),publicDir:path.join(root,'vendor/anything2explainer/template/public'),outDir:cache,onProgress:progress=>process.send?.({progress:Math.round(progress*.15)})});}
 const browserExecutable=process.env.REMOTION_BROWSER_EXECUTABLE||process.env.CHROMIUM_EXECUTABLE||chromium.executablePath();
 const common={serveUrl,inputProps,browserExecutable,chromeMode:'chrome-for-testing',chromiumOptions:{gl:'swangle'}};
 const composition=await selectComposition({...common,id:'MotionExplainer'});
 // Save a representative frame of each scene for review before final encoding.
 let cursor=0;for(let i=0;i<inputProps.board.scenes.length;i++){
  const frames=Math.ceil(inputProps.board.scenes[i].duration*composition.fps);
  await renderStill({...common,composition,frame:Math.min(composition.durationInFrames-1,cursor+Math.floor(frames*.65)),output:path.join(folder,`preview-${i}.png`)});cursor+=frames;
 }
 await renderMedia({...common,composition,codec:'h264',pixelFormat:'yuv420p',outputLocation:path.join(folder,'video.mp4'),concurrency:Number(process.env.RENDER_CONCURRENCY||2),onProgress:({progress})=>process.send?.({progress:15+Math.round(progress*85)})});
 if(process.send)await new Promise(resolve=>process.send({progress:100},resolve));
 process.exit(0);
}catch(e){if(process.send)await new Promise(resolve=>process.send({error:e.stack||e.message},resolve));process.exit(1);}
