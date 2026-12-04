/**
 * Scène 3D Litha : machine, tasse, pousse dans l'herbe.
 * Three.js r128 est repris sur window.THREE s'il est déjà là,
 * sinon le script CDN est injecté une seule fois.
 * Aucun son : l'audio reste dans sound.js.
 */

const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
let threeLoader = null;

function loadThree() {
  if (typeof window === 'undefined') return Promise.reject(new Error('three-window'));
  if (window.THREE) return Promise.resolve(window.THREE);
  if (threeLoader) return threeLoader;
  threeLoader = new Promise((resolve, reject) => {
    const finish = () => (window.THREE ? resolve(window.THREE) : reject(new Error('three-missing')));
    const fail = () => reject(new Error('three-network'));
    const found = document.querySelector('script[data-litha-three="r128"]');
    if (found) {
      if (window.THREE) finish();
      else {
        found.addEventListener('load', finish, { once: true });
        found.addEventListener('error', fail, { once: true });
      }
      return;
    }
    const script = document.createElement('script');
    script.src = THREE_URL;
    script.async = true;
    script.dataset.lithaThree = 'r128';
    script.addEventListener('load', finish, { once: true });
    script.addEventListener('error', fail, { once: true });
    (document.head || document.documentElement).appendChild(script);
  });
  return threeLoader;
}

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) return false;
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return !!window.WebGLRenderingContext;
  } catch (error) {
    return false;
  }
}

const DRINK_ALIASES = {
  espresso: 'Espresso',
  ristretto: 'Ristretto',
  lungo: 'Lungo',
  'cafe long': 'Lungo',
  long: 'Lungo',
  americano: 'Americano',
  cappuccino: 'Cappuccino',
  'latte macchiato': 'Latte macchiato',
  'flat white': 'Flat white',
  'cafe latte': 'Café latte',
  latte: 'Café latte',
  cortado: 'Cortado',
  moka: 'Moka',
  mocha: 'Moka',
  macchiato: 'Macchiato',
  'chocolat chaud': 'Chocolat chaud',
  chocolat: 'Chocolat chaud',
  'hot chocolate': 'Chocolat chaud'
};

const CANONICAL_DRINKS = [
  'Espresso', 'Ristretto', 'Lungo', 'Americano', 'Cappuccino', 'Latte macchiato',
  'Flat white', 'Café latte', 'Cortado', 'Moka', 'Macchiato', 'Chocolat chaud'
];

function normalizeDrinkKey(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

function resolveDrink(drink) {
  if (drink == null || drink === '') return null;
  const key = normalizeDrinkKey(drink);
  if (DRINK_ALIASES[key]) return DRINK_ALIASES[key];
  return CANONICAL_DRINKS.find((name) => normalizeDrinkKey(name) === key) || null;
}

const LIQUID_COLORS = {
  Espresso: '#3a1a08',
  Ristretto: '#2e1405',
  Lungo: '#4a2410',
  Americano: '#5a2e12',
  Cappuccino: '#c4a574',
  'Latte macchiato': '#f3e8d4',
  'Flat white': '#c29a6c',
  'Café latte': '#c9a478',
  Cortado: '#b08658',
  Moka: '#6e3f1e',
  Macchiato: '#3a1a08',
  'Chocolat chaud': '#4a2616'
};

const FOAM_DRINKS = new Set([
  'Cappuccino', 'Latte macchiato', 'Flat white', 'Café latte', 'Cortado', 'Moka', 'Macchiato'
]);

const MACHINE_CSS = `
.lm{position:relative;width:100%;height:100%;min-height:520px;overflow:hidden;background:#e3ecd9;color:#1f3d2f;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.lm__stage{position:absolute;inset:0}
.lm[data-state="ready"] .lm__stage{touch-action:none}
.lm__canvas{position:absolute;inset:0;z-index:0;width:100%;height:100%;display:block;touch-action:none}
.lm__canvas.is-pending{opacity:0;pointer-events:none}
.lm__canvas[hidden]{display:none!important}
.lm__vig{position:absolute;inset:0;z-index:1;display:none;pointer-events:none;background:radial-gradient(ellipse at center,transparent 55%,rgba(20,45,25,.28) 100%)}
.lm[data-state="ready"] .lm__vig{display:block}
.lm__fallback{position:absolute;inset:0;z-index:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:28px 16px 120px;background:radial-gradient(ellipse at 50% 118%,#5f934c 0%,#7eaf63 34%,#d5e7cc 35%,#e7f2df 100%)}
.lm[data-state="ready"] .lm__fallback{display:none}
.lm__note{margin:0 0 18px;max-width:420px;text-align:center;font:600 14px/1.4 system-ui,sans-serif}
.lm__diorama{position:relative;width:min(560px,100%);height:300px}
.lm__table{position:absolute;left:4%;right:30%;bottom:86px;height:16px;border-radius:6px;background:linear-gradient(#f0d2ad,#c99560 55%,#a56e42);box-shadow:0 10px 18px rgba(70,42,18,.16)}
.lm__leg{position:absolute;top:16px;width:12px;height:70px;border-radius:0 0 3px 3px;background:linear-gradient(#c99560,#7a4e2c)}
.lm__leg--a{left:10px}.lm__leg--b{right:10px}.lm__leg--c{left:34%}.lm__leg--d{right:34%}
.lm__machine{position:absolute;left:8%;bottom:16px;width:62%;height:158px;border-radius:18px 18px 8px 8px;background:linear-gradient(#245c24,#143814 42%,#0e2c0e);box-shadow:inset 0 0 0 2px rgba(255,255,255,.08),0 12px 20px rgba(16,40,16,.18)}
.lm__hopper{position:absolute;top:-20px;left:16px;width:62px;height:28px;display:flex;align-items:flex-end;justify-content:center;gap:4px;padding-bottom:5px;border-radius:16px 16px 5px 5px;background:#2c1b12;box-shadow:inset 0 -9px 0 #4a2a14}
.lm__hopper i{display:block;width:9px;height:11px;border-radius:50%;background:#6b3e22}
.lm__screen{margin:28px 14px 0;height:72px;display:flex;align-items:center;justify-content:center;border-radius:10px;background:#06110b;color:#d6efe0;font:700 16px/1.2 system-ui,sans-serif}
.lm__spout{position:absolute;left:46%;bottom:-10px;width:34px;height:16px;border-radius:0 0 8px 8px;background:linear-gradient(#f4f7f8,#b7c0c4)}
.lm__cupwrap{position:absolute;right:6%;bottom:16px;width:58px;height:70px}
.lm__handle{position:absolute;right:-14px;top:18px;width:16px;height:24px;border:3px solid rgba(255,255,255,.78);border-left:none;border-radius:0 14px 14px 0}
.lm__cup{position:absolute;inset:0 12px 0 0;overflow:hidden;border:3px solid rgba(255,255,255,.8);border-top:none;border-radius:0 0 16px 16px;background:linear-gradient(90deg,rgba(255,255,255,.18),rgba(255,255,255,.5),rgba(255,255,255,.14))}
.lm__liquid{position:absolute;left:0;right:0;bottom:0;height:0;background:#c4a574}
.lm__foam{position:absolute;left:0;right:0;height:12px;border-radius:40%;background:#fffaf0;box-shadow:inset 0 0 0 1px rgba(196,165,116,.35)}
.lm__plant{position:absolute;right:1%;bottom:18px;width:118px;text-align:center}
.lm__leaves{display:block;width:70px;height:34px;margin:0 auto -10px;background:radial-gradient(circle at 18% 70%,#3f8f46 0 16px,transparent 17px),radial-gradient(circle at 82% 72%,#2f6f3a 0 15px,transparent 16px),radial-gradient(circle at 50% 28%,#8ed56a 0 13px,transparent 14px)}
.lm__stem{display:block;width:6px;height:58px;margin:0 auto;border-radius:4px;background:linear-gradient(#7cbc58,#3d6b32)}
.lm__soil{display:block;width:52px;height:16px;margin:-6px auto 0;border-radius:50%;background:#6d4b32}
.lm__hint{display:inline-block;margin-top:8px;padding:4px 8px;border-radius:10px;background:rgba(255,252,246,.94);color:#143814;font:700 11px/1.3 system-ui,sans-serif}
.lm__gauge{position:absolute;right:18px;bottom:108px;z-index:2;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none}
.lm__gauge span{font:600 11px system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase}
.lm__gauge-track{position:relative;width:12px;height:148px;overflow:hidden;border-radius:8px;background:rgba(27,67,27,.16);box-shadow:inset 0 0 0 1px rgba(27,67,27,.2)}
.lm__gauge-track i{position:absolute;left:0;right:0;bottom:0;height:0;border-radius:8px;background:linear-gradient(180deg,#8fd08a,#1b431b)}
.lm__egg{position:absolute;top:18px;right:18px;z-index:4;width:min(280px,calc(100% - 36px));padding:14px 16px 16px;border-radius:16px;background:rgba(255,252,246,.94);box-shadow:0 12px 36px rgba(22,48,22,.22);transform:translateX(120%);opacity:0;transition:transform .55s cubic-bezier(.2,.8,.2,1),opacity .55s;pointer-events:none}
.lm__egg.is-in{transform:none;opacity:1}
.lm__egg[hidden]{display:none}
.lm__kicker{margin:0 0 4px;font:700 11px system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#1b431b}
.lm__egg h2{margin:0 0 6px;color:#1f3d2f;font:700 18px/1.2 system-ui,sans-serif}
.lm__egg p{margin:0;font:400 13px/1.45 system-ui,sans-serif}
.lm__hud{display:none}
.lm__panel{width:min(460px,100%);padding:12px 16px;border-radius:16px;background:rgba(255,255,255,.88);box-shadow:0 8px 30px rgba(31,61,47,.2);backdrop-filter:blur(10px)}
.lm__top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;font-size:13px}
.lm__status{min-width:0}
.lm__pc{white-space:nowrap}
.lm__bar{height:9px;overflow:hidden;border-radius:6px;background:rgba(47,111,82,.18)}
.lm__bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#5ea77f,#2f6f52)}
@media (prefers-reduced-motion:reduce){.lm__egg{transition:none}}
@media (max-width:640px){
  .lm__gauge{right:8px;bottom:96px}
  .lm__gauge-track{height:110px}
  .lm__diorama{height:250px}
  .lm__plant{width:92px}
  .lm__hint{font-size:10px}
}
`;

function ensureStyle() {
  if (document.getElementById('litha-machine-style')) return;
  const style = document.createElement('style');
  style.id = 'litha-machine-style';
  style.textContent = MACHINE_CSS;
  (document.head || document.documentElement).appendChild(style);
}

function buildShell(host) {
  const root = document.createElement('div');
  root.className = 'lm';
  root.dataset.state = 'loading';
  root.dataset.lithaMachine = '';
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'Machine à café Litha');
  root.innerHTML = `
    <div class="lm__stage">
      <canvas class="lm__canvas" aria-hidden="true"></canvas>
      <div class="lm__vig"></div>
      <div class="lm__fallback">
        <p class="lm__note">Chargement de la machine…</p>
        <div class="lm__diorama" aria-hidden="true">
          <div class="lm__plant">
            <span class="lm__leaves"></span>
            <span class="lm__stem"></span>
            <span class="lm__soil"></span>
            <span class="lm__hint">Déposez la tasse ici</span>
          </div>
          <div class="lm__table">
            <span class="lm__leg lm__leg--a"></span>
            <span class="lm__leg lm__leg--b"></span>
            <span class="lm__leg lm__leg--c"></span>
            <span class="lm__leg lm__leg--d"></span>
            <div class="lm__machine">
              <span class="lm__hopper" aria-hidden="true"><i></i><i></i><i></i></span>
              <div class="lm__screen"><span class="lm__drink">Cappuccino</span></div>
              <span class="lm__spout"></span>
            </div>
            <div class="lm__cupwrap">
              <span class="lm__handle"></span>
              <div class="lm__cup"><i class="lm__liquid"></i><i class="lm__foam" hidden></i></div>
            </div>
          </div>
        </div>
      </div>
      <aside class="lm__gauge" aria-label="Croissance de l'arbre">
        <span class="lm__gauge-pc">0 %</span>
        <div class="lm__gauge-track" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Croissance de l'arbre"><i></i></div>
        <span>Arbre</span>
      </aside>
      <aside class="lm__egg" hidden>
        <p class="lm__kicker">Succès</p>
        <h2>La pousse est un arbre</h2>
        <p>Votre café a rendu quelque chose au sol. Litha fait le même geste, plus loin : à la voile, au bois, et dans des emballages qui savent disparaître.</p>
      </aside>
      <div class="lm__hud">
        <div class="lm__panel">
          <div class="lm__top"><span class="lm__status">Chargement de la machine…</span><b class="lm__pc">0 %</b></div>
          <div class="lm__bar"><i></i></div>
        </div>
      </div>
    </div>`;
  host.appendChild(root);

  const canvas = root.querySelector('.lm__canvas');
  const drinkEl = root.querySelector('.lm__drink');
  const liquidEl = root.querySelector('.lm__liquid');
  const foamEl = root.querySelector('.lm__foam');
  const noteEl = root.querySelector('.lm__note');
  const pcEl = root.querySelector('.lm__pc');
  const fillEl = root.querySelector('.lm__bar i');
  const statusEl = root.querySelector('.lm__status');
  canvas.classList.add('is-pending');

  const refs = {
    pc: pcEl,
    fill: fillEl,
    st: statusEl,
    egg: root.querySelector('.lm__egg'),
    treeFill: root.querySelector('.lm__gauge-track i'),
    treePc: root.querySelector('.lm__gauge-pc'),
    treeMeter: root.querySelector('.lm__gauge-track'),
    stage: root.querySelector('.lm__stage')
  };

  function cssVar(name, fallback) {
    const value = getComputedStyle(host).getPropertyValue(name).trim();
    return value || fallback;
  }

  function paintDrink(name) {
    drinkEl.textContent = name;
    const base = LIQUID_COLORS[name] || cssVar('--litha-coffee', '#4a2410');
    const milky = FOAM_DRINKS.has(name);
    const cap = cssVar(milky ? '--litha-foam' : '--litha-crema', milky ? '#fff6ea' : '#c4a574');
    liquidEl.style.background = 'linear-gradient(180deg, ' + cap + ' 0 ' + (milky ? '34%' : '16%') + ', ' + base + ' ' + (milky ? '34%' : '16%') + ')';
    foamEl.style.background = cssVar('--litha-foam', '#fffaf0');
    foamEl.hidden = !milky;
  }

  function paintProgress(percent) {
    const shown = Math.round(percent);
    liquidEl.style.height = percent + '%';
    foamEl.style.bottom = Math.max(0, percent - 8) + '%';
    foamEl.style.opacity = percent > 6 ? '1' : '0';
    pcEl.textContent = shown + ' %';
    fillEl.style.width = percent + '%';
  }

  paintDrink('Cappuccino');
  paintProgress(0);

  return {
    root,
    canvas,
    refs,
    setDrink: paintDrink,
    setProgress: paintProgress,
    fail(message) {
      root.dataset.state = 'fallback';
      noteEl.textContent = message;
      statusEl.textContent = message;
      canvas.hidden = true;
      canvas.classList.remove('is-pending');
    },
    show3d() {
      root.dataset.state = 'ready';
      canvas.hidden = false;
      canvas.classList.remove('is-pending');
    }
  };
}

