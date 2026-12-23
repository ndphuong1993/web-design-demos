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
"Loading POE2 Best Build Finder…":"Đang tải POE2 Best Build Finder…"};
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
  walk(document.body);}
document.addEventListener('click',function(e){
  if(e.target.closest&&e.target.closest('#langToggle,#langToggleMobile'))
    setLang(lang==='vi'?'en':'vi');});
var pending=false;
new MutationObserver(function(){if(lang!=='vi'||pending)return;pending=true;
  requestAnimationFrame(function(){pending=false;walk(document.body)});})
  .observe(document.documentElement,{childList:true,subtree:true});
window.POE2_I18N={setLang:setLang,getLang:function(){return lang},apply:function(){walk(document.body)}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){walk(document.body)});
else walk(document.body);
})();
