const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');
const {spawnSync}=require('node:child_process');
const pkg=require('./package.json');
const runtime=['index.html','replay-compare.js','replay-compare.css','set-shot-sprite.webp'];

async function verify(page,base,width,art=true){
 const errors=[];const capture=e=>errors.push(e.message);page.on('pageerror',capture);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto(base+'/replay-compare/index.html');
 await page.evaluate(async()=>{await import('./replay-compare.js');});
 const host=page.locator('[data-replay-compare]'),slider=host.getByRole('slider',{name:'Left image reveal'});
 const view=host.locator('[data-view]'),left=host.locator('[data-left-caption]'),right=host.locator('[data-right-caption]');
 const swap=host.getByRole('button',{name:'Swap sides'}),reset=host.getByRole('button',{name:'Reset comparison'});
 const position=()=>view.evaluate(e=>{
  const rect=e.getBoundingClientRect(),line=e.querySelector('[data-divider]').getBoundingClientRect();
  return (line.x+line.width/2-rect.x)/rect.width;
 });
 const simple=async()=>Number(await slider.inputValue());
 async function expectPosition(reveal){
  assert.equal(await slider.inputValue(),String(reveal));
  assert.equal(await host.locator('form').evaluate(f=>new FormData(f).get('reveal')),String(reveal));
  assert(Math.abs(await position()-reveal/100)<.009);
 }
 async function reversed(){
  return view.evaluate(e=>['.rp-left','.rp-right'].map(selector=>
   new DOMMatrixReadOnly(getComputedStyle(e.querySelector(selector+' img')).transform).m41));
 }
 assert.equal(await left.textContent(),'Gather · 50%');
 assert.equal(await right.textContent(),'Release · 50%');
 await expectPosition(50);
 await host.evaluate(e=>{e.events=[];e.addEventListener('rally-replay-change',v=>e.events.push(v.detail));});
 await page.keyboard.press('Tab');assert.equal(await slider.evaluate(e=>e===document.activeElement),true);
 await slider.press('Home');await expectPosition(0);
 assert.equal(await slider.getAttribute('aria-valuetext'),'Left Gather: 0%. Right Release: 100%.');
 await slider.press('End');await expectPosition(100);
 await slider.press('ArrowLeft');await expectPosition(99);
 const [startLeft,startRight]=await reversed();assert.equal(startLeft,0);assert(startRight<0);
 if(width<500)await swap.tap();else {await swap.focus();await swap.press('Space');}
 await expectPosition(99);
 assert.equal(await left.textContent(),'Release · 99%');assert.equal(await right.textContent(),'Gather · 1%');
 assert.equal(await view.getAttribute('data-left'),'release');
 const [swappedLeft,swappedRight]=await reversed();assert(swappedLeft<0);assert.equal(swappedRight,0);
 assert.match(await host.getByRole('status').textContent(),/Left Release: 99%/);
 const records=await host.evaluate(e=>e.events.map(x=>[x.action,x.reveal,x.left,x.right]));
 assert.deepEqual(records,[['reveal',0,'gather','release'],['reveal',100,'gather','release'],['reveal',99,'gather','release'],['swap',99,'release','gather']]);
 if(width<500)await reset.tap();else {await reset.focus();await reset.press('Enter');}
 await page.waitForFunction(()=>document.querySelector('[data-view]').dataset.left==='gather');
 await expectPosition(50);
 assert.equal(await slider.evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
 const r=await slider.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
 const moveAcross=async(from,to)=>{
  if(width<500){
   const c=await page.context().newCDPSession(page);
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:from,y}]});
   await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:to,y}]});
   await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await c.detach();
  }else{
   await page.mouse.move(from,y);await page.mouse.down();await page.mouse.move(to,y,{steps:5});await page.mouse.up();
  }
 };
 await moveAcross(x,r.x+r.width*.79);
 const high=await simple();assert(high>65);await expectPosition(high);
 await moveAcross(r.x+r.width*.79,r.x+r.width*.25);
 const low=await simple();assert(low<40);await expectPosition(low);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.equal(await view.evaluate(e=>Math.abs(e.offsetWidth/e.offsetHeight-4/3)<.02),true);
 if(art)assert.deepEqual(await view.locator('img').evaluateAll(async images=>{
  await Promise.all(images.map(e=>e.decode()));
  return images.map(e=>[e.naturalWidth,e.naturalHeight]);
 }),[[1600,600],[1600,600]]);
 assert.deepEqual(errors,[]);page.off('pageerror',capture);
}
module.exports=verify;
async function run(){
 const partial=process.argv.includes('--source-only');
 if(!partial){
  const file=path.join(__dirname,'set-shot-sprite.webp');
  assert(fs.existsSync(file),'Original set-shot-sprite.webp is required for full verification.');
  const data=fs.readFileSync(file);
  assert.equal(data.toString('ascii',0,4),'RIFF');
  assert.equal(data.toString('ascii',8,12),'WEBP');
  assert(data.length<=850*1024,'WebP exceeds 850 KiB');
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
   console.log('Replay Compare',width,partial?'source-only checks passed':'passed');
   const directory=process.argv.find(arg=>arg.startsWith('--shots='));
   if(directory){
    await page.reload();
    if(!partial)await page.locator('.rp-tile img').evaluateAll(images=>Promise.all(images.map(e=>e.decode())));
    await page.screenshot({path:path.join(directory.slice(8),`rally-replay-compare-${width}.png`),animations:'disabled',fullPage:true});
   }
   await context.close();
  }
 }finally{await browser.close();server.close();}
 if(process.argv.includes('--pack')&&!partial){
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'rally-replay-pack-'));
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
   console.log('Replay Compare offline install and byte verification passed');
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
 }
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
