# Pictures for the games, modelled and lit in 3D. usage: props.py outdir size samples [mask] names...
# Anything made with T() takes the app's colour: it is rendered grey here, and red in the mask.
import sys; sys.path.insert(0,'/tmp/b3d'); from common import *; import numpy as np, os
from person import march,ell,cap,smin,smax,rbox
A=np.array; MASK=False; TAU=math.tau
from mathutils import Matrix
def flat(c):
    m,n,l,b=mat('f'); e=node(n,'ShaderNodeEmission'); e.inputs[0].default_value=(*c,1); l.new(e.outputs[0],n['Material Output'].inputs['Surface']); return m
def M(col,col2=None,rough=.45,scale=4,bump=.25,bd=.03,metal=0,coat=0,sss=0,fine=18,emit=0,stripes=None,contrast=(.35,.65),alpha=1,trans=0,vor=None):
    if MASK: return flat((0,0,0))
    c=rgb(col) if isinstance(col,str) else col; c2=(rgb(col2) if isinstance(col2,str) else col2) if col2 else tuple(x*.72 for x in c)
    m,n,l,b=mat('m'); tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=scale,Detail=8,Roughness=.6); l.new(tc.outputs['Object'],nz.inputs['Vector']); r=ramp(n,[(contrast[0],c2),(contrast[1],c)]); l.new(nz.outputs['Fac'],r.inputs[0]); col_=r.outputs[0]
    if vor: # plates or spots
        v=node(n,'ShaderNodeTexVoronoi',feature='DISTANCE_TO_EDGE',Scale=vor[0]); l.new(tc.outputs['Object'],v.inputs['Vector']); vr=ramp(n,[(0,(0,0,0)),(vor[1],(1,1,1))]); l.new(v.outputs['Distance'],vr.inputs[0]); mx=node(n,'ShaderNodeMix',data_type='RGBA'); l.new(vr.outputs[0],mx.inputs[0]); mx.inputs[6].default_value=(*[x*vor[2] for x in c2],1); l.new(col_,mx.inputs[7]); col_=mx.outputs[2]
    if stripes: # (scale, axis, colour, width)
        sp=node(n,'ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'],sp.inputs[0]); mu=node(n,'ShaderNodeMath',operation='MULTIPLY_ADD'); l.new(sp.outputs[stripes[1]],mu.inputs[0]); mu.inputs[1].default_value=stripes[0]; mu.inputs[2].default_value=stripes[4] if len(stripes)>4 else 0; sn=node(n,'ShaderNodeMath',operation='SINE'); l.new(mu.outputs[0],sn.inputs[0]); rr=ramp(n,[(stripes[3]-.05,(0,0,0)),(stripes[3]+.05,(1,1,1))]); l.new(sn.outputs[0],rr.inputs[0]); mx=node(n,'ShaderNodeMix',data_type='RGBA'); l.new(rr.outputs[0],mx.inputs[0]); l.new(col_,mx.inputs[6]); mx.inputs[7].default_value=(*rgb(stripes[2]),1); col_=mx.outputs[2]
    l.new(col_,b.inputs['Base Color']); f=node(n,'ShaderNodeTexNoise',Scale=fine,Detail=5,Roughness=.65); l.new(tc.outputs['Object'],f.inputs['Vector']); bp=node(n,'ShaderNodeBump',Strength=bump,Distance=bd); l.new(f.outputs['Fac'],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal']); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.12
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.2,.1,.08); b.inputs['Subsurface Scale'].default_value=.12
    if emit: l.new(col_,b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=emit
    if trans: b.inputs['Transmission Weight'].default_value=trans; b.inputs['IOR'].default_value=1.3
    b.inputs['Alpha'].default_value=alpha; return m
def T(k=1.0,**kw): # takes her colour
    if MASK: return flat((1,0,0))
    g=.36*k; return M((g,g,g),(g*.62,)*3,**kw)
def belly(top,bottom,axis=2,at=0,soft=.12): # two materials blended by height
    if MASK: return None
SPH={}
def sph(r,loc,m,s=(1,1,1),rot=(0,0,0)): # one shared ball shape, copied: far quicker than making each one with an operator
    q=(96,64) if r>.05 else (28,18); k=(q,id(m))
    try: me=SPH[q]; me.name
    except (KeyError,ReferenceError):
        a,b=q; V=[(math.sin(i/b*math.pi)*math.cos(j/a*TAU),math.sin(i/b*math.pi)*math.sin(j/a*TAU),math.cos(i/b*math.pi)) for i in range(1,b) for j in range(a)]+[(0,0,1),(0,0,-1)]; t=(b-1)*a
        F=[(i*a+j,(i+1)*a+j,(i+1)*a+(j+1)%a,i*a+(j+1)%a) for i in range(b-2) for j in range(a)]+[(t,j,(j+1)%a) for j in range(a)]+[(t+1,(b-2)*a+(j+1)%a,(b-2)*a+j) for j in range(a)]; me=bpy.data.meshes.new('ball'); me.from_pydata(V,[],F); me.polygons.foreach_set('use_smooth',[True]*len(F)); me.use_fake_user=True; SPH[q]=me
    n=me.copy(); n.transform(Matrix.Scale(r,4)); n.materials.append(m); o=bpy.data.objects.new('sph',n); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=s; return o
def cyl(r,h,loc,m,rot=(0,0,0),r2=None,bev=.01,v=96): bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=h,location=loc,rotation=rot); o=bpy.context.object; bpy.ops.object.shade_smooth_by_angle(angle=.6); o.data.materials.append(m); bv(o,bev); return o
def bv(o,w,seg=3):
    if w: b=o.modifiers.new('b','BEVEL'); b.width=w; b.segments=seg; b.limit_method='ANGLE'
    return o
