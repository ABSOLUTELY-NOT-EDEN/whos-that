// ===== Animated scenery: one canvas, a painter per level, crossfades between them =====
const LV=[ // [min altitude, name, tagline]
[0,'Inner core','5,150 km down. It’s hot.'],[30,'Outer core','Liquid iron, swirling.'],[70,'Lower mantle','Rock under unbelievable pressure.'],
[110,'Upper mantle','Slowly flowing stone.'],[150,'The crust','Almost there…'],[185,'Sea level','Fresh air!'],[220,'The clouds','Floating through the white.'],
[255,'Stratosphere','The sky turns dark blue.'],[295,'Edge of space','100 km up. The Kármán line.'],[335,'Low orbit','The Earth curves below you.'],
[370,'The Moon','Grey dust and silence.'],[405,'The Sun','Don’t look directly at it.'],[435,'Edge of the solar system','The Sun is just a bright star now.'],
[460,'The Milky Way','400 billion stars.'],[485,'Intergalactic void','Nothing. For millions of light years.'],[500,'Another universe','You broke through. Perfect score.']],
lvAt=s=>LV.reduce((k,l,i)=>s>=l[0]?i:k,0);

const cv=document.getElementById('sky'),g=cv.getContext('2d'),buf=document.createElement('canvas'),bg2=buf.getContext('2d'),
 rn=(a=1,b)=>b==null?Math.random()*a:a+Math.random()*(b-a),TAU=Math.PI*2;
let VW,VH,cur=0,prev=0,fade=1,last=0;
function size(){const d=Math.min(devicePixelRatio||1,innerWidth<700?1.25:1.5);VW=innerWidth;VH=innerHeight;
 for(const[c,x]of[[cv,g],[buf,bg2]]){c.width=VW*d;c.height=VH*d;x.setTransform(d,0,0,d,0,0)}}
addEventListener('resize',size);size();
const setLevel=i=>{if(i!=cur){prev=fade<1?prev:cur;cur=i;fade=0}};

// sprites & scenery made once
const spr=(stops,r=64)=>{const c=document.createElement('canvas');c.width=c.height=r*2;const x=c.getContext('2d'),q=x.createRadialGradient(r,r,0,r,r,r);
 stops.forEach((s,i)=>q.addColorStop(i/(stops.length-1),s));x.fillStyle=q;x.fillRect(0,0,r*2,r*2);return c},
 PUFF=spr(['#fff','rgba(255,255,255,.9)','rgba(255,255,255,0)']),SHADE=spr(['rgba(120,140,175,.5)','rgba(120,140,175,0)']),
 ST=Array.from({length:320},()=>[rn(),rn(),rn(.4,1.7),rn(TAU),rn(.6,2.6)]),
 EM=Array.from({length:80},()=>[rn(),rn(),rn(1,3.2),rn(.02,.08),rn(TAU)]),
 CL=Array.from({length:12},(_,i)=>({x:rn(1.4),y:rn(),s:.6+rn(.9),v:.006+rn(.012),d:i%3,p:(n=>Array.from({length:n},(_,k)=>[(k/(n-1)-.5)*2.4+rn(-.2,.2),-Math.sin(k/(n-1)*Math.PI)*.75*rn(.6,1.3)+rn(-.12,.12),.45+rn(.55)]))(8+rn(6)|0)})),
 CR=Array.from({length:16},()=>[rn(),rn(),rn(8,40)]),PB=Array.from({length:40},()=>[rn(),rn(),rn(2,6)]),
 KB=Array.from({length:140},()=>[rn(TAU),rn(.25,.9),rn(.6,2.2)]),MW=Array.from({length:700},()=>[rn(-.1,1.1),(rn()+rn()+rn()-1.5)*.13,rn(.4,1.6),rn(TAU)]),
 GX=Array.from({length:14},()=>[rn(),rn(),rn(6,26),rn(TAU),rn(200,320)]);

