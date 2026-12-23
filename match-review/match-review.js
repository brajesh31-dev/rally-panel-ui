export class RallyMatchReview extends HTMLElement {
  #form;#review;#confirmed;#status;#error;#proof;#abort;#snapshot=null;#labels;#phase='entry';#programReset=false;
  get phase(){return this.#phase;}
  get payload(){return this.#snapshot?{...this.#snapshot}:null;}

  connectedCallback(){
    const find=name=>this.querySelector('[data-'+name+']');
    this.#form=find('entry');this.#review=find('review');this.#confirmed=find('confirmed');
    this.#status=find('status');this.#error=find('error');this.#proof=find('proof');
    const confirm=find('confirm'),edit=find('edit'),cancel=find('cancel'),restart=find('restart');
    if([this.#form,this.#review,this.#confirmed,this.#status,this.#error,this.#proof,confirm,edit,cancel,restart].some(node=>!node))return;
    this.#abort?.abort();this.#abort=new AbortController();
    const opts={signal:this.#abort.signal};
    const team=this.#form.elements.team;
    this.#form.addEventListener('submit',event=>{
      event.preventDefault();
      if(this.#phase!=='entry')return;
      const name=team.value.trim();
      team.setCustomValidity(name&&name.length<=45?'':'Enter a team name up to 45 characters.');
      if(!this.#form.reportValidity())return;
      const data=new FormData(this.#form);
      this.#snapshot={team:name,division:String(data.get('division')),players:Number(data.get('players')),slot:String(data.get('slot'))};
      this.#labels={...this.#snapshot,
        division:this.#form.elements.division.selectedOptions[0].textContent,
        slot:this.#form.elements.slot.selectedOptions[0].textContent
      };
      for(const value of this.#review.querySelectorAll('[data-summary]')){
        value.textContent=String(this.#labels[value.dataset.summary]);
      }
      this.#set('review','Review the captured details before confirming.');
      this.#emit('review');
    },opts);
    this.#form.addEventListener('invalid',event=>{
      this.#error.textContent=event.target.validationMessage;
      this.#error.hidden=false;
      event.target.setAttribute('aria-invalid','true');
    },{...opts,capture:true});
    this.#form.addEventListener('input',event=>{
      event.target.setCustomValidity?.('');
      event.target.removeAttribute('aria-invalid');
      this.#clearError();
    },opts);
    this.#form.addEventListener('reset',event=>{
      if(this.#programReset)return;
      requestAnimationFrame(()=>{
        if(event.defaultPrevented||!this.isConnected)return;
        this.#resetState();
        if(this.#phase==='entry')this.#status.textContent='Form cleared. Nothing sent.';
      });
    },opts);
    edit.addEventListener('click',()=>{
      if(this.#phase!=='review')return;
      this.#set('entry','Details retained. Make changes and review again.',team);
      this.#emit('edit');
    },opts);
    confirm.addEventListener('click',()=>{
      if(this.#phase!=='review'||!this.#snapshot||!this.#labels)return;
      const {team,division,players,slot}=this.#labels;
      this.#proof.textContent=`${team} · ${division} · ${players} players · ${slot}`;
      this.#set('confirmed','Local proof confirmed. No booking or submission was made.');
      this.#emit('confirm');
    },opts);
    for(const [button,action] of [[cancel,'cancel'],[restart,'restart']]){
      button.addEventListener('click',()=>{
        if(this.#phase!==(action==='cancel'?'review':'confirmed'))return;
        this.#programReset=true;
        try{this.#form.reset();}finally{this.#programReset=false;}
        this.#resetState();
        this.#set('entry',action==='cancel'?'Registration canceled locally. Nothing sent.':'Ready for a new practice registration.',team);
        this.#emit(action);
      },opts);
    }
  }
  disconnectedCallback(){this.#abort?.abort();}
  #clearError(){this.#error.hidden=true;this.#error.textContent='';}
  #resetState(){
    this.#snapshot=null;this.#labels=null;
    this.#form.querySelectorAll('[name]').forEach(field=>{field.setCustomValidity('');field.removeAttribute('aria-invalid');});
    this.#clearError();
  }
  #set(phase,message,focus){
    const sections={entry:this.#form,review:this.#review,confirmed:this.#confirmed};
    const before=this.#phase;this.#phase=phase;
    for(const [key,section] of Object.entries(sections))section.hidden=key!==phase;
    for(const step of this.querySelectorAll('[data-step]')){
      if(step.dataset.step===phase)step.setAttribute('aria-current','step');
      else step.removeAttribute('aria-current');
    }
    const active=sections[phase];
    this.#status.textContent=message;
    (focus??active.querySelector('h2')).focus({preventScroll:true});
    active.getAnimations().forEach(animation=>animation.cancel());
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&before!==phase){
      const direction=phase==='entry'?-1:1;
      active.animate([{opacity:.67,transform:`perspective(550px) rotateX(${direction*13}deg) translateY(5px)`},{opacity:1,transform:'none'}],
        {duration:245,easing:'cubic-bezier(.16,.73,.25,1)'});
    }
  }
  #emit(action){
    this.dispatchEvent(new CustomEvent('rally-match-review',{bubbles:true,
      detail:{action,phase:this.#phase,payload:this.payload}}));
  }
}
if(!customElements.get('rally-match-review'))customElements.define('rally-match-review',RallyMatchReview);
