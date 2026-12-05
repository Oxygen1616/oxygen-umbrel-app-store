import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
test('settings mask keys and do not forward a saved key to a newly selected provider',async()=>{
 const data=await fs.mkdtemp(path.join(os.tmpdir(),'motion-settings-'));
 const child=spawn(process.execPath,[path.join(root,'server.mjs')],{cwd:root,env:{...process.env,PORT:'0',DATA_DIR:data,API_TOKEN:'test-access',LLM_BASE_URL:'http://localhost:9001/v1',LLM_MODEL:'test-model',LLM_API_KEY:'fake-test-key'},stdio:['ignore','pipe','pipe'],windowsHide:true});
 try{
  const port=await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Startup timeout')),15000);child.on('error',reject);child.stdout.on('data',d=>{const m=String(d).match(/listening on (\d+)/);if(m){clearTimeout(timeout);resolve(m[1]);}});});
  const base='http://127.0.0.1:'+port,headers={'Content-Type':'application/json',Authorization:'Bearer test-access'};
  assert.equal((await fetch(base+'/api/ai/settings')).status,401);
  const visible=await(await fetch(base+'/api/ai/settings',{headers})).json();assert(visible.has_api_key);assert(!JSON.stringify(visible).includes('fake-test-key'));
  const save=async body=>{const r=await fetch(base+'/api/ai/settings',{method:'POST',headers,body:JSON.stringify(body)});assert.equal(r.status,200);return r.json();};
  await save({base_url:'http://localhost:9001/v1',model:'test-model',api_key:''});
  assert.equal(JSON.parse(await fs.readFile(path.join(data,'ai-settings.json'),'utf8')).api_key,'fake-test-key');
  const changed=await save({base_url:'http://localhost:9002/v1',model:'different-model',api_key:''});assert.equal(changed.has_api_key,false);
  assert.equal(JSON.parse(await fs.readFile(path.join(data,'ai-settings.json'),'utf8')).api_key,'');
 }finally{child.kill();await fs.rm(data,{recursive:true,force:true});}
});
