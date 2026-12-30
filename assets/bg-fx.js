(function () {
  const canvas = document.getElementById("treeCanvas");
  const X = canvas && canvas.getContext("2d");
  if (X) {
/* Karakterlerden oluşan yılbaşı ağacı. T: ağacın süresi (yalnızca ana sayfada ilerler), clock: karın süresi */
const TAU = Math.PI * 2;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const rnd = (s) => { const x = Math.sin(s * 9999.13) * 43758.5453; return x - Math.floor(x); };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (p) => 1 - (1 - p) ** 3;
let W = 0, H = 0, HT = 0, CX = 0, BY = 0, ang = 0, T = calm ? 30 : 0, clock = 0, hitT = -99, text = [];

/* Yansıtma: ağaç birim uzayda, y=0 taban, y=1 tepe */
const PIT=.17,cp=Math.cos(PIT),sp=Math.sin(PIT);
function proj(x,y,z,a=ang){
  const c=Math.cos(a),s=Math.sin(a),rx=x*c-z*s,rz=x*s+z*c,d=rz*cp-y*sp,k=3.4/(3.4+d);
  return [CX+rx*HT*k,BY-(y*cp+rz*sp)*HT*k,k,rz];
}
/* Ön hazırlıklı küçük resimler: her karede yazı ve ışıma çizmekten çok daha hızlı */
const cache={};
function glyph(ch,col){
  const k=ch+col;if(cache[k])return cache[k];const c=document.createElement('canvas');c.width=c.height=26;const x=c.getContext('2d');
  x.font='700 22px "Courier New",monospace';x.textAlign='center';x.textBaseline='middle';x.fillStyle=col;x.fillText(ch,13,14);return cache[k]=c;
}
function glow(col,core=.12){
  const k='g'+col+core;if(cache[k])return cache[k];const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'#fff');g.addColorStop(core,col);g.addColorStop(core+.12,col+'66');g.addColorStop(1,col+'00');x.fillStyle=g;x.fillRect(0,0,64,64);return cache[k]=c;
}
const put=(img,x,y,s,a=1)=>{X.globalAlpha=a;X.drawImage(img,x-s/2,y-s/2,s,s)};
const LIGHTS=['#ff4d5a','#60a5fa','#f5c84c','#f472b6','#ffffff'];

/* Kar: üç derinlik katmanı, hafif rüzgâr */
const flakes=Array.from({length:260},(_,i)=>({x:rnd(i+9),y:rnd(i+99),d:rnd(i+199),p:rnd(i+299)*TAU}));
const wind=()=>Math.sin(clock*.23)*.5+Math.sin(clock*.61)*.25;
function snow(from,to,draw,n=1){
  const w=wind(),cnt=Math.floor(flakes.length*n*clamp(W/900,.55,1));
  for(let i=0;i<cnt;i++){const f=flakes[i];if(f.d<from||f.d>=to)continue;
    const v=.035+f.d*.075,y=(f.y+clock*v)%1,x=(((f.x+Math.sin(clock*.8+f.p)*.012+f.drift)%1)+1)%1;draw(f,x*(W+40)-20,y*(H+40)-20)}
  return w;
}
flakes.forEach(f=>f.drift=0);
const blow=dt=>{const w=wind();for(const f of flakes)f.drift+=w*dt*(.01+f.d*.03)};

/* Karların toplanıp yazıya dönüşmesi */
function makeText(){
  const c=document.createElement('canvas'),fs=Math.floor(Math.min(64,W*.88/7.4)),x=c.getContext('2d',{willReadFrequently:true});c.width=Math.ceil(fs*7.6);c.height=Math.ceil(fs*1.4);
  x.font=`900 ${fs}px "Courier New",monospace`;x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText('MUTLU YILLAR',c.width/2,c.height/2);
  const d=x.getImageData(0,0,c.width,c.height).data,st=fs>50?4:3;text=[];
  for(let j=0;j<c.height;j+=st)for(let i=0;i<c.width;i+=st)if(d[(j*c.width+i)*4+3]>140){const s=j*997+i;text.push({x:CX-c.width/2+i,y:BY+HT*.13+j,ox:(rnd(s)-.5)*170,oy:-120-rnd(s+3)*260,t:rnd(s+7)*2.6,s:st})}
}
function drawText(t0,paint){for(const p of text){const q=clamp((T-t0-p.t)/1.5);if(q<=0)continue;const e=ease(q);paint(p,p.x+p.ox*(1-e),p.y+p.oy*(1-e),q)}X.globalAlpha=1}
/* ---------- 1. Karakter ağacı ---------- */
const tree = (() => {
  const P=[],add=(x,y,z,c,ch,at,o)=>P.push(Object.assign({x,y,z,c,ch,at},o));
  const rad=y=>{const f=((1-y)*7)%1;return (1-y)*.45*(.58+.42*f)+.008};
  for(let i=0;i<1900;i++){
    const y=.09+.91*(1-Math.sqrt(1-rnd(i+1)*.985)),f=((1-y)*7)%1,q=Math.pow(rnd(i+5),.3),r=rad(y)*q,a=i*2.39996;
    const tip=f>.62&&q>.72,sn=tip&&rnd(i+31)>.52;
    add(Math.cos(a)*r,y,Math.sin(a)*r,sn?'#eef6ff':tip?'#7df0bb':q>.7?'#38d996':'#1f7a4d',sn?'*':'+=*#%&'[Math.floor(rnd(i+19)*6)],y*3.2,{sn:sn?4+rnd(i+77)*14:0});
  }
  for(let i=0;i<90;i++){const a=rnd(i+3)*TAU;add(Math.cos(a)*.05,-.03+rnd(i+8)*.15,Math.sin(a)*.05,'#a9713f','#',0)}
  for(let i=0;i<330;i++){const t=i/330,y=.12+t*.79,a=t*TAU*6;add(Math.cos(a)*(rad(y)*.4+(1-y)*.27),y,Math.sin(a)*(rad(y)*.4+(1-y)*.27),'#f5c84c','*',3+t*1.4,{tw:i*.35})}
  for(let i=0;i<95;i++){const y=.12+.8*(1-Math.sqrt(rnd(i+41))),a=rnd(i+83)*TAU,r=rad(y)*1.02;add(Math.cos(a)*r,y,Math.sin(a)*r,LIGHTS[i%5],'@',4+rnd(i+6),{tw:rnd(i)*TAU,g:1})}
  [[-.3,.26,.15,'#ff4d5a'],[.32,.2,.13,'#60a5fa'],[.05,-.38,.14,'#f472b6']].forEach(([bx,bz,s,c],b)=>{
    for(let i=0;i<150;i++){const u=rnd(b*531+i+1111)-.5,v=rnd(b*717+i*3+2222),k=i%5,mid=Math.abs(u)<.1;
      const o=k===4?[u,1,rnd(b*913+i*7+3333)-.5]:k===0?[u,v,.5]:k===1?[u,v,-.5]:k===2?[.5,v,u]:[-.5,v,u];add(bx+o[0]*s,-.03+o[1]*s,bz+o[2]*s,mid?'#fff3c4':c,'#',4.4+v*.5)}});
  for(let i=0;i<300;i++){const a=rnd(i+15)*TAU,r=.1+Math.sqrt(rnd(i+16))*.62;add(Math.cos(a)*r,-.04,Math.sin(a)*r,'#b9c9e4','.:*'[i%3],2+rnd(i+17)*9,{fl:1})}
  // Tepe yıldızı: beş köşeli şeklin içi karakterlerle dolu, kenarı daha parlak
  const STAR=[],inStar=(x,y,R)=>{const r=Math.hypot(x,y),st=TAU/5;let q=((Math.atan2(x,-y)%st)+st)%st;q=Math.min(q,st-q);const h=st/2,n=.42;return r*(Math.sin(q)*(1-n*Math.cos(h))+n*Math.sin(h)*Math.cos(q))<=R*n*Math.sin(h)};
  for(let gy=-8;gy<=8;gy++)for(let gx=-8;gx<=8;gx++){const x=gx*.0125,y=gy*.0125;if(!inStar(x,y,.092))continue;
    const core=inStar(x,y,.056),n=gx*31+gy*17+900;STAR.push({x,y,t:rnd(n)*.9,ch:core?'#*'[n&1]:'*+'[n&1],c:core?'#fff3c4':'#f5c84c'})}
  const SN=P.filter(p=>p.sn);let fall=[];
  return {
    hit(){ // görünen kar taneleri dallardan kopar, sonra yeniden birikir
      for(const p of SN){if(T<p.sn||fall.length>500)continue;const n=Math.random();
        for(let k=0;k<2;k++){const q=proj(p.x,p.y,p.z);fall.push({x:q[0]+(Math.random()-.5)*10*k,y:q[1],vx:(Math.random()-.5)*26,vy:Math.random()*24,w:Math.random()*.45,end:BY+(Math.random()-.35)*HT*.1,s:8+Math.random()*5,ch:k?'.':'*',l:0})}
        p.sn=T+2.5+n*11}},
    draw(dt){
    const age=T-hitT,gust=Math.max(0,1-age/2.6),sway=gust*gust*Math.sin(age*4.2)*75;
    snow(0,2,(f,x,y)=>put(glyph(f.d>.75?'*':f.d>.4?'+':'.','#e2e8f0'),x+sway*(.25+f.d),y,8+f.d*11,.3+f.d*.6));
    const L=[];for(const p of P){if(T<p.at||(p.sn&&T<p.sn))continue;const q=proj(p.x,p.y,p.z);q.p=p;L.push(q)}
    L.sort((a,b)=>b[3]-a[3]);
    for(const q of L){const p=q.p,in_=clamp((T-p.at)*3),y=q[1]-(1-in_)*24,tw=p.tw!=null?.6+.4*Math.sin(T*3.4+p.tw):1;
      if(p.g&&q[3]<.1)put(glow(p.c),q[0],y,HT*.075*(tw+gust),.55*in_);
      put(glyph(p.ch,p.c),q[0],y,(p.fl?.018:.027)*HT*q[2]+4,in_*(p.fl?.55:clamp(.72-q[3]*.85,.22,1))*tw)}
    for(const f of fall){f.w-=dt;if(f.w>0){put(glyph(f.ch,'#eef6ff'),f.x,f.y,f.s,1);continue}
      if(f.y<f.end){f.vy+=150*dt;f.x+=(f.vx+sway*.35)*dt;f.y+=f.vy*dt}else f.l+=dt;put(glyph(f.ch,'#eef6ff'),f.x,f.y,f.s,clamp(1-f.l/1.2))}
    fall=fall.filter(f=>f.l<1.2);
    if(T>4.6){const q=proj(0,.955,0),tu=Math.sin(T*.9)*.9,c=Math.cos(tu),pu=.75+.25*Math.sin(T*3)+gust*.4;
      put(glow('#f5c84c',.01),q[0],q[1],HT*.26,.38*pu*clamp(T-5.4));
      for(const p of STAR){const e=ease(clamp((T-4.6-p.t)*1.4));if(e<=0)continue;
        const k=1+(1-e)*5,tw=.72+.28*Math.sin(T*4+p.t*40);
        put(glyph(p.ch,p.c),q[0]+p.x*c*k*HT,q[1]+p.y*k*HT,HT*.012+5,e*tw)}}
    drawText(5.4,(p,x,y,q)=>{X.globalAlpha=q;X.fillStyle='#fff';X.fillRect(x,y,p.s*.78,p.s*.78)});
  }};
})();


const onHome = () => (window.__makarayizRoute || "home") === "home";

function size() {
  const d = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.max(1, Math.floor(W * d)); canvas.height = Math.max(1, Math.floor(H * d));
  X.setTransform(d, 0, 0, d, 0, 0);
  const bar = document.querySelector(".topbar"), top = bar ? bar.offsetHeight : 60;
  HT = Math.max(240, Math.min(H * 0.56, W * 1.02, 620));
  CX = W / 2; BY = top + 8 + HT * 1.05;
  makeText();
  if (calm) frame(0);
}

function frame(dt) {
  X.globalAlpha = 1;
  X.clearRect(0, 0, W, H);
  if (onHome()) tree.draw(dt);
  else snow(0, 2, (f, x, y) => put(glyph(f.d > 0.75 ? "*" : f.d > 0.4 ? "+" : ".", "#e2e8f0"), x, y, 10 + f.d * 12, 0.4 + f.d * 0.5));
  X.globalAlpha = 1;
}

// Boş bir yere dokununca dallardaki kar dökülür. Düğme ve kartlar etkilenmez.
document.addEventListener("pointerdown", (e) => {
  if (calm || T < 4 || !onHome() || e.target.closest("a, button, input")) return;
  hitT = T;
  tree.hit();
});

window.addEventListener("resize", size);
size();

if (calm) {
  // Hareketi azalt ayarı açıksa ağaç sabit durur, yalnızca sayfa değişince yenilenir.
  const view = document.getElementById("appView");
  if (view) new MutationObserver(() => frame(0)).observe(view, { childList: true });
} else {
  let prev = performance.now(), slow = 0, half = false;
  requestAnimationFrame(function loop(now) {
    requestAnimationFrame(loop);
    const gap = now - prev;
    if (half && gap < 30) return;
    prev = now;
    const dt = Math.min(0.05, gap / 1000), start = performance.now();
    clock += dt;
    if (onHome()) { T += dt; ang += dt * 0.42; }
    blow(dt);
    frame(dt);
    // Çizim sürekli ağır kalıyorsa cihaz zayıftır: saniyede 30 kareye düş.
    slow = performance.now() - start > 11 || (gap > 24 && gap < 200) ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 60) half = true;
  });
}
  }

  const audio = document.getElementById("bgmAudio");
  const btn = document.getElementById("musicBtn");
  if (!audio || !btn) return;
  let userPaused = false;

  function syncBtn() {
    const playing = !audio.paused;
    btn.classList.toggle("playing", playing);
    btn.textContent = playing ? "❚❚ Duraklat" : "▶ Oynat";
  }

  audio.addEventListener("play", syncBtn);
  audio.addEventListener("pause", syncBtn);
  audio.addEventListener("ended", syncBtn);

  audio.play().catch(() => {
    const unlock = (e) => {
      if (e.target === btn || userPaused) return;
      audio.play().catch(() => {});
    };
    document.addEventListener("pointerdown", unlock, { once: true, passive: true });
    document.addEventListener("keydown", unlock, { once: true, passive: true });
  });

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (audio.paused) {
      userPaused = false;
      audio.play().catch(() => {});
    } else {
      userPaused = true;
      audio.pause();
    }
  });
})();
