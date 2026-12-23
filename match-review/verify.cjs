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
     await page.evaluate(()=>customElements.whenDefined('rally-match-review'));
     const root=page.locator('rally-match-review'),team=page.getByLabel('Team name'),division=page.getByLabel('Division'),players=page.getByLabel('Players in lineup'),slot=page.getByLabel('Practice slot'),review=page.getByRole('button',{name:'Review registration'}),edit=page.getByRole('button',{name:'Edit details'}),confirm=page.getByRole('button',{name:'Confirm local proof'});
     const state=async (phase,payload)=>{
       assert.deepEqual(await root.evaluate(el=>[el.phase,el.payload]),[phase,payload]);
       assert.equal(await root.locator('[aria-current=step]').getAttribute('data-step'),phase);
       assert.equal(await root.locator('.match-stage:not([hidden])').count(),1);
     };
     await root.evaluate(el=>{
       el.events=[];el.addEventListener('rally-match-review',e=>el.events.push(e.detail));
     });
     await state('entry',null);
     await review.click();assert(await root.locator('[data-error]').isVisible());
     assert.equal(await team.evaluate(el=>document.activeElement===el),true);
     await team.fill('   ');await division.selectOption('community');await players.fill('4');await slot.selectOption('sat-09');
     await review.press('Enter');await state('entry',null);assert.match(await root.locator('[data-error]').textContent(),/team name/);
     await team.fill('  North < B & C  ');
     await players.fill('3');await review.click();await state('entry',null);
     await players.fill('4.5');await review.click();await state('entry',null);
     await players.fill('4');
     const first={team:'North < B & C',division:'community',players:4,slot:'sat-09'};
     if(width<500)await review.tap();else await review.press('Enter');
     await state('review',first);
     assert.equal(await page.getByRole('heading',{name:'Review the lineup'}).evaluate(el=>document.activeElement===el),true);
     assert.deepEqual(await root.locator('[data-summary]').allTextContents(),['North < B & C','Community','4','Saturday 09:00']);
     if(reducedMotion==='reduce')assert.equal(await root.locator('[data-review]').evaluate(el=>el.getAnimations().length),0);
     if(!behaviorOnly&&reducedMotion==='no-preference'&&process.env.MATCH_SCREENSHOT)await page.screenshot({path:process.env.MATCH_SCREENSHOT.replace('{width}',String(width)),fullPage:true});
     await edit.press('Space');await state('entry',first);
     assert.equal(await team.evaluate(el=>document.activeElement===el),true);
     assert.deepEqual([await team.inputValue(),await division.inputValue(),await players.inputValue(),await slot.inputValue()],
       ['  North < B & C  ','community','4','sat-09']);
     await players.fill('12');await slot.selectOption('sun-11');await review.click();
     const second={...first,players:12,slot:'sun-11'};
     await state('review',second);
     await root.locator('[data-entry] [name=team]').evaluate(el=>{el.value='post-review ambient change';});
     if(width<500)await confirm.tap();else await confirm.press('Enter');
     await state('confirmed',second);
     assert.equal(await page.getByRole('heading',{name:'Local proof confirmed'}).evaluate(el=>document.activeElement===el),true);
     assert.equal(await root.locator('[data-proof]').textContent(),'North < B & C · Community · 12 players · Sunday 11:00');
     assert.match(await root.locator('[data-status]').textContent(),/No booking or submission/);
     await page.getByRole('button',{name:'Start over'}).click();await state('entry',null);
     assert.deepEqual([await team.inputValue(),await division.inputValue(),await players.inputValue(),await slot.inputValue()],['','','','']);
     await team.fill('Second side');await division.selectOption('open');await players.fill('8');await slot.selectOption('sat-14');await review.click();
     await page.getByRole('button',{name:'Cancel registration'}).click();await state('entry',null);
     assert.deepEqual([await team.inputValue(),await division.inputValue(),await players.inputValue(),await slot.inputValue()],['','','','']);
     assert.match(await root.locator('[data-status]').textContent(),/Registration canceled locally/);
     await team.fill('Clear me');await page.getByRole('button',{name:'Clear form'}).click();await state('entry',null);
     assert.equal(await team.inputValue(),'');
     assert.deepEqual(await root.evaluate(el=>el.events.map(x=>[x.action,x.phase,x.payload?.team??null])),[
       ['review','review',first.team],['edit','entry',first.team],['review','review',first.team],['confirm','confirmed',first.team],
       ['restart','entry',null],['review','review','Second side'],['cancel','entry',null]
     ]);
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
     if(!behaviorOnly)assert.deepEqual(await page.locator('img').evaluate(async el=>{await el.decode();return [el.naturalWidth,el.naturalHeight];}),[1440,480]);
     assert.deepEqual(errors,[]);
     await ctx.close();
   }
   console.log('Match Review passed native validation, exact reviewed snapshot, retained edits, truthful local confirmation, cancel/reset/focus, keyboard/touch and reduced motion at 930/390/320.'+(behaviorOnly?' Artwork deliberately not verified.':' Artwork decoded.'));
 }finally{if(browser)await browser.close();server.close();}
 if(process.argv.includes('--pack')){
   assert(!behaviorOnly,'A complete package check requires original artwork');
   const temp=await fs.mkdtemp(path.join(os.tmpdir(),'rally-match-review-pack-'));
   try{
     const opts={env:{...process.env,npm_config_cache:path.join(temp,'cache')},encoding:'utf8'};
     const archive=execFileSync('npm',['pack','--silent','--offline','--ignore-scripts','--pack-destination',temp],{...opts,cwd:__dirname}).trim();
     await fs.writeFile(path.join(temp,'package.json'),'{"private":true}');
     execFileSync('npm',['install','--offline','--ignore-scripts','--no-audit','--no-fund',path.join(temp,archive)],{...opts,cwd:temp});
     for(const name of ['index.html','match-review.js','match-review.css','match-report-fold.webp','README.md','LICENSE','NOTICE.md','package.json'])assert.deepEqual(await fs.readFile(path.join(temp,'node_modules','@brajesh31-dev','rally-match-review',name)),await fs.readFile(path.join(__dirname,name)));
     console.log('Match Review clean offline package install: all 8 payload files match.');
   }finally{await fs.rm(temp,{recursive:true,force:true});}
 }
})().catch(error=>{console.error(error);process.exitCode=1});
