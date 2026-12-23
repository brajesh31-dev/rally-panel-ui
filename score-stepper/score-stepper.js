let serial=0;
const integer=(value,fallback)=>{
  if(typeof value!=="string"||!/^(?:0|[1-9]\d*)$/.test(value))return fallback;
  const n=Number(value);
  return Number.isInteger(n)&&n<=999?n:fallback;
};
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));

export class RallyScoreStepper extends HTMLElement {
  static observedAttributes=["name"];
  #min;
  #max;
  #initial;
  #value;
  #field;
  #decrement;
  #increment;
  #score;
  #hidden;
  #status;
  #form;
  #reset=event=>queueMicrotask(()=>{
    if(!event.defaultPrevented&&this.isConnected)this.#set(this.#initial,"reset",false,false);
  });

  connectedCallback(){
    if(!this.#field)this.#init();
    this.#form=this.closest("form");
    this.#form?.addEventListener("reset",this.#reset);
  }

  disconnectedCallback(){
    this.#form?.removeEventListener("reset",this.#reset);
    this.#form=null;
  }

  attributeChangedCallback(){
    if(this.#hidden)this.#hidden.name=this.getAttribute("name")||"points";
  }

  #init(){
    const id="rally-score-field-"+ ++serial;
    this.#min=integer(this.getAttribute("min"),0);
    this.#max=Math.max(this.#min,integer(this.getAttribute("max"),21));
    this.#initial=clamp(integer(this.getAttribute("value"),this.#min),this.#min,this.#max);
    this.innerHTML=`
      <section class="score-stepper-console" aria-label="Score quantity">
        <div class="score-stepper-display"><p>COURT SCORE</p><output class="score-stepper-score" aria-label="Committed score" aria-live="off"></output></div>
        <div class="score-stepper-editor">
          <label for="${id}">Whole score</label>
          <div class="score-stepper-controls">
            <button type="button" data-minus aria-label="Decrease score">−</button>
            <input id="${id}" type="number" inputmode="numeric" min="${this.#min}" max="${this.#max}" step="1" required aria-describedby="${id}-hint ${id}-status">
            <button type="button" data-plus aria-label="Increase score">+</button>
          </div>
          <p id="${id}-hint">Whole points from ${this.#min} to ${this.#max}. Enter commits the field.</p>
          <p id="${id}-status" class="score-stepper-status" role="status" aria-live="polite"></p>
        </div>
        <input type="hidden">
      </section>`;
    this.#field=this.querySelector("input[type=number]");
    this.#decrement=this.querySelector("[data-minus]");
    this.#increment=this.querySelector("[data-plus]");
    this.#score=this.querySelector("output");
    this.#hidden=this.querySelector("input[type=hidden]");
    this.#hidden.name=this.getAttribute("name")||"points";
    this.#status=this.querySelector("[role=status]");
    this.#field.defaultValue=String(this.#initial);
    this.#set(this.#initial,"initial",false,false);
    this.#decrement.addEventListener("click",()=>this.#step(-1,"decrement"));
    this.#increment.addEventListener("click",()=>this.#step(1,"increment"));
    this.#field.addEventListener("input",()=>this.#validDraft());
    this.#field.addEventListener("change",()=>this.#commit("field"));
    this.#field.addEventListener("keydown",event=>{
      if(event.isComposing)return;
      if(event.key==="ArrowUp"||event.key==="ArrowDown"){
        event.preventDefault();
        this.#step(event.key==="ArrowUp"?1:-1,"keyboard");
      }else if(event.key==="Enter"){
        event.preventDefault();
        this.#commit("field");
      }else if(event.key==="Escape"){
        event.preventDefault();
        this.#set(this.#value,"revert",false,false);
      }
    });
  }

  get value(){return this.#value;}
  set value(next){
    if(!this.#field||!this.#inBounds(next))throw new RangeError("Set a whole score inside the configured range.");
    this.#set(next,"api",false,false);
  }

  #inBounds(value){return Number.isInteger(value)&&value>=this.#min&&value<=this.#max;}

  #validDraft(){
    const valid=this.#inBounds(this.#field.valueAsNumber);
    const warning=valid?"":"Enter a whole score from "+this.#min+" to "+this.#max+".";
    this.#field.setCustomValidity(warning);
    this.#field.setAttribute("aria-invalid",String(!valid));
    if(this.#status.textContent!==warning)this.#status.textContent=warning;
    return valid;
  }

  #commit(source){
    if(!this.#validDraft())return false;
    this.#set(this.#field.valueAsNumber,source,true,true);
    return true;
  }

  #step(delta,source){
    const next=clamp(this.#value+delta,this.#min,this.#max);
    if(next===this.#value)return;
    this.#set(next,source,true,true);
  }

  #set(next,source,notify,animate){
    const previous=this.#value;
    this.#value=next;
    this.#field.value=String(next);
    this.#hidden.value=String(next);
    this.#validDraft();
    this.#decrement.disabled=next<=this.#min;
    this.#increment.disabled=next>=this.#max;
    if(previous!==next){
      this.#draw(previous,next,animate);
      if(notify){
        this.#status.textContent="Score "+next+".";
        this.dispatchEvent(new CustomEvent("rally-score-change",{bubbles:true,detail:{value:next,source}}));
      }
    }
  }

  #draw(previous,next,animate){
    const len=Math.max(2,String(this.#max).length);
    const old=previous===undefined?"":String(previous).padStart(len,"0");
    const fresh=String(next).padStart(len,"0");
    const doc=this.ownerDocument;
    const label=doc.createElement("span");
    label.className="score-stepper-sr";
    label.textContent=String(next);
    const digits=[...fresh].map((digit,index)=>{
      const cell=doc.createElement("span");
      cell.className="score-stepper-digit";
      cell.setAttribute("aria-hidden","true");
      for(const half of ["top","bottom"]){
        const plate=doc.createElement("span");
        plate.className="score-stepper-half score-stepper-"+half;
        const ink=doc.createElement("b");
        ink.textContent=digit;
        plate.append(ink);
        cell.append(plate);
      }
      if(animate&&old[index]&&old[index]!==digit){
        const layer=doc.createElement("span");
        const forward=next>previous;
        layer.className="score-stepper-half score-stepper-flap"+(forward?" score-stepper-top":" score-stepper-bottom");
        layer.dataset.direction=forward?"forward":"reverse";
        const ink=doc.createElement("b");
        ink.textContent=old[index];
        layer.append(ink);
        layer.addEventListener("animationend",()=>layer.remove(),{once:true});
        cell.append(layer);
      }
      return cell;
    });
    this.#score.replaceChildren(label,...digits);
    this.#score.dataset.value=String(next);
  }
}
if(!customElements.get("rally-score-stepper"))customElements.define("rally-score-stepper",RallyScoreStepper);