function mountScene(THREE, canvas, refs){
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.96;
renderer.localClippingEnabled=true;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xd7e6d0,24,64);
let themeKey='',themeAccent='#143814',themeCoffee='',themeCrema='',themeFoam='',themeAcc=0,eraObs=null,motionQuery=null,loopOn=false,reducedMotion=false;
const camera=new THREE.PerspectiveCamera(38,1,.1,150);
const srgb=t=>{t.encoding=THREE.sRGBEncoding;return t};
const TT=3,hx=c=>'#'+c.toString(16).padStart(6,'0'),R_=(a,b)=>a+Math.random()*(b-a);
function cvs(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
function tex(c,rep){const t=srgb(new THREE.CanvasTexture(c));if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep)}t.anisotropy=8;return t}

// ---------- Fond, reflets, lumières ----------
(function(){
  scene.background=tex(cvs(1024,1024,(g)=>{
    const s=g.createLinearGradient(0,0,0,1024);s.addColorStop(0,'#bcdcec');s.addColorStop(.55,'#f1f3e2');s.addColorStop(1,'#e3ecd9');
    g.fillStyle=s;g.fillRect(0,0,1024,1024);g.fillStyle='rgba(255,255,255,.7)';
    [[200,160,90],[330,180,60],[720,120,80],[820,140,55]].forEach(([x,y,r])=>{g.beginPath();g.arc(x,y,r,0,7);g.fill()});
    [['#b9d8b0',560,60,.006],['#8fc08a',640,50,.009],['#5f9a6c',720,40,.012]].forEach(([col,b,a,f],i)=>{
      g.fillStyle=col;g.beginPath();g.moveTo(0,1024);for(let x=0;x<=1024;x+=8)g.lineTo(x,b+Math.sin(x*f+i*2)*a+Math.sin(x*f*2.3)*a*.3);g.lineTo(1024,1024);g.fill()})}));
  const e=new THREE.Scene();
  e.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,map:tex(cvs(4,256,(g)=>{
    const q=g.createLinearGradient(0,0,0,256);q.addColorStop(0,'#9cc4dc');q.addColorStop(.5,'#fff');q.addColorStop(.52,'#8fb27e');q.addColorStop(1,'#5c7f4f');g.fillStyle=q;g.fillRect(0,0,4,256)}))})));
  [[10,12,8,10,6],[-12,9,-6,8,6],[0,22,0,14,14],[-8,6,12,6,4],[12,5,-10,4,10]].forEach(([x,y,z,w,h])=>{
    const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));p.position.set(x,y,z);p.lookAt(0,0,0);e.add(p)});
  scene.environment=new THREE.PMREMGenerator(renderer).fromScene(e,.03).texture;
})();
const sun=new THREE.DirectionalLight(0xfff1dc,.85);
sun.position.set(7,16,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.radius=3;
Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:1,far:45});scene.add(sun);
const hemi=new THREE.HemisphereLight(0xc9e4f6,0x3f6234,.14);scene.add(hemi);
const ambient=new THREE.AmbientLight(0xfff6ea,.03);scene.add(ambient);
const warm=new THREE.PointLight(0xffe2b8,.55,6);warm.position.set(0,TT+1.7,.9);scene.add(warm);

// ---------- Matériaux ----------
const PB=(c,r,m,o={})=>new THREE.MeshPhysicalMaterial(Object.assign({color:c,roughness:r,metalness:m},o));
const paint=PB(0x143814,.46,.02,{clearcoat:.22,clearcoatRoughness:.3,envMapIntensity:.28});
const chrome=PB(0xffffff,.1,1), black=PB(0x101315,.15,.3,{clearcoat:1}), whiteG=PB(0xf6f3ea,.25,0,{clearcoat:.6});
const streak=new THREE.CanvasTexture(cvs(256,256,(g)=>{g.fillStyle='#999';g.fillRect(0,0,256,256);for(let i=0;i<500;i++){const v=R_(90,200)|0;g.fillStyle='rgba('+v+','+v+','+v+',.5)';g.fillRect(0,R_(0,256),256,R_(.5,2))}}));
streak.wrapS=streak.wrapT=THREE.RepeatWrapping;
const steel=PB(0xc9cdca,.6,1,{roughnessMap:streak,bumpMap:streak,bumpScale:.15});
const woodTex=tex(cvs(512,512,(g)=>{
  const base=g.createLinearGradient(0,0,0,512);base.addColorStop(0,'#c99a6c');base.addColorStop(.5,'#a56e42');base.addColorStop(1,'#d2a878');
  g.fillStyle=base;g.fillRect(0,0,512,512);
  for(let y=0;y<512;y+=2){const n=Math.sin(y*.07)+Math.sin(y*.019)*1.3;g.fillStyle='rgba(78,42,16,'+(0.035+((n+2.4)/5)*.09)+')';g.fillRect(0,y,512,1)}
  for(let i=0;i<240;i++){g.fillStyle='rgba('+(45+Math.random()*55|0)+',30,12,'+R_(.025,.09)+')';g.fillRect(0,R_(0,512),512,R_(.4,2))}
  for(let k=0;k<6;k++){const x=R_(30,480),y=R_(30,480),r=R_(7,16),ring=g.createRadialGradient(x,y,1,x,y,r);
    ring.addColorStop(0,'rgba(92,48,22,.4)');ring.addColorStop(.65,'rgba(70,36,16,.12)');ring.addColorStop(1,'rgba(70,36,16,0)');
    g.fillStyle=ring;g.beginPath();g.arc(x,y,r,0,7);g.fill()}}),1);
