export class RallyDrillOrder extends HTMLElement{
  #abort;
  #list;
  #values;
  #buttons=new Map();
  #rows=new Map();
  #animation=new Map();
  #motion;
  #order;
  #confirmed;
  #initial;
  #previous;
  #grab;
  #pointer;
  #status;
  #cancel;
  #undo;

  connectedCallback(){
    if(this.#abort) return;
    this.#list=this.querySelector('[data-drill-list]');
    this.#values=this.querySelector('[data-drill-values]');
    this.#status=this.querySelector('[data-drill-status]');
    this.#cancel=this.querySelector('button[data-drill-cancel]');
    this.#undo=this.querySelector('button[data-drill-undo]');
    if(!this.#list || !this.#values || !this.#cancel || !this.#undo) return;
    const items=[...this.#list.children];
    this.#rows=new Map(items.map(row=>[row.dataset.drillItem,row]));
    this.#buttons=new Map(items.map(row=>[row.dataset.drillItem,row.querySelector('button[data-drill-handle]')]));
    if(items.length<2 || this.#rows.size!==items.length || [...this.#rows.keys()].some(key=>!key)
       || [...this.#buttons.values()].some(button=>!button)) return;
    this.#initial=[...this.#rows.keys()];
    this.#order=[...this.#initial];
    this.#confirmed=[...this.#initial];
    this.#previous=null;
    this.#grab=null;
    this.#pointer=null;
    this.#abort=new AbortController();
    const {signal}=this.#abort;
    const view=this.ownerDocument.defaultView;
    this.#motion=view.matchMedia('(prefers-reduced-motion: reduce)');
    this.#motion.addEventListener('change',()=>{if(this.#motion.matches) this.#stopAnimations();},{signal});
    for(const [id,handle] of this.#buttons){
      handle.disabled=false;
      handle.addEventListener('keydown',event=>this.#key(event,id),{signal});
      handle.addEventListener('click',event=>{
        if(event.detail===0 && !this.#pointer) this.#toggleKeyboard(id);
      },{signal});
      handle.addEventListener('pointerdown',event=>{
        if(event.button!==0 || !event.isPrimary || this.#pointer) return;
        if(this.#grab) this.#abortMove(false);
        handle.focus({preventScroll:true});
        this.#pointer={id:event.pointerId,key:id,startY:event.clientY,moving:false};
        if(this.setPointerCapture) try{this.setPointerCapture(event.pointerId);}catch{}
      },{signal});
    }
    view.addEventListener('pointermove',event=>this.#drag(event),{signal,passive:false});
    for(const type of ['pointerup','pointercancel']) view.addEventListener(type,event=>{
      if(this.#pointer?.id!==event.pointerId) return;
      const {moving}=this.#pointer;
      this.#endPointer();
      if(!moving) return;
      if(type==='pointercancel') this.#abortMove(true);
      else this.#drop(true);
    },{signal});
    this.ownerDocument.addEventListener('keydown',event=>{
      if(event.key==='Escape' && this.#pointer){
        event.preventDefault();
        this.#endPointer();
        if(this.#grab) this.#abortMove(true);
      }
    },{signal});
    this.#cancel.addEventListener('click',()=>{
      if(this.#pointer) this.#endPointer();
      if(this.#grab) this.#abortMove(true);
    },{signal});
    this.#undo.addEventListener('click',()=>{
      if(!this.#previous || this.#grab) return;
      this.#order=[...this.#previous];
      this.#previous=null;
      this.#confirmed=[...this.#order];
      this.#render(true);
      this.#write();
      this.#announce('Restored the preceding order.');
      this.#emit('undo');
    },{signal});
    this.closest('form')?.addEventListener('reset',event=>setTimeout(()=>{
      if(signal.aborted || event.defaultPrevented) return;
      if(this.#pointer) this.#endPointer();
      this.#grab=null;
      const changes=!this.#same(this.#confirmed,this.#initial);
      this.#confirmed=[...this.#initial];
      this.#order=[...this.#initial];
      this.#previous=null;
      this.#render(true);
      this.#write();
      this.#announce('Original order restored.');
      if(changes) this.#emit('reset');
    },0),{signal});
    this.#render(false);
    this.#write();
  }

  disconnectedCallback(){
    if(this.#pointer) this.#endPointer();
    this.#stopAnimations();
    this.#abort?.abort();
    this.#abort=undefined;
  }

  get order(){return [...(this.#confirmed??[])];}

  #same(a,b){return a.every((key,i)=>key===b[i]);}
  #name(id){return this.#rows.get(id).querySelector('[data-drill-name]')?.textContent.trim()??id;}
  #announce(text){if(this.#status && this.#status.textContent!==text) this.#status.textContent=text;}

  #write(){
    const name=this.getAttribute('name')||'drills[]';
    this.#values.replaceChildren(...this.#confirmed.map(id=>{
      const input=this.ownerDocument.createElement('input');
      input.type='hidden';input.name=name;input.value=id;return input;
    }));
  }

  #emit(action){this.dispatchEvent(new CustomEvent('rally-drill-order',{detail:{action,order:this.order},bubbles:true,composed:true}));}

  #pick(key,mode){
    this.#grab={key,mode,origin:[...this.#order]};
    this.#render(false);
    this.#announce(`Picked up ${this.#name(key)}. Move to change its position.`);
  }

  #drop(refocus){
    if(!this.#grab) return;
    const {key,origin}=this.#grab;
    this.#grab=null;
    const changed=!this.#same(origin,this.#order);
    if(changed){
      this.#previous=[...this.#confirmed];
      this.#confirmed=[...this.#order];
      this.#write();
      this.#emit('move');
    }
    this.#render(false);
    if(refocus) this.#buttons.get(key).focus({preventScroll:true});
    this.#announce(changed?`Placed ${this.#name(key)} at position ${this.#order.indexOf(key)+1}.`:'Order unchanged.');
  }

  #abortMove(refocus){
    if(!this.#grab) return;
    const {key,origin}=this.#grab;
    this.#grab=null;
    this.#order=origin;
    this.#render(true);
    if(refocus) this.#buttons.get(key).focus({preventScroll:true});
    this.#announce('Move cancelled. The confirmed order is unchanged.');
  }

  #endPointer(){
    if(!this.#pointer) return;
    const id=this.#pointer.id;
    this.#pointer=null;
    if(this.hasPointerCapture?.(id)) this.releasePointerCapture(id);
  }

  #drag(event){
    const pointer=this.#pointer;
    if(!pointer || event.pointerId!==pointer.id) return;
    if(!pointer.moving){
      if(Math.abs(event.clientY-pointer.startY)<7) return;
      pointer.moving=true;
      this.#pick(pointer.key,'pointer');
    }
    // CSS touch-action on the grip owns the gesture without suppressing
    // compatibility clicks on other controls after touch release.
    // offsetTop describes settled layout, not the frame of an ongoing shift.
    const origin=this.#list.getBoundingClientRect().top;
    const local=event.clientY-origin;
    let index=this.#order.findIndex(id=>{
      const row=this.#rows.get(id);
      return local < row.offsetTop+row.offsetHeight;
    });
    if(index<0) index=this.#order.length-1;
    this.#move(pointer.key,index,false);
  }

  #move(key,index,refocus){
    const from=this.#order.indexOf(key),to=Math.max(0,Math.min(index,this.#order.length-1));
    if(from===to) return;
    this.#order.splice(from,1);
    this.#order.splice(to,0,key);
    this.#render(true);
    if(refocus) this.#buttons.get(key).focus();
    this.#announce(`${this.#name(key)}, draft position ${to+1} of ${this.#order.length}.`);
  }

  #toggleKeyboard(id){
    if(this.#grab?.key===id && this.#grab.mode==='keyboard') this.#drop(true);
    else{
      if(this.#grab) this.#abortMove(false);
      this.#pick(id,'keyboard');
    }
  }

  #key(event,id){
    if(this.#pointer) return;
    if(event.key===' ' || event.key==='Enter'){
      event.preventDefault();this.#toggleKeyboard(id);return;
    }
    if(this.#grab?.mode==='keyboard' && this.#grab.key===id){
      if(event.key==='Escape'){event.preventDefault();this.#abortMove(true);return;}
      if(event.key==='Tab'){this.#abortMove(true);return;}
    }
    const at=this.#order.indexOf(id);
    let next;
    if(event.key==='ArrowUp') next=at-1;
    else if(event.key==='ArrowDown') next=at+1;
    else if(event.key==='Home') next=0;
    else if(event.key==='End') next=this.#order.length-1;
    else return;
    event.preventDefault();
    if(this.#grab?.mode==='keyboard' && this.#grab.key===id) this.#move(id,next,true);
    else this.#buttons.get(this.#order[Math.max(0,Math.min(next,this.#order.length-1))]).focus();
  }

  #stopAnimations(){for(const motion of this.#animation.values()) motion.cancel();this.#animation.clear();}

  #render(moving){
    const rearrange=this.#order.some((key,i)=>this.#list.children[i]!==this.#rows.get(key));
    if(rearrange){
      const animate=moving && !this.#motion.matches && typeof Element.prototype.animate==='function';
      const before=new Map();
      if(animate) for(const [key,row] of this.#rows) before.set(key,row.getBoundingClientRect());
      this.#stopAnimations();
      this.#order.forEach((key,i)=>{
        const row=this.#rows.get(key),now=this.#list.children[i];
        if(row!==now) this.#list.insertBefore(row,now??null);
      });
      if(animate) for(const [key,old] of before){
        const row=this.#rows.get(key),now=row.getBoundingClientRect(),dy=old.top-now.top;
        if(Math.abs(dy)<.5) continue;
        const motion=row.animate([{transform:`translateY(${dy}px)`},{transform:'none'}],
          {duration:185,easing:'cubic-bezier(.2,.76,.35,1)'});
        this.#animation.set(row,motion);
        motion.finished.then(()=>{if(this.#animation.get(row)===motion) this.#animation.delete(row);},()=>{});
      }
    }
    this.#order.forEach((key,i)=>{
      const row=this.#rows.get(key),counter=row.querySelector('[data-drill-number]');
      if(counter) counter.textContent=String(i+1).padStart(2,'0');
      row.toggleAttribute('data-drill-active',this.#grab?.key===key);
      this.#buttons.get(key).setAttribute('aria-pressed',String(this.#grab?.key===key));
    });
    this.#cancel.disabled=!this.#grab;
    this.#undo.disabled=false;
    this.#undo.setAttribute('aria-disabled',String(!this.#previous||Boolean(this.#grab)));
  }
}
if(!customElements.get('rally-drill-order')) customElements.define('rally-drill-order',RallyDrillOrder);
document.querySelector('.drill-demo .drill-form')?.addEventListener('submit',event=>event.preventDefault());
