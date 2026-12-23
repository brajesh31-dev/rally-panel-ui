const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),http=require('node:http');
const {spawnSync}=require('node:child_process');
const {basename,extname,join}=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const sourceOnly=process.argv.includes('--source-only'),pack=process.argv.includes('--pack');
(async()=>{
 if(sourceOnly&&pack)throw Error('Source-only checks cannot verify --pack.');
 if(!sourceOnly)assert.equal(fs.readFileSync(join(__dirname,'calendar-sideline.webp')).toString('ascii',8,12),'WEBP');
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
   const context=await browser.newContext({viewport:{width,height:820},hasTouch:width<500,isMobile:width<500,timezoneId:'America/Los_Angeles',reducedMotion:width===320?'reduce':'no-preference'});
   const page=await context.newPage(),errors=[],requests=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
   await page.addInitScript(()=>{
    window.pageTurns=[];
    const original=Element.prototype.animate;
    Element.prototype.animate=function(keyframes,...args){
     if(this.classList.contains('matchcal-leaf'))window.pageTurns.push(keyframes[0].transform);
     return original.call(this,keyframes,...args);
    };
   });
   await page.goto(url);
   await page.evaluate(()=>customElements.whenDefined('rally-match-calendar'));
   const host=page.locator('rally-match-calendar'),month=page.locator('[data-month]');
   const date=iso=>host.locator(`button[data-iso="${iso}"]`);
   const prev=page.getByRole('button',{name:'Previous month'}),next=page.getByRole('button',{name:'Next month'}),reset=page.getByRole('button',{name:'Reset date'});
   const picked=()=>host.locator('form').evaluate(f=>new FormData(f).get('matchDate'));
   const active=()=>page.evaluate(()=>document.activeElement?.dataset.iso);
   const press=async button=>width<500?button.tap():button.press('Enter');
   assert.equal(await month.textContent(),'April 2027');
   assert.equal(await prev.getAttribute('aria-disabled'),'true');
   assert.equal(await picked(),'');
   assert.equal(await host.locator('tbody button').count(),30);
   assert.equal(await host.locator('tbody button[tabindex="0"]').count(),1);
   await host.evaluate(el=>{el.events=[];el.addEventListener('rally-match-date',event=>el.events.push(event.detail));});
   await page.keyboard.press('Tab');
   assert(await prev.evaluate(e=>e===document.activeElement));
   await page.keyboard.press('Tab');assert(await next.evaluate(e=>e===document.activeElement));
   await page.keyboard.press('Tab');assert.equal(await active(),'2027-04-01');
   await page.keyboard.press('ArrowLeft');assert.equal(await active(),'2027-04-01');
   await page.keyboard.press('ArrowRight');assert.equal(await active(),'2027-04-02');
   await page.keyboard.press('ArrowDown');assert.equal(await active(),'2027-04-09');
   await page.keyboard.press('Home');assert.equal(await active(),'2027-04-05');
   await page.keyboard.press('End');assert.equal(await active(),'2027-04-11');
   assert.equal(await date('2027-04-11').getAttribute('aria-disabled'),'true');
   await page.keyboard.press('Enter');assert.equal(await picked(),'');
   await page.keyboard.press('ArrowRight');assert.equal(await active(),'2027-04-12');
   await page.keyboard.press('Space');assert.equal(await picked(),'');
   await page.keyboard.press('ArrowRight');assert.equal(await active(),'2027-04-13');
   await page.keyboard.press('Enter');assert.equal(await picked(),'2027-04-13');
   assert.equal(await host.evaluate(e=>e.value),'2027-04-13');
   assert.equal(await date('2027-04-13').locator('..').getAttribute('aria-selected'),'true');
   await date('2027-04-30').focus();
   await page.keyboard.press('ArrowRight');assert.equal(await month.textContent(),'May 2027');assert.equal(await active(),'2027-05-01');
   await page.keyboard.press('PageUp');assert.equal(await active(),'2027-04-01');
   assert.equal(await picked(),'2027-04-13');
   const turns=await page.evaluate(()=>window.pageTurns);
   if(width===320)assert.deepEqual(turns,[]);
   else {assert.match(turns[0],/rotateY\(13deg\)/);assert.match(turns[1],/rotateY\(-13deg\)/);}
   await press(next);assert.equal(await month.textContent(),'May 2027');
   assert.equal(await host.locator('tbody button').count(),31);
   await date('2027-05-31').focus();await page.keyboard.press('PageDown');
   assert.equal(await month.textContent(),'June 2027');assert.equal(await active(),'2027-06-30');
   assert.equal(await next.getAttribute('aria-disabled'),'true');
   await page.keyboard.press('ArrowRight');assert.equal(await active(),'2027-06-30');
   await press(date('2027-06-30'));assert.equal(await picked(),'2027-06-30');
   assert.deepEqual(await host.evaluate(e=>e.events),[{date:'2027-04-13'},{date:'2027-06-30'}]);
   if(!sourceOnly&&width===930&&process.env.MATCHCAL_SCREENSHOT)await page.screenshot({path:process.env.MATCHCAL_SCREENSHOT,fullPage:true});
   if(!sourceOnly&&width===390&&process.env.MATCHCAL_MOBILE_SCREENSHOT)await page.screenshot({path:process.env.MATCHCAL_MOBILE_SCREENSHOT,fullPage:true});
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.evaluate(()=>window.pageTurns=[]);
   await press(reset);await page.waitForFunction(()=>document.querySelector('[data-month]').textContent==='April 2027');
   assert.equal(await picked(),'');assert.equal(await host.locator('td[aria-selected=true]').count(),0);
   assert.equal(await page.evaluate(()=>window.pageTurns.length),0);
   if(!sourceOnly)assert(await page.locator('img').evaluate(async e=>{await e.decode();return e.naturalWidth===1024&&e.naturalHeight===1536;}));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert(requests.every(u=>[url,url+'match-calendar.js',url+'match-calendar.css',url+'calendar-sideline.webp',url+'favicon.ico'].includes(u)));
   assert.deepEqual(errors,[]);
   await context.close();
  }
  console.log('Match Calendar passed: actual date/blackout grids, month bounds and month-length clamp, keyboard/touch, exact ISO FormData/event, reset, reverse visual direction and reduced motion at 930/390/320'+(sourceOnly?' (source only; original artwork not verified).':'.'));
 }finally{await browser?.close();server.close();}
 if(pack){
  const root=__dirname,temp=fs.mkdtempSync(join(os.tmpdir(),'rally-matchcal-'));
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
   for(const file of ['index.html','match-calendar.js','match-calendar.css','calendar-sideline.webp','README.md','LICENSE','NOTICE.md'])assert.deepEqual(fs.readFileSync(join(root,file)),fs.readFileSync(join(temp,'node_modules',config.name,file)));
   console.log(config.name+' clean offline npm pack/install passed');
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
