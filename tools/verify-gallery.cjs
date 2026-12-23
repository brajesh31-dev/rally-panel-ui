const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const root=path.resolve(__dirname,'..');
(async()=>{
 const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://localhost').pathname;const p=path.resolve(root,'.'+(name==='/'?'/index.html':name));if(!p.startsWith(root+path.sep)){res.writeHead(403);res.end();return}fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'}[path.extname(p)]||'application/octet-stream'});res.end(b)})});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const browser=await chromium.launch();try{
 for(const width of [1100,390,320]){const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<500,isMobile:width<500});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.address().port);
 const count=await p.locator('#gallery .component').count();assert.equal(await p.locator('#gallery iframe').count(),count);assert.equal(await p.locator('#gallery-count').textContent(),count+' verified components');
 await p.locator('#gallery-search').fill('zz-no-such-rally-control');assert(await p.locator('#gallery-empty').isVisible());assert.equal(await p.locator('#gallery .component:visible').count(),0);await p.getByRole('button',{name:'Clear',exact:true}).click();await p.waitForFunction(n=>document.querySelectorAll('#gallery .component:not([hidden])').length===n,count);
 const frames=p.locator('#gallery iframe');
 for(let i=0;i<count;i++){
   const locator=frames.nth(i); await locator.scrollIntoViewIfNeeded();
   const element=await locator.elementHandle();const frame=await element.contentFrame();
   assert(frame,'missing live frame');
   await frame.waitForFunction(()=>document.readyState==='complete'&&document.querySelector('main')&&document.images.length>0,{},{timeout:12000});
   assert(await frame.evaluate(async()=>{for(const im of document.images){await im.decode();if(!im.naturalWidth)return false;}return true;}),'missing embedded artwork');
 }
 if(await p.locator('#court-toggle').count()){
   await p.locator('#court-toggle').scrollIntoViewIfNeeded();
   const frame=p.frameLocator('#court-toggle iframe'),control=frame.getByRole('checkbox',{name:'Live notifications'});
   await control.check();assert(await control.isChecked());await control.uncheck();assert(!(await control.isChecked()));
 }
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);await p.close();console.log(width+'px gallery passed');
 }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
