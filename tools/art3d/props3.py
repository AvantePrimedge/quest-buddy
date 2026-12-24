# Things on land. Same helpers and the same 2-unit box as props.py.
from props import *; import props, props2
from props2 import noisemat, rockball
def heightmesh(f,m,n=180,r=1.0,z0=-.8,name='land'): # a round patch of ground, height from f(x,y)
    V=[];F=[]
    for i in range(n+1):
        for j in range(n): R=r*i/n; a=j/n*TAU; x,y=math.cos(a)*R,math.sin(a)*R; V.append((x,y,f(x,y)))
    for i in range(n):
        for j in range(n): F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    k=len(V); V+=[(math.cos(j/n*TAU)*r,math.sin(j/n*TAU)*r,z0-.06) for j in range(n)]; F+=[(n*n+j,n*n+(j+1)%n,k+(j+1)%n,k+j) for j in range(n)]; return obj(name,V,F,m,True)
def layered(stops,rgh=.9,scale=3,bump=.7,bd=.05,emit=None): # colour by height, broken up by noise. stops: (z from -1 to 1, colour)
    if props.MASK: return flat((0,0,0))
    m,n,l,b=mat('lay'); tc=node(n,'ShaderNodeTexCoord'); sp=node(n,'ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'],sp.inputs[0]); nz=node(n,'ShaderNodeTexNoise',Scale=scale,Detail=11,Roughness=.65); l.new(tc.outputs['Object'],nz.inputs['Vector']); ad=node(n,'ShaderNodeMath',operation='MULTIPLY_ADD'); l.new(nz.outputs['Fac'],ad.inputs[0]); ad.inputs[1].default_value=.5; ad.inputs[2].default_value=-.25; a2=node(n,'ShaderNodeMath',operation='ADD'); l.new(ad.outputs[0],a2.inputs[0]); l.new(sp.outputs['Z'],a2.inputs[1]); mr=node(n,'ShaderNodeMapRange'); l.new(a2.outputs[0],mr.inputs[0]); mr.inputs[1].default_value=-1; mr.inputs[2].default_value=1; r=ramp(n,[((z+1)/2,rgb(c)) for z,c in stops]); l.new(mr.outputs[0],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rgh; bp=node(n,'ShaderNodeBump',Strength=bump,Distance=bd); l.new(nz.outputs['Fac'],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal']); return m
fr=lambda x,y,s=2,o=6,seed=0: noise.fractal(Vector((x*s,y*s,seed)),.9,2.1,o)
@prop
def volcano():
    def f(x,y):
        r=math.hypot(x,y); a=math.atan2(y,x); h=1.42*max(0,1-r/.98)**1.35; rid=abs(math.sin(a*7+fr(x,y,2,3,4)*1.2))*.10*min(1,r*2.4)*max(0,1-r); h+=fr(x,y,3.2,7,1)*.07*min(1,(1-r)*4+.1)-rid
        rim=.20; 
        if r<rim: h=1.42*(1-rim/.98)**1.35-.16*(1-(r/rim)**2)-.02
        return h-.80
    o=heightmesh(f,layered([(-.85,'#4a5a30'),(-.62,'#5a5236'),(-.42,'#4c3b34'),(0,'#3a2c2a'),(.35,'#5a3a30')]),r=.98)
    lv=M('#ff5200','#c81800',emit=1.5,rough=.5,scale=7,bump=.3); sph(.185,(0,0,f(.05,0)+.03),lv,(1,1,.22))
    for a,L in ((-1.35,.80),(-1.95,.52),(-.75,.60),(-2.7,.45)):
        P_=[]; 
        for k in range(12): R=.15+(L-.15)*k/11; b_=a+.16*math.sin(k*.9+a*3)*min(1,k/4); x,y=math.cos(b_)*R,math.sin(b_)*R; P_.append((x,y,f(x,y)+.012))
        P_.insert(0,(math.cos(a)*.08,math.sin(a)*.08,f(0,0)+.05)); sweep(P_,[(.04,.03)]+[(.034*(1-k/13)+.008,.024) for k in range(12)],lv,n=70)
    if not props.MASK:
        random.seed(4); sm=M('#a89a90','#5a4e4c',rough=1,bump=1,bd=.05,fine=9,scale=3)
        for i in range(110): k=random.random()**.8; R=.05+.20*k; a=random.uniform(0,TAU); q=random.random()**.5; sph(random.uniform(.035,.075)*(1+k*.9),(.20*k*k+math.cos(a)*q*R,math.sin(a)*q*R,f(0,0)+.10+k*.56),sm)
        for i in range(15): a=random.uniform(.3,2.8); R=random.uniform(.12,.42); sph(random.uniform(.010,.022),(math.cos(a)*R,-.14,f(0,0)+.1+math.sin(a)*R),M('#ffb347',emit=8,bump=0))
@prop
def rock():
    m=noisemat([(.3,'#4a4650'),(.5,'#807a80'),(.7,'#b8b0ac')],2.4,13,.66,bump=.9,bd=.08) if not props.MASK else flat((0,0,0))
    def r_(R,loc,seed,s):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=7,radius=1); o=bpy.context.object; co=np.array([v.co[:] for v in o.data.vertices]); random.seed(seed); N=[(Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized(),random.uniform(.66,.92)) for _ in range(17)]; k=np.ones(len(co))
        for n_,d in N: q=co@A(n_); k=np.minimum(k,np.where(q>1e-3,d/np.maximum(q,1e-3),9))
        k=k+np.array([noise.fractal(Vector(c*2.4),.9,2.1,6) for c in co])*.035; co=co*k[:,None]*R*A(s); o.data.vertices.foreach_set('co',co.ravel()); bpy.ops.object.shade_smooth_by_angle(angle=.7); o.data.materials.append(m); o.location=loc
    r_(.92,(-.05,0,-.12),3,(1,.8,.80)); r_(.30,(.68,-.36,-.62),8,(1.1,.9,.8)); r_(.18,(-.72,-.46,-.70),12,(1.2,1,.8))
@prop
def crystal():
    random.seed(7); q=lambda k:T(k,rough=.06,coat=1,bump=.05,scale=2,sss=.0,emit=.25)
    def shard(a,b,R,h,k):
        n=6; V=[(math.cos(i/n*TAU+.3)*R,math.sin(i/n*TAU+.3)*R,0) for i in range(n)]+[(math.cos(i/n*TAU+.3)*R*.92,math.sin(i/n*TAU+.3)*R*.92,h*(.80+.05*math.sin(i*2.1))) for i in range(n)]+[(R*.12,0,h)]
        F=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[(n+i,n+(i+1)%n,2*n) for i in range(n)]+[tuple(range(n))[::-1]]; o=obj('sh',V,F,q(k)); bv(o,.012,2); o.rotation_euler=(a,b,random.uniform(0,2)); return o
    for x,y,a,b,R,h,k in ((0,0,.02,.04,.24,1.62,1.25),(-.30,-.06,.1,-.32,.17,1.18,1.1),(.31,-.05,.08,.36,.18,1.24,1.15),(-.52,-.16,.22,-.66,.12,.80,1),(.55,-.14,.2,.74,.12,.78,1.05),(.10,-.30,.34,.10,.13,.72,1.2),(-.16,-.32,.42,-.22,.10,.56,1.1),(.02,.25,-.2,-.1,.18,1.2,.9)): shard(a,b,R,h,k).location=(x,y,-.80)
    m=noisemat([(.3,'#3a3640'),(.7,'#7a7480')],3,11,.66,bump=.8,bd=.07) if not props.MASK else flat((0,0,0)); rockball(.80,(0,0,-.86),m,3,.22,(1,.72,.30))
@prop
def magnet():
    t=T(rough=.25,coat=.8,bump=.04); s_=M('#dfe4e8',metal=.95,rough=.22,bump=.1); L=[]
    def bar(P_,m): return sweep(P_,[(.20,.17)]*len(P_),m,n=90,seg=48,up=(0,1,0))
    L.append(bar([(-.46,0,.34),(-.46,0,.10)]+[(-.46*math.cos(k/10*math.pi),0,-.06-.50*math.sin(k/10*math.pi)) for k in range(11)]+[(.46,0,.10),(.46,0,.34)],t))
    for x in (-.46,.46): L.append(sweep([(x,0,.33),(x,0,.62)],[(.205,.175)]*2,s_,n=8,seg=48,up=(0,1,0)))
    e=grp(L); e.rotation_euler=(math.radians(-8),0,math.radians(-14)); e.location=(0,0,-.10)
    if not props.MASK:
        for x in (-.46,.46):
            for k in (-1,0,1): sweep([(x*.97+k*.10,-.06,.62),(x*.97+k*.16,-.06,.90-.05*abs(k))],[.016,.004],M('#8fe6ff',emit=4,bump=0),n=5,seg=12)
@prop
def iceberg():
    ice=(lambda c,e:M(c,None,rough=.22,coat=.8,bump=.5,bd=.05,scale=2,emit=e,sss=.2)); 
    def peak(R,h,loc,seed,m,flip=False):
        def f(x,y): r=math.hypot(x,y)/R; a=math.atan2(y,x); return h*max(0,1-r)**.80*(1+.30*math.sin(a*3+seed))*.88+abs(fr(x,y,3,5,seed))*.10*min(1,(1-r)*5)-.0
        o=heightmesh(f,m,r=R,z0=0,n=120); o.location=loc; o.data.polygons.foreach_set('use_smooth',[False]*len(o.data.polygons)); d=o.modifiers.new('d','DECIMATE'); d.ratio=.025; 
        if flip: o.rotation_euler=(math.pi,0,0)
        return o
    top=ice('#f2fbff',.12); peak(.52,1.0,(-.14,0,0),1,top); peak(.40,.62,(.36,-.06,0),4,top); peak(.30,.40,(-.56,-.05,0),7,top)
    low=ice('#4fc4e0',.16); peak(.80,.86,(-.02,0,-.02),2,low,True)
    if not props.MASK:
        w=M('#1c86b0','#0f5f88',rough=.06,coat=1,bump=.5,bd=.05,fine=7,alpha=.55); cyl(.98,.025,(0,0,-.01),w,bev=.005)
@prop
def rainbow():
    for i,c in enumerate(('#e8483c','#f08a30','#f4cf3c','#44b058','#3a86d8','#7a54c0')):
        R=.88-i*.066; sweep([(-math.cos(k/16*math.pi)*R,0,-.46+math.sin(k/16*math.pi)*R*1.05) for k in range(17)],[.040]*17,M(c,c,rough=.9,bump=0,emit=.55,alpha=.82),n=90,seg=20,up=(0,1,0))
    w=M('#ffffff','#dfe8f0',rough=1,bump=.6,bd=.06,fine=5,sss=.3); random.seed(5)
    for s_ in (-1,1):
        for k in range(26): a=random.uniform(0,TAU); q=random.random()**.6; x,z=math.cos(a)*q*.30,abs(math.sin(a))*q*.17; r=random.uniform(.06,.12)*(1.25-q*.5); sph(r,(s_*.60+x,-.10+random.uniform(-.08,.08),-.58+z),w,(1.1,1,.9))
def bark(): return M('#7a5638','#46301e',rough=.9,scale=4,bump=1,bd=.06,fine=9)
def leaves(center,R,n,m,size=.075,seed=1,s=(1,1,.8)): # one mesh of small folded leaves on a rounded cloud
    random.seed(seed); V=[];F=[]
    for _ in range(n):
        d=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized(); r=R*(random.random()**.22); p=Vector(center)+Vector((d.x*r*s[0],d.y*r*s[1],d.z*r*s[2])); u=(d+Vector((random.gauss(0,.6),random.gauss(0,.6),random.gauss(0,.6)-.3))).normalized(); w=u.cross(Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1)))).normalized(); q=u.cross(w); L=size*random.uniform(.7,1.3); i=len(V)
        V+=[tuple(p),tuple(p+u*L*.5+w*L*.32+q*L*.1),tuple(p+u*L),tuple(p+u*L*.5-w*L*.32+q*L*.1)]; F+=[(i,i+1,i+2),(i,i+2,i+3)]
    return obj('leaves',V,F,m,True)
