const RESERVE='unallocated';
function whole(value){return /^\d+$/.test(value??'') ? Number(value) : NaN;}

export class RallyBudgetBench extends HTMLElement{
  #abort;
  #bins=new Map();
  #tokens=[];
  #positions=[];
  #initial=[];
  #history=[];
  #animations=new Map();
  #media;
  #total;
  #status;
  #undo;

  connectedCallback(){
    if(this.#abort) return;
    const inside=selector=>[...this.querySelectorAll(selector)]
      .filter(node=>node.closest('rally-budget-bench')===this);
    const rows=inside('[data-bench-bin]');
    const reserve=inside('[data-bench-reserve]')[0];
    const total=whole(this.getAttribute('total'));
    if(!reserve || !rows.length || !Number.isInteger(total) || total<1 || total>24) return;
    this.#undo=inside('button[data-bench-undo]')[0];
    this.#status=inside('[data-bench-status]')[0];
    const read=row=>({
      rail:row.querySelector('[data-bench-tokens]'),output:row.querySelector('[data-bench-count]'),
      value:row.querySelector('input[type=hidden][name][data-bench-value]'),
      controls:[...row.querySelectorAll('button[data-bench-step]')],
      label:row.dataset.label,
    });
    const keys=rows.map(row=>row.dataset.benchBin);
    const counts=rows.map(row=>whole(row.dataset.start));
    if(keys.some(key=>!/^[a-z][a-z0-9-]*$/.test(key) || key===RESERVE)
        || new Set(keys).size!==keys.length || counts.some(n=>!Number.isInteger(n)||n<0||n>total)
        || counts.reduce((a,b)=>a+b,0)>total || !this.#undo) return;
    this.#bins=new Map(rows.map((row,i)=>[keys[i],read(row)]));
    this.#bins.set(RESERVE,read(reserve));
    if([...this.#bins.values()].some(bin=>!bin.rail||!bin.output||!bin.value)) return;
    this.#total=total;
    const totalOutput=inside('[data-bench-total]')[0];
    if(totalOutput) totalOutput.textContent=`${total} ${total===1?'POINT':'POINTS'}`;
    this.#initial=keys.flatMap((key,i)=>Array(counts[i]).fill(key));
    this.#initial.push(...Array(total-this.#initial.length).fill(RESERVE));
    this.#positions=[...this.#initial];
    this.#history=[];
    for(const bin of this.#bins.values()) bin.rail.replaceChildren();
    this.#tokens=Array.from({length:total},(_,i)=>{
      const token=this.ownerDocument.createElement('span');
      token.className='budget-token';
      token.dataset.point=String(i+1);
      return token;
    });
    this.#media=this.ownerDocument.defaultView.matchMedia('(prefers-reduced-motion: reduce)');
    this.#abort=new AbortController();
    const {signal}=this.#abort;
    this.#media.addEventListener('change',()=>{if(this.#media.matches) this.#stop();},{signal});
    for(const [key,bin] of this.#bins) for(const button of bin.controls){
      if(key===RESERVE || !['-1','1'].includes(button.dataset.benchStep)) continue;
      button.disabled=false;
      button.addEventListener('click',()=>this.#move(key,Number(button.dataset.benchStep)),{signal});
    }
    this.#undo.addEventListener('click',()=>{
      const last=this.#history.pop();
      if(!last) return;
      this.#positions=last;
      this.#render('Undo complete. ',true);
      this.#emit('undo');
    },{signal});
    this.closest('form')?.addEventListener('reset',event=>setTimeout(()=>{
      if(signal.aborted || event.defaultPrevented) return;
      const changed=this.#positions.some((key,i)=>key!==this.#initial[i]);
      this.#positions=[...this.#initial];
      this.#history=[];
      this.#render('Points reset. ',true);
      if(changed) this.#emit('reset');
    },0),{signal});
    this.#render('',false);
  }

  disconnectedCallback(){this.#stop();this.#abort?.abort();this.#abort=undefined;}

  get allocation(){
    const counts=Object.fromEntries([...this.#bins.keys()].map(key=>[key,0]));
    for(const key of this.#positions) counts[key]++;
    return counts;
  }

  #move(key,amount){
    const from=amount>0?RESERVE:key,to=amount>0?key:RESERVE;
    const token=this.#positions.lastIndexOf(from);
    if(token<0) return;
    if(this.#history.length>=32) this.#history.shift();
    this.#history.push([...this.#positions]);
    this.#positions[token]=to;
    const label=this.#bins.get(key).label??key;
    this.#render(amount>0?`Added a point to ${label}. `:`Returned a point from ${label}. `,true);
    this.#emit('move');
  }

  #emit(action){this.dispatchEvent(new CustomEvent('rally-budget',{detail:{action,allocation:this.allocation,total:this.#total},bubbles:true,composed:true}));}

  #stop(){
    for(const animation of this.#animations.values()) animation.cancel();
    this.#animations.clear();
  }

  #render(message,moving){
    const before=new Map();
    const animate=moving && !this.#media.matches && typeof Element.prototype.animate==='function';
    if(animate) for(const token of this.#tokens) if(token.isConnected) before.set(token,token.getBoundingClientRect());
    this.#stop();
    this.#tokens.forEach((token,i)=>{
      const position=this.#positions[i];
      const rail=this.#bins.get(position).rail;
      token.dataset.bin=position;
      if(token.parentElement!==rail) rail.append(token);
    });
    if(animate) for(const [token,old] of before){
      const current=token.getBoundingClientRect(), x=old.left-current.left, y=old.top-current.top;
      if(Math.abs(x)<.5 && Math.abs(y)<.5) continue;
      const motion=token.animate([{transform:`translate(${x}px,${y}px)`},{transform:'none'}],
        {duration:215,easing:'cubic-bezier(.2,.76,.35,1)'});
      this.#animations.set(token,motion);
      motion.finished.then(()=>{if(this.#animations.get(token)===motion)this.#animations.delete(token);},()=>{});
    }
    const counts=this.allocation;
    for(const [key,bin] of this.#bins){
      bin.output.textContent=String(counts[key]);
      bin.value.value=String(counts[key]);
      for(const button of bin.controls) button.setAttribute('aria-disabled',
        String(button.dataset.benchStep==='1' ? counts[RESERVE]===0 : counts[key]===0));
    }
    // Keep Undo focused and keyboard-operable as its history becomes empty.
    this.#undo.disabled=false;
    this.#undo.setAttribute('aria-disabled',String(!this.#history.length));
    if(this.#status) this.#status.textContent=`${message}${counts[RESERVE]} of ${this.#total} points unallocated.`;
  }
}
if(!customElements.get('rally-budget-bench')) customElements.define('rally-budget-bench',RallyBudgetBench);
document.querySelector('.budget-demo .budget-form')?.addEventListener('submit',event=>event.preventDefault());
