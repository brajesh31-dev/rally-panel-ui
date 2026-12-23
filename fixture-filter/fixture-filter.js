const normal=text=>text.normalize('NFKC').toLowerCase();
const compare=(a,b)=>a===b?0:a<b?-1:1;
export class RallyFixtureFilter extends HTMLElement {
 #form;
 #list;
 #cards=[];
 #query;
 #sport;
 #order;
 #controller;
 #animations=[];

 connectedCallback(){
  if(this.#controller)return;
  this.#form=this.querySelector('form');this.#list=this.querySelector('.fixture-cards');
  this.#query=this.#form?.querySelector('[data-query]');this.#sport=this.#form?.querySelector('[data-sport]');this.#order=this.#form?.querySelector('[data-order]');
  if(!this.#list||!this.#query||!this.#sport||!this.#order)return;
  this.#cards=[...this.#list.querySelectorAll('[data-fixture]')].map(node=>({
   node,id:node.dataset.fixture,sport:node.dataset.sport,home:normal(node.dataset.home??''),
   date:node.querySelector('time')?.dateTime??'',
   text:normal([...node.querySelectorAll('p,h2')].map(e=>e.textContent).join(' '))
  }));
  this.#controller=new AbortController();
  const {signal}=this.#controller;
  this.#form.addEventListener('submit',event=>event.preventDefault(),{signal});
  this.#query.addEventListener('input',()=>this.#render(true,'filter'),{signal});
  for(const [control,reason] of [[this.#sport,'filter'],[this.#order,'sort']])control.addEventListener('change',()=>this.#render(true,reason),{signal});
  this.#form.addEventListener('reset',event=>setTimeout(()=>{
   if(signal.aborted||event.defaultPrevented)return;
   this.#render(true,'reset');this.#query.focus({preventScroll:true});
  },0),{signal});
  this.#render(false,'');
 }

 disconnectedCallback(){
  this.#controller?.abort();this.#controller=undefined;
  for(const animation of this.#animations)animation.cancel();
  this.#animations=[];
 }

 get visibleFixtures(){return [...this.#list?.children??[]].filter(node=>!node.hidden).map(node=>node.dataset.fixture);}

 #render(animate,reason){
  const old=new Map();
  if(animate)for(const card of this.#cards)if(!card.node.hidden)old.set(card.id,card.node.getBoundingClientRect());
  for(const animation of this.#animations)animation.cancel();
  this.#animations=[];
  const sport=this.#sport.value,query=normal(this.#query.value).trim().split(/\s+/).filter(Boolean),order=this.#order.value;
  const cards=[...this.#cards].sort((a,b)=>{
   if(order==='name')return compare(a.home,b.home)||compare(a.date,b.date)||compare(a.id,b.id);
   return (order==='late'?-1:1)*compare(a.date,b.date)||compare(a.id,b.id);
  });
  let visible=0;
  for(const card of cards){
   card.node.hidden=(sport!=='all'&&card.sport!==sport)||!query.every(token=>card.text.includes(token));
   if(!card.node.hidden)visible++;
   this.#list.append(card.node);
  }
  this.querySelector('[data-count]').textContent=`${visible} of ${cards.length} fixtures.`;
  this.querySelector('[data-empty]').hidden=visible!==0;
  if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   for(const card of cards){
    if(card.node.hidden||!old.has(card.id))continue;
    const previous=old.get(card.id),now=card.node.getBoundingClientRect();
    const dx=previous.x-now.x,dy=previous.y-now.y;
    if(Math.abs(dx)+Math.abs(dy)<1)continue;
    this.#animations.push(card.node.animate([
     {transform:`translate(${dx}px,${dy}px)`},{transform:'translate(0,0)'}
    ],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'}));
   }
  }
  if(reason)this.dispatchEvent(new CustomEvent('rally-fixtures',{bubbles:true,detail:{
   sport,query:this.#query.value,order,visible:this.visibleFixtures,reason
  }}));
 }
}
if(!customElements.get('rally-fixture-filter'))customElements.define('rally-fixture-filter',RallyFixtureFilter);
