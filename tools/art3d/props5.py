# Nature, Ancient History and World of Money objects.
from props import *; import props
from props3 import blade
V_=Vector
def goldm(): return M('#e2a52e','#b87a18',rough=.28,metal=1,bump=.25,bd=.01,fine=20)
def coinat(x,y,z,r=.2,t=.05,rot=(0,0,0),silver=False):
    m=M('#d9dde2','#a8adb4',rough=.25,metal=1,bump=.1) if silver else goldm(); a=cyl(r,t,(0,0,0),m,bev=.008); b=tor(r*.88,.008,(0,0,t/2),m); c=[]
    for k in range(5): an=k/5*TAU; c.append(sph(r*.10,(math.cos(an)*r*.48,math.sin(an)*r*.48,t/2),m,(1,1,.25)))
    c.append(sph(r*.26,(0,0,t/2),m,(1,1,.2))); e=grp([a,b]+c); e.location=(x,y,z); e.rotation_euler=rot; return e
def plate(name,pts,t,m,loc=(0,0,0),rot=(0,0,0),bev=.015): # a flat shape in x,z with thickness
    n=len(pts); V=[(x,-t/2,z) for x,z in pts]+[(x,t/2,z) for x,z in pts]; F=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]; o=obj(name,V,F,m); o.location=loc; o.rotation_euler=rot
    b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3; b.limit_method='ANGLE'; bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.shade_smooth_by_angle(angle=.7); return o
def many(L,r,t): # lots of coins that share two meshes: L is (x,y,z,rot,silver)
    src={}
    for x,y,z,rot,sv in L:
        if sv not in src: src[sv]=coinat(0,0,0,r,t,(0,0,0),sv); src[sv].location=(x,y,z); src[sv].rotation_euler=rot; continue
        e=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(e); e.location=(x,y,z); e.rotation_euler=rot
        for o in src[sv].children: c=o.copy(); bpy.context.collection.objects.link(c); c.parent=e
