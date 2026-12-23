const FULL_FLIGHT_MS=660;

export class RallyCourtToggle extends HTMLElement{
  #abort;
  #input;
  #ball;
  #board;
  #streak;
  #live;
  #scene;
  #motion;
  #view;
  #frame;
  #progress=0;
  #target=0;
  #previousTime;

  connectedCallback(){
    if(this.#abort) return;
    this.#input=this.querySelector('input[type=checkbox][data-court-input]');
    this.#ball=this.querySelector('[data-court-ball]');
    this.#board=this.querySelector('[data-court-board]');
    this.#streak=this.querySelector('[data-court-streak]');
    this.#live=this.querySelector('[data-court-state]');
    this.#scene=this.querySelector('[data-court-scene-state]');
    if(!this.#input) return;
    this.#view=this.ownerDocument.defaultView;
    this.#motion=this.#view.matchMedia('(prefers-reduced-motion: reduce)');
    this.#abort=new AbortController();
    const {signal}=this.#abort;
    this.#input.addEventListener('change',()=>this.#update(false),{signal});
    this.#input.form?.addEventListener('reset',event=>setTimeout(()=>{
      if(!signal.aborted && !event.defaultPrevented) this.#update(false);
    },0),{signal});
    this.#motion.addEventListener('change',()=>{
      if(this.#motion.matches) this.#settle();
    },{signal});
    this.#update(true);
  }

  disconnectedCallback(){
    this.#stop();
    this.#abort?.abort();
    this.#abort=undefined;
  }

  get checked(){return this.#input?.checked??false;}

  setChecked(checked){
    if(!this.#abort || typeof checked!=='boolean') return false;
    this.#input.checked=checked;
    this.#update(false);
    return true;
  }

  #update(immediate){
    this.#target=this.#input.checked?1:0;
    const label=this.#target?'Notifications on.':'Notifications off.';
    const board=this.#target?'SIGNAL ON':'STANDBY';
    if(this.#live && this.#live.textContent!==label) this.#live.textContent=label;
    if(this.#scene && this.#scene.textContent!==board) this.#scene.textContent=board;
    this.toggleAttribute('data-notifying',Boolean(this.#target));
    if(immediate || this.#motion.matches || !this.#ball) this.#settle();
    else if(this.#frame===undefined && this.#progress!==this.#target){
      this.#previousTime=undefined;
      this.#frame=this.#view.requestAnimationFrame(time=>this.#advance(time));
    }
  }

  #advance(time){
    this.#frame=undefined;
    const dt=this.#previousTime===undefined?0:Math.min(50,time-this.#previousTime);
    this.#previousTime=time;
    const delta=this.#target-this.#progress;
    const step=dt/FULL_FLIGHT_MS;
    this.#progress=Math.abs(delta)<=step?this.#target:this.#progress+Math.sign(delta)*step;
    this.#paint();
    if(this.#progress!==this.#target)
      this.#frame=this.#view.requestAnimationFrame(next=>this.#advance(next));
    else this.#previousTime=undefined;
  }

  #paint(){
    const p=this.#progress;
    const x=203+394*p, y=278+4*p-136*4*p*(1-p);
    this.#ball?.setAttribute('transform',`translate(${x.toFixed(3)} ${y.toFixed(3)}) rotate(${(p*308).toFixed(3)})`);
    const lamp=Math.max(0,(p-.55)/.45);
    this.#board?.setAttribute('opacity',lamp.toFixed(3));
    this.#streak?.setAttribute('opacity',String(.32+Math.sin(Math.PI*p)*.31));
    this.dataset.flight=p.toFixed(5);
  }

  #settle(){
    this.#stop();
    this.#progress=this.#target;
    this.#paint();
  }

  #stop(){
    if(this.#frame!==undefined) this.#view?.cancelAnimationFrame(this.#frame);
    this.#frame=undefined;
    this.#previousTime=undefined;
  }
}
if(!customElements.get('rally-court-toggle')) customElements.define('rally-court-toggle',RallyCourtToggle);
document.querySelector('.court-demo .court-form')?.addEventListener('submit',event=>event.preventDefault());
