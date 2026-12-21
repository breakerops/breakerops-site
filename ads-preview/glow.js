// First screen: a soft off-white glow follows the cursor on the plain black, like a flashlight.
// No lines, no bending. Fades out when the cursor leaves. Off for anyone who prefers less motion.
(function(){
 var box=document.querySelector('.first'),el=document.createElement('div');
 el.className='glow';el.setAttribute('aria-hidden','true');box.insertBefore(el,box.firstChild);
 var calm=window.matchMedia('(prefers-reduced-motion:reduce)');
 var tx=0,ty=0,x=0,y=0,a=0,want=0,raf=0;
 function tick(){x+=(tx-x)*.12;y+=(ty-y)*.12;a+=(want-a)*.07;
  el.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0)';el.style.opacity=a.toFixed(3);
  if(Math.abs(tx-x)>.2||Math.abs(ty-y)>.2||Math.abs(want-a)>.003)raf=requestAnimationFrame(tick);else raf=0;}
 function go(){if(!raf)raf=requestAnimationFrame(tick);}
 function move(e){if(calm.matches)return;var r=box.getBoundingClientRect();tx=e.clientX-r.left;ty=e.clientY-r.top;
  if(a<.02){x=tx;y=ty;}want=1;go();}
 box.addEventListener('pointermove',move);box.addEventListener('pointerdown',move);
 box.addEventListener('pointerleave',function(){want=0;go();});
 box.addEventListener('pointerup',function(e){if(e.pointerType!=='mouse'){want=0;go();}});
})();
