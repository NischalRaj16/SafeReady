import {server} from '../server.mjs';
import {stopEmotion} from '../emotion.mjs';
import {once} from 'node:events';
import {chromium} from 'file:///C:/Users/kraj8/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core/index.mjs';

server.listen(0,'127.0.0.1');await once(server,'listening');
const root=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-sandbox','--disable-gpu']});
try{
  for(const [label,width,height] of [['phone',390,844],['desktop',1280,900]]){
    const context=await browser.newContext({viewport:{width,height}});
    const page=await context.newPage();
    await page.goto(root+'/?preview=v29#home',{waitUntil:'domcontentloaded'});
    await page.locator('#startup-splash').waitFor({state:'detached'});
    await page.waitForFunction(()=>document.querySelector('#offline-state')?.textContent?.includes('Offline guide ready'),null,{timeout:15000}).catch(()=>{});
    await page.waitForFunction(()=>!/Checking Taipei weather|正在查詢臺北天氣/.test(document.querySelector('#home-weather')?.textContent||''),null,{timeout:15000});
    const home=await page.evaluate(()=>({version:document.querySelector('footer')?.textContent,cat:document.querySelector('.home-cat-card img')?.naturalWidth,weather:document.querySelector('#home-weather strong')?.textContent}));
    await page.screenshot({path:`tools/v29-live-home-${label}.png`,fullPage:true});
    await page.locator('.choice.help').click();
    await page.locator('#situation').fill('The ground shook and I cannot reach my family.');
    await page.locator('#situation-form button[type="submit"]').click();
    await page.locator('#result-heading').waitFor();
    await page.screenshot({path:`tools/v29-live-guidance-${label}.png`,fullPage:true});
    await page.goto(root+'/?preview=v29#updates',{waitUntil:'domcontentloaded'});
    await page.locator('#feature .card').first().waitFor();
    await page.waitForFunction(()=>!document.querySelector('#feature')?.textContent?.includes('Checking publishers'),null,{timeout:15000}).catch(()=>{});
    await page.screenshot({path:`tools/v29-live-updates-${label}.png`,fullPage:true});
    console.log(JSON.stringify({label,home,updates:(await page.locator('#feature').innerText()).slice(0,420)}));
    if(label==='phone'){
      await page.goto(root+'/?preview=v29#maps',{waitUntil:'domcontentloaded'});
      await page.locator('#map-canvas canvas').waitFor({timeout:15000});
      await page.waitForTimeout(2200);
      await page.screenshot({path:'tools/v29-live-map-phone.png',fullPage:true});
      await page.locator('.cat-fab').click();
      await page.screenshot({path:'tools/v29-live-cat-chat-phone.png',fullPage:true});
      console.log(JSON.stringify({label:'map',status:await page.locator('#map-status').innerText(),tiles:await page.locator('#map-count').innerText()}));
    }
    await context.close();
  }
}finally{await browser.close();stopEmotion();await new Promise(resolve=>server.close(resolve));}
