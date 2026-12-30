
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readGLB,catalog,newDesign,validateDesign,makeGLB,encodeMaterial,tangentsFromNormals,MATERIALS} from '../studio-core.mjs';
import {validateLabelDocument} from '../label-document.mjs';
const file = path=>fs.readFileSync(new URL(path,import.meta.url));
function parse(bytes){return readGLB(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));}
const src=parse(file('../C60_MASTER.glb')),parts=catalog(src.json);
function geometryCheck(out,design){
 assert.deepEqual(out.json.nodes,src.json.nodes);
 assert.deepEqual(out.json.scenes,src.json.scenes);
 assert.deepEqual(out.json.accessors.slice(0,src.json.accessors.length),src.json.accessors);
 assert.deepEqual(out.json.bufferViews.slice(0,src.json.bufferViews.length),src.json.bufferViews);
 assert.equal(Buffer.compare(Buffer.from(src.bin),Buffer.from(out.bin.slice(0,src.bin.length))),0);
 for(const p of parts){const a=src.json.meshes[p.mesh].primitives[p.slot],b=out.json.meshes[p.mesh].primitives[p.slot];const attrs={...b.attributes};if(a.attributes.TANGENT===undefined)delete attrs.TANGENT;assert.deepEqual(attrs,a.attributes);assert.equal(b.indices,a.indices);assert.deepEqual(out.json.materials[b.material],encodeMaterial(src.json.materials[p.material],design.materials[p.id]));}
}
test('master contains 138 independent parts and 26 PBR properties',()=>{assert.equal(parts.length,138);assert.equal(new Set(parts.map(p=>p.id)).size,138);assert.equal(MATERIALS.length,26);assert.doesNotThrow(()=>validateDesign(newDesign(parts),parts));});
test('all six editions export valid geometry, material assignments and embedded labels',()=>{const list=JSON.parse(file('../editions/index.json'));assert.equal(list.length,6);for(const c of list){let d=validateDesign(JSON.parse(file('../editions/'+c.file)),parts);let out=readGLB(makeGLB(src,parts,d));geometryCheck(out,d);for(const [i,side] of ['A','B'].entries()){const im=out.json.images[i],v=out.json.bufferViews[im.bufferView];assert.equal(Buffer.compare(Buffer.from(out.bin.slice(v.byteOffset,v.byteOffset+v.byteLength)),Buffer.from(d.artwork[side].data.split(',')[1],'base64')),0);}}});
test('one screw changes independently, with deterministic export',()=>{const d=validateDesign(JSON.parse(file('./roundtrip-fixture.c60.json')),parts);assert.equal(d.materials.Screw_01_Head.metalness,0);assert.ok(d.materials.Screw_02_Head.metalness>.8);const a=makeGLB(src,parts,d),b=makeGLB(src,parts,d);assert.deepEqual(new Uint8Array(a),new Uint8Array(b));geometryCheck(readGLB(a),d);});
test('anisotropy exports tangent attributes but does not change original vertices or UVs',()=>{const d=newDesign(parts);d.materials.Screw_01_Head.anisotropy=.6;const o=readGLB(makeGLB(src,parts,d));geometryCheck(o,d);const p=parts.find(p=>p.id==='Screw_01_Head'),attr=o.json.meshes[p.mesh].primitives[p.slot].attributes,accessor=o.json.accessors[attr.TANGENT];assert.equal(accessor.type,'VEC4');assert.equal(accessor.count,o.json.accessors[attr.NORMAL].count);assert.equal(o.json.materials[o.json.meshes[p.mesh].primitives[0].material].extensions.KHR_materials_anisotropy.anisotropyStrength,.6);for(const v of tangentsFromNormals(new Float32Array([0,1,0,1,0,0,0,0,1])))assert.ok(Number.isFinite(v));});
test('layered label document survives JSON validation; unsafe inputs fail',()=>{const d=newDesign(parts),fixture=JSON.parse(file('./roundtrip-fixture.c60.json'));d.artwork.A={...fixture.artwork.A,editor:{version:1,background:'gradient',base:null,color1:'#aabbcc',color2:'#f0e4c1',angle:45,layers:[{type:'text',text:'C60',x:100,y:100,w:450,h:120,rotation:0,opacity:1,color:'#112233',font:'monospace',fontSize:65,bold:true,image:null}]}};const r=validateDesign(JSON.parse(JSON.stringify(d)),parts);assert.equal(r.artwork.A.editor.layers[0].text,'C60');assert.equal(r.artwork.A.editor.background,'gradient');const bad=structuredClone(d);bad.materials.Shell_A.transmission=4;assert.throws(()=>validateDesign(bad,parts));assert.throws(()=>validateLabelDocument({version:1,layers:[{type:'script'}]}));assert.throws(()=>validateLabelDocument({version:1,base:'https://example.com/img.png',layers:[]}));});