// painting helpers
const lin=(x,...c)=>{const q=x.createLinearGradient(0,0,0,VH);c.forEach((s,i)=>q.addColorStop(i/(c.length-1),s));x.fillStyle=q;x.fillRect(0,0,VW,VH)},
 glow=(x,X,Y,r,c,add=1)=>{const q=x.createRadialGradient(X,Y,0,X,Y,r);q.addColorStop(0,c);q.addColorStop(1,'rgba(0,0,0,0)');
  if(add)x.globalCompositeOperation='lighter';x.fillStyle=q;x.fillRect(X-r,Y-r,r*2,r*2);x.globalCompositeOperation='source-over'},
 disc=(x,X,Y,r,f)=>{x.fillStyle=f;x.beginPath();x.arc(X,Y,r,0,TAU);x.fill()},
 rg=(x,X,Y,r,...c)=>{const q=x.createRadialGradient(X-r*.3,Y-r*.3,r*.1,X,Y,r);c.forEach((s,i)=>q.addColorStop(i/(c.length-1),s));return q},
 stars=(x,t,a)=>{x.fillStyle='#fff';for(const[sx,sy,r,p,s]of ST){x.globalAlpha=a*(.5+.5*Math.sin(t*s+p));x.fillRect(sx*VW,sy*VH,r,r)}x.globalAlpha=1},
 shoot=(x,t)=>{const k=Math.floor(t/5),ph=t/5-k;if(ph>.14)return;const p=ph/.14,sx=VW*(.15+.6*((Math.sin(k*91.7)+1)/2)),sy=VH*(.05+.3*((Math.sin(k*37.3)+1)/2)),
  X=sx+p*VW*.35,Y=sy+p*VH*.2,q=x.createLinearGradient(X,Y,X-140,Y-80);q.addColorStop(0,`rgba(255,255,255,${1-p})`);q.addColorStop(1,'rgba(255,255,255,0)');
  x.strokeStyle=q;x.lineWidth=2;x.beginPath();x.moveTo(X,Y);x.lineTo(X-140,Y-80);x.stroke()},
 embers=(x,t,c,n=80)=>{x.globalCompositeOperation='lighter';x.fillStyle=c;for(let i=0;i<n;i++){const[ex,ey,r,v,p]=EM[i];
  x.globalAlpha=.35+.35*Math.sin(t*3+p);disc(x,ex*VW+Math.sin(t+p)*24,(1-(ey+t*v)%1)*VH,r,c)}x.globalAlpha=1;x.globalCompositeOperation='source-over'},
 blobs=(x,t,cols,sp,n,sz)=>{for(let i=0;i<n;i++){const a=t*sp*(1+i*.13)+i*2.1;
  glow(x,VW*(.5+.42*Math.sin(a*.7+i)),VH*(.5+.42*Math.cos(a*.5+i*1.7)),Math.max(VW,VH)*sz*(.75+.25*Math.sin(a+i)),cols[i%cols.length])}},
 cloud=(x,c,t,y0,y1,a=1)=>{const S=c.s*Math.min(VW,1000)*.1,X=((c.x+t*c.v)%1.5-.25)*VW,Y=y0+(y1-y0)*c.y;x.globalAlpha=a;
  for(const[px,py,r]of c.p){const R=r*S;x.drawImage(SHADE,X+px*S-R,Y+py*S-R+S*.35,R*2,R*2)}
  for(const[px,py,r]of c.p){const R=r*S;x.drawImage(PUFF,X+px*S-R,Y+py*S-R,R*2,R*2)}x.globalAlpha=1},
 wave=(x,y,amp,f,ph,fill)=>{x.fillStyle=fill;x.beginPath();x.moveTo(0,VH);for(let X=0;X<=VW+20;X+=20)x.lineTo(X,y+Math.sin(X*f+ph)*amp+Math.sin(X*f*2.7+ph*1.3)*amp*.4);x.lineTo(VW,VH);x.fill()},
 globe=(x,t,X,Y,R,clouds=1)=>{disc(x,X,Y,R,rg(x,X,Y,R,'#7cc8ff','#2a6fd6','#0b2f7a'));
  x.save();x.beginPath();x.arc(X,Y,R,0,TAU);x.clip();x.fillStyle='rgba(70,150,80,.55)';
  for(let i=0;i<5;i++){x.beginPath();x.ellipse(X+Math.cos(i*1.9+t*.02)*R*.55,Y+Math.sin(i*2.3)*R*.5,R*.28,R*.16,i,0,TAU);x.fill()}
  if(clouds){x.strokeStyle='rgba(255,255,255,.4)';x.lineCap='round';for(let i=0;i<9;i++){x.lineWidth=Math.max(1,R*.015+i%3*R*.008);x.beginPath();
   const yy=Y-R+R*2*(i+.5)/9,o=(t*.03*(1+i%3)+i*.37)%1;x.moveTo(X-R+o*R*2-R*.4,yy);x.quadraticCurveTo(X-R+o*R*2,yy-R*.05,X-R+o*R*2+R*.4,yy);x.stroke()}}
  const sh=x.createLinearGradient(X-R,Y,X+R,Y);sh.addColorStop(.55,'rgba(0,0,20,0)');sh.addColorStop(1,'rgba(0,0,20,.6)');x.fillStyle=sh;x.fillRect(X-R,Y-R,R*2,R*2);x.restore();
  const rim=x.createRadialGradient(X,Y,R*.96,X,Y,R*1.09);rim.addColorStop(0,'rgba(150,215,255,0)');rim.addColorStop(.35,'rgba(150,215,255,.85)');rim.addColorStop(1,'rgba(150,215,255,0)');
  x.globalCompositeOperation='lighter';x.fillStyle=rim;x.fillRect(X-R*1.1,Y-R*1.1,R*2.2,R*2.2);x.globalCompositeOperation='source-over'};

