import {openLabelEditor} from './label-editor.js';

import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {TrackballControls} from 'three/addons/controls/TrackballControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {MATERIALS,readGLB,catalog,newDesign,validateDesign,makeGLB,encodeMaterial,tangentsFromNormals} from './studio-core.mjs';
const $=s=>document.querySelector(s),stage=$('#stage'),loading=$('#loading'),note=$('#file-note'),status=$('#save-status');
let previousEdition=null,editions=[],editionBusy=false,historyLast=null,undoStack=[],redoStack=[],historyTimer,restoringHistory=false,selectionBox=null,lights=[];
let renderer,scene,camera,controls,root,source,parts,design,bounds,exploded=false,offsets=[],shells=[],objects=new Map(),originalMaps={},customMaps={},selected=[],saveTimer,dbPromise,loaded=false;
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches, ui=new Map();
const presets={
 '原色透明塑料':{color:'#e3e7e4',metalness:0,roughness:.065,transmission:1,opacity:1,ior:1.49,thickness:0,attenuationDistance:0,attenuationColor:'#ffffff',clearcoat:0,clearcoatRoughness:0,specularIntensity:1,specularColor:'#ffffff'},
 '烟紫塑料':{color:'#bca3e0',metalness:0,roughness:.065,transmission:.98,opacity:1,ior:1.49,clearcoat:0},
 '琥珀塑料':{color:'#e6b875',metalness:0,roughness:.08,transmission:.98,opacity:1,ior:1.49,clearcoat:0},
 '磨砂塑料':{color:'#d5cbd4',metalness:0,roughness:.5,transmission:.5,opacity:1,ior:1.49,clearcoat:0},
 '黑色 ABS':{color:'#211e23',metalness:0,roughness:.32,transmission:0,opacity:1,ior:1.49,clearcoat:.15,clearcoatRoughness:.35},
 '24K 黄金':{color:'#e8bb55',metalness:1,roughness:.18,transmission:0,opacity:1,clearcoat:0,specularIntensity:1},
 '抛光铬':{color:'#e4e7ed',metalness:1,roughness:.09,transmission:0,opacity:1,clearcoat:0},
 '拉丝钢':{color:'#aeb6bd',metalness:.95,roughness:.3,transmission:0,opacity:1,anisotropy:.65,anisotropyRotation:90},
 '珠光白':{color:'#e9e4dc',metalness:.15,roughness:.23,transmission:0,opacity:1,clearcoat:.65,clearcoatRoughness:.12,iridescence:.26,iridescenceIOR:1.3},
 '虹彩透明':{color:'#e8d9f3',metalness:0,roughness:.09,transmission:.9,opacity:1,ior:1.49,iridescence:.85,iridescenceIOR:1.35,iridescenceThicknessMin:110,iridescenceThicknessMax:460},
 '哑光纸':{color:'#ffffff',metalness:0,roughness:.8,transmission:0,opacity:1,clearcoat:0},
 '发光树脂':{color:'#add6b5',metalness:0,roughness:.22,transmission:.25,opacity:1,emissive:'#50ac69',emissiveIntensity:.65}
};
const cleanPreset={specularIntensity:1,specularColor:'#ffffff',clearcoat:0,clearcoatRoughness:0,thickness:0,attenuationDistance:0,attenuationColor:'#ffffff',sheen:0,sheenColor:'#ffffff',sheenRoughness:1,iridescence:0,iridescenceIOR:1.3,iridescenceThicknessMin:100,iridescenceThicknessMax:400,anisotropy:0,anisotropyRotation:0,dispersion:0,emissive:'#000000',emissiveIntensity:1,ior:1.5,opacity:1};
function say(msg,error=false){status.textContent=msg;status.classList.toggle('error',error);}
function view(p){camera.position.copy(p);camera.up.set(0,1,0);camera.zoom=1;camera.updateProjectionMatrix();controls.target.set(0,0,0);camera.lookAt(controls.target);controls.update();}
function home(){view(new THREE.Vector3(.065,-.085,.19));}
function toggleExplode(){exploded=!exploded;$('#explode').setAttribute('aria-pressed',String(exploded));if(exploded){view(new THREE.Vector3(.115,-.085,.18));camera.zoom=.8;camera.updateProjectionMatrix();}}
function apply(id){
 const mesh=objects.get(id),s=design.materials[id],p=parts.find(p=>p.id===id);if(!mesh||!s)return;
 const m=mesh.material;const oldKey=[m.transmission>0,m.clearcoat>0,m.sheen>0,m.iridescence>0,m.anisotropy>0,m.dispersion>0,m.transparent,m.side].join('/');
 const encoded=encodeMaterial(source.json.materials[p.material],s);
 m.color.setRGB(...encoded.pbrMetallicRoughness.baseColorFactor.slice(0,3));m.metalness=s.metalness;m.roughness=s.roughness;m.transmission=s.transmission;m.opacity=s.opacity;m.transparent=s.opacity<1;m.depthWrite=!m.transparent;m.ior=s.ior;m.specularIntensity=s.specularIntensity;m.specularColor.set(s.specularColor);
 m.clearcoat=s.clearcoat;m.clearcoatRoughness=s.clearcoatRoughness;m.thickness=s.thickness/1000;m.attenuationDistance=s.attenuationDistance>0?s.attenuationDistance/1000:Infinity;m.attenuationColor.set(s.attenuationColor);
 if(s.anisotropy>0&&!mesh.geometry.attributes.tangent){const normal=mesh.geometry.attributes.normal;if(normal)mesh.geometry.setAttribute('tangent',new THREE.BufferAttribute(tangentsFromNormals(normal.array),4));}
 m.sheen=s.sheen;m.sheenColor.set(s.sheenColor);m.sheenRoughness=s.sheenRoughness;m.iridescence=s.iridescence;m.iridescenceIOR=s.iridescenceIOR;m.iridescenceThicknessRange=[s.iridescenceThicknessMin,s.iridescenceThicknessMax];m.anisotropy=s.anisotropy;m.anisotropyRotation=s.anisotropyRotation*Math.PI/180;m.dispersion=s.dispersion;m.emissive.set(s.emissive);m.emissiveIntensity=s.emissiveIntensity;m.side=s.doubleSided?THREE.DoubleSide:THREE.FrontSide;
 const newKey=[m.transmission>0,m.clearcoat>0,m.sheen>0,m.iridescence>0,m.anisotropy>0,m.dispersion>0,m.transparent,m.side].join('/');if(oldKey!==newKey)m.needsUpdate=true;
}
function activeParts(){const g=$('#group').value;return g==='*'?parts:g==='shells'?parts.filter(p=>p.group.startsWith('外壳')||p.group==='内部塑料结构'):g.startsWith('family:')?parts.filter(p=>p.family===g.slice(7)):parts.filter(p=>p.group===g);}
function addOption(el,value,label){const opt=document.createElement('option');opt.value=value;opt.textContent=label;el.append(opt);}
function populateParts(){const el=$('#part'),prev=el.value,filter=$('#part-filter').value.trim().toLowerCase(),pool=activeParts();el.replaceChildren();addOption(el,'*','整组 · '+pool.length+' 个零件');for(const p of pool.filter(p=>p.name.toLowerCase().includes(filter)||p.group.includes(filter)))addOption(el,p.id,p.name+' · '+p.family.split(' | ')[0]);if([...el.options].some(o=>o.value===prev))el.value=prev;else el.value='*';refreshSelection();}
function refreshSelection(){const id=$('#part').value;selected=id==='*'?activeParts().map(p=>p.id):[id];$('#selection-info').textContent=selected.length+' / '+parts.length+' 件';$('#preset').value='';refreshProps();updateSelectionVisual();}
function refreshProps(){if(!selected.length)return;for(const [k,field] of ui){const values=selected.map(id=>design.materials[id][k]),v=values[0],mixed=values.some(x=>x!==v);field.row.classList.toggle('mixed',mixed);field.row.title=mixed?'所选零件属性不同；更改将同步这一项':'';if(field.kind==='color'){field.input.value=v;field.text.textContent=mixed?'混合':v;}else if(field.kind==='bool'){field.input.checked=v;field.input.indeterminate=mixed;}else{field.input.value=v;field.number.value=String(Number(v.toFixed(4)));field.number.placeholder=mixed?'混合':'';}}}
function updateSelected(key,value){if(!loaded||!selected.length)return;for(const id of selected){const s=design.materials[id];s[key]=value;if(key==='iridescenceThicknessMin'&&s.iridescenceThicknessMax<value)s.iridescenceThicknessMax=value;if(key==='iridescenceThicknessMax'&&s.iridescenceThicknessMin>value)s.iridescenceThicknessMin=value;apply(id);}refreshProps();scheduleSave();}
function propsUI(){
 for(let i=0;i<MATERIALS.length;i++){const [key,label,type,max,step]=MATERIALS[i],row=document.createElement('div'),l=document.createElement('label'),input=document.createElement('input');row.className='prop';input.id='prop-'+key;l.htmlFor=input.id;l.textContent=label;row.append(l,input);const field={row,input,kind:type};
 if(type==='color'){input.type='color';const t=document.createElement('span');t.className='hex';row.append(t);field.text=t;input.oninput=()=>updateSelected(key,input.value);}
 else if(type==='bool'){input.type='checkbox';input.onchange=()=>updateSelected(key,input.checked);}
 else{input.type='range';input.min=type;input.max=max;input.step=step;const number=document.createElement('input');number.type='number';number.min=type;number.max=max;number.step=step;number.setAttribute('aria-label',label+' 数值');row.append(number);field.number=number;input.oninput=()=>updateSelected(key,Number(input.value));number.onchange=()=>{if(number.value!==''&&Number.isFinite(Number(number.value)))updateSelected(key,Math.max(type,Math.min(max,Number(number.value))));else refreshProps();};}
 ui.set(key,field);$(i<10?'#primary-props':'#advanced-props').append(row);
 }
}
function setPreset(name,ids=selected){const p=presets[name];if(!p||!loaded)return;for(const id of ids){Object.assign(design.materials[id],cleanPreset,p);apply(id);}refreshProps();scheduleSave();}
function openDB(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const req=indexedDB.open('LIRT1218-C60-STUDIO'+(new URLSearchParams(location.search).has('studioTest')?'-TEST':''),1);req.onupgradeneeded=()=>req.result.createObjectStore('designs');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});return dbPromise;}
async function readSaved(){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction('designs').objectStore('designs').get('current');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function persist(){try{const db=await openDB();await new Promise((resolve,reject)=>{const t=db.transaction('designs','readwrite');t.objectStore('designs').put(design,'current');t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);});say('已保存本机草稿');}catch(e){say('自动保存不可用，请导出 JSON',true);}}
function historyButtons(){ $('#undo').disabled=!undoStack.length&&!historyTimer;$('#redo').disabled=!redoStack.length; }
function commitHistory(){clearTimeout(historyTimer);historyTimer=null;if(!historyLast||restoringHistory)return;const now=JSON.stringify(design);if(now!==historyLast){undoStack.push(historyLast);if(undoStack.length>20)undoStack.shift();redoStack=[];historyLast=now;}historyButtons();}
function scheduleSave(){if(!loaded)return;clearTimeout(saveTimer);clearTimeout(historyTimer);say('正在保存…');saveTimer=setTimeout(persist,350);historyTimer=setTimeout(commitHistory,350);historyButtons();}
async function timeTravel(to,from){if(restoringHistory)return;commitHistory();if(!to.length)return;restoringHistory=true;try{const old=JSON.stringify(design),next=to.pop();from.push(old);await installDesign(validateDesign(JSON.parse(next),parts));historyLast=JSON.stringify(design);await persist();}catch(e){say(e.message,true);}finally{restoringHistory=false;historyButtons();}}
function updateSelectionVisual(){if(!root)return;const set=new Set(selected),isolate=$('#isolate').checked;for(const [id,o] of objects)o.visible=!isolate||set.has(id);if(selectionBox){scene.remove(selectionBox);selectionBox.geometry.dispose();selectionBox.material.dispose();selectionBox=null;}if(selected.length===1&&objects.has(selected[0])){selectionBox=new THREE.BoxHelper(objects.get(selected[0]),0xe6c996);selectionBox.material.depthTest=false;selectionBox.material.transparent=true;selectionBox.material.opacity=.9;selectionBox.renderOrder=999;scene.add(selectionBox);}}
async function getDrafts(){const db=await openDB();return new Promise((resolve,reject)=>{const t=db.transaction('designs'),store=t.objectStore('designs'),r=store.openCursor(),all=[];r.onsuccess=()=>{const c=r.result;if(c){if(String(c.key).startsWith('draft:'))all.push({key:c.key,name:c.value.name});c.continue();}else resolve(all);};r.onerror=()=>reject(r.error);});}
async function refreshDrafts(selectKey){const el=$('#draft-select');el.replaceChildren();addOption(el,'','作品库 / Saved designs');for(const d of await getDrafts())addOption(el,d.key,d.name);if(selectKey)el.value=selectKey;$('#load-draft').disabled=!el.value;}
async function saveNamedDraft(){try{const db=await openDB(),key='draft:'+crypto.randomUUID();await new Promise((resolve,reject)=>{const t=db.transaction('designs','readwrite');t.objectStore('designs').put(getExport(),key);t.oncomplete=resolve;t.onerror=()=>reject(t.error);});await refreshDrafts(key);say('Saved design / 已保存到作品库');}catch(e){say(e.message,true);}}
async function loadNamedDraft(key){if(!key)return;try{const db=await openDB(),d=await new Promise((resolve,reject)=>{const req=db.transaction('designs').objectStore('designs').get(key);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});await installDesign(validateDesign(d,parts));scheduleSave();}catch(e){say(e.message,true);}}
function configureExtras(){ $('#undo').onclick=()=>timeTravel(undoStack,redoStack);$('#redo').onclick=()=>timeTravel(redoStack,undoStack);$('#save-draft').onclick=saveNamedDraft;$('#draft-select').onchange=e=>$('#load-draft').disabled=!e.target.value;$('#load-draft').onclick=()=>loadNamedDraft($('#draft-select').value);refreshDrafts().catch(e=>say('作品库不可用 / Saved designs unavailable',true));$('#isolate').onchange=updateSelectionVisual;
 $('#lighting').onchange=e=>{const presets={studio:[0xffe6c6,0xbcd8ff,0xffbf86],neutral:[0xffffff,0xffffff,0xffffff],warm:[0xffc185,0xffe1bc,0xff9848],cool:[0xd6e6ff,0xa2d9ff,0xc1a9ff]};lights.forEach((l,i)=>l.color.setHex(presets[e.target.value][i]));};$('#exposure').oninput=e=>renderer.toneMappingExposure=Number(e.target.value);$('#stage-bg').oninput=e=>stage.style.background=e.target.value;
 for(const side of ['A','B'])$('#edit-'+side).onclick=()=>openLabelEditor({side,artwork:design.artwork[side],originalURL:'label_'+side+'.png',onApply:async art=>{const img=await imageFromData(art.data);design.artwork[side]=art;replaceMap(side,art,img);scheduleSave();}}).catch(e=>say(e.message,true));
 document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)&&!document.querySelector('dialog[open]')){e.preventDefault();if(e.shiftKey)timeTravel(redoStack,undoStack);else timeTravel(undoStack,redoStack);}});
 historyLast=JSON.stringify(design);historyButtons();
}
function imageFromData(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('无法解码贴图'));img.src=url;});}
function textureFromImage(img){const tex=new THREE.Texture(img);tex.flipY=false;tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());tex.needsUpdate=true;return tex;}
function replaceMap(side,art,img){const m=objects.get('Label_'+side).material;customMaps[side]?.dispose();customMaps[side]=art?textureFromImage(img):null;m.map=customMaps[side]||originalMaps[side];m.needsUpdate=true;$('#preview-'+side).src=art?.data||'label_'+side+'.png';}
async function installDesign(d){const imgs={};for(const s of ['A','B'])if(d.artwork[s])imgs[s]=await imageFromData(d.artwork[s].data);design=d;for(const p of parts)apply(p.id);for(const s of ['A','B'])replaceMap(s,d.artwork[s],imgs[s]);$('#design-name').value=d.name;refreshProps();}
async function loadArt(input,side){const file=input.files?.[0];if(!file||!loaded)return;const url=URL.createObjectURL(file);try{const img=await imageFromData(url),cv=document.createElement('canvas');cv.width=1720;cv.height=810;const ctx=cv.getContext('2d'),sc=Math.max(cv.width/img.width,cv.height/img.height),w=img.width*sc,h=img.height*sc;ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(img,(cv.width-w)/2,(cv.height-h)/2,w,h);const data=cv.toDataURL('image/png');const normalized=await imageFromData(data);design.artwork[side]={name:file.name,data};replaceMap(side,design.artwork[side],normalized);note.textContent=side+' 面已替换：'+file.name;scheduleSave();}catch(e){note.textContent='无法读取图片：'+e.message;note.classList.add('error');}finally{URL.revokeObjectURL(url);input.value='';}}
function download(content,filename,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function filename(){return (design.name.trim()||'C60').replace(/[^\p{L}\p{N} ._-]/gu,'_').slice(0,80);}
function getExport(){return validateDesign(design,parts);}
async function setupEditions(){
 try{
  editions=await(await fetch('./editions/index.json')).json();
  const select=$('#edition-select'),load=$('#edition-load'),undo=$('#edition-undo');
  for(const c of editions)addOption(select,c.id,c.name+' · '+c.style);
  select.disabled=false;load.disabled=false;load.onclick=()=>loadEdition(select.value);
  undo.onclick=async()=>{if(!previousEdition||editionBusy)return;editionBusy=true;try{const old=structuredClone(design);await installDesign(previousEdition);previousEdition=old;scheduleSave();say('已恢复载入前草稿');}catch(e){say(e.message,true);}finally{editionBusy=false;}};
  const req=new URLSearchParams(location.search).get('edition');
  if(req&&editions.some(c=>c.id===req)){select.value=req;await loadEdition(req);const url=new URL(location.href);url.searchParams.delete('edition');history.replaceState(null,'',url);}
 }catch(e){say('收藏预设列表暂不可用：'+e.message,true);}
}
async function loadEdition(id){
 const c=editions.find(x=>x.id===id);if(!loaded||!c||editionBusy)return;
 editionBusy=true;$('#edition-load').disabled=true;try{
  const r=await fetch('./editions/'+c.file);if(!r.ok)throw Error('无法读取收藏预设');
  const d=validateDesign(await r.json(),parts),backup=structuredClone(design);await installDesign(d);previousEdition=backup;$('#edition-undo').disabled=false;
  scheduleSave();say('已载入 '+c.name+' · 可恢复上个草稿');
 }catch(e){say('载入失败：'+e.message,true);}finally{editionBusy=false;$('#edition-load').disabled=false;}
}
function bindEditor(){
 const group=$('#group');addOption(group,'*','全部零件');addOption(group,'shells','外壳与塑料筋（全部）');const optgroup=document.createElement('optgroup');optgroup.label='按机械部件';for(const g of [...new Set(parts.map(p=>p.group))])addOption(optgroup,g,g+' · '+parts.filter(p=>p.group===g).length);group.append(optgroup);const fam=document.createElement('optgroup');fam.label='按原始材质';for(const f of [...new Set(parts.map(p=>p.family))])addOption(fam,'family:'+f,f);group.append(fam);group.value='shells';
 for(const name of Object.keys(presets))addOption($('#preset'),name,name);
 propsUI();populateParts();group.onchange=()=>{$('#part').value='*';$('#part-filter').value='';populateParts();};$('#part-filter').oninput=populateParts;$('#part').onchange=refreshSelection;$('#preset').onchange=e=>{setPreset(e.target.value);e.target.value='';};
 $('#reset-part').onclick=()=>{for(const id of selected){design.materials[id]={...parts.find(p=>p.id===id).defaults};apply(id);}refreshProps();scheduleSave();};
 $('#design-name').oninput=e=>{design.name=e.target.value;scheduleSave();};
 $('#new-design').onclick=async()=>{if(!confirm('恢复母版会替换当前草稿。若需保留，请先导出 JSON。继续？'))return;await installDesign(newDesign(parts));scheduleSave();};
 $('#export-design').onclick=()=>{try{download(JSON.stringify(getExport(),null,2),filename()+'.c60.json','application/json');say('已导出可编辑设计 JSON');}catch(e){say(e.message,true);}};
 $('#export-glb').onclick=()=>{try{download(makeGLB(source,parts,getExport()),filename()+'.glb','model/gltf-binary');say('已导出完整 GLB 模型');}catch(e){say(e.message,true);}};
 $('#import-design').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>30000000)throw Error('设计文件超过 30 MB');const d=validateDesign(JSON.parse(await f.text()),parts);await installDesign(d);say('已导入 '+d.name);scheduleSave();}catch(err){say('导入失败：'+err.message,true);}e.target.value='';};
 for(const s of ['A','B']){$('#art-'+s.toLowerCase()).onchange=e=>loadArt(e.target,s);$('#reset-'+s).onclick=()=>{design.artwork[s]=null;replaceMap(s,null);note.textContent=s+' 面已恢复母版标签';scheduleSave();};}
 const shellPreset={violet:'烟紫塑料',amber:'琥珀塑料',clear:'原色透明塑料',black:'黑色 ABS',gold:'24K 黄金'};
 document.querySelectorAll('[data-shell]').forEach(b=>b.onclick=()=>{setPreset(shellPreset[b.dataset.shell],parts.filter(p=>p.group.startsWith('外壳')||p.group==='内部塑料结构').map(p=>p.id));});
 document.querySelectorAll('button:disabled,input:disabled,select:disabled').forEach(x=>{if(!x.id.startsWith('edition-')&&!['undo','redo','load-draft'].includes(x.id))x.disabled=false;});
}
try{
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.87;
 stage.prepend(renderer.domElement);renderer.domElement.setAttribute('aria-label','可旋转的 C60 三维磁带');renderer.domElement.tabIndex=0;
 scene=new THREE.Scene();const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.05).texture;room.dispose();pmrem.dispose();
 for(const [col,intensity,pos] of [[0xffe6c6,.85,[-.1,.12,.19]],[0xbcd8ff,.66,[.09,-.07,.15]],[0xffbf86,.38,[0,.01,-.1]]]){const l=new THREE.DirectionalLight(col,intensity);l.position.set(...pos);scene.add(l);lights.push(l);}
 camera=new THREE.OrthographicCamera(-.08,.08,.05,-.05,.001,4);camera.position.set(.065,-.085,.19);controls=new TrackballControls(camera,renderer.domElement);controls.rotateSpeed=2.4;controls.zoomSpeed=1;controls.noPan=true;controls.staticMoving=false;controls.dynamicDampingFactor=.16;controls.minZoom=.65;controls.maxZoom=3.1;controls.target.set(0,0,0);
 const resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;const aspect=w/h,vh=Math.max(.098,.135/aspect);camera.left=-vh*aspect/2;camera.right=vh*aspect/2;camera.top=vh/2;camera.bottom=-vh/2;camera.updateProjectionMatrix();renderer.setSize(w,h,false);controls.handleResize();};
 new ResizeObserver(resize).observe(stage);resize();camera.lookAt(controls.target);
 const response=await fetch('./C60_MASTER.glb?v=capsule-label');if(!response.ok)throw Error('母模型加载失败 HTTP '+response.status);
 const raw=await response.arrayBuffer();source=readGLB(raw);parts=catalog(source.json);
 const g=await new GLTFLoader().parseAsync(raw,'./');root=g.scene;scene.add(root);bounds=new THREE.Box3().setFromObject(root);
 root.traverse(o=>{if(o.isMesh){const assoc=g.parser.associations.get(o);const p=parts.find(x=>x.node===assoc?.nodes)||parts.find(x=>x.name===o.name);if(!p)throw Error('没有对应的零件 '+o.name);const orig=o.material;const m=new THREE.MeshPhysicalMaterial();m.name=orig.name;m.map=orig.map||null;for(const k of ['normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'])if(orig[k])m[k]=orig[k];o.material=m;objects.set(p.id,o);o.userData.designPart=p.id;if(p.name==='Label_A'||p.name==='Label_B')originalMaps[p.name.slice(-1)]=m.map;if(p.group.startsWith('外壳')||p.group==='内部塑料结构')shells.push(m);}
 const name=o.name;let f=0;if(name==='Shell_A'||name==='Label_A'||name.startsWith('Internal_rib_A'))f=1;else if(name==='Shell_B'||name==='Label_B'||name.startsWith('Internal_rib_B')||name.startsWith('Screw_'))f=-1;else if(name.startsWith('SlipSheet_A'))f=.54;else if(name.startsWith('SlipSheet_B'))f=-.54;if(f)offsets.push([o,o.position.clone(),f]);});
 if(objects.size!==parts.length)throw Error('零件数量不匹配：'+objects.size+' / '+parts.length);
 design=newDesign(parts);bindEditor();
 try{const saved=await readSaved();if(saved)await installDesign(validateDesign(saved,parts));else await installDesign(design);}catch(e){await installDesign(newDesign(parts));say('未恢复旧草稿：'+e.message,true);}
 loaded=true;loading.hidden=true;say('已就绪 · '+parts.length+' 个独立零件');configureExtras();
 document.querySelectorAll('[data-view]').forEach(btn=>btn.onclick=()=>view(btn.dataset.view==='A'?new THREE.Vector3(0,0,.24):btn.dataset.view==='B'?new THREE.Vector3(0,0,-.24):new THREE.Vector3(0,-.235,.035)));
 $('#reset').onclick=()=>{home();if(exploded)toggleExplode();};$('#explode').onclick=toggleExplode;
 document.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;if(e.key==='Escape')home();});
 let down=null;const ray=new THREE.Raycaster();
 renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};});renderer.domElement.addEventListener('pointerup',e=>{if(!down||!$('#pick-mode').checked||Math.hypot(e.clientX-down.x,e.clientY-down.y)>5){down=null;return;}down=null;const rect=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);const hit=ray.intersectObjects([...objects.values()].filter(o=>o.visible),false)[0];if(hit){const id=hit.object.userData.designPart;$('#group').value='*';$('#part-filter').value='';populateParts();$('#part').value=id;refreshSelection();}});
 const clock=new THREE.Clock();renderer.setAnimationLoop(()=>{const dt=Math.min(.25,clock.getDelta());if(document.hidden)return;controls.update();const a=reduce?1:1-Math.exp(-dt*9);for(const [o,base,f] of offsets)o.position.z=THREE.MathUtils.lerp(o.position.z,base.z+(exploded?f*.023:0),a);if(selectionBox)selectionBox.update();renderer.render(scene,camera);});
 window.cassetteModel={root,bounds,shells,camera,controls};
 await setupEditions();
 window.cassetteStudio={get design(){return getExport()},parts,objects,exportGLB:()=>makeGLB(source,parts,getExport()),get selected(){return [...selected]},get exploded(){return exploded}};
}catch(e){console.error(e);loading.textContent='磁带设计器无法启动：'+e.message;say('加载失败',true);}