@prop
def tree():
    b=bark(); sweep([(.02,0,-.98),(-.02,0,-.60),(.03,0,-.20),(0,0,.25)],[.15,.10,.085,.05],b,n=40,up=(0,1,0))
    for a,z,L in ((.4,-.30,.52),(2.7,-.24,.55),(-.8,-.12,.48),(-2.3,-.06,.46),(1.5,.02,.42)): c,s_=math.cos(a),math.sin(a); sweep([(.02,0,z),(c*L*.5,s_*L*.4,z+L*.42),(c*L,s_*L*.7,z+L*.75)],[.05,.035,.012],b,n=20)
    for k in range(5): a=k/5*TAU+.4; sweep([(0,0,-.84),(math.cos(a)*.16,math.sin(a)*.16,-.95),(math.cos(a)*.30,math.sin(a)*.30,-1.0)],[.07,.045,.01],b,n=14)
    for c,R,s_ in (((0,0,.42),.46,1),((-.42,.02,.16),.36,2),((.42,.0,.18),.37,3),((-.2,-.2,.14),.34,4),((.22,-.2,.30),.34,5),((0,.2,.2),.4,6)): leaves(c,R,5200,T(1.0+.10*(s_%3),rough=.55,bump=0,sss=.1),seed=s_)
def blade(P_,W,m,cup=.12,n=40,K=12,thick=.006,wave=.0): # a real leaf along a path: P_ mid-rib, W half widths
    Q=spline(P_,n); w=spline([[x,0,0] for x in W],n)[:,0]; V=[];F=[]
    for i in range(n):
        d=Q[min(i+1,n-1)]-Q[max(i-1,0)]; d/=np.linalg.norm(d)+1e-9; a=np.cross(d,A([0,-1,0.])); a/=np.linalg.norm(a)+1e-9; u=np.cross(a,d)
        for k in range(K+1): t=k/K*2-1; vein=.012*abs(math.sin((i/n*9+abs(t)*2.2)*math.pi)); V.append(tuple(Q[i]+a*t*max(w[i],.002)+u*(-(cup*abs(t)**1.4)*w[i]*2-vein*w[i]*3+wave*math.sin(i*.8)*abs(t)**2)))
    F=[(i*(K+1)+k,i*(K+1)+k+1,(i+1)*(K+1)+k+1,(i+1)*(K+1)+k) for i in range(n-1) for k in range(K)]; o=obj('blade',V,F,m,True); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=thick; s.offset=0; return o
