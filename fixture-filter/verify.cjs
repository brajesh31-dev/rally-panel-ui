const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),http=require('node:http');
const {spawnSync}=require('node:child_process');
const {basename,extname,join}=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const sourceOnly=process.argv.includes('--source-only'),pack=process.argv.includes('--pack');
(async()=>{
 if(sourceOnly&&pack)throw Error('Source-only checks cannot verify --pack.');
 if(!sourceOnly)assert.equal(fs.readFileSync(join(__dirname,'fixture-triptych.webp')).toString('ascii',8,12),'WEBP');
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
    window.reordered=[];
    const animate=Element.prototype.animate;
    Element.prototype.animate=function(keyframes,...options){
      if(this.dataset?.fixture)window.reordered.push({id:this.dataset.fixture,from:keyframes[0].transform,to:keyframes[1].transform});
      return animate.call(this,keyframes,...options);
    };
   });
   await page.goto(url);
   await page.evaluate(()=>customElements.whenDefined('rally-fixture-filter'));
   const host=page.locator('rally-fixture-filter'),sport=page.getByLabel('Sport'),query=page.getByLabel('Team or court'),order=page.getByLabel('Order');
   const reset=page.getByRole('button',{name:'Reset filters'}),status=page.getByRole('status');
   const defaults=['harbor-tennis','north-volley','east-futsal','cedar-tennis','arc-volley','west-futsal'];
   const shown=()=>host.locator('ol li:not([hidden])').evaluateAll(e=>e.map(n=>n.dataset.fixture));
   assert.deepEqual(await shown(),defaults);
   assert.equal(await status.textContent(),'6 of 6 fixtures.');
   await host.evaluate(e=>{e.events=[];e.addEventListener('rally-fixtures',event=>e.events.push(event.detail));});
   await page.keyboard.press('Tab');assert(await sport.evaluate(e=>e===document.activeElement));
   await sport.press('ArrowDown');assert.equal(await sport.inputValue(),'tennis');
   assert.deepEqual(await shown(),['harbor-tennis','cedar-tennis']);
   await query.fill('court 2');assert.deepEqual(await shown(),['harbor-tennis']);
   assert.equal(await status.textContent(),'1 of 6 fixtures.');
   await query.fill('elm');assert.deepEqual(await shown(),[]);
   assert(await host.locator('[data-empty]').isVisible());
   await query.fill('');await sport.selectOption('all');
   assert.deepEqual(await shown(),defaults);
   await page.waitForFunction(()=>document.querySelector('.fixture-cards').getAnimations({subtree:true}).length===0);
   await page.evaluate(()=>window.reordered=[]);
   await order.focus();await order.press('ArrowDown');assert.equal(await order.inputValue(),'late');
   assert.deepEqual(await shown(),[...defaults].reverse());
   assert.equal(await order.evaluate(e=>e===document.activeElement),true);
   const firstUp=await page.evaluate(()=>window.reordered.find(e=>e.id==='harbor-tennis'));
   if(width!==320){assert(firstUp);assert.match(firstUp.from,/,-?\s*-\d+[\d.]*px\)/);}
   else assert.equal(firstUp,undefined);
   await page.waitForFunction(()=>document.querySelector('.fixture-cards').getAnimations({subtree:true}).length===0);
   await page.evaluate(()=>window.reordered=[]);
   await order.selectOption('early');
   assert.deepEqual(await shown(),defaults);
   const reverse=await page.evaluate(()=>window.reordered.find(e=>e.id==='harbor-tennis'));
   if(width!==320){assert(reverse);assert.match(reverse.from,/,\s*[1-9]\d*(?:\.\d+)?px\)/);}
   else assert.equal(reverse,undefined);
   await order.selectOption('name');
   assert.deepEqual(await shown(),['arc-volley','cedar-tennis','east-futsal','harbor-tennis','north-volley','west-futsal']);
   assert.deepEqual(await host.locator('form').evaluate(f=>Object.fromEntries(new FormData(f))),{sport:'all',query:'',order:'name'});
   assert.deepEqual(await host.evaluate(e=>e.events.at(-1)),{sport:'all',query:'',order:'name',visible:['arc-volley','cedar-tennis','east-futsal','harbor-tennis','north-volley','west-futsal'],reason:'sort'});
   if(width<500)await reset.tap();else await reset.press('Enter');
   await page.waitForFunction(()=>document.activeElement?.id==='fixture-query');
   assert.deepEqual(await shown(),defaults);
   assert.deepEqual(await host.evaluate(e=>e.visibleFixtures),defaults);
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.evaluate(()=>window.reordered=[]);
   await order.selectOption('late');
   assert.equal(await page.evaluate(()=>window.reordered.length),0);
   if(!sourceOnly){
    assert(await page.locator('.fixture-preload').evaluate(async e=>{await e.decode();return e.naturalWidth===1536&&e.naturalHeight===1024;}));
    for(const [id,pos] of [['harbor-tennis','0% 50%'],['north-volley','50% 49%'],['east-futsal','100% 49%']]){
     assert.equal(await host.locator(`[data-fixture="${id}"] .fixture-art`).evaluate(e=>getComputedStyle(e).backgroundPosition),pos);
    }
   }
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert(requests.every(u=>[url,url+'fixture-filter.js',url+'fixture-filter.css',url+'fixture-triptych.webp',url+'favicon.ico'].includes(u)));
   assert.deepEqual(errors,[]);
   if(!sourceOnly&&width===930&&process.env.FIXTURE_SCREENSHOT)await page.screenshot({path:process.env.FIXTURE_SCREENSHOT,fullPage:true});
   if(!sourceOnly&&width===390&&process.env.FIXTURE_MOBILE_SCREENSHOT)await page.screenshot({path:process.env.FIXTURE_MOBILE_SCREENSHOT,fullPage:true});
   await context.close();
  }
  console.log('Fixture Filter passed: real DOM filtering/order, reverse direction movement, no-results/reset, exact state/events, keyboard/touch, reduced motion and responsive 930/390/320'+(sourceOnly?' (source only; original artwork not verified).':'.'));
 }finally{await browser?.close();server.close();}
 if(pack){
  const root=__dirname,temp=fs.mkdtempSync(join(os.tmpdir(),'rally-fixtures-'));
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
   for(const file of ['index.html','fixture-filter.js','fixture-filter.css','fixture-triptych.webp','README.md','LICENSE','NOTICE.md'])assert.deepEqual(fs.readFileSync(join(root,file)),fs.readFileSync(join(temp,'node_modules',config.name,file)));
   console.log(config.name+' clean offline npm pack/install passed');
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
