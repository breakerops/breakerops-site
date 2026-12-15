// Moving drawings for the three products. Each is drawn on a 400 by 400 canvas from a clock in seconds.
// They start when scrolled into view, stop when out of view, and show one still frame if the viewer prefers less motion.
var MOTION=(function(){
 var W='#fff',G4=['#4285f4','#eb4335','#fbbc05','#34a853'],CO=['#0f8df2','#22b8e0','#6fd0a0','#f3c65a','#f58a6a','#ee5c9c','#8c48ff'];
 function blend(c,x0,y0,x1,y1){var g=c.createLinearGradient(x0,y0,x1,y1);CO.forEach(function(k,i){g.addColorStop(i/(CO.length-1),k);});return g;}
 function cl(x){return x<0?0:x>1?1:x;}
 function seg(t,a,b){return cl((t-a)/(b-a));}
 function io(x){return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;}
 function out(x){return 1-Math.pow(1-x,3);}
 function disc(c,x,y,r,col,al){if(r<=0||al<=0)return;c.globalAlpha=al==null?1:al;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.globalAlpha=1;}

 // Google: a lens passes over many searches, picks the ones worth paying for, and they add up.
 var marks=[],picks=[[2,1],[6,2],[10,1],[9,5],[5,6],[1,5],[3,10],[7,9],[11,10]];
 for(var r=0;r<13;r++)for(var q=0;q<13;q++)marks.push({x:32+q*28,y:32+r*28,p:picks.some(function(k){return k[0]===q&&k[1]===r;}),d:Math.hypot(q-6,r-6)/8.5});
 function lens(u){return [196+142*Math.sin(u*Math.PI*3-Math.PI/2),50+286*u];}
 marks.forEach(function(m){if(!m.p)return;var b=1e9;for(var u=0;u<=1;u+=.005){var l=lens(u),d=Math.hypot(l[0]-m.x,l[1]-m.y);if(d<b){b=d;m.u=u;}}});
 marks.filter(function(m){return m.p;}).sort(function(a,b){return a.u-b.u;}).forEach(function(m,i){var w=i*Math.PI/4-Math.PI/2;m.k=G4[i%4];m.tx=200+(i===8?0:58*Math.cos(w));m.ty=200+(i===8?0:58*Math.sin(w));});
 function google(c,t){
  var L=8.4,first=t<L,s=t%L,u=io(seg(s,.9,5.1))*.35+seg(s,.9,5.1)*.65,l=lens(u),la=seg(s,.7,1)*(1-seg(s,5,5.3)),g=io(seg(s,5.2,6.3)),end=seg(s,7.6,8.3);
  [0,1].forEach(function(pass){marks.forEach(function(m){if(!!m.p!==!!pass)return;
   var a=first?out(seg(s,m.d*.7,m.d*.7+.35)):1,near=la*cl(1-Math.hypot(l[0]-m.x,l[1]-m.y)/66);
   if(m.p&&u>=m.u&&s>.9){var k=out(seg(u,m.u,m.u+.05)),x=m.x+(m.tx-m.x)*g,y=m.y+(m.ty-m.y)*g,big=out(seg(s,5.7,6.6))*(1-io(end));
    if(end<1)disc(c,x,y,(2+7*k+3*near)*(1-io(end))+11*big,m.k);}
   else disc(c,m.x,m.y,(2+3.4*near)*a,W,(.45+.55*near)*a*(Math.hypot(m.x-200,m.y-200)<90?1-g*(1-end):1));});});
  if(la>0){c.globalAlpha=la;c.strokeStyle=W;c.lineWidth=2.5;c.beginPath();c.arc(l[0],l[1],46,0,7);c.stroke();c.beginPath();c.moveTo(l[0]+33,l[1]+33);c.lineTo(l[0]+58,l[1]+58);c.lineWidth=5;c.lineCap='round';c.stroke();c.globalAlpha=1;}
 }

 // ChatGPT: a question, an answer writing itself out, then the ad landing below it.
 var rows=[[62,38,84,50,58],[96,44,70,66],[40,78,52,92],[74,60,36,88,30],[54,100,46]];
 function line(c,x,y,w,al){if(w<=0)return;c.globalAlpha=al;c.strokeStyle=W;c.lineWidth=7;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.stroke();c.globalAlpha=1;}
 function pill(c,x,y,w,h){var r=h/2;c.beginPath();c.arc(x+r,y+r,r,Math.PI/2,Math.PI*1.5);c.arc(x+w-r,y+r,r,-Math.PI/2,Math.PI/2);c.closePath();}
 function chat(c,t){
  var s=t%8,o=1-seg(s,7,7.6),up=-26*io(seg(s,7,7.7)),a=out(seg(s,0,.5)),i,j;
  c.save();c.translate(0,up);
  c.globalAlpha=o*a;c.strokeStyle=W;c.lineWidth=2.5;pill(c,384-212*a,22,212*a+.01<60?60:212*a,60);c.stroke();c.globalAlpha=1;
  line(c,206,52,64*out(seg(s,.4,.7)),o);line(c,286,52,66*out(seg(s,.65,.95)),o);
  var tm=1.3;for(i=0;i<rows.length;i++){var x=20;for(j=0;j<rows[i].length;j++){var d=rows[i][j]/300;line(c,x,130+i*34,(rows[i][j]-4)*out(seg(s,tm,tm+d)),(.42)*o);tm+=d*.62;x+=rows[i][j]+14;}}
  var b=seg(s,tm+.25,tm+.6),e=io(seg(s,tm+.55,tm+1.25)),h=72*out(b);
  if(h>0){c.globalAlpha=o;c.fillStyle=W;pill(c,16+36-h/2,308+36-h/2,h+(368-72)*e,h);c.fill();
   for(i=0;i<2;i++){var k=seg(s,tm+1.3+i*.45,tm+2.5+i*.45);if(k>0&&k<1){c.globalAlpha=(1-k)*o;c.strokeStyle=W;c.lineWidth=2.5;pill(c,16-13*k,308-13*k,368+26*k,72+26*k);c.stroke();}}
   c.strokeStyle='#15181b';c.lineWidth=8;c.lineCap='round';[[58,332,120],[58,358,190]].forEach(function(q,i){var k=out(seg(s,tm+1+i*.18,tm+1.4+i*.18));if(k<=0)return;c.globalAlpha=o;c.beginPath();c.moveTo(q[0],q[1]);c.lineTo(q[0]+q[2]*k,q[1]);c.stroke();});
   c.globalAlpha=1;}
  c.restore();
 }

 // Microsoft: one campaign running down many lines to two places, a Copilot answer and a Bing search.
 var wires=[];
 for(var n=0;n<14;n++){var top=n<7,k=n%7,y0=200+(n-6.5)*8.6,y1=(top?66:270)+k*10.5;wires.push({a:[80+Math.sqrt(Math.max(0,60*60-(y0-200)*(y0-200)))-8,y0],b:[190,y0],c:[190,y1],d:[282,y1],o:(n*.37)%1});}
 function bez(w,u){var v=1-u,f=function(i){return v*v*v*w.a[i]+3*v*v*u*w.b[i]+3*v*u*u*w.c[i]+u*u*u*w.d[i];};return [f(0),f(1)];}
 function run(c,w,a,b,col,lw,al){if(b<=a)return;c.globalAlpha=al;c.strokeStyle=col;c.lineWidth=lw;c.lineCap='round';c.beginPath();for(var i=0;i<=28;i++){var p=bez(w,a+(b-a)*i/28);i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]);}c.stroke();c.globalAlpha=1;}
 function micro(c,t){
  var beat=[0,0],m=blend(c,30,150,130,250),lit=[blend(c,290,52,388,136),blend(c,291,255,375,339)];
  wires.forEach(function(w,i){run(c,w,0,io(seg(t,.35+i*.05,1.5+i*.05)),W,1.8,.6);
   if(t>2.2){var u=((t-2.2)/2.6+w.o)%1.3,first=t-2.2<w.o*2.6&&u>=w.o;if((t-2.2)/2.6+w.o>=1.3||!first){run(c,w,cl(u-.16),cl(u),CO[i%7],4.5,1);if(u>.98&&u<1.2)beat[i<7?0:1]=Math.max(beat[i<7?0:1],1-(u-.98)/.22);}}});
  disc(c,80,200,60*out(seg(t,0,.6))*(1+.03*Math.sin(t*3)),m);
  [0,1].forEach(function(i){var a=out(seg(t,1.5+i*.2,2.2+i*.2)),y=i?301:97;if(a<=0)return;
   c.globalAlpha=a;c.lineWidth=3;c.lineCap='round';c.lineJoin='round';c.strokeStyle=W;c.fillStyle=lit[i];
   if(!i){c.beginPath();c.moveTo(304,52);c.lineTo(374,52);c.quadraticCurveTo(388,52,388,66);c.lineTo(388,122);c.quadraticCurveTo(388,136,374,136);c.lineTo(326,136);c.lineTo(304,156);c.lineTo(304,136);c.quadraticCurveTo(290,136,290,122);c.lineTo(290,66);c.quadraticCurveTo(290,52,304,52);c.closePath();}
   else{c.beginPath();c.arc(333,y-4,42,0,7);}
   c.globalAlpha=a*beat[i]*.75;c.fill();c.globalAlpha=a;c.stroke();
   if(!i){[[308,78,62],[308,94,50],[308,110,34]].forEach(function(l){c.beginPath();c.moveTo(l[0],l[1]);c.lineTo(l[0]+l[2]*a,l[1]);c.stroke();});}
   else{c.lineWidth=7;c.beginPath();c.moveTo(365,y+28);c.lineTo(365+22*a,y+28+22*a);c.stroke();}
   c.globalAlpha=1;});
 }

 var draw={g:google,c:chat,m:micro},still={g:4.2,c:5.6,m:6};
 function paint(el,t){var s=el.clientWidth,d=Math.min(window.devicePixelRatio||1,3),n=Math.round(s*d);if(!n)return;if(el.width!==n){el.width=n;el.height=n;}
  var c=el.getContext('2d');c.setTransform(n/400,0,0,n/400,0,0);c.clearRect(0,0,400,400);draw[el.dataset.draw](c,t);}
 function start(){
  var calm=window.matchMedia('(prefers-reduced-motion:reduce)');
  document.querySelectorAll('canvas[data-draw]').forEach(function(el){
   var on=false,t=0,last=0,id=0;
   function tick(now){if(!on)return;if(last)t+=Math.min(.05,(now-last)/1000);last=now;paint(el,t);id=requestAnimationFrame(tick);}
   function set(v){v=v&&!calm.matches;if(v===on)return;on=v;last=0;cancelAnimationFrame(id);if(on)id=requestAnimationFrame(tick);}
   if(calm.matches||!window.IntersectionObserver){paint(el,still[el.dataset.draw]);window.addEventListener('resize',function(){paint(el,still[el.dataset.draw]);});return;}
   new IntersectionObserver(function(e){set(e[e.length-1].intersectionRatio>=.3);},{threshold:[0,.3]}).observe(el);
  });
 }
 return {start:start,paint:paint};
})();