@prop
def leaf():
    m=T(1.15,rough=.35,coat=.4,bump=.3,fine=30,bd=.02,sss=.1); P_=[(-.62,0,-.62),(-.30,-.06,-.26),(.10,-.09,.12),(.48,-.04,.50),(.80,0,.82)]; blade(P_,[.05,.40,.50,.34,.005],m,cup=.14,n=110,K=30,thick=.014); st=T(1.5,rough=.5,bump=.1); sweep([(-.92,.02,-.90),(-.62,-.02,-.62)]+[(x,y-.035,z) for x,y,z in P_[1:]],[.032,.026,.020,.015,.010,.003],st,n=60)
    a=A([.70,0,-.71]); u=A([.71,0,.70])
    for k in range(9):
        t=.10+k*.092; p=A(P_[0])*(1-t)+A(P_[-1])*t; w=[.10,.28,.38,.42,.42,.37,.29,.20,.11][k]
        for s_ in (-1,1): sweep([tuple(p+A([0,-.095,0])),tuple(p+a*s_*w*.55+u*w*.32+A([0,-.075,0])),tuple(p+a*s_*w*.95+u*w*.70+A([0,-.01,0]))],[.009,.007,.003],st,n=14,seg=10)
@prop
def sprout():
    so=noisemat([(.3,'#2e1d12'),(.7,'#6e4a2e')],5,12,.7,bump=1,bd=.09) if not props.MASK else flat((0,0,0)); rockball(.72,(0,0,-.80),so,5,.16,(1,.8,.36)); g=T(1.15,rough=.4,coat=.3,bump=.1,sss=.15); sweep([(0,0,-.66),(-.04,0,-.25),(.03,0,.08)],[.05,.042,.036],g,n=30,up=(0,1,0))
    blade([(.02,0,.05),(-.26,-.04,.30),(-.56,-.06,.40),(-.84,0,.26)],[.02,.22,.21,.005],g,cup=.2,n=60,K=16,thick=.016); blade([(.03,0,.06),(.22,-.04,.40),(.46,-.06,.66),(.78,0,.70)],[.02,.23,.24,.005],g,cup=.2,n=60,K=16,thick=.016); random.seed(3)
    for _ in range(16): a=random.uniform(0,TAU); R=random.uniform(.45,.80); sph(random.uniform(.02,.05),(math.cos(a)*R,math.sin(a)*R*.6-.1,-.76),so)