const DR=[
 (x,t)=>{lin(x,'#fff2b0','#ffb321','#e2560d');glow(x,VW/2,VH*1.05,VH*(.95+.06*Math.sin(t*2)),'rgba(255,255,225,.95)');
  blobs(x,t,['rgba(255,245,170,.35)','rgba(255,150,50,.3)'],.25,6,.35);embers(x,t,'#fff7c8')},
 (x,t)=>{lin(x,'#ffbf5a','#f0701f','#a8320a');blobs(x,t,['rgba(255,215,110,.32)','rgba(255,110,30,.35)','rgba(255,240,180,.2)'],.16,7,.38);
  x.strokeStyle='rgba(255,230,160,.25)';x.lineWidth=3;for(let i=0;i<7;i++){x.beginPath();x.arc(VW/2,VH*.6,VH*(.15+i*.09),t*(.2+i*.05)+i,t*(.2+i*.05)+i+1.6);x.stroke()}embers(x,t,'#ffd98a')},
 (x,t)=>{lin(x,'#cf4b1b','#7a220d','#3a0e05');blobs(x,t,['rgba(255,130,40,.28)','rgba(255,70,20,.22)','rgba(255,190,90,.12)'],.07,7,.42);embers(x,t,'#ff9a4a',45)},
 (x,t)=>{lin(x,'#7a3016','#4a1f10','#22100a');x.lineCap='round';for(let i=0;i<7;i++){const by=VH*(.12+i*.13);for(const[w,c]of[[12,'rgba(255,90,20,.15)'],[3,'rgba(255,170,70,.8)']]){
  x.strokeStyle=c;x.lineWidth=w;x.beginPath();for(let X=-20;X<=VW+20;X+=24)x.lineTo(X,by+Math.sin(X*.008+i*2+t*.25)*28+Math.sin(X*.03+i)*8);x.stroke()}}embers(x,t,'#ff7a30',25)},
 (x,t)=>{lin(x,'#3a2c21','#5b4636','#2a1f17');const cs=['#6b5442','#7c6450','#5a4535','#8a7059','#4d3b2e','#6f5a48','#3f3027'];
  for(let i=0;i<8;i++)wave(x,VH*(i/8)+10,10+i*2,.006+i*.001,i*1.7+t*.05,cs[i%7]);
  x.fillStyle='rgba(30,20,12,.55)';for(const[px,py,r]of PB){x.beginPath();x.ellipse(px*VW,py*VH,r*1.6,r,0,0,TAU);x.fill()}
  glow(x,VW/2,-VH*.1,VH*.6,'rgba(255,240,200,.35)');embers(x,t,'rgba(220,200,170,.8)',20)},
 (x,t)=>{lin(x,'#4ea8ff','#9fd6ff','#e6f6ff');glow(x,VW*.16,VH*.17,VH*.3,'rgba(255,250,210,.7)');disc(x,VW*.16,VH*.17,VH*.06,'#fffbe6');
  CL.slice(0,5).forEach(c=>cloud(x,c,t,VH*.06,VH*.36,.95));
  wave(x,VH*.66,22,.004,1,'#8fc79a');wave(x,VH*.72,16,.006,3,'#5aa96a');wave(x,VH*.8,6,.012,t*.8,'#2f86d0');
  x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=2;for(let i=0;i<14;i++){const y=VH*(.83+i*.012),o=(t*30*(1+i%3)+i*90)%VW;x.beginPath();x.moveTo(o,y);x.lineTo(o+30+i*3,y);x.stroke()}
  x.strokeStyle='#223';x.lineWidth=2;for(let i=0;i<4;i++){const bx=((t*.035+i*.27)%1.3-.15)*VW,by=VH*(.28+i*.04)+Math.sin(t+i)*8,f=Math.sin(t*8+i)*6;
   x.beginPath();x.moveTo(bx-10,by-f);x.quadraticCurveTo(bx-4,by-4,bx,by);x.quadraticCurveTo(bx+4,by-4,bx+10,by-f);x.stroke()}},
 (x,t)=>{lin(x,'#3b8de0','#8cc8ff','#dff2ff');CL.forEach((c,i)=>cloud(x,c,t*(.6+c.d*.6),-VH*.1,VH*1.05,c.d==2?.6:1))},
 (x,t)=>{lin(x,'#061a52','#1b4aa6','#76b8ff');stars(x,t,.25);CL.forEach(c=>cloud(x,c,t*.35,VH*.8,VH*1.08,1));
  const px=((t*.04)%1.4-.2)*VW,py=VH*.3,q=x.createLinearGradient(px,py,px-VW*.4,py);q.addColorStop(0,'rgba(255,255,255,.8)');q.addColorStop(1,'rgba(255,255,255,0)');
  x.strokeStyle=q;x.lineWidth=3;x.beginPath();x.moveTo(px,py);x.lineTo(px-VW*.4,py);x.stroke();disc(x,px,py,3,'#fff')},
 (x,t)=>{lin(x,'#000208','#020824','#0a2a70');stars(x,t,.8);shoot(x,t);globe(x,t,VW/2,VH+VW*1.6-VH*.2,VW*1.6,0);
  glow(x,VW/2,VH*.85,VW*.7,'rgba(90,170,255,.35)')},
 (x,t)=>{lin(x,'#000','#01020a','#040a22');stars(x,t,1);shoot(x,t);const R=Math.max(VW,VH)*.75;globe(x,t,VW/2,VH*.62+R,R);
  const sx=((t*.05)%1.3-.15)*VW,sy=VH*.18;x.fillStyle='#ccd';x.fillRect(sx-9,sy-1,18,2);disc(x,sx,sy,2.5,'#eef');if(Math.sin(t*6)>.6)glow(x,sx+9,sy,8,'rgba(255,80,80,.9)')},
 (x,t)=>{lin(x,'#000','#030305','#0c0c12');stars(x,t,1);shoot(x,t);globe(x,t,VW*.8,VH*.2,Math.min(VW,VH)*.07);
  const R=VW*1.3;disc(x,VW/2,VH*.74+R,R,rg(x,VW/2,VH*.74+R*.2,R*.8,'#c9c9d2','#8d8d98','#4d4d57'));
  for(const[cx,cy,r]of CR){const X=cx*VW,Y=VH*(.79+cy*.2),s=.35+cy*.6;x.fillStyle='rgba(40,40,50,.45)';x.beginPath();x.ellipse(X,Y,r*s*1.6,r*s*.45,0,0,TAU);x.fill();
   x.strokeStyle='rgba(230,230,240,.35)';x.lineWidth=1.5;x.beginPath();x.ellipse(X,Y+1,r*s*1.6,r*s*.45,0,.2,Math.PI-.2);x.stroke()}},
 (x,t)=>{lin(x,'#140300','#4a1000','#b84400');stars(x,t,.25);const X=VW*.12,Y=VH*.92,R=Math.min(VW,VH)*.5;
  glow(x,X,Y,R*2.8,'rgba(255,140,20,.5)');glow(x,X,Y,R*(1.6+.08*Math.sin(t*1.5)),'rgba(255,210,120,.55)');
  x.globalCompositeOperation='lighter';x.lineCap='round';for(let i=0;i<90;i++){const a=i/90*TAU+t*.03,l=R*(1.15+.35*Math.abs(Math.sin(t*.9+i*2.7))),
   q=x.createLinearGradient(X+Math.cos(a)*R,Y+Math.sin(a)*R,X+Math.cos(a)*l,Y+Math.sin(a)*l);q.addColorStop(0,'rgba(255,220,150,.35)');q.addColorStop(1,'rgba(255,160,60,0)');
   x.strokeStyle=q;x.lineWidth=2+i%3;x.beginPath();x.moveTo(X+Math.cos(a)*R*.98,Y+Math.sin(a)*R*.98);x.quadraticCurveTo(X+Math.cos(a+.03*Math.sin(t+i))*(R+l)/2,Y+Math.sin(a+.03*Math.sin(t+i))*(R+l)/2,X+Math.cos(a)*l,Y+Math.sin(a)*l);x.stroke()}
  x.globalCompositeOperation='source-over';disc(x,X,Y,R,rg(x,X,Y,R,'#fffbe0','#ffc21a','#ff6a00'));
  x.save();x.beginPath();x.arc(X,Y,R,0,TAU);x.clip();blobs(x,t*2,['rgba(255,255,200,.18)','rgba(255,120,0,.2)'],.3,6,.12);x.restore();
  x.strokeStyle='rgba(255,200,90,.7)';x.lineWidth=4;for(let i=0;i<3;i++){const a=-1.1+i*.45+Math.sin(t*.3+i)*.1,h=R*(.25+.12*Math.sin(t*1.3+i*2));
   x.beginPath();x.moveTo(X+Math.cos(a)*R,Y+Math.sin(a)*R);x.quadraticCurveTo(X+Math.cos(a+.08)*(R+h*2),Y+Math.sin(a+.08)*(R+h*2),X+Math.cos(a+.16)*R,Y+Math.sin(a+.16)*R);x.stroke()}
  embers(x,t,'rgba(255,220,140,.9)',40)},
 (x,t)=>{lin(x,'#000','#020208','#07071a');stars(x,t,1);shoot(x,t);const X=VW*.15,Y=VH*.5;glow(x,X,Y,40,'rgba(255,240,200,.9)');disc(x,X,Y,3,'#fff');
  x.fillStyle='#b8c0d8';for(const[a,d,r]of KB){const b=a+t*.02/d;x.globalAlpha=.6;x.fillRect(X+Math.cos(b)*d*VW,Y+Math.sin(b)*d*VW*.22,r,r)}x.globalAlpha=1;
  const p=(t%14)/14,cx=VW*(1.1-p*1.3),cy=VH*(.1+p*.35),q=x.createLinearGradient(cx,cy,cx+160,cy-50);q.addColorStop(0,'rgba(190,230,255,.9)');q.addColorStop(1,'rgba(190,230,255,0)');
  x.strokeStyle=q;x.lineWidth=5;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+160,cy-50);x.stroke();glow(x,cx,cy,14,'rgba(220,240,255,.95)')},
 (x,t)=>{lin(x,'#05010f','#120428','#24093f');x.save();x.translate(VW/2,VH/2);x.rotate(-.42);const L=Math.hypot(VW,VH);
  glow(x,0,0,L*.35,'rgba(255,225,190,.28)');for(let i=0;i<11;i++)glow(x,(i/10-.5)*L+Math.sin(t*.1+i)*20,Math.sin(i*1.7)*L*.05,L*.16,['rgba(255,90,200,.3)','rgba(90,150,255,.3)','rgba(180,100,255,.32)'][i%3]);
  x.fillStyle='rgba(20,5,30,.5)';for(let i=0;i<6;i++){x.beginPath();x.ellipse((i/5-.5)*L*.8,Math.sin(i*2.1)*L*.015,L*.07,L*.008,0,0,TAU);x.fill()}
  x.fillStyle='#fff';for(const[u,v,r,p]of MW){x.globalAlpha=.55+.45*Math.sin(t*2+p);x.fillRect((u-.5)*L,v*L,r*1.3,r*1.3)}x.globalAlpha=1;x.restore();stars(x,t,.7);shoot(x,t)},
 (x,t)=>{x.fillStyle='#000';x.fillRect(0,0,VW,VH);for(const[gx,gy,r,a,h]of GX){const X=gx*VW,Y=gy*VH;x.save();x.translate(X,Y);x.rotate(a+t*.01);x.scale(1,.4);
  glow(x,0,0,r*2.2,`hsla(${h},70%,75%,.35)`);x.strokeStyle=`hsla(${h},60%,80%,.3)`;x.lineWidth=1;for(let k=0;k<2;k++){x.beginPath();for(let s=0;s<30;s++){const q=s/30*3+k*Math.PI;x.lineTo(Math.cos(q)*s/30*r*2,Math.sin(q)*s/30*r*2)}x.stroke()}
  disc(x,0,0,1.5,'#fff');x.restore()}},
 (x,t)=>{lin(x,'#12002a','#2a0050','#001a3a');for(let i=0;i<8;i++){const a=t*.3+i*.8;
  glow(x,VW*(.5+.4*Math.sin(a*.9+i)),VH*(.5+.4*Math.cos(a*.7+i*2)),Math.max(VW,VH)*.38,`hsla(${(t*40+i*45)%360},100%,62%,.5)`)}
  x.lineWidth=3;for(let i=0;i<10;i++){const r=((t*60+i*90)%900);x.strokeStyle=`hsla(${(t*60+i*36)%360},100%,70%,${.5*(1-r/900)})`;x.beginPath();x.arc(VW/2,VH/2,r,0,TAU);x.stroke()}
  stars(x,t,1)}];

