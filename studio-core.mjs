import {validateLabelDocument} from './label-document.mjs';

export const SCHEMA='lirt1218.c60-design', VERSION=1, MODEL='C60_MASTER/capsule-label-2026-12-30';
export const MATERIALS=[
['color','颜色','color'],['metalness','金属度',0,1,.01],['roughness','粗糙度',0,1,.01],['transmission','物理透光度',0,1,.01],['opacity','不透明度',0,1,.01],['ior','折射率',1,2.5,.01],
['specularIntensity','镜面反射',0,1,.01],['specularColor','反射色','color'],['clearcoat','清漆厚亮',0,1,.01],['clearcoatRoughness','清漆粗糙度',0,1,.01],
['thickness','光学厚度 (mm)',0,20,.1],['attenuationDistance','吸收距离 (mm；0=无限)',0,200,1],['attenuationColor','透射吸收色','color'],
['sheen','织物光泽',0,1,.01],['sheenColor','织物光泽色','color'],['sheenRoughness','织物粗糙度',0,1,.01],
['iridescence','虹彩强度',0,1,.01],['iridescenceIOR','虹彩折射率',1,2.5,.01],['iridescenceThicknessMin','虹彩最薄 (nm)',0,1000,5],['iridescenceThicknessMax','虹彩最厚 (nm)',0,1000,5],
['anisotropy','各向异性',0,1,.01],['anisotropyRotation','拉丝角度 (°)',0,360,1],['dispersion','色散',0,1,.01],['emissive','自发光颜色','color'],['emissiveIntensity','自发光强度',0,5,.01],
['doubleSided','双面渲染','bool']
];
const clone=x=>JSON.parse(JSON.stringify(x));
const lin=s=>s<=.04045?s/12.92:((s+.055)/1.055)**2.4;
const srgb=x=>x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055;
export const hexToLinear=h=>[1,3,5].map(i=>lin(parseInt(h.slice(i,i+2),16)/255));
export const linearToHex=a=>'#'+a.slice(0,3).map(x=>Math.round(Math.max(0,Math.min(1,srgb(x)))*255).toString(16).padStart(2,'0')).join('');
export function readGLB(buffer){
 const v=new DataView(buffer);
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2)throw Error('无效的 glTF 2.0 二进制模型');
 let at=12,json=null,bin=null;while(at+8<=buffer.byteLength){const len=v.getUint32(at,true),type=v.getUint32(at+4,true);at+=8;if(at+len>buffer.byteLength)throw Error('GLB 截断');if(type===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,at,len)));if(type===0x004e4942)bin=new Uint8Array(buffer,at,len);at+=len;}
 if(!json||!bin)throw Error('GLB 缺少 JSON 或 BIN');return {json,bin};
}
export function groupFor(name){
 if(name==='Shell_A')return '外壳 A';if(name==='Shell_B')return '外壳 B';
 if(name.startsWith('Label_'))return '纸质封面 '+name.slice(-1);
 if(name.startsWith('Internal_rib_')||name.startsWith('Boss_')||name.startsWith('Internal_DustPartition')||name.startsWith('Record_protect'))return '内部塑料结构';
 if(name.startsWith('Screw_'))return '螺丝';
 if(name.startsWith('GuideAxle')||name.startsWith('GuidePin'))return '金属销与转轴';
 if(name.startsWith('GuideRoller')||name.startsWith('RollerFlange'))return '导带轮';
 if(name.startsWith('Hub_')||name.startsWith('Spline_'))return name.includes('_L')?'左卷轴':'右卷轴';
 if(name.startsWith('TapePack_')||name.startsWith('TapeWinding_'))return name.includes('_L')?'左磁带卷':'右磁带卷';
 if(name.startsWith('MagneticTape'))return '裸露磁带';
 if(name.startsWith('SlipSheet'))return '滑片';
 if(name.startsWith('PressurePad_Felt'))return '压带毡';
 if(name.startsWith('PressurePad_LeafSpring'))return '弹簧';
 if(name.startsWith('Head_Shield'))return '磁头屏蔽片';
 return '其他零件';
}
export function defaultMaterial(m){
 const p=m.pbrMetallicRoughness||{}, e=m.extensions||{}, b=p.baseColorFactor||[1,1,1,1], s=e.KHR_materials_specular||{}, c=e.KHR_materials_clearcoat||{}, v=e.KHR_materials_volume||{}, sh=e.KHR_materials_sheen||{}, ir=e.KHR_materials_iridescence||{}, an=e.KHR_materials_anisotropy||{};
 return {color:linearToHex(b),metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,transmission:e.KHR_materials_transmission?.transmissionFactor??0,opacity:b[3]??1,ior:e.KHR_materials_ior?.ior??1.5,specularIntensity:s.specularFactor??1,specularColor:linearToHex(s.specularColorFactor||[1,1,1]),clearcoat:c.clearcoatFactor??0,clearcoatRoughness:c.clearcoatRoughnessFactor??0,thickness:(v.thicknessFactor??0)*1000,attenuationDistance:v.attenuationDistance?v.attenuationDistance*1000:0,attenuationColor:linearToHex(v.attenuationColor||[1,1,1]),sheen:sh.sheenColorFactor?1:0,sheenColor:linearToHex(sh.sheenColorFactor||[1,1,1]),sheenRoughness:sh.sheenRoughnessFactor??1,iridescence:ir.iridescenceFactor??0,iridescenceIOR:ir.iridescenceIor??1.3,iridescenceThicknessMin:ir.iridescenceThicknessMinimum??100,iridescenceThicknessMax:ir.iridescenceThicknessMaximum??400,anisotropy:an.anisotropyStrength??0,anisotropyRotation:(an.anisotropyRotation??0)*180/Math.PI,dispersion:e.KHR_materials_dispersion?.dispersion??0,emissive:linearToHex(m.emissiveFactor||[0,0,0]),emissiveIntensity:e.KHR_materials_emissive_strength?.emissiveStrength??1,doubleSided:!!m.doubleSided};
}
export function catalog(json){
 return json.nodes.flatMap((n,i)=>n.mesh===undefined?[]:json.meshes[n.mesh].primitives.map((p,slot)=>({id:slot?n.name+'#'+slot:n.name,name:n.name,node:i,slot,mesh:n.mesh,material:p.material,group:groupFor(n.name),family:json.materials[p.material].name,defaults:defaultMaterial(json.materials[p.material])})));
}
export function newDesign(parts){return {schema:SCHEMA,version:VERSION,model:MODEL,name:'Night Crossing',materials:Object.fromEntries(parts.map(p=>[p.id,clone(p.defaults)])),artwork:{A:null,B:null}};}
export function validateDesign(input,parts){
 if(!input||input.schema!==SCHEMA||input.version!==VERSION||input.model!==MODEL)throw Error('不兼容的磁带设计版本');
 const out=newDesign(parts);out.name=typeof input.name==='string'?input.name.slice(0,100):out.name;
 if(!input.materials||typeof input.materials!=='object')throw Error('缺少材料数据');
 for(const p of parts){
  const x=input.materials[p.id];if(!x||typeof x!=='object')throw Error('缺少零件 '+p.id);
  for(const [k,label,type,max] of MATERIALS){
   const v=x[k];if(type==='color'){if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))throw Error(p.id+' '+label+' 无效');out.materials[p.id][k]=v.toLowerCase();}
   else if(type==='bool'){if(typeof v!=='boolean')throw Error(p.id+' '+label+' 无效');out.materials[p.id][k]=v;}
   else{if(typeof v!=='number'||!Number.isFinite(v)||v<type-1e-7||v>max+1e-7)throw Error(p.id+' '+label+' 超出范围');out.materials[p.id][k]=v;}
  }
  if(x.iridescenceThicknessMin>x.iridescenceThicknessMax)throw Error(p.id+' 虹彩厚度范围无效');
 }
 for(const side of ['A','B']){const a=input.artwork?.[side];if(a!=null){if(typeof a.data!=='string'||a.data.length>14000000||!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(a.data))throw Error(side+' 面贴图无效或过大');out.artwork[side]={name:typeof a.name==='string'?a.name.slice(0,200):'artwork',data:a.data};if(a.editor)out.artwork[side].editor=validateLabelDocument(a.editor);}}
 return out;
}
export function encodeMaterial(original,s){
 const m=clone(original),p=m.pbrMetallicRoughness||{},e={};
 const rgb=(key,orig)=>linearToHex(orig||[1,1,1])===s[key]?(orig||[1,1,1]).slice(0,3):hexToLinear(s[key]);
 m.name=original.name;
 p.baseColorFactor=[...rgb('color',p.baseColorFactor||[1,1,1]),s.opacity];p.metallicFactor=s.metalness;p.roughnessFactor=s.roughness;m.pbrMetallicRoughness=p;
 m.doubleSided=s.doubleSided;if(s.opacity<1)m.alphaMode='BLEND';else delete m.alphaMode;
 if(s.transmission>0||s.thickness>0||s.attenuationDistance>0||s.attenuationColor!=='#ffffff'||s.dispersion>0)e.KHR_materials_transmission={transmissionFactor:s.transmission};
 if(s.ior!==1.5)e.KHR_materials_ior={ior:s.ior};
 if(s.specularIntensity!==1||s.specularColor!=='#ffffff')e.KHR_materials_specular={specularFactor:s.specularIntensity,specularColorFactor:hexToLinear(s.specularColor)};
 if(s.clearcoat>0||s.clearcoatRoughness>0)e.KHR_materials_clearcoat={clearcoatFactor:s.clearcoat,clearcoatRoughnessFactor:s.clearcoatRoughness};
 if(s.thickness>0||s.attenuationDistance>0||s.attenuationColor!=='#ffffff'){e.KHR_materials_volume={thicknessFactor:s.thickness/1000,attenuationColor:hexToLinear(s.attenuationColor)};if(s.attenuationDistance>0)e.KHR_materials_volume.attenuationDistance=s.attenuationDistance/1000;}
 if(s.sheen>0)e.KHR_materials_sheen={sheenColorFactor:hexToLinear(s.sheenColor).map(x=>x*s.sheen),sheenRoughnessFactor:s.sheenRoughness};
 if(s.iridescence>0)e.KHR_materials_iridescence={iridescenceFactor:s.iridescence,iridescenceIor:s.iridescenceIOR,iridescenceThicknessMinimum:s.iridescenceThicknessMin,iridescenceThicknessMaximum:s.iridescenceThicknessMax};
 if(s.anisotropy>0)e.KHR_materials_anisotropy={anisotropyStrength:s.anisotropy,anisotropyRotation:s.anisotropyRotation*Math.PI/180};
 if(s.dispersion>0)e.KHR_materials_dispersion={dispersion:s.dispersion};
 m.emissiveFactor=hexToLinear(s.emissive);if(s.emissiveIntensity!==1)e.KHR_materials_emissive_strength={emissiveStrength:s.emissiveIntensity};
 m.extensions=e;if(!Object.keys(e).length)delete m.extensions;return m;
}
// A stable tangent frame for mechanical surfaces with degenerate or absent UV derivatives.
export function tangentsFromNormals(normals){
 const out=new Float32Array(normals.length/3*4);
 for(let i=0,j=0;i<normals.length;i+=3,j+=4){let x=normals[i],y=normals[i+1],z=normals[i+2],n=Math.hypot(x,y,z)||1;x/=n;y/=n;z/=n;
  const ax=Math.abs(x)<.85?1:0,ay=ax?0:1,d=ax*x+ay*y,tx=ax-d*x,ty=ay-d*y,tz=-d*z,m=Math.hypot(tx,ty,tz);
  if(m<1e-8){out[j]=1;out[j+1]=0;out[j+2]=0;}else{out[j]=tx/m;out[j+1]=ty/m;out[j+2]=tz/m;}out[j+3]=1;
 }return out;
}
function normalData(src,accessorIndex){const a=src.json.accessors[accessorIndex],v=src.json.bufferViews[a.bufferView];if(a.componentType!==5126||a.type!=='VEC3')throw Error('Unsupported normal accessor');const bytes=new DataView(src.bin.buffer,src.bin.byteOffset,src.bin.byteLength),offset=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||12,data=new Float32Array(a.count*3);for(let i=0;i<a.count;i++)for(let k=0;k<3;k++)data[i*3+k]=bytes.getFloat32(offset+i*stride+k*4,true);return data;}

