{
const $=i=>document.getElementById(i),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const rl=r=>r[2]?`<a href="https://doi.org/${r[2]}">${r[0]}，${r[1]}</a>`:r[0];
const src=ks=>ks.length?`<h3>依據</h3><ul class="src">${ks.map(k=>`<li>${rl(REF[k])}：${REF[k][3]}</li>`).join('')}</ul>`:'';
$('refs').innerHTML=Object.values(REF).map(r=>`<li>${rl(r)}<br><span>${r[3]}</span></li>`).join('');

// ---------- 狀態 ----------
let tab='lever',link=null,act=null,vari=0,mus=null,T=0,playing=!still,fib=true;
const Z={lean:0,tilt:0,cane:0,load:0,side:'R'};let O={...Z},cap=3.2,L=null,L0=null,AB=null,ARM={};
const PRE=[['base','站直',{}],['tren','骨盆下掉',{tilt:-8}],['lean','上身側傾',{lean:12}],['cane','對側拐杖',{cane:10}],['load','對側提重物',{load:10,side:'R'}],['same','同側提重物',{load:10,side:'L'}],['both','對側拐杖加同側重物',{cane:10,load:10,side:'L'}]];
const layer={bone:true,abd:true,add:true,flex:true,ext:true,rot:true,trunk:false},LN={bone:'骨骼',abd:'外展',add:'內收',flex:'屈髖',ext:'伸髖',rot:'外旋',trunk:'軀幹'};
let quiz={n:0,ok:0,q:null,ans:null};

// ---------- 3D ----------
let R,scene,cam,ctl,G={},ready=false,ball,gv,armG,cane,bag,stepB,grid,FA={},lbar={};
const U={uT:{value:0},uB:{value:BM}};
const DEF=`uniform mat4 uB[9];attribute vec3 bi;attribute vec3 bw;
mat4 bn(float f){int i=int(f+.5);return i==0?uB[0]:i==1?uB[1]:i==2?uB[2]:i==3?uB[3]:i==4?uB[4]:i==5?uB[5]:i==6?uB[6]:i==7?uB[7]:uB[8];}
mat4 sk(){return bn(bi.x)*bw.x+bn(bi.y)*bw.y+bn(bi.z)*bw.z;}
`;
const own=k=>/[LR]$/.test(k)&&IT[k.slice(0,-1)]?k.slice(0,-1):'bone';
// 骨骼：單一骨塊，或沿高度漸變（脊椎、髕骨）
function rigid(k,pos){const r=/R$/.test(k)?3:0,c={skull:[2],ribs:[1],pelvis:[0],spine:[0,925,1085,1,1370,1480,2]}[k]||{fe:[3+r],tb:[4+r],pt:[4+r,375,455,3+r],ft:[5+r]}[k.slice(0,2)],n=pos.length/3,I=new Float32Array(n*3),Wt=new Float32Array(n*3);
 for(let i=0;i<n;i++){const z=pos[i*3+2];let q=1;for(let j=0;j<c.length;j+=3){const u=j+2<c.length?S(z,c[j+1],c[j+2]):0;I[i*3+j/3]=c[j];Wt[i*3+j/3]=q*(1-u);q*=u}}return[I,Wt]}
function build(D){
 const raw=atob(D.b),u8=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)u8[i]=raw.charCodeAt(i);
 const dq=(o,n)=>{const q=new Uint16Array(u8.buffer,o,n*3),f=new Float32Array(n*3);for(let i=0;i<n*3;i++)f[i]=q[i]/65535*D.sc+D.mn[i%3];return f};
 const wq=(o,n,r)=>{const I=new Float32Array(n*3),Wt=new Float32Array(n*3);for(let i=0;i<n;i++){let s=0;for(let j=0;j<3;j++){const b=u8[o+i*6+j];I[i*3+j]=b>=3?b+r:b;s+=Wt[i*3+j]=u8[o+i*6+3+j]}for(let j=0;j<3;j++)Wt[i*3+j]/=s}return[I,Wt]};
 for(const k in D.idx){const d=D.idx[k],w=own(k),it=IT[w]||{g:'bone',c:'#efe3c6'},r=/R$/.test(k)?3:0,pos=dq(d.v,d.nv),[I,Wt]=d.w!==undefined?wq(d.w,d.nv,r):rigid(k,pos),g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('bi',new THREE.BufferAttribute(I,3));g.setAttribute('bw',new THREE.BufferAttribute(Wt,3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(u8.buffer,d.f,d.nf*3),1));g.computeVertexNormals();
  const o1={uAct:{value:0}},m=new THREE.MeshStandardMaterial({color:it.c,roughness:it.g==='bone'?.85:.55,metalness:0,side:THREE.DoubleSide,transparent:true});m.color.convertSRGBToLinear();
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,o1);
   s.vertexShader='uniform float uAct;\n'+DEF+s.vertexShader.replace('#include <beginnormal_vertex>','mat4 skm=sk();vec3 objectNormal=mat3(skm)*normal;').replace('#include <begin_vertex>','vec3 transformed=(skm*vec4(position+normal*uAct*1.5,1.)).xyz;');
   s.fragmentShader='uniform float uAct;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vec3(.5,.03,.0)*uAct;')};
  const mesh=new THREE.Mesh(g,m);mesh.name=k;mesh.frustumCulled=false;scene.add(mesh);
  let c=[0,0,0];for(let i=0;i<pos.length;i++)c[i%3]+=pos[i]/d.nv;let best=1e9,ai=0;for(let i=0;i<pos.length;i+=3){const q=(pos[i]-c[0])**2+(pos[i+1]-c[1])**2+(pos[i+2]-c[2])**2;if(q<best){best=q;ai=i}}
  const o=G[k]={mesh,own:o1,it,w,an:V(pos[ai],pos[ai+1],pos[ai+2]),ab:[I.slice(ai,ai+3),Wt.slice(ai,ai+3)]};
  if(d.ln){let n=0;d.ln.forEach(x=>n+=x);const lp=dq(d.l,n),[li,lw]=wq(d.lw,n,r),A=[],B=[],I2=[],W2=[];let c=0;
   d.ln.forEach((N,j)=>{const ph=(j*.618)%1;for(let i=0;i<N-1;i++)for(const e of[i,i+1]){const q=(c+e)*3;for(let z=0;z<3;z++){A.push(lp[q+z]);I2.push(li[q+z]);W2.push(lw[q+z])}B.push(e/(N-1),ph)}c+=N});
   const lg=new THREE.BufferGeometry(),F=(a,n)=>new THREE.Float32BufferAttribute(a,n);lg.setAttribute('position',F(A,3));lg.setAttribute('s',F(B,2));lg.setAttribute('bi',F(I2,3));lg.setAttribute('bw',F(W2,3));
   const lm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,...o1,uO:{value:1}},vertexShader:DEF+'attribute vec2 s;varying vec2 vS;void main(){vS=s;gl_Position=projectionMatrix*viewMatrix*sk()*vec4(position,1.);}',
    fragmentShader:'varying vec2 vS;uniform float uAct,uO,uT;void main(){float d=abs(vS.x-.5)*2.;float p=smoothstep(.72,1.,fract(d*1.2+uT*.55+vS.y))*uAct;gl_FragColor=vec4(mix(vec3(1.,.78,.68),vec3(1.,.97,.55),p),(.28+.72*p)*uO);}'});
   o.line=new THREE.LineSegments(lg,lm);o.line.frustumCulled=false;scene.add(o.line)}}
 ARM=D.arm;const g=ARM.gmL,n=ARM.gnL,av=i=>g.e[i]*.75+n.e[i]*.25;AB={o:V(av(0),av(1),av(2)),i:V(av(3),av(4),av(5)),arm:g.m[0]*.75+n.m[0]*.25};L0=lever({},AB);calc()}
