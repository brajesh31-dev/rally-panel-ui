const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
(async()=>{
  const art=process.env.SKIP_ART_CHECK!=='1';
  if(art)await fs.access(path.join(__dirname,'gym-scoreboard.webp'));
  const server=http.createServer(async(req,res)=>{
    const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
    if(!/^[a-z0-9.-]+$/i.test(name)){res.writeHead(400).end();return;}
    try{const bytes=await fs.readFile(path.join(__dirname,name));res.writeHead(200,{'Content-Type':mime[path.extname(name)]||'application/octet-stream'}).end(bytes);}
    catch{res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try{
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_DIR||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
    for(const width of [930,390,320]){
      const ctx=await browser.newContext({viewport:{width,height:830},hasTouch:width<500,isMobile:width<500});
      const page=await ctx.newPage();
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto('http://127.0.0.1:'+server.address().port);
      const widget=page.locator('rally-score-stepper');
      const field=page.getByRole('spinbutton',{name:'Whole score'});
      const plus=page.getByRole('button',{name:'Increase score'});
      const minus=page.getByRole('button',{name:'Decrease score'});
      const submit=page.getByRole('button',{name:'Preview score'});
      const board=widget.locator('.score-stepper-score');
      const flap=board.locator('.score-stepper-flap');
      const activate=async button=>width<500?button.tap():button.press('Enter');
      const values=()=>page.locator('form').evaluate(form=>new FormData(form).getAll('points'));
      const score=async n=>{
        assert.equal(await board.getAttribute('data-value'),String(n));
        assert.equal(await widget.evaluate(el=>el.value),n);
        assert.deepEqual(await values(),[String(n)]);
      };
      await score(8);
      if(art)assert(await page.locator('img').evaluate(async el=>{await el.decode();return el.naturalWidth>400;}));
      await widget.evaluate(el=>{el.events=[];el.addEventListener('rally-score-change',e=>el.events.push(e.detail));});
      await activate(plus);
      await score(9);
      assert.equal(await flap.count(),1);
      assert.equal(await flap.first().evaluate(el=>getComputedStyle(el).animationName),'score-stepper-flip-forward');
      await activate(plus);
      await score(10);
      assert.equal(await flap.count(),2);
      await activate(minus);
      await score(9);
      assert.equal(await flap.count(),2);
      assert.equal(await flap.first().evaluate(el=>getComputedStyle(el).animationName),'score-stepper-flip-reverse');
      await flap.first().waitFor({state:'detached'});
      await field.fill('18');
      await score(9);
      assert.equal(await flap.count(),0);
      await field.press('Enter');
      await score(18);
      await field.press('ArrowUp');
      await score(19);
      await field.fill('19.5');
      assert.equal(await field.getAttribute('aria-invalid'),'true');
      await activate(submit);
      assert.equal(await page.locator('.score-stepper-formoutput span').textContent(),'No preview yet.');
      await score(19);
      await field.press('Escape');
      assert.equal(await field.inputValue(),'19');
      assert.equal(await field.getAttribute('aria-invalid'),'false');
      await page.emulateMedia({reducedMotion:'reduce'});
      await field.fill('21');
      await field.press('Enter');
      await score(21);
      assert(await plus.isDisabled());
      assert.equal(await flap.first().evaluate(el=>getComputedStyle(el).display),'none');
      await activate(submit);
      assert.equal(await page.locator('.score-stepper-formoutput span').textContent(),'21');
      await field.fill('0');
      await field.press('Enter');
      await score(0);
      assert(await minus.isDisabled());
      await activate(page.getByRole('button',{name:'Reset form'}));
      await score(8);
      assert.equal(await field.inputValue(),'8');
      assert.deepEqual(await widget.evaluate(el=>el.events.map(e=>e.value)),[9,10,9,18,19,21,0]);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      assert.deepEqual(errors,[]);
      if(art&&width===930&&process.env.SCREENSHOT)await page.screenshot({path:process.env.SCREENSHOT,fullPage:true});
      await ctx.close();
    }
    console.log('Score Stepper: 930/390/320, actual split flaps direction/changed digits-only, typed draft vs commit, keyboard/touch, bounds, invalid submission, exact native FormData, reset/reduced motion passed.');
    console.log(art?'Original artwork decoded.':'Artwork verification explicitly skipped; not release-ready.');
  }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
