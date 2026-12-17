import {server} from '../server.mjs';
import {stopEmotion} from '../emotion.mjs';
import {once} from 'node:events';
import {chromium} from 'file:///C:/Users/kraj8/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core/index.mjs';

server.listen(0,'127.0.0.1');await once(server,'listening');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-sandbox','--disable-gpu']});
try{
  const page=await browser.newPage();
  await page.route('**/api/assist',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({text:'Move to a safe place and follow the steps above.',provider:'browser test',model:'mock'})}));
  await page.addInitScript(()=>{
    window.SpeechRecognition=class{
      start(){setTimeout(()=>{this.onresult?.({resultIndex:0,results:[{isFinal:true,0:{transcript:'The room is shaking now'}}]});this.onend?.();},50);}
      stop(){this.onend?.();}abort(){}
    };
    window.__spoken=[];
    window.speechSynthesis.speak=utterance=>{window.__spoken.push({text:utterance.text,lang:utterance.lang});utterance.onend?.();};
    window.speechSynthesis.cancel=()=>{};
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/#guide',{waitUntil:'domcontentloaded'});
  await page.locator('#voice button').click();
  await page.waitForFunction(()=>document.querySelector('#situation').value.includes('shaking'));
  await page.locator('#situation-form button[type=submit]').click();
  await page.locator('#result-heading').waitFor();
  await page.locator('#cat-question').fill('What should I do next?');
  await page.locator('#read').click();
  await page.waitForFunction(()=>window.__spoken.length>0);
  console.log('Voice to text:',await page.locator('#situation').inputValue());
  console.log('Text to voice:',await page.evaluate(()=>window.__spoken[0].lang+' '+window.__spoken[0].text.slice(0,55)));
  await page.locator('#cat-voice button').click();
  await page.waitForFunction(()=>document.querySelector('#cat-question').value.includes('shaking'));
  console.log('Chat dictation:',await page.locator('#cat-question').inputValue());
  await page.locator('#cat-send').click();
  await page.locator('#cat-answer p').waitFor({timeout:110000});
  console.log('Mock chat reply:',await page.locator('#cat-answer p').innerText());
  await page.locator('#cat-answer button').click();
  await page.waitForFunction(()=>window.__spoken.length>1);
  console.log('Chat reply spoken:',await page.evaluate(()=>window.__spoken[1].text.slice(0,80)));
}finally{await browser.close();stopEmotion();await new Promise(resolve=>server.close(resolve));}