const VIEW={front:['前面',[10,-90,845],[60,-1500,90]],back:['後面',[0,-60,850],[-60,1500,130]],side:['左側',[20,-80,835],[1430,-330,120]],top:['上方',[20,-90,850],[60,-620,1250]],inner:['骨盆內',[25,-75,810],[-330,-560,560]],backdeep:['後方近看',[60,-50,825],[330,820,150]],flexv:['右前側',[-70,-180,850],[-1150,-900,260]],body:['全身',[0,-90,835],[500,-2750,160]],sidefull:['全身側面',[0,-150,840],[2750,-520,130]],frontlow:['力學',[35,-90,890],[60,-1330,60]]};
const MAIN=['front','back','side','top','inner','body'];let fly=null,curV='front';
function view(v){if(!ready)return;const[,c,d]=VIEW[v],as=cam.aspect<.8?.8/cam.aspect:1,t=V(...c),p=t.clone().add(V(...d).multiplyScalar(as));if(still){cam.position.copy(p);ctl.target.copy(t)}else fly={t0:performance.now(),p0:cam.position.clone(),q0:ctl.target.clone(),p,t};curV=v;bars()}
let labels=[];
const fkeys=()=>tab==='lever'?['gm','gn']:tab==='links'&&link?[...link.a,...link.b]:tab==='actions'&&act?(Array.isArray(act.f[0])?act.f[vari]:act.f):tab==='atlas'&&mus?[mus]:tab==='quiz'&&quiz.q&&quiz.q.k?[quiz.q.k]:[];
function apply(){if(!ready)return;const f=fkeys(),set=new Set(f),lv=tab==='lever';
 for(const k in G){const o=G[k],b=o.w==='bone',s=set.has(o.w);let vis=b?layer.bone:s||(!f.length&&layer[o.it.g]),op=1;
  if(lv&&!b&&/R$/.test(k))vis=false;if(o.w==='it')op=.6;if(lv&&!b)op=.4;if(s&&f.length>1&&f.includes('gm')&&f.includes('gn')&&o.w==='gm')op=.62;if(s&&f.length>3&&o.w==='gx')op=.72;
  if(b&&(k==='skull'||k==='ribs'))op=.55;
  o.mesh.visible=vis;o.mesh.material.opacity=op;o.mesh.material.depthWrite=op>.6||b;o.mesh.renderOrder=op===1?0:2;
  const sd=tab==='links'&&link&&link.side&&link.side[o.w];o.base=tab==='links'&&link&&s&&(!sd||k.endsWith(sd))?.5:(tab==='atlas'||tab==='quiz')&&s?.4:0;
  if(o.line){o.line.visible=vis&&fib;o.line.material.uniforms.uO.value=op}}
 gv.visible=ball.visible=tab==='actions';stepB.visible=tab==='actions'&&!!(act&&act.step);grid.position.z=stepB.visible?-150:-14;
 for(const k in FA)FA[k].visible=lv;for(const k in lbar)lbar[k].visible=lv;
 const lab=k=>{const sd=tab==='links'&&link&&link.side&&link.side[k];return G[k+(sd||'L')]};
 labels=lv?[{p:()=>FA.w.tipP,t:'w'},{p:()=>FA.f.midP,t:'f'},{p:()=>FA.j.midP,t:'j'}]:(tab==='quiz'?[]:f.length?f:['gm','al','rf','gx','pi','hs']).map(k=>({k,o:lab(k),t:(tab==='links'&&link&&link.side?(link.side[k]==='L'?'左':'右'):'')+IT[k].n}));
 $('lab').innerHTML='<svg></svg>'+labels.map(x=>`<span>${x.t}</span>`).join('');lbT()}
