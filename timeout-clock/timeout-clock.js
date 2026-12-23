const secondsToClock=seconds=>`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
export class RallyTimeoutClock extends HTMLElement {
 #form;
 #duration;
 #toggle;
 #status;
 #controller;
 #frame;
 #startAt=null;
 #remaining=0;
 #total=0;
 #state='ready';
 #reduced;
 #chime;
 #audio;

 connectedCallback(){
  if(this.#controller)return;
  this.#form=this.querySelector('form');this.#duration=this.#form?.querySelector('input[name=duration]');
  this.#toggle=this.querySelector('[data-toggle]');this.#status=this.querySelector('[data-status]');
  if(!this.#form||!this.#duration||!this.#toggle||!this.#status)return;
  this.#controller=new AbortController();
  this.#reduced=matchMedia('(prefers-reduced-motion: reduce)');
  this.#chime=this.querySelector('[data-chime]');
  const {signal}=this.#controller;
  this.#form.addEventListener('submit',event=>event.preventDefault(),{signal});
  this.#duration.addEventListener('input',()=>this.#ready(),{signal});
  this.#toggle.addEventListener('click',()=>this.#switch(),{signal});
  this.#chime?.addEventListener('change',()=>this.#prepareSound(),{signal});
  this.#form.addEventListener('reset',event=>{
   // Reset timer state but retain the user's currently authored valid duration.
   if(event.defaultPrevented)return;
   event.preventDefault();
   if(!this.#duration.validity.valid)this.#duration.value=this.#duration.defaultValue;
   this.#ready();
  },{signal});
  document.addEventListener('visibilitychange',()=>{
   if(this.#state==='running')this.#tick();
  },{signal});
  this.#ready();
 }

 disconnectedCallback(){
  this.#controller?.abort();this.#controller=undefined;this.#cancelFrame();
  this.#audio?.close().catch(()=>{});this.#audio=undefined;
 }

 get state(){return this.#state;}
 get remainingMs(){
  if(this.#state!=='running')return this.#remaining;
  return Math.max(0,this.#remaining-(performance.now()-this.#startAt));
 }

 #cancelFrame(){if(this.#frame!==undefined)cancelAnimationFrame(this.#frame);this.#frame=undefined;}

 #ready(){
  this.#cancelFrame();
  this.#state='ready';this.#startAt=null;
  this.#total=this.#duration.validity.valid?this.#duration.valueAsNumber*1000:0;
  this.#remaining=this.#total;
  this.#sync();
  this.#status.textContent=this.#total?'Clock ready.':'Enter a whole duration from 5 to 120 seconds.';
 }

 #switch(){
  if(this.#state==='running'){
   const remaining=this.remainingMs;
   if(!remaining){this.#complete();return;}
   this.#cancelFrame();
   this.#remaining=remaining;this.#startAt=null;this.#state='paused';this.#sync();
   this.#status.textContent='Clock paused.';
   return;
  }
  if(!this.#duration.validity.valid)return;
  if(this.#state!=='paused'){
   this.#total=this.#duration.valueAsNumber*1000;
   this.#remaining=this.#total;
  }
  this.#startAt=performance.now();
  this.#state='running';this.#sync();
  this.#status.textContent='Clock running.';
  this.#tick();
 }

 #tick=()=>{
  this.#cancelFrame();
  if(this.#state!=='running')return;
  if(this.remainingMs<=0){this.#complete();return;}
  this.#drawTime();
  this.#frame=requestAnimationFrame(this.#tick);
 };

 #complete(){
  this.#cancelFrame();this.#remaining=0;this.#startAt=null;this.#state='complete';this.#sync();
  this.#status.textContent='Timeout complete.';
  this.#playChime();
  this.dispatchEvent(new CustomEvent('rally-timeout-complete',{bubbles:true,detail:{durationSeconds:this.#total/1000}}));
 }

 async #prepareSound(){
  const status=this.querySelector('[data-sound-status]');
  status.textContent='';
  if(!this.#chime.checked)return;
  try{
   if(!this.#audio)this.#audio=new AudioContext();
   await this.#audio.resume();
   if(this.#chime.checked&&this.#audio?.state==='running')status.textContent='Chime enabled.';
  }catch{
   if(this.#chime.checked)status.textContent='Chime unavailable. The timer will stay silent.';
  }
 }

 #playChime(){
  const ctx=this.#audio;
  if(!this.#chime?.checked||ctx?.state!=='running')return;
  try{
   for(const [i,frequency] of [660,880].entries()){
    const tone=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime+.07*i;
    tone.type='sine';tone.frequency.value=frequency;
    gain.gain.setValueAtTime(.001,at);gain.gain.exponentialRampToValueAtTime(.045,at+.014);
    gain.gain.exponentialRampToValueAtTime(.001,at+.105);
    tone.connect(gain).connect(ctx.destination);
    tone.onended=()=>{tone.disconnect();gain.disconnect();};
    tone.start(at);tone.stop(at+.11);
   }
  }catch{ /* Audio is an optional cue, never a timer failure. */ }
 }

 #drawTime(){
  const ms=this.remainingMs,second=Math.ceil(ms/1000);
  const progress=this.querySelector('[data-progress]');
  const time=this.querySelector('[data-readout]');
  const clock=this.#total?secondsToClock(second):'–:––';
  if(time.textContent!==clock)time.textContent=clock;
  if(time.dateTime!==`PT${second}S`)time.dateTime=`PT${second}S`;
  const quiet=this.#reduced.matches;
  const value=quiet?this.#total/1000-second:(this.#total-ms)/1000;
  const total=this.#total/1000||1;
  if(progress.max!==total)progress.max=total;
  if(progress.value!==value)progress.value=value;
 }

 #sync(){
  this.dataset.timer=this.#state;
  this.querySelector('[data-state]').textContent=this.#state.toUpperCase();
  this.#toggle.textContent={ready:'Start',running:'Pause',paused:'Resume',complete:'Start again'}[this.#state];
  this.#duration.disabled=this.#state==='running'||this.#state==='paused';
  this.#toggle.disabled=this.#state==='ready'&&!this.#duration.validity.valid;
  this.#drawTime();
 }
}
if(!customElements.get('rally-timeout-clock'))customElements.define('rally-timeout-clock',RallyTimeoutClock);