// Camera: each level's scene is drawn 40% taller than the screen. Your progress through the level pans the view up it,
// so every answer lifts the camera: a lot for 100 points, a nudge for 10. Streaks rush past while you climb.
let cam=0,camT=0,rush=0,lastDraw=0;
const LOW=matchMedia('(pointer:coarse)').matches||innerWidth<700, // phones and tablets: 30 fps
 MOTION=()=>!document.body.classList.contains('still')&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
function rise(alt,gain=0){
 const i=lvAt(alt),lo=LV[i][0],hi=(LV[i+1]||[600])[0],f=Math.min(1,(alt-lo)/(hi-lo));
 if(i!=cur){setLevel(i);cam=0}camT=f;rush=Math.min(1,rush+gain/70)}
function paint(x,i,t){const H=VH,o=(1-cam)*.4*H;x.save();x.translate(0,-o);VH=H*1.4;DR[i](x,t);VH=H;x.restore()}
function frame(now){
 requestAnimationFrame(frame);const mv=MOTION();
 if(now-lastDraw<(mv?(LOW?32:0):500))return; // 30 fps on phones, 2 fps when motion is turned off
 lastDraw=now;const t=now/1000,dt=Math.min(.1,t-last);last=t;
 if(fade<1)fade=Math.min(1,fade+dt/1.4);
 cam+=(camT-cam)*Math.min(1,dt*1.6);rush=Math.max(0,rush-dt*.45);
 paint(g,fade<1?prev:cur,mv?t:0);
 if(fade<1){bg2.clearRect(0,0,VW,VH);paint(bg2,cur,mv?t:0);g.globalAlpha=fade;g.drawImage(buf,0,0,VW,VH);g.globalAlpha=1}
 if(rush>.02){g.globalCompositeOperation='lighter';g.strokeStyle=`rgba(255,255,255,${rush*.32})`;g.lineWidth=2;
  for(let k=0;k<40;k++){const x=(k*97.3%1)*VW+((k*37)%VW),y=((t*1400*(1+k%3)+k*211)%(VH+300))-150;g.beginPath();g.moveTo(x%VW,y);g.lineTo(x%VW,y-60-rush*140);g.stroke()}
  g.globalCompositeOperation='source-over'}}
requestAnimationFrame(frame);