function lbT(){if(tab!=='lever'||!L)return;const s=$('lab').querySelectorAll('span');if(s.length!==3)return;s[0].textContent='身體重量往下壓';s[1].textContent='外展肌 '+L.F.toFixed(1)+' 倍體重';s[2].textContent='股骨頭受壓 '+L.J.toFixed(1)+' 倍體重'}
// 力箭頭：每倍體重 95 mm
function arrow(c){const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:c,transparent:true,depthTest:false}),a=new THREE.Mesh(new THREE.CylinderGeometry(7,7,1,14).translate(0,.5,0),m),b=new THREE.Mesh(new THREE.ConeGeometry(17,38,18).translate(0,-19,0),m);a.renderOrder=b.renderOrder=6;g.add(a,b);g.set=(p,q)=>{const d=q.clone().sub(p),l=Math.max(40,d.length()),u=d.normalize();g.position.copy(p);g.quaternion.setFromUnitVectors(V(0,1,0),u);a.scale.y=Math.max(1,l-34);b.position.y=l;g.tipP=p.clone().addScaledVector(u,l*.15);g.midP=p.clone().addScaledVector(u,l*.6)};scene.add(g);return g}
function rod(c){const m=new THREE.Mesh(new THREE.CylinderGeometry(4,4,1,10).translate(0,.5,0),new THREE.MeshBasicMaterial({color:c,transparent:true,depthTest:false}));m.renderOrder=5;m.set=(p,q)=>{const d=q.clone().sub(p),l=d.length();m.position.copy(p);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());m.scale.y=Math.max(1,l)};scene.add(m);return m}
function calc(){L=lever({lean:O.lean,tilt:O.tilt,cane:O.cane/100,load:O.load/100,side:O.side},AB)}
function forces(){const k=95,y=-150,h=L.h.clone();h.y=y;const z=h.z,w=V(L.bx,y,z+210);
 FA.w.set(w,V(L.bx,y,z+210-k*Math.max(.7,L.w-O.cane/100)));const b=L.b.clone();b.y=y;FA.f.set(b,b.clone().addScaledVector(L.u,k*Math.max(.35,L.F)));
 const j=h.clone().addScaledVector(L.jd,-k*L.J*.75);FA.j.set(j,h);
 lbar.b.set(h,V(L.bx,y,z));const n=V(-L.u.z,0,L.u.x);if(n.x<0)n.negate();lbar.a.set(h,h.clone().addScaledVector(n,L.da))}
function limbs(q){const H=hand('R'),HL=hand('L'),lv=tab==='lever',c=lv&&O.cane>0,b=lv&&O.load>0;cane.visible=c;bag.visible=b;armG[0].visible=c||b&&O.side==='R';armG[1].visible=b&&O.side==='L';
 const set=(m,p,q)=>{const d=q.clone().sub(p),l=d.length();m.position.copy(p);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());m.scale.y=l};
 set(armG[0],HAND.R.clone().applyMatrix4(BM[1]),H);set(armG[1],HAND.L.clone().applyMatrix4(BM[1]),HL);set(cane,V(H.x,H.y,-12),H);if(b){const h=O.side==='R'?H:HL,s=.75+O.load/30;bag.scale.setScalar(s);bag.position.set(h.x,h.y,h.z-120*s)}}

// ---------- 每格更新 ----------
function step(){let q={},a={},s=null;
 if(tab==='lever'){q=L.q;solve(q);const x=Math.min(1,L.F/3.2);a={gmL:x,gnL:x*.9}}
 else if(tab==='actions'&&act){s=act.fn(T,vari);q=s.p;a=s.a;solve(q)}else pose(q);
 for(const k in G){const o=G[k];if(o.w!=='bone')o.own.uAct.value=tab==='lever'||tab==='actions'&&act?a[k]??a[o.w]??0:o.base}
 limbs(q);if(tab==='lever')forces();if(tab==='actions'){ball.position.copy(com);gv.position.set(com.x,com.y,-12);gv.scale.z=com.z}
 gauge(q,a,s)}
function gauge(q,a,s){if(!$('g0'))return;const v=[q.pr||0,q.pp||0,q.py||0],nm=[['左低','右低'],['前傾','後傾'],['左轉','右轉']];
 v.forEach((x,i)=>{const n=Math.abs(x)<.5;$('g'+i).textContent=n?'0°':Math.abs(x).toFixed(0)+'° '+nm[i][x>0?0:1];const w=$('g'+i+'b').parentElement.clientWidth/2-17,f=Math.max(-1,Math.min(1,x/22));$('g'+i+'b').style.transform=`translateX(${-f*w}px)`});
 const n=$('now');if(n){const g={};for(const k in a)if(a[k]>.28&&!(IT[k]||IT[k.slice(0,-1)]).fascia){const l=/[LR]$/.test(k)&&!IT[k]?k.slice(-1):'',b=l?k.slice(0,-1):k;(g[b]||(g[b]=new Set())).add(l||'B')}
  const x=Object.keys(g).map(k=>(g[k].has('B')||g[k].size>1?'':g[k].has('L')?'左':'右')+IT[k].n),h=x.length?`<b>正在出力：</b>${x.join('、')}`:'目前沒有明顯出力的肌肉';if(n.dataset.h!==h){n.dataset.h=h;n.innerHTML=h}}
 if(act&&tab==='actions'){const i=act.ph.findIndex(p=>T<=p[0]);document.querySelectorAll('.ph li').forEach((l,j)=>l.classList.toggle('on',j===i));if(s&&$('rot'))rotArms(s.flex||0)}}
