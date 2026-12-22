const description=Object.freeze({
 ad:'Ad side selected. The server is on the left baseline.',
 deuce:'Deuce side selected. The server is on the right baseline.'
});
const mounted=new WeakMap();
export function mountServeSelect(root){
 if(mounted.has(root))return mounted.get(root);
 const form=root.querySelector('form');
 const court=root.querySelector('[data-court]');
 const status=root.querySelector('[data-status]');
 if(!form||!court||!status)return null;
 const options=[...form.querySelectorAll('input[type=radio][name="serve-mode"]')];
 let current;
 function render(action=''){
  const available=options.filter(radio=>!radio.disabled&&Object.hasOwn(description,radio.value));
  const selected=available.find(radio=>radio.checked)??available.find(radio=>radio.value===current)??available[0];
  if(!selected){
   delete court.dataset.serve;
   status.textContent='No serving position is available.';
   current=undefined;return;
  }
  selected.checked=true;
  const before=current;
  current=selected.value;
  court.dataset.serve=current;
  status.textContent=description[current];
  if(action&&before!==current){
   root.dispatchEvent(new CustomEvent('rally-serve-change',{
    bubbles:true,composed:true,detail:{action,value:current}
   }));
  }
 }
 const change=event=>{
  if(options.includes(event.target))render('select');
 };
 const reset=event=>{
  requestAnimationFrame(()=>{if(!event.defaultPrevented)render('reset');});
 };
 const submit=event=>event.preventDefault();
 form.addEventListener('change',change);
 form.addEventListener('reset',reset);
 form.addEventListener('submit',submit);
 const controller={
  get value(){return current??null;},
  update(){render();},
  destroy(){
   form.removeEventListener('change',change);
   form.removeEventListener('reset',reset);
   form.removeEventListener('submit',submit);
   mounted.delete(root);
  }
 };
 mounted.set(root,controller);
 render();
 return controller;
}
if(typeof document!=='undefined')document.querySelectorAll('[data-serve-select]').forEach(mountServeSelect);
