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
     await page.evaluate(()=>customElements.whenDefined('rally-sideline-notice'));
     const root=page.locator('rally-sideline-notice'),undo=page.getByRole('button',{name:'Undo dismissal'}),pin=page.getByRole('button',{name:'Pin notice'}),title=page.getByLabel('New notice'),priority=page.getByLabel('Priority');
     const dismiss=name=>page.getByRole('button',{name:'Dismiss '+name,exact:true});
     const state=async expected=>{
       assert.deepEqual(await root.evaluate(el=>el.notices.map(x=>x.title)),expected);
       assert.deepEqual(await root.locator('[data-queue] strong').allTextContents(),expected);
       assert.deepEqual(await root.locator('[data-band]').allTextContents(),expected.map((_,i)=>String(i+1).padStart(2,'0')));
     };
     await root.evaluate(el=>{
       el.events=[];el.original=el.querySelector('[data-id=lineup]');
       el.addEventListener('rally-notices-change',e=>el.events.push(e.detail));
     });
     const initial=['Court check','Lineup card','Water station'];
     await state(initial);assert.equal(await undo.getAttribute('aria-disabled'),'true');
     if(width<500)await dismiss('Lineup card').tap();else await dismiss('Lineup card').press('Enter');
     await state(['Court check','Water station']);
     assert.equal(await dismiss('Water station').evaluate(el=>document.activeElement===el),true);
     assert.match(await root.getByRole('status').textContent(),/Dismissed Lineup card/);
     await title.fill('  Spare ball  ');await pin.click();
     await state(['Court check','Water station','Spare ball']);
     assert.equal(await title.evaluate(el=>document.activeElement===el),true);
     await title.fill('Gym lights');await priority.selectOption('urgent');
     if(width<500)await pin.tap();else await pin.press('Space');
     await state(['Court check','Gym lights','Water station','Spare ball']);
     assert.deepEqual(await root.locator('[data-priority-label]').allTextContents(),['Urgent','Urgent','Standard','Standard']);
     if(width<500)await undo.tap();else await undo.press('Space');
     await state(['Court check','Gym lights','Lineup card','Water station','Spare ball']);
     assert.equal(await root.evaluate(el=>el.original===el.querySelector('[data-id=lineup]')),true);
     assert.equal(await dismiss('Lineup card').evaluate(el=>document.activeElement===el),true);
     assert.match(await root.getByRole('status').textContent(),/Restored Lineup card/);
     if(reducedMotion==='reduce')assert.equal(await root.locator('[data-queue]').evaluate(el=>el.getAnimations({subtree:true}).length),0);
     const changes=await root.evaluate(el=>el.events.map(x=>[x.action,x.id,x.notices.map(n=>n.title)]));
     assert.deepEqual(changes,[
       ['dismiss','lineup',['Court check','Water station']],
       ['add','notice-4',['Court check','Water station','Spare ball']],
       ['add','notice-5',['Court check','Gym lights','Water station','Spare ball']],
       ['undo','lineup',['Court check','Gym lights','Lineup card','Water station','Spare ball']]
     ]);
     if(!behaviorOnly&&reducedMotion==='no-preference'&&process.env.SIDELINE_SCREENSHOT){
       await page.screenshot({path:process.env.SIDELINE_SCREENSHOT.replace('{width}',String(width)),fullPage:true});
     }
     for(const label of ['Court check','Gym lights','Lineup card','Water station','Spare ball'])await dismiss(label).click();
     await state([]);assert(await root.locator('[data-empty]').isVisible());
     assert.equal(await undo.evaluate(el=>document.activeElement===el),true);
     await undo.click();await state(['Spare ball']);
     assert(!(await root.locator('[data-empty]').isVisible()));
     assert.equal(await root.evaluate(el=>el.enqueue('  ','urgent')),null);
     assert.equal(await root.evaluate(el=>el.enqueue('valid','prototype')),null);
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
     if(!behaviorOnly){
       const dimensions=await page.locator('.side-art img').evaluate(async el=>{await el.decode();return [el.naturalWidth,el.naturalHeight];});
       assert.deepEqual(dimensions,[1440,480]);
     }
     assert.deepEqual(errors,[]);
     await ctx.close();
   }
   console.log('Sideline Notice passed actual priority insertion, dismiss/undo with exact stable order and node identity, focus/announcements, keyboard/touch and reduced motion at 930/390/320.'+(behaviorOnly?' Artwork deliberately not verified.':' Artwork decoded.'));
 }finally{if(browser)await browser.close();server.close();}
 if(process.argv.includes('--pack')){
   assert(!behaviorOnly,'A complete package check requires original artwork');
   const temp=await fs.mkdtemp(path.join(os.tmpdir(),'rally-sideline-pack-'));
   try{
     const opts={env:{...process.env,npm_config_cache:path.join(temp,'cache')},encoding:'utf8'};
     const archive=execFileSync('npm',['pack','--silent','--offline','--ignore-scripts','--pack-destination',temp],{...opts,cwd:__dirname}).trim();
     await fs.writeFile(path.join(temp,'package.json'),'{"private":true}');
     execFileSync('npm',['install','--offline','--ignore-scripts','--no-audit','--no-fund',path.join(temp,archive)],{...opts,cwd:temp});
     for(const name of ['index.html','sideline-notice.js','sideline-notice.css','coach-clipboard.webp','README.md','LICENSE','NOTICE.md','package.json'])assert.deepEqual(await fs.readFile(path.join(temp,'node_modules','@brajesh31-dev','rally-sideline-notice',name)),await fs.readFile(path.join(__dirname,name)));
     console.log('Sideline Notice clean offline package install: all 8 payload files match.');
   }finally{await fs.rm(temp,{recursive:true,force:true});}
 }
})().catch(error=>{console.error(error);process.exitCode=1});
