/* makarayiz.biz — Online Tombala. Odalar Firebase Realtime Database üzerinde, kurallar database.rules.json dosyasında. */
(function () {
"use strict";
const firebaseConfig = {
  apiKey: "AIzaSyBdY9E6MkaaZ9VnMTAk-z--M8YIVPLMb68",
  authDomain: "makarayiz-97ed3.firebaseapp.com",
  databaseURL: "https://makarayiz-97ed3-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "makarayiz-97ed3",
  storageBucket: "makarayiz-97ed3.firebasestorage.app",
  messagingSenderId: "978082811044",
  appId: "1:978082811044:web:8fe76a4cd410d1e6176a31"
};

const LIBS = ["https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js", "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js", "https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js"];
const THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
const SAVE = "makarayiz_tombala_oda_v3", WAIT = 10000;
const loaded = {};
const load = src => loaded[src] || (loaded[src] = new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { delete loaded[src]; s.remove(); no(new Error("yüklenemedi")); }; document.head.append(s); }));

const CREAM='#f8ebcf',BORDO='#6e1423',BRONZE='#8f6b3e',GREEN='#17734a';
const TONES=[['#c93434','#7d1c1c','#fff'],['#1d6fb3','#113f68','#fff'],['#d9b526','#8a7010','#1a1a1a'],['#2b9153','#175232','#fff'],['#d96f1a','#87420b','#1a1a1a'],['#825cbc','#4b3278','#fff'],['#cc548c','#7d2c54','#fff']];
const $=i=>document.getElementById(i);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
/* Deste tohum sayısından üretilir: aynı tohum her cihazda aynı kartları verir */
let RNG=Math.random; const rnd=n=>Math.floor(RNG()*n);
const seeded=a=>()=>{a|=0;a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// Bir satırda dolu ya da boş kutu en fazla 2 tane yan yana gelebilir.
function rowMasks(skipFirst){
  const out=[];
  for(let m=0;m<512;m++){
    const a=[...Array(9).keys()].map(i=>m>>i&1);
    if(a.reduce((x,y)=>x+y)!==5||(skipFirst&&a[0])) continue;
    const t=(skipFirst?a.slice(1):a).join('');
    if(!/111|000/.test(t)) out.push(a);
  }
  return out;
}
const EDGE=rowMasks(false), MID=rowMasks(true), SHAPES=[];
for(const a of EDGE) for(const b of MID) for(const c of EDGE)
  if(a.every((_,i)=>{const n=a[i]+b[i]+c[i];return n===1||n===2})) SHAPES.push([a,b,c]);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const same=(a,b)=>a.flat().filter((x,i)=>x&&b.flat()[i]).length;
function makeDeck(){
  const shapes=[];
  while(shapes.length<35){ // her seferinde öncekilere en az benzeyen dizilimi al
    let best,score=99;
    for(let k=0;k<40;k++){const s=SHAPES[rnd(SHAPES.length)],v=Math.max(0,...shapes.map(o=>same(s,o)));if(v<score){score=v;best=s}}
    shapes.push(best);
  }
  // Sayılar torbadan çekilir, böylece her sayı destede dengeli dağılır.
  const range=c=>{const lo=c?c*10:1,hi=c===8?90:c*10+9;return shuffle(Array.from({length:hi-lo+1},(_,i)=>lo+i))};
  const bags=Array.from({length:9},(_,c)=>range(c));
  const take=(c,not)=>{let i=bags[c].findIndex(n=>!not.includes(n));if(i<0){bags[c].push(...range(c));i=bags[c].findIndex(n=>!not.includes(n))}return bags[c].splice(i,1)[0]};
  return shapes.map(sh=>{
    const g=sh.map(()=>Array(9).fill(null));
    for(let c=0;c<9;c++){
      const at=[0,1,2].filter(r=>sh[r][c]),v=[];
      at.forEach(()=>v.push(take(c,v)));
      v.sort((a,b)=>a-b);at.forEach((r,i)=>g[r][c]=v[i]);
    }
    return g;
  });
}

const decks={};
function deckOf(seed){
  if(decks[seed]) return decks[seed];
  RNG=seeded(seed);
  try{return decks[seed]={cards:makeDeck(),tones:shuffle([...Array(35).keys()].map(i=>i%7))}}finally{RNG=Math.random}
}
let ac=null, on=true, noise;
function audio(){
  if(!on) return null;
  if(!ac){
    const A=window.AudioContext||window.webkitAudioContext; if(!A) return null;
    ac=new A(); noise=ac.createBuffer(1,ac.sampleRate*.2,ac.sampleRate);
    const d=noise.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
  }
  if(ac.state==='suspended') ac.resume();
  return ac;
}
function tone(from,to,dur,vol,type='sine',wait=0){
  const a=audio(); if(!a) return;
  const t=a.currentTime+wait,o=a.createOscillator(),g=a.createGain();
  o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g).connect(a.destination);o.start(t);o.stop(t+dur);
}
let lastRattle=0;
function rattle(){
  const a=audio(), now=performance.now(); if(!a||now-lastRattle<65) return; lastRattle=now;
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),t=a.currentTime;
  s.buffer=noise;f.type='bandpass';f.frequency.value=1100+rnd(1300);f.Q.value=5;
  g.gain.setValueAtTime(.35,t);g.gain.exponentialRampToValueAtTime(.0001,t+.06);
  s.connect(f).connect(g).connect(a.destination);s.start(t,0,.07);
}
const sDraw=()=>tone(260,760,.16,.22), sMark=()=>{tone(900,500,.07,.2,'triangle');tone(1300,1200,.12,.1,'sine',.06)},
 play=(notes,type,step,len)=>notes.forEach((f,i)=>tone(f,f*.995,i===notes.length-1?len*2.5:len,.14,type,i*step)),
 WIN=[0,()=>play([523,659,784],'triangle',.13,.25),
  ()=>{play([587,587,740,880,1175],'square',.11,.16)},
  ()=>{play([523,523,523,698,880,784,880,1047],'triangle',.16,.3);play([262,262,262,349,440,392,440,523],'sawtooth',.16,.22)}];



