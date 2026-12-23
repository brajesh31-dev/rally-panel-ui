const fields=["id","date","home","away","homeScore","awayScore"];
const mime={csv:"text/csv;charset=utf-8",json:"application/json;charset=utf-8"};
let serial=0;
const score=value=>Number.isSafeInteger(value)&&value>=0;
const csv=value=>{
  const text=String(value);
  return /[",\r\n]/.test(text)?'"'+text.replace(/"/g,'""')+'"':text;
};

export function serializeFixtures(records,format,includeNotes=false){
  if(typeof format!=="string"||!Object.hasOwn(mime,format))throw new TypeError("Use csv or json for a fixture export.");
  const keys=includeNotes?[...fields,"notes"]:fields;
  const rows=records.map(record=>Object.fromEntries(keys.map(key=>[key,record[key]??""])));
  if(format==="json")return JSON.stringify(rows,null,2)+"\n";
  return [keys.join(","),...rows.map(row=>keys.map(key=>csv(row[key])).join(","))].join("\r\n")+"\r\n";
}

export class RallyExportTicket extends HTMLElement{
  #records=[];
  #defaults=[];
  #form;
  #rows;
  #preview;
  #download;
  #output;
  #meta;
  #ticket;
  #status;
  #snapshot=null;
  #motion;

  connectedCallback(){
    if(this.#form)return;
    const uid="rally-export-format-"+ ++serial;
    this.innerHTML=`
      <form class="rp-export-form" aria-label="Fixture export settings">
        <fieldset class="rp-export-fixtures"><legend>Choose fixtures</legend><div></div></fieldset>
        <fieldset class="rp-export-formats"><legend>File format</legend>
          <label><input type="radio" name="${uid}" value="csv" checked> CSV</label>
          <label><input type="radio" name="${uid}" value="json"> JSON</label>
        </fieldset>
        <label class="rp-export-notes"><input type="checkbox" name="notes"> Include notes</label>
        <div class="rp-export-actions"><button type="submit">Print preview</button><button type="button" data-download disabled>Download file</button><button type="reset">Reset export</button></div>
      </form>
      <div class="rp-export-printer">
        <span class="rp-export-tear" aria-hidden="true"></span>
        <section class="rp-export-slip" aria-label="Export preview">
          <div class="rp-export-sliphead"><h2>Proof strip</h2><p class="rp-export-meta"></p></div>
          <pre tabindex="0" aria-label="Exact file contents"></pre>
        </section>
      </div>
      <p class="rp-export-status" role="status" aria-live="polite"></p>`;
    this.#form=this.querySelector("form");
    this.#rows=this.querySelector(".rp-export-fixtures div");
    this.#preview=this.#form.querySelector("[type=submit]");
    this.#download=this.#form.querySelector("[data-download]");
    this.#output=this.querySelector("pre");
    this.#meta=this.querySelector(".rp-export-meta");
    this.#ticket=this.querySelector(".rp-export-slip");
    this.#status=this.querySelector("[role=status]");
    this.#form.addEventListener("change",()=>this.#invalidate("Options changed. Print a fresh preview."));
    this.#form.addEventListener("submit",event=>{event.preventDefault();this.#print();});
    this.#form.addEventListener("reset",event=>queueMicrotask(()=>{
      if(!event.defaultPrevented)this.#invalidate("Export settings reset.");
    }));
    this.#download.addEventListener("click",()=>this.#save());
    this.#build();
  }

  configure(records,defaultIds=[]){
    if(!Array.isArray(records)||!Array.isArray(defaultIds))throw new TypeError("Provide fixture records and default IDs as arrays.");
    const seen=new Set();
    const next=records.map(record=>{
      if(!record||["id","date","home","away"].some(key=>typeof record[key]!=="string"||!record[key].trim())||seen.has(record.id)||!score(record.homeScore)||!score(record.awayScore)||(record.notes!==undefined&&typeof record.notes!=="string"))throw new TypeError("Each fixture needs a unique ID, date, team names and valid scores.");
      seen.add(record.id);
      return Object.fromEntries([...fields,"notes"].map(key=>[key,record[key]??""]));
    });
    if(defaultIds.some(id=>!seen.has(id)))throw new TypeError("A default fixture ID is unknown.");
    this.#records=next;
    this.#defaults=[...defaultIds];
    if(this.#form)this.#build();
  }

  get preview(){
    return this.#snapshot ? {...this.#snapshot} : null;
  }

  #build(){
    const doc=this.ownerDocument;
    const selections=this.#records.map(record=>{
      const label=doc.createElement("label");
      const input=doc.createElement("input");
      input.type="checkbox";
      input.name="fixture";
      input.value=record.id;
      input.defaultChecked=this.#defaults.includes(record.id);
      const text=doc.createElement("span");
      const id=doc.createElement("strong");
      id.textContent=record.id;
      const names=doc.createElement("span");
      names.textContent=record.home+" vs "+record.away;
      text.append(id,names);
      label.append(input,text);
      return label;
    });
    this.#rows.replaceChildren(...selections);
    this.#form.reset();
    this.#invalidate("");
  }

  #settings(){
    const data=new FormData(this.#form);
    const selected=new Set(data.getAll("fixture"));
    return {
      records:this.#records.filter(r=>selected.has(r.id)),
      format:this.#form.querySelector('input[type="radio"]:checked')?.value||"csv",
      includeNotes:data.has("notes")
    };
  }

  #invalidate(status){
    this.#snapshot=null;
    this.#motion?.cancel();
    this.#ticket.dataset.printed="false";
    this.#meta.textContent="NOT PRINTED";
    this.#output.textContent="Print a preview to see the file.";
    this.#download.disabled=true;
    this.#preview.disabled=!this.#settings().records.length;
    this.#status.textContent=status;
  }

  #print(){
    const {records,format,includeNotes}=this.#settings();
    if(!records.length)return;
    const text=serializeFixtures(records,format,includeNotes);
    const filename="rally-fixture-ticket."+format;
    this.#snapshot={filename,text,format,count:records.length,includeNotes};
    this.#output.textContent=text;
    this.#meta.textContent=filename;
    this.#ticket.dataset.printed="true";
    this.#download.disabled=false;
    this.#motion?.cancel();
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
      this.#motion=this.#ticket.animate([{transform:"translateY(-12px)",opacity:.58},{transform:"none",opacity:1}],{duration:230,easing:"cubic-bezier(.2,.75,.34,1)"});
    }
    this.#status.textContent="Preview ready: "+records.length+(records.length===1?" fixture.":" fixtures.");
  }

  #save(){
    if(!this.#snapshot)return;
    const {filename,text,format}=this.#snapshot;
    const url=URL.createObjectURL(new Blob([text],{type:mime[format]}));
    const anchor=this.ownerDocument.createElement("a");
    anchor.href=url;
    anchor.download=filename;
    anchor.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    this.#status.textContent="Download requested: "+filename;
  }
}
if(!customElements.get("rally-export-ticket"))customElements.define("rally-export-ticket",RallyExportTicket);
