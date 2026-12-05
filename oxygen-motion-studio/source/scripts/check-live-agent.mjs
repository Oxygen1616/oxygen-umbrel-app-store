import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import {command} from '../render.mjs';
const data=path.resolve('data/live-agent-'+Date.now());await fs.mkdir(data,{recursive:true});
const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0',DATA_DIR:data,LLM_BASE_URL:process.env.TEST_LLM_URL||'http://192.168.1.15:20128/v1',LLM_MODEL:'auto/best-coding-fast',KOKORO_BASE_URL:process.env.TEST_KOKORO_URL||'http://192.168.1.15:8877/v1',API_TOKEN:'local-check'},stdio:['ignore','pipe','pipe'],windowsHide:true});
child.stderr.on('data',d=>process.stderr.write(d));
try{
 const port=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Server startup timeout')),15000);child.on('error',reject);child.stdout.on('data',d=>{const m=String(d).match(/listening on (\d+)/);if(m){clearTimeout(timer);resolve(m[1]);}});});
 const base='http://127.0.0.1:'+port,headers={'Content-Type':'application/json',Authorization:'Bearer local-check'};
 async function api(url,body){const r=await fetch(base+url,{headers,...(body?{method:'POST',body:JSON.stringify(body)}:{})});const value=await r.json();if(!r.ok)throw Error(JSON.stringify(value));return value;}
 const settings=await api('/api/ai/settings');if(settings.api_key!==undefined)throw Error('Settings leaked provider key');
 const models=await api('/api/ai/models'),voices=await api('/api/ai/voices');if(!models.models.length||!voices.voices.includes('am_onyx'))throw Error('Model/voice discovery failed');
 const script='A battery pushes charge through a wire. The moving charge transfers energy to the bulb, producing light.';
 const pending=await api('/api/agent',{input_type:'script',text:script,mode:'diagram',narrate:true});
 let result;const deadline=Date.now()+240000;while(Date.now()<deadline){result=await api(pending.status_url);if(['failed','done'].includes(result.status))break;await new Promise(r=>setTimeout(r,1000));}
 if(result?.status!=='done')throw Error(result?.error||'AI plan timed out');
 if(result.storyboard.scenes.map(s=>s.narration).join(' ')!==script)throw Error('Narration changed');
 await fs.writeFile(path.join(data,'agent-result.json'),JSON.stringify(result,null,2));
 const r=await fetch(settings.kokoro_base_url+'/audio/speech',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'kokoro',voice:settings.kokoro_voice,input:script,response_format:'wav',speed:settings.kokoro_speed}),signal:AbortSignal.timeout(60000)});
 if(!r.ok)throw Error('Kokoro synthesis HTTP '+r.status);const audio=path.join(data,'narration.wav');await fs.writeFile(audio,Buffer.from(await r.arrayBuffer()));
 const info=JSON.parse(await command('ffprobe',['-v','quiet','-show_format','-of','json',audio]));if(!(Number(info.format.duration)>0))throw Error('Invalid narration duration');
 console.log(JSON.stringify({status:'PASS',modelCount:models.models.length,voiceCount:voices.voices.length,scenes:result.storyboard.scenes.length,narrationSeconds:Number(info.format.duration),skill:result.skill,output:data}));
}finally{child.kill();}
