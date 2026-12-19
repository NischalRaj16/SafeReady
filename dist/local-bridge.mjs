// "Talk with a local": a shared screen for a visitor and a Taiwanese person, plus short
// explanations of what local people and officials commonly say in an emergency, and why.
// Cards and explanations are fixed text and work offline. AI is used only when someone
// presses a translate button, through the existing /api/assist "translate" mode.
import { mountVoice, canSpeak, speakGuidance, stopGuidance } from './connect.mjs';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const SOURCES = {
  debris: { title: 'Agriculture Ministry (ARDSWC) · Debris flow guide', url: 'https://246.ardswc.gov.tw/EN/SelfPreparedness/Guide' },
  chiefs: { title: 'Ministry of Agriculture · Village chiefs in debris-flow evacuation', url: 'https://www.moa.gov.tw/ws.php?id=20198' },
  coast: { title: 'UDN · Coast guard citations in a typhoon warning zone', url: 'https://udn.com/news/story/124945/9620290' },
  stream: { title: 'NOWnews · Warning signs of a surging stream', url: 'https://www.nownews.com/news/6460540' },
  quake: { title: 'CWA · Earthquake protection', url: 'https://scweb.cwa.gov.tw/zh-tw/page/intro/11' },
  hike: { title: 'National Park Service of Taiwan · Lost during a hike', url: 'https://www.taiwan.nps.gov.tw/home/en-us/ThemedArticles/31601.html' },
  guide: { title: 'Taiwan Public Safety Guide · Disaster response', url: 'https://prepare.mnd.gov.tw/emergency-responses' },
  closure: { title: 'DGPA · Work and class suspension', url: 'https://www.dgpa.gov.tw/typh/daily/nds.html' },
  shelter: { title: 'Tamsui District Office · Shelter check-in procedure', url: 'https://www.tamsui.ntpc.gov.tw/userfiles/3120400/files/%E6%96%B0%E5%8C%97%E5%B8%82%E6%B7%A1%E6%B0%B4%E5%8D%80%E5%85%AC%E6%89%80%E5%9F%B7%E8%A1%8C%E6%94%B6%E5%AE%B9%E5%AE%89%E7%BD%AE%E4%BD%9C%E6%A5%AD%E6%A9%9F%E5%88%B6115(1).pdf' }
};

// What the local person can tap. A reply with `ask` is a question, so the visitor gets answers to tap.
export const REPLIES = {
  confirm: { zh: '對，你理解得沒錯。', en: 'Yes, you understood correctly.', vi: 'Đúng, bạn hiểu đúng rồi.' },
  explain: { zh: '我再示範一次。', en: 'I’ll show you again.', vi: 'Tôi sẽ chỉ lại cho bạn.' },
  showMap: { zh: '我在地圖上指給你看。', en: 'I’ll point it out on the map.', vi: 'Tôi sẽ chỉ cho bạn trên bản đồ.' },
  come: { zh: '請跟我來。', en: 'Please come with me.', vi: 'Hãy đi theo tôi.' },
  wait: { zh: '請在這裡等，我去找人幫忙。', en: 'Please wait here. I will get help.', vi: 'Hãy đợi ở đây. Tôi đi tìm người giúp.' },
  called: { zh: '我已經打 119 了。', en: 'I have called 119.', vi: 'Tôi đã gọi 119 rồi.' },
  callNow: { zh: '我現在幫您打 119。', en: 'I am calling 119 for you now.', vi: 'Tôi gọi 119 giúp bạn ngay bây giờ.' },
  blocked: { zh: '這條路不能走。', en: 'You cannot use this road.', vi: 'Đường này không đi được.' },
  danger: { zh: '這裡很危險，請馬上離開。', en: 'It is dangerous here. Please leave right away.', vi: 'Ở đây rất nguy hiểm. Hãy rời đi ngay.' },
  stay: { zh: '請留在這裡，不要出去。', en: 'Please stay here. Do not go outside.', vi: 'Hãy ở lại đây, đừng ra ngoài.' },
  shelter: { zh: '我帶您去避難收容處所。', en: 'I will take you to the emergency shelter.', vi: 'Tôi đưa bạn đến nơi trú ẩn khẩn cấp.' },
  hurt: { zh: '您有受傷嗎？', en: 'Are you hurt?', vi: 'Bạn có bị thương không?', ask: 'hurt' },
  allergy: { zh: '您對藥物過敏嗎？', en: 'Are you allergic to any medicine?', vi: 'Bạn có dị ứng thuốc không?', ask: 'allergy' },
  people: { zh: '你們有幾個人？', en: 'How many of you are there?', vi: 'Nhóm bạn có mấy người?', ask: 'count' },
  missing: { zh: '還有人沒出來嗎？', en: 'Is anyone still inside?', vi: 'Còn ai ở bên trong không?', ask: 'missing' },
  have: { zh: '有，我拿給您。', en: 'Yes. I will bring it to you.', vi: 'Có, tôi lấy cho bạn.' },
  ok: { zh: '好，沒問題。', en: 'OK, no problem.', vi: 'Được, không vấn đề gì.' },
  no: { zh: '不好意思，這裡沒有。', en: 'Sorry, we do not have that here.', vi: 'Xin lỗi, ở đây không có.' },
  unsure: { zh: '我不確定，我幫您問。', en: 'I am not sure. I will ask for you.', vi: 'Tôi không chắc, để tôi hỏi giúp bạn.' }
};
const DONT_KNOW = { zh: '我不知道。', en: 'I do not know.', vi: 'Tôi không biết.' };
export const ANSWERS = {
  hurt: [{ zh: '有，我受傷了。', en: 'Yes, I am hurt.', vi: 'Có, tôi bị thương.' }, { zh: '沒有，我沒受傷。', en: 'No, I am not hurt.', vi: 'Không, tôi không bị thương.' }, DONT_KNOW],
  allergy: [{ zh: '會，我對藥物過敏。', en: 'Yes, I am allergic to medicine.', vi: 'Có, tôi bị dị ứng thuốc.' }, { zh: '不會，我對藥物沒有過敏。', en: 'No medicine allergies.', vi: 'Không, tôi không dị ứng thuốc.' }, DONT_KNOW],
  missing: [{ zh: '有，裡面還有人。', en: 'Yes, someone is still inside.', vi: 'Có, vẫn còn người bên trong.' }, { zh: '沒有，大家都出來了。', en: 'No, everyone is out.', vi: 'Không, mọi người đã ra hết.' }, DONT_KNOW],
  count: [1, 2, 3, 4].map(n => ({ zh: `${n} 個人。`, en: n === 1 ? '1 person.' : `${n} people.`, vi: `${n} người.` }))
    .concat({ zh: '5 個人以上。', en: '5 or more people.', vi: 'Từ 5 người trở lên.' })
};

