const minTime=900,maxTime=1020,minSpan=15,maxSpan=60;
const asTime=minutes=>`${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
const same=(a,b)=>a.start===b.start&&a.end===b.end;
export class RallyWarmupRange extends HTMLElement {
 #form;
 #start;
 #end;
 #controller;
 #defaults;
 #baseline;
 #committed=false;

 connectedCallback(){
  if(this.#controller)return;
  this.#form=this.querySelector('form');
  this.#start=this.#form?.querySelector('input[name=start]');
  this.#end=this.#form?.querySelector('input[name=end]');
  if(!this.#start||!this.#end)return;
  this.#controller=new AbortController();
  const {signal}=this.#controller;
  this.#defaults={start:Number(this.#start.defaultValue),end:Number(this.#end.defaultValue)};
  this.#baseline=this.#defaults;
  this.#committed=false;
  this.#restore(this.#defaults);
  this.#form.addEventListener('input',({target})=>{
   if(target===this.#start||target===this.#end)this.#draw();
  },{signal});
  this.querySelector('[data-cancel]').addEventListener('click',()=>{
   this.#restore(this.#baseline);
   this.#start.focus({preventScroll:true});
  },{signal});
  this.#form.addEventListener('reset',event=>{
   if(event.defaultPrevented)return;
   // A native reset would apply the authored values against today's dynamic
   // bounds, briefly clamping one endpoint. Restore the pair as one update.
   event.preventDefault();
   this.#committed=false;this.#baseline=this.#defaults;this.#restore(this.#defaults);
  },{signal});
  this.#form.addEventListener('submit',event=>{
   event.preventDefault();
   const value=this.interval;
   if(this.#committed&&same(value,this.#baseline))return;
   this.#baseline=value;this.#committed=true;this.#draw();
   this.dispatchEvent(new CustomEvent('rally-warmup-set',{bubbles:true,detail:value}));
  },{signal});
 }

 disconnectedCallback(){this.#controller?.abort();this.#controller=undefined;}

 get interval(){
  const start=this.#start?.valueAsNumber,end=this.#end?.valueAsNumber;
  return Number.isFinite(start)&&Number.isFinite(end)?{start,end,duration:end-start}:null;
 }

 #restore({start,end}){
  for(const input of [this.#start,this.#end]){
   input.min=String(minTime);input.max=String(maxTime);
  }
  this.#start.value=String(start);this.#end.value=String(end);
  this.#draw();
 }

 #draw(){
  const {start,end,duration}=this.interval;
  this.#start.min=String(Math.max(minTime,end-maxSpan));
  this.#start.max=String(end-minSpan);
  this.#end.min=String(start+minSpan);
  this.#end.max=String(Math.min(maxTime,start+maxSpan));
  for(const [input,name,time] of [[this.#start,'start',start],[this.#end,'end',end]]){
   const label=asTime(time);
   this.querySelector(`[data-${name}]`).value=label;input.setAttribute('aria-valuetext',label);
   this.style.setProperty(`--warmup-${name}`,`${(time-minTime)/(maxTime-minTime)*100}%`);
  }
  const dirty=!same(this.interval,this.#baseline);
  const applied=this.#committed&&!dirty;
  this.querySelector('[data-cancel]').disabled=!dirty;
  this.querySelector('[type=submit]').setAttribute('aria-disabled',String(applied));
  this.toggleAttribute('data-applied',applied);
  this.querySelector('[data-status]').textContent=`${duration}-minute window${applied?' · local block set':''}.`;
 }
}
if(!customElements.get('rally-warmup-range'))customElements.define('rally-warmup-range',RallyWarmupRange);
