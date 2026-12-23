const day=86_400_000;
const first=Date.UTC(2027,3,1),last=Date.UTC(2027,5,30);
const blocked=new Set(['2027-04-12','2027-05-01','2027-05-17','2027-06-14']);
const full=new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const monthFormat=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
const iso=ms=>new Date(ms).toISOString().slice(0,10);
const column=ms=>(new Date(ms).getUTCDay()+6)%7;
const monthStart=ms=>{const d=new Date(ms);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1);};
const shiftMonth=(ms,delta)=>{
 const d=new Date(ms),year=d.getUTCFullYear(),month=d.getUTCMonth()+delta;
 const lastOfMonth=new Date(Date.UTC(year,month+1,0)).getUTCDate();
 return Date.UTC(year,month,Math.min(d.getUTCDate(),lastOfMonth));
};
const available=ms=>ms>=first&&ms<=last&&column(ms)!==6&&!blocked.has(iso(ms));

export class RallyMatchCalendar extends HTMLElement {
 #form;
 #body;
 #heading;
 #output;
 #controller;
 #cursor=first;
 #selected;
 #animation;

 connectedCallback(){
  if(this.#controller)return;
  this.#form=this.querySelector('form');this.#body=this.querySelector('tbody');
  this.#heading=this.querySelector('[data-month]');this.#output=this.querySelector('[data-date]');
  if(!this.#form||!this.#body||!this.#heading||!this.#output)return;
  this.#controller=new AbortController();
  const {signal}=this.#controller;
  this.querySelector('[data-prev]').addEventListener('click',()=>this.#navigate(-1),{signal});
  this.querySelector('[data-next]').addEventListener('click',()=>this.#navigate(1),{signal});
  this.#body.addEventListener('focusin',({target})=>{
   if(!target.matches('button[data-day]'))return;
   this.#cursor=Number(target.dataset.day);
   this.#markFocus();
  },{signal});
  this.#body.addEventListener('click',({target})=>{
   const button=target.closest('button[data-day]');
   if(!button)return;
   const date=Number(button.dataset.day);
   if(!available(date)||date===this.#selected)return;
   this.#selected=date;this.#cursor=date;this.#markFocus();this.#selection();
   this.dispatchEvent(new CustomEvent('rally-match-date',{bubbles:true,detail:{date:this.value}}));
  },{signal});
  this.#body.addEventListener('keydown',event=>{
   if(!event.target.matches('button[data-day]')||event.altKey||event.metaKey||event.ctrlKey)return;
   const start=monthStart(this.#cursor);
   const next={
    ArrowLeft:this.#cursor-day,ArrowRight:this.#cursor+day,ArrowUp:this.#cursor-7*day,ArrowDown:this.#cursor+7*day,
    Home:this.#cursor-column(this.#cursor)*day,End:this.#cursor+(6-column(this.#cursor))*day,
    PageUp:shiftMonth(this.#cursor,-1),PageDown:shiftMonth(this.#cursor,1)
   };
   if(!Object.hasOwn(next,event.key))return;
   event.preventDefault();
   this.#cursor=Math.min(last,Math.max(first,next[event.key]));
   const difference=monthStart(this.#cursor)-start;
   if(difference)this.#draw(Math.sign(difference));
   else this.#markFocus();
   this.#focusDay();
  },{signal});
  this.#form.addEventListener('submit',event=>event.preventDefault(),{signal});
  this.#form.addEventListener('reset',event=>setTimeout(()=>{
   if(event.defaultPrevented||signal.aborted)return;
   const sign=Math.sign(first-monthStart(this.#cursor));
   this.#selected=undefined;this.#cursor=first;this.#draw(sign);
  },0),{signal});
  this.#draw(0);
 }

 disconnectedCallback(){this.#controller?.abort();this.#controller=undefined;this.#animation?.cancel();}

 get value(){return this.#selected===undefined?'':iso(this.#selected);}

 #navigate(delta){
  const target=shiftMonth(this.#cursor,delta);
  if(monthStart(target)<first||monthStart(target)>monthStart(last))return;
  this.#cursor=target;this.#draw(delta);
 }

 #focusDay(){this.#body.querySelector(`[data-day="${this.#cursor}"]`)?.focus({preventScroll:true});}

 #markFocus(){
  for(const button of this.#body.querySelectorAll('[data-day]'))button.tabIndex=String(this.#cursor)===button.dataset.day?0:-1;
 }

 #selection(){
  this.#output.value=this.value;
  for(const btn of this.#body.querySelectorAll('[data-day]'))btn.parentElement.setAttribute('aria-selected',String(Number(btn.dataset.day)===this.#selected));
  this.querySelector('[data-status]').textContent=this.value?`Selected: ${full.format(this.#selected)}. No booking made.`:'No date selected.';
 }

 #draw(direction){
  const start=monthStart(this.#cursor),stop=shiftMonth(start,1),paddedStart=start-column(start)*day;
  const padEnd=(7-column(stop))%7,tail=stop+padEnd*day;
  const rows=[];
  for(let week=paddedStart;week<tail;week+=7*day){
   const tr=document.createElement('tr');
   for(let i=0;i<7;i++){
    const ms=week+i*day,td=document.createElement('td');
    if(ms>=start&&ms<stop){
     const button=document.createElement('button'),open=available(ms);
     button.type='button';button.dataset.day=String(ms);button.dataset.iso=iso(ms);
     button.textContent=String(new Date(ms).getUTCDate());
     button.setAttribute('aria-label',full.format(ms)+(open?'':', unavailable'));
     if(!open)button.setAttribute('aria-disabled','true');
     td.append(button);
    }
    tr.append(td);
   }
   rows.push(tr);
  }
  this.#body.replaceChildren(...rows);
  this.#heading.textContent=monthFormat.format(this.#cursor);
  this.querySelector('[data-prev]').setAttribute('aria-disabled',String(start===first));
  this.querySelector('[data-next]').setAttribute('aria-disabled',String(start===monthStart(last)));
  this.#markFocus();this.#selection();
  this.#animation?.cancel();
  if(direction&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   this.#animation=this.querySelector('.matchcal-leaf').animate([
    {transform:`perspective(450px) rotateY(${direction*13}deg) translateX(${direction*6}px)`,opacity:.6},
    {transform:'perspective(450px) rotateY(0) translateX(0)',opacity:1}
   ],{duration:210,easing:'cubic-bezier(.25,.8,.2,1)'});
  }
 }
}
if(!customElements.get('rally-match-calendar'))customElements.define('rally-match-calendar',RallyMatchCalendar);
