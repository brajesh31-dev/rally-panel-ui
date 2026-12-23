export class RallyFinalWhistle extends HTMLElement {
  #select;#dialog;#review;#undo;#cancel;#confirm;#status;#name;#detail;#card;#confirmName;#abort;
  #history=[];#target;#return;#frame;
  get fixtureIds(){return Array.from(this.#select?.options??[],item=>item.value);}
  get selected(){return this.#select?.value||null;}

  connectedCallback(){
    const by=name=>this.querySelector('[data-'+name+']');
    this.#select=by('fixture');this.#dialog=by('dialog');this.#review=by('review');this.#undo=by('undo');
    this.#cancel=by('cancel');this.#confirm=by('confirm');this.#status=by('status');this.#name=by('name');
    this.#detail=this.querySelector('[data-card] [data-detail]');this.#card=by('card');this.#confirmName=by('confirm-name');
    if([this.#select,this.#dialog,this.#review,this.#undo,this.#cancel,this.#confirm,this.#status,this.#name,this.#detail,this.#card,this.#confirmName].some(node=>!node))return;
    this.#abort?.abort();this.#abort=new AbortController();
    const opts={signal:this.#abort.signal};
    this.#select.addEventListener('change',()=>this.#render(),opts);
    this.#review.addEventListener('click',()=>{
      if(this.#target||this.#dialog.open)return;
      const option=this.#select.selectedOptions[0];
      if(!option)return;
      this.#target=option;this.#return=this.#review;
      this.#confirmName.textContent=option.textContent;
      this.#dialog.showModal();this.#cancel.focus();
    },opts);
    this.#cancel.addEventListener('click',()=>this.#close(),opts);
    this.#confirm.addEventListener('click',()=>this.#remove(),opts);
    this.#dialog.addEventListener('cancel',event=>{event.preventDefault();this.#close();},opts);
    this.#dialog.addEventListener('close',()=>{
      // The native close event is deferred; never clear a newly opened dialog's target.
      if(!this.#dialog.open)this.#close();
    },opts);
    this.#undo.addEventListener('click',()=>this.#restore(),opts);
    this.#render();
  }

  disconnectedCallback(){
    this.#abort?.abort();cancelAnimationFrame(this.#frame);
    this.#target=undefined;this.#return=undefined;
    if(this.#dialog?.open)this.#dialog.close();
  }

  #close(){
    const returnTo=this.#return;
    // Release the pending removal before closing, so immediate undo/reopen is valid.
    this.#target=undefined;this.#return=undefined;
    if(this.#dialog.open)this.#dialog.close();
    if(this.isConnected&&returnTo?.isConnected)returnTo.focus({preventScroll:true});
  }
  #remove(){
    if(!this.#dialog.open||!this.#target)return;
    const option=this.#target,index=Array.from(this.#select.options).indexOf(option);
    if(index<0){this.#close();return;}
    this.#history.push({option,index});option.remove();
    if(this.#select.options.length)this.#select.selectedIndex=Math.min(index,this.#select.options.length-1);
    this.#render();
    this.#status.textContent=`${option.textContent} removed locally. Undo is available.`;
    this.#return=this.#select.options.length?this.#review:this.#undo;
    this.#close();
    this.#animate(true);
    this.#emit('remove',option);
  }
  #restore(){
    if(this.#dialog.open||this.#target)return;
    const step=this.#history.pop();
    if(!step)return;
    const {option,index}=step;
    this.#select.insertBefore(option,this.#select.options[index]||null);
    this.#select.value=option.value;
    this.#render();
    this.#status.textContent=`${option.textContent} restored in its original slot.`;
    this.#review.focus({preventScroll:true});
    this.#animate(false);
    this.#emit('undo',option);
  }
  #render(){
    const option=this.#select.selectedOptions[0];
    this.#name.textContent=option?.textContent||'No saved lineups';
    this.#detail.textContent=option?.dataset.detail||'Undo a removal to restore a lineup.';
    this.#select.disabled=!option;this.#review.disabled=!option;
    this.#undo.setAttribute('aria-disabled',String(!this.#history.length));
  }
  #animate(fold){
    cancelAnimationFrame(this.#frame);
    this.#card.removeAttribute('data-action');
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    this.#frame=requestAnimationFrame(()=>this.#card.setAttribute('data-action',fold?'fold':'open'));
  }
  #emit(action,option){
    this.dispatchEvent(new CustomEvent('rally-lineup-change',{bubbles:true,
      detail:{action,id:option.value,selected:this.selected,fixtureIds:this.fixtureIds}}));
  }
}
if(!customElements.get('rally-final-whistle'))customElements.define('rally-final-whistle',RallyFinalWhistle);
