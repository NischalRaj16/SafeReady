import {server} from '../server.mjs';
import {stopEmotion} from '../emotion.mjs';
import {once} from 'node:events';
import {chromium} from 'file:///C:/Users/kraj8/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core/index.mjs';
server.listen(0,'127.0.0.1');await once(server,'listening');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-sandbox','--disable-gpu']});
try{
  for(const [name,width,height] of [['desktop',1280,900],['mobile',390,844]]){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
    await page.goto('http://127.0.0.1:'+server.address().port+'/#home',{waitUntil:'domcontentloaded'});
    await page.locator('.home-cat-card img').waitFor();
    await page.locator('#startup-splash').waitFor({state:'detached'});
    await page.screenshot({path:'tools/ui-home-'+name+'.png',fullPage:true});
    await page.locator('.choice.help').click();
    await page.screenshot({path:'tools/ui-guide-'+name+'.png',fullPage:true});
    await page.close();
  }
}finally{await browser.close();stopEmotion();await new Promise(resolve=>server.close(resolve));}
