// Background for the first screen: fine vertical lines that bend away from the cursor and light up near it.
// Off-white on the page's black, nothing else. Still lines for anyone who prefers less motion.
(function(){
 var box=document.querySelector('.first'),cv=document.createElement('canvas');
 cv.className='lines';cv.setAttribute('aria-hidden','true');box.insertBefore(cv,box.firstChild);
 var c=cv.getContext('2d'),W=0,H=0,dpr=1,GAP=7,STEP=6,R=150,PUSH=34;
 var calm=window.matchMedia('(prefers-reduced-motion:reduce)');
 var tx=-9999,ty=-9999,mx=-9999,my=-9999,on=0,want=0,raf=0;
 function size(){var r=box.getBoundingClientRect();dpr=Math.min(window.devicePixelRatio||1,2);W=r.width;H=r.height;
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);c.setTransform(dpr,0,0,dpr,0,0);draw();}
 function draw(){
  c.clearRect(0,0,W,H);c.lineWidth=1;
  var k=on,r2=R*R,x,y,dx,dy,d2,f,nx;
  for(x=GAP/2;x<W;x+=GAP){
   var near=k>0&&Math.abs(x-mx)<R*2.2;
   c.beginPath();
   for(y=0;y<=H+STEP;y+=STEP){
    nx=x;
    if(near){dx=x-mx;dy=y-my;d2=dx*dx+dy*dy;f=Math.exp(-d2/r2)*k;
     if(f>.002){var d=Math.sqrt(d2)+.0001,e=Math.min(1,d/22);nx=x+dx/d*PUSH*f*e+(-dy/d)*PUSH*.3*f*e;}}
    y?c.lineTo(nx,y):c.moveTo(nx,y);
   }
   if(near){var h=Math.exp(-((x-mx)*(x-mx))/(r2*1.3))*k,g=c.createLinearGradient(0,my-R*1.8,0,my+R*1.8);
    g.addColorStop(0,'rgba(242,243,244,.07)');g.addColorStop(.5,'rgba(242,243,244,'+(.07+.48*h).toFixed(3)+')');g.addColorStop(1,'rgba(242,243,244,.07)');
    c.strokeStyle=g;}
   else c.strokeStyle='rgba(242,243,244,.07)';
   c.stroke();
  }
 }
 function tick(){
  mx+=(tx-mx)*.16;my+=(ty-my)*.16;on+=(want-on)*.08;draw();
  if(Math.abs(tx-mx)>.3||Math.abs(ty-my)>.3||Math.abs(want-on)>.005)raf=requestAnimationFrame(tick);else{on=want;raf=0;draw();}
 }
 function go(){if(!raf)raf=requestAnimationFrame(tick);}
 function move(e){if(calm.matches)return;var r=box.getBoundingClientRect();tx=e.clientX-r.left;ty=e.clientY-r.top;
  if(want===0&&on<.01){mx=tx;my=ty;}want=1;go();}
 box.addEventListener('pointermove',move);box.addEventListener('pointerdown',move);
 box.addEventListener('pointerleave',function(){want=0;go();});
 window.addEventListener('resize',size);size();
 window.LINES={at:function(x,y){move({clientX:x,clientY:y});}};
})();
