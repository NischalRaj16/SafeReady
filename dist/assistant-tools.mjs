let requestedTranslation='';
export function prepareTranslation(text){requestedTranslation=String(text).slice(0,3500);}
export function mountAssistant(el,lang,mode){
  const zh=lang==='zh',t=(a,b)=>zh?b:a,support=mode==='support',abort=new AbortController();
  el.innerHTML=`<section class="card stack"><h2>${support?t('Emotional check-in','情緒關懷'):t('Translate a message or bulletin','翻譯訊息或公告')}</h2>
  ${support?`<label><input type="checkbox" id="safe"> ${t('I am out of immediate danger','我已脫離眼前危險')}</label><label>${t('How do you feel?','目前的感受')} <select id="mood">${['frightened','overwhelmed','lonely','shaken'].map((s,i)=>'<option value="'+s+'">'+(zh?['害怕','不知所措','孤單','心有餘悸'][i]:s)+'</option>').join('')}</select></label>`:`<label>${t('Original text','原文')}<textarea maxlength="3500"></textarea></label>`}
  <label>${t('Response language (type any language name)','回覆語言（可輸入語言名稱）')}<input class="field" id="target" list="langs" maxlength="60" value="${zh?'繁體中文':'English'}"><datalist id="langs">${['English','繁體中文','Tiếng Việt','日本語','한국어','हिन्दी','Bahasa Indonesia','Thai','Filipino','French','Spanish','Arabic'].map(s=>'<option>'+s+'</option>').join('')}</datalist></label>
  <label>${t('Model service','模型服務')} <select id="provider"><option value="groq" selected>Groq</option><option value="gemini">Google Gemini</option><option value="local">Local Ollama</option></select></label>
  <small>${t('Local uses this computer. Machine translations may contain errors. Keep the original when speaking with a dispatcher.','本機模式使用此電腦。機器翻譯可能有誤。與救援人員通話時請保留原文。')}</small><button class="btn btn-primary">${t('Generate','產生')}</button><p role="status"></p></section>`;
  const $=s=>el.querySelector(s);
  if(!support && requestedTranslation){$('textarea').value=requestedTranslation;requestedTranslation='';}
  if(lang==='vi')$('#target').value='Tiếng Việt';
  $('button').onclick=async()=>{
    const out=$('[role=status]'),button=$('button'),input={mode:support?'support':'translate',language:$('#target').value.trim(),provider:$('#provider').value};
    if(support){input.safe=$('#safe').checked;input.mood=$('#mood').value;if(!input.safe){out.textContent=t('Use the safety guide first. Call 119 if you need urgent rescue.','請先查看安全指南；若需緊急救援請撥 119。');return;}}
    else{input.text=$('textarea').value.trim();if(!input.text){$('textarea').focus();return;}}
    button.disabled=true;out.textContent=t('Generating…','產生中…');
    try{const response=await fetch('/api/assist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal:abort.signal});if(!response.ok)throw Error();const data=await response.json();out.textContent=data.text+' · '+data.provider;}
    catch{out.textContent=t('Generation unavailable. Check the model service or try again.','無法產生回覆，請檢查模型服務或重試。')+(support?t(' For now, notice one thing around you and consider checking in with someone you trust.',' 留意身邊一件事，也可以與信任的人聯絡。'):'');}finally{button.disabled=false;}
  };return ()=>abort.abort();
}
