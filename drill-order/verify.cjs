const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const functionalOnly = process.argv.includes('--functional-only');

const slug = 'drill-order';
const files = ['index.html', slug + '.css', slug + '.js', 'drill-circuit.webp', 'README.md', 'LICENSE', 'NOTICE.md', 'verify.cjs', 'package.json'];
const manifest = require('./package.json');
assert.equal(manifest.name, '@brajesh31-dev/rally-' + slug);
assert.equal(manifest.license, 'MIT');
if (!functionalOnly) {
  const artwork = fs.readFileSync(path.join(__dirname, 'drill-circuit.webp'));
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
  const types={'/index.html':'text/html','/drill-order.js':'text/javascript','/drill-order.css':'text/css','/drill-circuit.webp':'image/webp'};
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
      const comp=page.locator('rally-drill-order'),form=page.locator('form'),list=page.getByRole('list',{name:'Workout drill order'});
      const row=id=>list.locator(`[data-drill-item="${id}"]`),handle=id=>row(id).locator('[data-drill-handle]');
      const initial=['footwork','passing','serve','cooldown'];
      const draft=()=>list.locator('[data-drill-item]').evaluateAll(rows=>rows.map(el=>el.dataset.drillItem));
      const entries=()=>form.evaluate(el=>[...new FormData(el).getAll('drills[]')]);
      const confirm=async expected=>{assert.deepEqual(await comp.evaluate(el=>el.order),expected);assert.deepEqual(await entries(),expected);};
      const undo=page.getByRole('button',{name:'Undo reorder'}),reset=page.getByRole('button',{name:'Reset order'});
      await comp.evaluate(el=>{el.events=[];el.addEventListener('rally-drill-order',e=>el.events.push(e.detail));});
      await confirm(initial);
      await page.keyboard.press('Tab');assert(await handle('footwork').evaluate(el=>document.activeElement===el));
      await handle('footwork').press('Space');
      await handle('footwork').press('ArrowDown');
      await handle('footwork').press('ArrowDown');
      assert.deepEqual(await draft(),['passing','serve','footwork','cooldown']);
      assert(await handle('footwork').evaluate(el=>document.activeElement===el));
      await confirm(initial);
      await handle('footwork').press('Escape');
      assert.deepEqual(await draft(),initial);
      await handle('passing').press('Enter');await handle('passing').press('End');await handle('passing').press('Space');
      const byKeyboard=['footwork','serve','cooldown','passing'];
      await confirm(byKeyboard);
      await undo.press('Enter');await confirm(initial);
      const drag=async(key,target,abort)=>{
        await comp.evaluate(el=>Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{}))));
        const grip=await handle(key).boundingBox(),goal=await row(target).boundingBox();
        const x=grip.x+grip.width/2,y=grip.y+grip.height/2,dest=goal.y+goal.height*.7;
        if(mobile){
          const cdp=await page.context().newCDPSession(page);
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
          for(let step=1;step<=5;step++) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+(dest-y)*step/5}]});
          assert.equal(await handle(key).getAttribute('aria-pressed'),'true');
          await confirm(initial);
          await cdp.send('Input.dispatchTouchEvent',{type:abort?'touchCancel':'touchEnd',touchPoints:[]});
          await cdp.detach();
        }else{
          await page.mouse.move(x,y);await page.mouse.down();
          await page.mouse.move(x,dest,{steps:5});
          assert.equal(await handle(key).getAttribute('aria-pressed'),'true');
          await confirm(initial);
          if(abort) await page.keyboard.press('Escape');
          await page.mouse.up();
        }
      };
      await drag('footwork','cooldown',true);
      assert.deepEqual(await draft(),initial);
      await confirm(initial);
      await drag('footwork','cooldown',false);
      const byPointer=['passing','serve','cooldown','footwork'];
      assert.deepEqual(await draft(),byPointer);
      await confirm(byPointer);
      assert(await handle('footwork').evaluate(el=>document.activeElement===el));
      await comp.evaluate(el=>Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{}))));
      if(mobile){
        // Keep this a discrete tap, outside Chrome's short post-drag
        // compatibility-click suppression window in touch emulation.
        await page.waitForTimeout(450);
        const box=await reset.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
        const cdp=await page.context().newCDPSession(page);
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await cdp.detach();
      }else await reset.press('Enter');
      await page.waitForFunction(()=>document.querySelector('rally-drill-order').order[0]==='footwork',null,{timeout:2500});
      assert.deepEqual(await draft(),initial);await confirm(initial);
      await handle('passing').press('Space');await handle('passing').press('ArrowDown');await handle('passing').press('Tab');
      assert.deepEqual(await draft(),initial);await confirm(initial);
      const movement=await comp.evaluate(async el=>{
        const handle=el.querySelector('[data-drill-item=footwork] button'), item=handle.parentElement;
        await Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{})));
        const y=()=>item.getBoundingClientRect().top;
        const key=k=>handle.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
        const original=y();key(' ');key('ArrowDown');
        const forward=item.getAnimations().length;
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const before=y();key('Escape');const after=y();
        await Promise.all(item.getAnimations().map(a=>a.finished));
        return {original,before,after,end:y(),forward};
      });
      assert(movement.forward>0 && Math.abs(movement.before-movement.after)<2 && Math.abs(movement.original-movement.end)<.5,JSON.stringify(movement));
      await page.emulateMedia({reducedMotion:'reduce'});
      await handle('footwork').press('Space');await handle('footwork').press('ArrowDown');
      assert.equal(await comp.evaluate(el=>el.getAnimations({subtree:true}).length),0);
      await page.getByRole('button',{name:'Cancel move'}).press('Enter');
      await confirm(initial);
      assert.deepEqual(await comp.evaluate(el=>el.events),[
        {action:'move',order:byKeyboard},{action:'undo',order:initial},{action:'move',order:byPointer},{action:'reset',order:initial}
      ]);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      assert(!requests.some(url=>url.includes('?')));
      assert.deepEqual(errors,[]);
      if(process.env.DRILL_SCREENSHOT && width===930) await page.screenshot({path:process.env.DRILL_SCREENSHOT,fullPage:true});
      await page.close();
      console.log(`Drill Order behavior passed at ${width}px.`);
    }
  }finally{await browser?.close();server.close();}
}
if(!functionalOnly){checkPackage();console.log(slug+': source, artwork and offline pack/install passed');}
else console.log(slug+': source-only run (artwork and pack gates intentionally NOT verified)');
if(functionalOnly || process.argv.includes('--browser') || process.env.PLAYWRIGHT_MODULE){
  checkBrowser().catch(error=>{console.error(error);process.exitCode=1;});
}