const woodM=PB(0xffffff,.5,0,{map:woodTex,bumpMap:woodTex,bumpScale:.4,clearcoat:.25}), deckM=PB(0xd9c3a3,.8,0,{map:woodTex,bumpMap:woodTex,bumpScale:.5});
const grassT=tex(cvs(512,512,(g)=>{
  const base=g.createLinearGradient(0,0,512,512);base.addColorStop(0,'#6b9f56');base.addColorStop(.55,'#7eaf63');base.addColorStop(1,'#5b8d49');
  g.fillStyle=base;g.fillRect(0,0,512,512);
  for(let i=0;i<280;i++){g.fillStyle='rgba('+(R_(80,120)|0)+','+(R_(75,100)|0)+','+(R_(40,65)|0)+','+R_(.05,.14)+')';g.beginPath();g.ellipse(R_(0,512),R_(0,512),R_(10,34),R_(6,16),R_(0,3),0,7);g.fill()}
  for(let i=0;i<11000;i++){const x=R_(0,512),y=R_(0,512),h=R_(5,14);g.strokeStyle='rgba('+(R_(35,90)|0)+','+(R_(105,175)|0)+','+(R_(35,75)|0)+','+R_(.28,.75)+')';g.lineWidth=R_(.5,1.3);g.beginPath();g.moveTo(x,y);g.lineTo(x+R_(-5,5),y-h);g.stroke()}
}),22);
function rbox(w,h,d,r=.1,b=.03){
  const s=new THREE.Shape(),x=-(w-2*b)/2,y=-(h-2*b)/2,W=w-2*b,H=h-2*b,R=Math.max(.001,r-b);
  s.moveTo(x+R,y);s.lineTo(x+W-R,y);s.quadraticCurveTo(x+W,y,x+W,y+R);s.lineTo(x+W,y+H-R);s.quadraticCurveTo(x+W,y+H,x+W-R,y+H);
  s.lineTo(x+R,y+H);s.quadraticCurveTo(x,y+H,x,y+H-R);s.lineTo(x,y+R);s.quadraticCurveTo(x,y,x+R,y);
  const g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:10});g.center();return g}
