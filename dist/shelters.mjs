import { shelterMap } from './map.mjs';
import { shelterActions } from './disaster-flow.mjs';
const areas = {
  taipei:'臺北', 'new taipei':'新北', keelung:'基隆', taoyuan:'桃園', hsinchu:'新竹', miaoli:'苗栗', taichung:'臺中',
  changhua:'彰化', nantou:'南投', yunlin:'雲林', chiayi:'嘉義', tainan:'臺南', kaohsiung:'高雄', pingtung:'屏東',
  yilan:'宜蘭', hualien:'花蓮', taitung:'臺東', penghu:'澎湖', kinmen:'金門', matsu:'連江', lienchiang:'連江'
};
export function distanceKm(lat,lon,bLat,bLon) {
  const rad = Math.PI/180;
  const a = Math.sin((bLat-lat)*rad/2)**2 + Math.cos(lat*rad)*Math.cos(bLat*rad)*Math.sin((bLon-lon)*rad/2)**2;
  return 12742*Math.asin(Math.min(1,Math.sqrt(a)));
}
export function bearingDegrees(lat,lon,bLat,bLon) {
  const rad=Math.PI/180, delta=(bLon-lon)*rad;
  const y=Math.sin(delta)*Math.cos(bLat*rad);
  const x=Math.cos(lat*rad)*Math.sin(bLat*rad)-Math.sin(lat*rad)*Math.cos(bLat*rad)*Math.cos(delta);
  return (Math.atan2(y,x)/rad+360)%360;
}
const normalize = s => s.normalize('NFKC').toLowerCase().replaceAll('台','臺').trim();
export function searchShelters(rows,query,position) {
  const key=normalize(query);
  const term=Object.hasOwn(areas,key)?areas[key]:key;
  const found = rows.filter(r=>[r[0],r[1],r[2]].some(field=>normalize(field).includes(term)))
    .map(row=>({row,km:position?distanceKm(position.latitude,position.longitude,row[3],row[4]):null}));
  if(position)found.sort((a,b)=>a.km-b.km);
  return found;
}
export function mountShelters(el,lang) {
  const zh=lang==='zh', t=(en,cn)=>zh?cn:en;
  el.innerHTML=`<section class="card stack directory">
    <h2>${t('Earthquake shelter listings','地震避難收容處所名錄')}</h2>
    <p>${t('Confirm with local authorities before traveling. A listing does not establish that a site is open, has space, or can be reached safely. Distance and direction are straight-line estimates, not a safe route.','前往前請向當地政府確認開設情形、容量及路線安全。方向與距離為直線估算，並非安全路線。')}</p>
    <label class="stack">${t('City, district or shelter name','縣市、行政區或處所名稱')}<input type="search" placeholder="${t('Taipei, Hualien, 中正區…','臺北、花蓮、中正區…')}"></label>
    <div class="inline"><button class="btn" id="nearest">${t('Sort by my location','依我的位置排序')}</button><button class="btn" id="forget" hidden>${t('Clear location','清除位置')}</button><a class="btn" href="#maps">${t('Open interactive map →','開啟互動地圖 →')}</a></div>
    <p class="hint" id="gps-note" role="status"></p><p class="hint" id="found" role="status"></p>
    <details id="map-panel"><summary>${t('View or download shelter map','查看或下載避難處所地圖')}</summary><p class="hint">${t('North is up. Numbers match the first eight listings. An orange dot marks your location if enabled. The downloaded map omits your GPS marker.','北方朝上。編號對應前八個地點。若開啟定位，橘點代表你的位置。下載檔不含你的定位標記。')}</p><div id="map-view"></div><button class="btn" id="download-map" disabled>${t('Download offline map (.svg)','下載離線地圖 (.svg)')}</button></details>
    <ul class="shelter-list"></ul><div><button class="btn" id="more" hidden>${t('Show more','顯示更多')}</button></div>
    <small>${t('Downloaded 8 December 2026. Place names and addresses are reproduced in the original language.','下載日期為 2026 年 12 月 8 日，地名與地址保留官方原文。')}
      <a href="https://data.gov.tw/dataset/73242" rel="noopener noreferrer" target="_blank">${t('Fire Agency directory','消防署處所名錄')}</a> ·
      <a href="https://data.gov.tw/dataset/12849" target="_blank" rel="noopener noreferrer">${t('Opening status data','開設情形資料')}</a></small>
  </section>`;
  const $=s=>el.querySelector(s), input=$('input'), list=$('ul'), found=$('#found'), more=$('#more'), gps=$('#nearest'), forget=$('#forget'), note=$('#gps-note');
  let rows=[], position=null, count=8, active=true, generation=0;
  const controller=new AbortController();
  let islands=null, plotted=[];
  const paint=()=>{if(islands && $('#map-panel').open)$('#map-view').innerHTML=shelterMap(islands,plotted,position,lang);};
  $('#map-panel').ontoggle=paint;
  $('#download-map').onclick=()=>{
    const svg=shelterMap(islands,plotted,null,lang),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
    const a=document.createElement('a');a.href=url;a.download='SafeReady-Taiwan-shelters.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
  fetch('./assets/islands.json',{signal:controller.signal}).then(r=>r.json()).then(data=>{if(active){islands=data;$('#download-map').disabled=!rows.length;paint();}}).catch(()=>{if(active)$('#map-view').textContent=t('Map unavailable. The shelter list is below.','地圖無法載入，請查看下方名錄。');});
  function display() {
    const result=searchShelters(rows,input.value,position);
    plotted=position?result.slice(0,8):result;
    $('#download-map').disabled=!islands||!plotted.length;paint();
    found.textContent=t(`${result.length.toLocaleString()} listed sites · showing ${Math.min(count,result.length)}`,`共 ${result.length} 處 · 顯示 ${Math.min(count,result.length)} 處`);
    list.replaceChildren(); more.hidden=result.length<=count;
    for(const {row,km} of result.slice(0,count)){
      const li=document.createElement('li'),title=document.createElement('strong'),sub=document.createElement('small');
      const direction=position?['N','NE','E','SE','S','SW','W','NW'][Math.round(bearingDegrees(position.latitude,position.longitude,row[3],row[4])/45)%8]:'';
      title.textContent=row[0];sub.textContent=[row[1],row[2],km===null?'':t(`${km.toFixed(1)} km straight-line · ${direction}`,`直線距離 ${km.toFixed(1)} 公里 · ${direction}`)].filter(Boolean).join(' · ');
      li.append(title,sub,shelterActions(row,lang));list.append(li);
    }
  }
  found.textContent=t('Loading saved directory…','正在載入名錄…'); gps.disabled=true;
  fetch('./assets/shelters.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{
    if(active){rows=data;gps.disabled=false;display();}
  }).catch(()=>{if(active)found.textContent=t('Directory unavailable. Open the Fire Agency directory below.','無法載入名錄，請開啟下方消防署資料。');});
  input.oninput=()=>{count=8;if(rows.length)display();};more.onclick=()=>{count+=12;display();};
  forget.onclick=()=>{generation++;position=null;note.textContent='';forget.hidden=true;gps.disabled=false;count=8;display();gps.focus();};
  gps.onclick=()=>{
    if(!navigator.geolocation){note.textContent=t('Location unavailable. Search by area instead.','無法定位，請輸入行政區查詢。');return;}
    const request=++generation;gps.disabled=true;forget.hidden=false;note.textContent=t('Requesting one location estimate…','正在要求單次定位…');
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(!active||request!==generation)return;position=coords;count=8;gps.disabled=false;
      note.textContent=t('Sorted within your search results. Distances are estimates. Coordinates stay on this device.','依查詢結果排序，距離為估算值。座標只留在此裝置。');display();
    },()=>{if(active&&request===generation){gps.disabled=false;forget.hidden=!position;note.textContent=t('Location unavailable. Search by city or district.','無法定位，請輸入縣市或行政區查詢。');}}, {timeout:12000,maximumAge:0});
  };
  return ()=>{active=false;position=null;controller.abort();};
}