// 屈髖時的旋轉力臂：起點固定於骨盆、止點隨股骨的直線近似
function rotArms(l){const f=Math.acos(Math.max(-1,Math.min(1,V(0,0,1).transformDirection(BM[6]).dot(V(0,0,1).transformDirection(BM[0])))))/rad;
 const h=J.HR,H=h.clone().applyMatrix4(BM[0]),ax=J.HR.clone().sub(J.KR).normalize().transformDirection(BM[6]);
 $('rot').innerHTML=`<p>右髖屈曲 <b>${f.toFixed(0)}°</b></p>`+['pi','oi'].map(k=>{const e=ARM[k+'R'].e,o=V(e[0],e[1],e[2]).applyMatrix4(BM[0]),i=V(e[3],e[4],e[5]).applyMatrix4(BM[6]),m=V(0,0,0).crossVectors(i.clone().sub(H),o.sub(i).normalize()).dot(ax);return dv(IT[k].n,m,45)}).join('')}
const dv=(n,v,mx,k)=>`<${k?`button data-m="${k}"`:'div'} class="dv"><span>${n}</span><div><i style="${v>0?'left:50%':'right:50%'};width:${Math.min(50,Math.abs(v)/mx*50)}%;background:${v>0?'#c8402c':'#1f6fb2'}"></i></div><b>${Math.abs(v).toFixed(0)}</b></${k?'button':'div'}>`;
const tmp=V(0,0,0);
function place(){const Wd=$('stage').clientWidth,H=$('stage').clientHeight,sp=$('lab').querySelectorAll('span'),sm=Wd<700,top=62,bot=H-(full&&H>480?118:sm?62:66),used=[];let ln='';
 const pts=labels.map((x,i)=>{if(x.p){const p=x.p();if(!p)return{i,x:0,y:0};tmp.copy(p)}else{if(tab==='actions'){const l=G[x.k+'L'],q=G[x.k+'R'],d=q.own.uAct.value-l.own.uAct.value;if(d>.15)x.o=q;else if(d<-.15)x.o=l}const r=V(0,0,0);for(let j=0;j<3;j++)if(x.o.ab[1][j])r.addScaledVector(tmp.copy(x.o.an).applyMatrix4(BM[x.o.ab[0][j]]),x.o.ab[1][j]);tmp.copy(r)}tmp.project(cam);return{i,x:(tmp.x+1)/2*Wd,y:(1-tmp.y)/2*H}}).sort((a,b)=>a.y-b.y);
 const mid=pts.length?pts.reduce((s,p)=>s+p.x,0)/pts.length:0;
 pts.forEach(p=>{const s=sp[p.i],w=s.offsetWidth,right=pts.length>1?p.x>=mid:p.x<Wd/2;let x=right?Math.min(Wd-w-($('zoom').offsetWidth?64:8),p.x+Wd*.13):Math.max(8,p.x-Wd*.13-w),y=Math.min(bot-28,Math.max(top,p.y-12));
  for(let n=0;n<14;n++){const h=used.find(u=>Math.abs(u.y-y)<29&&x<u.x+u.w+6&&x+w+6>u.x);if(!h)break;y=h.y+30}
  used.push({x,y,w});s.style.transform=`translate(${x}px,${y}px)`;ln+=`<path d="M${right?x:x+w} ${y+13}L${p.x} ${p.y}" stroke="#191a17" stroke-width="1.5"/><circle cx="${p.x}" cy="${p.y}" r="3.5" fill="#191a17"/>`});
 const g=$('lab').querySelector('svg');if(g)g.innerHTML=ln}
let last=0,seen=true;
function loop(n){requestAnimationFrame(loop);const dt=Math.min(.05,(n-last)/1000);last=n;if(!seen||document.hidden)return;if(!still)U.uT.value+=dt;
 if(tab==='actions'&&act&&playing){T=(T+dt/8)%1;const r=$('time');if(r)r.value=T*1000}step();
 if(fly){const q=Math.min(1,(n-fly.t0)/900),e=q*q*(3-2*q),a=fly.p0.clone().sub(fly.q0),b=fly.p.clone().sub(fly.t),tt=fly.q0.clone().lerp(fly.t,e),r=a.length()+(b.length()-a.length())*e,dir=a.normalize().lerp(b.normalize(),e);if(dir.length()<.15)dir.x+=.4;cam.position.copy(tt).add(dir.normalize().multiplyScalar(r));ctl.target.copy(tt);if(q===1)fly=null}
 ctl.update();R.render(scene,cam);place();if($('wait')){$('wait').remove();$('lab').style.visibility='visible'}}
function size(){const s=$('stage'),a=s.clientWidth/s.clientHeight,turn=ready&&Math.abs(Math.log(a/cam.aspect))>.25;R.setSize(s.clientWidth,s.clientHeight);cam.aspect=a;cam.updateProjectionMatrix();if(turn)view(curV)}
// 全螢幕：先鋪滿頁面（iPhone 也可用），支援時再用瀏覽器的原生全螢幕
let full=false;
function setFull(on){if(on===full)return;full=on;const s=$('stage');s.classList.toggle('full',on);document.documentElement.classList.toggle('lock',on);
 document.querySelectorAll('header,#pane,.band').forEach(e=>e.inert=on);$('fsb').textContent=on?'離開全螢幕':'全螢幕';$('fsb').setAttribute('aria-pressed',on);if(ctl)ctl.enableZoom=ctl.enablePan=on;fsPlay();
 if(on){const f=s.requestFullscreen||s.webkitRequestFullscreen;if(f)try{Promise.resolve(f.call(s)).catch(()=>{})}catch(e){}}
 else if(document.fullscreenElement||document.webkitFullscreenElement)try{Promise.resolve((document.exitFullscreen||document.webkitExitFullscreen).call(document)).catch(()=>{})}catch(e){}}
