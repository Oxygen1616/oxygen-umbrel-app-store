import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import path from 'node:path';
export async function command(bin,args){
  const child=spawn(bin,args,{windowsHide:true});let out='',err='';
  child.stdout.on('data',d=>out+=d);child.stderr.on('data',d=>{err=(err+d).slice(-6000);});
  const [code]=await once(child,'close');if(code!==0)throw Error(`${bin}: ${err}`);return out;
}
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function sceneHTML(scene,mode){
  const content=scene.elements.map((e,i)=>{
    let shape='';
    if(e.type==='path')shape=`<path d="${esc(e.d)}"/>`;
    if(e.type==='arrow')shape=`<path d="M${e.x} ${e.y} h${e.width} m-18 -14 l18 14 -18 14"/>`;
    if(e.type==='box')shape=`<rect x="${e.x}" y="${e.y}" width="${e.width}" height="${e.height}" rx="12"/>`;
    if(e.type==='circle')shape=`<ellipse cx="${e.x+e.width/2}" cy="${e.y+e.height/2}" rx="${e.width/2}" ry="${e.height/2}"/>`;
    const text=e.text?`<text x="${e.x+(e.type==='box'?e.width/2:0)}" y="${e.y+(e.type==='box'?e.height/2+10:0)}" font-size="${e.fontSize}" text-anchor="${e.type==='box'?'middle':'start'}">${esc(e.text)}</text>`:'';
    return `<g id="e${i}" data-at="${e.at}" data-dur="${e.duration}">${shape}${text}</g>`;
  }).join('');
  return `<!doctype html><html><head><style>body{margin:0;background:#fff}svg{display:block;width:1280px;height:720px}path,rect,ellipse{stroke:#111;stroke-width:5;fill:none;stroke-linecap:round;stroke-linejoin:round}text{fill:#111;font-family:DejaVu Sans,Arial,sans-serif;font-weight:600}</style></head><body><svg viewBox="0 0 1280 720"><text x="80" y="100" font-size="36">${esc(scene.title)}</text>${content}<circle id="tip" r="7" fill="#111"/></svg><script>
const mode=${JSON.stringify(mode)};
window.seek=t=>{let active=null;document.querySelectorAll('g').forEach(g=>{const p=Math.max(0,Math.min(1,(t-Number(g.dataset.at))/Number(g.dataset.dur)));g.style.opacity=p>0?1:0;const shape=g.querySelector('path,rect,ellipse');if(shape){const len=shape.getTotalLength();shape.style.strokeDasharray=len;shape.style.strokeDashoffset=len*(1-p);if(p>0&&p<1&&mode==='whiteboard')active=shape.getPointAtLength(len*p);}g.querySelectorAll('text').forEach(el=>{el.style.opacity=shape?(p===1?1:0):p;el.style.transform=shape?'':('translateY('+((1-p)*24)+'px)');});});const tip=document.getElementById('tip');tip.style.display=active?'block':'none';if(active){tip.setAttribute('cx',active.x);tip.setAttribute('cy',active.y);}};window.seek(0);
</script></body></html>`;
}
export async function renderStoryboard(board,folder,audioFiles,onProgress){
  const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--disable-dev-shm-usage']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
    const clips=[];let completed=0;const total=board.scenes.reduce((n,s)=>n+Math.ceil(s.duration*board.fps),0);
    for(let i=0;i<board.scenes.length;i++){
      const scene=board.scenes[i],frameDir=path.join(folder,`frames-${i}`);await fs.mkdir(frameDir,{recursive:true});
      await page.setContent(sceneHTML(scene,board.mode));await page.evaluate(()=>document.fonts.ready);
      const frames=Math.ceil(scene.duration*board.fps);
      for(let f=0;f<frames;f++){
        await page.evaluate(t=>window.seek(t),Math.min(scene.duration,(f+.5)/board.fps));
        await page.screenshot({path:path.join(frameDir,`${String(f).padStart(6,'0')}.png`)});
        if(f%board.fps===0)await onProgress(Math.round(++completed/total*90));else completed++;
      }
      const clip=path.join(folder,`scene-${i}.mp4`);
      const args=['-y','-framerate',String(board.fps),'-i',path.join(frameDir,'%06d.png')];
      if(audioFiles[i])args.push('-i',audioFiles[i]);else args.push('-f','lavfi','-i','anullsrc=r=48000:cl=stereo');
      args.push('-map','0:v:0','-map','1:a:0','-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','-af','apad','-ar','48000','-ac','2','-c:a','aac','-t',String(frames/board.fps),clip);
      await command('ffmpeg',args);clips.push(clip);await fs.rm(frameDir,{recursive:true,force:true});
    }
    await fs.writeFile(path.join(folder,'clips.txt'),clips.map(c=>`file '${path.basename(c)}'`).join('\n'));
    await command('ffmpeg',['-y','-f','concat','-safe','0','-i',path.join(folder,'clips.txt'),'-c','copy','-movflags','+faststart',path.join(folder,'video.mp4')]);
    await onProgress(100);
  }finally{await browser.close();}
}
