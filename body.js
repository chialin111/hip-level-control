// 骨架、姿勢、重心與單腳站靜力學。座標：x+ 為身體左側、y− 為前方、z 向上，單位 mm
// 骨塊：0 骨盆 1 胸廓 2 頭 3-5 左大腿、小腿、足 6-8 右
const rad=Math.PI/180,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const J={};for(const[s,g]of[['L',1],['R',-1]]){const h=V(80.5*g,-93,820),a=V(75*g,-62,58);J['H'+s]=h;J['A'+s]=a;J['K'+s]=h.clone().lerp(a,(820-412)/(820-58))}
const LUM=V(0,-75,1000),NEK=V(0,-72,1425);
const BM=Array.from({length:9},()=>new THREE.Matrix4());
const about=(m,from,to)=>new THREE.Matrix4().makeTranslation(to.x,to.y,to.z).multiply(m).multiply(new THREE.Matrix4().makeTranslation(-from.x,-from.y,-from.z));
// 前傾 p、左傾 r、左轉 y（度）
const eul=(p,r,y=0)=>new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(p*rad,r*rad,y*rad,'ZYX'));
const frame=u=>{const f=V(0,-1,0);f.addScaledVector(u,-f.dot(u)).normalize();return new THREE.Matrix4().makeBasis(V(0,0,0).crossVectors(f,u),f,u)};
function leg(s,i,H,A){const H0=J['H'+s],K0=J['K'+s],A0=J['A'+s],a=H0.distanceTo(K0),b=K0.distanceTo(A0),d=Math.min(a+b-.001,H.distanceTo(A)),u=A.clone().sub(H).normalize();
 const p=(a*a-b*b+d*d)/(2*d),h=Math.sqrt(Math.max(0,a*a-p*p));let f=V(0,-1,0);f.addScaledVector(u,-f.dot(u)).normalize();
 const K=H.clone().addScaledVector(u,p).addScaledVector(f,h),A2=H.clone().addScaledVector(u,d);
 // 大腿骨架以膝朝前為準；屈髖接近水平時仍連續
 const fr=v=>{const x=V(1,0,0);x.addScaledVector(v,-x.dot(v)).normalize();return new THREE.Matrix4().makeBasis(x,V(0,0,0).crossVectors(v,x),v)};
 const rot=(p0,q0,p1,q1)=>fr(q1.clone().sub(p1).normalize()).multiply(fr(q0.clone().sub(p0).normalize()).transpose());
 BM[i].copy(about(rot(H0,K0,H,K),H0,H));BM[i+1].copy(about(rot(K0,A0,K,A2),K0,K));return A2}
// 體節質量比例（Winter 常用值；手臂併入軀幹）
const SEG=[[.142,0,V(0,-86,905)],[.455,1,V(0,-84,1205)],[.081,2,V(0,-92,1520)]];
for(const[s,o]of[['L',3],['R',6]])SEG.push([.1,o,J['H'+s].clone().lerp(J['K'+s],.433)],[.0465,o+1,J['K'+s].clone().lerp(J['A'+s],.433)],[.0145,o+2,V(J['A'+s].x*1.3,-110,25)]);
const com=V(0,0,0),HAND={L:V(205,-85,1330),R:V(-205,-85,1330)};
function pose(q){const st=q.st||'L',sw=st==='L'?'R':'L';
 const A=J['A'+st],H0=J['H'+st],H=H0.clone().sub(A).applyMatrix4(eul(q.ap||0,q.ar||0)).multiplyScalar(1-(q.bend||0)).add(A);
 const pel=about(eul(q.pp||0,q.pr||0,q.py||0),H0,H);BM[0].copy(pel);
 BM[1].copy(about(eul(q.tp||0,q.tr||0,q.ty||0),LUM,LUM.clone().applyMatrix4(pel)));
 BM[2].copy(about(eul(q.hp||0,q.hr||0),NEK,NEK.clone().applyMatrix4(BM[1])));
 leg(st,st==='L'?3:6,H,A);BM[st==='L'?5:8].identity();
 const f=q.fR||[0,0,0,0],A1=J['A'+sw].clone().add(V(f[0],f[1],f[2])),A2=leg(sw,sw==='L'?3:6,J['H'+sw].clone().applyMatrix4(pel),A1);
 BM[sw==='L'?5:8].copy(about(eul(f[3]||0,0),J['A'+sw],A2));
 com.set(0,0,0);for(const[m,i,c]of SEG)com.addScaledVector(c.clone().applyMatrix4(BM[i]),m);
 if(q.load){const h=hand(q.load.s);com.addScaledVector(h,q.load.m).multiplyScalar(1/(1+q.load.m))}
 return com}
const hand=s=>{const h=HAND[s].clone().applyMatrix4(BM[1]);h.x+=s==='L'?55:-55;h.z-=600;return h};
const c0={x:0,y:0};pose({});c0.x=com.x;c0.y=com.y;
// 反推踝角，讓重心落在 com=[往前 mm（相對站立中點）, 左右 x mm]
function solve(q){if(!q.com)return pose(q);const q2={ap:0,ar:0,...q};for(let n=0;n<7;n++){pose(q2);q2.ap+=((com.y-c0.y)+(q.com[0]-18))/900/rad;q2.ar+=(q.com[1]-com.x)/900/rad}Object.assign(q,q2);return pose(q2)}
// 單腳站（左腳）額狀面靜力平衡。回傳力以體重為單位
// ab：網格量得的外展肌平均起點、止點與站立姿勢力臂
function lever(o,ab){const c=o.cane||0,m=o.load||0,M=1+m,foot=J.AL.x+6;
 const q={fR:[14,60,95,16],pr:o.tilt||0,tr:o.lean||0,hr:0,load:m?{s:o.side||'R',m}:null,com:[18,foot]};
 let cx=0;for(let n=0;n<4;n++){solve(q);cx=hand('R').x;q.com=[18,((M-c)*foot+c*cx)/M]}solve(q);
 const h=J.HL.clone().applyMatrix4(BM[0]);let w=0,mx=0;
 SEG.forEach(([k,i,p])=>{if(i>=3&&i<=5)return;const x=p.clone().applyMatrix4(BM[i]).x;w+=k;mx+=k*x});
 if(m){const x=hand(q.load.s).x;w+=m;mx+=m*x}
 const bx=mx/w,db=h.x-bx,dc=h.x-cx,a=ab.o.clone().applyMatrix4(BM[0]),b=ab.i.clone().applyMatrix4(BM[3]);
 const per=(a,b,h)=>{const dx=a.x-b.x,dz=a.z-b.z;return Math.abs((h.x-b.x)*dz-(h.z-b.z)*dx)/Math.hypot(dx,dz)};
 const da=ab.arm*per(a,b,h)/per(ab.o,ab.i,J.HL),F=Math.max(0,(w*db-c*dc)/da),u=a.clone().sub(b);u.y=0;u.normalize();
 const jx=-u.x*F,jz=-u.z*F-(w-c); // 骨盆所受外展肌拉力（朝大轉子）與重量的合力，即股骨頭承受的壓力
 return{q,F,J:Math.hypot(jx,jz),jd:V(jx,0,jz).normalize(),db,da,bx,h,a,b,u,w,cx,dc,ang:Math.atan2(Math.abs(jx),-jz)/rad}}
if(typeof module!=='undefined')module.exports={lever,solve,pose,BM,J,com,hand,V,SEG};
