import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),dist=path.join(root,'dist');
fs.mkdirSync(dist,{recursive:true});
const files=['index.html','studio.js','studio-core.mjs','studio.css','label-editor.js','label-document.mjs','i18n.js','editions.html','editions.js','C60_MASTER.glb','label_A.png','label_B.png','dimensions.json','LICENSE','LICENSE-ASSETS.md'];
for(const file of files)fs.copyFileSync(path.join(root,file),path.join(dist,file));
for(const name of ['vendor','editions']){const to=path.join(dist,name);fs.mkdirSync(to,{recursive:true});fs.cpSync(path.join(root,name),to,{recursive:true,filter:src=>!src.endsWith('.mjs')&&!src.endsWith('.svg')});}
console.log('Static site ready:',dist);
