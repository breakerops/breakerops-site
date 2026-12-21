// One screen at a time, like swiping to the next video.
// Phones: the browser snaps each section into place (CSS). Mouse and trackpad: one scroll gesture moves one screen.
// A down arrow moves to the next screen and hides on the last one. Plain scrolling for anyone who prefers less motion.
(function(){
 var list=[].slice.call(document.querySelectorAll('.first, main > section, .pale > section, .blue > section'));
 var calm=window.matchMedia('(prefers-reduced-motion:reduce)'),fine=window.matchMedia('(pointer:fine)'),phone=window.matchMedia('(max-width:899px) and (any-pointer:coarse)');
 var b=document.createElement('button');b.type='button';b.className='next';b.setAttribute('aria-label','Next');
 b.innerHTML='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
 document.body.appendChild(b);
 function top(e){return Math.round(e.getBoundingClientRect().top+window.scrollY);}
 function go(e){e.scrollIntoView({behavior:calm.matches?'auto':'smooth',block:'start'});}
 function after(){var y=window.scrollY+8;for(var i=0;i<list.length;i++)if(top(list[i])>y)return list[i];return null;}
 function before(){var y=window.scrollY-8,p=null;for(var i=0;i<list.length;i++)if(top(list[i])<y)p=list[i];return p;}
 // On phones the arrow is only a hint on the first screen; swiping does the rest.
 function upd(){b.classList.toggle('gone',list[list.length-1].getBoundingClientRect().top<window.innerHeight*.5||(phone.matches&&window.scrollY>40));
  var e=document.elementsFromPoint(window.innerWidth/2,window.innerHeight-48).filter(function(x){return x!==b&&!b.contains(x);})[0],l=e&&e.closest('.pale,.blue');b.classList.toggle('lt',!!l);}
 b.onclick=function(){var n=after();if(n)go(n);};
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
})();
