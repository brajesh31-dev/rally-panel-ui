export const MAX_ATTACHMENTS=8;
export const MAX_FILE_BYTES=15*1024*1024;
const accepted=new Map([
 ['video/mp4','MP4 video'],['video/webm','WebM video'],['application/pdf','PDF'],
 ['image/png','PNG image'],['image/jpeg','JPEG image'],['image/webp','WebP image']
]);
const e=(tag,klass,text)=>{
 const node=document.createElement(tag);if(klass)node.className=klass;
 if(text!==undefined)node.textContent=text;return node;
};
const fileLabel=file=>file.size+' '+(file.size===1?'byte':'bytes')+' · '+accepted.get(file.type);
export class RallyFilmIntake extends HTMLElement{
 #entries=[];#removed=[];#lastId=0;#form;#drop;#picker;#items;#undo;#clear;#state;#rejected;#rejections=[];
 get files(){return this.#entries.map(entry=>entry.file);}
 get form(){return this.#form;}
 connectedCallback(){
  if(this.#form)return;
  this.#form=e('form','fi-desk');
  this.#drop=e('div','fi-drop');
  const dropLabel=e('label','fi-browse','Browse match files');
  this.#picker=e('input');
  this.#picker.type='file';this.#picker.multiple=true;this.#picker.accept=[...accepted.keys()].join(',');
  dropLabel.append(this.#picker);
  this.#drop.append(dropLabel,e('p','fi-formats','Or drop files here. MP4, WebM, PDF, PNG, JPEG, or WebP; up to 15 MiB each.'));
  this.#state=e('p','fi-state');this.#state.setAttribute('role','status');
  this.#state.setAttribute('aria-atomic','true');
  this.#rejected=e('ul','fi-errors');this.#rejected.setAttribute('aria-label','Rejected attachments');
  const title=e('h2','fi-title','Review caddy');
  this.#items=e('ol','fi-list');this.#items.setAttribute('aria-label','Local match attachments');
  const actions=e('div','fi-actions');
  this.#undo=e('button','','Undo remove');this.#undo.type='button';
  this.#clear=e('button','','Clear attachments');this.#clear.type='reset';
  actions.append(this.#undo,this.#clear);
  this.#form.append(this.#drop,this.#state,this.#rejected,title,this.#items,actions);
  this.append(this.#form);
  this.#picker.addEventListener('change',()=>{
   this.#add([...this.#picker.files],'browse');
   this.#picker.value='';
  });
  const droppedFiles=event=>Array.from(event.dataTransfer?.types??[]).includes('Files');
  this.#drop.addEventListener('dragover',event=>{
   if(!droppedFiles(event))return;
   event.preventDefault();event.dataTransfer.dropEffect='copy';
   this.#drop.dataset.drag='ready';
  });
  this.#drop.addEventListener('dragleave',event=>{
   if(!event.relatedTarget||!this.#drop.contains(event.relatedTarget))delete this.#drop.dataset.drag;
  });
  this.#drop.addEventListener('drop',event=>{
   if(!droppedFiles(event))return;
   event.preventDefault();delete this.#drop.dataset.drag;
   this.#add([...event.dataTransfer.files],'drop');
  });
  this.#undo.addEventListener('click',()=>this.#restore());
  this.#form.addEventListener('reset',event=>{
   requestAnimationFrame(()=>{
    if(event.defaultPrevented)return;
    const altered=this.#entries.length>0;
    this.#entries=[];this.#removed=[];this.#rejections=[];
    this.#draw('Cleared the review caddy.');
    if(altered)this.#emit('clear');
    this.#picker.focus();
   });
  });
  this.#form.addEventListener('submit',event=>event.preventDefault());
  // The picker is deliberately unnamed and forgets each batch. The formdata
  // event returns the actual File objects from the collection, in its order.
  this.#form.addEventListener('formdata',event=>{
   for(const entry of this.#entries)event.formData.append('attachments',entry.file);
  });
  this.#draw();
 }
 #add(files,action){
  this.#rejections=[];
  let count=0;
  for(const file of files){
   let reason='';
   if(!accepted.has(file.type))reason='Unsupported reported file type.';
   else if(!file.size)reason='File is empty.';
   else if(file.size>MAX_FILE_BYTES)reason='File exceeds 15 MiB.';
   else if(this.#entries.length>=MAX_ATTACHMENTS)reason='The review caddy already holds 8 files.';
   if(reason)this.#rejections.push({name:file.name,reason});
   else{this.#entries.push({id:++this.#lastId,file});count++;}
  }
  this.#draw(count||this.#rejections.length?
   `${count} added, ${this.#rejections.length} rejected.`:'No files selected.');
  if(count)this.#emit(action);
 }
 #remove(entry){
  this.#entries=this.#entries.filter(item=>item.id!==entry.id);
  this.#removed.push(entry);
  if(this.#removed.length>MAX_ATTACHMENTS)this.#removed.shift();
  this.#draw(`Removed ${entry.file.name}. Undo available.`);
  this.#undo.focus();this.#emit('remove');
 }
 #restore(){
  if(!this.#removed.length||this.#entries.length>=MAX_ATTACHMENTS)return;
  const entry=this.#removed.pop();
  this.#entries.push(entry);this.#entries.sort((a,b)=>a.id-b.id);
  this.#draw(`Restored ${entry.file.name} to its original place.`);
  this.#items.querySelector(`[data-entry="${entry.id}"] button`)?.focus();
  this.#emit('undo');
 }
 #emit(action){
  this.dispatchEvent(new CustomEvent('rally-film-intake',{bubbles:true,composed:true,detail:{action,count:this.#entries.length}}));
 }
 #draw(message=''){
  const visible=this.#entries.length;
  this.#state.textContent=`${visible}/${MAX_ATTACHMENTS} attachments on this page.${message?' '+message:''}`;
  this.#undo.disabled=!this.#removed.length||visible>=MAX_ATTACHMENTS;
  this.#clear.disabled=!visible&&!this.#removed.length&&!this.#rejections.length;
  this.#rejected.replaceChildren(...this.#rejections.map(({name,reason})=>{
   const row=e('li');row.append(e('strong','',name+': '),document.createTextNode(reason));return row;
  }));
  this.#rejected.hidden=!this.#rejections.length;
  this.#items.replaceChildren(...this.#entries.map(entry=>{
   const row=e('li','fi-file');row.dataset.entry=String(entry.id);
   const text=e('div','fi-file-info');
   text.append(e('strong','',entry.file.name),e('small','',fileLabel(entry.file)));
   const remove=e('button','','Remove');remove.type='button';
   remove.setAttribute('aria-label','Remove '+entry.file.name);
   remove.addEventListener('click',()=>this.#remove(entry));
   row.append(text,remove);return row;
  }));
  if(!visible)this.#items.append(e('li','fi-empty','No match attachments selected.'));
 }
}
if(!customElements.get('rally-film-intake'))customElements.define('rally-film-intake',RallyFilmIntake);
