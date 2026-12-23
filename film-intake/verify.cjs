const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');
const {spawnSync}=require('node:child_process');
const pkg=require('./package.json');
const runtime=['index.html','film-intake.js','film-intake.css','film-caddy.webp'];

async function verify(page,base,width,art=true){
 const errors=[];const capture=e=>errors.push(e.message);page.on('pageerror',capture);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto(base+'/film-intake/index.html');
 await page.evaluate(()=>customElements.whenDefined('rally-film-intake'));
 const host=page.locator('rally-film-intake'),picker=host.getByLabel('Browse match files');
 const drop=host.locator('.fi-drop'),state=host.getByRole('status');
 const undo=host.getByRole('button',{name:'Undo remove'}),clear=host.getByRole('button',{name:'Clear attachments'});
 const remove=name=>host.getByRole('button',{name:'Remove '+name,exact:true});
 const list=()=>host.evaluate(e=>e.files.map(file=>file.name));
 const data=()=>host.evaluate(async e=>{
  const files=new FormData(e.form).getAll('attachments');
  return Promise.all(files.map(async f=>[f.name,f.type,f.size,(await f.text())]));
 });
 async function activate(control){
  if(width<500)await control.tap();
  else{await control.focus();await control.press('Enter');}
 }
 const file=(name,mimeType,text)=>({name,mimeType,buffer:Buffer.from(text)});
 assert.equal(await undo.isDisabled(),true);assert.equal(await clear.isDisabled(),true);
 assert.match(await state.textContent(),/^0\/8/);
 await host.evaluate(e=>{e.events=[];e.addEventListener('rally-film-intake',v=>e.events.push(v.detail));});
 const chooserReady=page.waitForEvent('filechooser');
 if(width<500)await picker.tap({position:{x:20,y:15}});else {await picker.focus();await picker.press('Enter');}
 const chooser=await chooserReady;
 await chooser.setFiles([file('court.mp4','video/mp4','FIRST'),file('notes.txt','text/plain','no'),file('empty.pdf','application/pdf','')]);
 assert.deepEqual(await list(),['court.mp4']);
 assert.match(await state.textContent(),/1 added, 2 rejected/);
 assert.match(await host.locator('.fi-errors').textContent(),/notes.txt.*Unsupported reported file type/);
 assert.match(await host.locator('.fi-errors').textContent(),/empty.pdf.*File is empty/);
 async function dropFiles(spec){
  const handle=await page.evaluateHandle(files=>{
   const transfer=new DataTransfer();
   for(const f of files){
    const bytes=typeof f.content==='number'?new Uint8Array(f.content):f.content;
    transfer.items.add(new File([bytes],f.name,{type:f.type}));
   }
   return transfer;
  },spec);
  await drop.dispatchEvent('dragover',{dataTransfer:handle});
  assert.equal(await drop.getAttribute('data-drag'),'ready');
  await drop.dispatchEvent('drop',{dataTransfer:handle});
  assert.equal(await drop.getAttribute('data-drag'),null);
  await handle.dispose();
 }
 await dropFiles([
  {name:'<proof&>.pdf',type:'application/pdf',content:'SECOND'},
  {name:'diagram.png',type:'image/png',content:'THIRD'},
  {name:'too-large.webm',type:'video/webm',content:15*1024*1024+1}
 ]);
 assert.deepEqual(await list(),['court.mp4','<proof&>.pdf','diagram.png']);
 assert.match(await host.locator('.fi-errors').textContent(),/too-large.webm.*exceeds 15 MiB/);
 assert.deepEqual(await data(),[['court.mp4','video/mp4',5,'FIRST'],['<proof&>.pdf','application/pdf',6,'SECOND'],['diagram.png','image/png',5,'THIRD']]);
 await activate(remove('<proof&>.pdf'));
 assert.deepEqual(await list(),['court.mp4','diagram.png']);
 assert.equal(await undo.evaluate(e=>e===document.activeElement),true);
 await picker.setInputFiles(file('after.webp','image/webp','FOURTH'));
 await activate(undo);
 assert.deepEqual(await list(),['court.mp4','<proof&>.pdf','diagram.png','after.webp']);
 assert.equal(await remove('<proof&>.pdf').evaluate(e=>e===document.activeElement),true);
 const extra=Array.from({length:5},(_,i)=>file('extra'+i+'.pdf','application/pdf','x'));
 await picker.setInputFiles(extra);
 assert.equal((await list()).length,8);
 assert.match(await host.locator('.fi-errors').textContent(),/extra4.pdf.*already holds 8/);
 assert.equal(await drop.evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await activate(clear);
 await page.waitForFunction(()=>document.querySelector('rally-film-intake').files.length===0);
 assert.deepEqual(await data(),[]);
 assert.equal(await undo.isDisabled(),true);
 assert.equal(await picker.evaluate(e=>e===document.activeElement),true);
 assert.deepEqual(await host.evaluate(e=>e.events),[
  {action:'browse',count:1},{action:'drop',count:3},{action:'remove',count:2},
  {action:'browse',count:3},{action:'undo',count:4},{action:'browse',count:8},{action:'clear',count:0}
 ]);
 if(art){
  const picture=page.locator('.fi-heading img');
  assert.deepEqual(await picture.evaluate(async e=>{await e.decode();return [e.naturalWidth,e.naturalHeight];}),[1080,450]);
 }
 assert.deepEqual(errors,[]);page.off('pageerror',capture);
}
module.exports=verify;
async function run(){
 const partial=process.argv.includes('--source-only');
 if(!partial){
  const file=path.join(__dirname,'film-caddy.webp');
  assert(fs.existsSync(file),'Original film-caddy.webp is required for full verification.');
  const data=fs.readFileSync(file);
  assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');
  assert(data.length<=650*1024,'WebP exceeds 650 KiB');
 }
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
 const executablePath=process.env.CHROMIUM_DIR||process.env.CHROMIUM_BIN;
 const browser=await chromium.launch({headless:true,executablePath,args:executablePath?['--no-sandbox','--disable-dev-shm-usage']:[]});
 const server=http.createServer((req,res)=>{
  const name=path.basename(new URL(req.url,'http://localhost').pathname);
  if(!runtime.includes(name)||!fs.existsSync(path.join(__dirname,name))){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':{'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp'}[path.extname(name)]});
  fs.createReadStream(path.join(__dirname,name)).pipe(res);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 try{
  for(const width of [930,390,320]){
   const context=await browser.newContext({viewport:{width,height:820},hasTouch:width<500,isMobile:width<500});
   const page=await context.newPage();
   await verify(page,base,width,!partial);
   console.log('Film Intake',width,partial?'source-only checks passed':'passed');
   const directory=process.argv.find(arg=>arg.startsWith('--shots='));
   if(directory){
    await page.getByLabel('Browse match files').setInputFiles([
     {name:'baseline.mp4',mimeType:'video/mp4',buffer:Buffer.from('fixture only')},
     {name:'chalkboard.pdf',mimeType:'application/pdf',buffer:Buffer.from('fixture only')},
     {name:'not-an-attachment.txt',mimeType:'text/plain',buffer:Buffer.from('fixture only')}
    ]);
    await page.screenshot({path:path.join(directory.slice(8),`rally-film-intake-${width}.png`),animations:'disabled',fullPage:true});
   }
   await context.close();
  }
 }finally{await browser.close();server.close();}
 if(process.argv.includes('--pack')&&!partial){
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'rally-film-pack-'));
  try{
   const runNpm=(args,cwd)=>{
    const r=spawnSync('npm',[...args,'--offline','--ignore-scripts','--cache',path.join(temp,'cache')],{cwd,encoding:'utf8'});
    if(r.error)throw r.error;
    assert.equal(r.status,0,r.stderr);
    return r.stdout.trim();
   };
   fs.writeFileSync(path.join(temp,'package.json'),'{"private":true}\n');
   const archive=runNpm(['pack','--pack-destination',temp,'--silent'],__dirname);
   runNpm(['install','--no-audit','--no-fund',path.join(temp,archive)],temp);
   for(const name of [...runtime,'README.md','LICENSE','NOTICE.md','verify.cjs']){
    assert.deepEqual(fs.readFileSync(path.join(temp,'node_modules',pkg.name,name)),fs.readFileSync(path.join(__dirname,name)));
   }
   console.log('Film Intake offline install and byte verification passed');
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
 }
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
