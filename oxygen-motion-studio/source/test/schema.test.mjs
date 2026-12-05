import test from 'node:test';
import assert from 'node:assert/strict';
import {Storyboard,presets} from '../schema.mjs';
import {sceneHTML} from '../render.mjs';
test('all supported examples validate',()=>{for(const p of Object.values(presets))assert(Storyboard.safeParse(p).success);});
test('untrusted path markup cannot enter the renderer',()=>{
 const p=structuredClone(presets.whiteboard);p.scenes[0].elements[0].d='M0 0"/><script>alert(1)</script>';
 assert.equal(Storyboard.safeParse(p).success,false);
});
test('text is escaped in the rendered document',()=>{
 const p=Storyboard.parse(presets.typography);p.scenes[0].elements[0].text='<script>bad</script>';
 const html=sceneHTML(p.scenes[0],p.mode);assert(html.includes('&lt;script&gt;bad&lt;/script&gt;'));assert(!html.includes('<script>bad</script>'));
});
test('oversized jobs are rejected',()=>{const p=structuredClone(presets.diagram);p.scenes=Array(61).fill(p.scenes[0]);assert.equal(Storyboard.safeParse(p).success,false);});
