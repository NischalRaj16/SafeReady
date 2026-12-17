import {server} from '../server.mjs';
import {stopEmotion} from '../emotion.mjs';
import {once} from 'node:events';
import {chromium} from 'file:///C:/Users/kraj8/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core/index.mjs';

server.listen(0,'127.0.0.1');await once(server,'listening');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-sandbox','--disable-gpu']});
const origin=`http://127.0.0.1:${server.address().port}`;
const findings=[];
try{
  for(const [theme,width,height] of [['light',390,844],['dark',390,844],['light',1280,900],['dark',1280,900]]){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    await page.addInitScript(value=>localStorage.setItem('sr-theme',value),theme);
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto(origin+'/#home',{waitUntil:'domcontentloaded'});
    await page.locator('#startup-splash').waitFor({state:'detached'});
    await page.screenshot({path:`tools/v28-home-${theme}-${width}.png`,fullPage:true});
    const root=await page.evaluate(()=>({theme:document.documentElement.dataset.theme,overflow:document.documentElement.scrollWidth>innerWidth,help:getComputedStyle(document.querySelector('.choice.help')).backgroundColor}));
    await page.locator('.choice.help').click();
    await page.locator('#situation').fill('The building shook and I cannot reach my family.');
    await page.locator('#situation-form button[type="submit"]').click();
    await page.locator('#result-heading').waitFor();
    await page.screenshot({path:`tools/v28-guidance-${theme}-${width}.png`,fullPage:true});
    const controls=await page.locator('button:visible,a:visible,summary:visible').evaluateAll(items=>items.filter(el=>{const r=el.getBoundingClientRect();return r.width<44||r.height<44}).slice(0,20).map(el=>({text:el.textContent.trim().slice(0,30),size:[Math.round(el.getBoundingClientRect().width),Math.round(el.getBoundingClientRect().height)]})));
    findings.push({theme,width,root,smallControls:controls,errors});
    await page.close();
  }
  for(const theme of ['light','dark']){
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    await page.addInitScript(value=>localStorage.setItem('sr-theme',value),theme);
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto(origin+'/#explore',{waitUntil:'domcontentloaded'});
    await page.locator('#weather .card').waitFor();
    await page.locator('#startup-splash').waitFor({state:'detached'});
    await page.screenshot({path:`tools/v28-explore-${theme}-390.png`,fullPage:true});
    await page.goto(origin+'/#maps',{waitUntil:'domcontentloaded'});
    await page.locator('#map-canvas').waitFor();
    await page.screenshot({path:`tools/v28-map-${theme}-390.png`,fullPage:true});
    const map=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,estimate:document.querySelector('#map-estimate')?.textContent,progress:!!document.querySelector('#map-progress')}));
    await page.locator('.cat-fab').click();
    await page.locator('#popup-report').fill('The ground is shaking and I am scared.');
    await page.locator('.cat-popup-report button[type="submit"]').click();
    await page.locator('.cat-popup-guidance').waitFor({state:'visible'});
    await page.screenshot({path:`tools/v28-assistant-${theme}-390.png`,fullPage:true});
    findings.push({theme,route:'explore/map/assistant',map,errors});
    await page.close();
  }
  const expanded=await browser.newPage({viewport:{width:390,height:844}});
  await expanded.goto(origin+'/#home',{waitUntil:'domcontentloaded'});
  await expanded.addStyleTag({content:'html{font-size:140%!important}'});
  const expandedHome=await expanded.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
  await expanded.goto(origin+'/#guide',{waitUntil:'domcontentloaded'});
  await expanded.addStyleTag({content:'html{font-size:140%!important}'});
  const expandedHelp=await expanded.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
  findings.push({route:'140% text expansion',overflowHome:expandedHome,overflowHelp:expandedHelp});
  await expanded.close();
  console.log(JSON.stringify(findings,null,2));
}finally{await browser.close();stopEmotion();await new Promise(resolve=>server.close(resolve));}
