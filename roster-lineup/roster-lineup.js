export class RallyRosterLineup extends HTMLElement{
  #abort;
  #roles=[];
  #players=new Map();
  #cards=new Map();
  #motion;
  #animations=new Map();
  #initial;
  #saved;
  #draft;
  #previous;
  #phase;
  #status;
  #apply;
  #cancel;
  #undo;

  connectedCallback(){
    if(this.#abort) return;
    const local=selector=>[...this.querySelectorAll(selector)].filter(el=>el.closest('rally-roster-lineup')===this);
    this.#roles=local('[data-roster-role]').map(row=>({
      id:row.dataset.rosterRole, choice:row.querySelector('select[data-roster-choice]'),
      output:row.querySelector('input[type=hidden][data-roster-value][name]'),slot:row.querySelector('[data-roster-card]')
    }));
    this.#apply=local('button[data-roster-apply]')[0];
    this.#cancel=local('button[data-roster-cancel]')[0];
    this.#undo=local('button[data-roster-undo]')[0];
    this.#phase=local('[data-roster-phase]')[0];
    this.#status=local('[data-roster-status]')[0];
    if(!this.#roles.length || this.#roles.some(row=>!row.id || !row.choice || !row.output || !row.slot)
        || new Set(this.#roles.map(row=>row.id)).size!==this.#roles.length || !this.#apply || !this.#cancel || !this.#undo) return;
    this.#players=new Map([...this.#roles[0].choice.options].filter(o=>!o.disabled&&o.value).map(o=>[o.value,o.textContent.trim()]));
    if(this.#roles.some(row=>[...this.#players.keys()].some(key=>![...row.choice.options].some(o=>o.value===key && !o.disabled)))) return;
    this.#initial=this.#roles.map(row=>row.choice.value);
    if(new Set(this.#initial).size!==this.#initial.length || this.#initial.some(id=>!this.#players.has(id))) return;
    this.#saved=[...this.#initial];
    this.#draft=[...this.#saved];
    this.#previous=null;
    this.#abort=new AbortController();
    const {signal}=this.#abort;
    this.#motion=this.ownerDocument.defaultView.matchMedia('(prefers-reduced-motion: reduce)');
    this.#motion.addEventListener('change',()=>{if(this.#motion.matches) this.#stopAnimations();},{signal});
    this.#roles.forEach((row,index)=>{
      row.choice.disabled=false;
      row.choice.addEventListener('change',()=>this.#edit(index,row.choice.value),{signal});
    });
    this.#apply.addEventListener('click',()=>{
      if(!this.#dirty()) return;
      this.#previous=[...this.#saved];
      this.#saved=[...this.#draft];
      this.#draw(false);
      this.#undo.focus();
      this.#announce('Lineup applied to this form.');
      this.#emit('apply');
    },{signal});
    this.#cancel.addEventListener('click',()=>{
      if(!this.#dirty()) return;
      this.#draft=[...this.#saved];
      this.#draw(true);
      this.#roles[0].choice.focus();
      this.#announce('Draft cancelled. The confirmed lineup is unchanged.');
    },{signal});
    this.#undo.addEventListener('click',()=>{
      if(!this.#previous||this.#dirty()) return;
      this.#saved=this.#previous;
      this.#draft=[...this.#saved];
      this.#previous=null;
      this.#draw(true);
      this.#roles[0].choice.focus();
      this.#announce('Restored the previous lineup.');
      this.#emit('undo');
    },{signal});
    this.closest('form')?.addEventListener('reset',event=>setTimeout(()=>{
      if(signal.aborted || event.defaultPrevented) return;
      const changed=this.#saved.some((id,i)=>id!==this.#initial[i]);
      this.#previous=null;
      this.#saved=[...this.#initial];
      this.#draft=[...this.#initial];
      this.#draw(true);
      this.#announce('Lineup reset to the starting three.');
      if(changed) this.#emit('reset');
    },0),{signal});
    this.#draw(false);
  }

  disconnectedCallback(){this.#stopAnimations();this.#abort?.abort();this.#abort=undefined;}

  get lineup(){
    return Object.fromEntries(this.#roles.map((role,i)=>[role.id,this.#saved?.[i]??null]));
  }

  #dirty(){return this.#draft.some((id,index)=>id!==this.#saved[index]);}
  #announce(text){if(this.#status && this.#status.textContent!==text) this.#status.textContent=text;}
  #emit(action){this.dispatchEvent(new CustomEvent('rally-lineup',{detail:{action,lineup:this.lineup},bubbles:true,composed:true}));}

  #edit(index,key){
    if(!this.#players.has(key) || key===this.#draft[index]) return;
    const current=this.#draft[index], other=this.#draft.indexOf(key);
    this.#draft[index]=key;
    if(other>=0) this.#draft[other]=current;
    this.#draw(true);
    this.#announce(this.#dirty()
      ? (other>=0?'Swapped two starters in the draft. Apply to confirm.':'Edited the draft. Apply to confirm.')
      : 'The draft matches the confirmed lineup.');
  }

  #stopAnimations(){
    for(const a of this.#animations.values())a.cancel();
    this.#animations.clear();
  }

  #draw(moving){
    const before=new Map();
    const rearranged=this.#roles.some((row,i)=>row.slot.firstElementChild?.dataset.player!==this.#draft[i]);
    const animate=rearranged && moving && !this.#motion.matches && typeof Element.prototype.animate==='function';
    if(animate) for(const [id,card] of this.#cards) if(card.isConnected) before.set(id,card.getBoundingClientRect());
    if(rearranged) this.#stopAnimations();
    // First detach old cards from slots that changed, then place each exact
    // player once. Unchanged slots keep their existing element.
    this.#roles.forEach((row,i)=>{
      if(row.slot.firstElementChild?.dataset.player!==this.#draft[i]) row.slot.replaceChildren();
    });
    for(const [id,card] of this.#cards) if(!this.#draft.includes(id) && card.isConnected) card.remove();
    this.#roles.forEach((row,i)=>{
      const id=this.#draft[i];
      row.choice.value=id;
      row.output.value=this.#saved[i];
      let card=this.#cards.get(id);
      if(!card){
        card=this.ownerDocument.createElement('span');
        card.className='roster-plate';
        card.dataset.player=id;
        const label=this.#players.get(id).split(' · ');
        if(label.length===2){
          const number=this.ownerDocument.createElement('b');
          number.textContent=label[0];card.append(number,label[1]);
        }else card.textContent=label.join(' · ');
        this.#cards.set(id,card);
      }
      if(card.parentElement!==row.slot) row.slot.append(card);
      if(!animate) return;
      const previous=before.get(id), now=card.getBoundingClientRect();
      const dx=previous?previous.left-now.left:0,dy=previous?previous.top-now.top:7;
      if(Math.abs(dx)<.5 && Math.abs(dy)<.5) return;
      const animation=card.animate([
        {transform:`translate(${dx}px,${dy}px)`,opacity:previous?1:.65},
        {transform:'none',opacity:1},
      ],{duration:210,easing:'cubic-bezier(.16,.75,.36,1)'});
      this.#animations.set(id,animation);
      animation.finished.then(()=>{if(this.#animations.get(id)===animation)this.#animations.delete(id);},()=>{});
    });
    const dirty=this.#dirty();
    this.#apply.disabled=!dirty;
    this.#cancel.disabled=!dirty;
    this.#undo.disabled=dirty||!this.#previous;
    if(this.#phase) this.#phase.textContent=dirty?'DRAFT':'CONFIRMED';
    this.toggleAttribute('data-roster-dirty',dirty);
  }
}
if(!customElements.get('rally-roster-lineup'))customElements.define('rally-roster-lineup',RallyRosterLineup);
document.querySelector('.roster-demo [data-roster-form]')?.addEventListener('submit',event=>event.preventDefault());
