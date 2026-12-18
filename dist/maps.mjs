import {Map,Marker,NavigationControl,Popup,setWorkerUrl} from './vendor/maplibre/maplibre-gl.mjs';
import {MAP_CACHE,MAX_TILES,MAX_BYTES,tilesForArea,tilesForTaiwanOverview} from './map-pack.mjs';
import {getPosition,locationError,taiwanPosition} from './location.mjs';
import {shelterActions} from './disaster-flow.mjs';

setWorkerUrl(new URL('./vendor/maplibre/maplibre-gl-worker.mjs',import.meta.url).href);

const labels={
  en:{intro:'Explore Taiwan streets, paths and listed earthquake shelters. Save an area before you travel or hike.',location:'Use my location',save:'Save this area offline',overview:'Save Taiwan overview',radius:'Area radius',saved:'Saved map tiles',cancel:'Cancel download',warn:'Map data and shelter listings can be outdated. A marked shelter may be closed or unsuitable. Check official alerts, trail closures and conditions; this map does not identify safe routes.',wait:'Loading shelter directory…',error:'Map detail is unavailable. Saved map areas still work offline.',done:'Area saved for offline viewing on this device.',stopped:'Download stopped.',space:'Storage is full or unavailable.',failed:'Some tiles could not be saved. Try again with a smaller area and a stable connection.',locError:'Location unavailable. Move the map to your area instead.',center:'Map center',shelter:'Listed earthquake shelter',details:'Shelter directory',source:'Map data © NLSC Taiwan · © OpenStreetMap contributors · OpenFreeMap',online:'Online map',offline:'Offline map · saved areas only'},
  zh:{intro:'查看臺灣街道、步道與地震避難收容處所。出遊或登山前可先儲存地圖。',location:'使用我的位置',save:'離線儲存此區',overview:'儲存臺灣概覽',radius:'區域半徑',saved:'已儲存圖磚',cancel:'取消下載',warn:'地圖與避難處所名錄可能過時，標示處所可能關閉或不適用。請查核官方警報、步道封閉及現場狀況；本地圖不判定安全路線。',wait:'正在載入避難處所…',error:'無法載入地圖細節。已儲存區域仍可離線使用。',done:'此區域已儲存在本裝置，可離線查看。',stopped:'下載已停止。',space:'儲存空間不足或無法使用。',failed:'部分圖磚未能儲存。請縮小區域，並確認網路穩定。',locError:'無法取得位置。請手動移動地圖。',center:'地圖中心',shelter:'地震避難收容處所名錄',details:'避難處所名錄',source:'地圖資料 © OpenStreetMap contributors · OpenMapTiles · OpenFreeMap',online:'線上地圖',offline:'離線地圖 · 僅已儲存區域'},
  vi:{intro:'Xem đường phố, đường mòn và nơi trú ẩn động đất tại Đài Loan. Lưu khu vực trước khi đi.',location:'Dùng vị trí của tôi',save:'Lưu khu vực ngoại tuyến',overview:'Lưu tổng quan Đài Loan',radius:'Bán kính khu vực',saved:'Ô bản đồ đã lưu',cancel:'Dừng tải',warn:'Bản đồ và danh sách nơi trú ẩn có thể đã cũ. Nơi trú ẩn có thể đóng cửa hoặc không phù hợp. Kiểm tra cảnh báo chính thức và tình trạng đường mòn; bản đồ không xác định tuyến đường an toàn.',wait:'Đang tải danh sách nơi trú ẩn…',error:'Không tải được chi tiết bản đồ. Khu vực đã lưu vẫn hoạt động ngoại tuyến.',done:'Khu vực đã được lưu trên thiết bị để xem ngoại tuyến.',stopped:'Đã dừng tải.',space:'Bộ nhớ đầy hoặc không khả dụng.',failed:'Không thể lưu một số ô bản đồ. Hãy thử khu vực nhỏ hơn với kết nối ổn định.',locError:'Không có vị trí. Hãy di chuyển bản đồ đến khu vực của bạn.',center:'Tâm bản đồ',shelter:'Nơi trú ẩn động đất trong danh sách',details:'Danh sách nơi trú ẩn',source:'Dữ liệu bản đồ © OpenStreetMap contributors · OpenMapTiles · OpenFreeMap',online:'Bản đồ trực tuyến',offline:'Bản đồ ngoại tuyến · chỉ khu vực đã lưu'}
};

