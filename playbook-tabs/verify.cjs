const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
(async()=>{
  const art=process.env.SKIP_ART_CHECK!=='1';
  if(art)await fs.access(path.join(__dirname,'folded-scouting-sheets.webp'));
  const server=http.createServer(async(req,res)=>{
    const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
    if(!/^[a-z0-9.-]+$/i.test(file)){res.writeHead(400).end();return;}
    try{const bytes=await fs.readFile(path.join(__dirname,file));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(bytes);}
    catch{res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  const address='http://127.0.0.1:'+server.address().port;
  try{
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_DIR||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
    for(const width of [930,390,320]){
      const ctx=await browser.newContext({viewport:{width,height:830},hasTouch:width<500,isMobile:width<500});
      const page=await ctx.newPage();
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(address);
      const widget=page.locator('rally-playbook-tabs');
      const list=widget.getByRole('tablist',{name:'Volleyball plays'});
      const serve=list.getByRole('tab',{name:'Serve receive'});
      const attack=list.getByRole('tab',{name:'Quick attack'});
      const cover=list.getByRole('tab',{name:'Backcourt cover'});
      const open=widget.getByRole('tabpanel');
      const focus=el=>el.evaluate(node=>node===document.activeElement);
      const active=async(name,text)=>{
        assert.equal(await list.locator('[aria-selected=true]').textContent(),name);
        assert.equal(await open.count(),1);
        assert.match(await open.textContent(),text);
      };
      await list.waitFor();
      assert.equal(await list.getAttribute('aria-orientation'),width<500?'vertical':'horizontal');
      await active('Serve receive',/three lanes/);
      if(art)assert(await page.locator('img').evaluate(async el=>{await el.decode();return el.naturalWidth===1440&&el.naturalHeight===600&&el.currentSrc.endsWith('/folded-scouting-sheets.webp');}));
      await widget.evaluate(el=>{el.events=[];el.addEventListener('rally-playbook-change',event=>el.events.push(event.detail));});
      await serve.press(width<500?'ArrowDown':'ArrowRight');
      assert(await focus(attack));
      await active('Serve receive',/three lanes/);
      await attack.press('Enter');
      await active('Quick attack',/first-tempo/);
      assert.equal(await open.getAttribute('data-direction'),'forward');
      await attack.press('End');
      assert(await focus(cover));
      await cover.press('Space');
      await active('Backcourt cover',/shades cross-court/);
      if(width<500)await serve.tap();else{await cover.press('Home');assert(await focus(serve));await serve.press('Enter');}
      await active('Serve receive',/three lanes/);
      assert.equal(await open.getAttribute('data-direction'),'reverse');
      await serve.press(width<500?'ArrowUp':'ArrowLeft');
      assert(await focus(cover));
      await active('Serve receive',/three lanes/);
      await cover.press('Tab');
      assert(await focus(open));
      assert.equal(await serve.getAttribute('tabindex'),'0');
      await page.emulateMedia({reducedMotion:'reduce'});
      if(width<500)await attack.tap();else await attack.press('Enter');
      await active('Quick attack',/first-tempo/);
      assert.equal(await open.evaluate(el=>el.getAnimations().length),0);
      assert.deepEqual(await widget.evaluate(el=>el.events.map(event=>event.tabId)),['play-attack','play-defend','play-serve','play-attack']);
      assert.equal(await widget.evaluate(el=>el.select('unknown')),false);
      await open.focus();
      assert(await widget.evaluate(el=>el.select('play-defend')));
      assert(await focus(cover));
      assert.equal(await page.evaluate(()=>location.hash),'');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      assert.deepEqual(errors,[]);
      if(art&&width===930&&process.env.SCREENSHOT)await page.screenshot({path:process.env.SCREENSHOT,fullPage:true});
      if(art&&width===390&&process.env.PHONE_SCREENSHOT)await page.screenshot({path:process.env.PHONE_SCREENSHOT,fullPage:true});
      await ctx.close();
    }
    const plain=await browser.newContext({javaScriptEnabled:false});
    const page=await plain.newPage();
    await page.goto(address);
    assert.equal(await page.locator('[data-sheet]:visible').count(),3);
    await plain.close();
    console.log('Playbook Tabs: 930/390/320, distinct actual panels, responsive orientation, arrow/Home/End/wrap, manual activation and focus, keyboard/touch, forward/reverse/reduced motion and no-JS fallback passed.');
    console.log(art?'Dedicated artwork decoded.':'Artwork check skipped; draft not release-ready.');
  }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
