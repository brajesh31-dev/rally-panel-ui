const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
(async()=>{
  const art=process.env.SKIP_ART_CHECK!=='1';
  if(art)await fs.access(path.join(__dirname,'fixture-ticket-printer.webp'));
  const server=http.createServer(async(req,res)=>{
    const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
    if(!/^[a-z0-9.-]+$/i.test(file)){res.writeHead(400).end();return;}
    try{const bytes=await fs.readFile(path.join(__dirname,file));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(bytes);}
    catch{res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address='http://127.0.0.1:'+server.address().port;
  let browser;
  try{
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_DIR||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
    for(const width of [930,390,320]){
      const ctx=await browser.newContext({viewport:{width,height:830},hasTouch:width<500,isMobile:width<500,acceptDownloads:true});
      const page=await ctx.newPage();
      const errors=[],external=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('request',request=>{if(!request.url().startsWith(address)&&!request.url().startsWith('blob:'+address))external.push(request.url());});
      await page.goto(address);
      const widget=page.locator('rally-export-ticket');
      const print=widget.getByRole('button',{name:'Print preview'});
      const download=widget.getByRole('button',{name:'Download file'});
      const reset=widget.getByRole('button',{name:'Reset export'});
      const note=widget.getByRole('checkbox',{name:'Include notes'});
      const first=widget.getByRole('checkbox',{name:/RP-01/});
      const second=widget.getByRole('checkbox',{name:/RP-02/});
      const third=widget.getByRole('checkbox',{name:/RP-03/});
      const csv=widget.getByRole('radio',{name:'CSV'});
      const json=widget.getByRole('radio',{name:'JSON'});
      const preview=widget.locator('pre');
      const status=widget.getByRole('status');
      const tap=control=>width<500?control.tap():control.press('Space');
      assert(await first.isChecked()&&await second.isChecked()&&!(await third.isChecked()));
      assert(!(await note.isChecked()));
      assert(await csv.isChecked());
      assert(await download.isDisabled());
      if(art)assert(await page.locator('img').evaluate(async el=>{await el.decode();return el.naturalWidth===1440&&el.naturalHeight===600&&el.currentSrc.endsWith('/fixture-ticket-printer.webp');}));
      await tap(print);
      const csvNoNotes=await preview.textContent();
      assert.equal(csvNoNotes,'id,date,home,away,homeScore,awayScore\r\nRP-01,2026-12-10,"North Hall, A",East Wing,2,0\r\nRP-02,2026-12-11,South Court,West Hall,1,2\r\n');
      await tap(note);
      assert(await download.isDisabled());
      assert.equal(await widget.evaluate(el=>el.preview),null);
      await tap(print);
      const fullCSV=await preview.textContent();
      assert.match(fullCSV,/"Coach said ""steady""\.\nCheck serve order\."\r\n/);
      const [csvFile]=await Promise.all([page.waitForEvent('download'),tap(download)]);
      assert.equal(csvFile.suggestedFilename(),'rally-fixture-ticket.csv');
      assert.equal(await fs.readFile(await csvFile.path(),'utf8'),fullCSV);
      await tap(second);
      await tap(third);
      await tap(json);
      assert(await download.isDisabled());
      await page.emulateMedia({reducedMotion:'reduce'});
      await tap(print);
      assert.equal(await widget.locator('.rp-export-slip').evaluate(el=>el.getAnimations().length),0);
      const payload=await preview.textContent(),parsed=JSON.parse(payload);
      assert.deepEqual(parsed.map(d=>d.id),['RP-01','RP-03']);
      assert.equal(parsed[0].awayScore,0);
      assert.equal(parsed[0].notes,'Coach said "steady".\nCheck serve order.');
      const [jsonFile]=await Promise.all([page.waitForEvent('download'),tap(download)]);
      assert.equal(jsonFile.suggestedFilename(),'rally-fixture-ticket.json');
      assert.equal(await fs.readFile(await jsonFile.path(),'utf8'),payload);
      assert.match(await status.textContent(),/^Download requested:/);
      if(art&&width===930&&process.env.SCREENSHOT)await page.screenshot({path:process.env.SCREENSHOT,fullPage:true});
      if(art&&width===390&&process.env.PHONE_SCREENSHOT)await page.screenshot({path:process.env.PHONE_SCREENSHOT,fullPage:true});
      await tap(first);
      await tap(third);
      assert(await print.isDisabled());
      assert(await download.isDisabled());
      await tap(reset);
      assert(await first.isChecked()&&await second.isChecked()&&!(await third.isChecked()));
      assert(await csv.isChecked()&&!(await note.isChecked()));
      assert(await download.isDisabled());
      assert.equal(await widget.evaluate(el=>el.preview),null);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      assert.deepEqual(errors,[]);
      assert.deepEqual(external,[]);
      await ctx.close();
    }
    console.log('Export Ticket: 930/390/320, keyboard/touch, selection, exact CSV quoting/CRLF and JSON values, real Blob downloads, notes off by default, invalidation/reset, reduced motion and no external calls passed.');
    console.log(art?'Dedicated artwork decoded.':'Artwork check skipped; not release-ready.');
  }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
