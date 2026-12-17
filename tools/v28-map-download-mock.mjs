import {server} from '../server.mjs';
import {stopEmotion} from '../emotion.mjs';
import {once} from 'node:events';
import {chromium} from 'file:///C:/Users/kraj8/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core/index.mjs';

server.listen(0,'127.0.0.1');await once(server,'listening');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-sandbox','--disable-gpu']});
try{
  const context=await browser.newContext({serviceWorkers:'block'});
  await context.route('**/api/map/tiles/**',route=>route.fulfill({status:200,contentType:'application/x-protobuf',body:Buffer.from([0])}));
  const page=await context.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/#maps`,{waitUntil:'domcontentloaded'});
  await page.locator('#map-canvas').waitFor();
  await page.locator('#map-radius').selectOption('5');
  await page.locator('#map-save').click();
  await page.waitForFunction(()=>!document.querySelector('.map-tools')?.hasAttribute('aria-busy'),null,{timeout:30000});
  const state=await page.evaluate(async()=>({status:document.querySelector('#map-status')?.textContent,count:document.querySelector('#map-count')?.textContent,stored:(await (await caches.open('safeready-map-tiles-v1')).keys()).length,progressHidden:document.querySelector('#map-progress')?.hidden}));
  console.log(JSON.stringify(state));
  if(!state.stored||state.status?.includes('failed')||!state.progressHidden)throw Error('Offline map download did not finish');
  await context.close();
}finally{await browser.close();stopEmotion();await new Promise(resolve=>server.close(resolve));}