const machine=new THREE.Group();machine.position.y=TT;scene.add(machine);
function add(geo,mat,x,y,z,parent=machine){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m}
const cyl=(r1,r2,h,s=32)=>new THREE.CylinderGeometry(r1,r2,h,s);
function blob(sx,sz,op){const m=new THREE.Mesh(new THREE.PlaneGeometry(sx,sz),new THREE.MeshBasicMaterial({map:tex(cvs(64,64,(g)=>{const q=g.createRadialGradient(32,32,4,32,32,32);q.addColorStop(0,'rgba(0,0,0,1)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,64,64)}),0),transparent:true,opacity:op,depthWrite:false,toneMapped:false}));
  m.rotation.x=-Math.PI/2;scene.add(m);return m}

// ---------- Décor ----------
const ground=new THREE.Mesh(new THREE.CircleGeometry(90,64),PB(0xffffff,1,0,{map:grassT,bumpMap:grassT,bumpScale:.6}));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
add(rbox(7,.22,3.7,.08,.03),woodM,0,TT-.11,0,scene);
const legH=TT-.22;
[[-2.95,-1.4],[2.95,-1.4],[-2.95,1.4],[2.95,1.4]].forEach(([x,z])=>add(rbox(.28,legH,.28,.04,.02),woodM,x,legH/2,z,scene));
add(rbox(5.8,.14,.16,.03,.02),woodM,0,TT-.5,-1.4,scene);add(rbox(5.8,.14,.16,.03,.02),woodM,0,TT-.5,1.4,scene);
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const barkTex=tex(cvs(128,256,(g)=>{
  g.fillStyle='#6a4a32';g.fillRect(0,0,128,256);
  for(let i=0;i<70;i++){g.strokeStyle='rgba(42,24,12,'+R_(.18,.45)+')';g.lineWidth=R_(1,2.6);g.beginPath();g.moveTo(R_(0,128),0);g.bezierCurveTo(R_(0,128),70,R_(0,128),150,R_(0,128),256);g.stroke()}
  for(let i=0;i<40;i++){g.fillStyle='rgba(30,16,8,'+R_(.08,.2)+')';g.fillRect(R_(0,128),R_(0,256),R_(2,5),R_(8,30))}
}),1);
const barkMat=PB(0xffffff,.9,0,{map:barkTex,bumpMap:barkTex,bumpScale:.45});
const leafFar=PB(0x2f6238,.88,0),leafFar2=PB(0x3d7344,.84,0),pineMat=PB(0x234f32,.86,0);
const leafBase=[leafFar.color.clone(),leafFar2.color.clone(),pineMat.color.clone()];
const trunkGeo=new THREE.CylinderGeometry(.18,.28,1.4,10),crownGeo=new THREE.SphereGeometry(1,14,10),pineGeo=new THREE.ConeGeometry(1.05,1.25,12);
for(let i=0;i<26;i++){
  const a=rnd()*6.283,d=16+rnd()*18,s=1.6+rnd()*2.1,x=Math.cos(a)*d,z=Math.sin(a)*d,pine=rnd()<.28;
  const trunk=new THREE.Mesh(trunkGeo,barkMat);trunk.scale.set(s,s,s);trunk.position.set(x,.7*s,z);trunk.castShadow=trunk.receiveShadow=true;scene.add(trunk);
  if(pine){for(let k=0;k<3;k++){const c=new THREE.Mesh(pineGeo,pineMat);c.scale.setScalar(s*(1.2-k*.24));c.position.set(x,(1.45+k*.72)*s,z);c.castShadow=true;scene.add(c)}}
  else{[[0,2.05,0,1.15],[.5,2.4,.28,.82],[-.48,2.32,-.3,.9],[.12,2.72,-.15,.62]].forEach(([dx,dy,dz,k])=>{
    const c=new THREE.Mesh(crownGeo,rnd()<.5?leafFar:leafFar2);c.scale.set(k*s,k*s*.82,k*s);c.position.set(x+dx*s,dy*s,z+dz*s);c.castShadow=true;scene.add(c)})}}
const bushGeo=new THREE.SphereGeometry(.55,12,8);
for(let i=0;i<14;i++){const a=rnd()*6.283,d=8+rnd()*9,s=.5+rnd()*.65,m=new THREE.Mesh(bushGeo,rnd()<.5?leafFar:leafFar2);
  m.scale.set(s*1.35,s*.7,s*1.15);m.position.set(Math.cos(a)*d,s*.4,Math.sin(a)*d);m.castShadow=m.receiveShadow=true;scene.add(m)}

(function(){
  const N=1800,im=new THREE.InstancedMesh(new THREE.ConeGeometry(.06,.5,4),new THREE.MeshStandardMaterial({roughness:.9}),N),o=new THREE.Object3D(),c=new THREE.Color();
  const fl=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.09,0),new THREE.MeshStandardMaterial({roughness:.6}),140),pal=[0xffffff,0xffe066,0xff9eb5,0xc9a7ff];
  const spot=()=>{let x,z,n=0;do{x=R_(-24,24);z=R_(-24,24);n++}while(n<12&&((Math.abs(x)<3.7&&Math.abs(z)<2.05)||Math.hypot(x-3.85,z-.9)<1.25));return[x,z]};
  for(let i=0;i<N;i++){const[x,z]=spot();o.position.set(x,.25,z);o.rotation.set(R_(-.3,.3),R_(0,6.28),R_(-.3,.3));o.scale.setScalar(R_(.6,1.7));o.updateMatrix();im.setMatrixAt(i,o.matrix);c.setHSL(.26+R_(-.03,.05),.5,R_(.3,.5));im.setColorAt(i,c)}
  for(let i=0;i<140;i++){const[x,z]=spot();o.position.set(x,.5,z);o.rotation.set(0,0,0);o.scale.setScalar(R_(.8,1.4));o.updateMatrix();fl.setMatrixAt(i,o.matrix);c.set(pal[i%4]);fl.setColorAt(i,c)}
  scene.add(im,fl);
  blob(4.2,2.8,.45).position.set(0,TT+.006,-.15);
})();
// ---------- Logo (fichier fourni, blanc sur transparent) ----------
let logoC=null;
const logoMat=new THREE.MeshStandardMaterial({transparent:true,roughness:.45,color:0xffffff,polygonOffset:true,polygonOffsetFactor:-2});
const img=new Image();
img.onload=()=>{logoC=cvs(447,447,(g)=>{g.drawImage(img,0,0);const d=g.getImageData(0,0,447,447),p=d.data;
  for(let i=0;i<p.length;i+=4){const a=Math.max(0,Math.min(1,(p[i]-53)/202));p[i]=p[i+1]=p[i+2]=255;p[i+3]=a*255|0}g.putImageData(d,0,0)});
  logoMat.map=tex(logoC);logoMat.needsUpdate=true;drawScreen()};
img.src='data:image/png;base64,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';

// ---------- Machine ----------
add(rbox(3.6,2.15,1.3,.2),paint,0,1.075,-.75);
add(rbox(3.6,2.5,2.4,.32),paint,0,3.35,-.2);
add(rbox(3.66,.06,2.46,.1,.02),chrome,0,2.1,-.2);
add(rbox(3.3,.03,.04,.01,.005),new THREE.MeshBasicMaterial({color:0xfff0d0}),0,2.06,1.0);
add(rbox(3.4,.3,1.6,.08),steel,0,.17,.6);
add(rbox(3.2,.04,1.4,.04,.01),black,0,.34,.6);
for(let i=-7;i<=7;i++)add(rbox(.08,.05,1.3,.015,.005),steel,i*.21,.37,.6);
add(rbox(.9,.22,.6,.1),chrome,0,2.0,.5);
[-.14,.14].forEach(x=>add(cyl(.045,.035,.1,16),chrome,x,1.86,.5));
for(let i=-3;i<=3;i++)add(rbox(.9,.02,.05,.01,.005),black,1.0,4.61,-.2+i*.18);   // grille d'aération
add(cyl(.62,.66,.55,40),PB(0x1c2420,.1,0,{transparent:true,opacity:.5}),-.9,4.87,-.6);
const beans=add(cyl(.57,.57,.32,32),PB(0x4a2a14,.7,0),-.9,4.76,-.6);
add(cyl(.66,.66,.1,40),black,-.9,5.17,-.6);
add(rbox(2.4,2.6,.5,.1),new THREE.MeshPhysicalMaterial({color:0xcfe9f2,transparent:true,opacity:.28,roughness:.05}),0,1.4,-1.8);
add(rbox(2.2,1.7,.4,.06),new THREE.MeshPhysicalMaterial({color:0x6bb8dd,transparent:true,opacity:.45,roughness:.05}),0,.95,-1.8);
add(rbox(2.95,1.72,.08,.14,.02),black,0,3.58,1.02);
const SW=1024,SH=576,sc=cvs(SW,SH,()=>{});const scTex=tex(sc);
const screen=new THREE.Mesh(new THREE.PlaneGeometry(2.85,2.85*SH/SW),new THREE.MeshBasicMaterial({map:scTex,toneMapped:false}));
screen.position.set(0,3.58,1.07);machine.add(screen);
const decal=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1.1),logoMat);decal.position.set(-1.2,1.25,-.085);machine.add(decal);
add(rbox(.8,.03,.02,.01,.005),chrome,1.2,2.25,1.0);
[-1,1].forEach(x=>add(rbox(.04,2.2,.04,.01,.004),chrome,x*1.8,3.35,.95));
add(cyl(.04,.04,.02,16),new THREE.MeshBasicMaterial({color:0x5dffa0}),1.4,2.36,1.02).rotation.x=Math.PI/2;
add(rbox(.12,.05,.06,.02,.01),PB(0xd23b2e,.4,0),1.35,.42,1.25);
[-1.5,1.5].forEach(x=>add(cyl(.12,.12,.06,16),black,x,.03,-.2));
const glow=new THREE.PointLight(0xc8e6cf,.16,4.5);glow.position.set(0,TT+3.3,1.8);scene.add(glow);

// ---------- Boissons ----------
const D=(n,v,b,top)=>({n,v,b,top});
const DRINKS=[
 D('Espresso',.36,[[0x3a1a08,1]],'crema'), D('Ristretto',.26,[[0x2e1405,1]],'crema'),
 D('Lungo',.5,[[0x4a2410,1]],'cremaThin'), D('Americano',.78,[[0x5a2e12,1]],'cremaThin'),
 D('Cappuccino',.88,[[0xb98a5a,1]],'art'),
 D('Latte macchiato',.92,[[0xf3e8d4,.45],[0x7b4a22,.2],[0xf8f1e5,.35]],'foam'),
 D('Flat white',.72,[[0xc29a6c,1]],'art'), D('Café latte',.92,[[0xc9a478,1]],'art'),
 D('Cortado',.5,[[0xb08658,1]],'foam'),
 D('Moka',.9,[[0x4b2a18,.3],[0x6e3f1e,.25],[0xdcbd92,.17],[0xfffaf0,.28]],'cream'),
 D('Macchiato',.4,[[0x3a1a08,1]],'dot'), D('Chocolat chaud',.86,[[0x4a2616,1]],'choc')];
let sel=4;
function topTex(k){return tex(cvs(256,256,(g,w,h)=>{
  const rad=(a,b,c)=>{const q=g.createRadialGradient(128,128,0,128,128,128);q.addColorStop(0,a);q.addColorStop(.7,b);q.addColorStop(1,c);g.fillStyle=q;g.fillRect(0,0,w,h)};
  const dots=(col,n,r0,r1,a0,a1)=>{for(let i=0;i<n;i++){g.fillStyle='rgba('+col+','+R_(a0,a1)+')';g.beginPath();g.arc(R_(10,246),R_(10,246),R_(r0,r1),0,7);g.fill()}};
  if(k==='crema'||k==='dot'){rad('#a8672c','#8a4f22','#4a230c');dots('215,150,80',900,1,5,.05,.22);dots('40,15,5',500,1,4,.05,.2);
    if(k==='dot'){const q=g.createRadialGradient(128,128,0,128,128,46);q.addColorStop(0,'rgba(250,244,230,1)');q.addColorStop(.65,'rgba(250,244,230,.95)');q.addColorStop(1,'rgba(250,244,230,0)');g.fillStyle=q;g.fillRect(0,0,w,h)}}
  else if(k==='cremaThin'){rad('#7a4a22','#5a2e12','#3a1a08');dots('190,130,75',700,1,4,.05,.18)}
  else if(k==='foam'){rad('#fbf6ec','#f1e7d3','#cdb998');dots('255,255,255',600,1,4,.2,.5);dots('170,145,110',500,1,3,.05,.15)}
  else if(k==='art'){rad('#c8996a','#a97a4a','#6a4220');try{g.filter='blur(2px)'}catch(e){}
    g.fillStyle='rgba(250,242,228,.93)';for(let i=0;i<7;i++){g.beginPath();g.ellipse(128,64+i*20,72-i*8,13,0,0,7);g.fill()}
    g.fillRect(124,50,8,140);g.filter='none';dots('255,235,200',300,1,3,.05,.2)}
  else if(k==='cream'){rad('#fffaf0','#f6eedc','#e0d2b8');g.strokeStyle='rgba(205,185,150,.55)';g.lineWidth=4;g.beginPath();
    for(let i=0;i<160;i++){const a=i*.33,r=i*.78;g.lineTo(128+Math.cos(a)*r,128+Math.sin(a)*r)}g.stroke();
    g.strokeStyle='#4b2a18';g.lineWidth=3;for(let j=0;j<4;j++){g.beginPath();for(let x=30;x<226;x+=6)g.lineTo(x,70+j*38+Math.sin(x*.12+j)*8);g.stroke()}}
  else{rad('#5a3220','#46261a','#2b150c');dots('200,150,110',500,1,4,.1,.3);dots('20,8,3',300,1,3,.1,.3)}}))}
const topProps={crema:.3,cremaThin:.35,dot:.3,foam:.9,art:.55,cream:.8,choc:.6};
const cache={body:{},top:{}};
function bandTex(i){if(cache.body[i])return cache.body[i];const d=DRINKS[i],fin=d.v*.72/.76,b=d.b;
  return cache.body[i]=tex(cvs(4,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h),cl=t=>Math.min(1,Math.max(0,t));
    gr.addColorStop(0,hx(b[b.length-1][0]));let cum=0;const ed=[];b.forEach(([c,f])=>{ed.push([c,cum*fin,(cum+f)*fin]);cum+=f});
    ed.reverse().forEach(([c,a,z])=>{gr.addColorStop(cl(1-z+.012),hx(c));gr.addColorStop(cl(1-a-.012),hx(c))});
    gr.addColorStop(1,hx(b[0][0]));g.fillStyle=gr;g.fillRect(0,0,w,h)}))}
function applyDrink(){const d=DRINKS[sel];bodyMat.map=bandTex(sel);bodyMat.needsUpdate=true;
  surfMat.map=cache.top[d.top]||(cache.top[d.top]=topTex(d.top));surfMat.roughness=topProps[d.top];surfMat.needsUpdate=true;tintDrinkMaterials()}

// ---------- Tasse en verre + liquide ----------
const cup=new THREE.Group();scene.add(cup);
const pivot=new THREE.Group();pivot.position.set(0,.9,.5);cup.add(pivot);       // pivot au bord de la tasse
const bodyG=new THREE.Group();bodyG.position.set(0,-.9,-.5);pivot.add(bodyG);
const pts=[[0,0],[.34,0],[.42,.03],[.5,.9],[.46,.9],[.37,.14],[0,.14]].map(p=>new THREE.Vector2(p[0],p[1]));
const glassM=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:0,metalness:0,transparent:true,opacity:.16,clearcoat:1,clearcoatRoughness:0,envMapIntensity:2.6,side:THREE.DoubleSide,depthWrite:false});
const cupMesh=new THREE.Mesh(new THREE.LatheGeometry(pts,64),glassM);cupMesh.renderOrder=3;bodyG.add(cupMesh);
const grab=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,1.15,12),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));grab.position.y=.55;bodyG.add(grab);
const handle=new THREE.Mesh(new THREE.TorusGeometry(.2,.04,12,32),glassM);handle.position.set(.54,.52,0);handle.renderOrder=3;bodyG.add(handle);
const hl=new THREE.Mesh(new THREE.CylinderGeometry(.506,.426,.84,32,1,true,-1.5,.3),new THREE.MeshBasicMaterial({map:tex(cvs(32,256,(g)=>{const q=g.createLinearGradient(0,0,32,0);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.5,'rgba(255,255,255,.8)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,32,256)}),0),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
hl.position.y=.46;hl.renderOrder=4;bodyG.add(hl);
const rimL=new THREE.Mesh(new THREE.TorusGeometry(.48,.011,8,64),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,toneMapped:false}));
rimL.rotation.x=Math.PI/2;rimL.position.y=.9;bodyG.add(rimL);
function faceCanvas(k){return tex(cvs(256,350,(g)=>{
  g.lineCap='round';g.lineJoin='round';g.strokeStyle='#2a2320';g.fillStyle='#2a2320';g.lineWidth=9;
  const eye=(x,y,r)=>{g.beginPath();g.ellipse(x,y,r,r*1.2,0,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x+r*.35,y-r*.45,r*.38,0,7);g.fill();if(k===2){g.beginPath();g.arc(x-r*.35,y+r*.5,r*.2,0,7);g.fill()}g.fillStyle='#2a2320'};
  if(k===0){eye(88,140,13);eye(168,140,13);g.lineWidth=7;
    g.beginPath();g.moveTo(62,112);g.lineTo(106,98);g.moveTo(194,112);g.lineTo(150,98);g.stroke();
    g.lineWidth=9;g.beginPath();g.arc(128,232,36,1.2*Math.PI,1.8*Math.PI);g.stroke();
    g.fillStyle='#6ec1ff';g.beginPath();g.moveTo(176,168);g.quadraticCurveTo(188,190,176,200);g.quadraticCurveTo(164,190,176,168);g.fill()}
  else if(k===1){eye(88,140,13);eye(168,140,13);g.beginPath();g.arc(128,172,42,.15*Math.PI,.85*Math.PI);g.stroke()}
  else{eye(88,140,17);eye(168,140,17);
    g.fillStyle='rgba(255,80,105,.6)';[[58,178],[198,178]].forEach(([x,y])=>{g.beginPath();g.ellipse(x,y,26,15,0,0,7);g.fill()});
    g.strokeStyle='rgba(255,60,90,.7)';g.lineWidth=3;[[48,172],[60,172],[72,172]].forEach(([x,y])=>{g.beginPath();g.moveTo(x,y+6);g.lineTo(x+7,y-6);g.stroke()});
    g.strokeStyle='#2a2320';g.fillStyle='#7a1f2b';g.lineWidth=7;g.beginPath();g.arc(128,176,30,0,Math.PI);g.closePath();g.fill();g.stroke();
    g.fillStyle='#ff8a9b';g.beginPath();g.ellipse(128,198,15,9,0,0,Math.PI);g.fill()}}))}
const faces=[0,1,2].map(faceCanvas),faceMat=new THREE.MeshBasicMaterial({map:faces[0],transparent:true,depthWrite:false,toneMapped:false});let faceI=0;
const face=new THREE.Mesh(new THREE.CylinderGeometry(.503,.424,.87,40,1,true,-.62,1.24),faceMat);face.position.y=.465;face.renderOrder=4;bodyG.add(face);
const BASE=.14,FULL=.76,Rin=y=>.37+(y-BASE)*.1184-.012,A0=Rin(BASE),B0=.1184;
const Vf=t=>A0*A0*t+A0*B0*t*t+B0*B0*t*t*t/3,VFULL=Vf(FULL),maxE=()=>DRINKS[sel].v*.72;
const wPlane=new THREE.Plane(new THREE.Vector3(0,-1,0),0);
const bodyMat=PB(0xffffff,.12,0,{clearcoat:.8,side:THREE.DoubleSide,clippingPlanes:[wPlane],clipShadows:true});
const liqMesh=new THREE.Mesh(new THREE.CylinderGeometry(Rin(BASE+FULL),Rin(BASE),FULL,48),bodyMat);
liqMesh.position.y=BASE+FULL/2;liqMesh.renderOrder=1;liqMesh.visible=false;bodyG.add(liqMesh);
const NA=48,sp=new Float32Array((NA+1)*3),su=new Float32Array((NA+1)*2),nm=new Float32Array((NA+1)*3);
for(let i=0;i<=NA;i++)nm[i*3+1]=1;
const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));sg.setAttribute('uv',new THREE.BufferAttribute(su,2));sg.setAttribute('normal',new THREE.BufferAttribute(nm,3));
const ix=[];for(let i=0;i<NA;i++)ix.push(0,1+i,1+(i+1)%NA);sg.setIndex(ix);
const surfMat=PB(0xffffff,.4,0,{side:THREE.DoubleSide});const surf=new THREE.Mesh(sg,surfMat);surf.frustumCulled=false;surf.visible=false;surf.renderOrder=2;scene.add(surf);
// échantillons du volume intérieur (pour trouver le niveau horizontal quand la tasse penche)
const NP=2400,PX=new Float32Array(NP),PY=new Float32Array(NP),PZ=new Float32Array(NP),PW=new Float32Array(NP),YS=new Float32Array(NP);let WS=0;
const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
for(let i=0;i<NP;i++){const y=BASE+FULL*hal(i+1,2),r=Rin(y)*Math.sqrt(hal(i+1,3)),a=6.2832*hal(i+1,5);PX[i]=r*Math.cos(a);PY[i]=y;PZ[i]=r*Math.sin(a);PW[i]=Rin(y)**2;WS+=PW[i]}
let liq=0,surfH=0,spilled=0;const surfC=new THREE.Vector3(),rimPt=new THREE.Vector3();
function updateLiquid(){
  spilled=0;
  if(liq<=1e-4){liq=Math.max(0,liq);liqMesh.visible=surf.visible=false;return}
  cup.updateMatrixWorld(true);const m=bodyG.matrixWorld.elements;let lo=1e9,hi=-1e9;
  for(let i=0;i<NP;i++){const y=m[1]*PX[i]+m[5]*PY[i]+m[9]*PZ[i]+m[13];YS[i]=y;if(y<lo)lo=y;if(y>hi)hi=y}
  const frac=h=>{let s=0;for(let i=0;i<NP;i++)if(YS[i]<=h)s+=PW[i];return s/WS};
  let rm=1e9;const yT=BASE+FULL;
  for(let k=0;k<32;k++){const an=k*.19635,x=.46*Math.cos(an),z=.46*Math.sin(an),wy=m[1]*x+m[5]*yT+m[9]*z+m[13];
    if(wy<rm){rm=wy;rimPt.set(m[0]*x+m[4]*yT+m[8]*z+m[12],wy,m[2]*x+m[6]*yT+m[10]*z+m[14])}}
  let aa=lo,bb=hi;const F=Vf(liq)/VFULL;
  for(let i=0;i<22;i++){const mid=(aa+bb)/2;if(frac(mid)<F)aa=mid;else bb=mid}
  let h=(aa+bb)/2;
  if(h>rm-.004){h=rm-.004;const F2=frac(h);let e0=0,e1=liq;
    for(let i=0;i<20;i++){const mid=(e0+e1)/2;if(Vf(mid)/VFULL<F2)e0=mid;else e1=mid}
    spilled=liq-e0;liq=e0;if(liq<=1e-4){liqMesh.visible=surf.visible=false;return}}
  surfH=h;wPlane.constant=h;liqMesh.visible=surf.visible=true;
  const R1=Rin(yT),P=[];let cx=0,cy=0,cz=0;
  for(let k=0;k<NA;k++){const ph=k/NA*6.2832,c=Math.cos(ph),s=Math.sin(ph);
    const y0=m[1]*A0*c+m[5]*BASE+m[9]*A0*s+m[13],y1=m[1]*R1*c+m[5]*yT+m[9]*R1*s+m[13];
    let t=(h-y0)/(y1-y0);t=isFinite(t)?Math.max(0,Math.min(1,t)):0;
    const y=BASE+t*FULL,R=A0+(R1-A0)*t,x=R*c,z=R*s;
    const p=[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13]+.001,m[2]*x+m[6]*y+m[10]*z+m[14]];P.push(p);cx+=p[0];cy+=p[1];cz+=p[2]}
  cx/=NA;cy/=NA;cz/=NA;surfC.set(cx,cy,cz);let rmx=.01;
  P.forEach(p=>{rmx=Math.max(rmx,Math.hypot(p[0]-cx,p[2]-cz))});
  sp[0]=cx;sp[1]=cy;sp[2]=cz;su[0]=su[1]=.5;
  P.forEach((p,i)=>{sp[3+i*3]=p[0];sp[4+i*3]=p[1];sp[5+i*3]=p[2];su[2+i*2]=(p[0]-cx)/(2*rmx)+.5;su[3+i*2]=(p[2]-cz)/(2*rmx)+.5});
  sg.attributes.position.needsUpdate=true;sg.attributes.uv.needsUpdate=true}

// ---------- Flux, vapeur, pousse ----------
const streamMat=PB(0x3a1c0a,.1,0,{clearcoat:1});
const stream=new THREE.Mesh(new THREE.CylinderGeometry(.028,.018,1,12),streamMat);stream.visible=false;scene.add(stream);
const pourS=new THREE.Mesh(new THREE.CylinderGeometry(.05,.015,1,14),streamMat);pourS.visible=false;scene.add(pourS);
const PLANT={x:3.85,z:.9};
const sprout=new THREE.Group();sprout.position.set(PLANT.x,.03,PLANT.z);scene.add(sprout);
const soilTex=tex(cvs(256,256,(g)=>{
  g.fillStyle='#6d4b32';g.fillRect(0,0,256,256);
  for(let i=0;i<2200;i++){const v=R_(35,120)|0;g.fillStyle='rgba('+v+','+(v*.62|0)+','+(v*.32|0)+','+R_(.12,.5)+')';g.fillRect(R_(0,256),R_(0,256),R_(1,4),R_(1,3))}
}),2);
const soilMat=PB(0xffffff,.96,0,{map:soilTex,bumpMap:soilTex,bumpScale:.8});
const soil=new THREE.Mesh(new THREE.SphereGeometry(.36,28,14,0,Math.PI*2,0,Math.PI/2),soilMat);
soil.scale.set(1.05,.26,1.05);soil.position.y=.008;soil.castShadow=soil.receiveShadow=true;sprout.add(soil);
const moss=new THREE.Mesh(new THREE.CircleGeometry(.48,24),PB(0x3e7a3a,.9,0));
moss.rotation.x=-Math.PI/2;moss.position.y=.02;moss.receiveShadow=true;sprout.add(moss);
const stemMat=PB(0x4c7a38,.72,0);
const stem=new THREE.Mesh(new THREE.CylinderGeometry(.02,.034,1,10),stemMat);stem.castShadow=true;sprout.add(stem);
const bud=new THREE.Mesh(new THREE.SphereGeometry(.04,12,10),PB(0x7cbc58,.48,0));bud.castShadow=true;sprout.add(bud);
const branchGeo=new THREE.CylinderGeometry(.01,.018,1,7);
const branches=[0.4,2.4,4.3].map(a=>{const b=new THREE.Mesh(branchGeo,stemMat);b.castShadow=true;b.userData={a};b.visible=false;sprout.add(b);return b});
const leafMat=new THREE.MeshStandardMaterial({map:tex(cvs(160,220,(g,w,h)=>{
  g.translate(w/2,h/2);g.beginPath();g.moveTo(0,-h*.44);g.bezierCurveTo(w*.46,-h*.2,w*.4,h*.2,0,h*.46);g.bezierCurveTo(-w*.4,h*.2,-w*.46,-h*.2,0,-h*.44);g.closePath();
  const grd=g.createLinearGradient(-8,-h*.4,12,h*.45);grd.addColorStop(0,'#8ed56a');grd.addColorStop(.42,'#3f8f46');grd.addColorStop(1,'#1e5a30');
  g.fillStyle=grd;g.fill();g.strokeStyle='rgba(12,48,22,.72)';g.lineWidth=2.4;g.beginPath();g.moveTo(0,-h*.3);g.lineTo(0,h*.32);g.stroke();
  for(let i=-4;i<=4;i++){if(!i)continue;g.beginPath();g.moveTo(0,i*h*.055);g.quadraticCurveTo(i*7,i*h*.05-4,i*16,i*h*.04-16);g.stroke()}
  g.fillStyle='rgba(255,255,255,.16)';g.beginPath();g.ellipse(-12,-24,16,30,-.5,0,7);g.fill();
})),roughness:.55,metalness:0,side:THREE.DoubleSide,transparent:true,alphaTest:.28});
const leaves=[{h:.42,a:.25,s:.32,min:0,rx:-.7},{h:.42,a:Math.PI+.2,s:.3,min:0,rx:-.65},{h:.58,a:1.15,s:.3,min:.15,rx:-.7},{h:.58,a:1.15+Math.PI,s:.28,min:.2,rx:-.72},{h:.72,a:2.35,s:.32,min:.34,rx:-.6},{h:.72,a:2.35+Math.PI,s:.3,min:.4,rx:-.62},{h:.88,a:.55,s:.36,min:.55,rx:-.45},{h:.88,a:2.5,s:.34,min:.62,rx:-.5},{h:.98,a:4.1,s:.3,min:.74,rx:-.3}].map(spec=>{
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1.28),leafMat);m.castShadow=true;m.userData=spec;m.visible=false;sprout.add(m);return m});
let growth=0,sproutH=.16,moist=0;
const drySoil=new THREE.Color('#ffffff'),wetSoil=new THREE.Color('#5a4032');
function layoutSprout(){
  sproutH=.28+growth*1.15;const thick=.7+growth*1.5;
  stem.scale.set(thick,sproutH,thick);stem.position.y=sproutH/2;
  stemMat.color.setRGB(.28+growth*.14,.46-growth*.16,.2-growth*.05);
  bud.position.y=sproutH+.025;bud.scale.setScalar(.65+growth*.9);
  branches.forEach(b=>{const show=growth>.4;b.visible=show;if(!show)return;const len=.14+growth*.4,a=b.userData.a,y=(.42+(a%2)*.16)*sproutH;
    b.scale.y=len;b.position.set(Math.cos(a)*(0.05+len*.45),y,Math.sin(a)*(0.05+len*.45));b.rotation.set(Math.sin(a)*.95,0,Math.cos(a)*.95)});
  leaves.forEach(leaf=>{const spec=leaf.userData,t=Math.max(0,Math.min(1,(growth-spec.min)/.18)),appear=t*t*(3-2*t);
    leaf.visible=appear>.05;const s=spec.s*(1+growth*.45)*appear;leaf.scale.set(s,s,s);
    const rad=.06+s*.85;leaf.position.set(Math.cos(spec.a)*rad,Math.max(.12,spec.h*sproutH),Math.sin(spec.a)*rad);
    leaf.rotation.y=spec.a;leaf.rotation.x=spec.rx});
  soilMat.color.copy(drySoil).lerp(wetSoil,Math.min(1,moist));
  const pct=Math.round(growth*100),bar=refs.treeFill,meter=refs.treeMeter,label=refs.treePc;
  if(bar)bar.style.height=pct+'%';
  if(label)label.textContent=pct+' %';
  if(meter)meter.setAttribute('aria-valuenow',String(pct));
  if(growth>=1)showEgg()}
