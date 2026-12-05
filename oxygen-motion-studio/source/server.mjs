import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID,timingSafeEqual} from 'node:crypto';
import {Storyboard,presets} from './schema.mjs';
import {renderStoryboard,command} from './render.mjs';
import {renderA2E} from './a2e-render.mjs';
import {connectAgent} from './agent.mjs';
const root=path.dirname(fileURLToPath(import.meta.url));
try{process.loadEnvFile(path.join(root,'.env'));}catch(e){if(e.code!=='ENOENT')throw e;}
const data=path.resolve(process.env.DATA_DIR||path.join(root,'data'));
await fs.mkdir(path.join(data,'jobs'),{recursive:true});await fs.mkdir(path.join(data,'assets'),{recursive:true});
const jobs=new Map(),queue=[];let running=false;
for(const id of await fs.readdir(path.join(data,'jobs'))){try{const j=JSON.parse(await fs.readFile(path.join(data,'jobs',id,'job.json'),'utf8'));if(['queued','running'].includes(j.status)){j.status='failed';j.error='Service restarted; resubmit the saved storyboard.';}jobs.set(id,j);}catch{}}
const folder=id=>path.join(data,'jobs',id);
async function save(j){jobs.set(j.id,j);await fs.mkdir(folder(j.id),{recursive:true});await fs.writeFile(path.join(folder(j.id),'job.json'),JSON.stringify(j,null,2));}
async function external(url,options){const res=await fetch(url,{...options,signal:AbortSignal.timeout(180000)});if(!res.ok)throw Error(`Provider returned HTTP ${res.status}: ${(await res.text()).slice(0,200)}`);return res;}
async function work(){
 if(running)return;running=true;
 try{while(queue.length){const j=queue.shift();try{
  j.status='running';j.stage='audio';await save(j);const audios=[];
  for(let i=0;i<j.storyboard.scenes.length;i++){
   const s=j.storyboard.scenes[i];let audio;
   if(s.audio_id)audio=path.join(data,'assets',s.audio_id);
   else if(j.storyboard.narrate&&s.narration.trim()){
    const tts=agentServices.kokoro();
    const r=await external(tts.base_url.replace(/\/$/,'')+'/audio/speech',{method:'POST',headers:{'Content-Type':'application/json',...(tts.api_key?{Authorization:'Bearer '+tts.api_key}:{})},body:JSON.stringify({model:'kokoro',voice:tts.voice,input:s.narration,response_format:'wav',speed:tts.speed})});
    audio=path.join(folder(j.id),`voice-${i}.wav`);await fs.writeFile(audio,Buffer.from(await r.arrayBuffer()));
   }
   if(audio){const info=JSON.parse(await command('ffprobe',['-v','quiet','-show_format','-of','json',audio]));const duration=Number(info.format.duration);if(!Number.isFinite(duration)||duration<=0)throw Error('Audio duration could not be measured.');
    const original=s.duration;s.duration=duration+.3;if(s.duration>120)throw Error('Scene audio exceeds 120 seconds.');const scale=s.duration/original;for(const e of s.elements){e.at*=scale;e.duration*=scale;}
   }
   // Reserve a final hold so every element finishes before the cut.
   const end=Math.max(...s.elements.map(e=>e.at+e.duration));if(end>s.duration-.2){const factor=(s.duration-.2)/end;for(const e of s.elements){e.at*=factor;e.duration*=factor;}}
   audios.push(audio);
  }
  if(j.storyboard.scenes.reduce((n,s)=>n+s.duration,0)>1800)throw Error('Measured audio exceeds 30 minute runtime limit.');
  await fs.writeFile(path.join(folder(j.id),'storyboard.json'),JSON.stringify(j.storyboard,null,2));
  j.stage='rendering';await save(j);const renderer=j.storyboard.engine==='anything2explainer'?renderA2E:renderStoryboard;await renderer(j.storyboard,folder(j.id),audios,async progress=>{j.progress=progress;await save(j);});
  j.status='done';j.stage='complete';j.download_url=`/api/jobs/${j.id}/video`;await save(j);
 }catch(e){j.status='failed';j.error=e.message;await save(j);}}}finally{running=false;}
}
const app=express();app.use(express.json({limit:'30mb'}));
app.get('/health',(_req,res)=>res.json({status:'ok',version:'0.3.1',default_engine:'anything2explainer'}));
app.use('/api',(req,res,next)=>{const expected=process.env.API_TOKEN;if(expected){const actual=Buffer.from((req.headers.authorization||'').replace(/^Bearer /,''));const desired=Buffer.from(expected);if(actual.length!==desired.length||!timingSafeEqual(actual,desired))return res.status(401).json({error:'Bearer token required'});}next();});
app.get('/api/presets',(_req,res)=>res.json(presets));
const agentServices=await connectAgent(app,{root,data});
app.get('/api/jobs',(_req,res)=>res.json([...jobs.values()].reverse().slice(0,100).map(({storyboard,...j})=>j)));
app.post('/api/assets',async(req,res)=>{const {base64}=req.body;if(typeof base64!=='string'||!base64.length||!/^[A-Za-z0-9+/=\r\n]+$/.test(base64))return res.status(400).json({error:'Provide audio bytes as base64'});const id=randomUUID();const file=path.join(data,'assets',id);await fs.writeFile(file,Buffer.from(base64,'base64'));try{const metadata=JSON.parse(await command('ffprobe',['-v','quiet','-show_streams','-of','json',file]));if(!metadata.streams?.some(s=>s.codec_type==='audio'))throw Error('No audio stream');}catch{await fs.unlink(file);return res.status(400).json({error:'Upload must be readable audio'});}res.status(201).json({audio_id:id});});
app.post('/api/jobs',async(req,res)=>{if(queue.length>=20)return res.status(429).json({error:'Render queue is full'});const result=Storyboard.safeParse(req.body);if(!result.success)return res.status(400).json({error:result.error.flatten()});const j={id:randomUUID(),status:'queued',stage:'queued',progress:0,created_at:new Date().toISOString(),storyboard:result.data};await save(j);queue.push(j);res.status(202).json({id:j.id,status:j.status,status_url:`/api/jobs/${j.id}`});void work();});
app.get('/api/jobs/:id',(req,res)=>{const j=jobs.get(req.params.id);if(!j)return res.sendStatus(404);res.json(j);});
app.delete('/api/jobs/:id',async(req,res)=>{const j=jobs.get(req.params.id);if(!j)return res.sendStatus(404);if(j.status==='running')return res.status(409).json({error:'Cannot delete a render while it is running.'});const qi=queue.findIndex(x=>x.id===j.id);if(qi!==-1)queue.splice(qi,1);jobs.delete(j.id);await fs.rm(folder(j.id),{recursive:true,force:true});res.json({deleted:j.id});});
app.post('/api/jobs/clear-failed',async(_req,res)=>{const ids=[...jobs.values()].filter(j=>j.status==='failed').map(j=>j.id);for(const id of ids){jobs.delete(id);await fs.rm(folder(id),{recursive:true,force:true});}res.json({deleted:ids.length});});
app.get('/api/jobs/:id/video',(req,res)=>{const j=jobs.get(req.params.id);if(j?.status!=='done')return res.status(404).json({error:'Video not ready'});res.download(path.join(folder(j.id),'video.mp4'),'motion-studio.mp4');});
app.use(express.static(path.join(root,'public')));
app.use((err,_req,res,_next)=>{console.error(err.message);res.status(err.status||400).json({error:err.message});});
const server=app.listen(Number(process.env.PORT||8010),'0.0.0.0',()=>console.log('Motion Studio listening on '+server.address().port));