def box(s,loc,m,rot=(0,0,0),bev=.02): bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(m); bv(o,bev); bpy.ops.object.shade_smooth_by_angle(angle=.6); return o
def tor(R,r,loc,m,rot=(0,0,0)): bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=128,minor_segments=32,location=loc,rotation=rot); o=bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
def spline(P,n): # smooth path through points
    P=A(P,float); t=np.linspace(0,len(P)-1,n); Q=[]
    for x in t:
        i=min(int(x),len(P)-2); u=x-i; p0,p1,p2,p3=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]; Q.append(.5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u**3))
    return A(Q)
def sweep(P,R,m,n=60,seg=40,up=(0,0,1),name='sweep',shape=None): # R: radius or (across, up) at each point
    P=spline(P,n); R=A([[r,r] if np.isscalar(r) else r for r in R],float); R=np.maximum(spline(R,n),.002); V=[];F=[]; U=A(up,float)
    for i in range(n):
        d=P[min(i+1,n-1)]-P[max(i-1,0)]; d/=np.linalg.norm(d)+1e-9; a=np.cross(d,U); a/=np.linalg.norm(a)+1e-9; b=np.cross(a,d); 
        for j in range(seg): q=j/seg*TAU; c,s=math.cos(q),math.sin(q); V.append(tuple(P[i]+a*c*R[i,0]+b*s*R[i,1]))
    for i in range(n-1):
        for j in range(seg): F.append((i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j))
    F+=[tuple(range(seg))[::-1],tuple((n-1)*seg+j for j in range(seg))]; return obj(name,V,F,m,True)
def lathe(prof,m,loc=(0,0,0),rot=(0,0,0),seg=96,sub=1): # profile of (radius, height)
    V=[(r*math.cos(j/seg*TAU),r*math.sin(j/seg*TAU),z) for r,z in prof for j in range(seg)]; F=[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(len(prof)-1) for j in range(seg)]; o=obj('lathe',V,F,m,True); o.location=loc; o.rotation_euler=rot
    if sub: s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub
    return o
def sheet(pts,m,thick=.012,wave=0): # a thin fin or sail from an outline in x,z at y
    V=[tuple(p) for p in pts]; o=obj('sheet',V,[tuple(range(len(V)))],m,True); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=thick; s.offset=0; bv(o,thick*.4,2); return o
def fin(base,tip,m,thick=.02,n=16,curve=.0): # surface between two edges
    a,b=spline(base,n),spline(tip,n); K=8; V=[tuple(a[i]*(1-k/K)+b[i]*k/K+A([0,curve*math.sin(k/K*math.pi)+.012*math.sin(i*2.4)*k/K,0])) for i in range(n) for k in range(K+1)]; F=[(i*(K+1)+k,i*(K+1)+k+1,(i+1)*(K+1)+k+1,(i+1)*(K+1)+k) for i in range(n-1) for k in range(K)]; o=obj('fin',V,F,m,True); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=thick; s.offset=0; return o