layoutSprout();
let eggShown=false;
function showEgg(){if(eggShown)return;eggShown=true;const egg=$('egg');if(egg){egg.hidden=false;if(reducedMotion)egg.classList.add('is-in');else requestAnimationFrame(()=>egg.classList.add('is-in'))}const node=loaderNode();if(node)node.dispatchEvent(new CustomEvent('litha-tree-grown',{bubbles:true}))}
const sTex=tex(cvs(64,64,(g)=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,.9)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64)}));
const steam=[];for(let i=0;i<18;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:sTex,transparent:true,depthWrite:false,opacity:0}));s.userData={life:99,max:2.4+Math.random()};scene.add(s);steam.push(s)}
let hot=0,steamAcc=0;
const ring=new THREE.Mesh(new THREE.RingGeometry(.52,.64,40),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7}));
ring.rotation.x=-Math.PI/2;ring.position.set(0,TT+.4,.5);ring.visible=false;scene.add(ring);
const plantRing=new THREE.Mesh(new THREE.RingGeometry(.95,1.22,56),new THREE.MeshBasicMaterial({color:0x8fd0a0,transparent:true,opacity:.55,side:THREE.DoubleSide}));
plantRing.rotation.x=-Math.PI/2;plantRing.position.set(PLANT.x,.045,PLANT.z);scene.add(plantRing);
const dropHint=new THREE.Sprite(new THREE.SpriteMaterial({map:tex(cvs(640,160,(g,w,h)=>{
  g.fillStyle='rgba(255,252,246,.94)';g.beginPath();g.moveTo(28,18);g.arcTo(w-8,18,w-8,h-18,22);g.arcTo(w-8,h-18,8,h-18,22);g.arcTo(8,h-18,8,18,22);g.arcTo(8,18,w-8,18,22);g.closePath();g.fill();
  g.fillStyle='#143814';g.font='700 54px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('Déposez la tasse ici',w/2,h/2+2);
})),transparent:true,depthWrite:false}));
dropHint.position.set(PLANT.x,1.45,PLANT.z);dropHint.scale.set(2.15,.54,1);scene.add(dropHint);

