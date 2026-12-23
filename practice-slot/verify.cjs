const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
(async()=>{
  const art=process.env.SKIP_ART_CHECK!=='1';
  if(art)await fs.access(path.join(__dirname,'court-signup-rack.webp'));
  const server=http.createServer(async(req,res)=>{
    const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
    if(!/^[a-z0-9.-]+$/i.test(file)){res.writeHead(400).end();return;}
    try{const bytes=await fs.readFile(path.join(__dirname,file));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(bytes);}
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
      const widget=page.locator('rally-practice-slot');
      const ticket=widget.locator('.rp-slot-ticket');
      const first=widget.getByRole('radio',{name:/08:30/});
      const full=widget.getByRole('radio',{name:/09:30/});
      const next=widget.getByRole('radio',{name:/10:30/});
      const closed=widget.getByRole('radio',{name:/11:30/});
      const last=widget.getByRole('radio',{name:/12:30/});
      const data=()=>page.locator('form').evaluate(form=>new FormData(form).getAll('practiceSlot'));
      const choice=async input=>width<500?input.tap():input.press('Space');
      assert(await first.isChecked());
      assert(await full.isDisabled());
      assert(await closed.isDisabled());
      assert.match(await full.locator('..').textContent(),/Full/);
      assert.match(await closed.locator('..').textContent(),/Closed/);
      assert.match(await next.locator('..').textContent(),/1 spot left/);
      assert.deepEqual(await data(),['court-a-0830']);
      if(art)assert(await page.locator('img').evaluate(async el=>{await el.decode();return el.naturalWidth===1440&&el.naturalHeight===600&&el.currentSrc.endsWith('/court-signup-rack.webp');}));
      await widget.evaluate(el=>{el.events=[];el.addEventListener('rally-practice-choice',event=>el.events.push(event.detail.value));});
      await full.evaluate(el=>el.click());
      assert.equal(await widget.evaluate(el=>el.select('court-b-1130')),false);
      assert.deepEqual(await data(),['court-a-0830']);
      if(width===930)await first.press('ArrowRight');else await choice(next);
      assert(await next.isChecked());
      assert.equal(await ticket.getAttribute('data-direction'),'forward');
      assert.deepEqual(await data(),['court-b-1030']);
      await choice(first);
      assert.equal(await ticket.getAttribute('data-direction'),'reverse');
      assert.deepEqual(await data(),['court-a-0830']);
      await page.emulateMedia({reducedMotion:'reduce'});
      await choice(last);
      assert.equal(await ticket.evaluate(el=>el.getAnimations().length),0);
      assert.deepEqual(await data(),['court-a-1230']);
      await page.getByRole('button',{name:'Preview practice choice'}).click();
      assert.equal(await page.locator('.rp-slot-output span').textContent(),'court-a-1230');
      assert.deepEqual(await widget.evaluate(el=>el.events),['court-b-1030','court-a-0830','court-a-1230']);
      await page.getByRole('button',{name:'Reset choice'}).click();
      assert(await first.isChecked());
      assert.deepEqual(await data(),['court-a-0830']);
      assert.equal(await page.locator('.rp-slot-output span').textContent(),'No preview yet.');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      assert.deepEqual(errors,[]);
      if(art&&width===930&&process.env.SCREENSHOT)await page.screenshot({path:process.env.SCREENSHOT,fullPage:true});
      if(art&&width===390&&process.env.PHONE_SCREENSHOT)await page.screenshot({path:process.env.PHONE_SCREENSHOT,fullPage:true});
      await ctx.close();
    }
    console.log('Practice Slot: 930/390/320; capacity/closed, disabled choices, real FormData and reset, keyboard/touch, forward/reverse and reduced motion passed.');
    console.log(art?'Dedicated artwork decoded.':'Artwork check skipped; draft is not release-ready.');
  }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
