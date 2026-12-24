import sys; sys.path.insert(0,'/tmp/b3d'); from common import *; import numpy as np, mh; from face import *; from skimage import measure; from mathutils.bvhtree import BVHTree
A=np.array; BS=1
def cap(P,a,b,r1,r2):
    a,b=A(a,float),A(b,float); ab=b-a; t=np.clip(((P-a)@ab)/(ab@ab),0,1); return np.linalg.norm(P-a-t[...,None]*ab,axis=-1)-(r1+(r2-r1)*t),t
def ell(P,c,r): q=(P-A(c))/A(r); k=np.linalg.norm(q,axis=-1); return (k-1)*min(r)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def rbox(P,c,s,r): q=np.abs(P-A(c))-A(s)+r; return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def march(name,f,lo,hi,h,m,sub=0,smooth=3):
    ax=[np.arange(l,u+h,h) for l,u in zip(lo,hi)]; P=np.stack(np.meshgrid(*ax,indexing='ij'),-1); D=f(P); v,fa,_,_=measure.marching_cubes(D,0,spacing=(h,h,h)); v+=A(lo); o=obj(name,v.tolist(),fa[:,::-1].tolist(),m,True)
    if smooth: s=o.modifiers.new('s','SMOOTH'); s.iterations=smooth; s.factor=.5
    return o
