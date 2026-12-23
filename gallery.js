const form=document.querySelector('#gallery-filter');
if(form){
 const search=document.querySelector('#gallery-search'),count=document.querySelector('#gallery-count'),empty=document.querySelector('#gallery-empty');
 const cards=[...document.querySelectorAll('#gallery .component')];
 const normalize=value=>value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().trim();
 function update(){
  const terms=normalize(search.value).split(/\s+/).filter(Boolean);
  let n=0;
  for(const card of cards){const show=terms.every(t=>normalize([card.dataset.search||'',card.querySelector('h3').textContent,card.id].join(' ')).includes(t));card.hidden=!show;if(show)n++;}
  count.textContent=n===cards.length?n+' verified components':n+' of '+cards.length+' verified components';empty.hidden=n!==0;empty.textContent=cards.length?'No matching controls. Try another search.':'The first controls are still in development. Original art and tests must pass before they appear here.';
 }
 search.addEventListener('input',update);form.addEventListener('submit',e=>{e.preventDefault();update()});form.addEventListener('reset',()=>setTimeout(update,0));update();
}