// ---------- État ----------
const SPOUT={x:0,z:.5},TRAY_Y=TT+.39,REST={x:1.85,z:1.52,y:TT},STREAM_TOP=TT+1.8,DRAG_Y=TT+.8;
cup.position.set(REST.x,REST.y,REST.z);const cupB=blob(1.5,1.5,.5);
let mode='rest',filling=false,progress=0,msg='',lastPct=-1,reportedPct=-1,tilt=0,tiltT=0,pr={s:-1,t:0};
let fillPulse=0,held=false;
const dragT={x:REST.x,z:REST.z};
function resolve(p){
  p.x=Math.max(-3.6,Math.min(5.4,p.x));p.z=Math.max(-1.9,Math.min(2.6,p.z));
  const R=.62,bx=1.8+R,z0=-1.95-R,z1=-.1+R;
  if(Math.abs(p.x)<bx&&p.z>z0&&p.z<z1){const o=[[z1-p.z,'z',z1],[bx-p.x,'x',bx],[p.x+bx,'x',-bx]].sort((a,b)=>a[0]-b[0])[0];if(o[1]==='z')p.z=o[2];else p.x=o[2]}}
const $=id=>refs[id];
const paused=()=>held&&!filling&&progress>0&&progress<1&&pr.s<0;
const mainLabel=()=>filling?'⏸  Pause':paused()?'▶  Reprendre':progress>=1?'✔  Terminé':'▶  Démarrer';
const nearPlant=p=>Math.hypot(p.x-PLANT.x,p.z-PLANT.z)<1.45;
const status=()=>msg||(pr.s>=0?'La pousse grandit…':filling?'Préparation : '+DRINKS[sel].n:paused()?'En pause':progress>=1?'Déposez la tasse sur la pousse':mode==='under'?'Choisissez et démarrez':'Placez la tasse sous le bec');
function reportFill(pct){const next=Math.max(0,Math.min(100,Math.round(pct)));if(next===reportedPct)return;reportedPct=next;const node=loaderNode();if(node)node.dispatchEvent(new CustomEvent('litha-fill',{bubbles:true,detail:{progress:next}}))}
function ui(){const pc=Math.round(progress*100);$('pc').textContent=pc+' %';$('fill').style.width=pc+'%';$('st').textContent=status();drawScreen()}
function flash(t){msg=t;ui();setTimeout(()=>{msg='';ui()},2000)}
function startPour(){
  if(pr.s>=0||mode==='drag')return;
  filling=false;if(liq<1e-3){liq=0;progress=0;updateLiquid();ui();return}
  pr={s:1,t:0};mode='pour';ring.visible=false;ui()}
function act(a){
  if(pr.s>=0)return flash('Patientez, la pousse s’abreuve…');
  if(a[0]==='d'&&a!=='main'){
    const n=+a.slice(1);if(n===sel)return;
    if(filling)return flash('Mettez en pause d’abord');
    if(liq>1e-3)return flash('Déposez d’abord la tasse sur la pousse');
    sel=n;progress=0;liq=0;applyDrink();updateLiquid();ui()}
  else if(a==='main'){
    if(filling){filling=false;held=true;}
    else if(progress>=1)return flash('Déposez la tasse sur la pousse pour recommencer');
    else if(mode!=='under')return flash('Placez d’abord la tasse sous le bec');
    else{filling=true;held=false;}
    ui()}}

// ---------- Écran tactile ----------
let regions=[];
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function drawScreen(){
  const g=sc.getContext('2d');regions=[];
  const bg=g.createLinearGradient(0,0,0,SH);bg.addColorStop(0,'#10281d');bg.addColorStop(1,'#06110b');g.fillStyle=bg;g.fillRect(0,0,SW,SH);
  if(logoC)g.drawImage(logoC,18,4,72,72);
  g.textAlign='right';g.textBaseline='alphabetic';g.font='600 24px system-ui,sans-serif';g.fillStyle=msg?'#ffb86b':'#9fd6b5';g.fillText(status(),SW-24,52);
  DRINKS.forEach((d,i)=>{
    const x=24+(i%4)*248,y=84+((i/4)|0)*112,w=236,h=100,on=i===sel;
    g.fillStyle='rgba(0,0,0,.35)';rr(g,x+3,y+4,w,h,18);g.fill();
    g.fillStyle=on?'#fff8ea':'#f4efe4';rr(g,x,y,w,h,18);g.fill();
    g.lineWidth=on?7:4;g.strokeStyle=on?'#e2a322':'#143814';g.stroke();
    g.fillStyle=on?'#143814':'#d7cbb8';rr(g,x+16,y+14,44,72,8);g.fill();
    let cy=y+h-16;d.b.forEach(([c,f])=>{const hh=f*64*d.v/.92;g.fillStyle=hx(c);g.fillRect(x+20,cy-hh,36,hh);cy-=hh});
    g.fillStyle='#143814';g.textAlign='left';g.textBaseline='middle';g.font='700 28px system-ui,sans-serif';
    const p=d.n.split(' ');if(p.length>1){g.fillText(p[0],x+72,y+h/2-16);g.fillText(p.slice(1).join(' '),x+72,y+h/2+16)}else g.fillText(d.n,x+72,y+h/2);
    regions.push({x,y,w,h,a:'d'+i})});
  g.textBaseline='alphabetic';g.textAlign='left';g.fillStyle='#d6efe0';g.font='500 22px system-ui,sans-serif';g.fillText(DRINKS[sel].n,26,452);
  g.textAlign='right';g.fillText(Math.round(progress*100)+' %',SW-26,452);
  g.fillStyle='#1d3b2c';rr(g,24,462,976,12,6);g.fill();if(progress>0){g.fillStyle=themeCrema||themeAccent;rr(g,24,462,Math.max(12,976*progress),12,6);g.fill()}
  g.fillStyle=filling?'#e2a322':progress>=1?'#3a4a42':'#143814';rr(g,24,486,976,76,20);g.fill();
  g.lineWidth=5;g.strokeStyle='#fff8ea';g.stroke();
  g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='700 40px system-ui,sans-serif';g.fillText(mainLabel(),512,486+39);
  regions.push({x:24,y:486,w:976,h:76,a:'main'});
  scTex.needsUpdate=true}
