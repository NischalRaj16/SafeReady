export function mountFirstAid(el,lang='en') {
  const index=lang==='zh'?1:lang==='vi'?2:0;
  const texts=[
    ['Bleeding and emergency phrases','流血與緊急求助語句','Chảy máu và câu nói khẩn cấp'],
    ['Call 119 if bleeding is heavy, will not stop, or the person is seriously injured. Follow the dispatcher’s instructions.','大量出血、血流不止或嚴重受傷時，請撥打 119，並遵照派遣員指示。','Gọi 119 nếu chảy máu nhiều, không cầm được máu hoặc bị thương nặng. Làm theo hướng dẫn của điều phối viên.'],
    ['If nothing is embedded in the wound, press firmly with a clean cloth and maintain pressure. If blood soaks through, add another cloth on top.','傷口沒有異物時，用乾淨布料持續用力按壓；若血液滲出，請在上方再加布料。','Nếu không có vật cắm trong vết thương, dùng vải sạch ép chặt liên tục. Nếu máu thấm qua, đặt thêm vải lên trên.'],
    ['If glass or another object is embedded, do not remove it. Press firmly on either side, avoiding pressure on the object.','若玻璃或其他物品嵌入傷口，請勿拔出。按壓異物兩側，不要壓在異物上。','Nếu có kính hoặc vật khác cắm vào, không rút ra. Ép chặt hai bên, tránh ép lên vật đó.'],
    ['Show this phrase to someone nearby or read it to the dispatcher.','可向附近的人出示，或念給派遣員聽。','Cho người gần đó xem câu này hoặc đọc cho điều phối viên.'],
    ['I need an ambulance. Someone is injured and bleeding.','我需要救護車。有人受傷流血。','Tôi cần xe cấp cứu. Có người bị thương và đang chảy máu.'],
    ['My location is…','我的位置是……','Vị trí của tôi là…'],
    ['Sources for first aid','急救資料來源','Nguồn sơ cứu']
  ].map(row=>row[index]);
  el.innerHTML=`<section class="card stack"><h2>${texts[0]}</h2><div><a class="btn btn-primary" href="tel:119">${index===1?'撥打 119':index===2?'Gọi 119':'Call 119'}</a></div>
    <p>${texts[1]}</p><p>${texts[2]}</p><p>${texts[3]}</p>
    <h3>${texts[4]}</h3><div class="phrase-card"><p lang="zh-Hant">我需要救護車。有人受傷流血。</p><p>Wǒ xūyào jiùhùchē. Yǒu rén shòushāng liúxuè.</p><p>${texts[5]}</p><p lang="zh-Hant">我的位置是……</p><p>Wǒ de wèizhì shì…</p><p>${texts[6]}</p></div>
    <p class="hint">${texts[7]} · <a href="https://www.nhs.uk/conditions/Cuts-and-grazes/" target="_blank" rel="noopener noreferrer">NHS</a> · <a href="https://www.nwas.nhs.uk/services/emergency-advice/heavy-bleeding/" target="_blank" rel="noopener noreferrer">North West Ambulance Service</a></p></section>`;
  return ()=>{};
}