@prop
def eagle(): # flying to the right, seen a little from above
    br=M('#6b4728','#38230f',rough=.75,bump=.9,bd=.05,fine=16,scale=6); dk=M('#3a2614','#1e130a',rough=.75,bump=.7,bd=.03,fine=20); wh=M('#f6f1e6','#d8d0be',rough=.8,bump=.6,bd=.03,fine=20); ye=M('#f0ae28',rough=.3,coat=.5,bump=.1); L=[]
    L.append(sweep([(-.40,0,-.10),(-.16,0,-.08),(.12,0,-.02),(.32,0,.06)],[.06,.15,.165,.10],br,n=50)); L.append(sweep([(.26,0,.04),(.40,0,.10),(.52,0,.12),(.60,0,.10)],[.10,.105,.085,.03],wh,n=40)); L.append(sweep([(.57,0,.115),(.68,0,.10),(.725,0,.02)],[.05,.036,.004],ye,n=20))
    for y in (-.062,.062): L.append(sph(.022,(.535,y,.145),M('#120a04',rough=.05,coat=1,bump=0)))
    def feather(p,d,Ln,w,m,droop=.0): p,d=A(p,float),A(d,float); d/=np.linalg.norm(d); L.append(blade([tuple(p),tuple(p+d*Ln*.5+A([0,0,droop*.4])),tuple(p+d*Ln+A([0,0,droop]))],[w*.7,w,w*.25],m,cup=.06,n=14,K=6,thick=.008))
    for i in range(7): a=(i-3)*.17; feather((-.34,(i-3)*.028,-.10),(-1,a*1.1,-.06),.40,.055,wh)
    for s_ in (-1,1):
        bone=[(.14,s_*.10,.02),(.20,s_*.38,.20),(.10,s_*.70,.32),(-.06,s_*.98,.36)]; L.append(sweep(bone,[(.10,.05),(.085,.04),(.055,.028),(.02,.015)],br,n=40)); Q=spline(bone,20)
        for i in range(20): k=i/19; p=Q[i]; d=(-1,s_*(.10+k**2*1.15),-.05+.10*k); feather(p+A([-.02,0,-.012]),d,.46-.10*abs(k-.55)+.06*k,.052,dk); 
        for i in range(17): k=i/16*.86; j=int(k*19); feather(Q[j]+A([-.0,0,.016]),(-1,s_*(.10+k**2*1.0),-.04),.23,.05,br)
    e=grp(L); e.rotation_euler=(math.radians(-52),math.radians(-10),math.radians(-10)); e.scale=(.98,)*3; e.location=(.02,0,-.02)
