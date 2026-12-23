const capacityState=slot=>slot.closed?"closed":slot.used===slot.capacity?"full":"open";

export class RallyPracticeSlot extends HTMLElement {
  static observedAttributes=["name"];
  #slots=[];
  #rows=new Map();
  #initial=null;
  #value=null;
  #ticket;
  #ticketTime;
  #ticketCourt;
  #status;
  #rack;
  #form;
  #reset=event=>queueMicrotask(()=>{
    if(!event.defaultPrevented&&this.isConnected)this.#choose(this.#initial,false,false,"Choice reset.");
  });

  connectedCallback(){
    if(!this.#rack){
      this.innerHTML=`
        <section class="rp-slot-console" aria-label="Practice slot selection">
          <fieldset class="rp-slot-fieldset"><legend>Practice times</legend><div class="rp-slot-rack"></div></fieldset>
          <div class="rp-slot-ticket" aria-label="Current choice"><small>SELECTED PRACTICE</small><strong class="rp-slot-time"></strong><span class="rp-slot-court"></span></div>
          <p class="rp-slot-status" role="status" aria-live="polite"></p>
        </section>`;
      this.#rack=this.querySelector(".rp-slot-rack");
      this.#ticket=this.querySelector(".rp-slot-ticket");
      this.#ticketTime=this.querySelector(".rp-slot-time");
      this.#ticketCourt=this.querySelector(".rp-slot-court");
      this.#status=this.querySelector("[role=status]");
      this.#build();
    }
    this.#form=this.closest("form");
    this.#form?.addEventListener("reset",this.#reset);
  }

  disconnectedCallback(){
    this.#form?.removeEventListener("reset",this.#reset);
    this.#form=null;
  }

  attributeChangedCallback(){
    for(const input of this.#rows.values())input.name=this.getAttribute("name")||"practiceSlot";
  }

  configure(slots,initial=null){
    if(!Array.isArray(slots))throw new TypeError("Provide an array of practice slots.");
    const ids=new Set();
    const prepared=slots.map(slot=>{
      if(!slot||typeof slot.id!=="string"||!slot.id.trim()||ids.has(slot.id)||typeof slot.label!=="string"||typeof slot.court!=="string"||!slot.label.trim()||!slot.court.trim()||!Number.isSafeInteger(slot.capacity)||slot.capacity<1||!Number.isSafeInteger(slot.used)||slot.used<0||slot.used>slot.capacity)throw new TypeError("Each slot needs a unique ID, label, court and valid capacity.");
      ids.add(slot.id);
      const {id,label,court,capacity,used}=slot;
      return {id,label,court,capacity,used,closed:slot.closed===true};
    });
    const opening=prepared.find(slot=>slot.id===initial);
    if(initial!==null&&(!opening||capacityState(opening)!=="open"))throw new TypeError("Initial choice must be an open slot.");
    this.#slots=prepared;
    this.#initial=initial;
    this.#value=initial;
    if(this.#rack)this.#build();
  }

  get value(){return this.#value;}

  select(id){
    const slot=this.#slots.find(slot=>slot.id===id);
    if(!slot||capacityState(slot)!=="open")return false;
    if(this.#rack)this.#choose(id,false,true,"");
    else this.#value=id;
    return true;
  }

  #build(){
    const doc=this.ownerDocument;
    this.#rows.clear();
    this.#rack.replaceChildren(...this.#slots.map(slot=>{
      const state=capacityState(slot);
      const label=doc.createElement("label");
      label.className="rp-slot-card";
      label.dataset.state=state;
      const input=doc.createElement("input");
      input.type="radio";
      input.name=this.getAttribute("name")||"practiceSlot";
      input.value=slot.id;
      input.required=state==="open";
      input.disabled=state!=="open";
      input.defaultChecked=slot.id===this.#initial;
      const title=doc.createElement("strong");
      title.textContent=slot.label;
      const court=doc.createElement("span");
      court.textContent=slot.court;
      const badge=doc.createElement("small");
      const free=slot.capacity-slot.used;
      badge.textContent=state==="closed"?"Closed":state==="full"?"Full":free+(free===1?" spot left":" spots left");
      label.append(input,title,court,badge);
      this.#rows.set(slot.id,input);
      input.addEventListener("change",()=>{
        if(input.checked&&!input.disabled)this.#choose(slot.id,true,true,"Selected "+slot.label+", "+slot.court+".");
      });
      return label;
    }));
    if(!this.#slots.length){
      const empty=doc.createElement("p");
      empty.textContent="No practice times are listed.";
      this.#rack.append(empty);
    }
    this.#choose(this.#value,false,false,"");
  }

  #choose(id,notify,move,message){
    const previous=this.#value;
    const changed=id!==previous;
    this.#value=id;
    for(const [key,input] of this.#rows)input.checked=key===id;
    const index=this.#slots.findIndex(slot=>slot.id===id);
    const previousIndex=this.#slots.findIndex(slot=>slot.id===previous);
    const current=this.#slots[index];
    this.#ticketTime.textContent=current?.label||"None";
    this.#ticketCourt.textContent=current?.court||"Choose an open time.";
    this.#ticket.dataset.direction=changed&&move?(index<previousIndex?"reverse":"forward"):"still";
    this.#ticket.getAnimations().forEach(animation=>animation.cancel());
    if(changed&&move&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
      const from=index<previousIndex?"14px":"-14px";
      this.#ticket.animate([{transform:"translateX("+from+") rotate(-1deg)",opacity:.72},{transform:"none",opacity:1}],{duration:230,easing:"cubic-bezier(.2,.73,.3,1)"});
    }
    this.#status.textContent=message;
    if(changed&&notify)this.dispatchEvent(new CustomEvent("rally-practice-choice",{bubbles:true,detail:{value:id}}));
  }
}
if(!customElements.get("rally-practice-slot"))customElements.define("rally-practice-slot",RallyPracticeSlot);
