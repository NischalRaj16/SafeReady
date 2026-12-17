import {server} from '../server.mjs';
import {once} from 'node:events';
import {chromium} from 'file:///C:/Users/kraj8/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core/index.mjs';

server.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
try{
  const page=await browser.newPage();const errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.url().includes('/api/map/tiles/')&&r.status()!==200)errors.push('tile '+r.status()+' '+r.url());});
  await page.goto(base+'/#maps');
  await page.locator('#map-canvas canvas').waitFor({timeout:20000});
  await page.waitForTimeout(3000);
  console.log(JSON.stringify({title:await page.title(),canvas:await page.locator('#map-canvas canvas').count(),save:await page.locator('#map-save').isVisible(),shelterSource:await page.evaluate(()=>!!document.querySelector('#map-canvas canvas')),status:await page.locator('#map-status').innerText(),errors}));
  await page.screenshot({path:'tools/map-smoke.png',fullPage:true});
  await page.locator('#map-radius').selectOption('5');
  await page.locator('#map-save').click();
  await page.waitForFunction(()=>!document.querySelector('.map-tools')?.hasAttribute('aria-busy'),null,{timeout:120000});
  const saved={status:await page.locator('#map-status').innerText(),count:await page.locator('#map-count').innerText(),errors};
  await page.context().setOffline(true);
  await page.reload();
  await page.locator('#map-canvas canvas').waitFor({timeout:15000});
  await page.waitForTimeout(2000);
  await page.screenshot({path:'tools/map-offline-smoke.png',fullPage:true});
  console.log(JSON.stringify({saved,offline:{network:await page.locator('#map-network').innerText(),count:await page.locator('#map-count').innerText(),canvas:await page.locator('#map-canvas canvas').count(),errors}}));
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
