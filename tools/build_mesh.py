"""由 BodyParts3D STL 產生髖關節教具的 mesh.json。
用法：python -I build_mesh.py <parts.txt> <輸出 mesh.json> <stl 資料夾> [更多 stl 資料夾]
肌肉權重：貼著骨頭的頂點固定在該骨，其餘以調和場內插。力臂：取肌纖維最靠近股骨頭中心的一段計算。"""
import sys,os,json,base64,numpy as np,trimesh,fast_simplification as fs
from scipy.sparse import coo_matrix,diags
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
PT,OUT,*DS=sys.argv[1:]
name={}
for l in open(PT):
    a=l.rstrip('\n').split('\t')
    if len(a)>1: name[a[1]]=a[0]
def raw(n):
    p=next(q for q in(os.path.join(d,name[n]+'.stl') for d in DS) if os.path.exists(q))
    m=trimesh.load(p); m.merge_vertices(); return m
RAW={}
def dec(n,t,keep=False):
    m=raw(n); v0=np.array(m.vertices)
    if keep: RAW[n]=v0[::3]
    v,f=np.asarray(m.vertices,np.float32),np.asarray(m.faces,np.int32)
    if len(f)>t: v,f=fs.simplify(v,f,target_reduction=1-t/len(f))
    m=trimesh.Trimesh(v,f,process=True); c=m.split(only_watertight=False)
    if len(c)>1:
        big=max(len(x.faces) for x in c); m=trimesh.util.concatenate([x for x in c if len(x.faces)>max(8,big*.03)])
    o=((v0<m.bounds[0]-4)|(v0>m.bounds[1]+4)).any(1).mean(); assert o<.02,(n,o)
    return m
cat=trimesh.util.concatenate; G={};PARTS={}
O='first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split()
G['skull']=cat([dec(n,t) for n,t in[('frontal bone',500),('occipital bone',500),('sphenoid bone',300),('mandible',500)]+[(f'{s} {b}',t) for s in('left','right') for b,t in(('temporal bone',250),('parietal bone',300),('zygomatic bone',110),('maxilla',300))]])
V=[('atlas',160),('axis',160)]+[(f'{o} cervical vertebra',150) for o in O[2:7]]+[(f'{o} thoracic vertebra',260) for o in O]+[(f'{o} lumbar vertebra',900) for o in O[:5]]
dk=[(n,110) for n in name if n.startswith('intervertebral disk of') and any(n.endswith(x) for x in('thoracic vertebra','lumbar vertebra')) and any(os.path.exists(os.path.join(d,name[n]+'.stl')) for d in DS)]
G['spine']=cat([dec(*x) for x in V+dk])
G['ribs']=cat([dec(f'{s} {o} rib',150) for s in('left','right') for o in O]+[dec('manubrium',200),dec('body of sternum',200)])
G['pelvis']=cat([dec('left hip bone',7000,1),dec('right hip bone',7000,1),dec('sacrum',4500,1)])
FT=lambda s:[(f'{s} calcaneus',260),(f'{s} talus',200),(f'navicular bone of {s} foot',90),(f'{s} cuboid bone',100)]+[(f'{s} {c} cuneiform bone',70) for c in('medial','intermediate','lateral')]+[(f'{s} {o} metatarsal bone',100) for o in O[:5]]+[(f'{p} phalanx of {s} {t} toe',50) for p in('proximal','middle','distal') for t in('big','second','third','fourth','little') if (p,t)!=('middle','big')]
Z=lambda b,lo,hi:('z',b,lo,hi)      # 固定高度帶
C=lambda b,lo=-9,hi=9999,d=5:('c',b,lo,hi,d)  # 貼骨處
P,T,S,F=0,1,4,3
MUS=dict(
 gm=([('gluteus medius',3000)],[C(P),C(F)],'fan'),gn=([('gluteus minimus',2000)],[C(P),C(F)],'fan'),
 tf=([('tensor fasciae latae',1100)],[C(P,850),Z(F,0,775)],'ax'),it=([('iliotibial tract',3200)],[C(P,860),Z(F,480,740),Z(S,0,385)],'ax'),
 gx=([('gluteus maximus',4200)],[C(P),C(F)],(.72,-.2,-.66)),pi=([('piriformis',1600)],[C(P),C(F)],'ax'),
 oi=([('obturator internus',2400)],[C(P,d=4),C(F,d=4)],'ax'),oe=([('obturator externus',1500)],[C(P),C(F)],'ax'),
 ge=([('gemellus superior',700),('gemellus inferior',900)],[C(P),C(F)],'ax'),qf=([('quadratus femoris',1200)],[C(P),C(F)],'ax'),
 ia=([('iliacus',2200)],[C(P,820),C(F,0,775)],'fan'),ps=([('psoas major',2200)],[Z(T,1070,9999),Z(P,880,925),C(F,0,775)],'ax'),
 rf=([('rectus femoris',1900)],[C(P,825),Z(F,500,700),Z(S,0,372)],'ax'),sa=([('sartorius',1700)],[C(P,870),Z(F,500,720),Z(S,0,350)],'ax'),
 pe=([('pectineus',1100)],[C(P,785),C(F,0,770)],'add'),al=([('adductor longus',1300)],[C(P,770),C(F,0,730)],'add'),ab=([('adductor brevis',1200)],[C(P,770),C(F,0,770)],'add'),
 am=([('adductor magnus',2800),('adductor minimus',900)],[C(P,740),C(F,0,770)],'add'),gr=([('gracilis',1300)],[C(P,745),Z(F,500,650),Z(S,0,345)],'ax'),
 hs=([('semitendinosus',1200),('semimembranosus',1400),('long head of # biceps femoris',1400)],[C(P,735),Z(F,480,640),Z(S,0,390)],'ax'),
 ql=([('quadratus lumborum',1200)],[C(P,0,975),Z(T,1060,9999)],'ax'),es=([('longissimus thoracis',2200),('iliocostalis lumborum',1900)],[Z(P,0,930),Z(T,1085,9999)],'ax'),
 ra=([('rectus abdominis',1700)],[Z(P,0,845),Z(T,1085,9999)],'ax'),lv=([('pubococcygeus',1500),('puborectalis',1200),('iliococcygeus',1300)],[Z(P,0,9999)],None))