const DEFAULT_REPLIES = ['come', 'wait', 'callNow', 'unsure'];
export const GROUPS = [
  { id: 'confirm', en: 'Confirm what to do', vi: 'Xác nhận việc cần làm', cards: [
    { zh: '我怕聽錯，可以示範我接下來該怎麼做嗎？', py: 'Wǒ pà tīng cuò, kěyǐ shìfàn wǒ jiēxiàlái gāi zěnme zuò ma?', en: 'I might have misunderstood. Can you show me what to do next?', vi: 'Tôi sợ mình hiểu nhầm. Bạn có thể chỉ cho tôi việc cần làm tiếp theo không?', replies: ['explain', 'showMap', 'unsure'] },
    { zh: '你的意思是要我留在這裡等嗎？', py: 'Nǐ de yìsi shì yào wǒ liú zài zhèlǐ děng ma?', en: 'Do you mean I should stay here and wait?', vi: 'Ý bạn là tôi nên ở đây chờ phải không?', replies: ['confirm', 'explain', 'come', 'wait'] },
    { zh: '我可以在地圖上指出最後看到的地標。', py: 'Wǒ kěyǐ zài dìtú shàng zhǐchū zuìhòu kàndào de dìbiāo.', en: 'I can point out the last landmark I saw on the map.', vi: 'Tôi có thể chỉ trên bản đồ địa điểm dễ nhận biết cuối cùng mà tôi đã thấy.', replies: ['showMap', 'hurt', 'people', 'unsure'] }
  ] },
  { id: 'help', en: 'I need help', vi: 'Tôi cần giúp', cards: [
    { zh: '有人受傷，請幫我打 119。', py: 'Yǒu rén shòushāng, qǐng bāng wǒ dǎ yī-yī-jiǔ.', en: 'Someone is hurt. Please call 119 for me.', vi: 'Có người bị thương. Xin gọi 119 giúp tôi.', replies: ['callNow', 'called', 'allergy', 'people', 'wait'] },
    { zh: '我迷路了。這裡是哪裡？', py: 'Wǒ mílù le. Zhèlǐ shì nǎlǐ?', en: 'I am lost. Where are we?', vi: 'Tôi bị lạc. Đây là đâu?', replies: ['come', 'hurt', 'wait', 'unsure'] },
    { zh: '還有人在裡面出不來。', py: 'Hái yǒu rén zài lǐmiàn chū bù lái.', en: 'Someone is still inside and cannot get out.', vi: 'Vẫn còn người kẹt bên trong.', replies: ['called', 'callNow', 'people', 'danger'] },
    { zh: '我找不到我的家人或朋友。', py: 'Wǒ zhǎo bú dào wǒ de jiārén huò péngyǒu.', en: 'I cannot find my family or friends.', vi: 'Tôi không tìm thấy người thân hoặc bạn bè.', replies: ['come', 'people', 'wait', 'unsure'] }
  ] },
  { id: 'where', en: 'Where is it safe?', vi: 'Nơi nào an toàn?', cards: [
    { zh: '現在哪裡比較安全？', py: 'Xiànzài nǎlǐ bǐjiào ānquán?', en: 'Where is it safer right now?', vi: 'Bây giờ chỗ nào an toàn hơn?', replies: ['come', 'stay', 'shelter', 'danger'] },
    { zh: '這條路可以走嗎？', py: 'Zhè tiáo lù kěyǐ zǒu ma?', en: 'Can I use this road?', vi: 'Đường này đi được không?', replies: ['ok', 'blocked', 'danger', 'unsure'] },
    { zh: '請問最近的避難收容處所在哪裡？', py: 'Qǐngwèn zuìjìn de bìnàn shōuróng chùsuǒ zài nǎlǐ?', en: 'Where is the nearest emergency shelter?', vi: 'Nơi trú ẩn khẩn cấp gần nhất ở đâu?', replies: ['shelter', 'come', 'stay', 'unsure'] }
  ] },
  { id: 'understand', en: 'I don’t understand', vi: 'Tôi không hiểu', cards: [
    { zh: '不好意思，我聽不懂中文。請點選下面的回覆。', py: 'Bù hǎoyìsi, wǒ tīng bù dǒng Zhōngwén. Qǐng diǎnxuǎn xiàmiàn de huífù.', en: 'Sorry, I do not understand Chinese. Please tap a reply below.', vi: 'Xin lỗi, tôi không hiểu tiếng Trung. Xin bấm câu trả lời bên dưới.', replies: ['come', 'danger', 'stay', 'blocked', 'hurt', 'shelter'] },
    { zh: '我需要現在離開嗎？', py: 'Wǒ xūyào xiànzài líkāi ma?', en: 'Do I need to leave now?', vi: 'Tôi có cần rời đi ngay không?', replies: ['danger', 'come', 'stay', 'unsure'] },
    { zh: '可以請您寫下來嗎？', py: 'Kěyǐ qǐng nín xiě xiàlái ma?', en: 'Could you write it down, please?', vi: 'Bạn viết ra giúp tôi được không?', replies: ['ok', 'unsure'] }
  ] },
  { id: 'needs', en: 'My needs', vi: 'Nhu cầu của tôi', cards: [
    { zh: '我需要吃藥，但是我的藥不在身邊。', py: 'Wǒ xūyào chī yào, dànshì wǒ de yào bú zài shēnbiān.', en: 'I need my medicine, but I do not have it with me.', vi: 'Tôi cần uống thuốc nhưng không mang theo thuốc.', replies: ['callNow', 'come', 'allergy', 'unsure'] },
    { zh: '我會食物過敏。請幫我看一下成分。', py: 'Wǒ huì shíwù guòmǐn. Qǐng bāng wǒ kàn yíxià chéngfèn.', en: 'I have a food allergy. Please help me check the ingredients.', vi: 'Tôi bị dị ứng thức ăn. Xin xem giúp tôi thành phần.', replies: ['ok', 'unsure'] },
    { zh: '我吃素。請問有素食嗎？', py: 'Wǒ chī sù. Qǐngwèn yǒu sùshí ma?', en: 'I am vegetarian. Is there vegetarian food?', vi: 'Tôi ăn chay. Ở đây có đồ chay không?', replies: ['have', 'no', 'unsure'] },
    { zh: '我不吃豬肉，需要清真食物。', py: 'Wǒ bù chī zhūròu, xūyào qīngzhēn shíwù.', en: 'I do not eat pork. I need halal food.', vi: 'Tôi không ăn thịt heo. Tôi cần đồ ăn halal.', replies: ['have', 'no', 'unsure'] },
    { zh: '請問有安靜的地方可以讓我禱告嗎？', py: 'Qǐngwèn yǒu ānjìng de dìfāng kěyǐ ràng wǒ dǎogào ma?', en: 'Is there a quiet place where I can pray?', vi: 'Có chỗ nào yên tĩnh để tôi cầu nguyện không?', replies: ['come', 'no', 'unsure'] }
  ] }
];

