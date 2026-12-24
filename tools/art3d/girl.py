# The two girls: face and hands from the CC0 MakeHuman head, wearing CC0 clothes and hair, posed and rendered as sprites.
# Only garments, hair, head and hands ever become objects. usage: girl.py who style outfit pose out [w h samples] [mask]
import sys, json; sys.path.insert(0,'/tmp/b3d'); from common import *; import numpy as np, mh, os; import face as fc; from face import *
A=np.array; AS='/tmp/mhp/deb/usr/share/makehuman/data/'; RIG=mh.D+'rigs/'
SK=json.load(open(RIG+'default.mhskel')); WT=json.load(open(RIG+'default_weights.mhw'))['weights']
def rotm(axis,deg): return np.array(mathutils.Matrix.Rotation(math.radians(deg),3,Vector(axis)))
class Rig:
    def __init__(s,V):
        s.V=V; jt=SK['joints']; s.b=SK['bones']; s.P=lambda j:V[jt[j]].mean(0); s.head={k:s.P(v['head']) for k,v in s.b.items()}; s.tail={k:s.P(v['tail']) for k,v in s.b.items()}
        s.order=[]; 
        def add(k):
            if k in s.order: return
            p=s.b[k]['parent']; 
            if p: add(p)
            s.order.append(k)
        for k in s.b: add(k)
        s.ix={k:i for i,k in enumerate(s.order)}; W=np.zeros((len(V),len(s.order)),np.float32)
        for k,l in WT.items():
            if k in s.ix and l: a=np.array(l); W[a[:,0].astype(int),s.ix[k]]=a[:,1]
        t=W.sum(1,keepdims=True); W[t[:,0]==0,s.ix[s.order[0]]]=1; s.W=W/np.maximum(W.sum(1,keepdims=True),1e-9)
    def pose(s,rots,aim=None): # rots: {bone:3x3 world rotation about its head}; aim: {bone:direction}
        aim=aim or {}; M=np.zeros((len(s.order),3,4))
        for i,k in enumerate(s.order):
            p=s.b[k]['parent']; Rp,tp=(M[s.ix[p]][:,:3],M[s.ix[p]][:,3]) if p else (np.eye(3),np.zeros(3)); h=s.head[k]; R=Rp
            if k in aim:
                d0=Rp@(s.tail[k]-h); u=Vector(d0).normalized(); v=Vector(aim[k][0]).normalized(); q=np.array(u.rotation_difference(v).to_matrix()); tw=aim[k][1] if len(aim[k])>1 else 0; R=np.array(mathutils.Matrix.Rotation(math.radians(tw),3,v))@q@Rp
            if k in rots: R=R@rots[k]
            w=Rp@h+tp; M[i,:,:3]=R; M[i,:,3]=w-R@h
        hh=s.ix['head']; c=M[hh][:,:3]@s.head['head']+M[hh][:,3]; K=1.15
        for k in s.order:
            q=k
            while q and q!='head': q=s.b[q]['parent']
            if q=='head': i=s.ix[k]; M[i][:,3]=K*M[i][:,3]+(1-K)*c; M[i][:,:3]=K*M[i][:,:3]
        s.M=M
    def skin(s,P,W): T=np.einsum('ij,jkl->ikl',W,s.M); return np.einsum('ikl,il->ik',T[:,:,:3],P)+T[:,:,3]
def garment(path,rig,wrap=None):
    L=open(AS+path+'.mhclo').read().split('\n'); V=rig.V; sc={}; rows=[]; on=False
    for l in L:
        p=l.split()
        if not p or p[0][0]=='#': continue
        if p[0] in('x_scale','y_scale','z_scale'): a,b,d=int(p[1]),int(p[2]),float(p[3]); k='xyz'.index(p[0][0]); sc[k]=abs(V[a][k]-V[b][k])/d
        elif p[0]=='verts': on=True
        elif on:
            if p[0]=='delete_verts': on=False; continue
            if p[0][0].isalpha(): continue
            if len(p)==1: rows.append((int(p[0]),0,0,1,0,0,0,0,0))
            else: rows.append(tuple(int(x) for x in p[:3])+tuple(float(x) for x in p[3:9]))
    R=np.array(rows); I=R[:,:3].astype(int); w=R[:,3:6]; off=R[:,6:9]*A([sc.get(k,1) for k in range(3)])
    P=np.einsum('ij,ijk->ik',w,V[I])+off; W=np.einsum('ij,ijk->ik',np.clip(w,0,1),rig.W[I]); W/=W.sum(1,keepdims=True); d=np.load(AS+path+'.npz',allow_pickle=True); return P,W,d
