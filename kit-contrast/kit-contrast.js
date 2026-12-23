function channel(raw){
 const s=Number.parseInt(raw,16)/255;
 return s<=0.04045?s/12.92:((s+0.055)/1.055)**2.4;
}
export function relativeLuminance(hex){
 if(typeof hex!=='string'||!/^#[\da-f]{6}$/i.test(hex))throw new TypeError('Expected an opaque #RRGGBB sRGB color.');
 return .2126*channel(hex.slice(1,3))+.7152*channel(hex.slice(3,5))+.0722*channel(hex.slice(5,7));
}
export function contrastRatio(ink,fabric){
 const a=relativeLuminance(ink),b=relativeLuminance(fabric);
 return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}
const mounted=new WeakMap();
export function mountKitContrast(root){
 if(mounted.has(root))return mounted.get(root);
 const form=root.querySelector('form'),jersey=root.querySelector('[data-jersey]');
 const swap=root.querySelector('[data-swap]'),readout=root.querySelector('[data-ratio]');
 const inkChip=root.querySelector('[data-ink]'),fabricChip=root.querySelector('[data-fabric]');
 const normal=root.querySelector('[data-normal]'),large=root.querySelector('[data-large]'),status=root.querySelector('[data-status]');
 if(!form||!jersey||!swap||!readout||!inkChip||!fabricChip||!normal||!large||!status)return null;
 const ink=form.elements.namedItem('ink'),fabric=form.elements.namedItem('fabric');
 if(ink?.type!=='color'||fabric?.type!=='color')return null;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let last='',model=null,turn=null;
 function display(){
  const front=ink.value,back=fabric.value;
  const ratio=contrastRatio(front,back),aaNormal=ratio>=4.5,aaLarge=ratio>=3;
  model={ink:front,fabric:back,ratio,aaNormal,aaLarge};
  jersey.style.setProperty('--kc-ink-color',front);jersey.style.setProperty('--kc-fabric-color',back);
  inkChip.textContent=front.toUpperCase();fabricChip.textContent=back.toUpperCase();
  readout.textContent=ratio.toFixed(2)+' : 1';readout.dataset.ratio=String(ratio);
  normal.textContent=aaNormal?'Pass':'Fail';normal.dataset.pass=String(aaNormal);
  large.textContent=aaLarge?'Pass':'Fail';large.dataset.pass=String(aaLarge);
 }
 function commit(action){
  display();
  const key=model.ink+model.fabric;
  if(key===last)return;
  last=key;
  const summary=`Contrast ${model.ratio.toFixed(2)} to 1. Normal text AA ${model.aaNormal?'passes':'fails'}; large text AA ${model.aaLarge?'passes':'fails'}.`;
  status.textContent=summary;
  if(action)root.dispatchEvent(new CustomEvent('rally-contrast-change',{bubbles:true,composed:true,detail:{action,...model}}));
 }
 const isColor=target=>target===ink||target===fabric;
 const input=event=>{if(isColor(event.target))display();};
 const change=event=>{if(isColor(event.target))commit('color');};
 const reset=event=>requestAnimationFrame(()=>{if(!event.defaultPrevented)commit('reset');});
 const prevent=event=>event.preventDefault();
 function swapColors(){
  if(ink.value===fabric.value)return;
  const from=ink.value;
  ink.value=fabric.value;fabric.value=from;
  commit('swap');
  turn?.cancel();
  if(!motion.matches&&typeof jersey.animate==='function'){
   turn=jersey.animate([{transform:'scaleX(.93) skewX(-3deg)'},{transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.7,.2,1)'});
  }
 }
 const reduce=()=>{if(motion.matches)turn?.cancel();};
 form.addEventListener('input',input);form.addEventListener('change',change);
 form.addEventListener('reset',reset);form.addEventListener('submit',prevent);
 swap.addEventListener('click',swapColors);motion.addEventListener('change',reduce);
 const api={
  get value(){return {...model};},
  update(){commit();},
  destroy(){
   turn?.cancel();
   form.removeEventListener('input',input);form.removeEventListener('change',change);
   form.removeEventListener('reset',reset);form.removeEventListener('submit',prevent);
   swap.removeEventListener('click',swapColors);motion.removeEventListener('change',reduce);
   mounted.delete(root);
  }
 };
 mounted.set(root,api);commit();return api;
}
if(typeof document!=='undefined')document.querySelectorAll('[data-kit-contrast]').forEach(mountKitContrast);
