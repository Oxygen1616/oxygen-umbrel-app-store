import fs from 'node:fs';
const file=new URL('../public/index.html',import.meta.url);
let html=fs.readFileSync(file,'utf8');
html=html.replace('SVG → MP4 · 720p','Remotion → MP4 · 720p');
html=html.replace('<label for="mode">Animation</label>','<label for="engine">Render engine</label><select id="engine"><option value="anything2explainer">Anything2Explainer / Remotion</option><option value="svg">Original SVG renderer</option></select><label for="theme">Theme</label><select id="theme"><option value="monochrome">Black ink on white</option><option value="dark">Dark canvas with dot field</option></select><p class="row"><label><input id="narrate" type="checkbox" style="width:auto"> Kokoro narration</label><label><input id="captions" type="checkbox" style="width:auto"> Captions</label><label><input id="progress" type="checkbox" checked style="width:auto"> Progress bar</label></p><label for="mode">Animation</label>');
html=html.replace("const j=await api('/api/jobs',JSON.parse($('story').value));","const board=JSON.parse($('story').value);Object.assign(board,{engine:$('engine').value,theme:$('theme').value,narrate:$('narrate').checked,captions:$('captions').checked,progress_bar:$('progress').checked});const j=await api('/api/jobs',board);");
html=html.replace('Timings follow measured audio.','Timings follow measured audio. Optional captions use estimated scene timing, not word alignment.');
fs.writeFileSync(file,html);
