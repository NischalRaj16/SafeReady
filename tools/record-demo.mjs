import {server} from '../server.mjs';
import {once} from 'node:events';
import {chromium} from 'file:///C:/Users/kraj8/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core/index.mjs';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

server.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port;
const out=new URL('../demo-recording/',import.meta.url);
await mkdir(out,{recursive:true});
console.log('Warming local emotion model…');
const example='The building shook so hard, I am scared and cannot reach my brother.';
const warm=await fetch(base+'/api/emotion',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({language:'en',text:example})});
console.log('Emotion model',warm.status,await warm.text());
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
const context=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:fileURLToPath(out),size:{width:1280,height:720}}});
const page=await context.newPage();
const errors=[];page.on('pageerror',error=>errors.push(error.message));
const pause=ms=>page.waitForTimeout(ms);
const caption=async text=>{await page.evaluate(value=>{let el=document.getElementById('demo-caption');if(!el){el=document.createElement('div');el.id='demo-caption';el.style.cssText='position:fixed;left:20px;bottom:20px;max-width:760px;z-index:999999;background:#173941ee;color:white;padding:14px 20px;border-radius:10px;font:600 20px/1.35 system-ui,sans-serif;box-shadow:0 4px 24px #0005';document.body.append(el);}el.textContent=value;},text);};
try{
  await page.goto(base+'/#guide');await page.locator('#situation').waitFor();
  await caption('1. Type a situation, then select “Get guidance”');await pause(2000);
  await page.locator('#situation').fill(example);await pause(1200);
  await page.locator('#situation-form button[type=submit]').click();
  await page.locator('#result-heading').waitFor();
  await page.locator('#emotion-result h3').waitFor({timeout:15000});
  console.log('Guidance',await page.locator('#result-heading').innerText(),'emotion',await page.locator('#emotion-result h3').innerText());
  await caption('2. SafeReady shows safety steps first, then an English emotion suggestion');await page.locator('#result').scrollIntoViewIfNeeded();await pause(4000);
  await page.locator('#result a[href="#connect"]').click();await page.locator('#feature').waitFor();
  await caption('3. Edit and review a family message before opening Messages');await pause(2000);
  await page.locator('[data-id=phone]').fill('0912345678');
  await page.locator('[data-id=review]').click();
  console.log('Message review',await page.locator('[data-id=reviewTitle]').innerText());await pause(3500);
  await page.goto(base+'/#guide');await page.locator('a[href="#maps"]').first().click();
  await page.locator('#map-canvas canvas').waitFor({timeout:15000});
  await caption('4. Explore shelters and save a Taiwan map area before travel');await pause(5000);
  await page.goto(base+'/#guide');await page.locator('a[href="#updates"]').first().click();
  await caption('5. Check dated Taiwan bulletins from the original publishers');await pause(4500);
  console.log('Browser errors',errors);
}finally{
  const videoPath=await page.video().path();
  await context.close();await browser.close();await new Promise(resolve=>server.close(resolve));
  console.log('Recording',videoPath);
}