def nm(s,n): return n.replace('#',s) if '#' in n else f'{s} {n}'
for a,s in(('L','left'),('R','right')):
    G['fe'+a]=dec(f'{s} femur',6000,1); G['tb'+a]=cat([dec(f'{s} tibia',1200),dec(f'{s} fibula',500)]); G['pt'+a]=dec(f'{s} patella',260)
    G['ft'+a]=cat([dec(*x) for x in FT(s)])
    for k,(l,_,_) in MUS.items(): PARTS[k+a]=[dec(nm(s,n) if nm(s,n) in name else next(q for q in name if n in q and s in q),t) for n,t in l]
def head(s):
    f=RAW[f'{s} femur']; f=f[(np.abs(f[:,0])<98)&(f[:,2]>800)]; A=np.c_[2*f,np.ones(len(f))]; c=np.linalg.lstsq(A,(f**2).sum(1),rcond=None)[0]
    return c[:3],float(np.sqrt(c[3]+(c[:3]**2).sum()))
HC={a:head(s) for a,s in(('L','left'),('R','right'))}; print('head',HC)
KP=cKDTree(np.vstack([RAW[n] for n in('left hip bone','right hip bone','sacrum')])); KF={a:cKDTree(RAW[f'{s} femur']) for a,s in(('L','left'),('R','right'))}
def lap(m):
    n=len(m.vertices); e=m.edges_unique; w=1/(np.linalg.norm(m.vertices[e[:,0]]-m.vertices[e[:,1]],axis=1)+1e-3)
    A=coo_matrix((np.r_[w,w],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr()
    return (diags(np.asarray(A.sum(1)).ravel()+1e-7)-A).tocsr()
def solve(m,fix):  # fix: 每頂點固定類別，-1 為自由；回傳各類別的調和權重
    L=lap(m); fr=np.where(fix<0)[0]; fx=np.where(fix>=0)[0]; cl=sorted(set(fix[fx])); W=np.zeros((len(fix),len(cl)))
    for j,c in enumerate(cl): W[fix==c,j]=1
    if len(fr):
        lu=splu(L[fr][:,fr].tocsc()); W[fr]=lu.solve(-(L[fr][:,fx]@W[fx]))
    W=np.clip(W,0,1); return cl,W/(W.sum(1,keepdims=True)+1e-12)
def weights(k,m):
    a=k[-1]; v=m.vertices; dp=KP.query(v)[0]; df=KF[a].query(v)[0]; fix=-np.ones(len(v),int)
    for r in MUS[k[:-1]][1]:
        if r[0]=='z': q=(v[:,2]>=r[2])&(v[:,2]<=r[3])
        else:
            d,o=(dp,df) if r[1]==P else (df,dp); q=(d<r[4])&(d<=o)&(v[:,2]>=r[2])&(v[:,2]<=r[3])
            if q.sum()<4: zz=(v[:,2]>=r[2])&(v[:,2]<=r[3]); q=zz&(d<=np.quantile(d[zz],.06)); print('fallback',k,r,d[zz].min().round(1))
        fix[q]=r[1]
    cl,W=solve(m,fix); return fix,cl,W
def grad(m,u):
    tri=m.vertices[m.faces]; uf=u[m.faces]; n=m.face_normals
    return (np.cross(n,tri[:,2]-tri[:,1])*uf[:,[0]]+np.cross(n,tri[:,0]-tri[:,2])*uf[:,[1]]+np.cross(n,tri[:,1]-tri[:,0])*uf[:,[2]])/(2*m.area_faces[:,None]+1e-9)
def trace(m,u,N,step=3.0,mx=190,seed=1):
    g=grad(m,u); n=m.face_normals; ar=m.area_faces; c=m.triangles_center; kd=cKDTree(c); rng=np.random.default_rng(seed); out=[]
    for f in rng.choice(len(c),N,p=ar/ar.sum()):
        L=[]
        for sg in(-1,1):
            p=c[f].copy(); q=[]; last=None
            for _ in range(mx):
                d,i=kd.query(p,k=6); w=1/(d+.3); v=(g[i]*w[:,None]).sum(0); nn=(n[i]*w[:,None]).sum(0); nn/=np.linalg.norm(nn)+1e-9; l2=np.linalg.norm(v)
                if l2<1e-7: break
                v=sg*v/l2; v-=nn*v.dot(nn); v/=np.linalg.norm(v)+1e-9
                if last is not None and v.dot(last)<-.2: break
                last=v; p=p+v*step; d,i=kd.query(p); p=p-n[i]*((p-c[i]).dot(n[i]))
                if d>12: break
                q.append(p+n[i]*.6); uu=u[m.faces[i]].mean()
                if uu<.03 or uu>.97: break
            L.append(q)
        l=L[0][::-1]+L[1]
        if len(l)>=6:
            a=np.array(l)
            for _ in range(6): a[1:-1]=(a[:-2]+2*a[1:-1]+a[2:])/4
            _,i=kd.query(a); a+=n[i]*np.maximum(0,.9-((a-c[i])*n[i]).sum(1))[:,None]*.9
            out.append(a[::3] if len(a)>18 else a[::2])
    return out
WT={};FL={};LW={};ARM={}
for k,ps in PARTS.items():
    kind=MUS[k[:-1]][2]; I=[];W=[];FL[k]=[];LW[k]=[];mom=[];ends=[]
    for m in ps:
        fix,cl,w=weights(k,m); w3=np.zeros((len(w),3));i3=np.zeros((len(w),3),int); w3[:,:len(cl)]=w; i3[:,:len(cl)]=cl; I.append(i3);W.append(w3)
        if not kind: continue
        v=m.vertices; hi=v[fix==max(cl)].mean(0); lo=v[fix==min(cl)].mean(0) if min(cl)==P or k[:2]!='ps' else v[fix==1].mean(0)
        if k[:2]=='ps': lo=v[fix==1].mean(0)
        if k[:2] in('ql','es','ra'): lo,hi=v[fix==0].mean(0),v[fix==1].mean(0)
        d=(hi-lo)/np.linalg.norm(hi-lo); x=(v-lo)@d; f=-np.ones(len(v),int)
        if isinstance(kind,tuple):  # 指定纖維走向
            q=v@(np.array(kind)*[1 if k[-1]=='L' else -1,1,1]); f[q<=np.quantile(q,.14)]=0; f[q>=np.quantile(q,.92)]=1
        elif kind=='fan': r=np.linalg.norm(v-hi,axis=1); f[r>=np.quantile(r,.86)]=0; f[r<=np.quantile(r,.05)]=1
        elif kind=='add': r=np.linalg.norm(v-lo,axis=1); f[fix==3]=1; f[r<=np.quantile(r,.06)]=0
        else: f[x<=np.quantile(x,.05)]=0; f[x>=np.quantile(x,.95)]=1
        if isinstance(kind,tuple): lo_,hi_=np.quantile(q,[.03,.97]); u=np.c_[q,np.clip((q-lo_)/(hi_-lo_),0,1)]  # 近平行肌束：直接沿走向
        else: c2,u=solve(m,f)
        ls=trace(m,u[:,1],max(18,int(np.sqrt(m.area)/3.0))); kd=cKDTree(v)
        for l in ls:
            j=kd.query(l)[1]; FL[k].append(l); LW[k].append((i3[j],w3[j]))
            if k[:2] in('ql','es','ra','it','lv'): continue
            h=HC[k[-1]][0]; sg=np.r_[0,np.cumsum(np.linalg.norm(np.diff(l,axis=0),axis=1))]; mg=min(28,.15*sg[-1]); q=np.linalg.norm(l-h,axis=1)+1e4*((sg<mg)|(sg>sg[-1]-mg)); j=int(np.argmin(q)); a=int(np.searchsorted(sg,max(0,sg[j]-30))); b=min(len(l)-1,int(np.searchsorted(sg,sg[j]+30))); t=l[a]-l[b]; t/=np.linalg.norm(t)  # 拉股骨朝起點
            M=np.cross(l[j]-h,t); s=1 if k[-1]=='L' else -1; mom.append([-M[1]*s,-M[0],-M[2]*s]); ends.append(np.r_[l[0],l[-1]])
    G[k]=trimesh.util.concatenate(ps); WT[k]=(np.vstack(I),np.vstack(W))
    if mom: ARM[k]=dict(m=np.median(mom,0).round(1).tolist(),e=np.mean(ends,0).round(1).tolist())
# 主要作用方向須與解剖學一致（軸：0 外展、1 屈髖、2 內旋；正負為方向）
for k,ax,g in[('gm',0,1),('gn',0,1),('tf',0,1),('tf',1,1),('gx',1,-1),('gx',2,-1),('pi',2,-1),('oi',2,-1),('ge',2,-1),('qf',2,-1),('oe',2,-1),('ia',1,1),('ps',1,1),('rf',1,1),('sa',1,1),('pe',0,-1),('al',0,-1),('ab',0,-1),('am',0,-1),('gr',0,-1),('hs',1,-1)]:
    for a in 'LR': assert ARM[k+a]['m'][ax]*g>5,(k+a,ARM[k+a]['m'])
for k in MUS:
    if k+'L' in ARM: d=np.abs(np.array(ARM[k+'L']['m'])-ARM[k+'R']['m']).max(); print('左右差>12' if d>12 else '',k if d>12 else '',end='')
print('\n力臂 mm [外展+,屈髖+,內旋+]')
for k in ARM: print(k,ARM[k]['m'],end='  ')
mn=np.array([-220,-260,-20.]);sc=1720.
Q=lambda v:np.clip((np.asarray(v)-mn)/sc*65535,0,65535).round().astype('<u2'); buf=bytearray();idx={}
def put(a):
    while len(buf)%4: buf.append(0)
    o=len(buf);buf.extend(a.tobytes());return o
def pw(i,w):
    q=np.clip((w*255).round(),0,255).astype('u1'); return put(np.hstack([i.astype('u1'),q]))
for k,m in G.items():
    assert len(m.vertices)<65536; idx[k]=dict(v=put(Q(m.vertices)),nv=len(m.vertices),f=put(np.asarray(m.faces).astype('<u2')),nf=len(m.faces))
    if k in WT: assert len(WT[k][0])==len(m.vertices); idx[k]['w']=pw(*WT[k])
    if FL.get(k): idx[k]['l']=put(Q(np.vstack(FL[k])));idx[k]['ln']=[len(x) for x in FL[k]];idx[k]['lw']=pw(np.vstack([x[0] for x in LW[k]]),np.vstack([x[1] for x in LW[k]]))
json.dump(dict(mn=mn.tolist(),sc=sc,arm=ARM,head={a:[*HC[a][0].round(1).tolist(),round(HC[a][1],1)] for a in HC},idx=idx,b=base64.b64encode(bytes(buf)).decode()),open(OUT,'w'),separators=(',',':'))
print('\nMB',len(buf)*4/3e6,'faces',sum(len(m.faces) for m in G.values()))
