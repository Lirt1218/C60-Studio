
export const LABEL_WIDTH=1720,LABEL_HEIGHT=810;
const clr=/^#[a-f0-9]{6}$/i,imgURL=/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;
const finite=(v,a,b,d)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;
export function validateLabelDocument(input){
 if(!input||input.version!==1||!Array.isArray(input.layers)||input.layers.length>30)throw Error('Invalid label document');
 const color=(v,d)=>typeof v==='string'&&clr.test(v)?v:d;
 const image=v=>{if(v==null)return null;if(typeof v!=='string'||v.length>4500000||!imgURL.test(v))throw Error('Invalid embedded label image');return v;};
 const out={version:1,background:['image','solid','gradient'].includes(input.background)?input.background:'image',base:image(input.base),color1:color(input.color1,'#f0ece4'),color2:color(input.color2,'#738bb3'),angle:finite(input.angle,0,360,0),layers:[]};
 for(const layer of input.layers){
  if(!['text','rect','ellipse','image'].includes(layer.type))throw Error('Invalid layer type');
  out.layers.push({type:layer.type,x:finite(layer.x,-1720,3440,80),y:finite(layer.y,-810,1620,80),w:finite(layer.w,1,3440,400),h:finite(layer.h,1,1620,100),rotation:finite(layer.rotation,-180,180,0),opacity:finite(layer.opacity,0,1,1),color:color(layer.color,'#282d34'),text:typeof layer.text==='string'?layer.text.slice(0,160):'TITLE',font:typeof layer.font==='string'&&['sans-serif','serif','monospace'].includes(layer.font)?layer.font:'sans-serif',fontSize:finite(layer.fontSize,8,300,86),bold:!!layer.bold,image:layer.type==='image'?image(layer.image):null});
 }
 return out;
}