function screenHit(){const h=ray.intersectObject(screen)[0];if(!h)return null;
  const x=h.uv.x*SW,y=(1-h.uv.y)*SH;return regions.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)||{a:''}}

// ---------- Souris ----------
let th=.38,ph=1.08,rad=11.4;const target=new THREE.Vector3(0,TT+1.35,.55);
let orbit=false,dragCup=false,dragPending=false,downX=0,downY=0,lx=0,ly=0;
const DRAG_SLOP=18,SPOUT_HOLD=1.05;
const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-DRAG_Y),hit=new THREE.Vector3();
function setRay(e){const r=canvas.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera)}
const hitCup=()=>mode!=='pour'&&ray.intersectObjects([cupMesh,handle,grab]).length>0;
canvas.addEventListener('pointerdown',e=>{
  canvas.setPointerCapture(e.pointerId);setRay(e);const s=screenHit();
  if(s&&s.a)act(s.a);
  else if(!s&&!filling&&mode!=='pour'&&hitCup()){dragPending=true;downX=e.clientX;downY=e.clientY}
  else if(!s&&!reducedMotion){orbit=true;lx=e.clientX;ly=e.clientY;canvas.style.cursor='grabbing'}});
canvas.addEventListener('pointermove',e=>{
  setRay(e);
  if(dragPending&&!dragCup&&Math.hypot(e.clientX-downX,e.clientY-downY)>DRAG_SLOP){
    dragCup=true;dragPending=false;mode='drag';dragT.x=cup.position.x;dragT.z=cup.position.z;ring.visible=true;canvas.style.cursor='grabbing';ui();
  }
  if(dragCup){if(ray.ray.intersectPlane(plane,hit)){dragT.x+=(hit.x-dragT.x)*.35;dragT.z+=(hit.z-dragT.z)*.35;resolve(dragT)}}
  else if(orbit&&!reducedMotion){th-=(e.clientX-lx)*.004;ph=Math.min(1.5,Math.max(.3,ph-(e.clientY-ly)*.004));lx=e.clientX;ly=e.clientY}
  else{const s=screenHit();canvas.style.cursor=(s&&s.a)?'pointer':(mode!=='pour'&&!filling&&hitCup())?'grab':'default'}});
