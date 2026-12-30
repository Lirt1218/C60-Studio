
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {readGLB,catalog,newDesign,validateDesign,makeGLB,MATERIALS} from '../studio-core.mjs';
const dir=new URL('./',import.meta.url),srcBuffer=fs.readFileSync(new URL('../C60_MASTER.glb',dir)),source=readGLB(srcBuffer.buffer.slice(srcBuffer.byteOffset,srcBuffer.byteOffset+srcBuffer.length)),parts=catalog(source.json);
const col=[
 {id:'prism',name:'PRISMATIC / 光谱',style:'极繁主义 · 虹彩光学塑料',desc:'真正的彩虹机械：双色虹彩壳、渐变印刷、每颗螺丝与卷轴异色。',title:'PRISMATIC',subtitle:'FULL SPECTRUM / CHROMATIC SERIES',colors:['#ff3167','#ff7533','#ffd442','#66ec74','#11ddeb','#5088ff','#c968ef'],accent:'#f4edfc',ink:'#ffffff',bg:'#16122e'},
 {id:'obsidian',name:'OBSIDIAN / 黑金',style:'奢华极简 · 黑曜漆与金属',desc:'深黑漆面、拉丝金属与少量黄金，所有装饰服务于轮廓。',title:'OBSIDIAN',subtitle:'BLACK / GOLD  •  REFERENCE SERIES',colors:['#202124','#b9a16b','#f1d68d','#393b3c'],accent:'#d8bc83',ink:'#e8d5a5',bg:'#121416'},
 {id:'ivory',name:'PORCELAIN / 白瓷',style:'极简工业 · 珠光白与哑光',desc:'窄字标、触感白瓷、深灰机械与细小的朱红识别点。',title:'PORCELAIN',subtitle:'FORM 01   /   ANALOG OBJECT',colors:['#f2ede5','#e1dbcd','#303331','#b72830'],accent:'#b72830',ink:'#252a2b',bg:'#f1ede4'},
 {id:'neon',name:'AFTERIMAGE / 余像',style:'赛博朋克 · 发光树脂与暗色金属',desc:'深海蓝透光壳，荧光粉与青色内部机械，UV 感线路图案。',title:'AFTERIMAGE',subtitle:'SIGNAL  03:18  /  NIGHT TRANSMISSION',colors:['#05f5df','#ff398f','#282a72','#92a8ff'],accent:'#00e9da',ink:'#defaff',bg:'#081529'},
 {id:'copper',name:'SHORTWAVE / 短波',style:'复古工业 · 铜、琥珀与烟茶',desc:'古铜拉丝纹、蜜糖色透明体、机械刻度和短波频率版面。',title:'SHORTWAVE',subtitle:'FIELD RECORDING / 49 M BAND',colors:['#c58445','#e8bb83','#7a4427','#324f42'],accent:'#d9a559',ink:'#342619',bg:'#e7d7b5'},
 {id:'glacier',name:'GLACIER / 冰川',style:'未来静谧 · 磨砂透明与铬',desc:'水晶般蓝白双色半透、冷银卷轴、极细冰裂等高线。',title:'GLACIER',subtitle:'NORTH / LOW TEMPERATURE STUDY',colors:['#c8f6ff','#9ed2e8','#456d96','#f4fbff'],accent:'#7bc6df',ink:'#173c58',bg:'#e9f4f5'}
];
const xml=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function svg(c,side){
 const rev=side==='B',t=(x,y,size,words,fill=c.ink,weight=400,extra='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+fill+'" '+extra+'>'+xml(words)+'</text>';
 const path=(d,stroke,width,extra='')=>'<path d="'+d+'" stroke="'+stroke+'" stroke-width="'+width+'" fill="none" '+extra+'/>';
 const circle=(cx,cy,r,fill,extra='')=>'<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+fill+'" '+extra+'/>';
 let body='<rect width="1720" height="810" fill="'+c.bg+'"/>';
 if(c.id==='prism'){
  const colors=rev?[...c.colors].reverse():c.colors;
  body+='<defs><linearGradient id="spec" x1="0" y1="0" x2="1" y2=".22">'+colors.map((x,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+x+'"/>').join('')+'</linearGradient></defs><rect x="20" y="18" width="1680" height="774" rx="34" fill="url(#spec)"/>';
  for(let i=0;i<18;i++){body+='<path d="M'+(-430+i*118)+' 0l310 0 820 810-310 0z" fill="'+(i%2?'#ffffff':'#171029')+'" fill-opacity="'+(i%3===0?.18:.09)+'"/>';}
  body+='<rect x="28" y="26" width="1664" height="176" rx="21" fill="#1a1236" fill-opacity=".94"/>'+t(54,74,29,'LIRT1218 / SPECTRAL RESEARCH','#f5e8ff',600,'letter-spacing="7"')+t(54,164,104,c.title,'#ffffff',900,'letter-spacing="-1"')+t(1657,151,91,side,'#ffe768',800,'text-anchor="end"');
  for(let j=0;j<7;j++){body+='<rect x="'+(38+j*235)+'" y="660" width="226" height="48" rx="4" fill="'+colors[j]+'"/>';}
  body+='<rect x="28" y="714" width="1664" height="68" rx="12" fill="#17102c"/>'+t(54,759,30,rev?'B / ULTRAVIOLET  •  30 MIN':'A / VISIBLE LIGHT  •  30 MIN','#fafaff',700,'letter-spacing="4"')+t(1660,759,27,'C60   /   TYPE I','#ffffff',600,'text-anchor="end"');
  body+=circle(94,401,53,'#110e25')+t(94,420,53,side,'#ffffff',800,'text-anchor="middle"')+circle(1626,401,53,'#110e25')+t(1626,418,44,'60','#ffffff',700,'text-anchor="middle"');
 }else if(c.id==='obsidian'){
  body+='<defs><linearGradient id="black" x2="0" y2="1"><stop stop-color="#282b2c"/><stop offset=".5" stop-color="#0b0d0e"/><stop offset="1" stop-color="#262827"/></linearGradient></defs><rect width="1720" height="810" fill="url(#black)"/>';
  for(let i=0;i<80;i++)body+=path('M0 '+(i*11)+'H1720','#aab0ad',.8,'opacity=".10"');
  body+='<rect x="25" y="25" width="1670" height="760" rx="16" stroke="#9f8048" stroke-width="4" fill="none"/>'+path('M55 209H1665M55 650H1665','#d8bd8a',2);
  body+=t(860,103,34,'L I R T   A N A L O G U E','#cab180',400,'text-anchor="middle"')+t(860,190,85,c.title,'#e5c98f',500,'text-anchor="middle" letter-spacing="17" font-family="Georgia, serif"')+t(78,407,88,side,'#d0b27b',400,'font-family="Georgia,serif"')+t(1650,407,48,'C60','#d0b27b',500,'text-anchor="end"');
  body+=t(860,715,25,rev?'02   /   LAST LIGHT':'01   /   FIRST LIGHT','#dfc89c',400,'text-anchor="middle" letter-spacing="8"')+t(860,759,22,'•   REFERENCE EDITION   •','#8c7959',400,'text-anchor="middle" letter-spacing="5"');
 }else if(c.id==='ivory'){
  body+='<rect x="28" y="28" width="1664" height="754" rx="12" stroke="#52544e" stroke-width="2" fill="none"/>';
  body+=path('M55 207H1660M55 652H1660','#585953',2)+t(56,78,32,'LIRT1218  /  OBJECT SERIES',c.ink,600,'letter-spacing="5"')+t(56,176,106,c.title,c.ink,800,'letter-spacing="-4"')+t(1655,170,88,side,c.ink,700,'text-anchor="end"');
  body+='<rect x="56" y="327" width="102" height="102" fill="#b72830"/>'+t(107,398,51,side,'#f8efe2',700,'text-anchor="middle"')+path('M1583 325v109h82','#323331',4)+t(1660,471,28,'60 MIN',c.ink,600,'text-anchor="end"');
  body+=t(56,723,37,rev?'02 / STILLNESS':'01 / FORM',c.ink,700,'letter-spacing="2"')+t(56,761,22,'TYPE I  /  NORMAL BIAS',c.ink,400,'letter-spacing="4"')+t(1656,739,27,'LIRT  •  1218',c.ink,500,'text-anchor="end" letter-spacing="3"')+circle(1660,62,15,'#b72830');
 }else if(c.id==='neon'){
  body+='<defs><pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M0 0H48V48" fill="none" stroke="#0e4257" stroke-width="1.5"/></pattern><linearGradient id="fade"><stop stop-color="#05283c"/><stop offset="1" stop-color="#201143"/></linearGradient></defs><rect width="1720" height="810" fill="url(#fade)"/><rect width="1720" height="810" fill="url(#grid)"/>';
  const a=rev?'#ff47aa':'#00f1df',b=rev?'#00f1df':'#ff47aa';
  for(let j=0;j<5;j++)body+=path('M0 '+(238+j*88)+'h'+(85+j*16)+'l58 -58h160',''+a,4,'opacity=".8"')+path('M1720 '+(240+j*86)+'h-'+(85+j*16)+'l-55 55h-160',b,4,'opacity=".8"');
  body+=path('M37 203V45H1669L1685 62V195H1390l-35 34H380l-35 -34H37',a,5)+t(62,92,28,'LIRT / 1218  //  SIGNAL PROCESSOR',a,700,'letter-spacing="6"')+t(62,170,104,c.title,'#eefaff',900,'letter-spacing="-2"')+t(1645,169,86,side,b,800,'text-anchor="end"');
  body+=path('M34 648H1686M34 782H1686',a,4);
  for(let j=0;j<12;j++)body+='<rect x="'+(50+j*16)+'" y="'+(704-(j*19%41))+'" width="10" height="'+(26+(j*19%41))+'" fill="'+(j%2?a:b)+'"/>';
  body+=t(290,727,32,rev?'RX CHANNEL / 03:18':'TX CHANNEL / 03:18',a,700,'letter-spacing="4"')+t(1642,727,28,'C60 • DATA / AUDIO',b,600,'text-anchor="end" letter-spacing="2"')+t(1640,763,20,'NO SIGNAL LOST','#829abc',500,'text-anchor="end" letter-spacing="6"');
 }else if(c.id==='copper'){
  body+='<defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#f1e4c7"/><stop offset="1" stop-color="#c7ad79"/></linearGradient><pattern id="grain" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M1 1h1M4 5h1" stroke="#7a6348" opacity=".16"/></pattern></defs><rect width="1720" height="810" fill="url(#paper)"/><rect width="1720" height="810" fill="url(#grain)"/>';
  body+='<rect x="25" y="25" width="1670" height="180" rx="8" fill="#324e43"/>'+t(53,75,27,'LIRT1218 / WIRELESS FIELD NOTES','#eadaad',700,'letter-spacing="4"')+t(53,171,106,c.title,'#fff1c6',700,'font-family="Georgia,serif"')+t(1653,165,82,side,'#f4c06f',700,'text-anchor="end" font-family="Georgia,serif"');
  for(let j=0;j<37;j++){const x=48+j*45;body+=path('M'+x+' 651v'+(j%4===0?40:22),'#745c36',j%4===0?4:2);}body+=path('M48 651H1670','#745c36',3);for(let j=0;j<8;j++)body+=t(55+j*225,717,25,String(4.4+j*.3).slice(0,3),c.ink,600);
  body+=t(55,772,30,rev?'B / EVENING BROADCAST':'A / MORNING BROADCAST',c.ink,700,'letter-spacing="3"')+t(1660,772,26,'MHz  —  49 M BAND',c.ink,600,'text-anchor="end"');
  body+=circle(94,411,45,'#324e43')+t(94,425,37,side,'#f9eac2',700,'text-anchor="middle"')+circle(1620,411,42,'#935827')+t(1620,427,31,'C60','#f9eac2',700,'text-anchor="middle"');
 }else{
  body+='<defs><linearGradient id="ice" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#f7ffff"/><stop offset=".55" stop-color="#c5e7f1"/><stop offset="1" stop-color="#89b9d2"/></linearGradient></defs><rect width="1720" height="810" fill="url(#ice)"/>';
  for(let i=0;i<20;i++){const x=i*94-230;body+=path('M'+x+' -50q'+(220+i*4)+' 208 '+(130+i*3)+' 395t'+(165+i*3)+' 490','#477c9c',1.5,'opacity=".23"');}
  body+='<rect x="24" y="24" width="1672" height="176" rx="9" fill="#edfafd" fill-opacity=".89"/>'+t(54,75,28,'LIRT1218 / ZERO POINT COLLECTION',c.ink,500,'letter-spacing="7"')+t(54,165,106,c.title,c.ink,500,'letter-spacing="14"')+t(1652,158,88,side,'#27597b',400,'text-anchor="end"');
  body+=path('M35 210H1685M35 648H1685','#3d7294',3,'opacity=".65"')+t(80,430,70,side,c.ink,500)+t(1660,421,36,'C60',c.ink,500,'text-anchor="end"');
  body+=t(55,718,32,rev?'B / BLUE HOUR':'A / WHITE HORIZON',c.ink,600,'letter-spacing="4"')+t(55,758,22,'TYPE I   /   30 MIN',c.ink,400,'letter-spacing="4"')+t(1660,735,32,'− 12 °C',c.ink,400,'text-anchor="end" letter-spacing="5"');
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1720" height="810" viewBox="0 0 1720 810"><g font-family="Helvetica,Arial,sans-serif">'+body+'</g></svg>';
}
const paint=(color,extra={})=>({color,...extra});
const opaque=(color,extra={})=>paint(color,{transmission:0,opacity:1,metalness:0,roughness:.36,...extra});
const metal=(color,roughness=.24,extra={})=>paint(color,{transmission:0,opacity:1,metalness:.94,roughness,...extra});
const glass=(color,roughness=.1,extra={})=>paint(color,{transmission:.96,opacity:1,metalness:0,roughness,ior:1.49,...extra});
const glow=(color,eff=.28,extra={})=>opaque(color,{emissive:color,emissiveIntensity:eff,roughness:.28,...extra});
const rainbow=['#ff3167','#ff7533','#ffd442','#66ec74','#11ddeb','#5088ff','#c968ef'];
function material(c,p,i){
 const n=p.name,g=p.group,l=n.includes('_L'),a=n==='Shell_A'||n.includes('_A'),screw=g==='螺丝',hub=g.includes('卷轴'),tape=g.includes('磁带'),label=g.startsWith('纸质'),shell=g.startsWith('外壳'),ribs=g==='内部塑料结构',liner=g==='滑片',roller=g==='导带轮',shaft=g==='金属销与转轴',fixed=g==='弹簧'||g==='磁头屏蔽片';
 if(label)return opaque('#ffffff',{roughness:c.id==='obsidian'?.4:c.id==='prism'?.31:.78,clearcoat:c.id==='prism'?.5:c.id==='obsidian'?.3:0,clearcoatRoughness:.17,metalness:c.id==='obsidian'?.12:0,anisotropy:c.id==='obsidian'?.32:c.id==='copper'?.15:0,anisotropyRotation:90});
 if(c.id==='prism'){
  if(shell)return glass(a?'#f8b9ed':'#93cff7',.052,{transmission:.91,iridescence:1,iridescenceIOR:1.46,iridescenceThicknessMin:a?155:270,iridescenceThicknessMax:a?470:670,clearcoat:.85,clearcoatRoughness:.06,dispersion:.2,thickness:.8,attenuationColor:a?'#f2b0e8':'#78bbff',attenuationDistance:14});
  if(ribs)return glass(rainbow[i%7],.11,{transmission:.66,iridescence:.42,clearcoat:.4,emissive:rainbow[i%7],emissiveIntensity:.07});
  if(screw){let number=Number(n.match(/Screw_(\d+)/)?.[1]||0);return metal(rainbow[(number+1)%7],.16,{iridescence:.58,iridescenceThicknessMin:110+number*32,iridescenceThicknessMax:320+number*39});}
  if(hub)return n.includes('inset')?metal(l?'#ee36b4':'#06e9d9',.17,{iridescence:.55}):opaque(l?'#ffcf42':'#22d2ef',{roughness:.21,clearcoat:.75,clearcoatRoughness:.1,emissive:l?'#dc8a12':'#03a6d4',emissiveIntensity:.12});
  if(tape)return metal(n.includes('layer')?(l?'#7f2556':'#274b8c'):(l?'#462348':'#173557'),.37,{metalness:.33,iridescence:.22});
  if(liner)return glass(l?'#c7ffbb':'#e8caff',.17,{transmission:.78,iridescence:.5});
  if(roller)return opaque(l?'#ff4e73':'#8af749',{clearcoat:.65});
  if(shaft||fixed)return metal(rainbow[i%7],.18,{iridescence:.35});
  return opaque('#602969',{sheen:.54,sheenColor:'#ff87cc',sheenRoughness:.65,roughness:.93});
 }
 if(c.id==='obsidian'){
  if(shell)return opaque('#0e1013',{roughness:.19,clearcoat:1,clearcoatRoughness:.07,specularIntensity:1,metalness:.12});
  if(ribs)return opaque('#24272a',{roughness:.45});
  if(screw||shaft||fixed)return metal('#c9a15b',.23,{clearcoat:.13,clearcoatRoughness:.27});
  if(hub)return n.includes('inset')?opaque('#151719'):metal('#d5b46b',.28,{clearcoat:.1});
  if(tape)return opaque('#27231f',{roughness:.53,metalness:.1});
  if(roller)return opaque('#77766d',{roughness:.46});
  if(liner)return glass('#9c8c6a',.36,{transmission:.47});
  return opaque('#252525',{sheen:.15,sheenColor:'#d0b183',roughness:.98});
 }
 if(c.id==='ivory'){
  if(shell)return opaque(a?'#eee9de':'#e1dacc',{metalness:.09,roughness:.25,clearcoat:.59,clearcoatRoughness:.16,iridescence:.12,iridescenceThicknessMin:180,iridescenceThicknessMax:310});
  if(ribs)return opaque('#d6cfbf',{roughness:.42});
  if(screw||shaft||fixed)return metal('#929995',.34);
  if(hub)return n.includes('inset')?opaque('#b92b32',{roughness:.5}):opaque('#333936',{roughness:.42,clearcoat:.12});
  if(tape)return opaque('#443d36',{roughness:.63});
  if(roller)return opaque('#bdc0b9',{roughness:.4});
  if(liner)return glass('#fff9ed',.26,{transmission:.38});
  return opaque('#5a5147',{sheen:.23,sheenColor:'#a6978b',roughness:.98});
 }
 if(c.id==='neon'){
  if(shell)return glass(a?'#284291':'#3b1768',.12,{transmission:.84,thickness:1.3,attenuationDistance:17,attenuationColor:a?'#497be8':'#c54bde',clearcoat:.78,clearcoatRoughness:.05,iridescence:.35,emissive:a?'#102560':'#44106e',emissiveIntensity:.14});
  if(ribs)return glow(i%2?'#00efdb':'#ff278c',.22,{transmission:.21});
  if(screw||shaft||fixed)return metal(i%2?'#8bdfe5':'#dd6bad',.21,{iridescence:.4});
  if(hub)return glow(n.includes('inset')?(l?'#ff2494':'#15f8e0'):(l?'#1ae7da':'#ff429b'),.48,{clearcoat:.45,clearcoatRoughness:.11});
  if(tape)return opaque(l?'#19284e':'#401747',{roughness:.42,metalness:.18,emissive:l?'#0c3347':'#42123a',emissiveIntensity:.08});
  if(roller)return glow(l?'#baff4e':'#00dbe8',.35);
  if(liner)return glass('#7260d4',.2,{transmission:.7,iridescence:.36});
  return opaque('#25294d',{sheen:.6,sheenColor:'#745ac7',roughness:.98});
 }
 if(c.id==='copper'){
  if(shell)return glass(a?'#d6a160':'#b87645',.19,{transmission:.88,ior:1.52,thickness:.7,attenuationColor:'#8e4f2a',attenuationDistance:20,clearcoat:.38,clearcoatRoughness:.24});
  if(ribs)return glass('#cc9c58',.23,{transmission:.57});
  if(screw||shaft||fixed)return metal('#b57a48',.34,{clearcoat:.09,clearcoatRoughness:.34});
  if(hub)return n.includes('inset')?opaque('#324e43',{roughness:.5}):opaque('#ead8af',{roughness:.34,clearcoat:.1});
  if(tape)return opaque('#432b20',{roughness:.58,metalness:.08});
  if(roller)return opaque('#bbab7e',{roughness:.48});
  if(liner)return glass('#e8d2a6',.3,{transmission:.52});
  return opaque('#6b442e',{sheen:.52,sheenRoughness:.85,sheenColor:'#a98c64',roughness:.95});
 }
 if(shell)return glass(a?'#d5f7fb':'#88bbdf',a?.26:.13,{transmission:a?.87:.94,ior:1.45,clearcoat:.44,clearcoatRoughness:.12,iridescence:.27,dispersion:.1,thickness:.6,attenuationDistance:24,attenuationColor:'#9dd8ed'});
 if(ribs)return glass('#b6e8f0',.25,{transmission:.69});
 if(screw||shaft||fixed)return metal('#d4e2ea',.14,{clearcoat:.1});
 if(hub)return n.includes('inset')?opaque('#416c95',{roughness:.33}):metal('#d6e9f4',.25);
 if(tape)return opaque('#44586e',{roughness:.55,metalness:.21});
 if(roller)return opaque('#dbeaf0',{roughness:.42});
 if(liner)return glass('#d9f7ff',.32,{transmission:.81});
 return opaque('#859aa8',{sheen:.4,sheenColor:'#c7e7f7',roughness:.95});
}
for(const c of col){
 const design=newDesign(parts);design.name=c.name;
 for(const [i,p] of parts.entries())Object.assign(design.materials[p.id],material(c,p,i));
 for(const side of ['A','B']){
  const name=c.id+'-'+side,svgPath=new URL(name+'.svg',dir),pngPath=new URL(name+'.png',dir);fs.writeFileSync(svgPath,svg(c,side));
  execFileSync(process.env.RSVG_CONVERT||'rsvg-convert',['-o',pngPath.pathname,svgPath.pathname]);
  design.artwork[side]={name:name+'.png',data:'data:image/png;base64,'+fs.readFileSync(pngPath).toString('base64')};
 }
 const valid=validateDesign(design,parts);fs.writeFileSync(new URL(c.id+'.c60.json',dir),JSON.stringify(valid));
 const glb=readGLB(makeGLB(source,parts,valid));
 if(JSON.stringify(glb.json.nodes)!==JSON.stringify(source.json.nodes)||glb.json.meshes.length!==138)throw Error('geometry changed');
 console.log(c.id,fs.statSync(new URL(c.id+'.c60.json',dir)).size,'bytes',glb.json.materials.length,'distinct materials');
}
fs.writeFileSync(new URL('index.json',dir),JSON.stringify(col.map(({id,name,style,desc,colors,accent,bg})=>({id,name,style,desc,colors,accent,bg,file:id+'.c60.json',thumb:id+'-A.png'})),null,2));
