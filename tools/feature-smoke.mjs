import {server} from '../server.mjs';import {stopEmotion} from '../emotion.mjs';import {once} from 'node:events';
import {chromium} from 'file:///C:/Users/kraj8/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core/index.mjs';
server.listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
try{const context=await browser.newContext({permissions:['geolocation'],geolocation:{latitude:23.5,longitude:120.8}});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/#guide');await page.locator('#situation').fill('The building shook and I cannot reach my brother.');await page.locator('#situation-form button[type=submit]').click();await page.locator('#result-heading').waitFor();console.log('text',await page.locator('.tags').innerText());
  console.log('voice API',await page.evaluate(()=>Boolean(window.SpeechRecognition||window.webkitSpeechRecognition)));
  await page.locator('#voice button').click();await page.waitForTimeout(3500);console.log('voice status',await page.locator('#voice [role=status]').innerText());
  await page.goto(base+'/#profile');await page.locator('#profile-age').fill('22');await page.locator('#profile-role').selectOption('student');await page.locator('#profile-save').click();console.log('profile',await page.locator('#profile-summary').innerText());
  await page.goto(base+'/#maps');await page.locator('#map-track').waitFor();await page.locator('#map-track').click();await page.locator('#map-gps').getByText('GPS').waitFor({timeout:15000});console.log('gps',await page.locator('#map-gps').innerText());await page.locator('#map-track').click();
  await page.goto(base+'/#updates');await page.locator('#map-gps').count();await page.locator('text=Taiwan weather').first().waitFor({timeout:15000});await page.waitForTimeout(4000);console.log('weather',await page.locator('section.card').first().innerText());console.log('errors',errors);
}finally{await browser.close();stopEmotion();await new Promise(r=>server.close(r));}