function fsPlay(){$('fsp').hidden=!(full&&tab==='actions'&&act);$('fsp').textContent=playing?'暫停':'播放'}
$('fsb').onclick=()=>setFull(!full);$('fsp').onclick=()=>{playing=!playing;if($('pp'))$('pp').textContent=playing?'暫停':'播放';fsPlay()};
for(const n of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(n,()=>{if(!document.fullscreenElement&&!document.webkitFullscreenElement)setFull(false)});
addEventListener('keydown',e=>{if(e.key==='Escape')setFull(false)});
function init(D){
 R=new THREE.WebGLRenderer({antialias:true,alpha:true});R.setPixelRatio(Math.min(2,devicePixelRatio));R.outputEncoding=THREE.sRGBEncoding;$('stage').prepend(R.domElement);
 scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(32,1,20,12000);cam.up.set(0,0,1);cam.position.set(400,-1700,1000);
 scene.add(new THREE.HemisphereLight(0xffffff,0x8a8f86,.62));const k=new THREE.DirectionalLight(0xfff6ea,.62);scene.add(k);
 build(D);window.HIP={BM,J,com,ARM,get L(){return L},get T(){return T},set T(v){T=v;playing=false}};
 const yel=new THREE.MeshBasicMaterial({color:0xf5c800,transparent:true,depthTest:false});gv=new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.4,1,10).rotateX(Math.PI/2).translate(0,0,.5),yel);ball=new THREE.Mesh(new THREE.SphereGeometry(15,24,16),yel);gv.renderOrder=ball.renderOrder=5;
 FA={w:arrow(0x191a17),f:arrow(0xc8281a),j:arrow(0x1f6fb2)};lbar={b:rod(0x191a17),a:rod(0xc8281a)};
 grid=new THREE.GridHelper(1800,18,0x7f8a85,0x98a29d);grid.rotation.x=Math.PI/2;grid.material.transparent=true;grid.material.opacity=.5;
 const wood=new THREE.MeshStandardMaterial({color:0xa07b4f,roughness:.9}),gry=new THREE.MeshStandardMaterial({color:0xf4f5f2,transparent:true,opacity:.6});
 stepB=new THREE.Mesh(new THREE.BoxGeometry(150,330,130),wood);stepB.position.set(110,-110,-79);
 armG=[0,1].map(()=>new THREE.Mesh(new THREE.CylinderGeometry(24,30,1,18).translate(0,.5,0),gry));cane=new THREE.Mesh(new THREE.CylinderGeometry(9,9,1,14).translate(0,.5,0),new THREE.MeshStandardMaterial({color:0x5b3a1e}));bag=new THREE.Mesh(new THREE.BoxGeometry(80,200,190),new THREE.MeshStandardMaterial({color:0x3f6f8f,roughness:.8}));
 scene.add(gv,ball,grid,stepB,...armG,cane,bag);
 ctl=new THREE.OrbitControls(cam,R.domElement);ctl.enableZoom=false;ctl.enablePan=false;ctl.enableDamping=!still;ctl.minDistance=180;ctl.maxDistance=6500;if(full)ctl.enableZoom=ctl.enablePan=true;const lt=()=>k.position.copy(cam.position).sub(ctl.target).add(V(400,0,900));ctl.addEventListener('change',lt);lt();ctl.addEventListener('start',()=>fly=null);
 const ro=new ResizeObserver(size);ro.observe($('stage'));size();new IntersectionObserver(e=>seen=e[0].isIntersecting).observe($('stage'));
 const z=f=>{fly=null;const d=cam.position.clone().sub(ctl.target);if(f<1&&d.length()>180||f>1&&d.length()<5000)cam.position.copy(ctl.target).add(d.multiplyScalar(f))};$('zin').onclick=()=>z(.8);$('zout').onclick=()=>z(1.25);
 R.domElement.addEventListener('wheel',e=>{if(!full&&(e.ctrlKey||e.metaKey)){e.preventDefault();z(e.deltaY>0?1.06:.94)}},{passive:false});
 let dn;R.domElement.addEventListener('pointerdown',e=>dn=[e.clientX,e.clientY]);
 R.domElement.addEventListener('pointerup',e=>{if(!dn||Math.hypot(e.clientX-dn[0],e.clientY-dn[1])>6||!['links','atlas'].includes(tab))return;const b=R.domElement.getBoundingClientRect(),rc=new THREE.Raycaster();rc.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),cam);
  const h=rc.intersectObjects(Object.values(G).filter(o=>o.mesh.visible&&o.w!=='bone').map(o=>o.mesh))[0];if(h){mus=G[h.object.name].w;tab='atlas';link=null;draw();apply()}});
 tri();ready=true;requestAnimationFrame(loop)}
function tri(){const m=k=>[0,1,2].map(i=>(ARM[k+'L'].m[i]+ARM[k+'R'].m[i])/2),ks=Object.keys(IT).filter(k=>ARM[k+'L']);
 $('tri').innerHTML=[['左右水平','外展肌讓站立側骨盆往下拉、對側抬高；內收肌相反。','內收','外展'],['前後水平','腳固定時，屈髖肌使骨盆前傾，伸髖肌使骨盆後傾。','伸髖（後傾）','屈髖（前傾）'],['旋轉水平','單腳站時，內旋肌把骨盆轉向站立側，外旋肌轉向對側。','外旋','內旋']].map((p,i)=>{const r=ks.map(k=>[k,m(k)[i]]).filter(x=>Math.abs(x[1])>=(i===2?9:15)).sort((a,b)=>b[1]-a[1]);
  return`<div><h3>${p[0]}</h3><p>${p[1]}</p><div class="ax"><span>← ${p[2]}</span><span>${p[3]} →</span></div>${r.map(x=>dv(IT[x[0]].n.replace('與小肌',''),x[1],75,x[0])).join('')}</div>`}).join('')}
