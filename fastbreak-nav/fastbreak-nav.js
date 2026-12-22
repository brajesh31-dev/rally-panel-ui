export class RallyFastbreakNav extends HTMLElement {
  #toggle;#label;#fold;#links=[];#media;#abort;#open=false;
  connectedCallback(){
    this.#toggle=this.querySelector('[data-toggle]');
    this.#label=this.querySelector('[data-toggle-label]');
    this.#fold=this.querySelector('[data-fold]');
    this.#links=Array.from(this.querySelectorAll('nav a[href^="#"]')).filter(link=>this.#target(link));
    if(!this.#toggle||!this.#label||!this.#fold||!this.#links.length)return;
    this.#abort?.abort();this.#abort=new AbortController();
    const opts={signal:this.#abort.signal};
    this.#media=matchMedia('(max-width: 580px)');
    this.setAttribute('data-enhanced','');
    this.#toggle.addEventListener('click',()=>this.#setOpen(!this.#open),opts);
    this.#fold.addEventListener('click',event=>{
      const link=event.target.closest('a[href^="#"]');
      if(!this.#links.includes(link)||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
      const target=this.#target(link);
      if(!target)return;
      event.preventDefault();
      const hash=link.getAttribute('href');
      if(location.hash!==hash)history.pushState(null,'',hash);
      this.#sync();
      this.#setOpen(false,false);
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      this.dispatchEvent(new CustomEvent('rally-nav-visit',{bubbles:true,detail:{hash,id:target.id}}));
    },opts);
    this.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&this.#open){
        event.preventDefault();this.#setOpen(false);
        this.#toggle.focus();
      }
    },opts);
    document.addEventListener('click',event=>{
      if(this.#open&&!event.composedPath().includes(this))this.#setOpen(false);
    },opts);
    this.#media.addEventListener('change',()=>{
      const active=document.activeElement;
      this.#setOpen(false);
      if(!this.#media.matches&&active===this.#toggle)(this.#links.find(link=>link.hasAttribute('aria-current'))||this.#links[0]).focus();
    },opts);
    window.addEventListener('hashchange',()=>this.#sync(),opts);
    window.addEventListener('popstate',()=>this.#sync(),opts);
    this.#setOpen(false);
    this.#sync();
  }
  disconnectedCallback(){this.#abort?.abort();if(this.#fold){this.#fold.inert=false;this.#fold.removeAttribute('aria-hidden');}}
  #target(link){
    const hash=link.getAttribute('href');
    if(!hash||hash==='#')return null;
    try { return document.getElementById(decodeURIComponent(hash.slice(1))); }
    catch { return null; }
  }
  #setOpen(open,returnFocus=true){
    const mobile=this.#media.matches;
    const before=this.#open;
    this.#open=mobile&&open;
    if(mobile&&!this.#open&&returnFocus&&this.#fold.contains(document.activeElement))this.#toggle.focus();
    this.toggleAttribute('data-open',this.#open);
    this.#toggle.setAttribute('aria-expanded',String(this.#open));
    this.#label.textContent=this.#open?'Close':'Menu';
    this.#fold.inert=mobile&&!this.#open;
    this.#fold.removeAttribute('aria-hidden');
    if(this.#fold.inert)this.#fold.setAttribute('aria-hidden','true');
    if(before!==this.#open)this.dispatchEvent(new CustomEvent('rally-nav-fold',{bubbles:true,detail:{open:this.#open}}));
  }
  #sync(){
    const active=this.#links.find(link=>link.getAttribute('href')===location.hash)||(location.hash?null:this.#links[0]);
    for(const link of this.#links){
      if(link===active)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
}
if(!customElements.get('rally-fastbreak-nav'))customElements.define('rally-fastbreak-nav',RallyFastbreakNav);
