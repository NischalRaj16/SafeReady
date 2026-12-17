import {server} from '../server.mjs';
import {stopEmotion} from '../emotion.mjs';
import {once} from 'node:events';
import {chromium} from 'file:///C:/Users/kraj8/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core/index.mjs';

server.listen(0,'127.0.0.1');await once(server,'listening');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-sandbox','--disable-gpu']});
try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    window.SpeechRecognition=class{
      start(){setTimeout(()=>{this.onresult?.({resultIndex:0,results:[{isFinal:true,0:{transcript:'The room is shaking now'}}]});this.onend?.();},30);}
      stop(){this.onend?.();}abort(){}
    };
    window.__spoken=[];
    window.speechSynthesis.speak=utterance=>{window.__spoken.push(utterance.text);utterance.onend?.();};
    window.speechSynthesis.cancel=()=>{};
  });
  await page.route('**/api/emotion',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({emotion:'Anxiety',model:'emotion_roberta_base_v2',language:'en'})}));
  await page.goto('http://127.0.0.1:'+server.address().port+'/#home',{waitUntil:'domcontentloaded'});
  await page.locator('.cat-fab').click();
  if(await page.locator('.cat-popup-panel').isHidden())throw Error('Popup did not open');
  if(!(await page.locator('.cat-popup-report-voice button .icon').count()))throw Error('Microphone icon missing');
  if((await page.locator('.cat-popup-report-voice button').innerText()).trim())throw Error('Microphone button has visible text');
  if((await page.locator('.cat-popup-report-voice button').getAttribute('aria-label'))!=='Start voice input')throw Error('Microphone accessible label missing');
  await page.screenshot({path:'tools/ui-popup-open-mobile.png'});
  await page.locator('.cat-popup-report-voice button').click();
  await page.waitForFunction(()=>document.querySelector('#popup-report').value.includes('shaking'));
  await page.locator('.cat-popup-report button[type=submit]').click();
  if(!(await page.locator('.cat-popup-steps').innerText()).toLowerCase().includes('drop'))throw Error('Offline safety step missing');
  if(!(await page.locator('.cat-popup-guidance').evaluate(el=>el.classList.contains('urgent'))))throw Error('Urgent styling missing');
  if(!(await page.locator('.cat-popup-sources a').count()))throw Error('Guidance sources missing');
  await page.locator('.cat-popup-tone').getByText('Anxiety').waitFor();
  await page.locator('#popup-question').fill('What should I do first?');
  await page.locator('#popup-ask').click();
  await page.locator('.cat-popup-assistant p').waitFor({timeout:100000});
  const answer=await page.locator('.cat-popup-assistant p').innerText();
  await page.screenshot({path:'tools/ui-popup-mobile.png'});
  await page.locator('.cat-popup-assistant button').click();
  await page.waitForFunction(()=>window.__spoken.length>0);
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Horizontal overflow');
  await page.locator('.cat-popup-close').click();
  if(!(await page.locator('.cat-popup-panel').isHidden()))throw Error('Popup did not close');
  if(!(await page.locator('.cat-fab').evaluate(el=>el===document.activeElement)))throw Error('Focus did not return to launcher');
  await page.locator('.cat-fab').click();await page.keyboard.press('Escape');
  if(!(await page.locator('.cat-popup-panel').isHidden()))throw Error('Escape did not close popup');
  await page.setViewportSize({width:320,height:700});await page.locator('.cat-fab').click();
  const box=await page.locator('.cat-popup-panel').boundingBox();
  if(!box||box.x<0||box.x+box.width>320||box.y<0||box.y+box.height>700)throw Error('Small-screen popup overflow');
  await page.setViewportSize({width:1280,height:900});await page.screenshot({path:'tools/ui-popup-desktop.png'});
  if(errors.length)throw Error(errors.join('; '));
  console.log('Popup typed and dictated report, offline steps, Lena tone, live AI answer, spoken reply, focus and Escape OK');
  console.log('AI answer:',answer);
}finally{await browser.close();stopEmotion();await new Promise(resolve=>server.close(resolve));}