function release(){if(dragCup){dragCup=false;ring.visible=false;
    if(nearPlant(dragT)&&liq>1e-3){mode='rest';startPour();}
    else if(nearPlant(dragT)){mode='rest';flash('La tasse est vide. Préparez un café, puis déposez-la sur la pousse.');}
    else{mode=Math.hypot(dragT.x-SPOUT.x,dragT.z-SPOUT.z)<SPOUT_HOLD?'under':'rest';ui()}}
  dragPending=false;orbit=false;canvas.style.cursor='default'}
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
canvas.addEventListener('wheel',e=>{if(reducedMotion)return;e.preventDefault();rad=Math.min(19,Math.max(6,rad+e.deltaY*.01))},{passive:false});
let ro=null;
function resize(){const el=refs.stage,w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
if(typeof ResizeObserver==='function'){ro=new ResizeObserver(resize);ro.observe(refs.stage)}
resize();

// ---------- Boucle ----------
const clock=new THREE.Clock();
let seen=false;
function releaseScene(){if(ro)ro.disconnect();if(eraObs)eraObs.disconnect();if(motionQuery)motionQuery.removeEventListener('change',onMotionPref);try{renderer.dispose()}catch(e){}}
function loop(){
  if(refs.stage.isConnected)seen=true;
  else if(seen){loopOn=false;releaseScene();return}
  if(loaderHidden()){loopOn=false;return}
  requestAnimationFrame(loop);
  reducedMotion=readReduced();
  const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime,k=reducedMotion?1:1-Math.exp(-dt*(mode==='drag'?6:2.6));
  themeAcc+=dt;if(themeAcc>.45){themeAcc=0;syncTheme();}
  let tx,tz,ty;
  if(mode==='drag'){tx=dragT.x;tz=dragT.z;ty=DRAG_Y}
  else if(mode==='under'){tx=SPOUT.x;tz=SPOUT.z;ty=TRAY_Y}
  else if(mode==='pour'){
    pr.t+=dt;
    const pourY=1.15+Math.min(.4,sproutH*.25);
    if(pr.s===0){tx=PLANT.x;tz=Math.min(PLANT.z-1.2,cup.position.z);ty=Math.max(cup.position.y,pourY);if(pr.t>.35){pr.s=1;pr.t=0}}
    else if(pr.s===1){tx=PLANT.x;tz=PLANT.z-.62;ty=pourY;if((Math.hypot(cup.position.x-tx,cup.position.z-tz)<.1&&Math.abs(cup.position.y-ty)<.15)||pr.t>1.6){pr.s=2;pr.t=0}}
    else{tx=PLANT.x;tz=PLANT.z-.62;ty=pourY;
      if(pr.s===2){tiltT=2.15;if(liq<.004&&pr.t>1){liq=0;pr.s=3;pr.t=0}}
      else if(pr.s===3){tiltT=0;if(tilt<.05&&pr.t>.4){mode='rest';pr.s=-1;progress=0;liq=0;hot=0;updateLiquid();flash('La pousse grandit grâce à vous.')}}}
    if(pr.s===0||pr.s===1)tiltT=0;
  }else{tx=REST.x;tz=REST.z;ty=REST.y}
  if(reducedMotion)tilt=tiltT;else tilt+=(tiltT-tilt)*Math.min(1,dt*(pr.s===2?1.5:3));pivot.rotation.x=tilt;
  cup.position.x+=(tx-cup.position.x)*k;cup.position.z+=(tz-cup.position.z)*k;cup.position.y+=(ty-cup.position.y)*k;
  if(mode!=='under'&&mode!=='pour'){const p={x:cup.position.x,z:cup.position.z};resolve(p);cup.position.x=p.x;cup.position.z=p.z}
  if(mode==='drag'){const n=Math.hypot(dragT.x-SPOUT.x,dragT.z-SPOUT.z)<.9,onP=nearPlant(dragT)&&liq>1e-3;
    if(onP){ring.position.set(PLANT.x,sprout.position.y+.03,PLANT.z);ring.material.color.set(0x8fd0a0);ring.material.opacity=1}
    else{ring.position.set(SPOUT.x,TT+.4,SPOUT.z);ring.material.color.set(n?0x7ad39a:0xffffff);ring.material.opacity=n?1:.7}}
  plantRing.material.opacity=(mode==='drag'&&nearPlant(dragT))?0.9:(reducedMotion?0.55:0.42+Math.sin(t*2.4)*0.12);
  dropHint.visible=growth<1&&pr.s<0;
  dropHint.position.y=reducedMotion?1.7:1.7+Math.sin(t*2)*.07+(progress>=1?.1:0);
  const hs=reducedMotion?1:(progress>=1?1.12:1);dropHint.scale.set(2.15*hs,.54*hs,1);
  // remplissage
  if(fillPulse>0)fillPulse=Math.max(0,fillPulse-dt);
  if(filling&&mode!=='under'){filling=false;ui();}
  else if(filling&&mode==='under'&&progress<1){
    liq=Math.min(maxE(),liq+dt*(reducedMotion?maxE()*8:maxE()*.2));
    progress=maxE()>0?liq/maxE():0;hot=1;
    const pc=Math.round(progress*100);if(pc!==lastPct){lastPct=pc;ui();reportFill(pc);}
    if(progress>=1){progress=1;liq=maxE();filling=false;ui();reportFill(100);}
  }
  if(filling&&progress>=1)filling=false;
  updateLiquid();
  if(pr.s>=0&&maxE()>0){progress=Math.max(0,liq/maxE());const pc=Math.round(progress*100);if(pc!==lastPct){lastPct=pc;ui()}}
  const col=hx(DRINKS[sel].b[Math.min(DRINKS[sel].b.length-1,1)>0&&DRINKS[sel].b.length>2?1:0][0]);
  // filet de remplissage
  stream.visible=liq>0&&mode==='under'&&(fillPulse>0||(filling&&progress<1));
  if(stream.visible){const bot=surfH||cup.position.y+BASE,len=STREAM_TOP-bot;streamMat.color.set(DRINKS[sel].b[Math.min(DRINKS[sel].b.length-1,Math.floor(progress*DRINKS[sel].b.length-1e-6))][0]);
    stream.scale.y=Math.max(.01,len);stream.position.set(SPOUT.x,bot+len/2,SPOUT.z)}
  // filet vers la pousse : chaque goutte la fait grandir
  const spilling=pr.s===2&&spilled>1e-5;pourS.visible=spilling;
  if(spilling){streamMat.color.set(col);growth=Math.min(1,growth+spilled*1.15);moist=1;layoutSprout();
    const top=sprout.position.y+sproutH*.82,len=Math.max(.05,rimPt.y-top);pourS.scale.set(1,len,1);pourS.position.set(rimPt.x,rimPt.y-len/2,rimPt.z)}
  else if(moist>0){moist=Math.max(0,moist-dt*.12);layoutSprout()}
  sprout.rotation.z=reducedMotion?0:Math.sin(t*1.15)*.02*(.35+growth);
  leaves.forEach((leaf,i)=>{if(leaf.visible)leaf.rotation.x=leaf.userData.rx+(reducedMotion?0:Math.sin(t*2.2+i)*.1)});
  // vapeur
  if(reducedMotion){steam.forEach(s=>{s.material.opacity=0});}
  else{
  if(liq>.02&&!(pr.s===2&&tilt>1.2)){if(!filling)hot=Math.max(0,hot-dt/70)}else if(liq<=.02)hot=0;
  steamAcc+=dt*hot*(liq>.02?7:0);
  if(steamAcc>1){steamAcc=0;const s=steam.find(s=>s.userData.life>=s.userData.max);if(s){s.userData.life=0;s.position.set(surfC.x+R_(-.15,.15),surfC.y+.05,surfC.z+R_(-.15,.15))}}
  steam.forEach((s,i)=>{const u=s.userData;u.life+=dt;if(u.life<u.max){s.position.y+=.32*dt;s.position.x+=Math.sin(t*1.4+i)*.06*dt;s.scale.setScalar(.25+u.life*.4);s.material.opacity=.2*hot*(1-u.life/u.max)*Math.min(1,u.life*4)}else s.material.opacity=0});
  }
  const onTray=Math.abs(cup.position.x)<1.6&&cup.position.z>-.2&&cup.position.z<1.4;
  const onTable=Math.abs(cup.position.x)<3.3&&Math.abs(cup.position.z)<1.75&&cup.position.y>TT-.4;
  const sy=onTray?TT+.38:onTable?TT:.02,hh=Math.max(0,cup.position.y-sy);
  cupB.position.set(cup.position.x,sy+.008,cup.position.z);cupB.material.opacity=.5/(1+hh*2);cupB.scale.setScalar(1+hh*.4);
  const fi=progress<1/3?0:progress<2/3?1:2;if(fi!==faceI){faceI=fi;faceMat.map=faces[fi];faceMat.needsUpdate=true}
  camera.position.set(target.x+rad*Math.sin(ph)*Math.sin(th),target.y+rad*Math.cos(ph),target.z+rad*Math.sin(ph)*Math.cos(th));
  camera.lookAt(target);renderNow();
}
function renderNow(){if(!loaderHidden())renderer.render(scene,camera)}
function setDrink(name){
  const n=DRINKS.findIndex(d=>d.n===name);
  if(n<0)return;
  sel=n;applyDrink();liq=progress*maxE();updateLiquid();ui();renderNow();
}
function setProgress(percent){
  const next=Math.max(0,Math.min(100,Number(percent)||0))/100;
  const rising=next>progress+0.0005;
  if(next>0&&mode!=='drag'&&mode!=='pour')mode='under';
  progress=next;
  liq=progress*maxE();
  if(progress<=1e-4){liq=0;filling=false;hot=0;fillPulse=0;held=false;}
  else{hot=Math.max(hot,.85);if(rising)held=false;if(rising&&progress<1)fillPulse=.9;if(progress>=1){filling=false;fillPulse=0;}}
  lastPct=Math.round(progress*100);
  updateLiquid();ui();renderNow();
}
const ERA_LOOK={
  '2026':{fog:0xd7e6d0,fogNear:24,fogFar:64,exposure:.96,sun:0xfff1dc,sunI:.85,hemiSky:0xc9e4f6,hemiGround:0x3f6234,hemiI:.14,ambient:0xfff6ea,ambientI:.03,warm:0xffe2b8,warmI:.55,glow:0xc8e6cf,glowI:.16,ground:0xffffff,rough:.46,clearcoat:.22,env:.28,leaf:0x3f8f46,leafMix:0,leafEmit:0x000000,leafEmitI:0,beans:0x4a2a14},
  '2036':{fog:0xe4efe2,fogNear:18,fogFar:50,exposure:1.02,sun:0xffe0b0,sunI:.7,hemiSky:0xf6e2c4,hemiGround:0x6d8f72,hemiI:.3,ambient:0xf3e6cf,ambientI:.08,warm:0xffc56a,warmI:.9,glow:0xd5e2cc,glowI:.32,ground:0xe7f3e6,rough:.34,clearcoat:.62,env:.62,leaf:0x9fbfa4,leafMix:.4,leafEmit:0x3d5a40,leafEmitI:.04,beans:0x8a5a32},
  '2046':{fog:0x07140f,fogNear:12,fogFar:40,exposure:1.08,sun:0xd8fff0,sunI:.5,hemiSky:0x12382c,hemiGround:0x04110c,hemiI:.48,ambient:0x7dffe0,ambientI:.07,warm:0xffb25a,warmI:.32,glow:0x7dffe0,glowI:.75,ground:0x163528,rough:.24,clearcoat:.78,env:.9,leaf:0x143226,leafMix:.62,leafEmit:0x145c48,leafEmitI:.18,beans:0xd4895a}
};
const whiteC=new THREE.Color('#ffffff'),tintC=new THREE.Color(),leafTint=new THREE.Color();
function tintDrinkMaterials(){
  const d=DRINKS[sel],milky=d&&(d.top==='foam'||d.top==='art'||d.top==='cream'),top=milky?themeFoam:themeCrema;
  if(top){surfMat.color.set(top);surfMat.color.lerp(whiteC,milky?0.62:0.45);}else surfMat.color.set('#ffffff');
  if(themeCoffee){tintC.set(themeCoffee);bodyMat.color.copy(whiteC).lerp(tintC,.2);beans.material.color.set(themeCoffee);}
  else bodyMat.color.set('#ffffff');
}
function syncTheme(){
  const node=refs.stage.closest('.litha-coffee-loader')||refs.stage;
  const eraAttr=node.getAttribute('data-era');
  const era=eraAttr==='2036'||eraAttr==='2046'||eraAttr==='2026'?eraAttr:'2026';
  const cs=getComputedStyle(node);
  const accent=cs.getPropertyValue('--litha-accent').trim();
  const coffee=cs.getPropertyValue('--litha-coffee').trim();
  const crema=cs.getPropertyValue('--litha-crema').trim();
  const foam=cs.getPropertyValue('--litha-foam').trim();
  const key=era+'|'+accent+'|'+coffee+'|'+crema+'|'+foam;
  if(key===themeKey)return;
  themeKey=key;themeAccent=accent||'#143814';themeCoffee=coffee;themeCrema=crema;themeFoam=foam;
  const look=ERA_LOOK[era];
  scene.fog.color.setHex(look.fog);scene.fog.near=look.fogNear;scene.fog.far=look.fogFar;
  renderer.toneMappingExposure=look.exposure;
  sun.color.setHex(look.sun);sun.intensity=look.sunI;
  hemi.color.setHex(look.hemiSky);hemi.groundColor.setHex(look.hemiGround);hemi.intensity=look.hemiI;
  ambient.color.setHex(look.ambient);ambient.intensity=look.ambientI;
  warm.color.setHex(look.warm);warm.intensity=look.warmI;
  glow.color.setHex(look.glow);glow.intensity=look.glowI;
  ground.material.color.setHex(look.ground);
  paint.color.set(themeAccent);paint.roughness=look.rough;paint.clearcoat=look.clearcoat;paint.envMapIntensity=look.env;
  leafTint.setHex(look.leaf);
  [leafFar,leafFar2,pineMat].forEach((mat,i)=>{mat.color.copy(leafBase[i]).lerp(leafTint,look.leafMix);mat.emissive.setHex(look.leafEmit);mat.emissiveIntensity=look.leafEmitI;});
  beans.material.color.set(themeCoffee||('#'+look.beans.toString(16).padStart(6,'0')));
  tintDrinkMaterials();
  ui();
}
function loaderNode(){return refs.stage.closest('.litha-coffee-loader')}
function loaderHidden(){const node=loaderNode();return !!(node&&node.getAttribute('data-state')==='hidden')}
function readReduced(){
  const node=loaderNode();
  const flagged=!!(node&&node.getAttribute('data-reduced-motion')==='true');
  return flagged||!!(motionQuery&&motionQuery.matches);
}
function onMotionPref(){reducedMotion=readReduced()}
function kickLoop(){if(loopOn||!refs.stage.isConnected||loaderHidden())return;loopOn=true;requestAnimationFrame(loop)}
const themeRoot=loaderNode();
if(typeof matchMedia==='function'){motionQuery=matchMedia('(prefers-reduced-motion: reduce)');if(motionQuery.addEventListener)motionQuery.addEventListener('change',onMotionPref)}
reducedMotion=readReduced();
if(themeRoot&&typeof MutationObserver==='function'){
  eraObs=new MutationObserver(()=>{themeKey='';syncTheme();reducedMotion=readReduced();if(loaderHidden())loopOn=false;else kickLoop()});
  eraObs.observe(themeRoot,{attributes:true,attributeFilter:['data-era','data-state','data-reduced-motion','style','class']});
}
syncTheme();
applyDrink();ui();
kickLoop();
return {setDrink,setProgress,resize};
}

export function createMachine(host) {
  if (!host || typeof host.appendChild !== 'function' || typeof document === 'undefined') {
    const noop = () => {};
    return { setDrink: noop, setProgress: noop, update: noop };
  }

  ensureStyle();
  const shell = buildShell(host);
  const state = { drink: 'Cappuccino', progress: 0 };
  const themeRoot = typeof host.closest === 'function' ? host.closest('.litha-coffee-loader') : null;
  if (themeRoot && typeof MutationObserver === 'function') {
    const themeObs = new MutationObserver(() => {
      if (shell.root.isConnected && state.drink) shell.setDrink(state.drink);
    });
    themeObs.observe(themeRoot, { attributes: true, attributeFilter: ['data-era', 'style', 'class'] });
  }
  let sceneApi = null;
  let settled = false;

  function setDrink(drink) {
    const name = resolveDrink(drink);
    if (!name) return;
    state.drink = name;
    shell.setDrink(name);
    if (sceneApi) sceneApi.setDrink(name);
  }

  function setProgress(progress) {
    if (progress == null || progress === '') return;
    const value = Number(progress);
    if (!Number.isFinite(value)) return;
    state.progress = Math.max(0, Math.min(100, value));
    shell.setProgress(state.progress);
    if (sceneApi) sceneApi.setProgress(state.progress);
  }

  function giveUp(message) {
    if (settled) return;
    settled = true;
    sceneApi = null;
    shell.fail(message);
  }

  if (!hasWebGL()) {
    giveUp("Affichage simplifié — WebGL n'est pas disponible.");
    return { setDrink, setProgress, update: setProgress };
  }

  loadThree()
    .then((THREE) => {
      if (settled || !shell.root.isConnected) return;
      try {
        sceneApi = mountScene(THREE, shell.canvas, shell.refs);
        sceneApi.setDrink(state.drink);
        sceneApi.setProgress(state.progress);
        settled = true;
        shell.show3d();
        sceneApi.resize();
      } catch (error) {
        giveUp("Affichage simplifié — la scène 3D n'a pas pu être affichée.");
      }
    })
    .catch(() => {
      giveUp("Affichage simplifié — la scène 3D n'a pas pu être chargée.");
    });

  setTimeout(() => {
    if (!settled) giveUp("Affichage simplifié — la scène 3D n'a pas pu être chargée.");
  }, 12000);

  return { setDrink, setProgress, update: setProgress };
}