def eyes(loc,r,look=(.3,-1,.1),iris='#3a2410'):
    sph(r,loc,M('#f4efe2',rough=.1,coat=1,bump=0)); d=A(look,float); d/=np.linalg.norm(d); sph(r*.62,tuple(A(loc)+d*r*.52),M(iris,rough=.1,coat=1,bump=0)); sph(r*.36,tuple(A(loc)+d*r*.86),M('#050505',rough=.05,coat=1,bump=0)); sph(r*.13,tuple(A(loc)+d*r*1.1+A([-.25,0,.3])*r),M('#ffffff',emit=1.5,bump=0))
P={}
def prop(f): P[f.__name__.strip('_')]=f; return f
# ---------- sea creatures, all facing right ----------
@prop
def manta():
    N,K=80,40; V=[]; top=T(rough=.35,coat=.3,scale=2,contrast=(.4,.7)); 
    for s_ in (1,-1):
        for i in range(N+1):
            v=i/N*2-1; a=abs(v); le=.42-.50*a**1.25+.10*math.exp(-(a/.16)**2); te=-.42+.30*a**.8-.0*a; te=min(te,le-.01)+0; th=.17*(1-a)**1.15+.006
            for k in range(K+1): c=k/K; x=le+(te-le)*c; t=th*(math.sin(math.pi*min(1,c**.62))**.8); V.append((x,v*1.0,.34*a**2.1+s_*t*(1 if s_>0 else .55)))
    g=lambda s_,i,k:(0 if s_>0 else (N+1)*(K+1))+i*(K+1)+k; F=[]
    for i in range(N):
        for k in range(K): F.append((g(1,i,k),g(1,i,k+1),g(1,i+1,k+1),g(1,i+1,k))); F.append((g(-1,i,k),g(-1,i+1,k),g(-1,i+1,k+1),g(-1,i,k+1)))
    o=obj('manta',V,F,top,True); o.data.materials.append(M('#e9eef0',rough=.4)); 
    for i,p in enumerate(o.data.polygons): p.material_index=i%2
    e=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(e); L=[o]
    for y in (-.13,.13): L.append(sweep([(.44,y,.0),(.56,y*1.25,-.03),(.66,y*1.05,-.10)],[(.03,.07),(.022,.06),(.008,.03)],top,n=24)); L.append(sph(.034,(.40,y*1.9,.065),M('#0a0a0c',rough=.1,coat=1)))
    L.append(sweep([(-.36,0,.02),(-.7,.02,.05),(-1.1,-.03,.0)],[.03,.014,.004],top,n=30)); L.append(sweep([(-.33,0,.05),(-.42,0,.14),(-.47,0,.10)],[(.012,.05),(.01,.04),(.004,.01)],top,n=12))
    for x,y,s_ in ((.10,.20,1),(.10,-.20,1)): L.append(sph(.1,(x+.05,y,.135),M('#dfe8ea',rough=.45),(1.1,.9,.14),(0,.12,0)))
    for q in L: q.parent=e
    e.rotation_euler=(math.radians(38),math.radians(-14),math.radians(-28)); e.scale=(.98,)*3; e.location=(.10,0,-.10)
