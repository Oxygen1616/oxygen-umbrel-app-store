import fs from 'node:fs';
const file=new URL('../public/index.html',import.meta.url);let html=fs.readFileSync(file,'utf8');
html=html.replace('Remotion → MP4 · 720p','Remotion → MP4 · 1080p');
html=html.replace('<select id="theme">','<select id="theme"><option value="reference">Reference style · dark, white and orange</option>');
html=html.replace('<p class="row"><label>','<label for="resolution">Output resolution</label><select id="resolution"><option value="1080p">1080p</option><option value="720p">720p preview</option></select><p class="row"><label>');
html=html.replace("theme:$('theme').value,","theme:$('theme').value,resolution:$('resolution').value,");
fs.writeFileSync(file,html);