export const PLACES = [
  { id: 'all', en: 'All', vi: 'Tất cả' },
  { id: 'mountain', en: 'Mountain', vi: 'Núi' },
  { id: 'river', en: 'River or stream', vi: 'Sông, suối' },
  { id: 'coast', en: 'Coast', vi: 'Biển' },
  { id: 'city', en: 'City', vi: 'Thành phố' },
  { id: 'village', en: 'Village', vi: 'Làng' }
];

// `match`: wording a visitor may hear, type or paste. Longer matches win.
export const EXPLANATIONS = [
  { id: 'evacuate', zh: '請立即撤離。', py: 'Qǐng lìjí chèlí.', places: ['mountain', 'village', 'river'],
    match: ['撤離', '疏散', '離開這裡', 'evacuate', 'evacuation', 'leave now', 'sơ tán', 'di tản', 'rời khỏi'],
    means: ['Please evacuate now.', 'Hãy sơ tán ngay.'],
    who: ['A village chief (里長 / 村長), district office staff, police or firefighters.', 'Trưởng thôn (里長 / 村長), nhân viên văn phòng quận, cảnh sát hoặc lính cứu hỏa.'],
    why: ['Officials may ask you to leave before anything looks wrong, because slides can start uphill, out of your sight. Under a red debris-flow warning, local governments advise or force people to leave.', 'Họ có thể yêu cầu bạn đi khi mọi thứ trông vẫn bình thường, vì sạt lở có thể bắt đầu ở phía trên, nơi bạn không nhìn thấy. Khi có cảnh báo đỏ về lũ bùn đá, chính quyền sẽ khuyên hoặc buộc người dân rời đi.'],
    act: ['Go with them now. Take your phone, passport and medicine only if they are within reach. Ask “Where do we go?”', 'Đi theo họ ngay. Chỉ mang điện thoại, hộ chiếu và thuốc nếu ở ngay trong tầm tay. Hỏi “Chúng ta đi đâu?”'], sources: ['debris', 'chiefs'] },
  { id: 'debris', zh: '土石流紅色警戒。', py: 'Tǔshíliú hóngsè jǐngjiè.', places: ['mountain', 'village'],
    match: ['土石流', '紅色警戒', '黃色警戒', 'debris flow', 'red warning', 'yellow warning', 'landslide', 'lũ bùn', 'sạt lở', 'cảnh báo đỏ'],
    means: ['Red warning for debris flow (fast-moving mud and rock).', 'Cảnh báo đỏ về lũ bùn đá (bùn và đá chảy rất nhanh).'],
    who: ['Public alerts, village loudspeakers, officials and residents.', 'Tin cảnh báo, loa phát thanh của làng, cán bộ và người dân.'],
    why: ['Yellow means forecast rain is above the local limit. Red means the rain that has already fallen is above it. A stream that turns muddy or suddenly stops flowing is also a sign.', 'Màu vàng: lượng mưa dự báo vượt ngưỡng của khu vực. Màu đỏ: lượng mưa thực tế đã vượt ngưỡng. Suối đục hoặc đột nhiên ngừng chảy cũng là dấu hiệu.'],
    act: ['Follow the evacuation instructions. Move to high ground at the side of the stream. Do not go down towards the stream or cross it.', 'Làm theo hướng dẫn sơ tán. Đi lên chỗ cao ở hai bên suối. Không đi xuống phía suối và không băng qua suối.'], sources: ['debris'] },
  { id: 'stream', zh: '溪水變濁了，快上來！', py: 'Xīshuǐ biàn zhuó le, kuài shànglái!', places: ['river', 'mountain'],
    match: ['溪水', '快上來', '暴漲', '變濁', 'muddy', 'get out of the water', 'stream', 'river', 'suối', 'nước đục', 'lên bờ'],
    means: ['The stream is turning muddy. Get out of the water now!', 'Nước suối đục rồi. Lên bờ ngay!'],
    who: ['Residents, other visitors or rescue volunteers.', 'Người dân, du khách khác hoặc tình nguyện viên cứu hộ.'],
    why: ['It can be sunny where you are while heavy rain falls upstream. Muddy water, floating branches and faster flow can mean a surge is coming.', 'Chỗ bạn có thể đang nắng trong khi thượng nguồn mưa lớn. Nước đục, có cành cây trôi và chảy nhanh hơn có thể báo hiệu lũ sắp đến.'],
    act: ['Leave everything and climb to high ground at once. Do not wait on a sandbar or rock.', 'Bỏ lại đồ đạc và lên chỗ cao ngay. Không đứng chờ trên bãi cát hoặc tảng đá giữa dòng.'], sources: ['stream'] },
  { id: 'coast', zh: '颱風警戒區，請不要靠近海邊。', py: 'Táifēng jǐngjièqū, qǐng bú yào kàojìn hǎibiān.', places: ['coast'],
    match: ['海邊', '觀浪', '警戒區', '管制', 'beach', 'coast', 'waves', 'bãi biển', 'bờ biển', 'ngắm sóng'],
    means: ['This is a typhoon warning zone. Please stay away from the coast.', 'Đây là vùng cảnh báo bão. Xin đừng đến gần bờ biển.'],
    who: ['Coast guard or police.', 'Lực lượng tuần duyên hoặc cảnh sát.'],
    why: ['The area can be closed before the weather looks bad. This is an order, not only advice: people who enter to watch waves, surf or fish have been reported for fines.', 'Khu vực có thể bị đóng trước khi thời tiết trông xấu. Đây là lệnh, không chỉ là lời khuyên: người vào ngắm sóng, lướt sóng hoặc câu cá đã bị lập biên bản phạt.'],
    act: ['Leave the beach or harbour straight away and go back inside.', 'Rời bãi biển hoặc bến cảng ngay và quay vào trong nhà.'], sources: ['coast'] },
  { id: 'tsunami', zh: '海嘯警報，快往高處跑！', py: 'Hǎixiào jǐngbào, kuài wǎng gāochù pǎo!', places: ['coast'],
    match: ['海嘯', '高處', 'tsunami', 'higher ground', 'high ground', 'sóng thần', 'chỗ cao'],
    means: ['Tsunami warning. Get to high ground!', 'Cảnh báo sóng thần. Chạy lên chỗ cao!'],
    who: ['Sirens and loudspeakers, police and residents.', 'Còi báo động, loa phát thanh, cảnh sát và người dân.'],
    why: ['The public siren repeats 5 seconds on and 5 seconds off, then a Chinese message tells everyone to go to high ground.', 'Còi báo kêu 5 giây, nghỉ 5 giây, lặp lại, rồi có lời nhắn tiếng Trung yêu cầu mọi người lên chỗ cao.'],
    act: ['Go uphill or inland on foot at once. Do not drive, and do not go back for belongings.', 'Đi bộ lên chỗ cao hoặc vào sâu trong đất liền ngay. Không lái xe và không quay lại lấy đồ.'], sources: ['guide'] },
  { id: 'elevator', zh: '不要搭電梯，走樓梯。', py: 'Bú yào dā diàntī, zǒu lóutī.', places: ['city'],
    match: ['電梯', '樓梯', 'elevator', 'lift', 'stairs', 'thang máy', 'thang bộ'],
    means: ['Do not take the lift. Use the stairs.', 'Không đi thang máy. Hãy đi thang bộ.'],
    who: ['Building guards, hotel or shop staff, teachers.', 'Bảo vệ tòa nhà, nhân viên khách sạn hoặc cửa hàng, giáo viên.'],
    why: ['After an earthquake, aftershocks may follow and the building may be damaged.', 'Sau động đất có thể còn dư chấn và tòa nhà có thể đã hư hại.'],
    act: ['Once the shaking stops, leave a damaged building by the stairs. Do not push or rush.', 'Khi hết rung, rời tòa nhà hư hại bằng thang bộ. Không chen lấn.'], sources: ['quake'] },
  { id: 'stayput', zh: '留在原地，不要往溪谷走。', py: 'Liú zài yuándì, bú yào wǎng xīgǔ zǒu.', places: ['mountain'],
    match: ['留在原地', '原地', '溪谷', '下切', 'stay where you are', 'stay put', 'valley', 'ở yên', 'đứng yên', 'thung lũng'],
    means: ['Stay where you are. Do not go down into the valley.', 'Ở yên tại chỗ. Đừng đi xuống thung lũng.'],
    who: ['A 119 dispatcher, mountain rescuers or experienced hikers.', 'Tổng đài 119, đội cứu hộ núi hoặc người leo núi có kinh nghiệm.'],
    why: ['Moving makes you harder to find. Staying put, sending your coordinates and making noise helps rescuers reach you.', 'Di chuyển khiến bạn khó được tìm thấy hơn. Ở yên, gửi tọa độ và tạo tiếng động giúp đội cứu hộ tìm đến bạn.'],
    act: ['If the spot is safe, stay there. Give 119 your GPS coordinates or the last trail marker you saw.', 'Nếu chỗ bạn đứng an toàn, hãy ở lại. Báo cho 119 tọa độ GPS hoặc cột mốc đường mòn cuối cùng bạn thấy.'], sources: ['hike'] },
  { id: 'chief', zh: '里長請大家先離開。', py: 'Lǐzhǎng qǐng dàjiā xiān líkāi.', places: ['village', 'city'],
    match: ['里長', '村長', '鄰長', '廣播', 'village chief', 'li chief', 'lizhang', 'loudspeaker', 'trưởng thôn', 'trưởng làng', 'loa phường'],
    means: ['The village chief asks everyone to leave first.', 'Trưởng thôn đề nghị mọi người rời đi trước.'],
    who: ['里長 (lǐzhǎng, in cities) and 村長 (cūnzhǎng, in villages) are elected neighbourhood leaders. They may not wear a uniform.', '里長 (lǐzhǎng, ở thành phố) và 村長 (cūnzhǎng, ở làng) là người đứng đầu khu dân cư do dân bầu. Họ có thể không mặc đồng phục.'],
    why: ['Village chiefs help local government move residents out before a disaster and know who lives there. Visitors are often not on their list.', 'Trưởng thôn giúp chính quyền đưa người dân đi trước khi thiên tai xảy ra và biết ai sống ở đó. Du khách thường không có trong danh sách của họ.'],
    act: ['Tell them you are a visitor, how many people are with you and where you are staying.', 'Nói với họ bạn là du khách, đi cùng mấy người và đang ở đâu.'], sources: ['chiefs'] },
  { id: 'register', zh: '請先登記，出示證件。', py: 'Qǐng xiān dēngjì, chūshì zhèngjiàn.', places: ['village', 'city'],
    match: ['登記', '證件', '身分證', '護照', 'register', 'your id', 'passport', 'đăng ký', 'giấy tờ', 'hộ chiếu'],
    means: ['Please register first and show your ID.', 'Xin đăng ký trước và xuất trình giấy tờ.'],
    who: ['Staff or volunteers at an emergency shelter.', 'Nhân viên hoặc tình nguyện viên ở nơi trú ẩn.'],
    why: ['Shelters register people to know who is there and to arrange beds and supplies. Being asked for ID does not mean you are in trouble.', 'Nơi trú ẩn cần đăng ký để biết có ai ở đó và sắp xếp chỗ ngủ, đồ dùng. Việc hỏi giấy tờ không có nghĩa là bạn vi phạm điều gì.'],
    act: ['Show your passport or residence card. If you lost it, say so. Tell them about medicine, allergies and food you cannot eat.', 'Đưa hộ chiếu hoặc thẻ cư trú. Nếu bị mất, hãy nói rõ. Báo cho họ về thuốc, dị ứng và món bạn không ăn được.'], sources: ['shelter'] },
  { id: 'suspended', zh: '明天停班停課。', py: 'Míngtiān tíng bān tíng kè.', places: ['city', 'village'],
    match: ['停班', '停課', '颱風假', 'typhoon day', 'typhoon holiday', 'no class', 'nghỉ bão', 'nghỉ học', 'nghỉ làm'],
    means: ['Work and classes are suspended tomorrow.', 'Ngày mai nghỉ làm và nghỉ học.'],
    who: ['City and county governments, schools, employers and the news.', 'Chính quyền thành phố và huyện, trường học, công ty và tin tức.'],
    why: ['Each city or county decides separately, so the next city may be different. People may call it a “typhoon holiday”, but it is a safety measure, not a day for trips.', 'Mỗi thành phố hoặc huyện tự quyết định nên nơi bên cạnh có thể khác. Nhiều người gọi là “ngày nghỉ bão”, nhưng đây là biện pháp an toàn, không phải ngày đi chơi.'],
    act: ['Check the official list for your city. Stay in and avoid mountains, rivers and the coast.', 'Xem danh sách chính thức của thành phố bạn ở. Ở trong nhà, tránh núi, sông và biển.'], sources: ['closure', 'guide'] }
];