const HTML = `<header class="row" style="justify-content:space-between"><h1>Online Tombala</h1><button id="snd" type="button" aria-pressed="true">Ses: açık</button></header>

<section id="home" class="bare">
<p class="soft">Lobi kur ya da arkadaşının lobisine katıl. Herkes kendi telefonundan veya bilgisayarından oynar.</p>
<div class="two">
<form class="panel" id="fNew"><h2>Lobi oluştur</h2>
<label for="nLobby">Lobi adı</label><input id="nLobby" maxlength="28" required placeholder="Yılbaşı Gecesi">
<label for="nCode">Lobi şifresi</label><input id="nCode" maxlength="20" required autocomplete="off">
<label for="nMe">Kullanıcı adın</label><input id="nMe" maxlength="16" required placeholder="Eren">
<button class="go">Lobi oluştur ve gir</button>
<p class="err" id="nErr" aria-live="polite"></p></form>
<form class="panel" id="fJoin"><h2>Lobiye katıl</h2>
<label for="jLobby">Lobi adı</label><input id="jLobby" maxlength="28" required>
<label for="jCode">Lobi şifresi</label><input id="jCode" maxlength="20" required autocomplete="off">
<label for="jMe">Kullanıcı adın</label><input id="jMe" maxlength="16" required>
<button>Lobiye katıl</button>
<p class="err" id="jErr" aria-live="polite"></p></form>
</div>
</section>

<section id="room" hidden>
<div class="row" style="justify-content:space-between"><h2 id="rName" style="margin:0"></h2><span class="row"><button id="link" type="button">Davet linki</button><button id="leave" type="button">Çık</button></span></div>
<p class="soft" id="rHint" style="margin:6px 0 10px"></p>
<div id="pl"></div>
</section>

<section id="lobby" hidden>
<div class="row" style="justify-content:space-between;margin-bottom:10px"><h2 style="margin:0">Kartını seç</h2><button id="rand" type="button">Rastgele kart</button></div>
<div id="pick"></div>
<div id="prev" class="tcard" style="margin:14px 0"></div>
<button class="go" id="start" type="button">Oyunu başlat</button>
</section>

<section id="game" class="bare" hidden>
<div id="box"><canvas id="gl" role="img" aria-label="Üç boyutlu çorap, sayı taşı ve tombala kartı"></canvas><div id="hold"></div></div>
<div class="row" style="margin-top:12px"><button class="go" id="draw" type="button">Salla</button><button id="end" type="button">Oyunu Bitir</button><button class="go" id="again" type="button">Yeni Oyun</button><span class="soft" id="cnt"></span></div>
</section>
<p id="msg" aria-live="polite" aria-atomic="true"></p>
<div id="info" hidden>
<div class="row" id="emo" role="group" aria-label="Tepki gönder"></div>
<div class="two">
<div class="panel"><h2>Çıkan Numaralar</h2><ul id="log" tabindex="0" aria-label="Çıkan numaralar"></ul></div>
<div class="panel"><h2>Skor</h2><table><thead><tr><th>Oyuncu</th><th>1. Ç</th><th>2. Ç</th><th>Tom.</th></tr></thead><tbody id="score"></tbody></table></div>
</div></div>
<div id="party" hidden></div>`;
const CSS = `#tombalaRoot{color:#edf2fc;font-size:16px;line-height:1.5;font-family:"Courier New",Courier,monospace}
#tombalaRoot{--bg:#0b1424;--panel:#121e34;--line:#2b3a58;--ink:#edf2fc;--soft:#aebbd4;--gold:#f5c84c;--cream:#f8ebcf;--bordo:#6e1423;--bronze:#8f6b3e}
#tombalaRoot *{box-sizing:border-box;min-width:0}
#tombalaRoot h1{font-size:32px;line-height:1.05;margin:0;color:var(--gold)}
#tombalaRoot h2{font-size:18px;margin:0 0 10px;color:var(--gold)}
#tombalaRoot p{margin:0}
#tombalaRoot section,#tombalaRoot .panel{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px;margin-top:12px}
#tombalaRoot section.bare{background:none;border:0;padding:0}
#tombalaRoot .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#tombalaRoot .two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px;margin-top:12px}
#tombalaRoot .two .panel{margin:0}
#tombalaRoot button,#tombalaRoot input{font:inherit;min-height:44px;border-radius:10px;border:1px solid #42557c;color:var(--ink)}
#tombalaRoot button{font-weight:700;padding:8px 14px;background:#1b2a47;cursor:pointer}
#tombalaRoot button.go{background:var(--gold);border-color:var(--gold);color:#2b2002}
#tombalaRoot input{width:100%;padding:8px 12px;background:#0b1424;margin:3px 0 10px}
#tombalaRoot label{font-size:15px;color:var(--soft)}
#tombalaRoot :is(button,input,summary):focus-visible{outline:3px solid #8fd0ff;outline-offset:2px}
#tombalaRoot [hidden]{display:none!important}
#tombalaRoot .soft{color:var(--soft);font-size:15px}
#tombalaRoot .err{color:#ff9d9d;font-size:15px;min-height:24px}
#tombalaRoot #msg{min-height:52px;padding:12px 2px 0}
#tombalaRoot #pl{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
#tombalaRoot #pl button{display:flex;justify-content:space-between;gap:6px;text-align:left;font-size:15px;opacity:1}
#tombalaRoot #pl button:disabled{cursor:default}
#tombalaRoot #pl .mod{border-color:var(--gold);color:var(--gold)}
#tombalaRoot #pl .gone{color:#8494b3;border-style:dashed}
#tombalaRoot #pick{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}
#tombalaRoot #pick button{padding:0;border:2px solid transparent;font-size:16px}
#tombalaRoot #pick button:disabled{opacity:.28;cursor:not-allowed}
#tombalaRoot #pick [aria-pressed=true]{border-color:var(--cream);outline:3px solid var(--bronze)}
#tombalaRoot .tcard{border:5px solid var(--bronze);border-radius:16px;padding:10px;display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:5px}
#tombalaRoot .c{aspect-ratio:1;border-radius:7px;display:flex;align-items:center;justify-content:center;font:700 clamp(14px,4vw,25px)/1 Georgia,serif}
#tombalaRoot .c.n{background:var(--cream);color:#2c1216}
#tombalaRoot .c.id{border:2px solid var(--cream);border-radius:50%}
#tombalaRoot .c.hit{background:var(--bordo);color:var(--cream);border-radius:50%;box-shadow:inset 0 0 0 2px var(--cream)}
#tombalaRoot .c.done{background:#17734a}
#tombalaRoot #box{position:relative;aspect-ratio:10.4/8.8;border-radius:16px;overflow:hidden;background:var(--panel)}
#tombalaRoot #gl{width:100%;height:100%;display:block}
#tombalaRoot #hold{position:absolute;left:8%;top:3%;width:38%;height:50%;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
#tombalaRoot #hold svg{height:100%;display:block;margin:auto;pointer-events:none}
#tombalaRoot #flat{position:absolute;left:0;right:0;bottom:0;padding:8px}
#tombalaRoot #flatNum{position:absolute;right:12%;top:8%;height:38%;aspect-ratio:1;border-radius:50%;background:var(--bordo);color:var(--cream);display:grid;place-items:center;font:700 clamp(44px,11vw,84px)/1 Georgia,serif}
#tombalaRoot #log{list-style:none;margin:0;padding:0 6px 0 0;max-height:230px;overflow-y:auto;scrollbar-color:#42557c transparent}
#tombalaRoot #log li{display:flex;gap:12px;padding:7px 0;border-top:1px solid var(--line);font-size:15px}
#tombalaRoot #log li:first-child{border:0}
#tombalaRoot #log b{color:var(--gold);width:2ch;text-align:right;flex:none}
#tombalaRoot table{width:100%;border-collapse:collapse;font-size:15px}
#tombalaRoot th,#tombalaRoot td{padding:7px 4px;text-align:center;border-top:1px solid var(--line)}
#tombalaRoot thead th{border:0;color:var(--soft)}
#tombalaRoot tr>:first-child{text-align:left;overflow-wrap:anywhere}
#tombalaRoot #emo button{font-size:22px;padding:4px 10px}
#tombalaRoot .fly{position:absolute;bottom:4%;font-size:34px;text-align:center;pointer-events:none;animation:tbfly 2.4s ease-out both}
#tombalaRoot .fly small{display:block;font-size:14px;background:#0b1424;border-radius:6px;padding:0 6px}
@keyframes tbfly{0%{transform:translateY(20px);opacity:0}15%{opacity:1}75%{opacity:1}100%{transform:translateY(-190px);opacity:0}}
#tombalaRoot #party{position:fixed;inset:0;z-index:9;pointer-events:none;overflow:hidden;display:grid;place-items:center}
#tombalaRoot #party u{position:absolute;top:-24px;width:10px;height:17px;border-radius:2px;animation:tbfall var(--d) linear var(--w) both}
#tombalaRoot #party div{background:var(--bordo);color:var(--cream);border:4px solid var(--bronze);border-radius:18px;padding:20px 28px;margin:16px;text-align:center;font-size:20px;animation:tbpop .45s}
#tombalaRoot #party strong{display:block;font:700 42px/1.1 Georgia,serif}
@keyframes tbfall{to{transform:translate(var(--x),108vh) rotate(var(--r))}}
@keyframes tbpop{45%{transform:scale(1.15)}}
@media (prefers-reduced-motion:reduce){#tombalaRoot *,#tombalaRoot *::before,#tombalaRoot *::after{animation-duration:.01s!important;transition:none!important}
#tombalaRoot .fly{animation:none!important}}
#tombalaRoot button{margin:0;line-height:1.3}
#tombalaRoot form.panel{display:block}
#tombalaRoot #emo{display:grid;grid-template-columns:repeat(6,minmax(0,64px))}
#tombalaRoot #emo button{padding:4px 0}
`;

