const priorityRank={urgent:0,standard:1};
const usable=priority=>Object.hasOwn(priorityRank,priority);
const queued=count=>`${count} notice${count===1?'':'s'} queued.`;

export class RallySidelineNotice extends HTMLElement {
  #queue;#undo;#status;#empty;#form;#abort;#active=[];#history=[];#serial=0;#ready=false;
  get notices(){return this.#active.map(({id,title,priority})=>({id,title,priority}));}

  connectedCallback(){
    this.#queue=this.querySelector('[data-queue]');
    this.#undo=this.querySelector('[data-undo]');
    this.#status=this.querySelector('[data-status]');
    this.#empty=this.querySelector('[data-empty]');
    this.#form=this.querySelector('form[data-add]');
    if([this.#queue,this.#undo,this.#status,this.#empty,this.#form].some(node=>!node))return;
    this.#abort?.abort();this.#abort=new AbortController();
    const opts={signal:this.#abort.signal};
    if(!this.#ready){
      const ids=new Set();
      this.#active=Array.from(this.#queue.children).flatMap(row=>{
        const {id,priority}=row.dataset;
        const title=row.querySelector('strong')?.textContent.trim();
        const dismiss=row.querySelector('[data-dismiss]');
        if(!id||!title||!dismiss||!usable(priority)||ids.has(id))return [];
        ids.add(id);dismiss.setAttribute('aria-label','Dismiss '+title);
        this.#markPriority(row.querySelector('strong'),priority);
        return [{id,title,priority,seq:++this.#serial,row,dismiss}];
      });
      this.#ready=true;
      this.#place();
      this.#sync();
    }
    this.#queue.addEventListener('click',event=>{
      const button=event.target.closest('button[data-dismiss]');
      const item=this.#active.find(record=>record.dismiss===button);
      if(item)this.#dismiss(item);
    },opts);
    this.#undo.addEventListener('click',()=>this.#restore(),opts);
    this.#form.elements.title.addEventListener('input',()=>this.#form.elements.title.setCustomValidity(''),opts);
    this.#form.addEventListener('submit',event=>{
      event.preventDefault();
      const title=this.#form.elements.title;
      if(!this.enqueue(title.value,this.#form.elements.priority.value)){
        title.setCustomValidity('Enter a notice title up to 48 characters.');
        title.reportValidity();return;
      }
      this.#form.reset();
      title.focus();
    },opts);
  }
  disconnectedCallback(){this.#abort?.abort();}

  enqueue(label,priority='standard'){
    if(!this.#ready||typeof label!=='string'||!usable(priority))return null;
    const title=label.trim();
    if(!title||title.length>48)return null;
    let id,seq;
    do {seq=++this.#serial;id='notice-'+seq;}
    while([...this.#active,...this.#history].some(item=>item.id===id));
    const row=document.createElement('li'),band=document.createElement('span'),content=document.createElement('div'),heading=document.createElement('strong'),dismiss=document.createElement('button');
    row.dataset.id=id;row.dataset.priority=priority;
    band.setAttribute('data-band','');band.setAttribute('aria-hidden','true');
    heading.textContent=title;content.append(heading);this.#markPriority(heading,priority);
    dismiss.type='button';dismiss.dataset.dismiss='';dismiss.textContent='Dismiss';dismiss.setAttribute('aria-label','Dismiss '+title);
    row.append(band,content,dismiss);
    const item={id,title,priority,seq,row,dismiss};
    this.#active.push(item);
    this.#place(item,9);
    this.#sync(`Pinned ${title}. ${queued(this.#active.length)}`);
    this.#emit('add',item);
    return id;
  }
  #markPriority(heading,priority){
    const badge=document.createElement('span');badge.dataset.priorityLabel='';
    badge.textContent=priority==='urgent'?'Urgent':'Standard';heading.after(badge);
  }
  #dismiss(item){
    const index=this.#active.indexOf(item);
    if(index<0)return;
    const {title,row}=item;
    const before=this.#positions();
    this.#active.splice(index,1);this.#history.push(item);row.remove();
    this.#sync(`Dismissed ${title}. ${queued(this.#active.length)} Undo available.`);
    (this.#active[index]?.dismiss||this.#active[index-1]?.dismiss||this.#undo).focus({preventScroll:true});
    this.#play(before);
    this.#emit('dismiss',item);
  }
  #restore(){
    const item=this.#history.pop();
    if(!item)return;
    this.#active.push(item);
    this.#place(item,-9);
    this.#sync(`Restored ${item.title}. ${queued(this.#active.length)}`);
    item.dismiss.focus({preventScroll:true});
    this.#emit('undo',item);
  }
  #positions(){return new Map(this.#active.filter(item=>item.row.isConnected).map(item=>[item,item.row.getBoundingClientRect().top]));}
  #place(newItem,direction){
    const before=this.#positions();
    this.#active.sort((a,b)=>priorityRank[a.priority]-priorityRank[b.priority]||a.seq-b.seq);
    for(const [index,item] of this.#active.entries()){
      const node=this.#queue.children[index];
      if(node!==item.row)this.#queue.insertBefore(item.row,node||null);
    }
    this.#play(before,newItem,direction);
  }
  #play(before,newItem,direction){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    for(const item of this.#active){
      item.row.getAnimations().forEach(animation=>animation.cancel());
      if(item===newItem){
        item.row.animate([{opacity:.65,transform:`translateX(${direction}px) skewX(-3deg)`},{opacity:1,transform:'none'}],{duration:230,easing:'cubic-bezier(.14,.75,.22,1)'});
      }else if(before.has(item)){
        const delta=before.get(item)-item.row.getBoundingClientRect().top;
        if(Math.abs(delta)>1)item.row.animate([{transform:`translateY(${delta}px)`},{transform:'none'}],{duration:230,easing:'cubic-bezier(.14,.75,.22,1)'});
      }
    }
  }
  #sync(message){
    this.#undo.setAttribute('aria-disabled',String(!this.#history.length));
    this.#empty.hidden=this.#active.length>0;
    this.#active.forEach((item,index)=>{item.row.querySelector('[data-band]').textContent=String(index+1).padStart(2,'0');});
    if(message)this.#status.textContent=message;
  }
  #emit(action,item){
    this.dispatchEvent(new CustomEvent('rally-notices-change',{
      bubbles:true,detail:{action,id:item.id,notices:this.notices}
    }));
  }
}
if(!customElements.get('rally-sideline-notice'))customElements.define('rally-sideline-notice',RallySidelineNotice);