# ---- nature
@prop
def bee():
    fz=dict(rough=.95,bump=1,bd=.03,fine=34); y=T(1.35,**fz); k=M('#1c1612','#0c0906',**fz); wg=M('#e8f4fa','#c4dcea',rough=.1,coat=.6,bump=.1,alpha=.55); P_=[]
    for i,(x,r) in enumerate(((-.62,.13),(-.52,.22),(-.39,.29),(-.25,.33),(-.10,.33))): sph(r,(x,0,-.10-.10*max(0,-x-.2)),k if i%2==0 else y,(.50,1,1),(0,-.2,0))
    sph(.30,(.18,0,.06),y,(1,.95,.95)); sph(.20,(.50,0,-.02),k,(.85,1.05,1.05))
    for s_ in (-1,1):
        sph(.10,(.56,s_*.145,.03),M('#2a1a14',rough=.08,coat=1,bump=0),(.8,.6,1.25)); sweep([(.62,s_*.06,.12),(.78,s_*.12,.28),(.94,s_*.15,.24)],[.018,.015,.018],k,n=16,seg=10)
        for (cx,cz,L,W,a) in ((.06,.30,.82,.30,1.25),(-.10,.26,.55,.22,1.9)):
            n=40; pts=[(math.cos(t)*L/2+L/2,math.sin(t)*W/2*(1+.35*math.cos(t))) for t in [i/n*TAU for i in range(n)]]; V=[]; dx,dz=math.cos(a),math.sin(a)
            for u,v in pts: V.append((cx+dx*u*.9-dz*v,s_*(.10+u*.62),cz+dz*u*.8+dx*v))
            c=len(V); V.append((cx+dx*L*.4,s_*(.10+L*.28),cz+dz*L*.36)); o=obj('w',V,[(i,(i+1)%n,c) for i in range(n)],wg,True)
            for q in (.25,.5,.75): i=int(n*q); sweep([V[n//2],V_((A(V[i])+A(V[c]))/2),V[i]],[.012,.008,.004],k,n=12,seg=8)
        for x,b in ((.30,.10),(.14,0),(-.02,-.14)): sweep([(x,s_*.18,-.16),(x+b*.6+.05,s_*.34,-.34),(x+b,s_*.36,-.58)],[.030,.024,.012],k,n=20,seg=10)
@prop
def butterfly():
    t=T(1.3,rough=.5,bump=.3,fine=30); k=M('#1e1720',rough=.8,bump=.5); w=M('#fdf6ea',rough=.6,bump=.1); up=[(0,.02),(.10,.30),(.34,.66),(.66,.84),(.88,.80),(.92,.60),(.80,.34),(.66,.12),(.40,-.02),(.12,-.06)]; lo=[(0,-.02),(.20,-.02),(.50,-.08),(.66,-.26),(.62,-.52),(.44,-.70),(.30,-.62),(.18,-.40),(.06,-.20)]
    for s_ in (-1,1):
        L=[]
        for pts,yy in ((up,0),(lo,.03)):
            P=spline([(x,0,z) for x,z in pts]+[(pts[0][0],0,pts[0][1])],70)[:-1]; c=P.mean(0)
            for sc,m,d in ((1.0,k,0),(.86,t,-.016)):
                Q=c+(P-c)*sc; V=[(s_*p[0],yy+d-.10*p[0]*p[0],p[2]) for p in Q]; n=len(V); V.append((s_*c[0],yy+d-.10*c[0]**2,c[2])); o=obj('w',V,[(i,(i+1)%n,n) for i in range(n)],m,True); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.012; L.append(o)
            for i in range(3,66,7): p=c+(P[i]-c)*.94; L.append(sph(.022,(s_*p[0],yy-.03-.10*p[0]**2,p[2]),w,(1,.3,1)))
            for i in range(6,66,10): p=P[i]*.88; L.append(sweep([(s_*.03,yy-.025,c[2]*.12),(s_*(p[0]*.5),yy-.028-.10*(p[0]*.5)**2,p[2]*.52),(s_*p[0],yy-.024-.10*p[0]**2,p[2])],[.014,.010,.005],k,n=16,seg=8))
        e=grp(L); e.rotation_euler=(0,0,s_*-.34)
    sph(.075,(0,-.03,.02),k,(1,1,2.6)); sph(.055,(0,-.03,-.24),k,(1,1,3.4)); sph(.07,(0,-.04,.26),k)
    for s_ in (-1,1): sweep([(s_*.02,-.04,.30),(s_*.10,-.05,.52),(s_*.22,-.05,.66)],[.011,.009,.009],k,n=20,seg=8); sph(.024,(s_*.22,-.05,.665),k)
@prop
def flower():
    t=T(1.35,rough=.6,sss=.3,bump=.25,fine=8); g=M('#4f8f3a','#2f6326',rough=.55,coat=.2); c=M('#f2b632','#b8701a',rough=.9,bump=1,bd=.03,fine=26); L=[]
    sweep([(.0,.06,.28),(.05,.05,-.2),(-.03,.04,-.60),(.0,.02,-1.0)],[.035,.038,.042,.05],g,n=40,up=(0,1,0))
    for s_,z in ((1,-.62),(-1,-.42)): blade([(0,.03,z),(s_*.20,-.02,z+.16),(s_*.44,-.05,z+.22),(s_*.62,-.03,z+.12)],.15,g,.35) if False else None
    for s_,z in ((1,-.66),(-1,-.46)):
        V=[];F=[];n=20
        for i in range(n+1):
            q=i/n; W=.15*math.sin(q*math.pi)**.8*(1-.25*q)+.004; x,y,zz=s_*.62*q,.03-.10*math.sin(q*3),z+.30*q-.10*q*q*2
            for k in range(-4,5): v=k/4; V.append((x,y+v*W*.55+.02,zz+v*W+abs(v)*.03))
        F=[(i*9+k,i*9+k+1,(i+1)*9+k+1,(i+1)*9+k) for i in range(n) for k in range(8)]; o=obj('l',V,F,g,True); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.014
    for ring,(N,R,W,lift,off) in enumerate(((13,.62,.135,.02,0),(13,.54,.12,.09,.5))):
        for j in range(N):
            a=(j+off)/N*TAU+random.Random(j+ring*20).uniform(-.05,.05); V=[];F=[];n=18
            for i in range(n+1):
                q=i/n; r=.14+(R-.14)*q; w=W*(math.sin(min(1,q*1.25+.12)*math.pi*.5)**.8)*(1 if q<.82 else math.sqrt(max(.02,1-((q-.82)/.18)**2))); y=-lift-.10*math.sin(q*2.2)+.05*q*q
                for k in range(-4,5): v=k/4; x_,z_=r,v*w; V.append((x_*math.cos(a)-z_*math.sin(a),y-.02*(1-v*v)+.012*math.cos(v*9),x_*math.sin(a)+z_*math.cos(a)))
            F=[(i*9+k,i*9+k+1,(i+1)*9+k+1,(i+1)*9+k) for i in range(n) for k in range(8)]; o=obj('pt',V,F,t,True); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.012; L.append(o)
    L.append(sph(.185,(0,-.10,0),c,(1,.5,1)))
    for i in range(150): r=.18*math.sqrt(i/150); a=i*2.39996; L.append(sph(.0135,(math.cos(a)*r,-.10-.093*math.sqrt(max(0,1-(r/.19)**2)),math.sin(a)*r),c))
    e=grp(L); e.location=(0,0,.34); e.rotation_euler=(.12,0,-.30); e.scale=(.98,.98,.98)
@prop
def mushroom():
    t=T(1.25,rough=.35,coat=.5,bump=.2,fine=10); w=M('#f6ecd8','#d8c6a4',rough=.8,bump=.6,bd=.02,fine=14,sss=.2)
    def one(x,y,z,s,rz):
        cap_=[(0,.52),(.18,.505),(.38,.44),(.55,.31),(.66,.13),(.70,-.02),(.67,-.055),(.60,-.02)]; L=[lathe(cap_,t),lathe([(.60,-.02),(.40,.05),(.14,.08)],w),lathe([(.16,.10),(.135,-.10),(.14,-.45),(.19,-.72),(.17,-.86),(0,-.88)],w),lathe([(.142,-.10),(.26,-.20),(.29,-.25),(.25,-.235),(.14,-.16)],w)]; R_=random.Random(4)
        for k in range(54): a=k/54*TAU; o=box((.44,.006,.05),(math.cos(a)*.38,math.sin(a)*.38,.0),w,(0,0,a),bev=0); L.append(o)
        for k in range(17):
            a=k*2.4; q=.12+.80*math.sqrt(k/17); r=q*.66; zz=.52*math.sqrt(max(0,1-(r/.70)**2))**1.0; nrm=V_((math.cos(a)*r/.49,math.sin(a)*r/.49,zz/.27)).normalized(); o=sph(R_.uniform(.045,.085)*(1.1-q*.4),(math.cos(a)*r,math.sin(a)*r,zz*.985),w,(1,1,.4)); o.rotation_euler=nrm.to_track_quat('Z','Y').to_euler(); L.append(o)
        e=grp(L); e.location=(x,y,z); e.scale=(s,)*3; e.rotation_euler=(.10,rz,0)
    one(-.10,.05,.18,1.12,.06); one(.56,-.34,-.40,.52,.16)
    gr=M('#4f7a34','#2c4a20',rough=.8); random.seed(3)
    for _ in range(90): a=random.uniform(0,TAU); r=random.uniform(.1,.62); x,y=math.cos(a)*r+.05,math.sin(a)*r*.6; h=random.uniform(.12,.30); d=random.uniform(-.10,.10); sweep([(x,y,-.86),(x+d*.4,y,-.86+h*.6),(x+d,y,-.86+h)],[.014,.010,.002],gr,n=8,seg=6,up=(0,1,0))
# ---- ancient history
@prop
def pyramid():
    t=T(1.3,rough=.95,bump=.9,bd=.03,fine=16,scale=3); random.seed(2); N=13; h=1.45/N; V=[];F=[]
    def blk(x0,x1,y0,y1,z0,z1): i=len(V); V.extend([(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]); F.extend([(i,i+1,i+5,i+4),(i+1,i+2,i+6,i+5),(i+2,i+3,i+7,i+6),(i+3,i,i+4,i+7),(i+4,i+5,i+6,i+7)])
    for r in range(N):
        R=.96*(1-r/N)+.02; z=-.74+r*h
        for s_ in range(4):
            x=-R
            while x<R-.02:
                w=min(random.uniform(.13,.24),R-x); j=random.uniform(0,.012); d=.14; a,b=x+.005,x+w-.005; q=dict(((0,(a,b,-R+j,-R+d)),(1,(R-d,R-j,a,b)),(2,(a,b,R-d,R-j)),(3,(-R+j,-R+d,a,b))))[s_]; blk(*q,z,z+h-.005); x+=w
        blk(-R+.05,R-.05,-R+.05,R-.05,z,z+h-.012)
    o=obj('p',V,F,t); b=o.modifiers.new('b','BEVEL'); b.width=.007; b.segments=1; o.rotation_euler=(0,0,.55); o.scale=(.86,.86,.95); sd=M('#e6c48a','#c89a5a',rough=1,bump=.8,bd=.03,fine=20); sph(1.10,(0,0,-.74),sd,(1,1,.07))
@prop
def temple():
    t=T(1.35,rough=.8,bump=.5,bd=.012,fine=18,scale=3)
    for i in range(3): box((1.86-.14*i,1.18-.14*i,.075),(0,0,-.80+.075*i),t,bev=.008)
    n=24
    def col(x,y):
        pr=[]
        for i in range(9): q=i/8; pr.append((.088*(1-.16*q**1.6),-.60+.86*q))
        seg=n*4; V=[];F=[]
        for r,z in pr:
            for j in range(seg): a=j/seg*TAU; rr=r*(1-.10*abs(math.sin(a*n/2))**.7*1.0) if True else r; V.append((x+math.cos(a)*rr,y+math.sin(a)*rr,z))
        F=[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(8) for j in range(seg)]; obj('c',V,F,t,True); lathe([(.074,.255),(.085,.275),(.112,.31),(0,.312)],t,(x,y,0)); box((.24,.24,.04),(x,y,.33),t,bev=.006)
    for i in range(6): col(-.66+i*.264,-.42); col(-.66+i*.264,.42)
    for y in (-.21,0,.21): col(-.66,y); col(.66,y)
    box((1.60,1.12,.10),(0,0,.40),t,bev=.006); box((1.58,1.10,.09),(0,0,.495),t,bev=.006); box((1.70,1.22,.035),(0,0,.555),t,bev=.006)
    for i in range(13): box((.05,.02,.075),(-.72+i*.12,-.555,.495),t,bev=.004)
    V=[(-.85,-.61,.575),(.85,-.61,.575),(0,-.61,.90),(-.85,.61,.575),(.85,.61,.575),(0,.61,.90)]; o=obj('r',V,[(0,1,2),(5,4,3),(0,2,5,3),(2,1,4,5),(0,3,4,1)],t); bv(o,.008); box((1.1,.6,.8),(0,.08,-.2),M('#3a322a',rough=1,bump=0))
    for s_ in (-1,1): plate('tr',[(s_*.0,.93),(s_*.90,.585),(s_*.90,.555),(s_*.0,.90)] if s_>0 else [(0,.90),(-.90,.555),(-.90,.585),(0,.93)],.05,t,(0,-.62,0),bev=.005)
@prop
def vase():
    t=T(1.25,rough=.38,coat=.4,bump=.3,fine=9); k=M('#1d1512',rough=.3,coat=.6,bump=.15); pf=[(.0,-.86),(.24,-.86),(.25,-.80),(.15,-.72),(.26,-.56),(.44,-.28),(.52,.02),(.47,.26),(.30,.44),(.19,.54),(.17,.70),(.25,.80),(.27,.84),(.22,.84),(.13,.70),(.13,.5)]; S=spline([(r,0,z) for r,z in pf],160); lathe([(max(0,p[0]),p[2]) for p in S],t,sub=0)
    R=lambda z: np.interp(z,[p[2] for p in S[:120]],[p[0] for p in S[:120]])
    def band(z0,z1,m=k,o_=.004): lathe([(R(z0+(z1-z0)*i/10)+o_,z0+(z1-z0)*i/10) for i in range(11)],m,sub=0)
    for a,b in ((-.86,-.74),(-.40,-.36),(-.34,-.31),(.20,.23),(.25,.31),(.56,.70)): band(a,b)
    for i in range(44): # meander-like key pattern
        a=i/44*TAU
        for zz,h_ in ((-.23,.016),(.10,.016)): pass
        pts=[(0,-.02),(0,.10),(.08,.10),(.08,.02),(.045,.02),(.045,.06)]; P=[]
        for u,v in pts: an=a+u*1.55; z=-.06+v; r=R(z)+.004; P.append((math.cos(an)*r,math.sin(an)*r,z))
        for p,q in zip(P,P[1:]): sweep([p,tuple((A(p)+A(q))/2*1.002),q],[.009]*3,k,n=5,seg=6)
    for i in range(26):
        a=i/26*TAU; sweep([(math.cos(a)*(R(-.70)+.004),math.sin(a)*(R(-.70)+.004),-.70),(math.cos(a)*(R(-.56)+.005),math.sin(a)*(R(-.56)+.005),-.56),(math.cos(a)*(R(-.42)+.004),math.sin(a)*(R(-.42)+.004),-.43)],[.028,.020,.002],k,n=12,seg=8)
    for s_ in (-1,1): sweep([(s_*.17,0,.66),(s_*.40,0,.68),(s_*.52,0,.50),(s_*.48,0,.26),(s_*.42,0,.20)],[(.035,.05)]*5,k,n=40,up=(0,1,0))
@prop
def wheel():
    w=M('#9a6a3e','#5e3c20',rough=.8,bump=.8,bd=.02,fine=16,scale=3) if not props.MASK else flat((1,0,0)); w=T(1.0,rough=.8,bump=.8,bd=.02,fine=16,scale=3); ir=M('#5a5650','#38342f',rough=.5,metal=.8,bump=.5); L=[]
    pr=[(.78,-.075),(.90,-.075),(.90,.075),(.78,.075),(.78,-.075)]; L.append(lathe(pr,w,sub=0)); L.append(lathe([(.90,-.085),(.935,-.085),(.935,.085),(.90,.085)],ir,sub=0)); L.append(lathe([(0,.16),(.11,.16),(.13,.12),(.19,.10),(.19,-.10),(.13,-.12),(0,-.16)],w)); L.append(tor(.165,.022,(0,0,.105),ir)); L.append(cyl(.06,.36,(0,0,0),ir))
    for i in range(10): a=i/10*TAU; c,s=math.cos(a),math.sin(a); L.append(sweep([(c*.16,s*.16,0),(c*.45,s*.45,0),(c*.80,s*.80,0)],[.055,.042,.048],w,n=20,seg=16)); L.append(sph(.018,(c*.84,s*.84,.076),ir))
    e=grp(L); e.rotation_euler=(math.radians(78),0,math.radians(-28))
@prop
def scroll():
    p=T(1.5,rough=.9,bump=.5,bd=.012,fine=22,scale=2,contrast=(.25,.75)); w=M('#7a4a28','#4a2a14',rough=.5,coat=.3); ink=M('#3a2418',rough=1,bump=0); g=goldm(); V=[];F=[]; n=60
    for i in range(n+1):
        z=.62-1.24*i/n; y=.03*math.sin(z*4)
        for j in range(13): x=-.60+1.2*j/12+(.008*math.sin(z*23+j) if j in (0,12) else 0); V.append((x,y,z))
    F=[(i*13+j,i*13+j+1,(i+1)*13+j+1,(i+1)*13+j) for i in range(n) for j in range(12)]; o=obj('p',V,F,p,True); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.012
    for s_ in (-1,1):
        z=s_*.68; cyl(.105,1.2,(0,-.05,z),p,(0,math.pi/2,0)); cyl(.045,1.5,(0,-.05,z),w,(0,math.pi/2,0))
        for q in (-1,1): lathe([(0,0),(.075,.0),(.085,.03),(.05,.07),(.07,.11),(.045,.16),(0,.17)],g,(q*.66,-.05,z),(0,q*math.pi/2,0))
    def st(P): sweep([(x,-.045+0*z,z) for x,z in P],[.013]*len(P),ink,n=24,seg=8,up=(0,1,0))
    ys=[.40,.13,-.14,-.41]
    for r,z in enumerate(ys): # invented picture signs: sun, wave, bird, eye, reed, hill
        for c in range(5):
            x=-.44+c*.22; k=(r*2+c)%6; c_=lambda R,x0=x,z0=z: [(x0+math.cos(a/12*TAU)*R,z0+math.sin(a/12*TAU)*R) for a in range(13)]
            if k==0: st(c_(.065)); sph(.018,(x,-.05,z),ink)
            elif k==1: st([(x-.08+i*.02,z+.03*(1 if i%2 else -1)) for i in range(9)])
            elif k==2: st([(x-.08,z-.02),(x-.02,z+.03),(x+.04,z+.07),(x+.08,z+.05)]); st([(x-.02,z+.02),(x-.02,z-.07)]+[(x+.02,z-.07)])
            elif k==3: st([(x-.09,z),(x,z+.05),(x+.09,z),(x,z-.05),(x-.09,z)]); sph(.022,(x,-.05,z),ink)
            elif k==4: st([(x,z-.08),(x,z),(x+.01,z+.08)]); st([(x,z),(x+.05,z+.03),(x+.06,z+.07)]); st([(x,z),(x-.05,z+.03),(x-.06,z+.07)])
            else: st([(x-.08,z-.05),(x-.04,z+.05),(x,z-.03),(x+.04,z+.05),(x+.08,z-.05)])
    e=grp([o for o in bpy.data.objects if o.type=='MESH']); e.rotation_euler=(-.08,0,.16)
@prop
def mask(): # a golden face, calm, with a striped headcloth
    from person import march,ell,smin,smax,cap
    g=T(1.35,rough=.24,metal=1,bump=.12,fine=10); bl=M('#1f4fa8','#16387c',rough=.3,coat=.6,bump=.1); k=M('#12100e',rough=.2,coat=.8,bump=0); w=M('#f8f4ea',rough=.3,coat=.6,bump=0)
    def f(P):
        d=smin(ell(P,(0,0,.10),(.34,.26,.44)),ell(P,(0,-.04,-.20),(.22,.20,.20)),.12)
        d=smin(d,cap(P,(0,-.24,.20),(0,-.335,.0),.032,.050)[0],.06); d=smin(d,ell(P,(-.045,-.27,-.02),(.035,.04,.028)),.03); d=smin(d,ell(P,(.045,-.27,-.02),(.035,.04,.028)),.03)
        for s_ in (-1,1): d=smin(d,ell(P,(s_*.19,-.15,.0),(.10,.08,.10)),.08); d=-smin(-d,ell(P,(s_*.14,-.285,.14),(.085,.06,.045)),.05); d=smin(d,cap(P,(s_*.06,-.235,.235),(s_*.23,-.17,.235),.020,.014)[0],.04)
        d=smin(d,ell(P,(0,-.235,-.125),(.095,.05,.020)),.022); d=smin(d,ell(P,(0,-.23,-.170),(.075,.05,.024)),.022); return d
    march('face',f,(-.42,-.42,-.52),(.42,.30,.62),.012,g,smooth=5)
    for s_ in (-1,1):
        sph(.075,(s_*.14,-.185,.14),w,(1.05,.55,.52)); sph(.036,(s_*.14,-.222,.142),k,(1,.4,1)); sweep([(s_*.055,-.225,.13),(s_*.10,-.24,.178),(s_*.17,-.225,.182),(s_*.23,-.185,.145),(s_*.31,-.12,.14)],[.008,.011,.012,.013,.006],bl,n=30,seg=8); sweep([(s_*.065,-.225,.12),(s_*.14,-.225,.095),(s_*.23,-.185,.14)],[.007,.009,.009],bl,n=20,seg=8); sweep([(s_*.05,-.262,.232),(s_*.15,-.225,.262),(s_*.27,-.13,.225)],[.012,.014,.006],bl,n=20,seg=8)
    N=30
    for i in range(N): # striped headcloth: rounded over the crown, wide at the ears, hanging to the shoulders
        z=.70-1.50*i/(N-1); W=float(np.interp(z,[-.8,-.45,-.1,.2,.42,.56,.66,.70],[.50,.58,.66,.60,.50,.38,.22,.10])); D=W*(.62 if z>.2 else .50); cut=0 if z>.47 else math.radians(float(np.interp(z,[-.8,-.3,.1,.47],[24,36,46,40])))
        P=[(W*math.sin(t),-.02-(D*math.cos(t))*(1.0 if z>.1 else 1.0),z) for t in np.linspace(cut+.001,TAU-cut-.001,17)]; sweep(P,[(.040,.030)]*17,bl if i%2 else g,n=70,seg=12)
    sweep([(-.385,-.06,.22),(-.30,-.20,.40),(0,-.27,.50),(.30,-.20,.40),(.385,-.06,.22)],[(.045,.03)]*5,g,n=50,up=(0,1,0)); cyl(.045,.34,(0,-.27,-.50),bl,(.12,0,0),r2=.058); 
    for i in range(6): tor(.052,.010,(0,-.27+(i-2.5)*.006,-.63+i*.052),g,(.12,0,0))
    sph(.055,(0,-.31,.52),bl,(1,.7,1.3))
@prop
def drum():
    t=T(1.15,rough=.7,bump=.7,bd=.02,fine=14,scale=3); sk=M('#f2e2c2','#d8bd90',rough=.8,bump=.5,sss=.2,fine=10); r=M('#e8dcc0','#b8a07a',rough=.9,bump=.6,fine=40); N=14
    lathe([(.0,-.80),(.36,-.80),(.40,-.74),(.46,-.40),(.56,.0),(.62,.34),(.62,.46)],t); lathe([(0,.505),(.55,.50),(.64,.47),(.665,.40),(.665,.28),(.64,.27)],sk); tor(.672,.030,(0,0,.30),r); tor(.43,.028,(0,0,-.62),r)
    for i in range(N):
        a,b,c=i/N*TAU,(i+.5)/N*TAU,(i+1)/N*TAU
        for p,q in ((a,b),(c,b)): sweep([(math.cos(p)*.69,math.sin(p)*.69,.29),(math.cos((p+q)/2)*.60,math.sin((p+q)/2)*.60,-.15),(math.cos(q)*.45,math.sin(q)*.45,-.61)],[.017]*3,r,n=16,seg=8)
    for s_ in (-1,1): st=M('#8a5a30',rough=.6); e=grp([sweep([(-.5,0,0),(0,0,0),(.42,0,0)],[.022,.022,.026],st,n=12,seg=12),sph(.075,(.46,0,0),sk)]); e.location=(s_*.16,-.12+.1*s_,.60); e.rotation_euler=(0,-.18,.5+s_*.5)
@prop
def harp():
    t=T(1.2,rough=.3,metal=.75,coat=.4,bump=.3,fine=14); s=M('#fff4d8',rough=.3,emit=.35,bump=0); g=M('#3a7ab8',rough=.3,coat=.7,bump=.1); base=[(-.52,0,-.80),(-.66,0,-.30),(-.60,0,.26),(-.34,0,.66),(.02,0,.86)]; sweep(base,[.075,.085,.075,.06,.045],t,n=60,up=(0,1,0))
    box_=[(-.56,0,-.78),(-.10,0,-.76),(.36,0,-.70),(.78,0,-.60)]; sweep(box_,[(.17,.11),(.20,.13),(.17,.11),(.07,.05)],t,n=60,up=(0,1,0)); B=spline(base,60); X=spline(box_,60); sph(.085,(.05,0,.88),t); sph(.045,(.05,-.075,.88),g)
    for i in range(9): q=i/8; a=B[int(20+36*q)]; b=X[int(10+44*q)]; sweep([tuple(a),tuple((a+b)/2),tuple(b+A([0,0,.08]))],[.009]*3,s,n=6,seg=8,up=(0,1,0)); sph(.026,(a[0],-.075,a[2]),g)
    for q in (.15,.35,.55,.75): p=X[int(60*q)]; sph(.04,(p[0],-.17*(1 if q<.6 else .8),p[2]-.01),g,(1,.5,1))
@prop
def horn():
    t=T(1.2,rough=.28,coat=.5,bump=.35,fine=8,scale=3); g=goldm(); P=[(-.86,0,.34),(-.76,0,.0),(-.48,0,-.30),(-.08,0,-.38),(.32,0,-.20),(.56,0,.14),(.66,0,.50)]; R=[.035,.06,.10,.15,.21,.27,.33]; sweep(P,R,t,n=120,up=(0,1,0)); S=spline(P,120); Q=spline([[r,r] for r in R],120)
    for i in (6,34,62,92,114):
        d=V_(S[min(119,i+1)]-S[i-1]).normalized(); o=tor(Q[i][0]+.006,.020 if i<110 else .034,tuple(S[i]),g); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    d=V_(S[119]-S[117]).normalized(); o=cyl(.31,.012,tuple(S[119]+A(d)*.006),M('#1c120c',rough=1,bump=0)); o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); lathe([(0,0),(.05,.0),(.062,.05),(.03,.10)],g,(-.87,0,.31)); 
    sweep([(-.62,-.06,-.16),(-.30,-.10,-.78),(.10,-.10,-.72),(.34,-.16,-.22)],[.020]*4,M('#7a3a2a',rough=.8),n=40,up=(0,1,0)); e=grp([o for o in bpy.data.objects if o.type=='MESH']); e.rotation_euler=(0,0,.45)
@prop
def fire():
    w=M('#6a4426','#2e1b0e',rough=.95,bump=1,bd=.05,fine=8,scale=3); st=M('#8a8480','#5a5552',rough=.95,bump=.9,bd=.04,fine=6); random.seed(8)
    for i in range(12): a=i/12*TAU; sph(random.uniform(.13,.17),(math.cos(a)*.62,math.sin(a)*.62,-.80),st,(1,.85,.75),(0,0,a))
    for i in range(6): a=i/6*TAU+.3; sweep([(math.cos(a)*.55,math.sin(a)*.55,-.78),(math.cos(a)*.26,math.sin(a)*.26,-.52),(math.cos(a)*-.05,math.sin(a)*-.05,-.22)],[.075,.07,.055],w,n=16,seg=14)
    def fl(x,y,h,r,m,ph): sweep([(x,y,-.74),(x+.05*math.sin(ph),y,-.74+h*.22),(x-.09*math.sin(ph+.8),y,-.74+h*.55),(x+.08*math.sin(ph+1.9),y,-.74+h)],[r*.7,r,r*.55,.004],m,n=50,seg=28,up=(0,1,0))
    o_=M('#d83000','#b01800',emit=.9,bump=0,alpha=.6); y_=M('#f07800','#e05000',emit=1.1,bump=0,alpha=.7); c_=M('#ffc83a',emit=1.2,bump=0)
    for x,y,h,r,p in ((0,.02,1.62,.31,.4),(-.28,.05,1.10,.21,2.2),(.28,.04,1.22,.22,4.0),(-.13,-.16,.92,.18,5.1),(.15,-.18,.80,.17,1.2)): fl(x,y,h,r,o_,p); fl(x,y-.05,h*.70,r*.70,y_,p+.2); fl(x,y-.09,h*.42,r*.42,c_,p+.3)
    for _ in range(10): sph(random.uniform(.010,.018),(random.uniform(-.4,.4),-.1,random.uniform(.4,.95)),y_)
@prop
def egg():
    e_=M('#f0d8b8','#d8b08a',rough=.6,sss=.3,bump=.12,fine=60); sp=M('#a87048',rough=.8,bump=0); st=[M(c,rough=.9,bump=.5) for c in ('#d8b060','#b88a3e','#f0cf86')]; random.seed(5)
    for x,y,rz,ry in ((-.34,-.06,.2,.25),(.32,-.02,-.3,-.22),(0,.26,.1,.02)): o=lathe([(.34*math.sin(t)*(1-.13*math.cos(t)),-.47*-math.cos(t) if False else .46*math.cos(t)) for t in [i/28*math.pi for i in range(29)]],e_,(x,y,.0)); o.rotation_euler=(-.1,ry,rz); [sph(random.uniform(.006,.013),(x+.0,y,0),sp) for _ in range(0)]
    for i in range(420): a=random.uniform(0,TAU); q=random.random(); R=.46+.30*q; z=-.66+.36*q+random.uniform(-.05,.05); da=random.uniform(.35,.8)*random.choice((-1,1)); P=[(math.cos(a+da*u)*(R+random.uniform(-.03,.03)),math.sin(a+da*u)*(R*.8+random.uniform(-.03,.03)),z+random.uniform(-.05,.06)) for u in (0,.5,1)]; sweep(P,[.010,.012,.006],random.choice(st),n=10,seg=6)
    sph(.62,(0,0,-.56),st[1],(1,.8,.28))
# ---- money
@prop
def stack():
    random.seed(2)
    for x,y,n,sv in ((-.50,.02,6,0),(.02,.10,12,0),(.52,-.04,8,1)):
        for i in range(n): coinat(x+random.uniform(-.014,.014),y+random.uniform(-.014,.014),-.74+i*.098,.255,.092,(0,0,random.uniform(0,6)),bool(sv))
    coinat(-.14,-.46,-.52,.25,.08,(1.32,0,.25)); coinat(.42,-.52,-.745,.25,.08,(0,0,.5))
@prop
def jar():
    gl=M('#dff2f6',rough=.03,bump=0,coat=1,alpha=.20); lid=T(1.1,rough=.35,metal=.6,bump=.15); lathe([(0,-.84),(.46,-.84),(.56,-.78),(.58,-.66),(.58,.26),(.52,.42),(.42,.50),(.42,.60)],gl); random.seed(12)
    lathe([(0,.76),(.44,.76),(.47,.73),(.47,.58),(.43,.565)],lid); box((.30,.035,.01),(0,-.05,.762),M('#1a1512',rough=1,bump=0),bev=0)
    for i in range(20): tor(.468,.004,(0,0,.60),lid) if i==0 else None
    L=[]
    for i in range(86): lay=i//9; a=random.uniform(0,TAU); r=.34*math.sqrt(random.random()); L.append((math.cos(a)*r,math.sin(a)*r,-.78+lay*.075,(random.uniform(-.45,.45),random.uniform(-.45,.45),a),random.random()<.35))
    many(L,.165,.04)
    pp=M('#f6efdc',rough=.8,bump=.1); 
    V=[];F=[]
    for i in range(21): a=-math.pi/2-.42+.84*i/20; [V.append((math.cos(a)*.592,math.sin(a)*.592,z)) for z in (.02,.30)]
    F=[(2*i,2*i+2,2*i+3,2*i+1) for i in range(20)]; o=obj('lab',V,F,pp,True); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.008; star=T(1.2,rough=.5); pts=[(math.sin(i/10*TAU)*(.085 if i%2==0 else .038),.16+math.cos(i/10*TAU)*(.085 if i%2==0 else .038)) for i in range(10)]; plate('st',pts,.012,star,(0,-.605,0),bev=.002)
@prop
def cart(): # a supermarket trolley
    m=M('#d5dae0','#a4abb4',rough=.22,metal=1,bump=.05); t=T(1.2,rough=.45,coat=.4,bump=.1); k=M('#22252a',rough=.6,bump=.1); W=lambda x,y,z:(x,y,z); lo=lambda u,v:(-.52+u*1.10*.92+.02,(-.30+.60*v)*(.80+.04*u),-.10+.04*u); hi=lambda u,v:(-.66+u*1.36,(-.36+.72*v)*1.0,.48-.05*u)
    def rod(P,r=.012): sweep([P[0],tuple((A(P[0])+A(P[-1]))/2),P[-1]] if len(P)==2 else P,[r]*max(3,len(P)),m,n=max(6,len(P)*5),seg=8,up=(.1,1,.2))
    mixp=lambda a,b,q: tuple(A(a)*(1-q)+A(b)*q)
    for v in (0,1):
        for i in range(15): u=i/14; rod([lo(u,v),hi(u,v)],.008)
        for q in (.0,.2,.4,.6,.8): rod([mixp(lo(0,v),hi(0,v),q),mixp(lo(1,v),hi(1,v),q)],.008)
        rod([hi(0,v),hi(1,v)],.024)
    for u in (0,1):
        for i in range(9): v=i/8; rod([lo(u,v),hi(u,v)],.008)
        for q in (.0,.2,.4,.6,.8): rod([mixp(lo(u,0),hi(u,0),q),mixp(lo(u,1),hi(u,1),q)],.008)
        rod([hi(u,0),hi(u,1)],.024)
    for i in range(12): v=i/11; rod([lo(0,v),lo(1,v)],.008)
    for v in (-.30,.30):
        sweep([(-.84,v,.56),(-.66,v,.44),(-.54,v,-.10),(-.56,v,-.52),(-.52,v,-.68)],[.024]*5,m,n=40,up=(0,1,0)); sweep([(-.55,v,-.50),(.1,v*.9,-.62),(.56,v*.7,-.68)],[.024]*3,m,n=20,up=(0,1,0)); sweep([(-.10,v,-.10),(.16,v*.9,-.36),(.30,v*.8,-.64)],[.018]*3,m,n=20,up=(0,1,0))
        for x,vv in ((-.52,v),(.54,v*.7)): cyl(.095,.05,(x,vv,-.80),k,(math.pi/2,0,0)); cyl(.035,.06,(x,vv,-.80),m,(math.pi/2,0,0)); box((.05,.08,.14),(x,vv,-.70),m)
    cyl(.045,.76,(-.85,0,.565),t,(math.pi/2,0,0)); 
    # shopping
    sph(.13,(-.22,-.10,.10),M('#d8382e','#a82018',rough=.25,coat=.7)); sph(.12,(-.04,-.16,.08),M('#7fb83a','#5a9226',rough=.3,coat=.6)); box((.26,.20,.52),(.16,.06,.28),M('#f0ead8',rough=.6,bump=.05),(0,.05,.3)); box((.265,.205,.14),(.16,.06,.34),t,(0,.05,.3)); box((.30,.22,.34),(.44,-.02,.18),M('#e8b04a',rough=.6,bump=.05),(0,-.06,-.2)); sph(.24,(-.30,.10,.30),M('#4f9a3a','#2f6a24',rough=.7,bump=1,bd=.06,fine=5),(1,1,.9))
    sweep([(.02,.10,.12),(.10,.12,.50),(.06,.10,.84)],[.05,.055,.03],M('#d99a4a','#b06a24',rough=.8,bump=.5),n=20,up=(0,1,0))
@prop
def note(): # an invented banknote
    t=T(1.4,rough=.55,bump=.06); d=T(.55,rough=.6,bump=.05); w=M('#f8f4ea',rough=.6,bump=0); cl=M('#dff0f4',rough=.05,coat=1,bump=0,alpha=.55)
    def one(dy,rz,z):
        n=60; V=[];F=[];f=lambda x: .05*math.sin(x*2.6+.4)
        def sheet(x0,x1,z0,z1,m,off,th=.008):
            V=[];F=[]
            for i in range(n+1):
                x=x0+(x1-x0)*i/n
                for zz in (z0,z1): V.append((x,f(x)-off,zz))
            F=[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)]; o=obj('n',V,F,m,True); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=th; return o
        L=[sheet(-.92,.92,-.44,.44,t,0)]
        for a,b,c,e in ((-.88,.88,.385,.40),(-.88,.88,-.40,-.385),(-.88,-.865,-.40,.40),(.865,.88,-.40,.40)): L.append(sheet(a,b,c,e,d,.008,.004))
        def line(P,r=.006,m=d): return sweep([(x,f(x)-.010,zz) for x,zz in P],[r]*len(P),m,n=80,seg=6,up=(0,1,0))
        for k in range(9): L.append(line([(.16+(.05+.026*k)*math.cos(a/16*TAU)*(1+.13*math.cos(a/16*TAU*4)),(.05+.026*k)*math.sin(a/16*TAU)*(1+.13*math.cos(a/16*TAU*4))) for a in range(17)],.0045))
        for k in range(7): L.append(line([(-.84+i*.075,-.30+k*.026+.035*math.sin(i*1.3+k*.35)) for i in range(9)],.004))
        L.append(sheet(.58,.80,-.34,.34,cl,.006,.006)); 
        for q in (-.20,0,.20): L.append(line([(.69+.05*math.cos(a/8*TAU),q+.05*math.sin(a/8*TAU)) for a in range(9)],.007))
        bpy.ops.object.text_add(location=(-.80,f(-.62)-.05,.04),rotation=(math.pi/2,0,.10)); o=bpy.context.object; o.data.body='10'; o.data.size=.40; o.data.extrude=.004; o.data.materials.append(w if False else d); L.append(o)
        e=grp(L); e.location=(0,dy,z); e.rotation_euler=(-.12,rz,-.10); return e
    one(.16,.20,.10); one(-.02,-.10,-.06)
@prop
def safe():
    t=T(1.0,rough=.4,coat=.3,bump=.25,fine=40); m=M('#d5dae0','#9aa1aa',rough=.22,metal=1,bump=.1); k=M('#1c1f24',rough=.6); box((1.50,1.10,1.50),(0,.1,.02),t,bev=.06); box((1.26,.08,1.26),(0,-.47,.02),t,bev=.03); box((1.32,.03,1.32),(0,-.445,.02),k,bev=.02)
    for x in (-.55,.55): box((.26,.8,.12),(x,.1,-.80),k,bev=.02)
    for z in (-.38,.42): cyl(.05,.26,(-.66,-.50,z),m)
    cyl(.24,.05,(-.10,-.525,.20),m,(math.pi/2,0,0)); cyl(.17,.10,(-.10,-.56,.20),k,(math.pi/2,0,0),bev=.02); cyl(.10,.16,(-.10,-.59,.20),m,(math.pi/2,0,0),bev=.02)
    for i in range(24): a=i/24*TAU; box((.008,.01,.035),(-.10+math.cos(a)*.205,-.552,.20+math.sin(a)*.205),k,(0,-a+math.pi/2,0),bev=0)
    for i in range(3): a=i/3*TAU+.5; c,s=math.cos(a),math.sin(a); sweep([(.34,-.62,-.18),(.34+c*.12,-.62,-.18+s*.12),(.34+c*.24,-.62,-.18+s*.24)],[.026]*3,m,n=8,seg=14,up=(0,1,0)); sph(.045,(.34+c*.25,-.62,-.18+s*.25),m)
    cyl(.07,.16,(.34,-.57,-.18),m,(math.pi/2,0,0)); grp([o for o in bpy.data.objects if o.type=='MESH']).rotation_euler=(0,0,.34)
@prop
def shop():
    t=T(1.25,rough=.75,bump=.15,fine=30); w=M('#f4ede0',rough=.8,bump=.1); wl=M('#e8dcc6','#d4c4a6',rough=.9,bump=.5,fine=12); wd=M('#7a4c2a','#4e2e18',rough=.55,coat=.3,bump=.4,fine=14); gls=M('#ffd894','#ffb860',emit=.75,rough=.1,bump=0); box((1.62,1.0,1.36),(0,.16,-.12),wl,bev=.015); box((1.74,1.12,.10),(0,.14,.60),wd,bev=.015); box((1.70,1.08,.08),(0,.14,-.82),M('#8a8480',rough=.9),bev=.01)
    box((.96,.05,.70),(-.24,-.36,-.20),wd,bev=.01); box((.86,.05,.60),(-.24,-.375,-.20),gls,bev=0); box((.40,.05,1.02),(.54,-.36,-.29),wd,bev=.01); box((.28,.05,.50),(.54,-.375,-.10),gls,bev=0); sph(.025,(.40,-.41,-.36),goldm())
    n=11
    for i in range(n): # striped awning
        x0=-.86+i*1.72/n; x1=x0+1.72/n; V=[];S=[(-.35,.50),(-.60,.40),(-.80,.24),(-.84,.14)]; V=[(x,y,z) for y,z in S for x in (x0,x1)]; F=[(2*j,2*j+1,2*j+3,2*j+2) for j in range(3)]; o=obj('a',V,F,t if i%2==0 else w,True); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.02; cyl(1.72/n/2,.02,((x0+x1)/2,-.84,.14),t if i%2==0 else w,(math.pi/2,0,0),bev=0)
    box((1.0,.06,.20),(0,-.44,.60),t,bev=.02)
    cs=['#e0452e','#f29a2a','#7fb83a','#f2cf3a']; random.seed(4)
    for b in range(4):
        x=-.60+b*.24; bx=box((.22,.24,.10),(x,-.56,-.60),wd,(.35,0,0),bev=.006); mm=M(cs[b],rough=.35,coat=.5)
        for i in range(9): sph(.042,(x-.06+(i%3)*.06,-.62+(i//3)*.065,-.555+(i//3)*.030),mm)
    box((1.0,.26,.18),(-.24,-.54,-.73),wd,bev=.01)
    for x in (.76,): lathe([(.07,0),(.10,.16),(.09,.16)],M('#b0562e',rough=.8),(x,-.52,-.80)); [sph(.05,(x+random.uniform(-.07,.07),-.52+random.uniform(-.06,.06),-.55+random.uniform(-.06,.10)),M('#4f9a3a','#2f6a24',rough=.8)) for _ in range(14)]
    grp([o for o in bpy.data.objects if o.type=='MESH']).rotation_euler=(0,0,-.30)
@prop
def wallet():
    t=T(.95,rough=.5,coat=.15,bump=.7,bd=.01,fine=46,vor=(26,.05,.75)) if not props.MASK else flat((1,0,0)); s=M('#f0dcb8',rough=.8,bump=0); n1=M('#7fc4a0','#5aa680',rough=.6,bump=.1); n2=M('#e8a0b0','#c87a90',rough=.6,bump=.1); c=[M('#3f7fd0',rough=.3,coat=.6,bump=0),M('#e8b04a',rough=.3,coat=.6,bump=0)]
    box((1.60,.10,1.00),(0,.10,-.14),t,bev=.045); box((1.60,.10,.94),(0,-.08,-.18),t,bev=.045); box((1.40,.012,.80),(-.02,.03,.18),n1,(0,.05,0),bev=.002); box((1.40,.012,.80),(.04,.0,.10),n2,(0,-.03,0),bev=.002)
    for i,m in enumerate(c): box((.70,.014,.44),(-.30+i*.10,-.03-.012*i,.22-.07*i),m,bev=.004)
    box((.46,.06,.32),(.66,-.135,-.16),t,bev=.028); cyl(.07,.03,(.60,-.175,-.16),goldm(),(math.pi/2,0,0))
    for sgn in (0,1):
        for i in range(34): box((.028,.006,.007),(-.74+i*.045,-.133,-.60+.03),s,bev=0) if sgn==0 else (box((.007,.006,.028),(-.755,-.133,-.56+i*.025),s,bev=0) if i<32 else None)
    grp([o for o in bpy.data.objects if o.type=='MESH']).rotation_euler=(-.10,0,.30)
@prop
def tag():
    t=T(1.3,rough=.7,bump=.2,fine=30); r=M('#f0e6d0','#c8b48a',rough=.9,bump=.6,fine=40); d=T(.45,rough=.7,bump=.05); L=[plate('t',[(-.86,0),(-.52,.44),(.84,.44),(.84,-.44),(-.52,-.44)],.045,t,bev=.018)]; L.append(tor(.085,.022,(-.56,-.028,0),goldm(),(math.pi/2,0,0))); L.append(cyl(.070,.05,(-.56,0,0),M('#1a1512',rough=1,bump=0),(math.pi/2,0,0)))
    bpy.ops.object.text_add(location=(-.32,-.026,-.17),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.data.body='$2'; o.data.size=.62; o.data.extrude=.006; o.data.materials.append(d); L.append(o)
    L.append(sweep([(-.56,-.02,0),(-.70,-.10,.26),(-.92,-.05,.60),(-.70,.0,.84),(-.46,.03,.60),(-.52,.06,.22),(-.56,.03,0)],[.020]*7,r,n=60,up=(0,1,0))); e=grp(L); e.rotation_euler=(-.05,.14,-.24); e.location=(0,0,-.12)
