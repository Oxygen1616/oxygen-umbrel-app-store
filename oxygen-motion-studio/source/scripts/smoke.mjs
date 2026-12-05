import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import {presets,Storyboard} from '../schema.mjs';
import {command,sceneHTML} from '../render.mjs';
import {chromium} from 'playwright';
const data=path.resolve('data/smoke-'+Date.now());
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0',DATA_DIR:data,API_TOKEN:'smoke-token'},stdio:['ignore','pipe','pipe'],windowsHide:true});
server.stderr.on('data',d=>process.stderr.write(d));
try{
 const port=await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Server startup timeout')),15000);server.once('error',reject);server.stdout.on('data',d=>{const m=String(d).match(/listening on (\d+)/);if(m){clearTimeout(timeout);resolve(m[1]);}});});
 const base='http://127.0.0.1:'+port;const headers={'Content-Type':'application/json',Authorization:'Bearer smoke-token'};
 const unauth=await fetch(base+'/api/jobs');if(unauth.status!==401)throw Error('Authentication check failed');
 const scenes=Object.values(presets).map(p=>({...p.scenes[0],duration:2}));
 await command('ffmpeg',['-y','-f','lavfi','-i','sine=frequency=440:duration=1.7',path.join(data,'test-tone.wav')]);
 const upload=await fetch(base+'/api/assets',{method:'POST',headers,body:JSON.stringify({base64:(await fs.readFile(path.join(data,'test-tone.wav'))).toString('base64')})});
 const asset=await upload.json();if(upload.status!==201)throw Error(JSON.stringify(asset));scenes[0].audio_id=asset.audio_id;
 const board=Storyboard.parse({title:'Three animation modes smoke',mode:'whiteboard',theme:process.env.SMOKE_THEME||'reference',resolution:'1080p',fps:12,scenes});
 const res=await fetch(base+'/api/jobs',{method:'POST',headers,body:JSON.stringify(board)});const submitted=await res.json();if(res.status!==202)throw Error(JSON.stringify(submitted));
 let result;const deadline=Date.now()+600000;
 while(Date.now()<deadline){result=await(await fetch(base+submitted.status_url,{headers})).json();if(['failed','done'].includes(result.status))break;await new Promise(r=>setTimeout(r,500));}
 if(result.status!=='done')throw Error(result.error||'Render timeout');
 const video=await fetch(base+result.download_url,{headers});if(!video.ok)throw Error('Video download failed');await fs.writeFile(path.join(data,'sample.mp4'),Buffer.from(await video.arrayBuffer()));
 const info=JSON.parse(await command('ffprobe',['-v','quiet','-show_streams','-show_format','-of','json',path.join(data,'sample.mp4')]));
 if(!info.streams.some(s=>s.codec_type==='video')||!info.streams.some(s=>s.codec_type==='audio'))throw Error('Missing media streams');
 if(Math.abs(Number(info.format.duration)-6)>.3)throw Error('Unexpected video duration');
 const browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});try{const page=await browser.newPage({viewport:{width:1280,height:720}});for(const [mode,preset]of Object.entries(presets)){await page.setContent(sceneHTML(Storyboard.parse(preset).scenes[0],mode));await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>window.seek(4.5));await page.screenshot({path:path.join(data,mode+'.png')});}}finally{await browser.close();}
 console.log('PASS: authenticated queue -> three-scene MP4 -> download and ffprobe; preset stills saved.');console.log(data);
}finally{server.kill();}
