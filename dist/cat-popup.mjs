import {classify} from './engine.mjs';
import {open as revealPanel} from './motion.mjs';
import {mountVoice,canSpeak,speakGuidance,stopGuidance} from './connect.mjs';
import {streamAiChat} from './ai-stream.mjs';
import {reachable,savedGuidanceLabel} from './reachable.mjs';

const words={
  en:{launch:'Chat with Captain Cat',title:'Captain Cat',intro:'Tell me what is happening. Safety steps appear before any AI reply.',emergency:'Call 119',report:'What is happening?',reportHint:'Type in English or Traditional Chinese, or tap the microphone.',steps:'Get safety steps',empty:'Describe your situation first.',now:'Act now',check:'Safety steps',feeling:'Possible emotional tone',emotionNote:'Lena’s English model can be wrong and cannot assess safety.',emotionWait:'Checking emotional tone…',emotionFail:'Emotion check unavailable.',question:'Ask about these steps',ask:'Ask Captain Cat',asking:'Captain Cat is thinking…',questionEmpty:'Type a question first.',read:'Read aloud',full:'Open full safety guide',aiNote:'AI explains the steps above and can be wrong. AI replies use the service selected below; voice input may use your browser’s speech provider.',aiFail:'AI is unavailable. The safety steps above still work.',close:'Close chat',ready:'Start by describing the situation.'},
  zh:{launch:'與貓隊長聊天',title:'貓隊長',intro:'請描述發生的事。安全步驟會先於 AI 回覆顯示。',emergency:'撥打 119',report:'發生了什麼事？',reportHint:'請用英文或繁體中文輸入，或使用語音輸入。',steps:'取得安全步驟',empty:'請先描述目前情況。',now:'立即行動',check:'安全步驟',feeling:'可能的情緒狀態',emotionNote:'Lena 的英文模型可能判斷錯誤，不能評估安全。',emotionWait:'正在檢查情緒語氣…',emotionFail:'無法檢查情緒。',question:'詢問上述步驟',ask:'詢問貓隊長',asking:'貓隊長正在思考…',questionEmpty:'請先輸入問題。',read:'朗讀',full:'開啟完整安全指南',aiNote:'AI 僅解釋上述步驟，仍可能出錯。AI 回覆使用下方選擇的服務；語音輸入可能使用瀏覽器的語音服務。',aiFail:'AI 暫時無法使用。上方安全步驟仍可使用。',close:'關閉聊天',ready:'請先描述目前情況。'},
  vi:{launch:'Trò chuyện với Captain Cat',title:'Captain Cat',intro:'Mô tả tình huống. Các bước an toàn xuất hiện trước câu trả lời AI.',emergency:'Gọi 119',report:'Điều gì đang xảy ra?',reportHint:'Nhập bằng tiếng Anh hoặc tiếng Trung phồn thể, hoặc dùng giọng nói.',steps:'Xem các bước an toàn',empty:'Hãy mô tả tình huống trước.',now:'Hành động ngay',check:'Các bước an toàn',feeling:'Cảm xúc có thể có',emotionNote:'Mô hình tiếng Anh của Lena có thể sai và không đánh giá an toàn.',emotionWait:'Đang kiểm tra cảm xúc…',emotionFail:'Không thể kiểm tra cảm xúc.',question:'Hỏi về các bước này',ask:'Hỏi Captain Cat',asking:'Captain Cat đang suy nghĩ…',questionEmpty:'Hãy nhập câu hỏi trước.',read:'Đọc to',full:'Mở hướng dẫn an toàn',aiNote:'AI giải thích các bước trên và có thể sai. Phản hồi AI dùng dịch vụ chọn bên dưới; nhập bằng giọng nói có thể dùng dịch vụ của trình duyệt.',aiFail:'AI hiện không khả dụng. Các bước an toàn ở trên vẫn dùng được.',close:'Đóng trò chuyện',ready:'Bắt đầu bằng cách mô tả tình huống.'}
};
const examples={
  en:{report:'For example: The ground is shaking and I am scared.',question:'For example: What should I do next?',sources:'Guidance sources',edition:'Built-in guidance · 9 December 2026 edition'},
  zh:{report:'例如：地面正在搖晃，我很害怕。',question:'例如：接下來該做什麼？',sources:'指引來源',edition:'內建指引 · 2026 年 12 月 9 日版'},
  vi:{report:'Ví dụ: The ground is shaking and I am scared.',question:'Ví dụ: Tôi nên làm gì tiếp theo?',sources:'Nguồn hướng dẫn',edition:'Hướng dẫn tích hợp · bản 9 tháng 12 2026'}
};
const aiCopy={
  en:{provider:'AI service',local:'Local Ollama',groq:'Groq online · verified account',onlineNote:'Groq receives your report and question. Turn on memory only if you want reviewed facts used later.',memory:'Use my saved memory',login:'Sign in with a verified email in Account to use Groq.',setup:'Groq is not configured on this server.',crisis:'If you may be in immediate danger, call emergency services now. Captain Cat can continue after these options.',saved:'Reviewed memory saved.',saveFail:'Could not save memory.',review:'Review a memory to save',type:'Type',coping:'Coping strategy',goal:'Goal',save:'Save reviewed choice',choose:'Choose one item first.'},
  zh:{provider:'AI 服務',local:'本機 Ollama',groq:'Groq 線上服務 · 需驗證帳戶',onlineNote:'Groq 會收到您的描述與問題。只有同意後才會使用已儲存的記憶。',memory:'使用我儲存的記憶',login:'請先在帳戶頁面以已驗證的電子郵件登入。',setup:'伺服器尚未設定 Groq。',crisis:'若有立即危險，請立即聯絡緊急服務。貓隊長可在顯示選項後繼續回應。',saved:'已儲存您確認的記憶。',saveFail:'無法儲存記憶。',review:'確認要儲存的記憶',type:'類型',coping:'應對方法',goal:'目標',save:'儲存確認的選項',choose:'請先選擇一項。'},
  vi:{provider:'Dịch vụ AI',local:'Ollama cục bộ',groq:'Groq trực tuyến · cần tài khoản xác minh',onlineNote:'Groq nhận mô tả và câu hỏi của bạn. Chỉ bật bộ nhớ nếu bạn muốn dùng thông tin đã duyệt sau này.',memory:'Dùng thông tin đã lưu',login:'Đăng nhập tài khoản đã xác minh trong mục Tài khoản để dùng Groq.',setup:'Groq chưa được cấu hình trên máy chủ.',crisis:'Nếu bạn đang gặp nguy hiểm, hãy gọi dịch vụ khẩn cấp ngay. Captain Cat có thể tiếp tục sau khi hiện các lựa chọn.',saved:'Đã lưu mục bạn xác nhận.',saveFail:'Không thể lưu bộ nhớ.',review:'Xem lại mục cần lưu',type:'Loại',coping:'Cách đối phó',goal:'Mục tiêu',save:'Lưu mục đã duyệt',choose:'Hãy chọn một mục trước.'}
};
const memoryChoices={coping:[['slow_breathing','Slow breathing'],['five_senses_grounding','Five senses grounding'],['contact_trusted_person','Contact a trusted person'],['move_to_safe_place','Move to a safe place']],goal:[['practice_grounding','Practice grounding'],['prepare_emergency_plan','Prepare an emergency plan'],['contact_support_person','Contact a support person'],['check_official_alerts','Check official alerts']]};