const fold = s => String(s ?? '').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
const hasTerm = (text, term) => /^[a-z ]+$/.test(term) ? new RegExp('\\b' + term + '\\b').test(text) : text.includes(term);
// Best matches first. Returns [] when nothing is recognised; the caller must say so rather than guess.
export function findExplanations(text, place = 'all') {
  const query = fold(text);
  const pool = EXPLANATIONS.filter(e => place === 'all' || e.places.includes(place));
  if (!query) return pool;
  // A phrase that was heard is searched everywhere, so a wrong place filter cannot hide it.
  return EXPLANATIONS
    .map(e => ({ e, score: e.match.map(fold).filter(m => hasTerm(query, m)).reduce((n, m) => n + m.length, 0) }))
    .filter(x => x.score > 0).sort((a, b) => b.score - a.score).map(x => x.e);
}

export const COPY = {
  en: {
    langLabel: 'My language', urgent: 'In immediate danger, move to safety and call 119 first.', call: 'Call 119',
    tabTalk: 'Talk together', tabWhy: 'Why are they saying this?',
    talkIntro: 'Tap a sentence, then show the screen to the person next to you. They can tap a reply in Chinese.',
    play: 'Play in Chinese', show: 'Show this screen', theySay: 'They say', answer: 'Tap your answer', back: 'Choose another sentence',
    history: 'This conversation', clear: 'Clear', you: 'You', they: 'Local person',
    own: 'Say something else', ownHint: 'AI translates your sentence into Chinese. It can be wrong, so keep it short and simple.', ownLabel: 'Your sentence', toZh: 'Translate to Chinese',
    service: 'AI service', online: 'Groq and Gemini send the text online. Do not include passport numbers.', busy: 'Translating…', failed: 'Translation is unavailable. The saved cards above still work offline.',
    machine: 'Machine translation', original: 'Original',
    whyIntro: 'Type, paste or record what you heard. Or choose where you are.', heard: 'What did they say?', heardPlaceholder: 'For example: 請立即撤離', where: 'Where are you?',
    means: 'It means', who: 'Who usually says it', why: 'Why', act: 'What to do', none: 'There is no saved explanation for this. SafeReady will not guess the reason.', noneAct: 'If the person looks urgent, follow them to safety and ask them to tap a reply.', translate: 'Translate only', sources: 'Sources',
    review: 'Saved explanations are short summaries of the linked sources. Follow the instructions of officials on site.'
  },
  vi: {
    langLabel: 'Ngôn ngữ của tôi', urgent: 'Nếu đang nguy hiểm, hãy đến chỗ an toàn và gọi 119 trước.', call: 'Gọi 119',
    tabTalk: 'Nói chuyện cùng nhau', tabWhy: 'Vì sao họ nói vậy?',
    talkIntro: 'Bấm một câu rồi đưa màn hình cho người bên cạnh. Họ có thể bấm câu trả lời bằng tiếng Trung.',
    play: 'Phát tiếng Trung', show: 'Đưa màn hình này cho họ xem', theySay: 'Họ nói', answer: 'Bấm câu trả lời của bạn', back: 'Chọn câu khác',
    history: 'Cuộc trò chuyện này', clear: 'Xóa', you: 'Bạn', they: 'Người địa phương',
    own: 'Nói câu khác', ownHint: 'AI dịch câu của bạn sang tiếng Trung. Bản dịch có thể sai, nên hãy viết ngắn và đơn giản.', ownLabel: 'Câu của bạn', toZh: 'Dịch sang tiếng Trung',
    service: 'Dịch vụ AI', online: 'Groq và Gemini gửi nội dung lên mạng. Đừng nhập số hộ chiếu.', busy: 'Đang dịch…', failed: 'Chưa dịch được. Các thẻ có sẵn ở trên vẫn dùng được khi mất mạng.',
    machine: 'Bản dịch máy', original: 'Câu gốc',
    whyIntro: 'Nhập, dán hoặc ghi âm câu bạn nghe được. Hoặc chọn nơi bạn đang đứng.', heard: 'Họ đã nói gì?', heardPlaceholder: 'Ví dụ: 請立即撤離', where: 'Bạn đang ở đâu?',
    means: 'Nghĩa là', who: 'Ai thường nói câu này', why: 'Vì sao', act: 'Nên làm gì', none: 'Chưa có giải thích sẵn cho câu này. SafeReady sẽ không đoán lý do.', noneAct: 'Nếu họ có vẻ gấp, hãy theo họ đến chỗ an toàn và nhờ họ bấm câu trả lời.', translate: 'Chỉ dịch', sources: 'Nguồn',
    review: 'Phần giải thích là tóm tắt ngắn từ các nguồn được dẫn. Hãy làm theo hướng dẫn của người có trách nhiệm tại chỗ.'
  }
};

