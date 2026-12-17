// Each example maps a visible choice to a fixed English classifier input.
// The Vietnamese actions are authored fallbacks and remain available offline.
export const quickSituations = [
  {id:'quake',label:['Earthquake','地震','Động đất'],input:'The building is shaking right now.',vi:['Nếu đang ở trong nhà và mặt đất đang rung, hãy cúi thấp, che đầu và cổ dưới bàn chắc chắn gần đó và bám chặt cho đến khi hết rung. Nếu ở ngoài trời, tránh xa nhà và dây điện.','Khi hết rung, kiểm tra người bị thương và vật rơi. Nếu tòa nhà bị hư hại và lối đi thông thoáng, đi bằng cầu thang. Cẩn thận dư chấn.']},
  {id:'typhoon',label:['Typhoon','颱風','Bão'],input:'A typhoon is approaching.',vi:['Nếu tòa nhà an toàn, trú trong nhà, tránh xa cửa sổ. Tuân theo yêu cầu sơ tán của chính quyền và xem cảnh báo thời tiết trước khi di chuyển.']},
  {id:'injury',label:['Someone is bleeding','有人流血','Có người chảy máu'],input:'Someone is bleeding heavily and needs an ambulance.',vi:['Nếu chảy máu nhiều, không cầm được máu hoặc bị thương nặng, gọi 119. Nếu không có vật cắm trong vết thương, dùng vải sạch ép chặt liên tục. Nếu có mảnh kính hoặc vật khác cắm vào, không rút ra; ép hai bên, không ép lên vật đó.']},
  {id:'trail',label:['Lost on a trail','登山迷路','Lạc trên đường mòn'],input:'I am hiking and lost on a trail.',vi:['Nếu vị trí hiện tại an toàn, hãy dừng lại. Gọi 119 để yêu cầu cứu hộ và cho biết biển mốc đường mòn gần nhất hoặc tọa độ GPS. Không đi xuống thung lũng để tìm đường.']},
  {id:'scared',label:['I’m scared','我很害怕','Tôi sợ'],input:'I am frightened.',vi:['Nếu có người đang gặp nguy hiểm ngay lập tức hoặc cần cấp cứu, hãy gọi 119 và mô tả vị trí.']},
  {id:'flood',label:['Flooding','淹水','Ngập lụt'],input:'Water is rising and there is flooding.',vi:['Nếu nước đang dâng, đi theo lối khô ráo lên nơi cao hơn hoặc tầng cao hơn. Không đi bộ hay lái xe qua nước lũ.']},
  {id:'fire',label:['Fire or smoke','火災或濃煙','Cháy hoặc khói'],input:'There is fire and smoke in my building.',vi:['Nếu có khói hoặc lửa, dùng cầu thang không có khói để thoát và đóng cửa phía sau. Nếu khói chặn đường, trú sau cửa đóng. Gọi 119 từ nơi được bảo vệ và cho biết vị trí.']},
  {id:'tsunami',label:['Tsunami','海嘯','Sóng thần'],input:'There is a tsunami warning at the coast.',vi:['Nếu ở ven biển khi có cảnh báo sóng thần hoặc sau rung lắc mạnh, kéo dài, hãy vào sâu trong đất liền hoặc lên cao ngay khi hết rung. Theo biển báo sơ tán.']},
  {id:'landslide',label:['Landslide','土石流','Sạt lở'],input:'There is a landslide nearby.',vi:['Tránh xa đất đá đang trôi và dòng suối. Theo tuyến sơ tán địa phương và hướng dẫn của lực lượng cứu hộ.']},
  {id:'trapped',label:['Trapped','受困','Bị mắc kẹt'],input:'I am trapped and cannot get out.',vi:['Nếu bị mắc kẹt, gọi 119 ngay khi có thể. Cho biết tòa nhà, tầng hoặc địa điểm gần nhất và vật cản lối ra.']},
  {id:'family',label:['Contact family','聯絡家人','Liên hệ gia đình'],input:'I want to contact my family.',vi:['Khi có thể dùng điện thoại an toàn, hãy kiểm tra tin nhắn cho gia đình và chọn thông tin vị trí muốn chia sẻ.']},
  {id:'updates',label:['Official updates','官方資訊','Tin chính thức'],input:'I want official disaster updates.',vi:['Kiểm tra thời gian và khu vực áp dụng trong thông báo của cơ quan phát hành trước khi thay đổi kế hoạch.']}
];
export function applyQuickVietnamese(result,quick){
  return {...result,language:'vi',steps:quick.vi,support:quick.id==='scared'?'Điều đó thật đáng sợ. Bạn có thể làm từng bước một.':'',clarification:null,
    labels:{...result.labels,hazards:result.labels.hazards.length?[quick.label[2]]:[],needs:[],urgency:result.urgency==='immediate'?'Cần hành động ngay':result.urgency==='information'?'Thông tin':'Kiểm tra xung quanh'}};
}
