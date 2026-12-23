const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const functionalOnly = process.argv.includes('--functional-only');

const slug = 'court-toggle';
const files = ['index.html', slug + '.css', slug + '.js', 'center-court.webp', 'README.md', 'LICENSE', 'NOTICE.md', 'verify.cjs', 'package.json'];
const manifest = require('./package.json');
assert.equal(manifest.name, '@brajesh31-dev/rally-' + slug);
assert.equal(manifest.license, 'MIT');
if (!functionalOnly) {
  const artwork = fs.readFileSync(path.join(__dirname, 'center-court.webp'));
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
  const types={'/index.html':'text/html','/court-toggle.js':'text/javascript','/court-toggle.css':'text/css','/center-court.webp':'image/webp'};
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
      const root=page.locator('rally-court-toggle'), input=page.getByRole('checkbox',{name:'Live notifications'});
      const label=page.locator('.court-switch'), board=page.locator('[data-court-board]');
      const ball=page.locator('[data-court-ball]'), status=page.getByRole('status');
      const reset=page.getByRole('button',{name:'Reset signal'});
      const entries=()=>page.locator('form').evaluate(form=>[...new FormData(form).entries()]);
      assert.equal(await input.isChecked(),false);
      assert.deepEqual(await entries(),[]);
      assert.equal(await ball.getAttribute('transform'),'translate(203.000 278.000) rotate(0.000)');
      assert.equal(await board.getAttribute('opacity'),'0.000');
      if(mobile) await label.tap();
      else {await page.keyboard.press('Tab');assert(await input.evaluate(el=>el===document.activeElement));await input.press('Space');}
      assert(await input.isChecked());
      assert.deepEqual(await entries(),[['liveNotifications','on']]);
      assert.equal(await status.textContent(),'Notifications on.');
      const reversed=await root.evaluate(element=>new Promise((resolve,reject)=>{
        const limit=performance.now()+2200, ball=element.querySelector('[data-court-ball]'), input=element.querySelector('input');
        const seek=()=>{
          const before=Number(element.dataset.flight);
          if(before<.32 || before>.87){
            if(performance.now()>limit){reject(Error('Did not sample an in-flight ball'));return;}
            requestAnimationFrame(seek);return;
          }
          const position=ball.getAttribute('transform');
          input.click();
          const after=Number(element.dataset.flight), same=ball.getAttribute('transform')===position;
          const seekBack=()=>{
            const later=Number(element.dataset.flight);
            if(later<before){resolve({before,after,same,later});return;}
            if(performance.now()>limit){reject(Error('Ball did not reverse'));return;}
            requestAnimationFrame(seekBack);
          };
          requestAnimationFrame(seekBack);
        };
        requestAnimationFrame(seek);
      }));
      assert.equal(reversed.before,reversed.after);
      assert(reversed.same && reversed.later<reversed.before);
      assert.equal(await input.isChecked(),false);
      assert.equal(await status.textContent(),'Notifications off.');
      assert.deepEqual(await entries(),[]);
      await page.waitForFunction(()=>document.querySelector('rally-court-toggle').dataset.flight==='0.00000');
      await input.press('Space');
      await page.waitForFunction(()=>document.querySelector('rally-court-toggle').dataset.flight==='1.00000');
      assert.equal(await ball.getAttribute('transform'),'translate(597.000 282.000) rotate(308.000)');
      assert.equal(await board.getAttribute('opacity'),'1.000');
      await input.press('Space');
      await page.waitForFunction(()=>{
        const p=Number(document.querySelector('rally-court-toggle').dataset.flight);
        return p<0.95 && p>0.1;
      });
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.waitForFunction(()=>document.querySelector('rally-court-toggle').dataset.flight==='0.00000');
      assert.equal(await board.getAttribute('opacity'),'0.000');
      await input.press('Space');
      assert.equal(await root.getAttribute('data-flight'),'1.00000');
      assert.equal(await page.locator('.court-track').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
      if(mobile) await reset.tap();else await reset.press('Enter');
      await page.waitForFunction(()=>document.querySelector('rally-court-toggle').dataset.flight==='0.00000');
      assert.deepEqual(await entries(),[]);
      assert.equal(await status.textContent(),'Notifications off.');
      assert.equal(await root.evaluate(el=>el.setChecked(true)),true);
      assert.deepEqual(await entries(),[['liveNotifications','on']]);
      assert.equal(await root.evaluate(el=>el.setChecked('no')),false);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      assert(!requests.some(url=>url.includes('?')));
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(`Court Toggle behavior passed at ${width}px.`);
    }
  }finally{await browser?.close();server.close();}
}
if(!functionalOnly){checkPackage();console.log(slug+': source, artwork and offline pack/install passed');}
else console.log(slug+': source-only run (artwork and pack gates intentionally NOT verified)');
if(functionalOnly || process.argv.includes('--browser') || process.env.PLAYWRIGHT_MODULE){
  checkBrowser().catch(error=>{console.error(error);process.exitCode=1;});
}