// Only the text to translate is sent. Never the conversation, the location or the profile.
export function translationRequest(text, language, provider) {
  return { mode: 'translate', text: String(text ?? '').trim().slice(0, 500), language, provider };
}

const CSS = `<style>
.bridge{display:grid;gap:18px;min-width:0}.bridge h2,.bridge h3,.bridge p{margin:0;overflow-wrap:anywhere}
.bridge-top{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between}
.bridge-top p{flex:1 1 240px}.bridge select{min-height:44px;padding:6px 10px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--ink)}
.bridge-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.bridge [aria-pressed=true]{background:var(--primary-solid)!important;color:var(--on-primary)!important;border-color:var(--primary-solid)!important}
.bridge-cards{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}
.bridge-cards .btn{display:grid;justify-items:start;justify-content:stretch;text-align:left;gap:2px;padding:13px 16px}
.bridge-cards .btn span{font-weight:500;color:var(--secondary)}
.bridge-say{background:var(--panel-soft);border-radius:14px;padding:clamp(18px,4vw,32px);display:grid;gap:10px}
.bridge-say .zh{font-size:clamp(1.75rem,6vw,2.7rem);line-height:1.35;font-weight:700}
.bridge-say .own{font-size:1.2rem;font-weight:600}
.bridge-log{list-style:none;margin:0;padding:0;display:grid;gap:8px}.bridge-log li{display:grid;gap:2px;padding-top:8px;border-top:1px solid var(--line)}
.bridge dl{margin:0;display:grid;gap:12px}.bridge dt{font-weight:700}.bridge dd{margin:2px 0 0}
.bridge textarea{width:100%;padding:12px}
</style>`;

