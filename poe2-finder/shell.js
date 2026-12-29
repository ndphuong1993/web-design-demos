/* Sidebar workspace shell: one job per view. Selection != execution. */
(function(){
"use strict";
var current='finder';
function showView(name,focus){
  if(['finder','result','portal','lab'].indexOf(name)<0)name='finder';
  current=name;
  ['finder','result','portal','lab'].forEach(function(v){
    var el=document.getElementById('view-'+v);
    if(el)el.hidden=v!==name;});
  document.querySelectorAll('[data-view-btn]').forEach(function(b){
    if(b.dataset.viewBtn===name)b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');});
  document.querySelectorAll('[data-workspace-tab]').forEach(function(b){
    var active=b.dataset.workspaceTab==='lab'?name==='lab':name!=='lab';
    b.setAttribute('aria-pressed',active?'true':'false');});
  try{if(location.hash.indexOf('#s=')!==0)history.replaceState(null,'','#'+name)}catch(e){}
  if(focus)window.scrollTo({top:0,behavior:'smooth'});
  if(window.POE2_I18N)window.POE2_I18N.apply();
}
document.addEventListener('click',function(e){
  var wt=e.target.closest&&e.target.closest('[data-workspace-tab]');
  if(wt){
    var tgt=wt.dataset.workspaceTab;
    showView(tgt==='lab'?'lab':(current==='lab'?'finder':current),true);
    return;
  }
  var b=e.target.closest&&e.target.closest('[data-view-btn]');
  if(b){showView(b.dataset.viewBtn,true);return}
  if(e.target.closest&&e.target.closest('#generate')){
    setTimeout(function(){
      var blockers=document.getElementById('blockers');
      if(!blockers||!blockers.textContent.trim())showView('result',true);},60);return}
  if(e.target.closest&&e.target.closest('[data-portal-import],.portal-import')){
    setTimeout(function(){showView('finder',true)},60);}
});
window.POE2_SHELL={showView:showView,getView:function(){return current}};
document.addEventListener('DOMContentLoaded',function(){
  var h=location.hash.replace('#','');
  if(document.getElementById('generateProgress'))showView('result');
  else if(h.indexOf('s=')===0)showView('result');
  else if(['result','portal'].indexOf(h)>=0)showView(h);
  else showView('finder');
  /* Restored/shared result lands in Result, never a blank page.
     Leave-and-return pending Generate lands on its progress+Cancel. */
  setTimeout(function(){
    var hero=document.getElementById('resultHero');
    var banner=document.getElementById('sessionBanner');
    if(document.getElementById('generateProgress'))showView('result');
    else if(current==='finder'&&hero&&hero.textContent.trim()&&banner&&/restor|shared|khôi phục/i.test(banner.textContent))
      showView('result');},900);
});
})();
