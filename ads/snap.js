// One screen at a time, like swiping to the next video.
// Phones: the browser snaps each section into place (CSS). Mouse and trackpad: one scroll gesture moves one screen.
// Up and down arrows move one screen. The top bar stays pinned and matches the section under it.
(function(){
 var list=[].slice.call(document.querySelectorAll('.first, main > section, .pale > section, .blue > section'));
 var calm=window.matchMedia('(prefers-reduced-motion:reduce)'),phone=window.matchMedia('(max-width:899px) and (any-pointer:coarse)');
 var bar=document.querySelector('.bar');
 var pad=document.createElement('div');pad.className='arrows';document.body.appendChild(pad);
 function mk(dir,label,path){var b=document.createElement('button');b.type='button';b.className='next '+dir;b.setAttribute('aria-label',label);
  b.innerHTML='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';pad.appendChild(b);return b;}
 var up=mk('up','Previous','M12 19V5M6 11l6-6 6 6'),dn=mk('dn','Next','M12 5v14M6 13l6 6 6-6');
 function top(e){return Math.round(e.getBoundingClientRect().top+window.scrollY);}
 function go(e){e.scrollIntoView({behavior:calm.matches?'auto':'smooth',block:'start'});}
 function after(){var y=window.scrollY+8;for(var i=0;i<list.length;i++)if(top(list[i])>y)return list[i];return null;}
 function before(){var y=window.scrollY-8,p=null;for(var i=0;i<list.length;i++)if(top(list[i])<y)p=list[i];return p;}
 function under(y){var e=document.elementsFromPoint(window.innerWidth/2,y).filter(function(x){return !pad.contains(x)&&!(bar&&bar.contains(x));})[0];return e&&e.closest('.pale,.blue');}
 function upd(){
  var end=list[list.length-1].getBoundingClientRect().top<window.innerHeight*.5,start=window.scrollY<40;
  dn.classList.toggle('gone',end);up.classList.toggle('gone',start);
  pad.classList.toggle('side',phone.matches&&!start);
  var lt=!!under(window.innerHeight-48);dn.classList.toggle('lt',lt);up.classList.toggle('lt',lt);
  if(bar){var l=under(bar.offsetHeight/2);bar.classList.toggle('lt',!!l);bar.style.background=l?getComputedStyle(l).backgroundColor:'';}
 }
 dn.onclick=function(){var n=after();if(n)go(n);};up.onclick=function(){var n=before();if(n)go(n);};
 window.addEventListener('scroll',upd,{passive:true});window.addEventListener('resize',upd);upd();
 // Mouse wheel and trackpad: one gesture, one screen. A section taller than the window scrolls normally until its end.
 var lock=false,quiet=0,acc=0;
 window.addEventListener('wheel',function(e){
  if(calm.matches||phone.matches||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  if(e.target.closest&&e.target.closest('input,textarea,select'))return;
  var d=e.deltaY,y=window.scrollY,h=window.innerHeight;
  if(lock){e.preventDefault();clearTimeout(quiet);quiet=setTimeout(function(){lock=false;acc=0;},220);return;}
  var cur=null;for(var i=0;i<list.length;i++){var t=top(list[i]);if(t<=y+8&&t+list[i].offsetHeight>y+8)cur=list[i];}
  if(d>0&&cur&&top(cur)+cur.offsetHeight>y+h+4)return;
  if(d<0&&cur&&top(cur)<y-4)return;
  var n=d>0?after():before();if(!n)return;
  e.preventDefault();acc+=d;if(Math.abs(acc)<24)return;
  lock=true;go(n);clearTimeout(quiet);quiet=setTimeout(function(){lock=false;acc=0;},700);
 },{passive:false});
 // Arrow keys and Page Up / Page Down also move one screen on desktop.
 window.addEventListener('keydown',function(e){
  if(phone.matches||e.target.closest&&e.target.closest('input,textarea,select,button'))return;
  var k=e.key,n=null;if(k==='ArrowDown'||k==='PageDown'||(k===' '&&!e.shiftKey))n=after();else if(k==='ArrowUp'||k==='PageUp'||(k===' '&&e.shiftKey))n=before();
  if(n){e.preventDefault();go(n);}
 });
})();