@prop
def turtle():
    sh=T(rough=.4,coat=.35,scale=5,vor=(4.4,.05,.35)); sk=M('#6f8a4a','#c3c98a',rough=.6,vor=(13,.06,.6),contrast=(.3,.6)); L=[]
    L.append(march('shell',lambda Q:smax(ell(Q,(0,0,0),(.62,.46,.30)),-.06-Q[...,2],.03),(-.8,-.6,-.2),(.8,.6,.45),.018,sh)); L.append(march('rim',lambda Q:smax(ell(Q,(0,0,-.04),(.68,.51,.10)),np.abs(Q[...,2]+.04)-.05,.02),(-.8,-.6,-.2),(.8,.6,.1),.016,sh)); L.append(sph(.5,(0,0,-.08),M('#e8dba8',rough=.6),(1.12,.82,.22)))
    L.append(sweep([(.50,0,-.02),(.68,0,.05),(.86,0,.10),(1.0,0,.08)],[(.10,.10),(.11,.11),(.135,.125),(.05,.05)],sk,n=40)); 
    for y in (-.105,.105): L.append(sph(.035,(.90,y,.125),M('#0b0b0b',rough=.08,coat=1)))
    for s_ in (-1,1):
        L.append(sweep([(.36,s_*.34,-.04),(.38,s_*.66,-.02-.06*(s_<0)),(.12,s_*.98,-.10+.16*(s_>0)),(-.20,s_*1.12,-.16+.26*(s_>0))],[(.13,.05),(.15,.035),(.11,.025),(.02,.008)],sk,n=40,up=(0,0,1))); L.append(sweep([(-.45,s_*.24,-.05),(-.68,s_*.40,-.08),(-.90,s_*.44,-.10)],[(.09,.04),(.09,.025),(.03,.01)],sk,n=26))
    e=grp(L); e.rotation_euler=(math.radians(20),math.radians(-16),math.radians(-24)); e.scale=(.92,)*3; e.location=(-.03,0,.0)
def grp(L):
    e=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(e)
    for q in L: q.parent=e
    return e
@prop
def fish():
    b=T(rough=.3,coat=.6,scale=3,stripes=(7.5,0,'#f7f4ea',.80,1.1),vor=(26,.05,.85)); f=T(1.05,rough=.4,scale=6,sss=.3); L=[sweep([(.78,0,0),(.66,0,.01),(.40,0,.03),(.0,0,.03),(-.40,0,.01),(-.62,0,0)],[(.03,.05),(.10,.17),(.17,.36),(.17,.42),(.08,.20),(.035,.11)],b,n=70)]
    L.append(fin([(-.58,0,.10),(-.60,0,0),(-.58,0,-.10)],[(-1.0,0,.36),(-.84,0,0),(-1.0,0,-.36)],f,.02)); L.append(fin([(.38,0,.34),(.0,0,.44),(-.42,0,.20)],[(.20,0,.60),(-.14,0,.74),(-.56,0,.40)],f,.02)); L.append(fin([(.10,0,-.36),(-.14,0,-.34),(-.42,0,-.18)],[(-.02,0,-.64),(-.26,0,-.62),(-.54,0,-.36)],f,.02)); L.append(fin([(.26,-.17,-.02),(.24,-.17,-.14)],[(-.06,-.34,.02),(-.02,-.32,-.30)],f,.018)); eyes((.56,-.105,.09),.062); e=grp(L); e.rotation_euler=(0,0,math.radians(-10)); e.scale=(.95,)*3; e.location=(.08,0,-.04)
@prop
def whale():
    b=T(.8,rough=.4,coat=.3,scale=3); w=M('#e4e9ea',rough=.5,stripes=(70,1,'#9fb0b8',.5)); L=[sweep([(.95,0,-.06),(.80,0,-.02),(.45,0,.02),(.05,0,.02),(-.40,0,.02),(-.72,0,.08),(-.92,0,.16)],[(.05,.06),(.17,.17),(.25,.27),(.26,.29),(.15,.17),(.07,.08),(.04,.035)],b,n=80)]; L.append(sweep([(.94,0,-.12),(.72,0,-.13),(.36,0,-.13),(.0,0,-.10),(-.30,0,-.05)],[(.03,.03),(.165,.105),(.235,.165),(.225,.19),(.12,.13)],w,n=60))
    for s_ in (-1,1): L.append(sweep([(.34,s_*.20,-.14),(.16,s_*.44,-.30),(-.12,s_*.60,-.40)],[(.10,.035),(.09,.025),(.015,.008)],b,n=30)); L.append(sweep([(-.86,s_*.0,.14),(-1.0,s_*.20,.22),(-1.12,s_*.40,.24)],[(.09,.03),(.09,.02),(.012,.006)],b,n=24)); L.append(sph(.022,(.60,s_*.215,-.03),M('#060606',rough=.05,coat=1)))
    L.append(sweep([(-.24,0,.24),(-.34,0,.32),(-.42,0,.31)],[(.02,.07),(.014,.05),(.005,.01)],b,n=14)); 
    for i in range(16): L.append(sph(.012,(.60+.018*(i%8)*1.6+.02,(-1 if i<8 else 1)*(.09-.006*(i%8)),.135-.012*(i%8)),b))
    e=grp(L); e.rotation_euler=(math.radians(12),math.radians(-10),math.radians(-26)); e.scale=(1.0,)*3; e.location=(.06,0,.0)
