export function locationError(error, lang='en') {
  const zh=lang==='zh', vi=lang==='vi';
  if (globalThis.isSecureContext===false && !['localhost','127.0.0.1'].includes(globalThis.location?.hostname))
    return zh?'定位需要 HTTPS。請使用安全連線或手動選擇地區。':vi?'Vị trí cần HTTPS. Hãy dùng kết nối bảo mật hoặc chọn khu vực.':'Location requires HTTPS. Open the secure app or choose an area manually.';
  if (error?.code===1) return zh?'定位權限遭拒。請在瀏覽器及裝置設定中允許定位，或手動選擇地區。':vi?'Quyền vị trí bị từ chối. Hãy bật quyền trong trình duyệt và thiết bị hoặc chọn khu vực.':'Location permission was denied. Allow it in the browser and device settings, then retry; or choose an area.';
  if (error?.code===3) return zh?'定位逾時。請開啟裝置定位服務並重試，或手動選擇地區。':vi?'Định vị quá thời gian. Hãy bật dịch vụ vị trí và thử lại hoặc chọn khu vực.':'Location timed out. Turn on device location services and retry, or choose an area.';
  if (error?.code==='outside') return zh?'目前位置不在臺灣範圍內，請選擇臺灣地區。':vi?'Vị trí hiện tại ở ngoài Đài Loan. Hãy chọn một khu vực tại Đài Loan.':'Your reported location is outside Taiwan. Choose a Taiwan area manually.';
  if (!globalThis.navigator?.geolocation) return zh?'此裝置或瀏覽器不支援定位，請手動選擇地區。':vi?'Thiết bị hoặc trình duyệt không hỗ trợ vị trí. Hãy chọn khu vực.':'This browser or device has no location service. Choose an area manually.';
  return zh?'裝置無法取得位置。請檢查定位服務及網路，或手動選擇地區。':vi?'Thiết bị không thể xác định vị trí. Hãy kiểm tra dịch vụ vị trí và mạng hoặc chọn khu vực.':'The device could not determine your location. Check device location services and network, or choose an area.';
}

export function taiwanPosition(position) {
  const {latitude,longitude}=position.coords;
  return latitude>=21.5&&latitude<=26.6&&longitude>=117.8&&longitude<=123.3;
}

export function getPosition() {
  return new Promise((resolve,reject)=>{
    if (!navigator.geolocation) {reject({code:2});return;}
    navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:false,timeout:20000,maximumAge:300000});
  });
}
