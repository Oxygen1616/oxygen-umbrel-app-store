import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {splitScript,compileScenes,planWithAgent} from '../agent.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
test('supplied script keeps every spoken word when split into visual beats',()=>{
 const text=Array.from({length:160},(_,i)=>'word'+i).join(' ')+'.\n\nThis final sentence stays intact.';
 const result=splitScript(text);
 assert.equal(result.scenes.map(s=>s.narration).join(' '),text.replace(/\s+/g,' '));
 assert(result.scenes.every(s=>s.narration.split(/\s+/).length<=60));
});
test('director output cannot replace locked narration and must finish reveals before cut',()=>{
 const locked=[{title:'Locked',narration:'A battery moves charge around a circuit.'}];
 const result=compileScenes([{title:'Changed',narration:'Wrong text',elements:[{type:'box',x:1200,y:650,text:'Battery',at:10,duration:20}]}],locked);
 const scene=result.scenes[0],e=scene.elements[0];assert.equal(scene.narration,locked[0].narration);assert.equal(scene.title,'Locked');
 assert(e.x+e.width<=1190);assert(e.y+e.height<=600);assert(e.at+e.duration<=scene.duration-.59);
 assert.throws(()=>compileScenes([],locked),/exactly/);
});
test('script mode skips writer, loads skill and repairs invalid storyboard JSON',async()=>{
 let calls=0;const stages=[];
 const result=await planWithAgent({input_type:'script',text:'Charge moves through the wire into the bulb.'},{root,onStage:async s=>stages.push(s),chat:async messages=>{
  calls++;assert(messages[0].content.includes('Pipeline contract'));assert(messages[1].content.includes('LOCKED'));
  if(calls===1)return '{"scenes":[]}';
  return JSON.stringify({scenes:[{title:'Invented title',narration:'Incorrect wording',elements:[{type:'circle',x:300,y:300,at:0,duration:1}]}]});
 }});
 assert.equal(calls,2);assert.equal(result.storyboard.scenes[0].narration,'Charge moves through the wire into the bulb.');assert(!stages.includes('writing_script'));assert.equal(result.skill,'motion-studio-pipeline@1.0.0');
});
