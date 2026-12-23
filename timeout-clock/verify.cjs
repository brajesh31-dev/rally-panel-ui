const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),http=require('node:http');
const {spawnSync}=require('node:child_process');
const {basename,extname,join}=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const sourceOnly=process.argv.includes('--source-only'),pack=process.argv.includes('--pack');
(async()=>{
 if(sourceOnly&&pack)throw Error('Source-only checks cannot verify --pack.');
 if(!sourceOnly)assert.equal(fs.readFileSync(join(__dirname,'sideline-stopwatch.webp')).toString('ascii',8,12),'WEBP');
 const server=http.createServer((req,res)=>{
  const name=basename(new URL(req.url,'http://localhost').pathname)||'index.html';
  const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp'}[extname(name)];
  if(!mime){res.writeHead(404).end();return;}
  fs.readFile(join(__dirname,name),(err,data)=>{
   if(err)res.writeHead(404).end();else res.writeHead(200,{'Content-Type':mime}).end(data);
  });
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/';
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_DIR||undefined,args:process.env.CHROMIUM_DIR?['--no-sandbox']:[]});
  for(const width of [930,390,320]){
   const context=await browser.newContext({viewport:{width,height:820},hasTouch:width<500,isMobile:width<500,reducedMotion:width===320?'reduce':'no-preference'});
   const page=await context.newPage(),errors=[],requests=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
   await page.addInitScript(()=>{
    window.chimeFrequencies=[];
    if(!window.AudioContext)return;
    const create=AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator=function(){
     const node=create.call(this),start=node.start.bind(node);
     node.start=(...args)=>{window.chimeFrequencies.push(node.frequency.value);return start(...args);};
     return node;
    };
   });
   await page.clock.install({time:new Date('2027-04-05T12:00:00Z')});
   await page.clock.pauseAt(new Date('2027-04-05T12:00:10Z'));
   await page.goto(url);
   await page.evaluate(()=>customElements.whenDefined('rally-timeout-clock'));
   const host=page.locator('rally-timeout-clock'),duration=page.getByLabel('Duration in seconds'),button=host.locator('[data-toggle]'),reset=page.getByRole('button',{name:'Reset clock'});
   const read=()=>host.locator('[data-readout]').textContent();
   const ms=()=>host.evaluate(e=>e.remainingMs);
   const state=()=>host.evaluate(e=>e.state);
   const progress=()=>host.locator('progress').evaluate(e=>e.value);
   const press=async control=>width<500?control.tap():control.press('Enter');
   await host.evaluate(e=>{e.completions=[];e.addEventListener('rally-timeout-complete',ev=>e.completions.push(ev.detail));});
   assert.equal(await state(),'ready');assert.equal(await read(),'0:30');
   const chime=page.getByRole('checkbox',{name:'Play a completion chime'});
   assert(!(await chime.isChecked()));
   await page.keyboard.press('Tab');assert(await duration.evaluate(e=>e===document.activeElement));
   for(const invalid of ['0','4','121','10.5','']){
    await duration.fill(invalid);assert(await button.isDisabled());assert.equal(await read(),'–:––');
   }
   await duration.fill('120');assert.equal(await read(),'2:00');
   await duration.fill('5');
   await press(button);assert.equal(await state(),'running');assert(await duration.isDisabled());
   await page.clock.runFor(1500);
   assert.equal(await ms(),3500);assert.equal(await read(),'0:04');
   if(width===320)assert.equal(await progress(),1);
   else assert(Math.abs(await progress()-1.5)<.04);
   await press(button);assert.equal(await state(),'paused');
   const pausedProgress=await progress();
   await page.clock.fastForward(10000);
   assert.equal(await ms(),3500);assert.equal(await progress(),pausedProgress);
   await press(button);
   await page.clock.fastForward(1900); // single callback after a simulated background gap
   await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
   assert.equal(await ms(),1600);assert.equal(await read(),'0:02');
   await page.clock.fastForward(1600);
   await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
   assert.equal(await state(),'complete');assert.equal(await ms(),0);assert.equal(await read(),'0:00');
   assert.equal(await progress(),5);
   assert.deepEqual(await page.evaluate(()=>window.chimeFrequencies),[]);
   assert.deepEqual(await host.evaluate(e=>e.completions),[{durationSeconds:5}]);
   await page.clock.fastForward(30000);
   assert.deepEqual(await host.evaluate(e=>e.completions),[{durationSeconds:5}]);
   if(!sourceOnly&&width===930&&process.env.TIMEOUT_SCREENSHOT)await page.screenshot({path:process.env.TIMEOUT_SCREENSHOT,fullPage:true});
   if(!sourceOnly&&width===390&&process.env.TIMEOUT_MOBILE_SCREENSHOT)await page.screenshot({path:process.env.TIMEOUT_MOBILE_SCREENSHOT,fullPage:true});
   await press(button);await page.clock.runFor(1300);assert.equal(await ms(),3700);
   await press(reset);assert.equal(await state(),'ready');assert.equal(await ms(),5000);assert.equal(await read(),'0:05');
   assert.equal(await duration.inputValue(),'5');
   assert.equal(await host.locator('form').evaluate(form=>new FormData(form).get('duration')),'5');
   await page.emulateMedia({reducedMotion:'reduce'});
   await press(button);await page.clock.runFor(1600);assert.equal(await progress(),1);
   await press(reset);
   if(width<500)await chime.tap();else {await chime.focus();await chime.press('Space');}
   await page.getByText('Chime enabled.',{exact:true}).waitFor();
   await press(button);
   await page.clock.fastForward(5000);
   await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
   assert.deepEqual(await page.evaluate(()=>window.chimeFrequencies),[660,880]);
   assert.deepEqual(await host.evaluate(e=>e.completions),[{durationSeconds:5},{durationSeconds:5}]);
   if(!sourceOnly)assert(await page.locator('img').evaluate(async e=>{await e.decode();return e.naturalWidth===1024&&e.naturalHeight===1536;}));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert(requests.every(u=>[url,url+'timeout-clock.js',url+'timeout-clock.css',url+'sideline-stopwatch.webp',url+'favicon.ico'].includes(u)));
   assert.deepEqual(errors,[]);
   await context.close();
  }
  console.log('Timeout Clock passed: 5–120 bound, exact monotonic/delayed callback times, pause/resume/reset/completion once, opt-in audio off by default, focus and touch and reduced motion at 930/390/320'+(sourceOnly?' (source only; original artwork not verified).':'.'));
 }finally{await browser?.close();server.close();}
 if(pack){
  const root=__dirname,temp=fs.mkdtempSync(join(os.tmpdir(),'rally-timeout-'));
  const config=JSON.parse(fs.readFileSync(join(root,'package.json'),'utf8'));
  const npm=(cwd,...args)=>{
   const result=spawnSync('npm',[...args,'--offline','--ignore-scripts','--cache',join(temp,'cache')],{cwd,encoding:'utf8'});
   assert.equal(result.status,0,result.stderr);
   return result.stdout.trim();
  };
  try{
   const archive=npm(root,'pack','--silent','--pack-destination',temp);
   fs.writeFileSync(join(temp,'package.json'),'{"private":true}');
   npm(temp,'install','--no-audit','--no-fund',join(temp,archive));
   for(const file of ['index.html','timeout-clock.js','timeout-clock.css','sideline-stopwatch.webp','README.md','LICENSE','NOTICE.md'])assert.deepEqual(fs.readFileSync(join(root,file)),fs.readFileSync(join(temp,'node_modules',config.name,file)));
   console.log(config.name+' clean offline npm pack/install passed');
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
