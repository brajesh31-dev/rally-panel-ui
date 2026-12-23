export class RallyPlaybookTabs extends HTMLElement {
  #list;
  #tabs=[];
  #panels=[];
  #selected=-1;
  #orientation="horizontal";
  #observer;
  #motion;

  connectedCallback(){
    if(!this.#list&&!this.#mount())return;
    this.#observer=new ResizeObserver(()=>this.#syncOrientation());
    this.#observer.observe(this);
    this.#syncOrientation();
  }

  disconnectedCallback(){
    this.#observer?.disconnect();
    this.#motion?.cancel();
  }

  get selectedId(){return this.#tabs[this.#selected]?.id??null;}

  select(id){
    const index=this.#tabs.findIndex(tab=>tab.id===id);
    if(index<0)return false;
    this.#select(index,false,true);
    return true;
  }

  #mount(){
    const list=this.querySelector("[data-tablist]");
    const tabs=list?[...list.querySelectorAll("button[data-tab]")]:[];
    const byId=new Map([...this.querySelectorAll("[data-sheet][id]")].map(panel=>[panel.id,panel]));
    const panels=tabs.map(tab=>byId.get(tab.getAttribute("aria-controls")));
    if(!tabs.length||tabs.some(tab=>!tab.id)||new Set(tabs.map(tab=>tab.id)).size!==tabs.length||
      panels.some(panel=>!panel)||new Set(panels).size!==panels.length)return false;
    this.#list=list;
    this.#tabs=tabs;
    this.#panels=panels;
    list.setAttribute("role","tablist");
    for(let i=0;i<tabs.length;i++){
      const tab=tabs[i],panel=panels[i];
      tab.setAttribute("role","tab");
      panel.setAttribute("role","tabpanel");
      panel.setAttribute("aria-labelledby",tab.id);
      panel.tabIndex=0;
      tab.addEventListener("click",()=>{
        this.#select(i,true,true);
        tab.focus();
      });
      tab.addEventListener("keydown",event=>this.#onKey(event,i));
      tab.addEventListener("focus",()=>this.#roving(i));
    }
    list.addEventListener("focusout",event=>{
      if(!list.contains(event.relatedTarget))this.#roving(this.#selected);
    });
    const initial=Math.max(0,tabs.findIndex(tab=>tab.getAttribute("aria-selected")==="true"));
    this.#select(initial,false,false);
    return true;
  }

  #syncOrientation(){
    this.#orientation=this.clientWidth<545?"vertical":"horizontal";
    this.dataset.orientation=this.#orientation;
    this.#list.setAttribute("aria-orientation",this.#orientation);
  }

  #onKey(event,index){
    const {key}=event;
    const previous=this.#orientation==="vertical"?"ArrowUp":"ArrowLeft";
    const next=this.#orientation==="vertical"?"ArrowDown":"ArrowRight";
    let seek;
    if(key===previous)seek=(index+this.#tabs.length-1)%this.#tabs.length;
    else if(key===next)seek=(index+1)%this.#tabs.length;
    else if(key==="Home")seek=0;
    else if(key==="End")seek=this.#tabs.length-1;
    else return;
    event.preventDefault();
    this.#tabs[seek].focus();
  }

  #roving(index){
    this.#tabs.forEach((tab,i)=>{tab.tabIndex=i===index?0:-1;});
  }

  #select(index,notify,animate){
    const previous=this.#selected;
    const moveFocus=previous!==index && this.#panels[previous]?.contains(this.ownerDocument.activeElement);
    this.#selected=index;
    this.#tabs.forEach((tab,i)=>tab.setAttribute("aria-selected",String(i===index)));
    this.#panels.forEach((panel,i)=>{panel.hidden=i!==index;});
    this.#roving(index);
    if(moveFocus)this.#tabs[index].focus({preventScroll:true});
    if(previous===index)return;
    const panel=this.#panels[index];
    const direction=previous<0?"still":index<previous?"reverse":"forward";
    panel.dataset.direction=direction;
    this.#motion?.cancel();
    if(animate&&direction!=="still"&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
      const shift=direction==="reverse"?13:-13;
      this.#motion=panel.animate([{opacity:.58,transform:"translateX("+shift+"px) rotate(-.6deg)"},{opacity:1,transform:"none"}],{duration:220,easing:"cubic-bezier(.2,.73,.35,1)"});
    }
    if(notify)this.dispatchEvent(new CustomEvent("rally-playbook-change",{bubbles:true,detail:{tabId:this.selectedId,panelId:panel.id}}));
  }
}
if(!customElements.get("rally-playbook-tabs"))customElements.define("rally-playbook-tabs",RallyPlaybookTabs);
