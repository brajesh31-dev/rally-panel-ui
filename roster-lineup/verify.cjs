const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const functionalOnly = process.argv.includes('--functional-only');

const slug = 'roster-lineup';
const files = ['index.html', slug + '.css', slug + '.js', 'roster-lineup.webp', 'README.md', 'LICENSE', 'NOTICE.md', 'verify.cjs', 'package.json'];
const manifest = require('./package.json');
assert.equal(manifest.name, '@brajesh31-dev/rally-' + slug);
assert.equal(manifest.license, 'MIT');
if (!functionalOnly) {
  const artwork = fs.readFileSync(path.join(__dirname, 'roster-lineup.webp'));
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
  const types={'/index.html':'text/html','/roster-lineup.js':'text/javascript','/roster-lineup.css':'text/css','/roster-lineup.webp':'image/webp'};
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
      const roster=page.locator('rally-roster-lineup'), form=page.locator('form');
      const setter=page.getByRole('combobox',{name:'Setter'}),outside=page.getByRole('combobox',{name:'Outside hitter'}),libero=page.getByRole('combobox',{name:'Libero'});
      const apply=page.getByRole('button',{name:'Apply lineup'}),cancel=page.getByRole('button',{name:'Cancel draft'}),undo=page.getByRole('button',{name:'Undo apply'}),reset=page.getByRole('button',{name:'Reset'});
      const start={setter:'mina',outside:'sora',libero:'ren'};
      const swaps={setter:'sora',outside:'mina',libero:'ren'};
      const bench={setter:'sora',outside:'mina',libero:'kai'};
      const draft=()=>roster.locator('.roster-plate').evaluateAll(nodes=>nodes.map(n=>n.dataset.player));
      const entries=()=>form.evaluate(e=>Object.fromEntries(new FormData(e)));
      const check=async expected=>assert.deepEqual(await entries(),Object.fromEntries(Object.entries(expected).map(([key,id])=>[`starters[${key}]`,id])));
      await roster.evaluate(el=>{el.events=[];el.addEventListener('rally-lineup',e=>el.events.push(e.detail));});
      await check(start);
      assert.deepEqual(await draft(),Object.values(start));
      assert(await apply.isDisabled() && await cancel.isDisabled() && await undo.isDisabled());
      await page.keyboard.press('Tab');
      assert(await setter.evaluate(el=>document.activeElement===el));
      if(mobile) await setter.selectOption('sora');else await setter.press('ArrowDown');
      assert.deepEqual(await draft(),Object.values(swaps));
      assert.equal(await outside.inputValue(),'mina');
      assert.equal(await libero.inputValue(),'ren');
      await check(start);
      assert.equal(await roster.locator('[data-roster-phase]').textContent(),'DRAFT');
      assert.equal(await undo.isDisabled(),true);
      if(mobile) await cancel.tap();else await cancel.press('Space');
      assert.deepEqual(await draft(),Object.values(start));
      await check(start);
      assert(await setter.evaluate(el=>document.activeElement===el));
      await setter.selectOption('sora');
      await libero.selectOption('kai');
      assert.deepEqual(await draft(),Object.values(bench));
      assert.equal(new Set(await draft()).size,3);
      await check(start);
      if(mobile) await apply.tap();else await apply.press('Enter');
      await check(bench);
      assert.deepEqual(await roster.evaluate(el=>el.lineup),bench);
      assert.equal(await roster.locator('[data-roster-phase]').textContent(),'CONFIRMED');
      assert(await undo.evaluate(el=>document.activeElement===el));
      await outside.selectOption('noa');
      assert(await undo.isDisabled());
      await cancel.press('Enter');await check(bench);
      await undo.press('Space');await check(start);
      assert.deepEqual(await draft(),Object.values(start));
      assert(await undo.isDisabled());
      const movement=await roster.evaluate(async element=>{
        const pick=element.querySelector('[data-roster-role=setter] select');
        const mina=element.querySelector('[data-player=mina]');
        await Promise.all(element.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{})));
        const original=mina.getBoundingClientRect().top;
        pick.value='sora';pick.dispatchEvent(new Event('change'));
        const forward=mina.getAnimations().length;
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const before=mina.getBoundingClientRect().top;
        pick.value='mina';pick.dispatchEvent(new Event('change'));
        const reverse=mina.getAnimations().length, after=mina.getBoundingClientRect().top;
        await Promise.all(mina.getAnimations().map(a=>a.finished));
        const finish=mina.getBoundingClientRect().top;
        return {original,forward,before,reverse,after,finish};
      });
      assert(movement.forward>0,JSON.stringify(movement));
      assert(Math.abs(movement.before-movement.after)<2,JSON.stringify(movement));
      assert(Math.abs(movement.original-movement.finish)<.5,JSON.stringify(movement));
      await page.emulateMedia({reducedMotion:'reduce'});
      await setter.selectOption('sora');
      assert.equal(await roster.evaluate(el=>el.getAnimations({subtree:true}).length),0);
      await apply.press('Enter');await check(swaps);
      await reset.press('Enter');
      await page.waitForFunction(()=>document.querySelector('rally-roster-lineup').lineup.setter==='mina');
      await check(start);
      assert.deepEqual(await roster.evaluate(el=>el.events),[
        {action:'apply',lineup:bench},{action:'undo',lineup:start},{action:'apply',lineup:swaps},{action:'reset',lineup:start}
      ]);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      assert(!requests.some(url=>url.includes('?')));
      assert.deepEqual(errors,[]);
      if(process.env.ROSTER_SCREENSHOT && width===930) await page.screenshot({path:process.env.ROSTER_SCREENSHOT,fullPage:true});
      await page.close();
      console.log(`Team Roster behavior passed at ${width}px.`);
    }
  }finally{await browser?.close();server.close();}
}
if(!functionalOnly){checkPackage();console.log(slug+': source, artwork and offline pack/install passed');}
else console.log(slug+': source-only run (artwork and pack gates intentionally NOT verified)');
if(functionalOnly || process.argv.includes('--browser') || process.env.PLAYWRIGHT_MODULE){
  checkBrowser().catch(error=>{console.error(error);process.exitCode=1;});
}