const align=n=>(n+3)&~3;
export function makeGLB(source,parts,design){
 const d=validateDesign(design,parts),j=clone(source.json),materials=[],keys=new Map(),used=new Set(j.extensionsUsed||[]);
 for(const p of parts){
  const m=encodeMaterial(source.json.materials[p.material],d.materials[p.id]),key=JSON.stringify(m);
  if(!keys.has(key)){keys.set(key,materials.length);materials.push(m);Object.keys(m.extensions||{}).forEach(x=>used.add(x));}
  j.meshes[p.mesh].primitives[p.slot].material=keys.get(key);
 }
 j.materials=materials;const chunks=[source.bin];let bytes=align(source.bin.length);
 const tangentAccessors=new Map();
 for(const p of parts){const primitive=j.meshes[p.mesh].primitives[p.slot];if(d.materials[p.id].anisotropy<=0||primitive.attributes.TANGENT!==undefined)continue;const normal=primitive.attributes.NORMAL;if(normal===undefined)continue;
  if(!tangentAccessors.has(normal)){const t=tangentsFromNormals(normalData(source,normal)),payload=new Uint8Array(t.buffer),viewIndex=j.bufferViews.length,accessorIndex=j.accessors.length;j.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:payload.length,target:34962});j.accessors.push({bufferView:viewIndex,componentType:5126,count:t.length/4,type:'VEC4'});chunks.push(payload);bytes+=align(payload.length);tangentAccessors.set(normal,accessorIndex);}
  primitive.attributes.TANGENT=tangentAccessors.get(normal);
 }
 for(const side of ['A','B']){
  const art=d.artwork[side];if(!art)continue;const [header,base64]=art.data.split(','),payload=Uint8Array.from(atob(base64),c=>c.charCodeAt(0)),idx=j.bufferViews.length;
  j.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:payload.length});chunks.push(payload);bytes+=align(payload.length);
  const p=parts.find(x=>x.name==='Label_'+side),old=source.json.materials[p.material].pbrMetallicRoughness.baseColorTexture.index,im=j.textures[old].source;
  j.images[im]={name:'Custom_Label_'+side,bufferView:idx,mimeType:header.includes('jpeg')?'image/jpeg':'image/png'};
 }
 j.extensionsUsed=[...used];j.buffers[0].byteLength=bytes;
 j.asset.extras={...(j.asset.extras||{}),cassetteDesign:{schema:SCHEMA,version:VERSION,model:MODEL,name:d.name}};
 const js=new TextEncoder().encode(JSON.stringify(j)),jslen=align(js.length),total=12+8+jslen+8+bytes,ab=new ArrayBuffer(total),out=new Uint8Array(ab),view=new DataView(ab);
 [0x46546c67,2,total,jslen,0x4e4f534a].forEach((x,i)=>view.setUint32(i*4,x,true));out.fill(32,20,20+jslen);out.set(js,20);let at=20+jslen;view.setUint32(at,bytes,true);view.setUint32(at+4,0x004e4942,true);at+=8;
 for(const chunk of chunks){out.set(chunk,at);at+=align(chunk.length);}return ab;
}
