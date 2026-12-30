
import {LABEL_WIDTH as W,LABEL_HEIGHT as H,validateLabelDocument} from './label-document.mjs';
const $=(q,el=document)=>el.querySelector(q);
const newLayer=type=>({type,x:80,y:80,w:400,h:130,rotation:0,opacity:1,color:'#222930',text:'YOUR TITLE',font:'sans-serif',fontSize:84,bold:true,image:null});
const imageFrom=url=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Cannot decode image'));i.src=url;});
async function normalizeImage(file,maxW=1280,maxH=1280){const u=URL.createObjectURL(file);try{const img=await imageFrom(u),c=document.createElement('canvas'),scale=Math.min(1,maxW/img.width,maxH/img.height);c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/png');}finally{URL.revokeObjectURL(u);}}
export async function openLabelEditor({side,artwork,originalURL,onApply}){
 const dialog=document.createElement('dialog');dialog.className='label-dialog';
 dialog.innerHTML='<form method="dialog" class="label-header"><div><strong>Label Studio / 贴纸设计 · '+side+'</strong><div class="caption">1720 × 810 px / 86 × 40.5 mm</div></div><button class="control" value="cancel">Close / 关闭</button></form><div class="label-workspace"><div class="label-stage"><canvas width="1720" height="810" aria-label="Label artwork preview"></canvas><div class="caption">虚线仅预览真实模切窗口，不会被印到贴纸中。拖动选中图层调整位置。 / Dashed window is a guide only.</div></div><div class="label-panel"><h2>Background / 背景</h2><select data-bg class="wide"><option value="image">Existing artwork / 原图</option><option value="solid">Solid / 纯色</option><option value="gradient">Gradient / 渐变</option></select><div class="row"><label>Color A <input type="color" data-bg-a></label><label>Color B <input type="color" data-bg-b></label><label class="caption">Angle <input type="number" data-angle min="0" max="360" step="5"></label></div><h2>Layers / 图层</h2><div class="row"><button class="control" data-add="text">+ Text</button><button class="control" data-add="rect">+ Rect</button><button class="control" data-add="ellipse">+ Oval</button><label class="file-button">+ Image<input type="file" data-add-image accept="image/*"></label></div><select class="wide" data-layers aria-label="Layer selection"></select><div class="row"><button class="control" data-order="-1">↓ Back</button><button class="control" data-order="1">↑ Front</button><button class="control" data-remove>Delete</button></div><div data-control></div><div class="row"><label><input type="checkbox" data-guide checked> Cutout guide / 开孔</label></div><p class="note" data-error></p></div></div><div class="label-actions"><button class="control primary" data-apply>Apply / 应用贴纸</button></div>';
 document.body.append(dialog);
 const canvas=$('canvas',dialog),ctx=canvas.getContext('2d'),cache=new Map();
 let doc=artwork?.editor?validateLabelDocument(artwork.editor):{version:1,background:'image',base:artwork?.data||null,color1:'#f0ece4',color2:'#738bb3',angle:0,layers:[]},selected=-1,drag=null,closed=false;
 const original=await imageFrom(originalURL);
 async function getImage(data){if(!data)return null;if(!cache.has(data))cache.set(data,await imageFrom(data));return cache.get(data);}
 async function prepare(){if(doc.base)await getImage(doc.base);for(const l of doc.layers)if(l.image)await getImage(l.image);}
 function draw(target,guide=false){target.clearRect(0,0,W,H);target.fillStyle='#ffffff';target.fillRect(0,0,W,H);
  if(doc.background==='image')target.drawImage(doc.base?cache.get(doc.base)||original:original,0,0,W,H);
  else if(doc.background==='solid'){target.fillStyle=doc.color1;target.fillRect(0,0,W,H);}
  else {const rad=doc.angle*Math.PI/180,dx=Math.cos(rad)*W/2,dy=Math.sin(rad)*H/2,g=target.createLinearGradient(W/2-dx,H/2-dy,W/2+dx,H/2+dy);g.addColorStop(0,doc.color1);g.addColorStop(1,doc.color2);target.fillStyle=g;target.fillRect(0,0,W,H);}
  for(const l of doc.layers){target.save();target.translate(l.x+l.w/2,l.y+l.h/2);target.rotate(l.rotation*Math.PI/180);target.globalAlpha=l.opacity;target.fillStyle=l.color;
   if(l.type==='rect')target.fillRect(-l.w/2,-l.h/2,l.w,l.h);
   else if(l.type==='ellipse'){target.beginPath();target.ellipse(0,0,l.w/2,l.h/2,0,0,2*Math.PI);target.fill();}
   else if(l.type==='image'&&cache.has(l.image))target.drawImage(cache.get(l.image),-l.w/2,-l.h/2,l.w,l.h);
   else if(l.type==='text'){target.font=(l.bold?'bold ':'')+l.fontSize+'px '+l.font;target.textBaseline='middle';target.fillText(l.text,-l.w/2,0,l.w);}
   target.restore();
  }
  if(guide){target.save();target.strokeStyle='#ffffff';target.lineWidth=5;target.setLineDash([16,10]);target.beginPath();target.roundRect(260,245,1200,320,160);target.stroke();target.strokeStyle='#101010';target.lineDashOffset=13;target.stroke();target.restore();
   const l=doc.layers[selected];if(l){target.save();target.translate(l.x+l.w/2,l.y+l.h/2);target.rotate(l.rotation*Math.PI/180);target.strokeStyle='#ffb22d';target.lineWidth=5;target.setLineDash([14,8]);target.strokeRect(-l.w/2,-l.h/2,l.w,l.h);target.restore();}
  }
 }
 const redraw=()=>draw(ctx,$('[data-guide]',dialog).checked);
 function controls(){
  const sel=$('[data-layers]',dialog);sel.replaceChildren();doc.layers.forEach((l,i)=>{const o=document.createElement('option');o.value=i;o.textContent=(i+1)+' · '+l.type+(l.type==='text'?' / '+l.text.slice(0,35):'');sel.append(o);});sel.value=String(selected);const section=$('[data-control]',dialog);section.replaceChildren();const layer=doc.layers[selected];if(!layer){redraw();return;}
  const field=(key,label,type,min,max,step)=>{const row=document.createElement('label');row.className='label-field';row.textContent=label;const inpt=document.createElement('input');inpt.type=type;if(type==='checkbox')inpt.checked=layer[key];else inpt.value=layer[key];if(type==='number'){inpt.min=min;inpt.max=max;inpt.step=step||1;}inpt.addEventListener('input',()=>{if(type==='checkbox')layer[key]=inpt.checked;else if(type==='number'){const v=Number(inpt.value);if(Number.isFinite(v)&&inpt.value!=='')layer[key]=Math.max(min,Math.min(max,v));}else layer[key]=inpt.value;redraw();});row.append(inpt);section.append(row);};
  if(layer.type==='text'){field('text','Text','text');field('fontSize','Size','number',8,300);field('bold','Bold','checkbox');const f=document.createElement('select');for(const k of ['sans-serif','serif','monospace']){const o=document.createElement('option');o.value=k;o.textContent=k;f.append(o);}f.value=layer.font;f.onchange=()=>{layer.font=f.value;redraw();};section.append(f);}
  if(layer.type!=='image')field('color','Color','color');
  for(const [k,l,min,max,step] of [['x','X',-1720,3440],['y','Y',-810,1620],['w','Width',1,3440],['h','Height',1,1620],['rotation','Rotation',-180,180],['opacity','Opacity',0,1,.01]])field(k,l,'number',min,max,step);
  redraw();
 }
 const bg=$('[data-bg]',dialog),ca=$('[data-bg-a]',dialog),cb=$('[data-bg-b]',dialog),ang=$('[data-angle]',dialog);bg.value=doc.background;ca.value=doc.color1;cb.value=doc.color2;ang.value=doc.angle;
 bg.onchange=()=>{doc.background=bg.value;redraw();};ca.oninput=()=>{doc.color1=ca.value;redraw();};cb.oninput=()=>{doc.color2=cb.value;redraw();};ang.oninput=()=>{doc.angle=Math.max(0,Math.min(360,Number(ang.value)||0));redraw();};
 for(const btn of dialog.querySelectorAll('[data-add]'))btn.onclick=()=>{if(doc.layers.length>=30)return;const l=newLayer(btn.dataset.add);doc.layers.push(l);selected=doc.layers.length-1;controls();};
 $('[data-add-image]',dialog).onchange=async e=>{try{const f=e.target.files[0];if(!f||doc.layers.length>=30)return;const data=await normalizeImage(f),img=await getImage(data),l=newLayer('image');l.image=data;l.w=500;l.h=Math.max(1,500*img.height/img.width);doc.layers.push(l);selected=doc.layers.length-1;controls();}catch(err){$('[data-error]',dialog).textContent=err.message;}e.target.value='';};
 $('[data-layers]',dialog).onchange=e=>{selected=Number(e.target.value);controls();};
 for(const b of dialog.querySelectorAll('[data-order]'))b.onclick=()=>{const to=selected+Number(b.dataset.order);if(selected<0||to<0||to>=doc.layers.length)return;[doc.layers[selected],doc.layers[to]]=[doc.layers[to],doc.layers[selected]];selected=to;controls();};
 $('[data-remove]',dialog).onclick=()=>{if(selected<0)return;doc.layers.splice(selected,1);selected=Math.min(selected,doc.layers.length-1);controls();};
 $('[data-guide]',dialog).onchange=redraw;
 function point(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};}
 canvas.onpointerdown=e=>{const p=point(e);let idx=-1;for(let i=doc.layers.length-1;i>=0;i--){const l=doc.layers[i],dx=p.x-l.x-l.w/2,dy=p.y-l.y-l.h/2,rad=-l.rotation*Math.PI/180;if(Math.abs(dx*Math.cos(rad)-dy*Math.sin(rad))<=l.w/2&&Math.abs(dx*Math.sin(rad)+dy*Math.cos(rad))<=l.h/2){idx=i;break;}}if(idx>=0){selected=idx;const l=doc.layers[idx];drag={dx:p.x-l.x,dy:p.y-l.y};canvas.setPointerCapture(e.pointerId);controls();}};
 canvas.onpointermove=e=>{if(!drag)return;const p=point(e),l=doc.layers[selected];l.x=Math.max(-1720,Math.min(3440,Math.round(p.x-drag.dx)));l.y=Math.max(-810,Math.min(1620,Math.round(p.y-drag.dy)));redraw();};canvas.onpointerup=canvas.onpointercancel=()=>{if(drag){drag=null;controls();}};
 $('[data-apply]',dialog).onclick=async()=>{try{doc=validateLabelDocument(doc);const c=document.createElement('canvas');c.width=W;c.height=H;draw(c.getContext('2d'));await onApply({name:'custom-label-'+side+'.png',data:c.toDataURL('image/png'),editor:doc});dialog.close();}catch(e){$('[data-error]',dialog).textContent=e.message;}};
 dialog.onclose=()=>{closed=true;dialog.remove();};await prepare();if(closed)return;controls();dialog.showModal();
}
