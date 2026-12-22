const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');
const {spawnSync}=require('node:child_process');
const pkg=require('./package.json');
const runtime=['index.html','kit-contrast.js','kit-contrast.css','kit-number-proof.webp'];

async function verify(page,base,width,art=true){
 const errors=[];const capture=e=>errors.push(e.message);page.on('pageerror',capture);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto(base+'/kit-contrast/index.html');
 await page.evaluate(async()=>{await import('./kit-contrast.js');});
 const host=page.locator('[data-kit-contrast]'),form=host.locator('form');
 const jersey=host.locator('[data-jersey]'),sample=jersey.locator('[data-number]');
 const fg=host.getByLabel(/^Number ink/),bg=host.getByLabel(/^Jersey fabric/);
 const swap=host.getByRole('button',{name:'Swap colors'}),reset=host.getByRole('button',{name:'Reset colors'});
 const ratio=host.locator('[data-ratio]'),normal=host.locator('[data-normal]'),large=host.locator('[data-large]');
 const values=()=>form.evaluate(f=>Object.fromEntries(new FormData(f).entries()));
 const style=()=>sample.evaluate(e=>({ink:getComputedStyle(e).color,fabric:getComputedStyle(e.parentElement).backgroundColor}));
 const expected={ink:'#ffffff',fabric:'#1d55d7'};
 await host.evaluate(e=>{e.events=[];e.addEventListener('rally-contrast-change',v=>e.events.push(v.detail));});
 assert.deepEqual(await values(),expected);
 assert.deepEqual(await style(),{ink:'rgb(255, 255, 255)',fabric:'rgb(29, 85, 215)'});
 await page.keyboard.press('Tab');
 assert.equal(await fg.evaluate(e=>e===document.activeElement),true);
 await page.keyboard.press('Tab');assert.equal(await bg.evaluate(e=>e===document.activeElement),true);
 await bg.fill('#ffffff');await fg.fill('#777777');
 assert.deepEqual(await values(),{ink:'#777777',fabric:'#ffffff'});
 assert.deepEqual(await style(),{ink:'rgb(119, 119, 119)',fabric:'rgb(255, 255, 255)'});
 assert(Math.abs(Number(await ratio.getAttribute('data-ratio'))-4.478089453577214)<1e-10);
 assert.equal(await ratio.textContent(),'4.48 : 1');
 assert.equal(await normal.textContent(),'Fail');assert.equal(await large.textContent(),'Pass');
 async function activate(locator){
  if(width<500)await locator.tap();else{await locator.focus();await locator.press('Enter');}
 }
 await activate(swap);
 assert.deepEqual(await values(),{ink:'#ffffff',fabric:'#777777'});
 assert.deepEqual(await style(),{ink:'rgb(255, 255, 255)',fabric:'rgb(119, 119, 119)'});
 assert.equal(await ratio.textContent(),'4.48 : 1');
 assert.equal(await jersey.evaluate(e=>e.getAnimations().length),0);
 await bg.fill('#ffffff');
 assert.equal(await ratio.textContent(),'1.00 : 1');assert.equal(await large.textContent(),'Fail');
 await fg.fill('#000000');
 assert.equal(await ratio.textContent(),'21.00 : 1');
 assert.equal(await normal.textContent(),'Pass');assert.equal(await large.textContent(),'Pass');
 await activate(reset);
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('[data-jersey]')).backgroundColor==='rgb(29, 85, 215)');
 assert.deepEqual(await values(),expected);
 const observed=await host.evaluate(e=>e.events.map(x=>[x.action,x.ink,x.fabric]));
 assert.deepEqual(observed,[
  ['color','#ffffff','#ffffff'],['color','#777777','#ffffff'],['swap','#ffffff','#777777'],
  ['color','#ffffff','#ffffff'],['color','#000000','#ffffff'],['reset','#ffffff','#1d55d7']
 ]);
 assert.match(await host.getByRole('status').textContent(),/Normal text AA passes/);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.evaluate(()=>document.querySelector('[data-swap]').click());
 assert.equal(await jersey.evaluate(e=>e.getAnimations().length),1);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.waitForFunction(()=>document.querySelector('[data-jersey]').getAnimations().length===0);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 if(art){
  const image=page.locator('.kc-heading img');
  assert.deepEqual(await image.evaluate(async e=>{await e.decode();return [e.naturalWidth,e.naturalHeight];}),[1080,450]);
 }
 assert.deepEqual(errors,[]);page.off('pageerror',capture);
}
module.exports=verify;
async function run(){
 const partial=process.argv.includes('--source-only');
 if(!partial){
  const file=path.join(__dirname,'kit-number-proof.webp');
  assert(fs.existsSync(file),'Original kit-number-proof.webp is required for full verification.');
  const data=fs.readFileSync(file);
  assert.equal(data.toString('ascii',0,4),'RIFF');
  assert.equal(data.toString('ascii',8,12),'WEBP');
  assert(data.length<=650*1024,'WebP exceeds 650 KiB');
 }
 const {contrastRatio,relativeLuminance}=await import('./kit-contrast.js');
 assert.equal(contrastRatio('#000000','#ffffff'),21);
 assert.equal(contrastRatio('#000000','#000000'),1);
 assert.equal(relativeLuminance('#ff0000'),.2126);
 assert.equal(relativeLuminance('#00ff00'),.7152);
 assert.equal(relativeLuminance('#0000ff'),.0722);
 assert(Math.abs(contrastRatio('#777777','#ffffff')-4.478089453577214)<1e-10);
 assert(contrastRatio('#777777','#ffffff')<4.5);
 assert.throws(()=>contrastRatio('#ff00','#000000'),TypeError);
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
   console.log('Kit Contrast',width,partial?'source-only checks passed':'passed');
   await context.close();
  }
 }finally{await browser.close();server.close();}
 if(process.argv.includes('--pack')&&!partial){
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'rally-kit-pack-'));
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
   console.log('Kit Contrast offline install and byte verification passed');
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
 }
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
