const mounted=new WeakMap();
const shots=Object.freeze({
 gather:Object.freeze({name:'Gather',description:'Knees bent, ball held before the release'}),
 release:Object.freeze({name:'Release',description:'Arms extended, ball leaving the hands'})
});
export function mountReplayCompare(root){
 if(mounted.has(root))return mounted.get(root);
 const form=root.querySelector('form'),view=root.querySelector('[data-view]'),swap=root.querySelector('[data-swap]');
 const left=root.querySelector('[data-left-caption]'),right=root.querySelector('[data-right-caption]');
 const readout=root.querySelector('[data-readout]'),status=root.querySelector('[data-status]');
 const slider=form?.elements.namedItem('reveal');
 if(!form||!view||!swap||!left||!right||!readout||!status||slider?.type!=='range')return null;
 let swapped=false,last='',state;
 function display(){
  const reveal=Math.max(0,Math.min(100,Math.round(slider.valueAsNumber)));
  const earlier=swapped?'release':'gather',later=swapped?'gather':'release';
  state={reveal,left:earlier,right:later};
  view.style.setProperty('--rp-reveal',reveal+'%');
  view.dataset.left=earlier;
  view.dataset.right=later;
  view.toggleAttribute('data-swapped',swapped);
  view.setAttribute('aria-label',`Original still illustrations. Left: ${shots[earlier].description}. Right: ${shots[later].description}.`);
  left.textContent=`${shots[earlier].name} · ${reveal}%`;
  right.textContent=`${shots[later].name} · ${100-reveal}%`;
  readout.textContent=`${reveal}% left · ${100-reveal}% right`;
  slider.setAttribute('aria-valuetext',`Left ${shots[earlier].name}: ${reveal}%. Right ${shots[later].name}: ${100-reveal}%.`);
 }
 function commit(action,announcement=false){
  display();
  const key=state.reveal+state.left;
  if(key===last)return;
  last=key;
  if(announcement)status.textContent=slider.getAttribute('aria-valuetext');
  if(action)root.dispatchEvent(new CustomEvent('rally-replay-change',{bubbles:true,composed:true,detail:{action,...state}}));
 }
 const input=event=>{if(event.target===slider)display();};
 const change=event=>{if(event.target===slider)commit('reveal');};
 const invert=()=>{swapped=!swapped;commit('swap',true);};
 const reset=event=>requestAnimationFrame(()=>{
  if(!event.defaultPrevented){swapped=false;commit('reset',true);}
 });
 const prevent=event=>event.preventDefault();
 form.addEventListener('input',input);form.addEventListener('change',change);
 form.addEventListener('reset',reset);form.addEventListener('submit',prevent);
 swap.addEventListener('click',invert);
 const controller={
  get value(){return {...state};},
  update(){commit();},
  destroy(){
   form.removeEventListener('input',input);form.removeEventListener('change',change);
   form.removeEventListener('reset',reset);form.removeEventListener('submit',prevent);
   swap.removeEventListener('click',invert);mounted.delete(root);
  }
 };
 mounted.set(root,controller);commit();return controller;
}
if(typeof document!=='undefined')document.querySelectorAll('[data-replay-compare]').forEach(mountReplayCompare);
