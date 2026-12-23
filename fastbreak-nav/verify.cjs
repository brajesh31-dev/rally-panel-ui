const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const behaviorOnly=process.argv.includes('--behavior-only');
(async()=>{
 const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
 const server=http.createServer(async(req,res)=>{
   const name=new URL(req.url,'http://127.0.0.1').pathname.slice(1)||'index.html';
   if(!/^[a-z0-9.-]+$/i.test(name)){res.writeHead(404).end();return;}
   try{const data=await fs.readFile(path.join(__dirname,name));res.writeHead(200,{'Content-Type':types[path.extname(name)]});res.end(data);}catch{res.writeHead(404).end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
   browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_DIR||undefined,args:process.env.CHROMIUM_DIR?['--no-sandbox','--disable-dev-shm-usage']:[]});
   for(const width of [930,390,320])for(const reducedMotion of ['no-preference','reduce']){
     const ctx=await browser.newContext({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500,reducedMotion});
     const page=await ctx.newPage(),errors=[];
     page.on('pageerror',error=>errors.push(error.message));
     await page.goto('http://127.0.0.1:'+server.address().port);
     await page.evaluate(()=>customElements.whenDefined('rally-fastbreak-nav'));
     const root=page.locator('rally-fastbreak-nav'),fold=root.locator('[data-fold]'),toggle=root.locator('[data-toggle]'),link=name=>root.getByRole('link',{name:new RegExp(name)});
     const way=async (name,id)=>{
       await page.waitForFunction(hash=>location.hash===hash,'#'+id);
       const active=root.locator('a[aria-current=location]');
       assert.equal(await active.count(),1);
       assert.match(await active.textContent(),new RegExp(name));
     };
     const closed=async()=>{
       assert.equal(await toggle.getAttribute('aria-expanded'),'false');
       assert.equal(await fold.evaluate(el=>el.inert),true);
       assert.equal(await fold.getAttribute('aria-hidden'),'true');
     };
     await root.evaluate(el=>{
       el.events=[];
       for(const type of ['rally-nav-fold','rally-nav-visit'])el.addEventListener(type,e=>el.events.push(e.detail));
     });
     assert.match(await root.locator('a[aria-current=location]').textContent(),/Court/);
     if(width<500){
       await closed();assert.equal(await link('Schedule').count(),0);
       await toggle.tap();assert.equal(await toggle.getAttribute('aria-expanded'),'true');
       assert.equal(await fold.evaluate(el=>el.inert),false);
       await link('Schedule').focus();await page.keyboard.press('Escape');
       await closed();assert.equal(await toggle.evaluate(el=>document.activeElement===el),true);
       await toggle.press('Space');assert.equal(await toggle.getAttribute('aria-expanded'),'true');
       await page.locator('h1').click();
       await closed();
       await toggle.tap();
       if(reducedMotion==='reduce')assert.equal(await fold.evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
       await link('Schedule').tap();
       await closed();
     }else{
       assert(!(await toggle.isVisible()));assert.equal(await fold.evaluate(el=>el.inert),false);
       await link('Schedule').press('Enter');
     }
     await way('Schedule','schedule');
     assert.equal(await page.locator('#schedule').evaluate(el=>document.activeElement===el),true);
     await page.waitForFunction(()=>Math.abs(document.querySelector('#schedule').getBoundingClientRect().top)<innerHeight);
     await page.evaluate(()=>history.back());
     await page.waitForFunction(()=>!location.hash);
     assert.match(await root.locator('a[aria-current=location]').textContent(),/Court/);
     await page.evaluate(()=>history.forward());await way('Schedule','schedule');
     await page.evaluate(()=>location.hash='entry');await way('Entry','entry');
     if(width<500){
       await toggle.tap();await link('Tickets').focus();
       await page.setViewportSize({width:930,height:850});
       await page.waitForFunction(()=>!document.querySelector('[data-fold]').inert&&!document.querySelector('rally-fastbreak-nav').hasAttribute('data-open'));
       assert.equal(await link('Tickets').evaluate(el=>document.activeElement===el),true);
       await page.setViewportSize({width,height:850});
       await page.waitForFunction(()=>document.querySelector('[data-fold]').inert);
       await closed();
       assert.equal(await toggle.evaluate(el=>document.activeElement===el),true);
     }
     assert.equal(await root.evaluate(el=>el.events.filter(e=>e.hash).length),1);
     assert.deepEqual(await root.evaluate(el=>el.events.find(e=>e.hash)),{hash:'#schedule',id:'schedule'});
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
     if(!behaviorOnly)assert.equal(await page.locator('img').evaluate(async el=>{await el.decode();return el.naturalWidth}),1440);
     assert.deepEqual(errors,[]);
     if(!behaviorOnly&&width===930&&reducedMotion==='no-preference'&&process.env.FASTBREAK_SCREENSHOT)await page.screenshot({path:process.env.FASTBREAK_SCREENSHOT,fullPage:true});
     await ctx.close();
   }
   console.log('Fastbreak Nav passed real anchor focus, hash/history, active location, touch/keyboard fold, Escape/outside closure, inert state, responsive resize and reduced motion at 930/390/320.'+(behaviorOnly?' Artwork deliberately not verified.':' Artwork decoded.'));
 }finally{if(browser)await browser.close();server.close();}
 if(process.argv.includes('--pack')){
   assert(!behaviorOnly,'A complete package check requires original artwork');
   const temp=await fs.mkdtemp(path.join(os.tmpdir(),'rally-fastbreak-pack-'));
   try{
     const opts={env:{...process.env,npm_config_cache:path.join(temp,'cache')},encoding:'utf8'};
     const archive=execFileSync('npm',['pack','--silent','--offline','--ignore-scripts','--pack-destination',temp],{...opts,cwd:__dirname}).trim();
     await fs.writeFile(path.join(temp,'package.json'),'{"private":true}');
     execFileSync('npm',['install','--offline','--ignore-scripts','--no-audit','--no-fund',path.join(temp,archive)],{...opts,cwd:temp});
     for(const name of ['index.html','fastbreak-nav.js','fastbreak-nav.css','stadium-concourse.webp','README.md','LICENSE','NOTICE.md','package.json'])assert.deepEqual(await fs.readFile(path.join(temp,'node_modules','@brajesh31-dev','rally-fastbreak-nav',name)),await fs.readFile(path.join(__dirname,name)));
     console.log('Fastbreak Nav clean offline package install: all 8 payload files match.');
   }finally{await fs.rm(temp,{recursive:true,force:true});}
 }
})().catch(error=>{console.error(error);process.exitCode=1});