@prop
def octopus():
    b=T(rough=.35,coat=.4,scale=6,fine=26,bump=.5,sss=.25,vor=(16,.12,.8)); s=M('#f1cdb6',rough=.5); random.seed(3); head=lambda Q:smin(smin(ell(Q,(-.04,.05,.42),(.33,.33,.40)),ell(Q,(.0,-.02,.05),(.29,.27,.22)),.16),ell(Q,(0,0,-.10),(.34,.32,.13)),.12); L=[march('head',head,(-.6,-.6,-.4),(.6,.6,.95),.02,b)]
    for i in range(8):
        a=(i+.5)/8*TAU; c,s_=math.cos(a),math.sin(a); r=1.0; cu=(1 if i%2 else -1)*.28; pts=[(c*.18,s_*.16,-.08),(c*.42,s_*.36,-.24),(c*.66,s_*.52,-.44),(c*.84+cu*.15,s_*.60,-.50),(c*.94+cu*.12,s_*.62,-.36),(c*.86+cu*.02,s_*.60,-.27),(c*.80,s_*.58,-.33)]; L.append(sweep(pts,[.13,.105,.08,.058,.04,.026,.012],b,n=80,seg=24)); q=spline(pts,80)
        for k in range(10,60,4): d=q[k+1]-q[k-1]; d/=np.linalg.norm(d); rr=np.interp(k/79*6,range(7),[.13,.105,.08,.058,.04,.026,.012]); L.append(sph(rr*.33,tuple(q[k]+A([0,-.75,-.6])*rr*.95),s,(1,.5,1)))
    for x in (-.17,.17): L.append(sph(.10,(x,-.20,.17),b)); eyes((x*1.02,-.275,.185),.062,(0,-1,.05),'#d9a441')
    e=grp(L); e.location=(0,0,-.16); e.scale=(.96,)*3
@prop
def jelly():
    g=.42
    if MASK: dome=T()
    else: dome=T(1.5,rough=.15,scale=3,emit=.35,sss=.5,alpha=.72,stripes=(0,0,'#ffffff',9))
    arm=T(1.4,rough=.3,emit=.35,alpha=.75); prof=[(0.0,.50),(.16,.485),(.32,.42),(.45,.29),(.52,.10),(.53,-.02),(.49,-.08),(.45,-.03),(.40,.10),(.26,.24),(0,.31)]; o=lathe(prof,dome,(0,0,.32)); v=o.data.vertices
    for q in v: a=math.atan2(q.co.y,q.co.x); k=1+.035*math.cos(a*12)*min(1,math.hypot(q.co.x,q.co.y)/.4); q.co.x*=k; q.co.y*=k
    for i in range(4): a=i*TAU/4+.5; sph(.10,(math.cos(a)*.17,math.sin(a)*.17,.60),T(1.9,emit=.7),(1,1,.6))
    random.seed(5)
    for i in range(22):
        a=i/22*TAU; r=.47; ph=random.uniform(0,6); L=random.uniform(.75,1.2); sweep([(math.cos(a)*r*(1-.25*t)+.07*math.sin(t*5+ph)*t,math.sin(a)*r*(1-.25*t),.27-L*t) for t in np.linspace(0,1,8)],[.011]*7+[.004],arm,n=50,seg=8)
    for i in range(5): a=i/5*TAU; ph=random.uniform(0,6); sweep([(math.cos(a)*.10*(1+t)+.09*math.sin(t*6+ph)*t,math.sin(a)*.10,.45-1.05*t) for t in np.linspace(0,1,8)],[(.07,.05),(.075,.03),(.06,.04),(.07,.02),(.05,.03),(.05,.015),(.03,.02),(.008,.005)],arm,n=70,seg=14)
