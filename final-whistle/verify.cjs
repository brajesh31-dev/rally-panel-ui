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
     await page.evaluate(()=>customElements.whenDefined('rally-final-whistle'));
     const root=page.locator('rally-final-whistle'),field=page.getByLabel('Saved lineup'),review=page.getByRole('button',{name:'Review removal'}),cancel=page.getByRole('button',{name:'Keep lineup'}),remove=page.getByRole('button',{name:'Remove lineup'}),undo=page.getByRole('button',{name:'Undo removal'}),dialog=page.getByRole('dialog');
     const state=async (ids,id)=>assert.deepEqual(await root.evaluate(el=>[el.fixtureIds,el.selected]),[ids,id]);
     const initial=['north','east','south'];
     await root.evaluate(el=>{
       el.events=[];el.match=el.querySelector('option[value=east]');
       el.addEventListener('rally-lineup-change',e=>el.events.push(e.detail));
     });
     const shown=async ()=>{
       assert(await dialog.isVisible());
       assert.equal(await dialog.evaluate(el=>el.matches(':modal')),true);
       assert.equal(await cancel.evaluate(el=>document.activeElement===el),true);
     };
     const focus=selector=>page.waitForFunction(s=>document.activeElement.matches(s),selector);
     await state(initial,'north');
     await field.selectOption('east');
     if(width<500)await review.tap();else await review.press('Enter');
     await shown();
     assert.equal(await dialog.locator('[data-confirm-name]').textContent(),'East Court warmup');
     assert.match(await dialog.textContent(),/does not cancel a fixture/);
     await field.evaluate(el=>el.focus());assert.equal(await cancel.evaluate(el=>document.activeElement===el),true);
     await cancel.press('Tab');assert.equal(await remove.evaluate(el=>document.activeElement===el),true);
     await remove.press('Shift+Tab');assert.equal(await cancel.evaluate(el=>document.activeElement===el),true);
     await page.keyboard.press('Escape');await focus('[data-review]');
     await state(initial,'east');
     await review.click();await shown();
     if(width<500)await cancel.tap();else await cancel.press('Space');
     await focus('[data-review]');await state(initial,'east');
     assert.deepEqual(await root.evaluate(el=>el.events),[]);
     await review.click();await shown();
     if(reducedMotion==='reduce')assert.equal(await dialog.locator('.whistle-confirm').evaluate(el=>getComputedStyle(el).animationName),'none');
     if(!behaviorOnly&&reducedMotion==='no-preference'&&process.env.WHISTLE_SCREENSHOT)await page.screenshot({path:process.env.WHISTLE_SCREENSHOT.replace('{width}',String(width)),fullPage:true});
     if(width<500)await remove.tap();else await remove.press('Enter');
     await focus('[data-review]');await state(['north','south'],'south');
     assert.match(await root.locator('[data-status]').textContent(),/East Court warmup removed locally/);
     await undo.press('Space');await state(initial,'east');
     assert.equal(await root.evaluate(el=>el.querySelector('option[value=east]')===el.match),true);
     assert.equal(await review.evaluate(el=>document.activeElement===el),true);
     for(let i=0;i<3;i++){
       await review.click();await remove.click();await dialog.waitFor({state:'hidden'});
       await focus(i===2?'[data-undo]':'[data-review]');
     }
     await state([],null);
     assert(await field.isDisabled());assert(await review.isDisabled());
     await undo.click();await state(['north'],'north');
     await undo.click();await state(['north','south'],'south');
     await undo.click();await state(initial,'east');
     assert.equal(await undo.getAttribute('aria-disabled'),'true');
     assert.deepEqual(await root.evaluate(el=>el.events.map(e=>[e.action,e.id,e.selected])),[
       ['remove','east','south'],['undo','east','east'],['remove','east','south'],['remove','south','north'],['remove','north',null],
       ['undo','north','north'],['undo','south','south'],['undo','east','east']
     ]);
     // A native dialog restores focus before its asynchronous close event; undo must work in the same task.
     assert.deepEqual(await root.evaluate(el=>{
       el.querySelector('[data-review]').click();el.querySelector('[data-confirm]').click();el.querySelector('[data-undo]').click();
       return [el.fixtureIds,el.selected,el.events.slice(-2).map(e=>e.action)];
     }),[initial,'east',['remove','undo']]);
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
     if(!behaviorOnly){
       const dimensions=await page.locator('.whistle-art img').evaluate(async el=>{await el.decode();return [el.naturalWidth,el.naturalHeight];});
       assert.deepEqual(dimensions,[1440,480]);
     }
     assert.deepEqual(errors,[]);
     await ctx.close();
   }
   console.log('Final Whistle passed native modal/inert and focus, Escape and deliberate cancel, real selected lineup removal, exact original-option undo, touch/keyboard and reduced motion at 930/390/320.'+(behaviorOnly?' Artwork deliberately not verified.':' Artwork decoded.'));
 }finally{if(browser)await browser.close();server.close();}
 if(process.argv.includes('--pack')){
   assert(!behaviorOnly,'A complete package check requires original artwork');
   const temp=await fs.mkdtemp(path.join(os.tmpdir(),'rally-whistle-pack-'));
   try{
     const opts={env:{...process.env,npm_config_cache:path.join(temp,'cache')},encoding:'utf8'};
     const archive=execFileSync('npm',['pack','--silent','--offline','--ignore-scripts','--pack-destination',temp],{...opts,cwd:__dirname}).trim();
     await fs.writeFile(path.join(temp,'package.json'),'{"private":true}');
     execFileSync('npm',['install','--offline','--ignore-scripts','--no-audit','--no-fund',path.join(temp,archive)],{...opts,cwd:temp});
     for(const name of ['index.html','final-whistle.js','final-whistle.css','final-whistle.webp','README.md','LICENSE','NOTICE.md','package.json'])assert.deepEqual(await fs.readFile(path.join(temp,'node_modules','@brajesh31-dev','rally-final-whistle',name)),await fs.readFile(path.join(__dirname,name)));
     console.log('Final Whistle clean offline package install: all 8 payload files match.');
   }finally{await fs.rm(temp,{recursive:true,force:true});}
 }
})().catch(error=>{console.error(error);process.exitCode=1});