def tomesh(name,P,d,m,keep=None,flat=False):
    F=[tuple(dict.fromkeys(f)) for f in d['fvert'].tolist()]; B=toB(P); fi=[i for i,f in enumerate(F) if len(f)>2 and (keep is None or all(keep[j] for j in f))]; o=obj(name,B.tolist(),[F[i] for i in fi],m,True); uv=o.data.uv_layers.new(name='uv'); uv2=[]
    for i in fi:
        seen=set()
        for v,u in zip(d['fvert'][i],d['fuvs'][i]):
            if v in seen: continue
            seen.add(v); uv2+=d['texco'][u].tolist()
    uv.data.foreach_set('uv',uv2); return o
def tex(n,path,noncol=False): i=bpy.data.images.load(AS+path); t=n.new('ShaderNodeTexImage'); t.image=i; i.colorspace_settings.name='Non-Color' if noncol else 'sRGB'; return t
def cloth(name,base,col,normal=1.0,grey=True,gain=1.0,sheen=.25,weave=True):
    # keep the photographed folds and seams, and dye the fabric
    m,n,l,b=mat(name); t=tex(n,base+'_diffuse.png'); hs=node(n,'ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=0 if grey else 1; hs.inputs['Value'].default_value=gain; l.new(t.outputs[0],hs.inputs['Color']); mx=node(n,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); mx.inputs[0].default_value=1; l.new(hs.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(*col,1); out=mx.outputs[2]
    if os.path.exists(AS+base+'_ao.png'): ao=tex(n,base+'_ao.png'); m2=node(n,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); m2.inputs[0].default_value=.8; l.new(out,m2.inputs[6]); l.new(ao.outputs[0],m2.inputs[7]); out=m2.outputs[2]
    l.new(out,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.85; b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Specular IOR Level'].default_value=.2
    if os.path.exists(AS+base+'_normal.png'): nt=tex(n,base+'_normal.png',True); nm=node(n,'ShaderNodeNormalMap',Strength=normal); l.new(nt.outputs[0],nm.inputs['Color']); l.new(nm.outputs[0],b.inputs['Normal'])
    return m
def hairm(path,col,gain=1.0):
    m,n,l,b=mat('hair'); f=[x for x in os.listdir(AS+path) if x.endswith('diffuse.png')][0]; t=tex(n,path+'/'+f); hs=node(n,'ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=0; hs.inputs['Value'].default_value=gain; l.new(t.outputs[0],hs.inputs['Color']); mx=node(n,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); mx.inputs[0].default_value=1; l.new(hs.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(*col,1); l.new(mx.outputs[2],b.inputs['Base Color']); l.new(t.outputs[1],b.inputs['Alpha']); b.inputs['Roughness'].default_value=.42; b.inputs['Specular IOR Level'].default_value=.4; b.inputs['Anisotropic'].default_value=.6; return m
WHO=dict(
 o=dict(eth={'caucasian':.55,'african':.2,'asian':.25},iris=rgb('#5b3417'),smile=.55,look=(0,-1,0),h=1.52),
 y=dict(eth={'caucasian':.6,'african':.2,'asian':.2},iris=rgb('#4a2a14'),smile=.65,look=(0,-1,0),h=1.36,mix={'head/head-round':.4,'head/head-age-decr':.5}))
TEE=dict(o=rgb('#ffffff'),y=rgb('#ffffff'))
# directions are the picture's own: x right for her left hand, y up, z towards the viewer
POSES=dict(
 idle=dict(L=((.24,-1,-.08),(.12,-1,.42)),R=((-.24,-1,-.08),(-.12,-1,.42)),head=(0,0,3)),
 wave1=dict(L=((.62,-.75,.25),(.22,1,.25),10),R=((-.20,-1,.02),(-.08,-1,.24)),head=(2,0,6)),
 wave2=dict(L=((.62,-.75,.25),(.52,1,.25),10),R=((-.20,-1,.02),(-.08,-1,.24)),head=(2,0,6)),
 cheer=dict(L=((.85,.45,.15),(.12,1,.12),100),R=((-.85,.45,.15),(-.12,1,.12),-100),head=(-6,0,0)),
 point=dict(L=((.80,-.35,.45),(.95,.25,.35),40),R=((-.20,-1,.02),(-.10,-1,.24)),head=(0,8,4)))
def flip(P):
    m=lambda v:(-v[0],v[1],v[2]); q=dict(L=tuple([m(P['R'][0]),m(P['R'][1])]+[-x for x in P['R'][2:]]),R=tuple([m(P['L'][0]),m(P['L'][1])]+[-x for x in P['L'][2:]]),head=(P['head'][0],-P['head'][1],-P['head'][2])); return q
def build(who,style,outfit,pose,tones):
    c=WHO[who]; bl={'expression/units/caucasian/eye-left-closure':1.0,'expression/units/caucasian/eye-right-closure':1.0} if pose.endswith('blink') else {}
    mix=MIX(c['eth'],c['smile'],{**bl,**c.get('mix',{}),**{f'eyes/{s}-eye-scale-incr':.55 for s in 'lr'}}); V,F,G=mh.build(mix); rig=Rig(V); P=POSES[pose.split('-')[0]]
    if who=='y': P=flip(P)
    hx,hy,hz=P['head']; H=rotm((1,0,0),hx)@rotm((0,1,0),hy)@rotm((0,0,1),hz); H2=np.array(Matrix_half(H)); aim={}
    for s_ in 'LR':
        q=P[s_]; sg=1 if s_=='L' else -1; aim[f'upperarm01.{s_}']=(q[0],); aim[f'lowerarm01.{s_}']=(q[1],); aim[f'wrist.{s_}']=(q[1],q[2] if len(q)>2 else sg*-35)
    for s_,sg in (('L',1),('R',-1)): aim[f'upperleg01.{s_}']=((sg*.045,-1,.0),)
    aim2={}; 
    for k,v in aim.items(): aim2[k]=v
    # each limb is several bones in a row; pointing the first is enough because the rest inherit it
    rots={'neck01':H2,'head':H2}
    for s_,sg in (('L',1),('R',-1)): # relaxed fingers
        cur=(8 if pose.startswith(('wave','cheer')) else 24)
        for f_ in range(2,6):
            for j in (1,2,3): k=f'finger{f_}-{j}.{s_}'; ax=np.cross(rig.tail[k]-rig.head[k],A([0,0,1])); rots[k]=rotm(finger_axis(rig,s_),cur*(1 if j>1 else .6)*(1 if f_>2 else .8))
    rig.pose(rots,aim2); J=lambda k:V[G['joint-'+k]].mean(0); col=lambda k:tones[k]
    PV=rig.skin(V,rig.W); ny=J('neck')[1]
    # ---- head ----
    nj=J('neck'); keep=[f for g,f in F if g=='body' and all(V[i][1]>nj[1]-.55+.0*abs(V[i][0]) and abs(V[i][0])<.95 for i in f)]
    lipw=(lambda a:a/a.max())(sum((lambda t:np.bincount(t[0],np.linalg.norm(t[1],axis=1),len(V)))(mh.target(x)) for x in ['mouth/mouth-lowerlip-volume-incr','mouth/mouth-upperlip-volume-incr']))
    skinm=skin(col('skin')); B=toB(PV); ids=sorted({i for f in keep for i in f}); ix={v:k for k,v in enumerate(ids)}; head=obj('head',[tuple(B[i]) for i in ids],[[ix[i] for i in f] for f in keep],skinm,True); el,er=V[G['helper-l-eye']],V[G['helper-r-eye']]; cl,cr=el.mean(0),er.mean(0); mouth=J('mouth'); at=head.data.color_attributes.new('tint','FLOAT_COLOR','POINT'); mid=(cl+cr)/2
    for k,i in enumerate(ids):
        p=V[i]; ch=max(math.exp(-((abs(p[0])-abs(cl[0])*1.25)**2+(p[1]-(mid[1]*.55+mouth[1]*.45))**2)/.10),.8*math.exp(-((p[0])**2+(p[1]-(mid[1]*.5+mouth[1]*.5))**2)/.018)) if p[2]>mid[2]-.6 else 0
        at.data[k].color=(min(1,max(0,(lipw[i]-.32)*2.0)),ch*.38,0,1)
    s=head.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=2
    # ---- hands, tucked into the cuffs ----
    for s_,sd in (('L','l'),('R','r')):
        h0=J(sd+'-hand'); d0=h0-J(sd+'-elbow'); d0/=np.linalg.norm(d0); sg=1 if h0[0]>0 else -1
        fs=[x for g,x in F if g=='body' and all((V[i]-h0)@d0>-(1.0 if outfit=='day' else .5) and V[i][0]*sg>1 and np.linalg.norm(V[i]-h0)<2.3 for i in x)]; i2=sorted({i for x in fs for i in x}); iy={k:i for i,k in enumerate(i2)}; o=obj('hand',[tuple(B[i]) for i in i2],[[iy[i] for i in x] for x in fs],skinm,True); a2=o.data.color_attributes.new('tint','FLOAT_COLOR','POINT'); a2.data.foreach_set('color',[0,0,0,1]*len(i2)); m_=o.modifiers.new('s','SUBSURF'); m_.levels=m_.render_levels=2
    # ---- eyes, brows, lashes ----
    HM=rig.M[rig.ix['head']]; hp=lambda p:HM[:,:3]@p+HM[:,3]; r=(el[:,1].max()-el[:,1].min())/2; ta=math.radians(10 if who=='o' else -10); look=toB(HM[:,:3]@A([0,0,1])*.2+A([-math.sin(ta),0,math.cos(ta)])*.8)
    for q in (cl,cr): eyeball(toB(hp(q)),r*1.15,look,c['iris'])
    def head_piece(path,m,name,off=0,close=False):
        P0,W0,d=garment(path,rig); 
        if off: P0=P0+A([0,0,off])
        Wh=np.zeros_like(W0); Wh[:,rig.ix['head']]=1; return tomesh(name,rig.skin(P0,Wh),d,m),P0,d
    def alpha(path,colr,name):
        m,n,l,b=mat(name); f=[x for x in os.listdir(AS+os.path.dirname(path)) if x.endswith('.png')][0]; t=tex(n,os.path.dirname(path)+'/'+f); b.inputs['Base Color'].default_value=(*colr,1); l.new(t.outputs[1],b.inputs['Alpha']); b.inputs['Roughness'].default_value=.6; return m
    head_piece('eyebrows/eyebrow010/eyebrow010',alpha('eyebrows/eyebrow010/x',tuple(x*.8 for x in col('brow')),'brow'),'brow',.012); head_piece('eyelashes/eyelashes02/eyelashes02',alpha('eyelashes/eyelashes02/x',(.01,.007,.005),'lash'),'lash',.006)
    return dict(V=V,PV=PV,G=G,F=F,rig=rig,J=J,head=head,hp=hp,HM=HM,cl=cl,cr=cr,skinm=skinm,c=c,col=col,who=who,style=style,outfit=outfit,pose=pose,head_piece=head_piece,r=r)
def finger_axis(rig,s_): # curl towards the palm
    a=rig.head[f'finger2-1.{s_}']; b=rig.head[f'finger5-1.{s_}']; v=b-a; return tuple(v/np.linalg.norm(v)*(-1 if s_=='L' else 1))
def Matrix_half(R): q=mathutils.Matrix(R.tolist()).to_quaternion(); return mathutils.Quaternion().slerp(q,.5).to_matrix()
def dress(g):
    rig,col=g['rig'],g['col']; P0,W0,d=garment('clothes/male_casualsuit05/male_casualsuit05',rig); return P0,W0,d
# ---------- clothes, hair and the whole figure ----------
import person as pp
def img(n,path,noncol=False): i=bpy.data.images.load(path); t=n.new('ShaderNodeTexImage'); t.image=i; i.colorspace_settings.name='Non-Color' if noncol else 'sRGB'; return t
class Look: # beauty materials, or flat red/green/blue ones for the mask that lets the app change colours
    def __init__(s,mask): s.mask=mask
    def flat(s,rgbv,alpha=None,glass=False):
        m,n,l,b=mat('m'); e=node(n,'ShaderNodeEmission'); e.inputs[0].default_value=(*rgbv,1); out=e.outputs[0]
        if alpha: t=alpha(n); tr=node(n,'ShaderNodeBsdfTransparent'); ms=node(n,'ShaderNodeMixShader'); l.new(t.outputs[1],ms.inputs[0]); l.new(tr.outputs[0],ms.inputs[1]); l.new(out,ms.inputs[2]); out=ms.outputs[0]
        if glass: tr=node(n,'ShaderNodeBsdfTransparent'); out=tr.outputs[0]
        l.new(out,n['Material Output'].inputs['Surface']); return m
    def flatmap(s,path): m,n,l,b=mat('m'); t=img(n,path); e=node(n,'ShaderNodeEmission'); c=node(n,'ShaderNodeCombineColor'); l.new(t.outputs[0],c.inputs[0]); l.new(c.outputs[0],e.inputs[0]); l.new(e.outputs[0],n['Material Output'].inputs['Surface']); return m
def fabric(name,texpath,base,sheen=.3,normal=1.1):
    m,n,l,b=mat(name); t=img(n,texpath); mx=node(n,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); mx.inputs[0].default_value=.75; ao=tex(n,base+'_ao.png'); l.new(t.outputs[0],mx.inputs[6]); l.new(ao.outputs[0],mx.inputs[7]); l.new(mx.outputs[2],b.inputs['Base Color']); nt=tex(n,base+'_normal.png',True); nm=node(n,'ShaderNodeNormalMap',Strength=normal); l.new(nt.outputs[0],nm.inputs['Color']); 
    tc=node(n,'ShaderNodeTexCoord'); fo=node(n,'ShaderNodeTexNoise',Scale=.75,Detail=3); fo.inputs['Distortion'].default_value=1.6; l.new(tc.outputs['Object'],fo.inputs['Vector']); bp=node(n,'ShaderNodeBump',Strength=.35,Distance=.35); l.new(fo.outputs['Fac'],bp.inputs['Height']); l.new(nm.outputs[0],bp.inputs['Normal']); l.new(bp.outputs[0],b.inputs['Normal']); b.inputs['Roughness'].default_value=.82; b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Specular IOR Level'].default_value=.2; return m
def plain(name,col,rough=.5,bump=.25,scale=1.1,metal=0,coat=0):
    m,n,l,b=mat(name); b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat; tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=scale,Detail=3); nz.inputs['Distortion'].default_value=.45; l.new(tc.outputs['Object'],nz.inputs['Vector']); w=node(n,'ShaderNodeTexNoise',Scale=22,Detail=2); l.new(tc.outputs['Object'],w.inputs['Vector']); b1=node(n,'ShaderNodeBump',Strength=.12,Distance=.03); l.new(w.outputs['Fac'],b1.inputs['Height']); b2=node(n,'ShaderNodeBump',Strength=bump,Distance=.4); l.new(nz.outputs['Fac'],b2.inputs['Height']); l.new(b1.outputs[0],b2.inputs['Normal']); l.new(b2.outputs[0],b.inputs['Normal']); return m
def inflate(o,k,sub=1,sm=0):
    if sm: s=o.modifiers.new('sm','SMOOTH'); s.iterations=sm; s.factor=.5
    if sub: s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub
    d=o.modifiers.new('d','DISPLACE'); d.strength=k; d.mid_level=0; return o
def band(name,c,ax,r,w,m,t=.06):
    ax=Vector(ax).normalized(); bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=r,depth=w,location=tuple(c),rotation=ax.to_track_quat('Z','Y').to_euler(),end_fill_type='NOTHING'); o=bpy.context.object; o.name=name; bpy.ops.object.shade_smooth(); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=t; bv=o.modifiers.new('b','BEVEL'); bv.width=.025; bv.segments=3; o.data.materials.append(m); return o
HAIR=dict(long=('long01',0,1),bob=('long01',0,1),pony=('ponytail01',0,1),curls=('afro01',0,1.0))
RED,GRN,BLU,BLK=(1,0,0),(0,1,0),(0,0,1),(0,0,0)
def figure(who,style,outfit,pose,mask=False,turn=None):
    L=Look(mask); tone=dict(skin=rgb('#c08c68'),brow=rgb('#2a1a12')); before=set(bpy.data.objects); g=build(who,style,outfit,pose,tone); rig=g['rig']; J=g['J']; mk=lambda f,c: L.flat(c) if mask else f()
    hm=rig.M[rig.ix['head']]
    sk=lambda P,W:rig.skin(P,W); 
    # ---- clothes ----
    suit='male_casualsuit05' if (who=='o' and outfit=='day') else 'male_casualsuit02'; su=f'clothes/{suit}/{suit}'; P,W,d=garment(su,rig); shoe='shoes06' if who=='o' else 'shoes05'; sh=f'clothes/{shoe}/{shoe}'; P2,W2,d2=garment(sh,rig); W2=foot(rig,W2,P2)
    if outfit=='day':
        k='o' if who=='o' else 'y'; m=L.flatmap(f'/tmp/b3d/out/mask_{k}.png') if mask else fabric('suit',f'/tmp/b3d/out/top_{k}.png',su); o=tomesh('suit',sk(P,W),d,m); s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=1
        tomesh('shoe',sk(P2,W2),d2,mk(lambda:cloth('shoe',sh,(1,1,1),grey=False,sheen=0),BLK))
    else:
        dive=outfit=='dive'; body=plain('body',rgb('#20303c') if dive else (.62,.63,.65),.62 if dive else .62,.24 if dive else .38,1.0); trimc=(.30,.30,.30); trim=mk(lambda:plain('trim',trimc,.45,.1),RED); shell=mk(lambda:plain('shell',(.10,.12,.14) if dive else (.70,.71,.73),.32,.02,coat=.3),BLK); bm=L.flat(BLK) if mask else body
        o=tomesh('suit',sk(P,W),d,bm); inflate(o,.17,1,9); o=tomesh('shoe',sk(P2,W2),d2,shell); inflate(o,.16,1,4)
        for o in [x for x in bpy.data.objects if x.name.startswith('hand')]: o.data.materials.clear(); o.data.materials.append(trim if dive else shell); inflate(o,.05,0)
        # the chest takes her colour: a yoke cut from the same cloth, just proud of the suit
        PS=sk(P,W); nk=J('neck'); yk=[(p[1]>nk[1]-(2.35 if not dive else 3.0)) and abs(p[0])<9 and w[[rig.ix[k] for k in rig.ix if k.startswith('lowerarm')]].sum()<.02 and w[[rig.ix[k] for k in rig.ix if k.startswith('upperarm')]].sum()<(.75 if dive else .55) for p,w in zip(P,W)]; o=tomesh('yoke',PS,d,trim,yk); inflate(o,.20,1,9)
        for s_ in 'LR':
            w0=rig.M[rig.ix['wrist.'+s_]]; pt=lambda k:rig.M[rig.ix[k]][:,:3]@rig.head[k]+rig.M[rig.ix[k]][:,3]; wr,el=pt('wrist.'+s_),pt('lowerarm01.'+s_); ax=(wr-el)/np.linalg.norm(wr-el); band('cuff',toB(wr-ax*.12),toB(ax),.40,.30,trim)
        top=toB(rig.M[rig.ix['neck01']][:,:3]@nk+rig.M[rig.ix['neck01']][:,3]); bpy.ops.mesh.primitive_torus_add(location=tuple(top+A([0,-.05,.22])),major_radius=1.12,minor_radius=.17,major_segments=96,minor_segments=24,rotation=(math.radians(8),0,0)); bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(shell)
        pel=toB(J('pelvis')); chest=toB(J('spine-2')); fr=min((v for v in toB(PS).tolist() if abs(v[0])<.4 and abs(v[2]-(top[2]-1.9))<.35),key=lambda v:v[1]); rb=lambda n,c,s,r,m:pp.march(n,lambda P:pp.rbox(P,c,s,r),tuple(A(c)-A(s)-.1),tuple(A(c)+A(s)+.1),.035,m)
        rb('panel',(0,fr[1]-.18,top[2]-1.95),(.58,.20,.40),.10,shell)
        for i,cx in enumerate((-.32,0,.32)): bpy.ops.mesh.primitive_cylinder_add(radius=.085,depth=.10,location=(cx,fr[1]-.38,top[2]-1.88),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(mk(lambda i=i:plain('led',[rgb('#ff7a5c'),rgb('#ffe08a'),rgb('#6fe6c8')][i],.25,0,coat=1),BLK))
        bk=max((v[1] for v in toB(PS).tolist() if abs(v[0])<.5 and abs(v[2]-(top[2]-1.5))<.5)); 
        if dive:
            for x in (-.5,.5): pp.march('tank',lambda P:pp.cap(P,A([x,bk+.5,top[2]-3.0]),A([x,bk+.5,top[2]-.1]),.46,.46)[0],(x-.6,bk-.1,top[2]-3.7),(x+.6,bk+1.1,top[2]+.6),.05,trim)
        else: rb('pack',(0,bk+.45,top[2]-1.2),(1.25,.6,1.75),.35,shell)
        hc=toB(hm[:,:3]@((g['cl']+g['cr'])/2+A([0,.25,-.95]))+hm[:,3]); 
        if mask: gm=L.flat(BLK,glass=True)
        else: gm,n,l,b=mat('glass'); gl=node(n,'ShaderNodeBsdfGlossy',Roughness=.03); t=node(n,'ShaderNodeBsdfTransparent'); lw=node(n,'ShaderNodeLayerWeight',Blend=.16); mr=node(n,'ShaderNodeMath',operation='MULTIPLY'); l.new(lw.outputs['Fresnel'],mr.inputs[0]); mr.inputs[1].default_value=.8; ms=node(n,'ShaderNodeMixShader'); l.new(mr.outputs[0],ms.inputs[0]); l.new(t.outputs[0],ms.inputs[1]); l.new(gl.outputs[0],ms.inputs[2]); l.new(ms.outputs[0],n['Material Output'].inputs['Surface'])
        bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=64,radius=2.0 if style!='curls' else 2.1,location=tuple(hc)); bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(gm); bpy.context.object.visible_shadow=False
    if mask:
        for o in bpy.data.objects:
            if o in before or o.type!='MESH': continue
            if o.name.startswith('head') or (o.name.startswith('hand') and outfit=='day'): o.data.materials.clear(); o.data.materials.append(L.flat(GRN))
            elif o.name.startswith('Sphere') and o.data.materials and o.data.materials[0].name.startswith('eye'): o.data.materials.clear(); o.data.materials.append(L.flat(BLK))
            elif o.name.startswith(('brow','lash')): o.data.materials.clear(); o.data.materials.append(L.flat(BLK,glass=True))
    # ---- hair or headscarf ----
    if style!='scarf':
        h,rz,sc=HAIR[style]; pth=f'hair/{h}/{h}'; P0,W0,d0=garment(pth,rig); C=(g['cl']+g['cr'])/2+A([0,.25,-.85])
        Q=P0-C; g['hm_c']=hm[:,:3]@C+hm[:,3]
        if style=='bob': y=Q[:,1]; Q[:,1]=np.where(y<-.75,-.75-(1-np.exp((y+.75)*1.5))*.55,y); f=np.clip((-Q[:,1]-.5)/.8,0,1); Q[:,0]*=1-.10*f; Q[:,2]=np.where(Q[:,2]<0,Q[:,2]*(1-.12*f),Q[:,2])
        if style=='curls': up=np.clip((Q[:,1]+.9)/1.2,0,1); Q=Q*A([1.13,1.16,1.12])
        if style=='pony': # bring the tail forward over one shoulder so it can be seen
            low=np.clip((-Q[:,1]-.05)/.75,0,1)*(Q[:,2]<-.35); a=low*np.radians(118 if who=='o' else -118); rr=np.hypot(Q[:,0],Q[:,2]); th=np.arctan2(Q[:,0],-Q[:,2])+a; k=1+low*.0; Q=np.where(low[:,None]>0,np.stack([rr*k*np.sin(th),Q[:,1],-rr*k*np.cos(th)],1),Q)
        P0=Q*sc+C; Wh=np.zeros_like(W0); Wh[:,rig.ix['head']]=1; PP=rig.skin(P0,Wh)
        if style=='long' or style=='pony':
            if outfit!='day': # hair stays inside the helmet ring
                top=(rig.M[rig.ix['neck01']][:,:3]@J('neck')+rig.M[rig.ix['neck01']][:,3])[1]+.10; y=PP[:,1]; PP[:,1]=np.where(y<top+.6,top+.6-(1-np.exp(-(top+.6-y)*.9))*.42,y); cx=PP[:,[0,2]]-A([0,C[2]]); 
        AL=lambda n:tex(n,f'hair/{h}/'+[x for x in os.listdir(AS+'hair/'+h) if x.endswith('diffuse.png')][0]); m=L.flat(BLU,AL) if mask else hairmat2(AL,style); tomesh('hair',PP,d0,m)
        if style=='curls': curls(g,bpy.data.objects['hair'],L.flat(BLU) if mask else plain('curl',(.10,.10,.10),.42,.0),outfit)
    else: scarf(g,mk(lambda:scarfmat(),BLU),outfit)
    # ---- stand on the ground, turned a little ----
    dg=bpy.context.evaluated_depsgraph_get(); lo=1e9
    for o in bpy.data.objects:
        if o not in before and o.name.startswith('shoe'): e=o.evaluated_get(dg); me=e.to_mesh(); lo=min(lo,min(v.co.z for v in me.vertices))
    root=bpy.data.objects.new('girl',None); bpy.context.collection.objects.link(root)
    for o in list(bpy.data.objects):
        if o not in before and o is not root and o.parent is None: o.parent=root; o.matrix_parent_inverse=mathutils.Matrix.Translation((0,0,-lo))
    root.rotation_euler=(0,0,math.radians(turn if turn is not None else (10 if who=='o' else -10))); return root,g
def foot(rig,W,P): return W
def hairmat2(AL,style):
    m,n,l,b=mat('hair'); t=AL(n); im=np.array(t.image.pixels[:],dtype=np.float32).reshape(-1,4); op=im[im[:,3]>.5][:,:3]; mean=float((op@A([.3,.59,.11])).mean()); hs=node(n,'ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=0; l.new(t.outputs[0],hs.inputs['Color']); k=.42/mean; gm=node(n,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); gm.inputs[0].default_value=1; gm.clamp_result=False; g2=node(n,'ShaderNodeGamma',Gamma=.8 if style!='curls' else .6); l.new(hs.outputs[0],g2.inputs[0]); l.new(g2.outputs[0],gm.inputs[6]); lm=(mean**2.2)**(.8 if style!='curls' else .6); gm.inputs[7].default_value=(*[.11/max(lm,1e-4)]*3,1); l.new(gm.outputs[2],b.inputs['Base Color']); l.new(t.outputs[1],b.inputs['Alpha']); b.inputs['Roughness'].default_value=.45 if style!='curls' else .8; b.inputs['Specular IOR Level'].default_value=.45 if style!='curls' else .1
    bp=node(n,'ShaderNodeBump',Strength=.6,Distance=.05); l.new(t.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal']); return m
def curls(g,cap,m,outfit):
    # spiral curls growing from the close-cropped cap
    rng=np.random.default_rng(5); C=toB(g['hm_c']); co=np.array([v.co[:] for v in cap.data.vertices]); P=[]; day=outfit=='day'; n=len(co)
    for i in rng.permutation(n)[:1500]:
        p=C+(co[i]-C)*.93; d=p-C; d=d/np.linalg.norm(d)
        front=d[1]<-.45 and d[2]<.55
        L=rng.uniform(.55,.95)*(1.0 if day else .7)*(1+.55*max(0,-d[2]+.25)); L=L*.34 if front and abs(d[0])<.62 else L; r=rng.uniform(.055,.085); turns=L*rng.uniform(5.5,7.5); ph=rng.uniform(0,6.28); side=np.cross(d,[0,0,1]); side/=np.linalg.norm(side)+1e-6; up=np.cross(side,d); pts=[]; q=p.copy(); N=int(turns*9)+4; w=1.0
        for k in range(N):
            t=k/(N-1); dr=d*(1-t)*1.1+np.array([d[0]*.35,max(d[1],-.05)*.35,-1.15])*t; dr/=np.linalg.norm(dr); q=q+dr*L/N; a=ph+turns*6.28*t; env=min(1,t*5); pts.append(q+(side*np.cos(a)+up*np.sin(a))*r*env)
        P.append(pts)
    strands('curls',P,m,.034,.75)
def scarfmat(): m=pp.cloth((.22,.22,.22),weave=90,sheen=.5,fold=.12,name='scarf'); return m
def scarf(g,m,outfit):
    J=g['J']; rig=g['rig']; ec=toB((g['cl']+g['cr'])/2); C=A([0,ec[1]+1.02,ec[2]+.18]); nk=toB(J('neck')); smin,smax,ell,cap=pp.smin,pp.smax,pp.ell,pp.cap; day=outfit=='day'
    def sc(P):
        d=ell(P,(0,C[1]+.05,C[2]+.10),(.95,1.18,1.10)); neck,_=cap(P,(0,C[1]+.12,C[2]-.5),(0,nk[1]-.05,nk[2]+.1),.80,.70); d=smin(d,neck,.35)
        if day: d=smin(d,ell(P,(0,nk[1]-.10,nk[2]-.12),(1.42,1.12,.62)),.32); d=smin(d,ell(P,(.12,nk[1]-.78,nk[2]-.62),(.55,.34,.70)),.4)
        else: d=smin(d,ell(P,(0,nk[1]+.0,nk[2]+.18),(.95,.90,.35)),.25)
        ang=np.arctan2(P[...,0],-(P[...,1]-nk[1])); z=P[...,2]-nk[2]; low=1/(1+np.exp((z-.75)*5)); dia=z*1.0+.42*P[...,0]; d-=low*(.055*np.sin(dia*8+np.cos(ang)*2.5)+.018*np.sin(dia*15+ang*2)); d-=(1-low)*.016*np.sin(P[...,1]*7+P[...,2]*3+np.abs(P[...,0])*3)
        f=np.sqrt((P[...,0]/.665)**2+((P[...,2]-(ec[2]-.35))/.72)**2)-1; op=np.maximum(f*.6,P[...,1]-(ec[1]+.55)); return smax(d,-op,.05)
    o=pp.march('scarf',sc,(-1.7,C[1]-2.0,nk[2]-1.7),(1.7,C[1]+1.5,C[2]+1.4),.034,m,smooth=12)
    # the head part follows the head; the drape stays on the shoulders
    Ry=lambda b:b[:,[0,2,1]]*A([1,1,-1]); co=np.array([v.co[:] for v in o.data.vertices]); Y=co[:,[0,2,1]].copy(); Y[:,2]*=-1; Wm=np.zeros((len(Y),len(rig.order))); t=np.clip((co[:,2]-(nk[2]+.15))/.9,0,1); t=t*t*(3-2*t); Wm[:,rig.ix['head']]=t; Wm[:,rig.ix['spine01']]=1-t; Q=toB(rig.skin(Y,Wm)); o.data.vertices.foreach_set('co',Q.ravel()); o.data.update()
def stage(w,h,samples,mask=False):
    s=reset(w,h,1 if mask else samples); wd=bpy.data.worlds.new('w'); s.world=wd; wd.use_nodes=True; bg=wd.node_tree.nodes['Background']; bg.inputs[0].default_value=(.62,.72,.9,1) if not mask else (0,0,0,1); bg.inputs[1].default_value=.42 if not mask else 0; s.render.film_transparent=True; s.render.image_settings.color_mode='RGBA'
    if mask: s.view_settings.view_transform='Raw'; s.view_settings.look='None'; s.cycles.samples=16; s.cycles.use_denoising=False; s.cycles.use_adaptive_sampling=False; s.cycles.max_bounces=0; s.cycles.transparent_max_bounces=24
    else: s.cycles.transparent_max_bounces=16; area((-9,-12,17),(0,0,8),4.5,4600,(1,.94,.86)); area((11,-9,9),(0,0,7),7,1300,(.78,.87,1)); area((6,10,15),(0,0,9),4,2600,(1,.96,.9)); area((-8,9,10),(0,0,9),4,1200,(.8,.9,1))
    return s
if __name__=='__main__':
    who,style,outfit,pose,out,w,h,sp=sys.argv[1:9]; mask='mask' in sys.argv; s=stage(int(w),int(h),int(sp),mask); root,g=figure(who,style,outfit,pose,mask)
    if 'close' in sys.argv: cam((0,-22,12.6),(0,0,12.0),80)
    else: c=cam((0,-60,8.3),(0,0,7.75),60); c.data.type='ORTHO'; c.data.ortho_scale=16.6
    if pose.endswith('blink'): r=s.render; r.use_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=.30,.70,.68,.96
    render(out)
