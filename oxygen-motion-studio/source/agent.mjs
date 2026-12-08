import fs from 'node:fs/promises';
import path from 'node:path';
import {z} from 'zod';
import {randomUUID} from 'node:crypto';
import {Scene,Storyboard,THEME_IDS} from './schema.mjs';
import {LEMO_STYLES} from './skills/lemo-styles.mjs';

export const AgentRequest=z.object({input_type:z.enum(['topic','script']).default('topic'),topic:z.string().max(12000).optional(),script:z.string().max(24000).optional(),text:z.string().max(24000).optional(),duration_seconds:z.number().min(15).max(900).default(60),mode:z.enum(['whiteboard','diagram','typography']).default('diagram'),theme:z.enum(THEME_IDS).default('reference'),resolution:z.enum(['720p','1080p']).default('1080p'),narrate:z.boolean().default(false),captions:z.boolean().default(false),progress_bar:z.boolean().default(true)}).superRefine((v,c)=>{if(!(v.input_type==='script'?(v.script||v.text):(v.topic||v.text))?.trim())c.addIssue({code:'custom',message:'Supply a topic or a script for the selected input type.'});});
const Script=z.object({title:z.string().min(1).max(100),scenes:z.array(z.object({title:z.string().min(1).max(80),narration:z.string().min(1).max(1800)})).min(1).max(60)});
export function parseJSON(content){
 if(typeof content!=='string')throw Error('AI provider returned no text JSON response.');
 const text=content.trim().replace(/^```(?:json)?\s*/i,'').replace(/```\s*$/,'');return JSON.parse(text);
}
export function splitScript(text){
 const paragraphs=text.trim().split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean);const beats=[];
 for(const p of paragraphs){const sentences=p.replace(/\s+/g,' ').split(/(?<=[.!?])\s+(?=[A-Z"'])/);let buffer='';
  for(const sentence of sentences){if(buffer&&(buffer+' '+sentence).split(/\s+/).length>45){beats.push(buffer);buffer='';}const words=sentence.split(/\s+/);while(words.length>60){if(buffer){beats.push(buffer);buffer='';}beats.push(words.splice(0,40).join(' '));}buffer+=(buffer?' ':'')+words.join(' ');}if(buffer)beats.push(buffer);
 }
 if(beats.length>60)throw Error('Script needs more than 60 scenes. Split it into multiple projects.');
 return Script.parse({title:'Script explainer',scenes:beats.map((narration,i)=>({title:'Scene '+(i+1),narration}))});
}
const bounded=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function compileScenes(visuals,locked){
 if(!Array.isArray(visuals)||visuals.length!==locked.length)throw Error('Storyboard must contain exactly '+locked.length+' scenes in the supplied order.');
 const notes=[];
 const scenes=visuals.map((visual,i)=>{
  const duration=Math.max(4,locked[i].narration.split(/\s+/).length/2.3+.6);
  const rawElements=Array.isArray(visual?.elements)?visual.elements.map(el=>{
   if(!el||typeof el!=='object')return el;
   const e={...el};
   if(typeof e.x!=='number'||!Number.isFinite(e.x))e.x=120;
   if(typeof e.y!=='number'||!Number.isFinite(e.y))e.y=220;
   e.x=bounded(e.x,90,1160);e.y=bounded(e.y,170,570);
   if(typeof e.width!=='number'||!Number.isFinite(e.width)||e.width<=0)e.width=e.type==='sketch'?160:240;
   if(typeof e.height!=='number'||!Number.isFinite(e.height)||e.height<=0)e.height=e.type==='sketch'?160:60;
   if(typeof e.duration!=='number'||!Number.isFinite(e.duration)||e.duration<=0)e.duration=0.6;
   if(typeof e.at!=='number'||!Number.isFinite(e.at)||e.at<0)e.at=0;
   if(typeof e.fontSize!=='number'||!Number.isFinite(e.fontSize)||e.fontSize<12)e.fontSize=24;
   return e;
  }):visual?.elements;
  const scene=Scene.parse({...visual,elements:rawElements,title:locked[i].title,narration:locked[i].narration,duration});
  for(const e of scene.elements){
   const before=JSON.stringify(e);
   e.x=bounded(e.x,90,1160);e.y=bounded(e.y,170,570);
   if(typeof e.x2==='number'&&Number.isFinite(e.x2))e.x2=bounded(e.x2,90,1190);
   if(typeof e.y2==='number'&&Number.isFinite(e.y2))e.y2=bounded(e.y2,170,600);
   e.width=bounded(e.width,20,1190-e.x);e.height=bounded(e.height,20,600-e.y);
   if(e.type==='text'){const max=1190-e.x;const longest=Math.max(...e.text.split(/\s+/).map(s=>s.length));e.fontSize=bounded(e.fontSize,14,Math.max(14,Math.floor(max/Math.max(1,longest*.62))));}
   if(e.type==='box'){const longest=Math.max(...e.text.split(/\s+/).map(s=>s.length));e.fontSize=bounded(e.fontSize,14,Math.max(14,Math.floor((e.width-16)/Math.max(1,longest*.62))));}
   if(e.type==='sketch'&&!e.icon)e.icon='star';
   if(e.type==='path'&&!/^\s*[Mm]\s*[-+\d.]/.test(e.d))throw Error('Scene '+(i+1)+' contains an invalid or empty SVG path.');
   if(before!==JSON.stringify(e))notes.push('Scene '+(i+1)+': adjusted element to the render safe area.');
  }
  const end=Math.max(...scene.elements.map(e=>e.at+e.duration));
  if(end>duration-.6){const scale=(duration-.6)/end;scene.elements.forEach(e=>{e.at*=scale;e.duration*=scale;});notes.push('Scene '+(i+1)+': adjusted reveals to finish before the final hold.');}
  return scene;
 });
 return {scenes,notes};
}

export async function planWithAgent(input,{root,chat,onStage=async()=>{}}){
 const request=AgentRequest.parse(input);
 const skill=await fs.readFile(path.join(root,'skills/motion-pipeline/SKILL.md'),'utf8');
 const core=await fs.readFile(path.join(root,'skills/planning.md'),'utf8');
 const lemo=LEMO_STYLES[request.theme];
 const sketchPlaybook=`\n\n## Active Lemo-Opuscar Style (${lemo?.label||''})\n${lemo?.guidance||''}\n\n### Visual Composition Rules for Lemo-Opuscar (Sketch & Board / Cartoons)\n- Ignore dark reference-film styling; use the active light/chalkboard paper palette.\n- Use \`variant\`: \`"highlight"\` (yellow/accent marker swipe on \`text\`, \`box\`, or thick \`path\`), \`"accent"\` (accent border/stroke/text), \`"badge"\` (solid accent pill/circle for step numbers \`1\`, \`2\`, \`3\` or key takeaways), \`"dashed"\` (hand-drawn dashed sketch outline).\n- Use 2D & curved \`arrow\`s (\`x2\`, \`y2\`, \`curve\`) so flows go top-to-bottom, radial, diagonal, or curved — NEVER default every scene to a flat left-to-right row.\n- Use \`type: "sketch"\` with \`icon\` (\`person\`, \`couple\`, \`family\`, \`heart\`, \`gift\`, \`celebration\`, \`house\`, \`lightbulb\`, \`star\`, \`book\`, \`clock\`, \`globe\`, \`speech\`, \`check\`, \`music\`) to draw expressive stroke-by-stroke illustrations.\n- Rotate through distinct layouts across scenes: (A) Hero sketch + highlighted callout + curved arrows, (B) Hub-and-spoke radial map, (C) 2x2 Sketchnote poster quadrants with numbered \`badge\` circles, (D) Top-to-bottom stepped journey, (E) Split comparison with divider \`path\`.
- Fill the 1280x720 canvas purposefully with 6-9 elements per scene (give \`sketch\` elements \`width: 150..200, height: 150..200\`), avoiding empty sparse slides.`;
 const guidance=skill+(lemo?sketchPlaybook:'\n'+core);
 const trace=[];
 async function ask(stage,prompt,validate){
  await onStage(stage);let error='';
  for(let attempt=0;attempt<3;attempt++){
   const user=prompt+(error?'\nYour previous JSON failed validation: '+error+'\nReturn a fully corrected JSON object.':'');
   try{const raw=await chat([{role:'system',content:guidance},{role:'user',content:user}]);const value=validate(parseJSON(raw));trace.push({stage,attempts:attempt+1});return value;}catch(e){if(e.providerFailure)throw e;error=String(e.message).slice(0,1600);}
  }throw Error(stage+' failed after three attempts: '+error);
 }
 let script;
 if(request.input_type==='script'){await onStage('reading_script');script=splitScript(request.script||request.text);trace.push({stage:'reading_script',preserved:true});}
 else script=await ask('writing_script','Write a narrated explainer about this source topic. Target '+request.duration_seconds+' seconds, approximately '+Math.round(request.duration_seconds*140/60)+' spoken words total. Return the script-writer JSON contract. Topic/source material follows:\n'+(request.topic||request.text),value=>Script.parse(value));
 const compiled=[],notes=[];
 const schema=JSON.stringify(z.toJSONSchema(Scene,{io:'input'}));
 for(let start=0;start<script.scenes.length;start+=4){
  const group=script.scenes.slice(start,start+4);
  const result=await ask('storyboarding_'+(start+1)+'_'+(start+group.length),'Design scene visuals for these LOCKED narration beats. Keep their order and count. Mode: '+request.mode+'. Theme: '+request.theme+'. Overall title: '+script.title+'. Full narration for continuity: '+script.scenes.map(s=>s.narration).join(' ')+'\nIMPORTANT: Make each scene visually distinct! Use 2D/curved arrows (`x2`,`y2`,`curve`), `variant` (`"highlight"`,`"accent"`,`"badge"`,`"dashed"`), `sketch` icons, and custom SVG `path`s so scenes look like rich visual notes, never a repetitive box-arrow-box template.\nReturn {"scenes":[...]} using this scene schema: '+schema+'\nLocked beats: '+JSON.stringify(group),value=>compileScenes(value.scenes,group));
  compiled.push(...result.scenes);notes.push(...result.notes);
 }
 await onStage('validating');
 const storyboard=Storyboard.parse({title:script.title,engine:'anything2explainer',mode:request.mode,theme:request.theme,resolution:request.resolution,fps:30,narrate:request.narrate,captions:request.captions,progress_bar:request.progress_bar,scenes:compiled});
 return {storyboard,script,notes:[...new Set(notes)],trace,estimated_seconds:Math.round(compiled.reduce((n,s)=>n+s.duration,0)),skill:'motion-studio-pipeline@1.0.0'};
}

export async function connectAgent(app,{root,data}){
 const settingsFile=path.join(data,'ai-settings.json');let saved={};try{saved=JSON.parse(await fs.readFile(settingsFile,'utf8'));}catch{}
 const settings=()=>({base_url:saved.base_url??(process.env.LLM_BASE_URL||'http://host.docker.internal:20128/v1'),model:saved.model??(process.env.LLM_MODEL||'auto/best-coding-fast'),api_key:saved.api_key??process.env.LLM_API_KEY??''});
 const kokoro=()=>({base_url:saved.kokoro_base_url||process.env.KOKORO_BASE_URL||'http://host.docker.internal:8877/v1',voice:saved.kokoro_voice||process.env.KOKORO_VOICE||'am_onyx',speed:saved.kokoro_speed||1,api_key:saved.kokoro_api_key??process.env.KOKORO_API_KEY??''});
 const publicSettings=()=>{const s=settings(),tts=kokoro();return {base_url:s.base_url,model:s.model,has_api_key:Boolean(s.api_key),configured:Boolean(s.base_url&&s.model),kokoro_base_url:tts.base_url,kokoro_voice:tts.voice,kokoro_speed:tts.speed,kokoro_has_api_key:Boolean(tts.api_key),presets:[{name:'OmniRoute (Umbrel)',url:'http://host.docker.internal:20128/v1',model:'auto/best-coding-fast'},{name:'FreeLLMAPI (Umbrel)',url:'http://host.docker.internal:3001/v1',model:''},{name:'Custom OpenAI-compatible',url:'',model:''}]};};
 const validateURL=url=>{const u=new URL(url);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.search||u.hash)throw Error('Use an HTTP(S) base URL without embedded credentials or query strings.');return u.href.replace(/\/$/,'');};
 const headers=()=>({'Content-Type':'application/json',...(settings().api_key?{Authorization:'Bearer '+settings().api_key}:{})});
 async function chat(messages){
  const s=settings();if(!s.base_url||!s.model){const e=Error('Configure the AI provider and model in AI connection settings.');e.providerFailure=true;throw e;}
  try{
   const r=await fetch(validateURL(s.base_url)+'/chat/completions',{method:'POST',headers:headers(),body:JSON.stringify({model:s.model,messages,temperature:.65}),signal:AbortSignal.timeout(180000)});
   if(!r.ok){const e=Error('AI provider returned HTTP '+r.status+'. Check its URL, key, model and availability.');e.providerFailure=true;throw e;}
   const result=await r.json();return result.choices?.[0]?.message?.content;
  }catch(e){if(e.providerFailure)throw e;const error=Error('AI connection failed: '+(e.name==='TimeoutError'?'request timed out':e.message));error.providerFailure=true;throw error;}
 }
 app.get('/api/ai/settings',(_req,res)=>res.json(publicSettings()));
 app.post('/api/ai/settings',async(req,res)=>{
  const p=z.object({base_url:z.string().max(500),model:z.string().max(200),api_key:z.string().max(500).optional(),clear_api_key:z.boolean().optional(),kokoro_base_url:z.string().max(500).optional(),kokoro_voice:z.string().min(1).max(100).optional(),kokoro_speed:z.number().min(.5).max(2).optional(),kokoro_api_key:z.string().max(500).optional(),clear_kokoro_api_key:z.boolean().optional()}).parse(req.body);
  const base=p.base_url?validateURL(p.base_url):'',ttsBase=p.kokoro_base_url?validateURL(p.kokoro_base_url):kokoro().base_url;
  const key=(value,clear,old,newBase,oldBase)=>value?.trim()?value.trim():clear||newBase!==oldBase?'':old;
  const next={base_url:base,model:p.model.trim(),api_key:key(p.api_key,p.clear_api_key,settings().api_key,base,settings().base_url),kokoro_base_url:ttsBase,kokoro_voice:p.kokoro_voice||kokoro().voice,kokoro_speed:p.kokoro_speed||kokoro().speed,kokoro_api_key:key(p.kokoro_api_key,p.clear_kokoro_api_key,kokoro().api_key,ttsBase,kokoro().base_url)};
  await fs.writeFile(settingsFile,JSON.stringify(next,null,2),{mode:0o600});saved=next;res.json(publicSettings());
 });
 app.get('/api/ai/models',async(_req,res)=>{if(!settings().base_url)return res.status(400).json({error:'Save a provider base URL first.'});const r=await fetch(validateURL(settings().base_url)+'/models',{headers:headers(),signal:AbortSignal.timeout(20000)});if(!r.ok)return res.status(502).json({error:'Model discovery returned HTTP '+r.status});const result=await r.json();res.json({models:(result.data||[]).map(m=>m.id).filter(x=>typeof x==='string')});});
 app.get('/api/ai/voices',async(_req,res)=>{const s=kokoro();const r=await fetch(validateURL(s.base_url)+'/audio/voices',{headers:s.api_key?{Authorization:'Bearer '+s.api_key}:{},signal:AbortSignal.timeout(20000)});if(!r.ok)return res.status(502).json({error:'Kokoro voice discovery returned HTTP '+r.status});const result=await r.json();res.json({voices:(result.voices||[]).map(v=>typeof v==='string'?v:v.id||v.name).filter(Boolean)});});
 const plansDir=path.join(data,'plans');await fs.mkdir(plansDir,{recursive:true});const plans=new Map(),pending=[];let busy=false;
 for(const id of await fs.readdir(plansDir)){try{const p=JSON.parse(await fs.readFile(path.join(plansDir,id),'utf8'));if(['queued','running'].includes(p.status)){p.status='failed';p.error='Service restarted during planning; submit again.';}plans.set(p.id,p);}catch{}}
 const save=async p=>{plans.set(p.id,p);await fs.writeFile(path.join(plansDir,p.id+'.json'),JSON.stringify(p,null,2));};
 async function work(){if(busy)return;busy=true;try{while(pending.length){const p=pending.shift();try{p.status='running';await save(p);const result=await planWithAgent(p.request,{root,chat,onStage:async stage=>{p.stage=stage;await save(p);}});Object.assign(p,result,{status:'done',stage:'ready_to_edit'});await save(p);}catch(e){p.status='failed';p.error=e.message;await save(p);}}}finally{busy=false;}}
 app.post('/api/agent',async(req,res)=>{if(!publicSettings().configured)return res.status(503).json({error:'Configure AI connection settings first.'});if(pending.length>=10)return res.status(429).json({error:'AI planning queue is full.'});const request=AgentRequest.parse(req.body);const p={id:randomUUID(),request,status:'queued',stage:'queued',created_at:new Date().toISOString()};await save(p);pending.push(p);res.status(202).json({id:p.id,status_url:'/api/agent/'+p.id});void work();});
 app.get('/api/agent/:id',(req,res)=>{const p=plans.get(req.params.id);if(!p)return res.sendStatus(404);res.json(p);});
 app.get('/api/skills',async(_req,res)=>res.json({name:'motion-studio-pipeline',version:'1.1.0',content:await fs.readFile(path.join(root,'skills/motion-pipeline/SKILL.md'),'utf8'),styles:Object.values(LEMO_STYLES).map(({id,label,guidance})=>({id,label,guidance}))}));
 // Compatibility route: existing n8n planners can still request a synchronous storyboard.
 app.post('/api/plan',async(req,res)=>{const result=await planWithAgent(req.body,{root,chat});res.json(result.storyboard);});
 return {kokoro};
}