$('tri').onclick=e=>{const b=e.target.closest('[data-m]');if(b)openMus(b.dataset.m)};

// ---------- 控制列 ----------
function bars(){$('views').innerHTML=MAIN.map(k=>`<button data-v="${k}" aria-pressed="${curV===k}">${VIEW[k][0]}</button>`).join('');
 $('lay').innerHTML=(fkeys().length?['bone']:Object.keys(LN)).map(k=>`<button data-l="${k}" aria-pressed="${layer[k]}">${LN[k]}</button>`).join('')+`<button data-l="fib" aria-pressed="${fib}">肌纖維線</button>`}
$('views').onclick=e=>{const v=e.target.dataset.v;if(v)view(v)};
$('lay').onclick=e=>{const k=e.target.dataset.l;if(!k)return;if(k==='fib')fib=!fib;else layer[k]=!layer[k];bars();apply()};

// ---------- 面板 ----------
const P=$('pane'),dot=c=>`<i style="background:${c}"></i>`,pick=x=>Array.isArray(x)?x[vari]:x;
const GA=`<div class="lev" aria-label="骨盆水平儀">${['左右','前後','旋轉'].map((n,i)=>`<div><span>${n} <b id="g${i}">0°</b></span><div class="tube"><i id="g${i}b"></i></div></div>`).join('')}</div>`;
const SL=[['lean','上身側傾',-8,20,v=>v?Math.abs(v)+'° '+(v>0?'倒向站立側':'倒向對側'):'0°'],['tilt','對側骨盆',-12,8,v=>v?Math.abs(v)+'° '+(v<0?'下掉':'抬高'):'水平'],['cane','右手拐杖出力',0,20,v=>v+'% 體重'],['load','手提重物',0,15,v=>v+'% 體重'],['cap','外展肌力量上限',5,40,v=>(v/10).toFixed(1)+' 倍體重']];
const WHY={base:['重量在內側往下壓，外展肌在外側往下拉，股骨頭是支點。內側的力臂較長，所以外展肌要用超過體重的力量，關節承受的是兩者相加。',['berg01']],tren:['對側骨盆下掉時，重量離髖關節更遠，外展肌的力臂也略縮短，負擔反而更大。這是純力學的結果；真人下掉時，被動組織也會分擔拉力。',['fujita','kendall']],lean:['上身倒向站立側，重量線靠近髖關節，外展肌可以少出力。這就是 Duchenne 步態省力的原因。',['schmid','osul']],cane:['拐杖在對側往上推，力臂很長，小小的力就能分擔很多。人工髖關節患者實測，外展肌肌電下降約 31%，用力撐時約 42%；同側拐杖則沒有改變。單一個案也測到髖臼壓力下降。',['neuC','krebs']],load:['重物在對側，等於把重量往外移，外展肌要更用力。實測對側提重物時肌電高於空手。',['neuL','neuH']],same:['重物在站立側，會抵銷部分體重的力矩。實測同側提重物時肌電低於空手。',['neuL','neuH']],both:['兩種省力方法合用。實測對側拐杖加同側重物時，外展肌肌電約比空手走路少 40%。',['neuL','neuC']]};
let pre='base';
function out(){if(!$('fF')||!L)return;const pc=(a,b)=>{const d=Math.round((a/b-1)*100);return d?`比站直${d>0?'多':'少'} ${Math.abs(d)}%`:'與站直相同'};
 $('fF').textContent=L.F.toFixed(1);$('fFs').textContent=pc(L.F,L0.F);$('fFb').style.width=Math.min(100,L.F/5*100)+'%';$('fJ').textContent=L.J.toFixed(1);$('fJs').textContent=pc(L.J,L0.J);$('fJb').style.width=Math.min(100,L.J/5*100)+'%';$('fC').style.left=Math.min(100,cap/5*100)+'%';
 $('arms').textContent=`重量到髖關節 ${L.db.toFixed(0)} mm，外展肌到髖關節 ${L.da.toFixed(0)} mm`;
 const ok=L.F<=cap+.005;$('ver').textContent=ok?'外展肌撐得住，骨盆能維持這個角度。':'需要的力量超過上限，骨盆撐不住。';$('ver').style.color=ok?'':'var(--red)';$('fix').hidden=ok;
 for(const[k,,,,f]of SL)$('o'+k).textContent=f(k==='cap'?Math.round(cap*10):O[k]);lbT();
 document.querySelectorAll('.pre button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pre===pre));$('why').innerHTML=pre?`<h3>為什麼</h3><p>${WHY[pre][0]}</p>${src(WHY[pre][1])}`:'<h3>自由調整中</h3><p>看重量線離股骨頭多遠，就能猜到外展肌要出多少力。</p>'}
function setPre(k){pre=k;O={...Z,...PRE.find(p=>p[0]===k)[2]};calc();draw();apply()}
function fix(){const s={...O};let best=null;for(let l=Math.max(0,s.lean);l<=20;l++){O={...s,lean:l};calc();if(L.F<=cap){best=l;break}}pre=null;if(best===null){O={...s,lean:20};calc()}draw();if(best===null)$('ver').textContent='側傾到 20° 仍不夠，需要拐杖或其他支撐。';else $('ver').textContent=`上身側傾到 ${best}° 就撐得住了，這就是代償。`}
function draw(){
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===tab));
 if(tab==='lever'){P.innerHTML=`<h2>左腳單腳站，外展肌要多用力？</h2><div class="pre">${PRE.map(p=>`<button data-pre="${p[0]}">${p[1]}</button>`).join('')}</div>
  <div class="fb"><div><span>外展肌拉力 <small id="fFs"></small></span><b id="fF"></b> 倍體重<div class="tr"><i id="fFb" style="background:#c8281a"></i><u id="fC" title="外展肌上限"></u></div></div><div><span>髖關節壓力 <small id="fJs"></small></span><b id="fJ"></b> 倍體重<div class="tr"><i id="fJb" style="background:#1f6fb2"></i></div></div></div>
  <p class="ver" id="ver" role="status"></p><p><button class="pri" id="fix" hidden>讓上身自己代償</button></p>
  <div class="ctl">${SL.map(([k,n,a,b])=>`<label><span>${n} <b id="o${k}"></b></span><input type="range" id="s${k}" min="${a}" max="${b}" value="${k==='cap'?cap*10:O[k]}"></label>`).join('')}<div><span>重物提在</span><br><div class="seg">${[['L','左手（同側）'],['R','右手（對側）']].map(([v,n])=>`<button data-side="${v}" aria-pressed="${O.side===v}">${n}</button>`).join('')}</div></div></div>
  <p id="arms" class="src" style="padding:0"></p><div id="why"></div><div class="use"><h3>數字怎麼看</h3><p>植入物實測，單腳站的髖關節壓力略低於 2.38 倍體重；本模型偏高，只適合比較變化。拐杖與提重物的肌電研究是在走路時測量，本模型是靜止站立。（${rl(REF.berg01)}）</p></div>`;out()}
 if(tab==='actions')P.innerHTML=act?`<button class="back" data-b>← 所有動作</button><h2>${act.t}</h2><p>${act.sub}</p>${act.vr?`<div class="seg">${act.vr.map((v,i)=>`<button data-w="${i}" aria-pressed="${vari===i}">${v}</button>`).join('')}</div>`:''}
  <div class="play"><button id="pp">${playing?'暫停':'播放'}</button><input type="range" id="time" min="0" max="999" value="${T*1000}" aria-label="動作進度"></div>${GA}<p class="act" id="now"></p>
  ${act.arms?`<h3>旋轉力臂（mm）</h3><div class="ax"><span>← 外旋</span><span>內旋 →</span></div><div id="rot"></div>`:''}
  <ol class="ph">${act.ph.map(p=>`<li><b>${pick(p[1])}</b>${pick(p[2])}</li>`).join('')}</ol><h3>證據怎麼說</h3><p>${act.txt}</p>${act.x?`<p>${act.x}</p>`:''}${src(act.r)}`:
  `<h2>八個考驗水平的動作</h2><p>播放或拖曳時間軸。發紅並有光點流動的肌肉正在出力，黃球是全身重心。</p>${['左右水平','前後水平','旋轉水平'].map((n,i)=>`<h3>${n}</h3><ul class="list">${ACT.filter(a=>a.plane===i).map(a=>`<li><button data-k="${a.id}">${dot('#c8402c')}<span>${a.t}<small>${a.sub}</small></span></button></li>`).join('')}</ul>`).join('')}`;
 if(tab==='links')P.innerHTML=link?`<button class="back" data-b>← 所有搭檔</button><h2>${link.t}</h2><span class="tag">${dot(TYPE[link.k].c)}${TYPE[link.k].n}</span><span class="tag">證據：${link.lv}</span>
  <div class="cmp"><div><h3>常見的說法</h3><p>${link.old}</p></div><div><h3>研究的補充</h3><p>${link.now}</p></div></div><div class="use"><h3>教學與臨床意義</h3><p>${link.use}</p></div>${src(link.r)}<p><button class="pri" data-n>下一組搭檔</button></p>`:
  `<h2>九組髖部搭檔</h2><p>骨盆能停在水平，靠的是肌肉互相抵銷與接力。</p><ul class="list">${LINK.map(l=>`<li><button data-k="${l.id}">${dot(TYPE[l.k].c)}<span>${l.t}<small>${TYPE[l.k].n}，證據${l.lv}</small></span></button></li>`).join('')}</ul>`;
 if(tab==='atlas'){const it=mus&&IT[mus],rel=mus?LINK.filter(l=>[...l.a,...l.b].includes(mus)):[],ra=mus?ACT.filter(a=>a.f.flat().includes(mus)):[],am=mus&&ARM[mus+'L'];
  P.innerHTML=it?`<button class="back" data-b>← 所有肌肉</button><h2>${it.n}</h2><p>${it.e}</p><dl><dt>起點</dt><dd>${it.o}</dd><dt>止點</dt><dd>${it.i}</dd><dt>神經</dt><dd>${it.v}</dd><dt>功能</dt><dd>${it.f}</dd></dl>${it.note?`<div class="use"><p>${it.note}</p></div>`:''}
  ${am?`<h3>站立時的力臂（mm，左側模型）</h3>${[['外展','內收'],['屈髖','伸髖'],['內旋','外旋']].map((n,i)=>dv(n[am.m[i]>0?0:1],am.m[i],75)).join('')}`:''}
  ${rel.length?`<h3>它的搭檔</h3><ul class="list">${rel.map(l=>`<li><button data-r="${l.id}">${dot(TYPE[l.k].c)}<span>${l.t}</span></button></li>`).join('')}</ul>`:''}${ra.length?`<h3>它參與的動作</h3><ul class="list">${ra.map(a=>`<li><button data-ac="${a.id}">${dot('#c8402c')}<span>${a.t}</span></button></li>`).join('')}</ul>`:''}${src(it.r)}`:
  `<h2>認識髖部肌肉</h2><p>點模型或名稱，查看附著點、神經、功能與力臂。</p>${Object.entries(GR).map(([g,n])=>`<h3>${n}</h3><ul class="list">${Object.entries(IT).filter(([,i])=>i.g===g).map(([k,i])=>`<li><button data-k="${k}">${dot(i.c)}<span>${i.n}<small>${i.e}</small></span></button></li>`).join('')}</ul>`).join('')}`}
 if(tab==='quiz'){const q=quiz.q;P.innerHTML=`<h2>${q.k?'發紅的是哪塊肌肉？':q.t}</h2><p>已答 ${quiz.n} 題，答對 ${quiz.ok} 題</p><div class="opt">${q.o.map((o,i)=>`<button data-a="${i}" ${quiz.ans!==null?'disabled':''} class="${quiz.ans===null?'':i===q.c?'ok':i===quiz.ans?'no':''}">${o}</button>`).join('')}</div>${quiz.ans!==null?`<div class="use" role="status"><h3>${quiz.ans===q.c?'答對了':'答案是「'+q.o[q.c]+'」'}</h3><p>${q.x}</p></div><p><button class="pri" data-q>下一題</button> ${q.go?`<button data-go="${q.go}">在模型上看</button>`:''}</p>`:''}`}
 bars()}