export function mountCatPopup(host,language='en'){
  const lang=['zh','vi'].includes(language)?language:'en',t=words[lang],example=examples[lang],ai=aiCopy[lang];
  const avatar=emotion=>`./assets/captain-cat-${({Calm:'calm',Anger:'anger',Sadness:'sadness',Anxiety:'anxiety',Panic:'panic'})[emotion]||'happy'}.png`;
  host.innerHTML=`<button class="cat-fab" type="button" aria-label="${t.launch}" aria-expanded="false" aria-controls="cat-popup-panel"><img src="./assets/captain-cat-3d.png" alt="" width="45" height="45"><span class="cat-fab-long" aria-hidden="true">${t.launch}</span><span class="cat-fab-short" aria-hidden="true">${{en:'Chat',zh:'聊天',vi:'Chat'}[lang]}</span></button>
    <section class="cat-popup-panel" id="cat-popup-panel" role="dialog" aria-modal="false" aria-labelledby="cat-popup-title" hidden>
      <div class="cat-popup-head"><img class="cat-popup-mood" src="./assets/captain-cat-emotions.gif" alt="" width="52" height="52"><div><h2 id="cat-popup-title">${t.title}</h2><small>${t.intro}</small></div><button class="cat-popup-close" type="button" aria-label="${t.close}">×</button></div>
      <div class="cat-popup-body"><a class="cat-popup-emergency" href="tel:119">${t.emergency}</a>
        <form class="cat-popup-report"><label for="popup-report">${t.report}</label><textarea id="popup-report" maxlength="2000" rows="3" aria-describedby="popup-report-hint" placeholder="${example.report}"></textarea><small id="popup-report-hint">${t.reportHint}</small><div class="cat-popup-report-voice"></div><button class="btn btn-primary" type="submit">${t.steps}</button></form>
        <p class="cat-popup-status" role="status"></p><div class="cat-popup-guidance" hidden></div>
        <div class="cat-popup-chat" hidden><label for="popup-question">${t.question}</label><textarea id="popup-question" maxlength="1000" rows="2" placeholder="${example.question}"></textarea><div class="cat-popup-question-voice"></div><label for="popup-provider">${ai.provider}</label><select id="popup-provider">${reachable.localAi?`<option value="local">${ai.local}</option>`:''}<option value="groq">${ai.groq}</option></select><div class="cat-popup-online" hidden><p class="hint">${ai.onlineNote}</p><label class="cat-popup-memory-toggle"><input id="popup-memory" type="checkbox"> ${ai.memory}</label></div><button class="btn" type="button" id="popup-ask">${t.ask}</button><p class="cat-popup-ai-status" role="status"></p><div class="cat-popup-messages" aria-live="polite"></div><details class="cat-popup-memory-review" hidden><summary>${ai.review}</summary><label>${ai.type} <select id="popup-memory-type"><option value="coping">${ai.coping}</option><option value="goal">${ai.goal}</option></select></label><select id="popup-memory-choice" aria-label="${ai.review}"></select><button class="btn" type="button" id="popup-memory-save">${ai.save}</button><p id="popup-memory-status" role="status"></p></details><small id="popup-ai-note">${t.aiNote}</small><a class="cat-popup-account" href="#account" hidden>${ai.login}</a></div>
        <a class="cat-popup-full" href="#guide">${t.full}</a></div></section>`;
  const one=s=>host.querySelector(s),launch=one('.cat-fab'),panel=one('.cat-popup-panel'),report=one('#popup-report'),question=one('#popup-question');
  const status=one('.cat-popup-status'),guidance=one('.cat-popup-guidance'),chat=one('.cat-popup-chat'),messages=one('.cat-popup-messages');
  let reportText='',result=null,emotion='',emotionAbort,chatAbort,emotionSequence=0,chatHistory=[],memoryBusy=false,chatBusy=false;
  let stopReportVoice=()=>{},stopQuestionVoice=()=>{};
  function stopInputs(){stopReportVoice();stopQuestionVoice();stopReportVoice=stopQuestionVoice=()=>{};stopGuidance();}
  function open(){panel.hidden=false;launch.setAttribute('aria-expanded','true');revealPanel(panel);stopReportVoice=mountVoice(one('.cat-popup-report-voice'),report,lang==='vi'?'en':lang);stopQuestionVoice=mountVoice(one('.cat-popup-question-voice'),question,lang);(result?guidance.querySelector('h3'):report).focus();}
  function close(){panel.hidden=true;launch.setAttribute('aria-expanded','false');stopInputs();chatAbort?.abort();launch.focus();}
  launch.onclick=()=>panel.hidden?open():close();
  one('.cat-popup-close').onclick=close;
  one('.cat-popup-full').onclick=()=>close();
  const onKey=event=>{if(event.key==='Escape'&&!panel.hidden)close();};document.addEventListener('keydown',onKey);
  report.addEventListener('input',()=>{if(report.value.trim()===reportText)return;result=null;emotion='';chatHistory=[];one('.cat-popup-mood').src='./assets/captain-cat-emotions.gif';emotionSequence++;emotionAbort?.abort();chatAbort?.abort();guidance.replaceChildren();guidance.hidden=true;chat.hidden=true;messages.replaceChildren();status.textContent='';delete status.dataset.error;});
  one('.cat-popup-report').onsubmit=event=>{
    event.preventDefault();
    const text=report.value.trim();if(!text){status.textContent=t.empty;status.dataset.error='true';report.focus();return;}
    reportText=text;result=classify(text,lang==='zh'?'zh':'en');emotion='';chatHistory=[];one('.cat-popup-mood').src='./assets/captain-cat-emotions.gif';emotionSequence++;emotionAbort?.abort();chatAbort?.abort();messages.replaceChildren();guidance.replaceChildren();guidance.classList.toggle('urgent',result.urgency==='immediate');
    const title=document.createElement('h3');title.textContent=result.urgency==='immediate'?t.now:t.check;title.tabIndex=-1;
    const list=document.createElement('ol');list.className='cat-popup-steps';
    for(const step of result.steps){const item=document.createElement('li');item.textContent=step;list.append(item);}
    guidance.append(title,list);
    if(result.support){const support=document.createElement('p');support.className='cat-popup-support';support.textContent=result.support;guidance.append(support);}
    if(result.sources.length){const sources=document.createElement('details');sources.className='cat-popup-sources';const summary=document.createElement('summary');summary.textContent=example.sources;const edition=document.createElement('p');edition.className='hint';edition.textContent=example.edition;const links=document.createElement('ul');for(const source of result.sources){const item=document.createElement('li'),link=document.createElement('a');link.textContent=source.title;link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';item.append(link);links.append(item);}sources.append(summary,edition,links);guidance.append(sources);}
    if(canSpeak()){const read=document.createElement('button');read.type='button';read.className='btn';read.textContent=t.read;read.onclick=()=>speakGuidance(result.steps.join(' '),lang);guidance.append(read);}
    const tone=document.createElement('p');tone.className='cat-popup-tone';guidance.append(tone);
    guidance.hidden=false;chat.hidden=false;status.textContent='';delete status.dataset.error;title.focus();
    if(lang==='en'){
      const sequence=emotionSequence;emotionAbort=new AbortController();tone.textContent=t.emotionWait;
      fetch('/api/emotion',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,language:lang==='zh'?'zh':lang==='vi'?'vi':'en'}),signal:emotionAbort.signal})
        .then(response=>{if(!response.ok)throw Error();return response.json();})
        .then(data=>{if(sequence===emotionSequence&&tone.isConnected&&['Calm','Anger','Sadness','Anxiety','Panic'].includes(data.emotion)){emotion=data.emotion;one('.cat-popup-mood').src=avatar(emotion);tone.textContent=`${t.feeling}: ${emotion}. ${t.emotionNote}`;}})
        .catch(()=>{if(sequence===emotionSequence&&tone.isConnected&&!emotionAbort.signal.aborted)tone.textContent=t.emotionFail;});
    }
  };
  const provider=one('#popup-provider'),memory=one('#popup-memory'),review=one('.cat-popup-memory-review'),type=one('#popup-memory-type'),choice=one('#popup-memory-choice');
  function updateChoice(){choice.replaceChildren();const first=document.createElement('option');first.value='';first.textContent=ai.choose;choice.append(first);for(const [value,label] of memoryChoices[type.value]){const option=document.createElement('option');option.value=value;option.textContent=label;choice.append(option);}}
  function updateProvider(){const online=provider.value==='groq';one('.cat-popup-online').hidden=!online;review.hidden=!online||!memory.checked;one('#popup-ai-note').textContent=online?ai.onlineNote:t.aiNote;one('.cat-popup-account').hidden=true;}
  provider.onchange=()=>{chatHistory=[];updateProvider();};memory.onchange=updateProvider;type.onchange=updateChoice;updateChoice();updateProvider();
  one('.cat-popup-account').onclick=()=>close();
  one('#popup-memory-save').onclick=async()=>{
    const note=one('#popup-memory-status');if(memoryBusy)return;if(!choice.value){note.textContent=ai.choose;return;}
    const button=one('#popup-memory-save');memoryBusy=true;button.setAttribute('aria-busy','true');note.textContent='';
    try{const response=await fetch('/api/memory',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({memoryOptIn:memory.checked,type:type.value,value:choice.value})});if(!response.ok)throw Error();note.textContent=ai.saved;choice.value='';}
    catch{note.textContent=ai.saveFail;}finally{memoryBusy=false;button.removeAttribute('aria-busy');}
  };
  one('#popup-ask').onclick=async()=>{
    const ask=one('#popup-ask'),replyStatus=one('.cat-popup-ai-status'),prompt=question.value.trim();if(chatBusy)return;
    if(!result){status.textContent=t.empty;status.dataset.error='true';report.focus();return;}
    if(!prompt){replyStatus.textContent=t.questionEmpty;question.focus();return;}
    const userBubble=document.createElement('p');userBubble.className='cat-popup-user';userBubble.textContent=prompt;messages.append(userBubble);
    chatBusy=true;ask.setAttribute('aria-busy','true');replyStatus.textContent=t.asking;chatAbort?.abort();chatAbort=new AbortController();
    try{
      const bubble=document.createElement('div');bubble.className='cat-popup-assistant';const picture=document.createElement('img');picture.className='cat-popup-reply-avatar';picture.src=avatar(emotion);picture.alt='';picture.width=45;picture.height=45;const text=document.createElement('p');bubble.append(picture,text);
      let answer='';
      if(provider.value==='groq'){
        const sent=`Safety report: ${reportText.slice(0,850)}\nQuestion: ${prompt.slice(0,850)}`;
        await streamAiChat({message:sent,history:chatHistory,memoryOptIn:memory.checked,signal:chatAbort.signal,onEvent:(name,data)=>{
          if(name==='crisis'){
            const urgent=document.createElement('div');urgent.className='cat-popup-crisis';const title=document.createElement('strong');title.textContent=ai.crisis;urgent.append(title);for(const call of data.calls||[]){if(!/^(119|110|1925)$/.test(call.number))continue;const link=document.createElement('a');link.href='tel:'+call.number;link.textContent=call.label+' '+call.number;urgent.append(link);}messages.append(urgent);urgent.scrollIntoView({block:'nearest'});
          }
          if(name==='token'&&typeof data.text==='string'){if(!bubble.isConnected)messages.append(bubble);answer+=data.text;text.textContent=answer;bubble.scrollIntoView({block:'nearest'});}
          if(name==='error')replyStatus.textContent=t.aiFail;
        }});
        if(answer)chatHistory.push({role:'user',content:sent.slice(0,1000)},{role:'assistant',content:answer.slice(0,1000)});
        chatHistory=chatHistory.slice(-10);
      }else{
        const response=await fetch('/api/assist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'chat',provider:'local',language:lang==='zh'?'繁體中文':lang==='vi'?'Tiếng Việt':'English',report:reportText,reportLanguage:lang==='zh'?'zh':'en',question:prompt,emotion}),signal:chatAbort.signal});
        if(!response.ok)throw Error();const data=await response.json();if(typeof data.text!=='string'||!data.text.trim())throw Error();answer=data.text;text.textContent=answer;
        // Say where it came from. The server falls back to saved guidance when no model is
        // reachable, and an unlabelled fallback reads as an AI answer that it is not.
        const origin=document.createElement('small');origin.className='hint';
        origin.textContent=data.model==='safeready-local-guide'?savedGuidanceLabel(lang):`AI · ${data.provider}`;
        bubble.append(origin);messages.append(bubble);
      }
      if(answer&&canSpeak()){const read=document.createElement('button');read.type='button';read.className='btn';read.textContent=t.read;read.onclick=()=>speakGuidance(answer,lang);bubble.append(read);}
      question.value='';replyStatus.textContent='';
    }catch(error){if(!chatAbort.signal.aborted){replyStatus.textContent=error.message==='sign_in_required'?ai.login:error.message==='ai_unconfigured'?ai.setup:t.aiFail;one('.cat-popup-account').hidden=error.message!=='sign_in_required';}}
    finally{chatBusy=false;if(ask.isConnected)ask.removeAttribute('aria-busy');}
  };
  return()=>{emotionSequence++;emotionAbort?.abort();chatAbort?.abort();stopInputs();document.removeEventListener('keydown',onKey);host.replaceChildren();};
}
