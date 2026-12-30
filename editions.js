
import * as THREE from 'three';import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';import {readGLB,catalog,validateDesign,makeGLB} from './studio-core.mjs';
const $=s=>document.querySelector(s),gallery=$('#gallery'),status=$('#progress'),cards=new Map();
try{
 const list=await(await fetch('./editions/index.json')).json();
 for(const [i,c] of list.entries()){
  const el=document.createElement('article');el.className='edition';el.innerHTML='<div class="artframe"><img alt=""><div class="pending">渲染实际模型中…</div></div><div class="content"><div class="head"><h2></h2><span class="number"></span></div><div class="caption"></div><p></p><div class="colors"></div><div class="row"><div class="side"><button class="control" data-side="A" aria-pressed="true">A 面</button><button class="control" data-side="B" aria-pressed="false">B 面</button></div><a class="control primary">在设计器中打开</a><a class="control" download>JSON</a></div></div>';
  el.querySelector('h2').textContent=c.name;el.querySelector('.number').textContent='NO. '+String(i+1).padStart(2,'0');el.querySelector('.caption').textContent=c.style;el.querySelector('p').textContent=c.desc;el.querySelector('img').alt=c.name+' · 3D 实际渲染';for(const color of c.colors){const dot=document.createElement('i');dot.style.setProperty('--color',color);el.querySelector('.colors').append(dot);}
  const links=el.querySelectorAll('a');links[0].href='./?edition='+encodeURIComponent(c.id);links[1].href='./editions/'+c.file;
  const card={el,c,img:el.querySelector('img'),sides:{},active:'A'};cards.set(c.id,card);
  el.querySelectorAll('[data-side]').forEach(b=>b.onclick=()=>{card.active=b.dataset.side;for(const x of el.querySelectorAll('[data-side]'))x.setAttribute('aria-pressed',String(x===b));renderCard(card);});gallery.append(el);
 }
 function renderCard(card){const src=card.sides[card.active];if(src){card.img.src=src;card.el.querySelector('.pending').hidden=true;}else card.el.querySelector('.pending').hidden=false;}
 const response=await fetch('./C60_MASTER.glb?v=capsule-label');if(!response.ok)throw Error('母模型无法加载');const source=readGLB(await response.arrayBuffer()),parts=catalog(source.json),renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(700,446);renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.87;
 const scene=new THREE.Scene(),pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.05).texture;room.dispose();pmrem.dispose();for(const [col,power,pos] of [[0xffe6c6,.85,[-.1,.12,.19]],[0xbcd8ff,.66,[.09,-.07,.15]],[0xffbf86,.38,[0,.01,-.1]]]){const l=new THREE.DirectionalLight(col,power);l.position.set(...pos);scene.add(l);}
 const camera=new THREE.OrthographicCamera(-.07,.07,.0446,-.0446,.001,4);
 let completed=0;
 for(const card of cards.values()){
  const d=validateDesign(await(await fetch('./editions/'+card.c.file)).json(),parts),g=await new GLTFLoader().parseAsync(makeGLB(source,parts,d),'./');scene.add(g.scene);
  for(const side of ['A','B']){
   camera.position.set(side==='A'?.048:-.048,-.062,side==='A'?.24:-.24);camera.lookAt(0,0,0);renderer.clear();renderer.render(scene,camera);
   card.sides[side]=renderer.domElement.toDataURL('image/png');renderCard(card);
  }
  scene.remove(g.scene);
  const dispose=new Set();g.scene.traverse(o=>{if(o.isMesh){dispose.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){dispose.add(m);for(const x of Object.values(m))if(x?.isTexture)dispose.add(x);}}});for(const x of dispose)x.dispose();
  status.textContent='已渲染 '+(++completed)+' / '+cards.size+' 款';await new Promise(requestAnimationFrame);
 }
 status.textContent='6 款 · 12 面 · 实际 3D 渲染完成';renderer.dispose();
}catch(e){status.textContent='预览加载失败：'+e.message;status.classList.add('error');console.error(e);}
