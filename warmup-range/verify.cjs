const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),http=require('node:http');
const {spawnSync}=require('node:child_process');
const {basename,extname,join}=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const sourceOnly=process.argv.includes('--source-only'),pack=process.argv.includes('--pack');
(async()=>{
 if(sourceOnly&&pack)throw Error('Source-only checks cannot verify --pack.');
 if(!sourceOnly)assert.equal(fs.readFileSync(join(__dirname,'warmup-track.webp')).toString('ascii',8,12),'WEBP');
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
   await page.goto(url);
   await page.evaluate(()=>customElements.whenDefined('rally-warmup-range'));
   const host=page.locator('rally-warmup-range'),start=page.getByRole('slider',{name:/Start/}),end=page.getByRole('slider',{name:/End/});
   const cancel=page.getByRole('button',{name:'Cancel edits'}),reset=page.getByRole('button',{name:'Reset window'}),apply=page.getByRole('button',{name:'Set local block'});
   const range=()=>host.evaluate(e=>e.interval);
   const verify=async(a,b)=>{
    assert.deepEqual(await range(),{start:a,end:b,duration:b-a});
    assert.deepEqual(await host.locator('form').evaluate(f=>Object.fromEntries(new FormData(f))),{start:String(a),end:String(b)});
    const marker=await host.evaluate(el=>['--warmup-start','--warmup-end'].map(p=>parseFloat(el.style.getPropertyValue(p))));
    assert(Math.abs(marker[0]-(a-900)/120*100)<1e-8&&Math.abs(marker[1]-(b-900)/120*100)<1e-8);
   };
   const press=button=>width<500?button.tap():button.press('Enter');
   await verify(920,950);
   assert.equal(await start.getAttribute('aria-valuetext'),'15:20');
   assert.equal(await end.getAttribute('aria-valuetext'),'15:50');
   assert(await cancel.isDisabled());
   await page.keyboard.press('Tab');assert(await start.evaluate(e=>e===document.activeElement));
   await start.press('Home');await verify(900,950);
   await end.press('End');await verify(900,960);
   await end.press('ArrowRight');await verify(900,960);
   await start.press('End');await verify(945,960);
   await start.press('ArrowRight');await verify(945,960);
   await end.press('Home');await verify(945,960);
   assert.match(await page.getByRole('status').textContent(),/^15-minute/);
   await host.evaluate(e=>{e.events=[];e.addEventListener('rally-warmup-set',ev=>e.events.push(ev.detail));});
   await press(apply);assert(await host.evaluate(e=>e.hasAttribute('data-applied')));
   assert.deepEqual(await host.evaluate(e=>e.events),[{start:945,end:960,duration:15}]);
   await end.press('ArrowRight');await verify(945,965);
   assert(!(await host.evaluate(e=>e.hasAttribute('data-applied'))));
   await press(cancel);await verify(945,960);
   assert(await start.evaluate(e=>e===document.activeElement));
   assert(await host.evaluate(e=>e.hasAttribute('data-applied')));
   await press(reset);
   await verify(920,950);
   assert(!(await host.evaluate(e=>e.hasAttribute('data-applied'))));
   // Reset again from a window whose lower end bound exceeds the default end.
   // Read immediately in the same task so a delayed restore cannot mask clamping.
   await start.press('Home');await end.press('End');await start.press('End');
   await verify(945,960);
   const immediate=await host.evaluate(el=>{
    const form=el.querySelector('form');form.reset();
    return {interval:el.interval,values:Object.fromEntries(new FormData(form)),
      start:el.querySelector('[name=start]').getAttribute('aria-valuetext'),
      end:el.querySelector('[name=end]').getAttribute('aria-valuetext'),
      status:el.querySelector('[data-status]').textContent};
   });
   assert.deepEqual(immediate,{
    interval:{start:920,end:950,duration:30},values:{start:'920',end:'950'},
    start:'15:20',end:'15:50',status:'30-minute window.'
   });
   await verify(920,950);
   assert.deepEqual(await host.evaluate(e=>e.events),[{start:945,end:960,duration:15}]);
   if(width<500){
    const box=await start.boundingBox();
    await page.touchscreen.tap(box.x+box.width*.91,box.y+box.height/2);
    const touched=await range();
    assert(touched.start>920&&touched.start<=935&&touched.end===950);
    await press(cancel);await verify(920,950);
   }
   await page.emulateMedia({reducedMotion:'reduce'});
   assert.equal(await host.locator('.warmup-filled').evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
   if(!sourceOnly)assert(await page.locator('img').evaluate(async e=>{await e.decode();return e.naturalWidth===1536&&e.naturalHeight===1024;}));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert(requests.every(u=>[url,url+'warmup-range.js',url+'warmup-range.css',url+'warmup-track.webp',url+'favicon.ico'].includes(u)));
   assert.deepEqual(errors,[]);
   if(!sourceOnly&&width===930&&process.env.WARMUP_SCREENSHOT)await page.screenshot({path:process.env.WARMUP_SCREENSHOT,fullPage:true});
   await context.close();
  }
  console.log('Warmup Range passed: constrained native handles, exact FormData/markers/event, touch and keys, cancellation/reset, no bookings, no overflow and reduced motion at 930/390/320'+(sourceOnly?' (source only; artwork not verified).':'.'));
 }finally{await browser?.close();server.close();}
 if(pack){
  const root=__dirname,temp=fs.mkdtempSync(join(os.tmpdir(),'rally-warmup-'));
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
   for(const file of ['index.html','warmup-range.js','warmup-range.css','warmup-track.webp','README.md','LICENSE','NOTICE.md'])assert.deepEqual(fs.readFileSync(join(root,file)),fs.readFileSync(join(temp,'node_modules',config.name,file)));
   console.log(config.name+' clean offline npm pack/install passed');
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
