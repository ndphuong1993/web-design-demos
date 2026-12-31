/* EN default, VI toggle. Dictionary translates UI chrome; game names,
   numbers and creator content stay exact. */
(function(){
"use strict";
var defaultLang='en';
var dict={
"Finder":"Tìm build","Result":"Kết quả","Build portal":"Cổng build","Portal":"Cổng build",
"League":"Giải đấu","Level":"Cấp độ","Preset":"Chế độ","Generate":"Tạo build",
"What Generate will do":"Generate sẽ làm gì","Equipment":"Trang bị","Stats":"Chỉ số",
"Skill gems":"Ngọc kỹ năng","Passive tree":"Cây bị động","Light theme":"Giao diện sáng",
"Dark theme":"Giao diện tối","Clear all — everything open":"Xoá hết — để mở tất cả",
"tap a slot for its card":"chạm ô để xem thẻ","summary — open for the full tree":"tóm tắt — mở để xem cây đầy đủ",
"run Generate, then select a build":"Generate rồi chọn build","support sockets 1–5":"ô hỗ trợ 1–5",
"curated guides from all sources — YouTube coming later":"guide chọn lọc từ mọi nguồn — YouTube sắp có",
"Import to finder":"Đưa vào Finder","Open in PoB":"Mở trong PoB","Copy PoB code":"Sao chép mã PoB",
"Download .xml":"Tải .xml","Copy share link":"Sao chép link chia sẻ",
"Find closest real items":"Tìm vật phẩm thật gần nhất","Search upgrades":"Tìm nâng cấp",
"Pin what you have, leave the rest open, then Generate.":"Ghim thứ anh có, phần còn lại để mở, rồi Generate.",
"Selection ≠ execution:":"Chọn ≠ chạy:","Measured reference":"Bảng tham chiếu đã đo",
"About these items / gear models":"Về vật phẩm / mô hình trang bị",
"Live calc connected":"Máy tính trực tiếp đã kết nối",
"Full DPS":"DPS tối đa","Bossing":"Đánh boss","Balanced":"Cân bằng","Tanky":"Trâu bò",
"Class":"Lớp","Ascendancy":"Thăng hoa","Main skill":"Kỹ năng chính","Second skill":"Kỹ năng phụ",
"Supports":"Hỗ trợ","Pin":"Ghim","Open":"Để mở","Search":"Tìm kiếm","All":"Tất cả",
"Budget cap":"Giới hạn ngân sách","Total":"Tổng","Closest":"Gần nhất","Similar":"Tương tự","Weak":"Yếu",
"Weapon Set 1":"Bộ vũ khí 1","Weapon Set 2":"Bộ vũ khí 2","Combined":"Kết hợp",
"How to play":"Cách chơi","Damage breakdown":"Phân bổ sát thương","Ranked builds":"Xếp hạng build",
"Market-first — real listings":"Market-first — vật phẩm thật đang bán",
"Generated target — reference":"Mục tiêu tạo sẵn — tham chiếu",
"Market-first":"Ưu tiên thị trường","Generated target":"Mục tiêu tạo sẵn",
"Build source":"Nguồn build","Total budget cap (divine)":"Giới hạn ngân sách tổng (divine)",
"Total budget":"Ngân sách tổng","Per-slot caps (divine)":"Giới hạn từng ô (divine)",
"Per-slot caps":"Giới hạn từng ô","uncapped":"không giới hạn",
"Tick a slot to cap it; unchosen slots stay uncapped.":"Tick ô để giới hạn; ô không chọn vẫn không giới hạn.",
"Real market listing":"Vật phẩm thật trên thị trường","may sell":"có thể đã bán",
"Open listing on trade":"Mở vật phẩm trên trade","Partial result":"Kết quả một phần",
"Market-first result":"Kết quả Market-first","Real listings in this build":"Vật phẩm thật trong build này",
"Generated / pinned pieces":"Phần tạo sẵn / đã ghim",
"Generated — not a market listing":"Tạo sẵn — không phải vật phẩm đang bán",
"Listing pools":"Nhóm vật phẩm ứng viên","Budget set in Finder":"Ngân sách đặt ở Finder",
"cold runs can take ~3 minutes":"lần chạy lạnh có thể mất ~3 phút",
"Selection ≠ execution: changing source or budget only updates":"Chọn ≠ chạy: đổi nguồn hoặc ngân sách chỉ cập nhật",
"Real items for sale first, then PoB calculates DPS/EHP · price, listing age, may-sell risk":"Vật phẩm thật đang bán trước, rồi PoB tính DPS/EHP · giá, tuổi tin đăng, rủi ro đã bán",
"Ideal generated items · reference power ceiling · may not exist for sale":"Vật phẩm tạo sẵn lý tưởng · trần sức mạnh tham chiếu · có thể không có bán",
"Market-first Generate pulls real listing pools slot by slot":"Generate Market-first kéo nhóm vật phẩm thật từng ô",
"Flask, charm and jewel pieces are generated and labelled.":"Bình, charm và jewel là tạo sẵn và được ghi nhãn.",
"nothing searches until Generate is clicked.":"không tìm gì cho tới khi bấm Generate.",
"real listings, sample — may sell":"vật phẩm thật, mẫu — có thể đã bán",
"Finder history":"Lịch sử Finder","New finder":"Finder mới",
"No preset chosen":"Chưa chọn preset","No build source chosen":"Chưa chọn nguồn build",
"Draft":"Bản nháp","No finder history yet":"Chưa có lịch sử Finder",
"Restored from Finder history.":"Đã khôi phục từ lịch sử Finder.",
"Generate cancelled":"Generate đã huỷ","Generate failed":"Generate thất bại",
"No result was calculated and no numbers are shown; your selections and pins are kept exactly as they were.":"Không có kết quả nào được tính và không hiện số nào; lựa chọn và pin của anh được giữ nguyên như cũ.",
"No result yet — stats appear here from the real calc output once Generate has run. Nothing is pre-filled.":"Chưa có kết quả — chỉ số sẽ hiện ở đây từ kết quả tính thật sau khi Generate chạy. Không có gì điền sẵn.",
"No skills yet — skill gems appear here from the real calc output once Generate has run.":"Chưa có skill — ngọc skill sẽ hiện ở đây từ kết quả tính thật sau khi Generate chạy.",
"Run Generate and select a build — its calculated passive tree appears here.":"Chạy Generate và chọn một build — cây passive đã tính sẽ hiện ở đây.",
"Loading POE2 Best Build Finder…":"Đang tải POE2 Best Build Finder…",
"Mechanic archetype":"Cơ chế build","Loop steps":"Các bước vòng lặp",
"Engage — SET2 only":"Engage — chỉ Bộ vũ khí 2",
"Attribute requirements":"Yêu cầu thuộc tính","Comparability":"Khả năng so sánh",
"Weapon Set 1 — Giant's Blood dual two-handed":"Bộ vũ khí 1 — Giant's Blood cầm hai vũ khí hai tay",
"Weapon Set 2 — Greentusk ×2 (Engage SET2 only)":"Bộ vũ khí 2 — Greentusk ×2 (Engage chỉ ở Bộ 2)",
"two two-handed weapons (Weapon 1 + Weapon 2)":"hai vũ khí hai tay (Vũ khí 1 + Vũ khí 2)",
"Engage works only in Weapon Set 2 (Greentusk ×2);":"Engage chỉ dùng được ở Bộ vũ khí 2 (Greentusk ×2);",
"swap to Set 1 for the Giant's Blood two-handed pair.":"đổi sang Bộ 1 để dùng cặp hai tay Giant's Blood.",
"Spirit not reported — unknown":"Spirit chưa được báo — không rõ",
"not reported — unknown":"chưa được báo — không rõ",
"cost unknown — not reported":"chi phí không rõ — chưa được báo",
"trade price pending":"giá trade đang chờ","not priced yet":"chưa định giá",
"Strength":"Sức mạnh","Dexterity":"Khéo léo","Intelligence":"Trí tuệ",
"reserved":"đã giữ","free":"còn trống","Cost":"Chi phí","Main skill DPS":"DPS kỹ năng chính","Max hit taken":"Đòn lớn nhất chịu được","Max hit taken Phys / Ele / Chaos":"Đòn lớn nhất Vật lý / Nguyên tố / Hỗn mang","Max hit Fire / Cold / Lightning":"Đòn lớn nhất Lửa / Băng / Sét","Enemy: mapping":"Quái: mapping","Enemy: pinnacle":"Quái: pinnacle","Enemy: map boss":"Quái: boss map","Max Frenzy Charges":"Frenzy Charge tối đa","Parried recently":"Vừa Parried","Enemy Bleeding":"Quái đang chảy máu","Loop DPS continuous — upper bound":"DPS vòng lặp liên tục — giới hạn trên","Config assumptions not in this row — re-run Generate":"Giả định config chưa có trong hàng này — Generate lại",
"Suggest Upgrades":"Gợi ý nâng cấp","Fix Deficits":"Sửa thiếu hụt","Survival":"Sinh tồn","Damage":"Sát thương",
"Passives":"Bị động","Jewels & Anoint":"Jewel & Anoint","Buffs":"Buff","Build Health":"Sức khỏe build",
"Prioritize Fixes":"Ưu tiên sửa","Focus on Tree":"Xem trên cây","Find Slot Upgrade":"Tìm nâng cấp ô",
"Open Full Lab":"Mở full Lab","Critical":"Nghiêm trọng","Warning":"Cảnh báo","Notable":"Notable",
"Keystone":"Keystone","Support":"Hỗ trợ","Anoint":"Anoint","Jewel":"Jewel","Rune Fix":"Sửa Rune",
"Spirit":"Spirit","Optimization opportunities":"Cơ hội tối ưu","Click a preset to run PoB2 upgrade simulation":"Chọn một preset để chạy mô phỏng nâng cấp PoB2",
"Toggle Spirit reservation active or inactive in PoB calculation":"Bật hoặc tắt kỹ năng giữ chỗ Spirit khi tính toán PoB",
"Recalculating Spirit...":"Đang tính lại Spirit..."};
var keyDict={
  skillSpiritActive:{en:"Active",vi:"Đang bật"},
  skillSpiritInactive:{en:"Inactive",vi:"Đang tắt"},
  skillSpiritToggleTip:{en:"Toggle Spirit reservation active or inactive in PoB calculation",vi:"Bật hoặc tắt kỹ năng giữ chỗ Spirit khi tính toán PoB"},
  skillSpiritSyncing:{en:"Recalculating Spirit...",vi:"Đang tính lại Spirit..."}
};
function t(key){var e=keyDict[key];return e?(e[lang]||e.en):key;}
var lang=defaultLang;
try{lang=localStorage.getItem('poe2-finder-lang')||defaultLang}catch(e){}
if(lang!=='vi')lang='en';
var originals=new WeakMap();
function trText(node){
  if(!originals.has(node))originals.set(node,node.nodeValue);
  var orig=originals.get(node);
  if(lang==='en'){if(node.nodeValue!==orig)node.nodeValue=orig;return}
  var out=orig;
  Object.keys(dict).sort(function(a,b){return b.length-a.length}).forEach(function(k){
    if(out.indexOf(k)>=0)out=out.split(k).join(dict[k]);});
  if(node.nodeValue!==out)node.nodeValue=out;
}
function walk(root){
  if(!root)return;
  var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){
    var p=n.parentElement;if(!p||/SCRIPT|STYLE|TEXTAREA/.test(p.tagName)||p.closest('[data-no-i18n]'))return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT}});
  var nodes=[];while(w.nextNode())nodes.push(w.currentNode);
  nodes.forEach(trText);
  document.documentElement.lang=lang;
  document.querySelectorAll('#langToggle,#langToggleMobile').forEach(function(b){
    b.textContent=lang==='vi'?'EN · English':'VI · Tiếng Việt';
    b.setAttribute('aria-label',lang==='vi'?'Switch to English':'Chuyển sang Tiếng Việt');});
}
function setLang(next){lang=next==='vi'?'vi':'en';
  try{localStorage.setItem('poe2-finder-lang',lang)}catch(e){}
  walk(document.body);
  try{document.dispatchEvent(new CustomEvent('poe2:lang-change',{detail:{lang:lang}}));}catch(e){}}
document.addEventListener('click',function(e){
  if(e.target.closest&&e.target.closest('#langToggle,#langToggleMobile'))
    setLang(lang==='vi'?'en':'vi');});
var pending=false;
new MutationObserver(function(){if(lang!=='vi'||pending)return;pending=true;
  requestAnimationFrame(function(){pending=false;walk(document.body)});})
  .observe(document.documentElement,{childList:true,subtree:true});
window.POE2_I18N={setLang:setLang,getLang:function(){return lang},t:t,apply:function(){walk(document.body)}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){walk(document.body)});
else walk(document.body);
})();