def cloth(col,weave=60,rough=.85,sheen=.3,name='cloth',glow=None,fold=.35):
    m,n,l,b=mat(name); tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=1.3,Detail=6); l.new(tc.outputs['Object'],nz.inputs['Vector']); r=ramp(n,[(.3,tuple(x*.82 for x in col)),(.7,tuple(min(1,x*1.1) for x in col))]); l.new(nz.outputs['Fac'],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; b.inputs['Sheen Weight'].default_value=sheen
    w1=node(n,'ShaderNodeTexWave',Scale=weave,Distortion=.6); w1.bands_direction='DIAGONAL'; l.new(tc.outputs['Object'],w1.inputs['Vector']); b1=node(n,'ShaderNodeBump',Strength=.16,Distance=.012*BS); l.new(w1.outputs['Fac'],b1.inputs['Height'])
    f=node(n,'ShaderNodeTexNoise',Scale=1.5,Detail=3,Roughness=.45); f.inputs['Distortion'].default_value=1.2; l.new(tc.outputs['Object'],f.inputs['Vector']); b2=node(n,'ShaderNodeBump',Strength=fold,Distance=.4*BS); l.new(f.outputs['Fac'],b2.inputs['Height']); l.new(b1.outputs[0],b2.inputs['Normal']); l.new(b2.outputs[0],b.inputs['Normal']); return m
def folds(P,seed,amp=.035,sc=1.6):
    q=P*sc+seed; return amp*(np.sin(q[...,0]*2.1+np.sin(q[...,2]*1.7+seed)*1.6)*np.sin(q[...,2]*3.1+np.sin(q[...,0]*1.9+q[...,1]*1.3)*1.4))
def limb(P,a,b,c,r,seed,amp=.05): # two bones with bunching at the joint and the cuff
    d1,t1=cap(P,a,b,r[0],r[1]); d2,t2=cap(P,b,c,r[1],r[2]); d=smin(d1,d2,.18); j=np.exp(-((1-t1)/.28)**2)*(t2<=0)+np.exp(-(t2/.3)**2)*(t1>=1)+.9*np.exp(-((1-t2)/.22)**2)*(t1>=1); L=np.where(t1<1,t1,1+t2); ang=np.arctan2(P[...,1]-A(a)[1],P[...,0]-A(a)[0]); return d-amp*j*np.sin(L*26+np.sin(ang*2+seed)*1.5+seed)
def rot(axis,deg): return np.array(mathutils.Matrix.Rotation(math.radians(deg),3,axis))
def align(u,v): u,v=Vector(u).normalized(),Vector(v).normalized(); return np.array(u.rotation_difference(v).to_matrix())
class Person: pass
def girls(outfit,oarms=None,yarms=None,at=((-.42,.05),(.36,-.12)),z=lambda x,y:0,**kw):
    out=[]; global BS; import face as fc; BS=fc.BS=.11
    for cfg,(x,y),sc,rz,arm in ((OLDER,at[0],.118,14,oarms),(YOUNGER,at[1],.104,-12,yarms)):
        c={**cfg,'outfit':outfit,**kw}
        if outfit=='space': c.update(style='loose' if cfg['style']=='pony' else cfg['style'],len=.75,accent=cfg['jacket'],jacket=(.62,.63,.66),trousers=(.62,.63,.66),boots=(.35,.36,.40))
        if arm: c['arms']=arm
        root,f=person(c); root.scale=(sc,)*3; root.location=(x,y,z(x,y)); root.rotation_euler=(0,0,math.radians(rz)); out.append((root,f))
    return out
def person(cfg):
    before=set(bpy.data.objects); f=face(MIX(cfg['eth'],cfg.get('smile',.55),{**cfg.get('mix',{}),**{f'eyes/{s}-eye-scale-incr':cfg.get('eye',.9) for s in 'lr'}}),cfg['skin'],cfg['iris'],None,look=cfg.get('look',(0,-1,0))); G=f['G']; BB=f['B']; J=lambda k:BB[G['joint-'+k]].mean(0)
    # drop skin that clothing covers: only the head and upper neck stay
    me=f['head'].data; ny=J('neck')[2]; import bmesh; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<ny+.02 or abs(v.co.x)>.9],context='VERTS'); bm.to_mesh(me); bm.free()
    ec=(f['eyes'][0]+f['eyes'][1])/2; headobjs=[o for o in bpy.data.objects if o not in before]
    # ---- hair or scarf, brows, lashes ----
    ev=f['head'].evaluated_get(bpy.context.evaluated_depsgraph_get()); tm=ev.to_mesh(); tree=BVHTree.FromPolygons([v.co[:] for v in tm.vertices],[p.vertices[:] for p in tm.polygons]); C=A([0,ec[1]+1.02,ec[2]+.18])
    def surf(d): h=tree.ray_cast(Vector(C)+Vector(d)*4,-Vector(d)); return np.linalg.norm(A(h[0])-C) if h[0] else 1.0
    rng=np.random.default_rng(cfg.get('seed',1)); hm=hairmat(cfg['hair'],'hair'); bm_=hairmat(tuple(min(1,x*1.1) for x in cfg['hair']),'brow'); lm_=hairmat((.012,.008,.006),'lash')
    def inhair(p): # hairline
        x,y,z=p-C; side=abs(x); line=.44-.10*min(1,(side/.45)**2)-1.5*max(0,side-.52); line-=1.25*max(0,y+.62); line=max(line,-.30 if y<.12 else -.68); return z>line+.02*math.sin(x*31)
    P=[]
    for sx in (-1,1): # brows
        e=f['eyes'][0 if sx>0 else 1]; sx=1 if e[0]>0 else -1
        for _ in range(150):
            u=rng.random(); x=e[0]+sx*(-.17+u*.40); z=e[2]+.215+.040*math.sin(min(1,u*1.25)*math.pi*.62)-.05*max(0,u-.6)*2+rng.normal()*.0125*(1.1-u); h=tree.ray_cast(Vector((x,-6,z)),Vector((0,1,0)))
            if h[0] is None: continue
            p=A(h[0]); d=A([sx*.95,0,.55-1.1*u+rng.normal()*.12]); d/=np.linalg.norm(d); pts=[]
            for t in np.linspace(0,.105,4): q=p+d*t; h2=tree.ray_cast(Vector((q[0],-6,q[2])),Vector((0,1,0))); pts.append([q[0],(h2[0][1] if h2[0] else q[1])-.008-t*.06,q[2]])
            P.append(pts)
    strands('brow',P,bm_,.0040,.3); P=[]
    for sx in ('l','r'): # upper lashes, from the eyelash guide points
        e=f['eyes'][0 if sx=='l' else 1]; vs=BB[G[f'helper-{sx}-eyelashes-1']]; vs2=BB[G[f'helper-{sx}-eyelashes-2']]; allv=np.concatenate([vs,vs2]); up=allv[allv[:,2]>e[2]+.02]; r=f['r']; s_=1 if e[0]>0 else -1
        for _ in range(240):
            u=rng.uniform(-1,1); x=e[0]+u*r*1.12; hit=None
            for z in np.arange(e[2]+r*1.0,e[2]-.01,-.006): # find the lid edge
                h=tree.ray_cast(Vector((x,-6,z)),Vector((0,1,0))); y=h[0][1] if h[0] else 9
                ey=e[1]-math.sqrt(max(0,r*r-(x-e[0])**2-(z-e[2])**2)) if (x-e[0])**2+(z-e[2])**2<r*r else 9
                if ey<y: break
                hit=A([x,y,z])
            if hit is None: continue
            L=.038+.03*(u*s_>0)*abs(u); d=A([u*.5,-1,.25]); P.append([hit,hit+d*L*.5,hit+d*L*.85+A([0,0,L*.35])])
    strands('lash',P,lm_,.0036,.2)
    style=cfg['style']; roots=[]
    if style!='scarf':
        while len(roots)<cfg.get('count',15000):
            d=rng.normal(size=3); d/=np.linalg.norm(d); r=surf(d); p=C+d*r
            if inhair(p): roots.append((d,r))
        P=[]
        def slerp(a,b,t): w=math.acos(np.clip(a@b,-1,1)); return a if w<1e-4 else (math.sin((1-t)*w)*a+math.sin(t*w)*b)/math.sin(w)
        clump=rng.normal(size=(140,3))
        def lock(d,r,L,part=.12):
            p=C+d*r; s_=1 if p[0]>part*(1 if p[1]<C[1]+.3 else 1) else -1; k=clump[rng.integers(140)]; j=rng.normal(size=3); off=.04+.10*rng.random(); back=np.clip((p[1]-C[1]+.75)/1.6,0,1); az=(1-back)*-.12+back*1.9 ; E=A([s_*math.cos(az)*1.0 if back<.9 else s_*math.cos(az)*1.0+rng.normal()*.2,math.sin(az)*1.0,-.12]); E/=np.linalg.norm(E); pts=[]
            if (d@E)>.995: E=d
            for t in np.linspace(0,1,11): q=slerp(d,E,t); pts.append(C+q*(surf(q)+off*min(1,t*4)+.07*math.sin(t*math.pi*.55)))
            e0=pts[-1]; out=A([E[0],E[1],0]); LL=(L*rng.uniform(.82,1.04))*(1 if back>.12 else .93)
            for t in np.linspace(.09,1,14): pts.append(e0+A([0,0,-LL*t])+out*(.10*math.sin(t*math.pi*.9)-.10*t)+(k*A([.09,.09,0])+j*.03)*t**.7*(1.05-.45*t)+A([math.cos(k[2]*5),math.sin(k[2]*5),0])*cfg.get('wave',.08)*math.sin(t*LL*6+k[1]*2)*min(1,t*2)+(out*-.12*max(0,t-.8)*5))
            return pts
        if style in('pony','bun'):
            T=A([.62,.62,-.52]); T/=np.linalg.norm(T); tr=surf(T)+.16; tie=C+T*tr
            for d,r in roots:
                if d[1]*r<-.62 and rng.random()<.05: P.append(lock(d,r,cfg.get('frame',.85),.12)); continue
                off=.03+.05*rng.random(); pts=[]
                M=A([.85,.45,.35]) if d[0]>.25 else A([-.15,.95,.30]); M/=np.linalg.norm(M)
                for t in np.linspace(0,1,12): q=slerp(slerp(d,M,t),slerp(M,T,t),t); lift=.13*math.sin(min(1,t*1.4)*math.pi*.5)*(1-t)**.3; pts.append(C+q*(surf(q)+off*min(1,t*5)+lift*.45)) if t<1 else pts.append(tie+rng.normal(size=3)*.045)
                k=clump[rng.integers(140)]; j=rng.normal(size=3); L=cfg.get('len',2.6)*rng.uniform(.75,1.03)
                for t in np.linspace(.07,1,14):
                    w=min(1,t*2.2); w=w*w*(3-2*w); pts.append(tie+A([.34*w-.30*t*t,-1.62*w-.10*t,.05*math.sin(min(1,t*5)*math.pi)-L*max(0,t-.04)**1.1])+(k*A([.10,.07,.02])+j*.028)*math.sin(min(1,t*1.5+.12)*math.pi*.62)*(1.12-t*.55)+A([cfg.get('wave',.05)*math.sin(t*11+k[1]),0,0]))
                P.append(pts)
            tm_=cloth(cfg['accent'],name='tie'); bpy.ops.mesh.primitive_torus_add(location=tie+A([0,.05,.0]),major_radius=.13,minor_radius=.05,rotation=(math.radians(20),math.radians(30),0)); bpy.context.object.data.materials.append(tm_)
        else: # loose, falling from a side part
            for d,r in roots: P.append(lock(d,r,cfg.get('len',1.9),cfg.get('part',.12)))
        strands('hair',P,hm,cfg.get('hr',.0088),.45)
        shell=[]; # darker cap so skin never shows between strands
        me=bpy.data.meshes.new('cap'); vs=[tuple(C+(A(v.co[:])-C)*1.012) for v in tm.vertices]; fs=[p.vertices[:] for p in tm.polygons if all(inhair(A(tm.vertices[i].co[:])+A([0,0,-.05])) for i in p.vertices)]; me.from_pydata(vs,[],fs); cm,n,l,b=mat('cap'); b.inputs['Base Color'].default_value=(*[x*.45 for x in cfg['hair']],1); b.inputs['Roughness'].default_value=.9; me.materials.append(cm); bpy.context.collection.objects.link(bpy.data.objects.new('cap',me))
    else:
        nk=J('neck'); chin=J('jaw')
        def sc(P):
            q=P-A([0,C[1]-.02,C[2]]); d=ell(P,(0,C[1]+.03,C[2]+.05),(.98,1.2,1.13)); neck,_=cap(P,(0,C[1]+.12,C[2]-.5),(0,nk[1]-.05,nk[2]+.1),.80,.72); d=smin(d,neck,.35); dr=ell(P,(0,nk[1]-.12,nk[2]+.02),(1.35,1.05,.62)); d=smin(d,dr,.3)
            ang=np.arctan2(P[...,0],-(P[...,1]-nk[1])); z=P[...,2]-nk[2]; low=1/(1+np.exp((z-.75)*5)); d-=low*(.05*np.sin(z*11+np.cos(ang)*4.5+ang*1.2)+.02*np.sin(z*23+ang*3)); d-=(1-low)*.018*np.sin(P[...,1]*6+P[...,2]*2.5+np.abs(P[...,0])*3)
            fc=np.sqrt((P[...,0]/.66)**2+((P[...,2]-(ec[2]-.19))/.84)**2)-1; opening=np.maximum(fc*.6,P[...,1]-(ec[1]+.52)); return smax(d,-opening,.05)
        march('scarf',sc,(-1.6,C[1]-1.7,nk[2]-.75),(1.6,C[1]+1.5,C[2]+1.3),.035,cloth(cfg['accent'],weave=90,sheen=.5,fold=.12,name='scarf'),smooth=4)
        # under-scarf band at the hairline
    headobjs=[o for o in bpy.data.objects if o not in before]
    piv=J('neck')+A([0,0,.35]); e=bpy.data.objects.new('headpivot',None); bpy.context.collection.objects.link(e); e.location=piv
    for o in headobjs: o.parent=e; o.matrix_parent_inverse=mathutils.Matrix.Translation(-Vector(piv))
    e.scale=(1.13,)*3; e.rotation_euler=[math.radians(x) for x in cfg.get('head',(0,0,0))]
    # ---- arms: shoulders stay, elbows and wrists go where the pose says ----
    space=cfg['outfit']=='space'; arms={}
    sh0=J('l-shoulder'); up=np.linalg.norm(J('l-elbow')-sh0); fo=np.linalg.norm(J('l-hand')-J('l-elbow'))
    for side,s_ in (('l',1),('r',-1)):
        sh=J(side+'-shoulder'); u,v,tw=cfg['arms'][side]; u=A(u,float)*A([s_,1,1]); v=A(v,float)*A([s_,1,1]); u/=np.linalg.norm(u); v/=np.linalg.norm(v); el=sh+u*up; wr=el+v*fo; arms[side]=(sh,el,wr,v)
        if not space:
            h0=J(side+'-hand'); d0=h0-J(side+'-elbow'); d0/=np.linalg.norm(d0); R=align(d0,v); R=np.array(mathutils.Matrix.Rotation(math.radians(tw*s_),3,Vector(v)))@R
            fs=[x for g,x in f['F'] if g=='body' and all((BB[i]-h0)@d0>-.16 and BB[i][0]*s_>1 and np.linalg.norm(BB[i]-h0)<2.2 for i in x)]; ids=sorted({i for x in fs for i in x}); ix={k:i for i,k in enumerate(ids)}; o=obj('hand',[tuple(R@(BB[i]-h0)) for i in ids],[[ix[i] for i in x] for x in fs],f['head'].data.materials[0],True); o.location=wr; o['wave']=side; m_=o.modifiers.new('s','SUBSURF'); m_.levels=m_.render_levels=2
    hip={s:J(s+'-upper-leg') for s in 'lr'}; knee={s:J(s+'-knee') for s in 'lr'}; ank={s:J(s+'-ankle') for s in 'lr'}; nk=J('neck'); sp=J('spine-2'); pel=J('pelvis'); g0=J('ground')[2]; f['g0']=g0
    st=cfg.get('stance',.0)
    for s,s_ in (('l',1),('r',-1)): hip[s]=hip[s]*A([.92,1,1]); knee[s]=knee[s]*A([.78,1,1])+A([0,-.06-(.25 if s=='l' else 0)*st,0]); ank[s]=ank[s]*A([.72,1,1])+A([s_*.1,(-.45 if s=='l' else .1)*st,0])
    shw=abs(sh0[0]); top=nk[2]; tz=(top+pel[2])/2; k=1.16 if space else 1
    def torso(P,seed=0,amp=.03):
        d=ell(P,(0,nk[1]+.05,top-1.35),(shw*1.12*k,.86*k,1.55)); d=smin(d,cap(P,(-shw*.86,sh0[1],sh0[2]-.05),(shw*.86,sh0[1],sh0[2]-.05),.40*k,.40*k)[0],.35); d=smin(d,ell(P,(0,pel[1]-.02,pel[2]+.45),(shw*1.14*k,.92*k,1.7)),.5); return d-folds(P,seed,amp)
    def sleeves(P): return np.minimum(limb(P,*arms['l'][:3],(.44*k,.36*k,.30*k),1),limb(P,*arms['r'][:3],(.44*k,.36*k,.30*k),4))
    hem=pel[2]-.12
    def jacket(P):
        d=smin(torso(P,3),sleeves(P),.16); d=smax(d,hem+.02*np.sin(P[...,0]*5)-P[...,2],.08); d=smax(d,P[...,2]-(top+.02),.1)
        for s in 'lr': sh,el,wr,v=arms[s]; d=smax(d,(P-wr)@v+.10,.05)
        return d
    lo=(-7,-6.5,g0-.1); hi=(7,3,nk[2]+4.4); xs=[p[i] for a in arms.values() for i in (0,) for p in a[:3]]; ys=[p[1] for a in arms.values() for p in a[:3]]; zs=[p[2] for a in arms.values() for p in a[:3]]
    jm=cloth(cfg['jacket'],name='jacket',weave=46); march('jacket',jacket,(min(xs)-.7,min(-1.4,min(ys)-.6),min(hem-.3,min(zs)-.6)),(max(xs)+.7,max(1.4,max(ys)+.6),max(top+.5,max(zs)+.6)),.045,jm)
    def legs(P):
        d=None
        for s,q in (('l',2),('r',5)): x=smax(limb(P,hip[s]+A([0,0,.1]),knee[s],ank[s]+A([0,0,.1]),(.60*k,.45*k,.45*k),q,.04),ank[s][2]+.42-P[...,2],.05); d=x if d is None else smin(d,x,.10)
        return smax(smin(d,ell(P,(0,pel[1],pel[2]+.15),(shw*1.0*k,.80*k,.8)),.3),P[...,2]-(pel[2]+.7),.05)
    march('trousers',legs,(-2,-2.2,g0),(2,1.6,pel[2]+.9),.045,cloth(cfg['trousers'],name='trousers',weave=70))
    def boots(P,sole=False):
        d=None
        for s,s_ in (('l',1),('r',-1)):
            a=ank[s]; toe=a+A([s_*.16,-1.12,0]); toe[2]=g0+.24; hl=a+A([0,.18,0]); hl[2]=g0+.26; x=smin(cap(P,hl,toe,.32*k,.30*k)[0],cap(P,A([a[0],a[1],g0+.3]),a+A([0,0,.55]),.33*k,.36*k)[0],.22); d=x if d is None else np.minimum(d,x)
        return smax(d-.05,P[...,2]-(g0+.17),.02) if sole else smax(d,g0+.12-P[...,2],.03)
    bl=(-1.6,-2.8,g0-.05); bh=(1.6,1.2,ank['l'][2]+1.1); march('boots',boots,bl,bh,.035,cloth(cfg['boots'],name='boots',rough=.55,sheen=0,weave=1,fold=.15)); march('soles',lambda P:smax(boots(P,True),g0-P[...,2],.02),bl,bh,.035,cloth((.05,.045,.04),name='sole',weave=1,sheen=0))
    # details
    trim=cloth(cfg['accent'],name='trim',weave=60); dark=cloth((.05,.055,.07),name='dark',rough=.5,sheen=0,weave=1); shell=cloth((.80,.81,.84),name='suitshell',rough=.35,sheen=0,weave=1,fold=.02)
    if not space:
        # hood and collar behind the neck, T-shirt at the throat, zip, pockets, backpack
        def hood(P): r=np.sqrt((P[...,0]/.80)**2+((P[...,1]-(nk[1]+.10))/.70)**2)*.72; z=P[...,2]-(top+.02)-.32*(P[...,1]-nk[1]); return np.sqrt((r-.62)**2+(z*.75)**2)-.20-.03*np.sin(np.arctan2(P[...,0],P[...,1])*7+P[...,2]*4)
        march('hood',hood,(-1.3,-1.2,top-.7),(1.3,1.5,top+1),.035,jm)
        march('tee',lambda P:np.maximum(ell(P,(0,nk[1]-.02,top-.02),(.62,.56,.42)),P[...,2]-(top+.22)),(-.9,-.9,top-.6),(.9,.9,top+.4),.035,cloth(cfg.get('tee',(.75,.74,.7)),name='tee',weave=100))
        lo_=(-shw*1.5,-1.6,hem-.2)
        march('zip',lambda P:smax(np.abs(torso(P,3))-.03,np.maximum(np.abs(P[...,0])-.035,np.maximum(P[...,1],np.maximum(hem+.02-P[...,2],P[...,2]-(top-.32)))),.01),(-.12,-1.5,hem-.1),(.12,0,top),.02,dark,smooth=1)
        for sx in (-1,1): march('pocket',lambda P,sx=sx:smax(np.abs(torso(P,3))-.055,rbox(P,(sx*.55,-.9,hem+.72),(.33,.9,.30),.08),.03),(sx*.55-.5,-1.6,hem+.3),(sx*.55+.5,0,hem+1.2),.025,jm,smooth=2)
        march('cuffhem',lambda P:smax(torso(P,3)-.045,np.abs(P[...,2]-(hem+.02))-.10,.04),(-shw*1.7,-1.5,hem-.2),(shw*1.7,1.5,hem+.35),.035,trim)
        by=nk[1]+1.15; march('pack',lambda P:smin(rbox(P,(0,by,top-1.35),(.92,.46,1.25),.35),rbox(P,(0,by+.42,top-1.7),(.68,.25,.6),.2),.08)-folds(P,9,.03),(-1.4,by-.8,top-3),(1.4,by+1,top+.3),.05,cloth(cfg['pack'],name='pack',weave=40))
        def straps(P): d=np.abs(torso(P,3)-.03)-.045; return smax(d,np.maximum(np.abs(np.abs(P[...,0])-(.70+.62*(np.clip((top-P[...,2])/2.3,0,1.2))**3))-.13,np.maximum(top-2.35-P[...,2],P[...,1]-nk[1]-.5)),.03)
        march('straps',straps,(-1.5,-1.5,top-2.5),(1.5,1,top+.6),.03,cloth(tuple(x*.7 for x in cfg['pack']),name='strap',weave=40))
        march('collar',lambda P:smax(np.abs(ell(P,(0,nk[1]+.02,top-.05),(.80,.70,.75)))-.06,np.maximum(P[...,2]-(top+.40+.25*(P[...,1]-nk[1])),top-.15-P[...,2]),.05) if False else ell(P,(0,0,-99),(1,1,1)),(-.1,-.1,0),(.1,.1,.2),.1,jm) if False else None
    else:
        for s in 'lr':
            sh,el,wr,v=arms[s]; pal=wr+v*.42
            march('glove',lambda P:smin(smin(cap(P,wr-v*.1,pal,.30,.33)[0],cap(P,pal,pal+v*.45+A([0,-.1,-.05]),.28,.20)[0],.1),cap(P,wr+v*.2,wr+v*.55+A([0,-.42,.05]),.13,.12)[0],.08)-folds(P,2,.015),tuple(wr+v*.4-1.2),tuple(wr+v*.4+1.2),.04,shell)
            for c,d_,r_,w_ in ((wr-v*.05,v,.40,.10),((sh+el)/2+(el-sh)*.12,(el-sh)/up,.475,.09)): march('ring',lambda P:smax(np.linalg.norm((P-c)-((P-c)@d_)[...,None]*d_,axis=-1)-r_,np.abs((P-c)@d_)-w_,.04),tuple(c-.7),tuple(c+.7),.03,trim)
            march('band',lambda P:smax(cap(P,hip[s],knee[s],.70,.56)[0]-.02,np.abs(P[...,2]-(knee[s][2]+.95))-.09,.03),tuple(knee[s]+A([-1,-1,.6])),tuple(knee[s]+A([1,1,1.3])),.035,trim)
        march('neckring',lambda P:np.sqrt((np.sqrt((P[...,0]/1.0)**2+((P[...,1]-C[1]+.12)/1.0)**2)-1.06)**2+((P[...,2]-(top+.12)))**2)-.17,(-1.5,C[1]-1.7,top-.3),(1.5,C[1]+1.5,top+.5),.035,shell)
        march('chest',lambda P:rbox(P,(0,-1.02,top-1.45),(.55,.22,.36),.09),(-.7,-1.4,top-2),(.7,-.7,top-.9),.025,shell); by=nk[1]+1.3
        for i,cx in enumerate((-.3,0,.3)): bpy.ops.mesh.primitive_cylinder_add(radius=.075,depth=.08,location=(cx,-1.25,top-1.38),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append([trim,dark,trim][i])
        march('pack',lambda P:rbox(P,(0,by,top-1.0),(1.05,.52,1.55),.3),(-1.4,by-.8,top-2.8),(1.4,by+.8,top+.9),.05,shell)
        march('belt',lambda P:smax(torso(P,3)-.05,np.abs(P[...,2]-(pel[2]+.72))-.10,.04),(-shw*1.9,-1.8,pel[2]+.4),(shw*1.9,1.8,pel[2]+1.1),.04,trim)
        gm,n,l,b=mat('glass'); gl=node(n,'ShaderNodeBsdfGlossy',Roughness=.02); t=node(n,'ShaderNodeBsdfTransparent'); lw=node(n,'ShaderNodeLayerWeight',Blend=.18); mr=node(n,'ShaderNodeMath',operation='MULTIPLY'); l.new(lw.outputs['Fresnel'],mr.inputs[0]); mr.inputs[1].default_value=.75; ms=node(n,'ShaderNodeMixShader'); l.new(mr.outputs[0],ms.inputs[0]); l.new(t.outputs[0],ms.inputs[1]); l.new(gl.outputs[0],ms.inputs[2]); l.new(ms.outputs[0],n['Material Output'].inputs['Surface'])
        bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=64,radius=1.78,location=(0,C[1]-.10,C[2]+.12)); o=bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(gm); o.scale=(1,1,1.0)
    f['pivot']=e; root=bpy.data.objects.new('person',None); bpy.context.collection.objects.link(root); f['height']=C[2]+1.2-g0
    for o in list(bpy.data.objects):
        if o not in before and o.parent is None and o is not root and o.type not in('CAMERA','LIGHT'): o.parent=root; o.matrix_parent_inverse=mathutils.Matrix.Translation((0,0,-g0))
    return root,f