const style={version:8,name:'SafeReady Taiwan',glyphs:location.origin+'/assets/map-glyphs/{fontstack}/{range}.pbf',
  sources:{
    openmaptiles:{type:'vector',tiles:[location.origin+'/api/map/tiles/{z}/{x}/{y}.pbf'],minzoom:0,maxzoom:14,attribution:'© OpenStreetMap contributors · OpenMapTiles · OpenFreeMap'},
    'nlsc-emap':{type:'raster',tiles:['https://wmts.nlsc.gov.tw/wmts/EMAP8/default/GoogleMapsCompatible/{z}/{y}/{x}'],tileSize:256,maxzoom:19,attribution:'© NLSC Taiwan (EN)'},
    'nlsc-photo':{type:'raster',tiles:['https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/GoogleMapsCompatible/{z}/{y}/{x}'],tileSize:256,maxzoom:19,attribution:'© NLSC Taiwan'}
  },
  layers:[
    {id:'background',type:'background',paint:{'background-color':'#dcecf0'}},
    {id:'land',type:'fill',source:'openmaptiles','source-layer':'landcover',paint:{'fill-color':'#f3f0e4'}},
    {id:'parks',type:'fill',source:'openmaptiles','source-layer':'park',paint:{'fill-color':'#d4e9d2'}},
    {id:'water',type:'fill',source:'openmaptiles','source-layer':'water',paint:{'fill-color':'#b9dce8'}},
    {id:'roads',type:'line',source:'openmaptiles','source-layer':'transportation',filter:['in',['get','class'],['literal',['motorway','trunk','primary','secondary','tertiary','minor','service','residential','track','path','footway','pedestrian','steps']]],paint:{'line-color':'#fffdf5','line-width':['interpolate',['linear'],['zoom'],6,0.5,12,2.5,16,6]}},
    {id:'roads-outline',type:'line',source:'openmaptiles','source-layer':'transportation',filter:['in',['get','class'],['literal',['motorway','trunk','primary','secondary']]],paint:{'line-color':'#cf9e79','line-width':['interpolate',['linear'],['zoom'],6,0.4,12,1,16,2]}},
    {id:'trails',type:'line',source:'openmaptiles','source-layer':'transportation',filter:['in',['get','class'],['literal',['path','track','footway','pedestrian','steps']]],paint:{'line-color':'#8b674b','line-width':['interpolate',['linear'],['zoom'],10,0.8,15,2],'line-dasharray':[2,2]}},
    {id:'places',type:'symbol',source:'openmaptiles','source-layer':'place',layout:{'text-field':['coalesce',['get','name:en'],['get','name_en'],['get','name:latin'],['get','name']],'text-font':['Noto Sans Regular'],'text-size':['interpolate',['linear'],['zoom'],6,10,13,14]},paint:{'text-color':'#244a49','text-halo-color':'#fff','text-halo-width':1.5}},
    {id:'trail-names',type:'symbol',source:'openmaptiles','source-layer':'transportation_name',minzoom:13,layout:{'symbol-placement':'line','text-field':['coalesce',['get','name:en'],['get','name_en'],['get','name:latin'],['get','name']],'text-font':['Noto Sans Regular'],'text-size':11},paint:{'text-color':'#64523e','text-halo-color':'#fff','text-halo-width':1}},
    {id:'nlsc-emap-layer',type:'raster',source:'nlsc-emap',layout:{visibility:navigator.onLine?'visible':'none'}},
    {id:'nlsc-photo-layer',type:'raster',source:'nlsc-photo',layout:{visibility:'none'}}
  ]};