@prop
def squid():
    b=T(1.1,rough=.25,coat=.5,scale=9,sss=.4,contrast=(.42,.55)); L=[sweep([(-.98,0,.30),(-.78,0,.25),(-.45,0,.16),(-.05,0,.05),(.14,0,0)],[.012,.09,.17,.18,.155],b,n=60)]; L.append(sweep([(.10,0,.01),(.24,0,-.03),(.38,0,-.07)],[.12,.135,.09],b,n=24))
    for s_ in (-1,1): L.append(fin([(-.96,s_*.01,.30),(-.80,s_*.07,.26),(-.52,s_*.13,.18)],[(-.90,s_*.16,.36),(-.72,s_*.40,.36),(-.46,s_*.26,.22)],b,.03))
    for x in (-1,1): eyes((.25,x*.12,.0),.066,(.2,x*1,.05),'#c9d6e0')
    random.seed(2)
    for i in range(8): a=i/8*TAU; c,s_=math.cos(a),math.sin(a); L.append(sweep([(.36,c*.05,-.07+s_*.05),(.56,c*.12,-.13+s_*.12),(.78,c*.14,-.22+s_*.16+.05*math.sin(i*2)),(.92,c*.16,-.24+s_*.22)],[.036,.028,.018,.005],b,n=40,seg=16))
    for s_ in (-1,1): L.append(sweep([(.36,s_*.03,-.08),(.62,s_*.10,-.26),(.86,s_*.12,-.34),(1.04,s_*.10,-.26),(1.12,s_*.09,-.18)],[.02,.014,.014,.035,.01],b,n=50,seg=14))
    e=grp(L); e.rotation_euler=(0,math.radians(-14),math.radians(-20)); e.scale=(.95,)*3; e.location=(-.04,0,.0)
@prop
def seahorse():
    b=T(1.05,rough=.45,coat=.3,scale=7,stripes=(38,2,'#5a5a5a',.72) if not MASK else None); pts=[(.10,0,.62),(-.06,0,.50),(-.14,0,.28),(-.06,0,.02),(.02,0,-.22),(-.04,0,-.48),(-.12,0,-.72),(.02,0,-.88),(.20,0,-.80),(.20,0,-.62),(.08,0,-.62),(.07,0,-.72)]; R=[(.10,.11),(.10,.11),(.13,.17),(.17,.25),(.13,.19),(.075,.10),(.05,.06),(.042,.046),(.034,.036),(.028,.028),(.02,.02),(.01,.01)]; o=sweep(pts,R,b,n=150,up=(1,0,0)); L=[o]
    q=o.data.vertices; 
    for i in range(150):
        k=1+.07*(math.sin(i*.9)>.2)
        c=np.mean([q[i*40+j].co[:] for j in range(40)],0)
        for j in range(40): p=A(q[i*40+j].co[:]); q[i*40+j].co=tuple(c+(p-c)*(k if i>14 else 1))
    L.append(sweep([(.02,0,.66),(.14,0,.70),(.28,0,.62),(.46,0,.52),(.58,0,.48)],[(.07,.09),(.12,.13),(.075,.08),(.042,.045),(.055,.055)],b,n=50)); 
    for i,(x,z) in enumerate([(.02,.80),(.09,.86),(.16,.84),(-.06,.70),(-.14,.58)]): L.append(sweep([(x,0,z-.08),(x-.03+.02*i*(i<3),0,z+.07)],[.03,.004],b,n=8))
    L.append(fin([(-.22,0,.18),(-.24,0,.0),(-.16,0,-.14)],[(-.46,0,.26),(-.52,0,.04),(-.38,0,-.18)],T(1.5,rough=.4,sss=.4),.014)); eyes((.17,-.115,.73),.036,(.2,-1,0),'#c98a2a'); e=grp(L); e.location=(-.04,0,.02); e.scale=(1.02,)*3