let savedLang = '';
export function mountLocalBridge(host, appLang = 'en') {
  let me = savedLang || (appLang === 'vi' ? 'vi' : 'en');
  let tab = 'talk', group = 'help', place = 'all', current = null, reply = null, log = [], stopVoice = () => {};
  let heardText = '', provider = 'groq';
  const abort = new AbortController();
  const tr = (item) => item[me];
  const pair = list => list[me === 'vi' ? 1 : 0];
  const $ = s => host.querySelector(s);
  const speakButton = (zh, label) => canSpeak() ? `<button type="button" class="btn" data-speak="${esc(zh)}">${esc(label)}</button>` : '';

  function draw(focusSelector) {
    stopVoice(); stopVoice = () => {}; stopGuidance();
    const t = COPY[me];
    host.innerHTML = `${CSS}<div class="bridge" lang="${me}">
      <section class="card bridge-top"><p>${esc(t.urgent)}</p><a class="btn help-btn" href="tel:119">${esc(t.call)}</a>
        <label>${esc(t.langLabel)} <select id="bridge-lang"><option value="en">English</option><option value="vi">Tiếng Việt</option></select></label></section>
      <div class="bridge-row"><button type="button" class="chip" data-tab="talk" aria-pressed="${tab === 'talk'}">${esc(t.tabTalk)}</button><button type="button" class="chip" data-tab="why" aria-pressed="${tab === 'why'}">${esc(t.tabWhy)}</button></div>
      ${tab === 'talk' ? talkView(t) : whyView(t)}</div>`;
    $('#bridge-lang').value = me;
    $('#bridge-lang').onchange = e => { me = savedLang = e.target.value; draw('#bridge-lang'); };
    host.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { tab = b.dataset.tab; draw(`[data-tab=${tab}]`); }; });
    if (tab === 'talk') wireTalk(t); else wireWhy(t);
    wireSpeak();
    if (focusSelector) $(focusSelector)?.focus();
  }
  function wireSpeak() {
    host.querySelectorAll('[data-speak]').forEach(b => { b.onclick = () => speakGuidance(b.dataset.speak, 'zh'); });
  }
  const providerSelect = t => `<label>${esc(t.service)} <select id="bridge-provider"><option value="groq">Groq</option><option value="gemini">Google Gemini</option><option value="local">Local Ollama</option></select></label>`;

  function talkView(t) {
    const history = log.length ? `<section class="card stack"><div class="bridge-row"><h3>${esc(t.history)}</h3><button type="button" class="btn" id="bridge-clear">${esc(t.clear)}</button></div>
      <ol class="bridge-log">${log.map(x => `<li><small>${esc(x.from === 'me' ? t.you : t.they)}</small><span lang="zh-Hant">${esc(x.zh)}</span><span>${esc(x[me] ?? x.own)}</span></li>`).join('')}</ol></section>` : '';
    if (current) {
      const replies = current.replies || DEFAULT_REPLIES;
      return `<section class="card stack"><p class="hint">${esc(t.show)}</p>
        <div class="bridge-say"><p class="zh" lang="zh-Hant" id="bridge-current" tabindex="-1">${esc(current.zh)}</p>${current.py ? `<p lang="zh-Latn-pinyin">${esc(current.py)}</p>` : ''}<p class="own">${esc(tr(current) ?? current.own)}</p>${current.machine ? `<small lang="zh-Hant">機器翻譯，可能有誤</small><small>${esc(t.machine)}</small>` : ''}</div>
        <div class="bridge-row">${speakButton(current.zh, t.play)}<button type="button" class="btn" id="bridge-back">${esc(t.back)}</button></div></section>
        ${reply ? `<section class="card stack"><h3>${esc(t.theySay)}</h3><div class="bridge-say"><p class="zh" id="bridge-reply" tabindex="-1">${esc(tr(reply) ?? reply.own)}</p><p lang="zh-Hant">${esc(reply.zh)}</p>${reply.machine ? `<small>${esc(t.machine)}</small>` : ''}</div>
          ${reply.ask ? `<p>${esc(t.answer)}</p><div class="bridge-row">${ANSWERS[reply.ask].map((a, i) => `<button type="button" class="btn" data-answer="${i}">${esc(tr(a))}</button>`).join('')}</div>` : ''}</section>` : ''}
        <section class="card stack" lang="zh-Hant"><h3>請點選您的回覆，對方會看到翻譯</h3>
          <div class="bridge-cards">${replies.map(id => `<button type="button" class="btn" data-reply="${id}">${esc(REPLIES[id].zh)}</button>`).join('')}</div>
          <details><summary>其他回覆</summary><div class="bridge-cards" style="margin-top:12px">${Object.keys(REPLIES).filter(id => !replies.includes(id)).map(id => `<button type="button" class="btn" data-reply="${id}">${esc(REPLIES[id].zh)}</button>`).join('')}</div>
            <label style="display:block;margin-top:14px">或輸入中文（AI 翻譯，可能有誤；選用線上服務時文字會傳送至網路）<textarea id="bridge-zh" rows="2" maxlength="500"></textarea></label><button type="button" class="btn" id="bridge-zh-send">翻譯給對方看</button></details>
          <p role="status" id="bridge-zh-status"></p></section>${history}`;
    }
    const g = GROUPS.find(x => x.id === group);
    return `<section class="card stack"><p>${esc(t.talkIntro)}</p>
      <div class="bridge-row">${GROUPS.map(x => `<button type="button" class="chip" data-group="${x.id}" aria-pressed="${x.id === group}">${esc(tr(x))}</button>`).join('')}</div>
      <div class="bridge-cards">${g.cards.map((c, i) => `<button type="button" class="btn" data-card="${i}">${esc(tr(c))}<span lang="zh-Hant">${esc(c.zh)}</span></button>`).join('')}</div></section>
      <section class="card stack"><h3>${esc(t.own)}</h3><p class="hint">${esc(t.ownHint)} ${esc(t.online)}</p><label>${esc(t.ownLabel)}<textarea id="bridge-own" rows="2" maxlength="500"></textarea></label>
        <div class="bridge-row">${providerSelect(t)}<button type="button" class="btn btn-primary" id="bridge-own-send">${esc(t.toZh)}</button></div><p role="status" id="bridge-own-status"></p></section>${history}`;
  }

  function say(card) { current = card; reply = null; log.push({ from: 'me', ...card }); draw('#bridge-current'); }
  function hear(item) { reply = item; log.push({ from: 'local', ...item }); draw('#bridge-reply'); }

  async function translate(text, language, statusEl, button) {
    const t = COPY[me];
    button.disabled = true; statusEl.textContent = t.busy;
    try {
      const response = await fetch('/api/assist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(translationRequest(text, language, provider)), signal: abort.signal });
      if (!response.ok) throw Error();
      const out = String((await response.json()).text || '').trim();
      if (!out) throw Error();
      return statusEl.isConnected ? out : null;   // the person already moved on
    } catch {
      if (statusEl.isConnected) statusEl.textContent = t.failed;
      return null;
    } finally { button.disabled = false; }
  }
  const myLanguage = () => me === 'vi' ? 'Tiếng Việt' : 'English';
  function wireProvider() {
    const s = $('#bridge-provider');
    if (s) { s.value = provider; s.onchange = () => { provider = s.value; }; }
  }

  function wireTalk() {
    wireProvider();
    host.querySelectorAll('[data-group]').forEach(b => { b.onclick = () => { group = b.dataset.group; draw(`[data-group=${group}]`); }; });
    host.querySelectorAll('[data-card]').forEach(b => { b.onclick = () => say(GROUPS.find(x => x.id === group).cards[Number(b.dataset.card)]); });
    host.querySelectorAll('[data-reply]').forEach(b => { b.onclick = () => hear(REPLIES[b.dataset.reply]); });
    host.querySelectorAll('[data-answer]').forEach(b => { b.onclick = () => say(ANSWERS[reply.ask][Number(b.dataset.answer)]); });
    if ($('#bridge-back')) $('#bridge-back').onclick = () => { current = reply = null; draw(`[data-group=${group}]`); };
    if ($('#bridge-clear')) $('#bridge-clear').onclick = () => { log = []; current = reply = null; draw(`[data-group=${group}]`); };
    if ($('#bridge-own-send')) $('#bridge-own-send').onclick = async e => {
      const text = $('#bridge-own').value.trim();
      if (!text) { $('#bridge-own').focus(); return; }
      const zh = await translate(text, '繁體中文', $('#bridge-own-status'), e.currentTarget);
      if (zh) say({ zh, own: text, machine: true });
    };
    if ($('#bridge-zh-send')) $('#bridge-zh-send').onclick = async e => {
      const text = $('#bridge-zh').value.trim();
      if (!text) { $('#bridge-zh').focus(); return; }
      const own = await translate(text, myLanguage(), $('#bridge-zh-status'), e.currentTarget);
      if (own) hear({ zh: text, own, machine: true });
      else if ($('#bridge-zh-status')) $('#bridge-zh-status').textContent = '目前無法翻譯，請點選上方的回覆。';
    };
  }

  function whyView(t) {
    return `<section class="card stack"><p>${esc(t.whyIntro)}</p><label for="bridge-heard">${esc(t.heard)}</label><textarea id="bridge-heard" rows="2" maxlength="500" placeholder="${esc(t.heardPlaceholder)}">${esc(heardText)}</textarea><div id="bridge-voice" lang="zh-Hant"></div>
      <p>${esc(t.where)}</p><div class="bridge-row">${PLACES.map(p => `<button type="button" class="chip" data-place="${p.id}" aria-pressed="${p.id === place}">${esc(tr(p))}</button>`).join('')}</div></section>
      <div id="bridge-results" class="bridge" aria-live="polite"></div><p class="hint">${esc(t.review)}</p>`;
  }
  function drawResults(t) {
    const found = findExplanations(heardText, place);
    $('#bridge-results').innerHTML = found.length ? found.map((e, i) => `<details class="card" ${i === 0 && heardText.trim() ? 'open' : ''}><summary><strong lang="zh-Hant">${esc(e.zh)}</strong> · ${esc(pair(e.means))}</summary>
      <div class="stack" style="margin-top:14px"><p lang="zh-Latn-pinyin">${esc(e.py)}</p><dl><div><dt>${esc(t.act)}</dt><dd>${esc(pair(e.act))}</dd></div><div><dt>${esc(t.why)}</dt><dd>${esc(pair(e.why))}</dd></div><div><dt>${esc(t.who)}</dt><dd>${esc(pair(e.who))}</dd></div></dl>
      <div class="bridge-row">${speakButton(e.zh, t.play)}</div><p class="hint">${esc(t.sources)}: ${e.sources.map(k => `<a href="${esc(SOURCES[k].url)}" target="_blank" rel="noopener noreferrer">${esc(SOURCES[k].title)}</a>`).join(' · ')}</p></div></details>`).join('')
      : `<section class="card stack"><p><strong>${esc(t.none)}</strong></p><p>${esc(t.noneAct)}</p><p class="hint">${esc(t.online)}</p><div class="bridge-row">${providerSelect(t)}<button type="button" class="btn" id="bridge-translate">${esc(t.translate)}</button></div><p role="status" id="bridge-translate-status"></p></section>`;
    wireProvider(); wireSpeak();
    const button = $('#bridge-translate');
    if (button) button.onclick = async () => {
      const status = $('#bridge-translate-status'), out = await translate(heardText, myLanguage(), status, button);
      if (out) status.textContent = `${out} · ${t.machine}`;
    };
  }
  function wireWhy(t) {
    const input = $('#bridge-heard');
    input.addEventListener('input', () => { heardText = input.value; drawResults(t); });
    stopVoice = mountVoice($('#bridge-voice'), input, 'zh');
    host.querySelectorAll('[data-place]').forEach(b => { b.onclick = () => { place = b.dataset.place; heardText = ''; draw(`[data-place=${place}]`); }; });
    drawResults(t);
  }

  draw();
  return () => { abort.abort(); stopVoice(); stopGuidance(); };
}