export function mountMaps(host,lang='en'){
  const t=labels[lang]||labels.en;
  host.innerHTML=`<div class="map-page"><div class="card map-tools"><p>${t.intro}</p><div class="map-actions"><label>Map <select id="map-basemap" class="field"><option value="emap" ${navigator.onLine?'selected':''}>NLSC Taiwan Map (EN)</option><option value="photo">NLSC Satellite</option><option value="vector" ${navigator.onLine?'':'selected'}>Offline Vector</option></select></label><button id="map-locate" class="btn" type="button">${t.location}</button><button id="map-track" class="btn" type="button">${lang==='zh'?'開始即時定位':'Start live GPS'}</button><button id="map-cwa" class="btn" type="button" aria-pressed="false">🌦️ Live weather stations</button><label>${t.radius} <select id="map-radius" class="field"><option value="5">5 km</option><option value="10" selected>10 km</option><option value="20">20 km</option></select></label><button id="map-save" class="btn btn-primary" type="button">${t.save}</button><button id="map-overview" class="btn" type="button">${t.overview}</button><button id="map-cancel" class="btn" type="button" hidden>${t.cancel}</button></div><p id="map-estimate" class="hint"></p><progress id="map-progress" max="100" value="0" hidden aria-label="Offline map download progress"></progress><p id="map-status" role="status" aria-live="polite"></p><p class="hint">${t.saved}: <strong id="map-count">0</strong>. ${t.center}: <span id="map-center"></span></p><p id="map-gps" class="hint" role="status"></p><p id="map-roads" class="hint"></p></div><div id="map-canvas" role="img" aria-label="Taiwan street and shelter map"></div><p id="map-network" class="hint"></p><div class="card map-warning"><p>${t.warn}</p><p><a href="#shelters">${t.details}</a> · <a href="https://www.nlsc.gov.tw/en/default.aspx" target="_blank" rel="noopener noreferrer">NLSC Taiwan</a> · <a href="https://recreation.forest.gov.tw/Forest/CloseList" target="_blank" rel="noopener noreferrer">${lang==='zh'?'林業保育署步道暫停開放':'Official trail closures'}</a> · <a href="https://168.thb.gov.tw/thb168" target="_blank" rel="noopener noreferrer">${lang==='zh'?'公路局即時路況':'Official road conditions'}</a></p><p>${lang==='zh'?'山域緊急救援撥 119；林業保護通報 0800-000930（非救援專線）。':'Mountain rescue: call 119. Forest protection reports: 0800-000930 (not a rescue line).'}</p><p><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">${t.source}</a> · © CWA Open Data</p></div></div>`;
  const $=sel=>host.querySelector(sel),status=$('#map-status'),count=$('#map-count'),center=$('#map-center');
  let disposed=false,cancel=false,busy=false,userMarker,watchId=null;
  const updateNetwork=()=>{$('#map-network').textContent=navigator.onLine?t.online:t.offline;};
  updateNetwork();window.addEventListener('online',updateNetwork);window.addEventListener('offline',updateNetwork);
  let map;
  try{map=new Map({container:$('#map-canvas'),style,center:[121.1,23.8],zoom:7,minZoom:6,maxZoom:17,maxBounds:[[117.8,21.5],[123.3,26.6]],localIdeographFontFamily:'Microsoft JhengHei, sans-serif',attributionControl:false});
    map.addControl(new NavigationControl({showCompass:true}),'top-right');
    map.on('error',event=>{console.error('SafeReady map error',event.error);if(!disposed&&!status.textContent)status.textContent=t.error;});
  }catch(error){console.error('SafeReady map creation error',error);status.textContent=t.error;return()=>{window.removeEventListener('online',updateNetwork);window.removeEventListener('offline',updateNetwork);};}
  const updateCenter=()=>{const p=map.getCenter();center.textContent=`${p.lat.toFixed(3)}° N, ${p.lng.toFixed(3)}° E`;};
  map.on('moveend',updateCenter);updateCenter();
  $('#map-basemap').onchange=()=>{
    const v=$('#map-basemap').value;
    if(map.getLayer('nlsc-emap-layer'))map.setLayoutProperty('nlsc-emap-layer','visibility',v==='emap'?'visible':'none');
    if(map.getLayer('nlsc-photo-layer'))map.setLayoutProperty('nlsc-photo-layer','visibility',v==='photo'?'visible':'none');
  };
  const updateCount=async()=>{try{count.textContent=String((await (await caches.open(MAP_CACHE)).keys()).length);}catch{count.textContent='?';}};
  updateCount();
  map.on('load',async()=>{
    try{
      const rows=await (await fetch('./assets/shelters.json')).json();if(disposed)return;
      map.addSource('shelters',{type:'geojson',data:{type:'FeatureCollection',features:rows.filter(r=>Number.isFinite(r[3])&&Number.isFinite(r[4])).map((r,i)=>({type:'Feature',geometry:{type:'Point',coordinates:[r[4],r[3]]},properties:{id:i}}))},cluster:true,clusterMaxZoom:12,clusterRadius:40});
      map.addLayer({id:'shelter-clusters',type:'circle',source:'shelters',filter:['has','point_count'],paint:{'circle-color':'#1a6d67','circle-radius':['step',['get','point_count'],16,10,20,100,25]}});
      map.addLayer({id:'shelter-counts',type:'symbol',source:'shelters',filter:['has','point_count'],layout:{'text-field':['get','point_count_abbreviated'],'text-font':['Noto Sans Regular'],'text-size':12},paint:{'text-color':'#fff'}});
      map.addLayer({id:'shelter-points',type:'circle',source:'shelters',filter:['!',['has','point_count']],paint:{'circle-color':'#145b63','circle-radius':6,'circle-stroke-color':'#fff','circle-stroke-width':2}});
      map.on('click','shelter-clusters',e=>{const f=e.features?.[0];if(!f)return;map.getSource('shelters').getClusterExpansionZoom(f.properties.cluster_id).then(z=>map.easeTo({center:f.geometry.coordinates,zoom:z}));});
      map.on('click','shelter-points',e=>{const f=e.features?.[0],r=rows[f?.properties?.id];if(!r)return;const box=document.createElement('div');const strong=document.createElement('strong');strong.textContent=r[0];const p=document.createElement('p');p.textContent=[r[1],r[2]].filter(Boolean).join(' · ');const note=document.createElement('small');note.textContent=t.warn;box.append(strong,p,note,shelterActions(r,lang));new Popup({maxWidth:'280px'}).setLngLat(f.geometry.coordinates).setDOMContent(box).addTo(map);});
    }catch{if(!disposed)status.textContent=t.wait;}
  });
  const placeUser=({coords,timestamp})=>{if(disposed)return;const pos=[coords.longitude,coords.latitude];if(!taiwanPosition({coords})){status.textContent=locationError({code:'outside'},lang);return;}status.textContent='';if(!userMarker)userMarker=new Marker({color:'#185f9e'}).setLngLat(pos).addTo(map);else userMarker.setLngLat(pos);map.flyTo({center:pos,zoom:13});$('#map-gps').textContent=`GPS ${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)} · ±${Math.round(coords.accuracy)} m · ${new Date(timestamp).toLocaleTimeString()}`;map.once('idle',()=>{if(disposed)return;const p=map.project(pos),features=map.queryRenderedFeatures([[p.x-50,p.y-50],[p.x+50,p.y+50]],{layers:['roads','trails']});const names=[...new Set(features.map(f=>f.properties?.name).filter(Boolean))].slice(0,3);$('#map-roads').textContent=names.length?`${lang==='zh'?'附近地圖道路／步道（非即時路況）':'Nearby mapped roads/trails (not live conditions)'}: ${names.join(' · ')}`:'';});};
  $('#map-locate').onclick=async()=>{status.textContent=lang==='zh'?'正在取得裝置位置…':'Requesting device location…';try{placeUser(await getPosition());}catch(error){if(!disposed)status.textContent=locationError(error,lang);}};
  $('#map-track').onclick=()=>{if(watchId!==null){navigator.geolocation.clearWatch(watchId);watchId=null;$('#map-track').textContent=lang==='zh'?'開始即時定位':'Start live GPS';return;}if(!navigator.geolocation){status.textContent=locationError({code:2},lang);return;}status.textContent=lang==='zh'?'正在取得裝置位置…':'Requesting device location…';watchId=navigator.geolocation.watchPosition(placeUser,error=>{if(!disposed)status.textContent=locationError(error,lang);},{enableHighAccuracy:false,timeout:20000,maximumAge:15000});$('#map-track').textContent=lang==='zh'?'停止即時定位':'Stop live GPS';};
  $('#map-cancel').onclick=()=>{cancel=true;};
  const estimate=()=>{try{const p=map.getCenter(),n=tilesForArea(p.lng,p.lat,Number($('#map-radius').value)).length;$('#map-estimate').textContent=`${n} ${lang==='zh'?'張地圖圖磚，估計上限':lang==='vi'?'ô bản đồ, dung lượng ước tính tối đa':'map tiles, estimated upper size'} ${Math.ceil(n*0.08)} MB. ${lang==='zh'?'實際大小依地區而異。':'Actual size varies by area.'}`;}catch{$('#map-estimate').textContent='';}};
  $('#map-radius').onchange=estimate;map.on('moveend',estimate);estimate();
  const save=async tiles=>{
    if(busy)return;busy=true;cancel=false;$('.map-tools').setAttribute('aria-busy','true');$('#map-cancel').hidden=false;$('#map-progress').hidden=false;$('#map-progress').value=0;
    if(tiles.length>MAX_TILES){status.textContent=t.failed;busy=false;$('.map-tools').removeAttribute('aria-busy');$('#map-cancel').hidden=true;$('#map-progress').hidden=true;return;}
    let completed=0,bytes=0,failed=0;
    try{
      const cache=await caches.open(MAP_CACHE);
      const total=tiles.length;
      const work=async()=>{while(!cancel){const tile=tiles.shift();if(!tile)return;const url=new URL(`/api/map/tiles/${tile.join('/')}.pbf`,location.origin).href;try{if(!(await cache.match(url))){const response=await fetch(url,{cache:'reload'});if(!response.ok)throw Error();const data=await response.arrayBuffer();if(bytes+data.byteLength>MAX_BYTES){cancel=true;throw Error();}bytes+=data.byteLength;await cache.put(url,new Response(data,{headers:{'Content-Type':'application/x-protobuf'}}));}}catch{failed++;}completed++;if(!disposed){status.textContent=`${completed}/${total} · ${Math.round(bytes/1e6)} MB`;$('#map-progress').value=Math.round(completed/total*100);}}};
      await Promise.all(Array.from({length:Math.min(4,tiles.length)},()=>work()));
      if(!disposed){await updateCount();status.textContent=cancel?t.stopped:failed?t.failed:t.done;}
    }catch{if(!disposed)status.textContent=t.space;}
    finally{busy=false;if(!disposed){$('.map-tools').removeAttribute('aria-busy');if(document.activeElement===$('#map-cancel'))$('#map-save').focus();$('#map-cancel').hidden=true;$('#map-progress').hidden=true;}}
  };
  $('#map-save').onclick=()=>{try{const p=map.getCenter();save(tilesForArea(p.lng,p.lat,Number($('#map-radius').value)));}catch{status.textContent=t.failed;}};
  $('#map-overview').onclick=()=>save(tilesForTaiwanOverview());
  let cwaLoaded=false,cwaVisible=false;
  $('#map-cwa').onclick=async()=>{
    const btn=$('#map-cwa');
    cwaVisible=!cwaVisible;
    btn.setAttribute('aria-pressed',String(cwaVisible));
    if(cwaLoaded){
      const vis=cwaVisible?'visible':'none';
      if(map.getLayer('cwa-station-points'))map.setLayoutProperty('cwa-station-points','visibility',vis);
      if(map.getLayer('cwa-station-labels'))map.setLayoutProperty('cwa-station-labels','visibility',vis);
      return;
    }
    if(!cwaVisible)return;
    status.textContent='Loading live CWA weather stations…';
    try{
      const res=await fetch('/api/cwa-stations');
      if(!res.ok)throw Error();
      const data=await res.json();if(disposed)return;
      const features=(data.stations||[]).map(s=>({type:'Feature',geometry:{type:'Point',coordinates:[s.lon,s.lat]},properties:{name:s.name,area:s.area,temp:s.temp,hum:s.hum,weather:s.weather,time:s.time}}));
      map.addSource('cwa-stations',{type:'geojson',data:{type:'FeatureCollection',features}});
      map.addLayer({id:'cwa-station-points',type:'circle',source:'cwa-stations',paint:{'circle-color':'#e07a2e','circle-radius':7,'circle-stroke-color':'#fff','circle-stroke-width':2}});
      map.addLayer({id:'cwa-station-labels',type:'symbol',source:'cwa-stations',minzoom:8,layout:{'text-field':['concat',['to-string',['get','temp']],'°C'],'text-font':['Noto Sans Regular'],'text-size':11,'text-offset':[0,-1.3]},paint:{'text-color':'#7a3408','text-halo-color':'#fff','text-halo-width':1.5}});
      map.on('click','cwa-station-points',e=>{
        const p=e.features?.[0]?.properties;if(!p)return;
        const box=document.createElement('div');
        const strong=document.createElement('strong');strong.textContent=`${p.name}${p.area?' · '+p.area:''}`;
        const line1=document.createElement('p');line1.textContent=`Temp: ${p.temp}°C${p.hum!==null&&p.hum!==undefined?' · Humidity: '+p.hum+'%':''}${p.weather?' · '+p.weather:''}`;
        const note=document.createElement('small');note.textContent='© CWA Open Data';
        box.append(strong,line1,note);
        new Popup({maxWidth:'260px'}).setLngLat(e.features[0].geometry.coordinates).setDOMContent(box).addTo(map);
      });
      cwaLoaded=true;
      status.textContent=`Loaded ${features.length} live CWA weather stations.`;
    }catch{
      cwaVisible=false;btn.setAttribute('aria-pressed','false');
      if(!disposed)status.textContent='Live CWA weather stations unavailable right now.';
    }
  };
  return()=>{disposed=true;cancel=true;if(watchId!==null)navigator.geolocation.clearWatch(watchId);window.removeEventListener('online',updateNetwork);window.removeEventListener('offline',updateNetwork);userMarker?.remove();map.remove();};
}
