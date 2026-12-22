const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');
const {spawnSync}=require('node:child_process');
const pkg=require('./package.json');
const runtime=['index.html','serve-select.js','serve-select.css','serve-court.webp'];

async function verify(page,base,width,art=true){
 const errors=[];const capture=e=>errors.push(e.message);page.on('pageerror',capture);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto(base+'/serve-select/index.html');
 await page.evaluate(async()=>{await import('./serve-select.js');});
 const rs=page.locator('[data-serve-select]'),court=rs.locator('[data-court]'),marker=rs.locator('[data-marker]');
 const ad=page.getByRole('radio',{name:/Ad side/}),deuce=page.getByRole('radio',{name:/Deuce side/}),machine=page.getByRole('radio',{name:/Ball-machine lane/});
 const reset=page.getByRole('button',{name:'Reset position'});
 const value=()=>rs.locator('form').evaluate(form=>new FormData(form).get('serve-mode'));
 const x=()=>marker.evaluate(e=>{const p=e.parentElement.getBoundingClientRect(),r=e.getBoundingClientRect();return (r.x+r.width/2-p.x)/p.width;});
 await rs.evaluate(e=>{e.events=[];e.addEventListener('rally-serve-change',event=>e.events.push(event.detail));});
 assert(await ad.isChecked());assert(await machine.isDisabled());assert.equal(await machine.isChecked(),false);
 assert.equal(await value(),'ad');assert((await x())<.35);
 assert.equal(await marker.evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
 await ad.focus();await ad.press('ArrowRight');
 assert(await deuce.isChecked());assert.equal(await value(),'deuce');assert((await x())>.65);
 assert.equal(await court.getAttribute('data-serve'),'deuce');
 assert.match(await page.getByRole('status').textContent(),/right baseline/);
 await deuce.press('ArrowRight'); // Native arrow movement skips the disabled radio.
 assert(await ad.isChecked());assert.equal(await value(),'ad');assert((await x())<.35);
 const lane=page.locator('label').filter({has:deuce});
 if(width<500)await lane.tap();else await lane.click();
 assert.equal(await value(),'deuce');assert((await x())>.65);
 // Even an invalid programmatic input cannot make the marker claim the closed lane.
 await machine.evaluate(e=>{e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}));});
 assert.equal(await machine.isChecked(),false);assert.equal(await value(),'deuce');
 if(width<500)await reset.tap();else {await reset.focus();await reset.press('Enter');}
 await page.waitForFunction(()=>document.querySelector('[data-court]').dataset.serve==='ad');
 assert.equal(await value(),'ad');assert((await x())<.35);
 assert.deepEqual(await rs.evaluate(e=>e.events),[
  {action:'select',value:'deuce'},{action:'select',value:'ad'},{action:'select',value:'deuce'},{action:'reset',value:'ad'}
 ]);
 await page.emulateMedia({reducedMotion:'no-preference'});
 assert.notEqual(await marker.evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
 await lane.click();
 await page.waitForFunction(()=>{const e=document.querySelector('[data-marker]'),c=e.parentElement.getBoundingClientRect();return e.getBoundingClientRect().x>c.x+c.width*.61;});
 await reset.click();
 await page.waitForFunction(()=>{const e=document.querySelector('[data-marker]'),c=e.parentElement.getBoundingClientRect();return e.getBoundingClientRect().x<c.x+c.width*.37;});
 assert.equal(await value(),'ad');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 if(art)assert(await page.locator('.rs-head img').evaluate(async e=>{await e.decode();return e.naturalWidth>0;}));
 assert.deepEqual(errors,[]);page.off('pageerror',capture);
}
module.exports=verify;
async function run(){
 const partial=process.argv.includes('--source-only');
 if(!partial)assert(fs.existsSync(path.join(__dirname,'serve-court.webp')),'Original serve-court.webp is required for full verification.');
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
   console.log('Serve Select',width,partial?'source-only checks passed':'passed');
   await context.close();
  }
 }finally{await browser.close();server.close();}
 if(process.argv.includes('--pack')&&!partial){
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'rally-serve-pack-'));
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
   console.log('Serve Select offline install and byte verification passed');
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
 }
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