window.initTombala = function () {
const rootEl=$('tombalaRoot'); if(!rootEl) return ()=>{};
if(!$('tombalaStyles')){const s=el('style');s.id='tombalaStyles';s.textContent=CSS;document.head.append(s)}
rootEl.innerHTML=HTML;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
let dead=false; const say=t=>{if(!dead)$('msg').textContent=t};

function flatCard(box,g,id,t){
  box.style.background=t[0];
  box.replaceChildren(...g.flatMap((row,r)=>row.map((n,c)=>{
    const d=el('div','c');
    if(r===1&&c===0){d.className='c id';d.textContent=id;d.style.color=t[2]}
    else if(n){d.className='c n';d.textContent=n;d.dataset.n=n}
    else d.style.background=t[1];
    return d;
  })));
}
function view2D(){
  $('gl').remove(); $('hold').innerHTML=`<svg viewBox="35 0 100 160" aria-hidden="true"><path d="M84 20C84 6 106 6 106 24" fill="none" stroke="#991b1b" stroke-width="7"/><path d="M52 38L106 46L96 106C118 112 130 126 124 142C118 156 94 156 74 146C54 136 44 122 46 104Z" fill="#c9292e"/><path d="M88 45L106 46L96 106C118 112 130 126 124 142C120 152 104 155 90 152C112 146 108 124 84 112Z" fill="#a31c24"/><path d="M52 38L106 46L96 106C118 112 130 126 124 142C118 156 94 156 74 146C54 136 44 122 46 104Z" fill="none" stroke="#f5c84c" stroke-width="2.5"/><rect x="44" y="20" width="70" height="28" rx="9" transform="rotate(7 79 34)" fill="#f8f3e6"/><circle cx="74" cy="116" r="13" fill="#fff"/><circle cx="76" cy="98" r="8.5" fill="#fff"/><path d="M69 88h14v3H69zM72 81h8v8h-8z" fill="#1e293b"/><circle cx="73" cy="97" r="1.4" fill="#111"/><circle cx="79" cy="97" r="1.4" fill="#111"/><path d="M76 99l8 2-8 2z" fill="#fb923c"/></svg>`;
  const f=el('div','tcard'),k=el('div');f.id='flat';k.id='flatNum';k.hidden=true;$('box').append(f,k);
  const at=n=>f.querySelector(`[data-n="${n}"]`);
  return {card:(g,id,t)=>{flatCard(f,g,id,t);k.hidden=true},
    coin(n,end,now){k.textContent=n;k.hidden=false;now?end&&end():setTimeout(end,350)},
    token(n,end,now){at(n).classList.add('hit');if(!now)sMark();now?end&&end():setTimeout(end,250)},
    green:v=>v.forEach(n=>at(n).classList.add('done')),
    sock:(x,y)=>{$('hold').style.transform=`translate(${x*30}px,${-y*30}px)`}};
}

function view3D(){
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true});
const W=10.4,H=8.8, S=new THREE.Scene(), cam=new THREE.PerspectiveCamera(26,W/H,1,60), root=new THREE.Group();
S.background=new THREE.Color('#121e34').convertSRGBToLinear();
R.outputEncoding=THREE.sRGBEncoding; R.shadowMap.enabled=true; R.shadowMap.type=THREE.PCFSoftShadowMap;
cam.position.set(0,-1.5,H/2/Math.tan(13*Math.PI/180)+.6); cam.lookAt(0,0,0); S.add(root);
S.add(new THREE.HemisphereLight(0xffffff,0x33405e,.75));
const sun=new THREE.DirectionalLight(0xfff1dc,.85); sun.position.set(-5,7,11); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:1,far:30}); sun.shadow.radius=5; sun.shadow.bias=-.0006; S.add(sun);