@prop
def crab():
    b=T(rough=.32,coat=.6,scale=6,bump=.6,fine=22,vor=(20,.05,.8)); L=[march('body',lambda Q:smax(ell(Q,(0,0,0),(.52,.36,.22)),-ell(Q,(0,-.42,-.02),(.30,.10,.07)),.05),(-.7,-.6,-.4),(.7,.6,.4),.018,b)]
    for s_ in (-1,1):
        for i in range(4): a=.55-.42*i; L.append(sweep([(s_*.38,.08+a*.2,-.05),(s_*.72,a*.55+.05,.14-.02*i),(s_*.92,a*.75,-.18),(s_*1.0,a*.85,-.40)],[.055,.05,.038,.008],b,n=40,seg=18))
        L.append(sweep([(s_*.34,-.22,0),(s_*.56,-.42,.04),(s_*.62,-.60,.16)],[.07,.08,.07],b,n=30)); c=A([s_*.60,-.66,.34]); L.append(march('claw',lambda Q,c=c,s_=s_:smax(smin(ell(Q,c,(.17,.12,.17)),smin(cap(Q,c+A([s_*.10,0,.08]),c+A([s_*.05,-.02,.40]),.085,.012)[0],cap(Q,c+A([-s_*.09,0,.08]),c+A([-s_*.02,-.02,.36]),.065,.012)[0],.02),.05),-cap(Q,c+A([s_*.01,0,.14]),c+A([s_*.02,0,.5]),.012,.05)[0],.02),tuple(c-.35),tuple(c+A([.35,.35,.5])),.012,b)); L.append(cyl(.026,.30,(s_*.13,-.29,.13),b,(math.radians(14),0,0),bev=0)); eyes((s_*.13,-.33,.27),.055,(0,-1,.1),'#111111')
    e=grp(L); e.location=(0,.1,-.10); e.rotation_euler=(math.radians(14),0,0); e.scale=(.93,)*3
@prop
def angler():
    b=T(.55,rough=.4,coat=.3,scale=5,bump=.8,fine=16); k=M('#1a0a10',rough=.6); f=lambda Q:smax(smin(ell(Q,(.02,0,0),(.60,.36,.50)),cap(Q,A([-.3,0,0]),A([-.72,0,.02]),.25,.09)[0],.2),-smin(ell(Q,(.62,0,-.06),(.40,.40,.27)),ell(Q,(.42,0,-.06),(.30,.24,.20)),.05),.04); L=[march('b',f,(-1,-.6,-.7),(.9,.6,.7),.018,b),sph(.27,(.26,0,-.06),k,(1,.9,.8))]
    random.seed(1)
    for top in (1,-1):
        for i in range(11): a=(i/10-.5)*2.5; x,y=.17+.37*math.cos(a),.31*math.sin(a); z=(.17 if top>0 else -.29)+(.02*math.cos(a*2)); h=random.uniform(.12,.22); L.append(cyl(.020,h,(x+.0,y,z-top*h*.42),M('#f2ecd6',rough=.25,coat=.5),(0 if top<0 else math.pi,math.radians(random.uniform(-10,10)),0),r2=.001,bev=0,v=16))
    L.append(sweep([(.18,0,.46),(.26,0,.78),(.56,0,.86),(.78,0,.66)],[.028,.018,.013,.012],b,n=40,seg=14)); L.append(sph(.075,(.80,0,.60),M('#d8fff0',emit=9,bump=0) if not MASK else flat((0,0,0)))); L.append(sph(.12,(.80,0,.60),M('#8fffe0',emit=1.2,alpha=.22,bump=0) if not MASK else flat((0,0,0))))
    ff=T(.75,rough=.5,sss=.3); L.append(fin([(-.68,0,.10),(-.70,0,0),(-.68,0,-.08)],[(-1.0,0,.30),(-1.04,0,.02),(-1.0,0,-.24)],ff,.02)); L.append(fin([(-.05,0,.48),(-.26,0,.40),(-.46,0,.24)],[(-.18,0,.72),(-.42,0,.66),(-.62,0,.42)],ff,.02)); L.append(fin([(-.12,-.34,-.06),(-.14,-.32,-.2)],[(-.44,-.50,.04),(-.40,-.50,-.32)],ff,.02)); L.append(fin([(-.1,0,-.46),(-.34,0,-.32)],[(-.22,0,-.70),(-.50,0,-.52)],ff,.02)); eyes((.34,-.27,.27),.062,(.5,-1,.1),'#7fd8c8'); e=grp(L); e.rotation_euler=(0,0,math.radians(-24)); e.location=(.02,0,-.08); e.scale=(.96,)*3
def lights():
    w=bpy.data.worlds.new('w'); s=bpy.context.scene; s.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.60,.74,.95,1); bg.inputs[1].default_value=0 if MASK else .55
    if MASK: return
    area((-3,-4,5),(0,0,0),1.8,430,(1,.95,.88)); area((4,-3,1.5),(0,0,0),2.5,120,(.7,.85,1)); area((2.5,4,4),(0,0,0),2,330,(.85,.95,1))