OLDER=dict(eth={'caucasian':.55,'african':.2,'asian':.25},skin=rgb('#c4906a'),iris=rgb('#5b3417'),hair=rgb('#3a2114'),style='pony',len=2.7,wave=.05,accent=rgb('#e8b23a'),jacket=rgb('#1f7f86'),trousers=rgb('#4a4a55'),boots=rgb('#7a4a2a'),pack=rgb('#b5562e'),outfit='day',arms=dict(l=((.22,.02,-1),(.10,-.30,-1),-25),r=((.30,.10,-1),(.02,-.45,-1),-25)),head=(2,2,-6),smile=.85,stance=.4,seed=2)
YOUNGER=dict(eth={'caucasian':.6,'african':.2,'asian':.2},skin=rgb('#cb9872'),iris=rgb('#4a2a14'),hair=rgb('#2a1810'),style='loose',len=1.7,wave=.10,accent=rgb('#2f7f8c'),jacket=rgb('#d0573f'),trousers=rgb('#33485f'),boots=rgb('#5b4030'),pack=rgb('#d9a441'),outfit='day',arms=dict(l=((.75,-.25,-.35),(.35,-.25,1),200),r=((.24,.02,-1),(.06,-.25,-1),-25)),head=(2,-5,8),smile=1.05,stance=.2,seed=7,mix={'head/head-round':.4,'head/head-age-decr':.5},eye=1.0)
if __name__=='__main__':
    which,mode=sys.argv[1],sys.argv[2]; cfg=dict(OLDER if which=='o' else YOUNGER)
    if len(sys.argv)>3: cfg.update(eval(sys.argv[3]))
    full=mode=='full'; s=reset(520,900 if full else 560,28); w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.4,.5,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
    root,f=person(cfg); H=f['height']; print('height',H); c=A([0,0,H*.5]) if full else A([0,-.4,H-1.35]); sc=1 if full else .55
    area(c+A([-8,-10,8]),c,5,3000,(1,.9,.78)); area(c+A([10,-4,4]),c,6,900,(.7,.82,1)); area(c+A([4,9,7]),c,4,1500,(1,.95,.9)); cam(tuple(c+A([5,-30,1.5]) if full else c+A([3.2,-13,.4])),tuple(c),62 if full else 85); render(f'/tmp/b3d/p-{which}-{mode}.png')