const mat=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:new THREE.Color(c).convertSRGBToLinear(),roughness:.85,metalness:0},o));
function mesh(g,m,p,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
function plate(w,h,r,d,b){
  const s=new THREE.Shape(),x=-w/2+b,y=-h/2+b,X=w/2-b,Y=h/2-b;r=Math.max(.01,r-b);
  s.moveTo(x+r,y);s.lineTo(X-r,y);s.quadraticCurveTo(X,y,X,y+r);s.lineTo(X,Y-r);s.quadraticCurveTo(X,Y,X-r,Y);s.lineTo(x+r,Y);s.quadraticCurveTo(x,Y,x,Y-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  return new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:4,curveSegments:8}).translate(0,0,b);
}
function label(t,color,size,px=128){
  const c=document.createElement('canvas');c.width=c.height=px;const x=c.getContext('2d');
  x.fillStyle=color;x.font=`700 ${px*.62}px Georgia,"Times New Roman",serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(t,px/2,px*.53,px*.94);
  const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;tx.anisotropy=8;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));
  m.userData={c,x,tx,color,px};return m;
}
function relabel(m,t){const {c,x,tx,px}=m.userData;x.clearRect(0,0,px,px);x.fillText(t,px/2,px*.53,px*.94);tx.needsUpdate=true}

const wall=new THREE.Mesh(new THREE.PlaneGeometry(40,40),mat('#121e34',{roughness:1}));wall.position.z=-.75;wall.receiveShadow=true;S.add(wall);

// Çorap
const sock=new THREE.Group(), SX=-2.45, SY=3.85; sock.position.set(SX,SY,0); root.add(sock);
{
  const k=.027,P=(x,y)=>[(x-82)*k,-(y-18)*k], s=new THREE.Shape();
  s.moveTo(...P(54,36));s.lineTo(...P(106,42));s.lineTo(...P(98,102));
  s.bezierCurveTo(...P(120,110),...P(132,126),...P(125,142));s.bezierCurveTo(...P(118,157),...P(94,157),...P(74,147));s.bezierCurveTo(...P(54,137),...P(45,122),...P(48,104));s.closePath();
  const wool=mat('#c4262c',{roughness:1});
  mesh(new THREE.ExtrudeGeometry(s,{depth:.35,bevelThickness:.38,bevelSize:.16,bevelSegments:10,curveSegments:20}),wool,sock,0,0,-.18);
  const fur=mat('#f7f1e4',{roughness:1}), g=new THREE.IcosahedronGeometry(.27,3);
  for(let r=0;r<2;r++) for(let i=0;i<20;i++){
    const a=(i+r*.5)/20*Math.PI*2, x=Math.cos(a)*.84, o=mesh(g,fur,sock,x-.05,-.42-x*.12-r*.27,Math.sin(a)*.42);
    o.scale.setScalar(.9+(i*7%5)*.05);
  }
  const loop=mesh(new THREE.TorusGeometry(.24,.065,12,28),mat('#8d1a20'),sock,.5,-.05,0); loop.rotation.z=.2;
  const snow=mat('#ffffff',{roughness:1}), dark=mat('#1e293b'), z=.52, ball=(r,x,y,zz,m)=>mesh(new THREE.SphereGeometry(r,24,18),m,sock,x,y,zz);
  ball(.37,-.15,-2.72,z,snow); ball(.25,-.12,-2.2,z+.04,snow);
  for(const e of [-.09,.09]) ball(.032,-.12+e,-2.14,z+.27,dark);
  const nose=mesh(new THREE.ConeGeometry(.045,.24,12),mat('#ee8433'),sock,-.1,-2.21,z+.37);nose.rotation.x=Math.PI/2;
  mesh(new THREE.CylinderGeometry(.25,.25,.05,24),dark,sock,-.12,-1.99,z+.04); mesh(new THREE.CylinderGeometry(.16,.16,.26,24),dark,sock,-.12,-1.86,z+.04);
  for(const y of [-2.6,-2.75]) ball(.035,-.15,y,z+.36,dark);
}

// Sayı taşı
const coin=new THREE.Group(), CX=2.45, CY=2.15; root.add(coin); coin.visible=false;
const disc=(r,h,m,p)=>{const o=mesh(new THREE.CylinderGeometry(r,r,h,72),m,p);o.rotation.x=Math.PI/2;return o};
disc(1.5,.34,mat(BORDO),coin);
for(const z of [.17,-.17]) mesh(new THREE.TorusGeometry(1.44,.075,14,80),mat(BORDO),coin,0,0,z);
mesh(new THREE.TorusGeometry(1.24,.035,10,80),mat(CREAM),coin,0,0,.18);
const face=label('',CREAM,2.05,512); face.position.z=.2; coin.add(face);
const stand=mesh(new THREE.TorusGeometry(1.62,.06,12,80),mat(BRONZE,{metalness:.35,roughness:.6}),root,CX,CY,-.45);


const board=new THREE.Group(); board.position.set(0,-2.4,-.2); root.add(board);
const bronze=mat(BRONZE,{metalness:.35,roughness:.62}), body=mat(TONES[0][0]), hole=mat(TONES[0][1]), cream=mat(CREAM);
mesh(plate(9.7,3.62,.38,.42,.1),bronze,board,0,0,-.3); mesh(plate(9.36,3.28,.26,.2,.04),body,board);
const tg=plate(.88,.88,.14,.2,.05), hg=plate(.88,.88,.14,.05,.015), dg=new THREE.CylinderGeometry(.42,.42,.15,48), rg=new THREE.TorusGeometry(.35,.02,8,40);
let face3=null, tiles={}; const anims=new Set();
const run=(ms,f,end)=>anims.add({t:performance.now(),ms:calm?1:ms,f,end});
const bounce=p=>p<.6?1-(p/.6)**2:p<.82?.16*(1-((p-.71)/.11)**2):p<1?.04*(1-((p-.91)/.09)**2):0;
let tx=0,ty=0,px=0,py=0,vx=0,vy=0;
function size(){const b=$('box');if(!b.clientWidth)return;R.setPixelRatio(Math.min(devicePixelRatio,2));R.setSize(b.clientWidth,b.clientHeight,false)}
const ro=new ResizeObserver(size);ro.observe($('box'));
R.setAnimationLoop(()=>{
  const t=performance.now();
  for(const a of [...anims]){const p=Math.max(0,Math.min(1,(t-a.t)/a.ms));a.f(p);if(p>=1){anims.delete(a);a.end&&a.end()}}
  if(!$('box').clientWidth) return;
  vx=(vx+(tx-px)*.22)*.72;vy=(vy+(ty-py)*.22)*.72;px+=vx;py+=vy;
  sock.position.set(SX+px,SY+py,0);sock.rotation.set(-vy*.5,.18-vx*.5,-vx*.8);
  R.render(S,cam);
});
return {
  card(g,id,t){
    if(face3){board.remove(face3);face3.traverse(o=>{if(o.userData&&o.userData.tx){o.userData.tx.dispose();o.material.dispose();o.geometry.dispose()}})}
    face3=new THREE.Group();board.add(face3);tiles={};coin.visible=false;
    body.color.set(t[0]).convertSRGBToLinear();hole.color.set(t[1]).convertSRGBToLinear();
    g.forEach((row,r)=>row.forEach((n,c)=>{
      const x=(c-4)*1.01,y=(1-r)*1.01;
      if(r===1&&c===0){const d=disc(.43,.14,bronze,face3);d.position.set(x,y,.24);const f=disc(.36,.16,body,face3);f.position.set(x,y,.25);const l=label(id,t[2],.58);l.position.set(x,y,.34);face3.add(l)}
      else if(n){mesh(tg,cream,face3,x,y,.17);const l=label(n,'#2c1216',.8);l.position.set(x,y,.38);face3.add(l);tiles[n]={x,y}}
      else mesh(hg,hole,face3,x,y,.17);
    }));
  },
  coin(n,end,now){
    relabel(face,n);coin.visible=true;
    run(now?1:1000,p=>{const e=1-(1-p)**3;coin.position.set(SX+.2+(CX-SX-.2)*e,3.1+(CY-3.1)*e+Math.sin(p*Math.PI)*.5,.1+Math.sin(p*Math.PI)*2.6);coin.scale.setScalar(.3+.7*e);coin.rotation.set((1-e)*.9,-(1-e)*Math.PI*4,0)},end);
  },
  token(n,end,now){
    const t=tiles[n],g=new THREE.Group();t.m=mat(BORDO);
    mesh(dg,t.m,g).rotation.x=Math.PI/2;mesh(rg,cream,g,0,0,.08);const l=label(n,CREAM,.66);l.position.z=.095;g.add(l);face3.add(g);
    if(now){g.position.set(t.x,t.y,.47);return end&&end()}
    let hit=false;
    run(620,p=>{const b=bounce(p);g.position.set(t.x,t.y,.47+b*5);g.rotation.set(b*2.2,b*1.4,0);if(p>.6&&!hit){hit=true;sMark()}},end);
  },
  green:v=>v.forEach(n=>tiles[n].m.color.set(GREEN).convertSRGBToLinear()),
  sock:(x,y)=>{tx=x;ty=y},
  stop(){R.setAnimationLoop(null);ro.disconnect();R.dispose()}
};
}

let V=null;

/* ---- Oda durumu ---- */
let db,uid,base=null,room='',S=null,me='',off=[],clock=0,online=false,entering=false;
let shown=0,busy=false,held=false,claiming=false,seedShown=null,epoch=0,emoT={},goneT,prevNames={},resumed=false;
const TS=()=>firebase.database.ServerValue.TIMESTAMP, now=()=>Date.now()+clock;
const later=(ms,f)=>{const e=epoch;return setTimeout(()=>{if(!dead&&e===epoch)f()},ms)};
const list=o=>Object.entries(o||{}).filter(([,v])=>v!=null);
const drawn=()=>list(S.drawn).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
const isMod=()=>!!S&&S.mod===uid;
const nm=u=>((S.players||{})[u]||{}).name||'Ayrılan oyuncu';
const cardOf=u=>{const c=list(S.cards).find(([,v])=>v===u);return c?+c[0]:0};
const EMPTY=[0,1,2].map(()=>Array(9).fill(null));
const gridOf=u=>{const c=cardOf(u);return c?deckOf(S.seed).cards[c-1]:EMPTY};
const toneOf=c=>c?TONES[deckOf(S.seed).tones[c-1]]:['#2b3a58','#1b2743','#fff'];
const roomId=n=>n.trim().toLocaleLowerCase('tr').replace(/[.#$\[\]\/\s\x00-\x1f\x7f]+/g,'-').slice(0,40);
const err=(id,t)=>{$(id).textContent=t};
const save=v=>{try{v?localStorage.setItem(SAVE,JSON.stringify(v)):localStorage.removeItem(SAVE)}catch(e){}};

/* Kimin kaçıncı taşta kaç satırı tamamladığı çekilen taşlardan hesaplanır, her cihaz aynı sonucu bulur */
function results(d){
  const at={};d.forEach((n,i)=>at[n]=i);
  const by=list(S.cards).map(([c,u])=>({u,r:deckOf(S.seed).cards[c-1].map(r=>Math.max(...r.filter(Boolean).map(n=>n in at?at[n]:1e9))).sort((a,b)=>a-b)}));
  const first=[1,2,3].map(k=>{const i=Math.min(1e9,...by.map(p=>p.r[k-1]));return{k,i,who:i<1e9?by.filter(p=>p.r[k-1]===i).map(p=>p.u):[]}});
  return{by,first,over:first[2].i<1e9};
}
function scores(d){
  const o={};list(S.scores).forEach(([u,s])=>o[u]={a:s.a||0,b:s.b||0,c:s.c||0});
  results(d).first.forEach(f=>f.who.forEach(u=>{o[u]=o[u]||{a:0,b:0,c:0};o[u]['abc'[f.k-1]]++}));return o;
}
const over=()=>results(drawn().slice(0,shown)).over;

function show(){
  if(dead) return;
  const p=S?S.phase:'home',g=p==='game';
  $('home').hidden=!!S;$('room').hidden=!S;$('lobby').hidden=p!=='lobby';$('game').hidden=$('info').hidden=!g;
  if(!S) return;
  const mod=S.mod,mp=(S.players||{})[mod],gone=!mp||!mp.online;
  $('rName').textContent=S.name;
  $('rHint').textContent=g?'Oyun sürüyor, mod ve kart kilitli.':isMod()?'Modu devretmek için bir oyuncuya bas.':'Oyunu '+nm(mod)+' başlatacak. Modu yalnızca o devredebilir.';
  $('pl').replaceChildren(...list(S.players).filter(([,x])=>!x.left).sort((a,b)=>a[1].name.localeCompare(b[1].name,'tr')).map(([u,x])=>{
    const b=el('button',!x.online?'gone':u===mod?'mod':''),c=cardOf(u);b.type='button';
    b.append(el('span','',x.name+(!x.online?' (koptu)':u===mod?' (mod)':'')),el('span','',c?'#'+c:''));
    b.disabled=g||!isMod()||u===uid||!x.online;
    b.onclick=()=>base.child('room/mod').set(u).then(()=>say('Modu '+x.name+' adlı oyuncuya devrettin.'),fail);
    return b;
  }));
  if(!g){
    const mine=cardOf(uid),D=deckOf(S.seed),own=Object.fromEntries(list(S.cards));
    $('start').hidden=!isMod();
    $('pick').replaceChildren(...D.tones.map((t,i)=>{
      const id=i+1,b=el('button','',id),who=own[id];b.type='button';
      b.style.background=TONES[t][0];b.style.color=TONES[t][2];b.setAttribute('aria-pressed',who===uid);
      b.disabled=!!who&&who!==uid;b.setAttribute('aria-label','Kart '+id+(b.disabled?', '+nm(who)+' aldı':''));
      b.onclick=()=>claim(id);return b;
    }));
    $('prev').hidden=!mine;if(mine)flatCard($('prev'),gridOf(uid),mine,toneOf(mine));
  }else{
    const end=over(),sc=scores(drawn().slice(0,shown));
    $('draw').hidden=end||!isMod();$('end').hidden=$('again').hidden=!end||!isMod();
    $('cnt').textContent=shown+'/90 taş'+(gone&&!end?' • Mod bekleniyor':'');
    $('score').replaceChildren(...[...new Set([...Object.keys(sc),...list(S.players).filter(([,x])=>!x.left).map(x=>x[0])])].map(u=>{
      const s=sc[u]||{a:0,b:0,c:0},tr=el('tr');tr.append(el('td','',nm(u)),el('td','',s.a),el('td','',s.b),el('td','',s.c));return tr}));
  }
}
const fail=e=>{console.warn('Tombala:',e&&e.message);say('Bu işlem yapılamadı. Bağlantını kontrol edip tekrar dene.')};

/* ---- Kart alma ---- */
function claim(id){
  if(claiming||!S||S.phase!=='lobby') return;const old=cardOf(uid);if(old===id) return;
  claiming=true;const u={['cards/'+id]:uid,['players/'+uid+'/card']:id};if(old)u['cards/'+old]=null;
  const b=base;b.child('room').update(u).then(()=>{claiming=false;if(old)say('Kartın artık #'+id+'. Diğerlerinin kartı aynı kaldı.')},()=>{claiming=false;if(old)say('O kartı az önce başkası aldı, başka bir tane seç.');else later(300,ensureCard)});
}
function ensureCard(){
  if(!S||S.phase!=='lobby'||cardOf(uid)||claiming||!(S.players||{})[uid]) return;
  const own=Object.fromEntries(list(S.cards)),f=[...Array(35).keys()].map(i=>i+1).filter(i=>!own[i]);
  f.length?claim(f[rnd(f.length)]):say('Bütün kartlar dolu, sonraki oyunu bekle.');
}

/* ---- Taş çekme ---- */
function log(n){const li=el('li');li.append(el('b','',n),el('span','',list(S.cards).filter(([c])=>deckOf(S.seed).cards[c-1].flat().includes(n)).map(([,u])=>nm(u)).join(', ')));$('log').prepend(li)}
const greens=d=>gridOf(uid).map(r=>r.filter(Boolean)).filter(r=>r.length&&r.every(n=>d.includes(n))).flat();
function rebuild(upto){ // ekranı kayıtlı durumdan kurar
  const d=drawn().slice(0,upto),c=cardOf(uid),g=gridOf(uid);
  V.card(g,c||'–',toneOf(c));$('log').replaceChildren();
  d.forEach(n=>{log(n);if(g.flat().includes(n))V.token(n,null,true)});V.green(greens(d));
  if(d.length)V.coin(d[d.length-1],null,true);shown=d.length;busy=false;
}
function pump(){ // sıradaki taşları canlandırır
  if(busy||!S||S.phase!=='game'||!V) return;const d=drawn();if(shown>=d.length) return;
  if(d.length-shown>2||document.hidden){const from=shown;rebuild(d.length);show();announce(d,from);return}
  busy=true;const e=epoch,n=d[shown],has=gridOf(uid).flat().includes(n);V.sock(0,0);sDraw();
  const done=()=>{
    if(dead||e!==epoch||!S||S.phase!=='game') return;
    busy=false;shown++;V.green(greens(d.slice(0,shown)));announce(d.slice(0,shown));show();pump();
  };
  V.coin(n,()=>{if(dead||e!==epoch||!S)return;log(n);has?V.token(n,done):done()});
}
function announce(d,from=d.length-1){
  const n=d[d.length-1],i=d.length-1,r=results(d),has=gridOf(uid).flat().includes(n);
  let t=n+' çıktı. '+(cardOf(uid)?has?'Kartında var!':'Kartında yok.':'');
  const up=r.by.map(p=>[p.u,p.r.filter(x=>x<=i).length,p.r.includes(i)]).filter(x=>x[2]);
  if(up.length)t+=' '+up.map(([u,c])=>nm(u)+': '+['','1. çinko','2. çinko','tombala'][c]).join(', ')+'.';
  if(r.over)t+=isMod()?' Oyunu bitirebilir ya da yeni oyun açabilirsin.':' Kararı '+nm(S.mod)+' verecek.';
  say(t);const f=r.first.filter(f=>f.i>=from&&f.i<=i).pop();if(f)party(f.k,f.who.map(nm));
}
function canPull(){
  if(!isMod()){say('Çorabı yalnızca moderatör sallar.');return false}
  if(!online){say('Bağlantı yok, yeniden bağlanılıyor.');return false}
  return S.phase==='game'&&!busy&&!over()&&shown===drawn().length;
}
function pull(){
  if(!canPull()) return shake(false);const d=drawn(),left=[...Array(90).keys()].map(i=>i+1).filter(n=>!d.includes(n));if(!left.length) return;
  const b=base;b.child('room').update({['drawn/'+d.length]:left[rnd(left.length)],shake:false}).then(()=>b.child('info/at').set(TS())).catch(fail);
}
let shaking=false;
function shake(v){if(shaking===v||!base)return;shaking=v;base.child('room/shake').set(v).catch(()=>{})}
let anim=0;
function wobble(){ // başkası sallarken çorap bu ekranda da oynar
  cancelAnimationFrame(anim);const t0=performance.now();
  const f=()=>{if(dead||!V)return;if(!S||!S.shake||isMod()||busy)return V.sock(0,0);const p=(performance.now()-t0)/500;if(!calm)V.sock(Math.sin(p*20)*.4,Math.sin(p*27)*.2);rattle();if(p<20)anim=requestAnimationFrame(f);else V.sock(0,0)};f();
}
let auto=false;
function autoShake(){
  if(auto||!canPull()) return;auto=true;shake(true);const t0=performance.now(),e=epoch;
  const f=()=>{if(dead||e!==epoch){auto=false;return}const p=(performance.now()-t0)/500;if(p>=1){V.sock(0,0);auto=false;shaking=false;return pull()}if(!calm)V.sock(Math.sin(p*20)*.5,Math.sin(p*27)*.25);rattle();requestAnimationFrame(f)};f();
}

/* ---- Kutlama ve tepkiler ---- */
let partyT;
function party(k,who){
  WIN[k]();const box=$('party'),col=['#f5c84c',CREAM,'#e0474c','#38b26d','#3d9be0','#d95b96'],d=el('div');
  d.append(el('strong','',['','1. Çinko','2. Çinko','Tombala!'][k]),who.join(' ve '));
  box.replaceChildren(...Array.from({length:calm?0:[0,50,80,130][k]},()=>{const u=el('u');u.style.cssText=`left:${rnd(100)}%;background:${col[rnd(6)]};--d:${1.8+Math.random()*1.6}s;--w:${Math.random()*[0,.6,1,2.2][k]}s;--x:${rnd(160)-80}px;--r:${rnd(1400)-700}deg`;return u}),d);
  box.hidden=false;clearTimeout(partyT);partyT=setTimeout(()=>box.hidden=true,[0,3200,3800,6000][k]);
}
let lastE=0;
function react(n,e){if($('game').hidden)return;const f=el('div','fly',e);f.append(el('small','',n));f.style.left=8+rnd(76)+'%';$('box').append(f);setTimeout(()=>f.remove(),2400)}
$('emo').append(...['😂','🔥','👏','😭','😡','🍀'].map(e=>{const b=el('button','',e);b.type='button';b.onclick=()=>{if(!base||Date.now()-lastE<700)return;lastE=Date.now();base.child('room/emoji/'+uid).set({e,t:TS()}).catch(()=>{})};return b}));

/* ---- Sunucudan gelen her değişiklik ---- */
function onRoom(v){
  if(dead||!base) return;
  if(!v){const had=!!S;return leaveLocal(had?'Oyun bitti, lobi kapandı.':'')}
  const old=S,first=!old;S=v;
  const P=S.players||{};
  if(!P[uid]){return leaveLocal('Lobiden çıktın.')}
  if(!P[uid].online&&online&&!P[uid].left) base.child('room/players/'+uid).update({online:true,at:TS()}).catch(()=>{});
  if(S.phase==='lobby'){ensureCard();if(first&&resumed)say('Yeniden bağlandın, kaldığın yerden devam.')}
  resumed=false;
  if(S.phase==='game'){
    if(first||old.phase!=='game'||seedShown!==S.seed){
      epoch++;busy=false;seedShown=S.seed;show();rebuild(drawn().length);
      if(first)say('Yeniden bağlandın, kaldığın yerden devam.');
      else{say(isMod()?'Çorabı tut, salla ve bırak. Ya da düğmeyi kullan.':cardOf(uid)?'Oyun başladı. Çorabı '+nm(S.mod)+' sallıyor.':'Oyun sürüyor, sonraki oyunda kart alırsın.');rootEl.scrollIntoView({block:'start'})}
      if(first&&!cardOf(uid))say('Oyun sürüyor. Bu oyunu izle, sonraki oyunda kart alırsın.');
    }
    if(S.shake&&!(old&&old.shake)&&!isMod())wobble();
  }else if(old&&old.phase==='game'){epoch++;busy=false;shown=0;$('party').hidden=true;say('Aynı lobi, yeni kartlar. Skor devam ediyor.')}
  if(old){
    for(const [u,x] of list(P)){const o=(old.players||{})[u];if(u===uid)continue;
      if(!o)say(x.name+' lobiye katıldı.');else if(o.online&&!x.online)say(x.name+(x.left?' ayrıldı.':' koptu.'+(u===S.mod?' 10 saniye bekleniyor.':'')));else if(!o.online&&x.online)say(x.name+' geri geldi.')}
    if(old.mod!==S.mod&&old.phase===S.phase)say(isMod()?'Artık mod sensin.':'Yeni mod: '+nm(S.mod)+'.');
  }
  list(S.emoji).forEach(([u,x])=>{if(!first&&x.t!==emoT[u]&&(emoT[u]!==undefined||now()-x.t<5000))react(nm(u),x.e);emoT[u]=x.t});
  show();watchMod();pump();
}
/* Mod koparsa 10 saniye sonra bağlı oyunculardan biri rastgele seçilir. Her cihaz aynı kişiyi hesaplar. */
function watchMod(){
  clearTimeout(goneT);if(!S) return;const m=(S.players||{})[S.mod];if(m&&m.online&&!m.left) return;
  const wait=m&&!m.left?Math.max(0,m.at+WAIT+500-now()):300;
  goneT=setTimeout(function pick(){
    if(dead||!S) return;const q=(S.players||{})[S.mod];if(q&&q.online&&!q.left) return;
    const c=list(S.players).filter(([,x])=>x.online&&!x.left).map(x=>x[0]).sort();if(!c.length||!online) return;
    const w=c[Math.floor(seeded((q?q.at:S.seed)%2147483647)()*c.length)];
    if(w===uid)base.child('room/mod').set(uid).catch(()=>{goneT=setTimeout(pick,1500)});else goneT=setTimeout(()=>{if(S&&!((S.players||{})[S.mod]||{}).online)base.child('room/mod').set(c[0]).catch(()=>{})},5000);
  },wait);
}

/* ---- Giriş, çıkış ---- */
async function connect(){
  if(uid) return;
  await load(LIBS[0]);await Promise.all([load(LIBS[1]),load(LIBS[2])]);
  if(!firebase.apps.length)firebase.initializeApp(firebaseConfig);
  const a=firebase.auth();db=firebase.database();
  let u=await new Promise(ok=>{const stop=a.onAuthStateChanged(x=>{setTimeout(()=>stop(),0);ok(x)})});
  if(!u)u=(await a.signInAnonymously()).user;uid=u.uid;
  db.ref('.info/serverTimeOffset').on('value',s=>clock=s.val()||0);
  db.ref('.info/connected').on('value',s=>{
    const was=online;online=!!s.val();if(dead)return;
    if(online&&base){presence();if(!was&&S)say('Bağlantı geri geldi.')}else if(was&&!online&&S)say('Bağlantı koptu, yeniden deneniyor.');
  });
}
function presence(){
  const p=base.child('room/players/'+uid);p.onDisconnect().update({online:false,at:TS()}).catch(()=>{});
  if(S&&S.players&&S.players[uid])p.update({online:true,at:TS()}).catch(()=>{});
}
function attach(){
  const b=base,r=b.child('room'),cb=r.on('value',s=>{if(base===b)onRoom(s.val())},()=>{if(base===b)leaveLocal(S?'Oyun bitti, lobi kapandı.':'')});
  off.push(()=>r.off('value',cb));presence();
}
function leaveLocal(t){
  epoch++;off.forEach(f=>f());off=[];clearTimeout(goneT);if(base&&uid)base.child('room/players/'+uid).onDisconnect().cancel().catch(()=>{});
  base=null;S=null;shown=0;busy=false;seedShown=null;emoT={};claiming=false;shaking=false;auto=false;save(null);if(!dead){$('party').hidden=true;show();say(t||'')}
}
function player(name){return{name,card:0,online:true,at:TS()}}
async function work(btn,errId,f){
  if(entering) return;entering=true;const t=btn.textContent;btn.textContent='Bağlanıyor…';err(errId,'');
  try{await connect();await ready3D();await f()}
  catch(e){console.warn('Tombala:',e&&e.message);if(!$(errId).textContent)err(errId,'Sunucuya bağlanılamadı. İnternetini kontrol edip tekrar dene.');base=null}
  entering=false;if(!dead)btn.textContent=t;
}
const stop=(id,t)=>{err(id,t);throw new Error(t)};
function create(){
  const name=$('nLobby').value.trim(),code=$('nCode').value.trim(),n=$('nMe').value.trim(),id=roomId(name);
  if(!id||!code||!n) return err('nErr','Üç alanı da doldur.');
  work($('fNew').querySelector('button'),'nErr',async()=>{
    base=db.ref('tombala/'+id);room=id;me=n;const seed=1+rnd(2147483646);
    try{await base.update({info:{at:TS()},code,['join/'+uid]:code,room:{name,mod:uid,phase:'lobby',seed,shake:false,players:{[uid]:player(n)}}})}
    catch(e){stop('nErr',/permission/i.test(e.code+e.message)?'Bu lobi adı şu an kullanılıyor, başka bir ad dene.':'Lobi kurulamadı, tekrar dene.')}
    $('nCode').value='';save({room:id,name:n});attach();say('Lobi hazır. Davet linkini ve şifreyi arkadaşlarına gönder.');
  });
}
function join(){
  const id=roomId($('jLobby').value),code=$('jCode').value.trim(),n=$('jMe').value.trim();
  if(!id||!code||!n) return err('jErr','Üç alanı da doldur.');
  work($('fJoin').querySelector('button'),'jErr',async()=>{
    const b=db.ref('tombala/'+id);if(!(await b.child('info').get()).exists())stop('jErr','Bu isimde açık bir lobi yok.');
    try{await b.child('join/'+uid).set(code)}catch(e){stop('jErr','Lobi şifresi hatalı.')}
    const r=(await b.child('room').get()).val()||{},P=r.players||{},low=n.toLocaleLowerCase('tr');
    if(list(P).some(([u,x])=>u!==uid&&!x.left&&x.name.toLocaleLowerCase('tr')===low))stop('jErr','Bu ad lobide kullanılıyor, başka bir ad seç.');
    if(!P[uid]&&list(P).filter(([,x])=>!x.left).length>=35)stop('jErr','Lobi dolu.');
    base=b;room=id;me=n;const mine=list(r.cards).find(([,u])=>u===uid);
    await b.child('room/players/'+uid).set(Object.assign(player(n),{card:mine?+mine[0]:0}));
    $('jCode').value='';save({room:id,name:n});attach();say('Lobiye katıldın.');
  });
}
async function resume(){
  let o;try{o=JSON.parse(localStorage.getItem(SAVE))}catch(e){}
  if(!o||!o.room) return;say('Lobiye yeniden bağlanılıyor…');entering=true;
  try{
    await connect();await ready3D();const b=db.ref('tombala/'+o.room),v=(await b.child('room').get()).val();
    if(dead)return;if(!v||!(v.players||{})[uid]||v.players[uid].left)throw 0;
    base=b;room=o.room;me=o.name;resumed=true;attach();
  }catch(e){if(!dead){save(null);say('Önceki lobi kapanmış. Yeni bir lobi kurabilirsin.')}}
  entering=false;
}
async function ready3D(){if(V)return;try{await load(THREE_URL);V=view3D()}catch(e){V=view2D()}}
function quit(){
  if(!S||!base) return;const b=base,others=list(S.players).some(([u,x])=>u!==uid&&x.online&&!x.left);let u;
  if(isMod()&&!others)u={info:null,code:null,join:null,room:null};
  else if(S.phase==='game')u={['room/players/'+uid+'/online']:false,['room/players/'+uid+'/left']:true,['room/players/'+uid+'/at']:TS()};
  else{u={['room/players/'+uid]:null,['join/'+uid]:null};const c=cardOf(uid);if(c)u['room/cards/'+c]=null}
  leaveLocal('Lobiden çıktın.');b.update(u).catch(e=>console.warn('Tombala:',e.message));
}

$('fNew').onsubmit=e=>{e.preventDefault();audio();create()};
$('fJoin').onsubmit=e=>{e.preventDefault();audio();join()};
$('start').onclick=()=>{
  if(list(S.cards).filter(([,u])=>((S.players||{})[u]||{}).online).length<2) return say('Başlamak için en az iki oyuncu gerekli.');
  base.child('room').update({phase:'game',shake:false}).catch(fail);
};
$('rand').onclick=()=>{const own=Object.fromEntries(list(S.cards)),f=[...Array(35).keys()].map(i=>i+1).filter(i=>!own[i]);if(f.length)claim(f[rnd(f.length)])};
$('draw').onclick=()=>{audio();autoShake()};
$('again').onclick=()=>{
  if(!S||busy) return;const u={phase:'lobby',seed:1+rnd(2147483646),cards:null,drawn:null,shake:false,scores:scores(drawn())};
  list(S.players).forEach(([k,x])=>{if(x.left){u['players/'+k]=null;delete u.scores[k]}});
  base.child('room').update(u).then(()=>base&&base.child('info/at').set(TS())).catch(fail);
};
$('end').onclick=()=>{const b=base;b.update({info:null,code:null,join:null,room:null}).catch(fail)};
$('leave').onclick=quit;
$('link').onclick=async()=>{const u=location.origin+'/?route=tombala&lobi='+encodeURIComponent(S.name);try{await navigator.clipboard.writeText(u);say('Davet linki kopyalandı. Şifreyi ayrıca söyle.')}catch(e){say('Davet linki: '+u)}};
$('snd').textContent='Ses: '+(on?'açık':'kapalı');$('snd').setAttribute('aria-pressed',on);
$('snd').onclick=()=>{on=!on;$('snd').textContent='Ses: '+(on?'açık':'kapalı');$('snd').setAttribute('aria-pressed',on)};

/* Çorabı elle sallama: en az 300 ms, bırakınca taş çıkar, 1500 ms dolunca kendiliğinden çıkar */
const h=$('hold');let ox,oy,lx,ly,lt,moved=0;
const drop=()=>{held=false;V.sock(0,0)};
h.addEventListener('pointerdown',e=>{if(!S||auto||!canPull())return;audio();held=true;moved=0;ox=lx=e.clientX;oy=ly=e.clientY;lt=performance.now();h.setPointerCapture(e.pointerId)});
h.addEventListener('pointermove',e=>{
  if(!held)return;const n=performance.now();if(Math.hypot(e.clientX-lx,e.clientY-ly)<2)return;
  moved+=Math.min(n-lt,50);lt=n;lx=e.clientX;ly=e.clientY;const u=10.4/$('box').clientWidth,x=(lx-ox)*u,y=-(ly-oy)*u,k=Math.min(1,1/(Math.hypot(x,y)||1));V.sock(x*k,y*k);rattle();shake(true);
  if(moved>=1500){drop();shaking=false;pull()}
});
for(const v of ['pointerup','pointercancel'])h.addEventListener(v,()=>{if(!held)return;drop();if(moved>=300){shaking=false;pull()}else{shake(false);say('Biraz daha salla, sonra bırak.')}});
const wake=()=>{if(!document.hidden){watchMod();pump()}};document.addEventListener('visibilitychange',wake);

const inv=new URLSearchParams(location.search).get('lobi');if(inv){$('jLobby').value=inv.slice(0,28);say('Davet edildiğin lobi yazıldı. Şifreyi ve adını gir.')}
show();resume();

return ()=>{ // başka sayfaya geçilince: oyuncu "koptu" sayılır, dönünce kaldığı yerden devam eder
  dead=true;epoch++;clearTimeout(goneT);clearTimeout(partyT);document.removeEventListener('visibilitychange',wake);off.forEach(f=>f());
  if(db){db.ref('.info/connected').off();db.ref('.info/serverTimeOffset').off()}
  if(base&&S){const p=base.child('room/players/'+uid);p.onDisconnect().cancel().catch(()=>{});p.update({online:false,at:TS()}).catch(()=>{})}
  if(V&&V.stop)V.stop();
};
};
})();
