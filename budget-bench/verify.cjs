const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const functionalOnly = process.argv.includes('--functional-only');

const slug = 'budget-bench';
const files = ['index.html', slug + '.css', slug + '.js', 'equipment-tray.webp', 'README.md', 'LICENSE', 'NOTICE.md', 'verify.cjs', 'package.json'];
const manifest = require('./package.json');
assert.equal(manifest.name, '@brajesh31-dev/rally-' + slug);
assert.equal(manifest.license, 'MIT');
if (!functionalOnly) {
  const artwork = fs.readFileSync(path.join(__dirname, 'equipment-tray.webp'));
  assert.equal(artwork.toString('ascii', 0, 4), 'RIFF');
  assert.equal(artwork.toString('ascii', 8, 12), 'WEBP');
}
execFileSync(process.execPath, ['--check', path.join(__dirname, slug + '.js')]);

function checkPackage() {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'rally-' + slug + '-'));
  const env = { ...process.env, npm_config_cache: path.join(temp, 'cache') };
  try {
    const [packed] = JSON.parse(execFileSync('npm', ['pack', '--offline', '--ignore-scripts', '--json', '--pack-destination', temp], { cwd: __dirname, env }));
    assert.deepEqual(packed.files.map(file => file.path).sort(), files.slice().sort());
    execFileSync('npm', ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--no-save', '--no-package-lock', './' + packed.filename], { cwd: temp, env });
    for (const file of files) {
      assert.deepEqual(
        fs.readFileSync(path.join(temp, 'node_modules', manifest.name, file)),
        fs.readFileSync(path.join(__dirname, file))
      );
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}




async function checkBrowser(){
  const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
  const executablePath=process.env.CHROMIUM_DIR||process.env.CHROMIUM_BIN||undefined;
  const types={'/index.html':'text/html','/budget-bench.js':'text/javascript','/budget-bench.css':'text/css','/equipment-tray.webp':'image/webp'};
  const server=http.createServer((req,res)=>{
    if(!Object.hasOwn(types,req.url)){res.writeHead(404).end();return;}
    fs.readFile(path.join(__dirname,req.url),(err,data)=>{
      if(err){res.writeHead(404).end();return;}
      res.writeHead(200,{'Content-Type':types[req.url]}).end(data);
    });
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try{
    browser=await chromium.launch({executablePath,args:executablePath?['--no-sandbox','--disable-dev-shm-usage']:[]});
    for(const width of [930,390,320]){
      const mobile=width<500;
      const page=await browser.newPage({viewport:{width,height:850},hasTouch:mobile,isMobile:mobile});
      const errors=[],requests=[];page.on('pageerror',error=>errors.push(error.message));page.on('request',r=>requests.push(r.url()));
      await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');
      if(!functionalOnly) assert(await page.locator('img').evaluate(async im=>{await im.decode();return im.naturalWidth===1600 && im.naturalHeight===840;}));
      const bench=page.locator('rally-budget-bench'),form=page.locator('form'), status=page.getByRole('status');
      const button=name=>page.getByRole('button',{name,exact:true});
      const addCourt=button('Add point to Court setup'), addTravel=button('Add point to Team travel'), addRecovery=button('Add point to Recovery');
      const courtReturn=button('Remove point from Court setup'), undo=button('Undo last move'), reset=button('Reset points');
      const get=()=>bench.evaluate(el=>el.allocation);
      const entries=()=>form.evaluate(el=>Object.fromEntries(new FormData(el)));
      const check=async(court,travel,recovery,unallocated)=>{
        const expected={court,travel,recovery,unallocated};
        assert.deepEqual(await get(),expected);
        assert.deepEqual(await entries(),Object.fromEntries(Object.entries(expected).map(([id,n])=>[`points[${id}]`,String(n)])));
        assert.equal(await bench.locator('[data-point]').count(),12);
        assert.equal(new Set(await bench.locator('[data-point]').evaluateAll(list=>list.map(el=>el.dataset.point))).size,12);
        for(const [id,count] of Object.entries(expected))
          assert.equal(await bench.locator(`[data-point][data-bin="${id}"]`).count(),count);
      };
      await bench.evaluate(el=>{el.events=[];el.addEventListener('rally-budget',e=>el.events.push(e.detail));});
      await check(4,3,2,3);
      assert.equal(await undo.getAttribute('aria-disabled'),'true');
      await page.keyboard.press('Tab');assert(await courtReturn.evaluate(el=>document.activeElement===el));
      await page.keyboard.press('Tab');assert(await addCourt.evaluate(el=>document.activeElement===el));
      if(mobile) await addCourt.tap();else await addCourt.press('Space');
      await check(5,3,2,2);
      await addTravel.press('Enter');await check(5,4,2,1);
      await addRecovery.press('Space');await check(5,4,3,0);
      assert.match(await status.textContent(),/0 of 12 points unallocated/);
      for(const plus of [addCourt,addTravel,addRecovery]) assert.equal(await plus.getAttribute('aria-disabled'),'true');
      await addRecovery.press('Enter');
      await check(5,4,3,0);
      assert.equal(await bench.evaluate(el=>el.events.length),3);
      await courtReturn.press('Space');await check(4,4,3,1);
      await addRecovery.press('Enter');await check(4,4,4,0);
      if(mobile) await undo.tap();else await undo.press('Space');
      await check(4,4,3,1);
      await undo.press('Enter');await check(5,4,3,0);
      assert(await undo.evaluate(el=>document.activeElement===el));
      await reset.press('Space');
      await page.waitForFunction(()=>document.querySelector('rally-budget-bench').allocation.unallocated===3);
      await check(4,3,2,3);
      const motion=await bench.evaluate(async(el)=>{
        await Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{})));
        const disk=el.querySelector('[data-point="12"]');
        const read=()=>{const r=disk.getBoundingClientRect();return {x:r.left,y:r.top};};
        const origin=read();
        el.querySelector('[data-bench-bin=court] [data-bench-step="1"]').click();
        const forward=disk.getAnimations().length;
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const before=read();
        el.querySelector('[data-bench-undo]').click();
        const after=read(), reversing=disk.getAnimations().length;
        await Promise.all(disk.getAnimations().map(a=>a.finished));
        return {origin,before,after,finish:read(),forward,reversing};
      });
      assert(motion.forward>0,JSON.stringify(motion));
      assert(Math.hypot(motion.before.x-motion.after.x,motion.before.y-motion.after.y)<2,JSON.stringify(motion));
      assert(Math.hypot(motion.origin.x-motion.finish.x,motion.origin.y-motion.finish.y)<.5,JSON.stringify(motion));
      await page.emulateMedia({reducedMotion:'reduce'});
      const removeRecovery=button('Remove point from Recovery');
      await removeRecovery.press('Enter');await removeRecovery.press('Space');
      await check(4,3,0,5);
      assert.equal(await removeRecovery.getAttribute('aria-disabled'),'true');
      const events=await bench.evaluate(el=>el.events.length);
      await removeRecovery.press('Enter');
      await check(4,3,0,5);
      assert.equal(await bench.evaluate(el=>el.events.length),events);
      assert.equal(await bench.evaluate(el=>el.getAnimations({subtree:true}).length),0);
      if(mobile) await reset.tap();else await reset.press('Enter');
      await page.waitForFunction(()=>document.querySelector('rally-budget-bench').allocation.recovery===2);
      await check(4,3,2,3);
      assert.deepEqual(await bench.evaluate(el=>el.events.map(e=>e.action)),
        ['move','move','move','move','move','undo','undo','reset','move','undo','move','move','reset']);
      assert(await bench.evaluate(el=>el.events.every(e=>Object.values(e.allocation).reduce((a,b)=>a+b,0)===e.total)));
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      assert(!requests.some(url=>url.includes('?')));
      assert.deepEqual(errors,[]);
      if(process.env.BUDGET_SCREENSHOT && width===930) await page.screenshot({path:process.env.BUDGET_SCREENSHOT,fullPage:true});
      await page.close();
      console.log(`Budget Bench behavior passed at ${width}px.`);
    }
  }finally{await browser?.close();server.close();}
}
if(!functionalOnly){checkPackage();console.log(slug+': source, artwork and offline pack/install passed');}
else console.log(slug+': source-only run (artwork and pack gates intentionally NOT verified)');
if(functionalOnly || process.argv.includes('--browser') || process.env.PLAYWRIGHT_MODULE){
  checkBrowser().catch(error=>{console.error(error);process.exitCode=1;});
}