const shuf=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);let pool=[],qi=0,lastK='';
function nextQ(){let q;if(qi++%2===0){if(!pool.length)pool=shuf(QZ);const z=pool.pop(),o=shuf(z[1]);q={t:z[0],o,c:o.indexOf(z[1][0]),x:z[2],go:z[3]}}
 else{const ks=Object.keys(IT).filter(k=>!IT[k].fascia),k=shuf(ks.filter(x=>x!==lastK))[0],o=shuf([k,...shuf(ks.filter(x=>x!==k)).slice(0,3)]);lastK=k;q={k,o:o.map(x=>IT[x].n),c:o.indexOf(k),x:`${IT[k].n}：${IT[k].f}。`}}
 quiz.q=q;quiz.ans=null;draw();apply();view(q.k?mview(q.k):'front')}
const mview=k=>({gm:'side',gn:'side',tf:'side',it:'side',gx:'back',hs:'back',pi:'backdeep',oi:'backdeep',ge:'backdeep',qf:'backdeep',oe:'front',ql:'back',es:'back',lv:'inner'})[k]||'front';
function hash(t){try{history.replaceState(null,'','#'+t)}catch(e){}}
function go(t){tab=t;link=act=mus=null;hash(t);if(t==='quiz'&&!quiz.q)return nextQ();draw();apply();view(t==='lever'?'frontlow':t==='quiz'&&quiz.q.k?mview(quiz.q.k):'front')}
function openLink(id){tab='links';link=LINK.find(l=>l.id===id);act=mus=null;draw();apply();view(link.view);up()}
function openAct(id){tab='actions';act=ACT.find(a=>a.id===id);link=mus=null;T=still?.5:0;vari=0;playing=!still;draw();apply();view(id==='hinge'?'sidefull':act.view);up()}
function openMus(k){tab='atlas';mus=k;link=act=null;draw();apply();view(mview(k));up()}
function up(){const y=$('stage').parentElement.getBoundingClientRect().top;if(y<-innerHeight*.6||y>innerHeight*.5||innerWidth<=900&&y<-20)scrollTo({top:Math.max(0,scrollY+y-(innerWidth>900?92:0)),behavior:still?'auto':'smooth'})}
document.querySelector('nav').onclick=e=>{const t=e.target.dataset.t;if(t)go(t)};
const TABS=['lever','actions','links','atlas','quiz'];addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(TABS.includes(h)&&h!==tab)go(h)});
P.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if('b'in d)go(tab);else if('n'in d)openLink(LINK[(LINK.indexOf(link)+1)%LINK.length].id);else if(d.r)openLink(d.r);else if(d.ac)openAct(d.ac);
 else if(d.pre){if(AB)setPre(d.pre)}else if(b.id==='fix')fix();else if(d.side){O.side=d.side;pre=null;if(AB)calc();draw()}
 else if(d.w){vari=+d.w;T=still?.55:.02;draw();apply()}else if(b.id==='pp'){playing=!playing;b.textContent=playing?'暫停':'播放'}
 else if(d.k){tab==='links'?openLink(d.k):tab==='actions'?openAct(d.k):openMus(d.k)}
 else if(d.a){quiz.ans=+d.a;quiz.n++;if(quiz.ans===quiz.q.c)quiz.ok++;draw()}else if('q'in d)nextQ();
 else if(d.go){if(d.go[0]==='@'){go('lever');setPre(d.go.slice(1))}else LINK.some(l=>l.id===d.go)?openLink(d.go):openAct(d.go)}};
P.oninput=e=>{const i=e.target.id,v=+e.target.value;if(i==='time'){playing=false;$('pp').textContent='播放';T=v/1000}else if(i==='scap'){cap=v/10;out()}else if(i[0]==='s'&&AB){O[i.slice(1)]=v;pre=null;calc();out()}};

// ---------- 啟動 ----------
const h0=location.hash.slice(1);if(TABS.includes(h0))tab=h0;if(tab==='quiz')nextQ();else draw();
(async()=>{try{let D=window.MESH;if(!D){const r=await fetch('mesh.json'),n=r.body.getReader(),c=[];let g=0;for(;;){const{done,value}=await n.read();if(done)break;c.push(value);g+=value.length;$('wt').textContent=`正在載入髖部模型… ${(g/1e6).toFixed(1)} MB`}D=JSON.parse(await new Blob(c).text())}
 init(D);draw();apply();view(tab==='lever'?'frontlow':tab==='quiz'&&quiz.q.k?mview(quiz.q.k):'front')}catch(e){console.error(e);if($('wt'))$('wt').textContent='此瀏覽器無法顯示 3D 模型，右側的文字內容仍可使用。'}})();
}
