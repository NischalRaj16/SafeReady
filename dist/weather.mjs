import {getPosition,locationError,taiwanPosition} from './location.mjs';
const places=[['Taipei',25.033,121.565],['Taichung',24.147,120.674],['Hualien',23.99,121.601],['Alishan',23.51,120.805],['Yushan area',23.47,120.96],['Kaohsiung',22.627,120.301],['Taitung',22.755,121.144]];
const condition=(code,lang='en')=>{const key=code===0?0:code<=3?1:code<=48?2:code<=67?3:code<=77?4:code<=82?5:code<=86?6:code<=99?7:8;return ({en:['Clear','Cloudy','Fog','Rain','Snow','Showers','Snow showers','Thunderstorm','Conditions'],zh:['晴朗','多雲','霧','降雨','降雪','陣雨','陣雪','雷雨','天氣'],vi:['Trời quang','Nhiều mây','Sương mù','Mưa','Tuyết','Mưa rào','Tuyết rào','Dông','Thời tiết']})[lang]?.[key]||'Conditions';};
async function directWeather(point,signal){
  const url=new URL('https://api.open-meteo.com/v1/forecast');
  url.search=new URLSearchParams({latitude:String(point[1]),longitude:String(point[2]),current:'temperature_2m,precipitation,wind_speed_10m,weather_code',timezone:'Asia/Taipei',forecast_days:'1'});
  const response=await fetch(url,{signal,cache:'no-store'});
  if(!response.ok)throw Error('upstream');
  const current=(await response.json()).current;
  if(!current||!Number.isFinite(current.temperature_2m)||!Number.isFinite(current.wind_speed_10m)||!Number.isFinite(current.precipitation)||!/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(current.time))throw Error('weather data');
  return {time:current.time,temperatureC:current.temperature_2m,windKmh:current.wind_speed_10m,precipitationMm:current.precipitation,weatherCode:current.weather_code};
}
async function weatherFor(point,signal){
  try {const response=await fetch(`/api/weather?lat=${point[1]}&lon=${point[2]}`,{signal,cache:'no-store'});if(!response.ok)throw Error('local service');return await response.json();}
  catch(error){if(signal.aborted)throw error;return directWeather(point,signal);}
}
export function mountHomeWeather(host,lang='en'){
  const controller=new AbortController();
  const zh=lang==='zh',vi=lang==='vi';
  host.innerHTML=`<span class="home-weather-label">${zh?'目前天氣':vi?'THỜI TIẾT':'CURRENT WEATHER'}</span><strong>${zh?'正在查詢臺北天氣…':vi?'Đang tải thời tiết Đài Bắc…':'Checking Taipei weather…'}</strong><small>${zh?'模式資料 · 非官方警報':vi?'Dữ liệu mô hình · không phải cảnh báo':'Model estimate · not an official warning'}</small><div class="home-weather-actions"><button type="button" id="home-locate">${zh?'使用我的位置':vi?'Dùng vị trí':'Use my location'}</button><button type="button" id="home-retry" hidden>${zh?'重試':vi?'Thử lại':'Retry'}</button><a href="#explore">${zh?'其他地區':vi?'Khu vực khác':'Other areas'} →</a><a href="https://www.cwa.gov.tw/" target="_blank" rel="noopener noreferrer">${zh?'官方警報':vi?'Cảnh báo chính thức':'Official warnings'}</a></div>`;
  let point=places[0];
  const load=()=>weatherFor(point,controller.signal).then(data=>{
    if(controller.signal.aborted||!host.isConnected)return;
    host.querySelector('strong').textContent=`${point[0]} · ${data.temperatureC}° · ${condition(data.weatherCode,lang)}`;
    host.querySelector('small').textContent=`${data.time.replace('T',' ')} ${zh?'臺灣時間':vi?'giờ Đài Loan':'Taiwan time'} · ${zh?'模式估計，非官方警報':vi?'Ước tính mô hình, không phải cảnh báo':'Model estimate, not an official warning'}`;
    host.querySelector('#home-retry').hidden=true;
  }).catch(()=>{if(!controller.signal.aborted&&host.isConnected){host.querySelector('strong').textContent=zh?'無法取得即時天氣':vi?'Không có thời tiết trực tiếp':'Live weather unavailable';host.querySelector('small').textContent=zh?'請重試或查看官方警特報':vi?'Thử lại hoặc xem cảnh báo chính thức':'Retry or open official warnings';host.querySelector('#home-retry').hidden=false;}});
  host.querySelector('#home-retry').onclick=load;
  host.querySelector('#home-locate').onclick=async()=>{host.querySelector('strong').textContent=zh?'正在取得位置…':vi?'Đang tìm vị trí…':'Finding your location…';try{const position=await getPosition();if(!taiwanPosition(position))throw {code:'outside'};point=[zh?'我的位置':vi?'Vị trí của tôi':'My location',position.coords.latitude,position.coords.longitude];load();}catch(error){host.querySelector('strong').textContent=locationError(error,lang);host.querySelector('small').textContent=zh?'可重試定位，或查看臺北天氣及官方警報。':vi?'Thử lại hoặc xem thời tiết Đài Bắc và cảnh báo chính thức.':'Retry location, or use Taipei weather and official warnings.';host.querySelector('#home-retry').hidden=false;}};
  load();
  navigator.permissions?.query({name:'geolocation'}).then(permission=>{if(permission.state==='granted'&&!controller.signal.aborted&&host.isConnected)host.querySelector('#home-locate').click();}).catch(()=>{});
  return()=>controller.abort();
}
export function mountWeather(host,lang='en'){
  const zh=lang==='zh',t=(en,cn)=>zh?cn:en;
  const section=document.createElement('section');section.className='card stack';
  const title=document.createElement('h2');title.textContent=t('Taiwan weather · current model conditions','臺灣天氣 · 目前模式資料');
  const description=document.createElement('p');description.className='hint';description.textContent=t('Select an area or request your location. Mountain weather can differ sharply from nearby towns. Check CWA warnings before travel.','選擇地區或要求定位。山區天氣可能與附近城鎮差異很大，出行前請查詢氣象署警特報。');
  const line=document.createElement('div');line.className='inline';
  const select=document.createElement('select');select.className='field';for(const [name] of places)select.add(new Option(name,name));
  const near=document.createElement('button');near.type='button';near.className='btn';near.textContent=t('Use my location','使用我的位置');
  const reload=document.createElement('button');reload.type='button';reload.className='btn';reload.textContent=t('Refresh weather','更新天氣');
  const status=document.createElement('p');status.setAttribute('role','status');
  const gpsStatus=document.createElement('p');gpsStatus.className='hint';gpsStatus.setAttribute('role','status');
  const links=document.createElement('p');links.className='hint';
  const cwa=document.createElement('a');cwa.href='https://www.cwa.gov.tw/';cwa.target='_blank';cwa.rel='noopener noreferrer';cwa.textContent=t('Official CWA warnings','氣象署官方警特報');
  const source=document.createElement('a');source.href='https://open-meteo.com/en/docs';source.target='_blank';source.rel='noopener noreferrer';source.textContent='Open-Meteo';
  links.append(cwa,document.createTextNode(' · '),source);
  line.append(select,near,reload);section.append(title,description,line,gpsStatus,status,links);host.append(section);
  let point=places[0],active=true,controller;
  async function load(){controller?.abort();controller=new AbortController();const signal=controller.signal;status.textContent=t('Checking current conditions…','正在查詢目前天氣…');try{
    const data=await weatherFor(point,signal);
    if(!active||signal.aborted)return;
    status.textContent=`${point[0]} · ${data.time.replace('T',' ')} (Taiwan time) · ${condition(data.weatherCode,lang)} · ${data.temperatureC} °C · ${t('wind','風速')} ${data.windKmh} km/h · ${t('precipitation','降水')} ${data.precipitationMm} mm. ${t('Model estimate, not a weather warning.','模式估計，非天氣警報。')}`;
  }catch{if(active&&!signal.aborted)status.textContent=t('Live weather could not connect. Check your internet, retry, or open official CWA warnings below.','即時天氣無法連線。請檢查網路後重試，或查看下方氣象署警特報。');}}
  select.onchange=()=>{point=places.find(p=>p[0]===select.value)||places[0];gpsStatus.textContent='';load();};reload.onclick=load;
  near.onclick=async()=>{gpsStatus.textContent=t('Requesting device location…','正在取得裝置位置…');try{const position=await getPosition();if(!active)return;if(!taiwanPosition(position)){gpsStatus.textContent=locationError({code:'outside'},lang);return;}point=[t('My location','我的位置'),position.coords.latitude,position.coords.longitude];select.value='';gpsStatus.textContent=`GPS ${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)} · ±${Math.round(position.coords.accuracy)} m`;load();}catch(error){if(active)gpsStatus.textContent=locationError(error,lang);}};
  load();return()=>{active=false;controller?.abort();};
}
