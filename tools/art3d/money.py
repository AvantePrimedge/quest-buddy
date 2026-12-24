# World of Money: a covered market lane at blue hour, warm lamps, stalls with produce.
from land import *
HAZE[:]=['#6f6a8a',18,190,.72,.55]
sky([(0,'#e8a878'),(.06,'#d08a7a'),(.18,'#7a6a94'),(.42,'#36507f'),(1,'#1a2c52')],'#e8b8a0',.5,.45,.62,2,5)
sun((math.radians(60),0,math.radians(35)),.55,(.62,.74,1),.3)
from props import sph,box,cyl,sweep,lathe,M
E_=lambda c,k: M(c,emit=k,bump=0)
def f(x,y): return 0
# cobbles
def cobbles():
    V=[];F=[]; random.seed(1); y=-5
    while y<60:
        d=.20*(1+max(0,y)*.014); x=-9-(random.random()*d)
        while x<9:
            w=d*random.uniform(.95,1.6); x0,x1,y0,y1=x+.02,x+w-.02,y+.02,y+d-.02; h=random.uniform(.0,.03); i=len(V); cx,cy=(x0+x1)/2,(y0+y1)/2
            for k,z in ((1,-.05),(.98,.012+h),(.84,.035+h)):
                for a in range(8): t=(a+.5)/8*math.tau; sx=math.copysign(abs(math.cos(t))**.45,math.cos(t)); sy=math.copysign(abs(math.sin(t))**.45,math.sin(t)); V.append((cx+sx*(x1-x0)/2*k*1.04,cy+sy*(y1-y0)/2*k*1.04,z))
            F+=[(i+r*8+a,i+r*8+(a+1)%8,i+(r+1)*8+(a+1)%8,i+(r+1)*8+a) for r in range(2) for a in range(8)]+[tuple(i+16+a for a in range(8))]; x+=w
        y+=d
    m,n,l,b=mat('cob'); tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=2.2,Detail=8); l.new(tc.outputs['Object'],nz.inputs['Vector']); r=ramp(n,[(.3,rgb('#4a4448')),(.7,rgb('#8a7c74'))]); l.new(nz.outputs['Fac'],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color']); rr=ramp(n,[(.4,(.22,)*3),(.62,(.62,)*3)]); l.new(nz.outputs['Fac'],rr.inputs[0]); l.new(rr.outputs[0],b.inputs['Roughness']); f2=node(n,'ShaderNodeTexNoise',Scale=22,Detail=5); l.new(tc.outputs['Object'],f2.inputs['Vector']); bp=node(n,'ShaderNodeBump',Strength=.4,Distance=.02); l.new(f2.outputs['Fac'],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal']); haze(m); obj('cob',V,F,m,True); obj('gr',[(-60,-6,-.01),(60,-6,-.01),(60,200,-.01),(-60,200,-.01)],[(0,1,2,3)],plain('#3a3434','#4a4442'))
cobbles()
def boxes(name,L,m): # many boxes in one mesh: (cx,cy,cz,sx,sy,sz)
    V=[];F=[]
    for cx,cy,cz,sx,sy,sz in L: i=len(V); V+=[(cx+a*sx/2,cy+b*sy/2,cz+c*sz/2) for c in(-1,1) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]; F+=[(i,i+1,i+5,i+4),(i+1,i+2,i+6,i+5),(i+2,i+3,i+7,i+6),(i+3,i,i+4,i+7),(i+4,i+5,i+6,i+7),(i+3,i+2,i+1,i)]
    o=obj(name,V,F,m); b=o.modifiers.new('b','BEVEL'); b.width=.012; b.segments=2; return o
random.seed(5); walls=['#b8785a','#c8a07a','#8a9a9a','#a86a5a','#c0b094','#7a8a7c','#b88a6a']; trim=plain('#e0d2ba','#b8a78c',3); dark_=plain('#2a2024','#3a2c2c',4,.5); wood=plain('#5a3a24','#8a5c3a',6,.7); lit=M('#ffcf85','#ff9d48',emit=1.15,bump=0,scale=1.2); dim=M('#5a6a88','#3a4660',rough=.1,coat=1,bump=0); LAMPS=[]
for sd in (-1,1): # two rows of tall narrow houses
    y=7.5
    for i in range(8):
        w=random.uniform(3.2,4.6)*(1+i*.10); h=random.uniform(6.2,9.5)*(1+i*.05); xf=sd*(6.4+i*.10); d=4; wall=plain(walls[(i*2+(sd>0)*3)%7],walls[(i*2+1+(sd>0)*3)%7],1.4,.9,0); boxes('house',[(xf+sd*d/2,y+w/2,h/2,d,w-.05,h)],wall)
        boxes('trim',[(xf+sd*(d/2-.1),y+w/2,h+.08,d+.3,w+.05,.20),(xf-sd*.03,y+w/2,3.05,.16,w-.05,.14)],trim); rf=[(xf-sd*.15,y,h+.15),(xf-sd*.15,y+w,h+.15),(xf+sd*2,y+w,h+1.7),(xf+sd*2,y,h+1.7)]; obj('roof',rf+[(xf+sd*4.2,y,h+.15),(xf+sd*4.2,y+w,h+.15)],[(0,1,2,3),(3,2,5,4),(0,3,4)],plain('#7a4236','#54302c',5))
        n_=2 if w<4.2 else 3; A_=[];B_=[];C_=[]
        for fl in range(int((h-3.4)/1.75)):
            for k in range(n_): yy=y+w*(k+.5)/n_; zz=4.2+fl*1.75; (A_ if random.random()<.62 else B_).append((xf-sd*.02,yy,zz,.06,.62,1.0)); C_+=[(xf-sd*.05,yy,zz-.56,.16,.80,.09),(xf-sd*.04,yy,zz+.55,.12,.76,.08),(xf-sd*.05,yy,zz,.05,.05,1.0),(xf-sd*.05,yy,zz+.1,.05,.62,.04),(xf-sd*.04,yy-.35,zz,.09,.07,1.06),(xf-sd*.04,yy+.35,zz,.09,.07,1.06)]
        A_+=[(xf-sd*.02,y+w*.36,1.55,.06,w*.50,1.9)]; B_+=[(xf-sd*.02,y+w*.82,1.75,.06,w*.12,1.2)]; C_+=[(xf-sd*.05,y+w*.36+q*w*.125,1.55,.07,.05,1.9) for q in (-2,-1,0,1,2)]
        boxes('lit',A_,lit); B_ and boxes('dim',B_,dim); boxes('fr',C_,trim); boxes('door',[(xf-sd*.0,y+w*.82,1.2,.08,w*.24,2.4),(xf-sd*.02,y+w*.36,.35,.12,w*.56,.5)],dark_); y+=w
def awn(x0,x1,y,z,dep,c1,c2,drop=.55,n=9): # striped canopy facing us, scalloped edge
    A_=([],[]);
    for i in range(n):
        a=x0+(x1-x0)*i/n; b=x0+(x1-x0)*(i+1)/n; V,F=A_[i%2] if A_[i%2] else ([],[]); A_[i%2][:]=[V,F]; S=[(y+dep,z+drop),(y+dep*.5,z+drop*.60),(y,z)]; q=len(V)
        for yy,zz in S: V+=[(a,yy,zz),(b,yy,zz)]
        F+=[(q,q+1,q+3,q+2),(q+2,q+3,q+5,q+4)]; q=len(V); m_=10; V+=[(a,y,z),(b,y,z)]+[(b+(a-b)*k/m_,y-.02,z-.16-.10*math.sin(k/m_*math.pi)) for k in range(m_+1)]; F.append(tuple(range(q,q+2+m_+1)))
    for (V,F),c in zip(A_,(c1,c2)): o=obj('awn',V,F,plain(c,c,2,.8,.2)); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.015
def fruit(x,y,z,w,d,col,r,seed,shape=(1,1,1)): # a tilted crate of one thing
    random.seed(seed); boxes('crate',[(x,y-d/2,z+.02,w,.03,.16),(x,y+d/2,z+.14,w,.03,.16),(x-w/2,y,z+.08,.03,d,.18),(x+w/2,y,z+.08,.03,d,.18),(x,y,z-.02,w,d,.03)],wood); m=plain(col,col,3,.35,.25)
    nx=int(w/(r*2)); ny=int(d/(r*1.8))
    for lay in range(2):
        for i in range(nx-lay):
            for j in range(ny-lay): sph(r*random.uniform(.92,1.06),(x-w/2+r+(i+lay*.5)*(w-2*r)/max(1,nx-1)+random.uniform(-.01,.01),y-d/2+r+(j+lay*.5)*(d-2*r)/max(1,ny-1),z+r*.9+lay*r*1.3+.12*((j+.5)/ny)),m,shape,(random.random(),0,random.random()*3))
def stall(x,y,w,c1,c2,goods,seed):
    boxes('st',[(x,y,.42,w,.9,.06),(x,y-.42,.22,w,.04,.40)]+[(x+a*w/2,y+b*.42,(1.05 if b<0 else 1.3),.06,.06,(2.1 if b<0 else 2.6)) for a in(-1,1) for b in(-1,1)],wood); awn(x-w/2-.15,x+w/2+.15,y-.75,2.0,1.4,c1,c2)
    for k,(c,r,sh) in enumerate(goods): cw=w/len(goods); fruit(x-w/2+cw*(k+.5),y-.02,.52,cw*.90,.76,c,r,seed+k,sh)
    LAMPS.append((x,y-.35,1.72,.10))
R_=(1,1,1); O_=(1,.9,.9)
stall(-4.35,4.6,2.7,'#2fa08a','#f4ead6',[('#c8261e',.075,R_),('#f08a1c',.085,R_),('#7fae2e',.075,R_)],1); stall(4.55,5.2,2.7,'#c8483a','#f4ead6',[('#f2c22e',.085,(1.1,.9,.9)),('#7a2e6a',.060,(1,1,1.25)),('#d8482e',.075,R_)],5)
if GROW>=1 or TALL: stall(-4.9,9.2,2.6,'#e0a83a','#f4ead6',[('#4f8a34',.10,O_),('#e07a2a',.09,O_)],9); stall(5.1,9.8,2.6,'#3f78b8','#f4ead6',[('#c89a5a',.10,(1.3,.9,.8)),('#8a5a34',.09,O_)],13)
if GROW>=2:
    put('cart',2.75,3.9,.62,.64,205,'#e2694a'); put('jar',-2.7,3.75,.98-.42,.17,0,'#3fa0a8') if False else None
    put('stack',-3.35,3.95,.60,.16,20,'#e0a832') if False else None
    put('jar',-2.55,3.7,.36,.42,10,'#3fa0a8'); fl=['#e86a98','#f2b632','#b86ae0','#f4f0e8']; random.seed(3)
    for b in range(3):
        x=-6.0+b*.42+.2; y=3.2+b*.2; lathe([(0,0),(.13,0),(.17,.36),(.16,.36)],plain('#8a929a','#6a727a',5,.35),(x,y,0)); g=plain('#3f7a34','#5a9a44',4)
        for q in range(26): a=random.uniform(0,6.28); r=.20*math.sqrt(random.random()); px,py,pz=x+math.cos(a)*r,y+math.sin(a)*r,.52+random.uniform(0,.22); sph(.045,(px,py,pz),plain(fl[b],fl[b],3,.7,.3),(1,1,.75)); sweep([(x,y,.2),((x+px)/2,(y+py)/2,.4),(px,py,pz)],[.007]*3,g,n=6,seg=6,up=(0,1,0))
# strings of bulbs across the lane
bm=E_('#ffd894',5); wr=plain('#1c181c','#1c181c'); 
for k,y in enumerate((5.5,9,13,18,24,31)):
    z=4.7+k*.12; P=[(-6.4+12.8*u,y,z-.95*math.sin(math.pi*u)) for u in [i/22 for i in range(23)]]; sweep(P,[.010*(1+k*.2)]*23,wr,n=80,seg=6,up=(0,1,0))
    for p in P[1:-1]: sph(.052*(1+k*.10),(p[0],p[1],p[2]-.07),bm,(1,1,1.2))
for sd in (-1,1): # iron street lamps
    for y in (7.0,16,27): sweep([(sd*5.7,y,0),(sd*5.7,y,1.6),(sd*5.7,y,3.2)],[.06,.045,.04],dark_,n=12,seg=12,up=(0,1,0)); lathe([(0,.0),(.10,.02),(.16,.40),(.02,.60),(0,.60)],E_('#ffdc9c',3.5),(sd*5.7,y,3.2)); LAMPS.append((sd*5.4,y-.2,3.2,.25))
for x,y,z,r in LAMPS:
    if z<2: sph(.07,(x,y,z),E_('#ffe0a8',5))
    d=bpy.data.lights.new('l','POINT'); d.energy=70 if z<2 else 130; d.color=(1,.70,.38); d.shadow_soft_size=r; o=bpy.data.objects.new('l',d); bpy.context.collection.objects.link(o); o.location=(x,y-(.25 if z<2 else 0),z-.12)
area((0,-4,3.4),(0,3,.4),3,45,(1,.86,.70))
# more roofs and a clock tower close the view
random.seed(8); x=-34
while x<34: w=random.uniform(5,8); h=random.uniform(6,11); boxes('far',[(x+w/2,84,h/2,w-.1,6,h)],plain(*random.choice((('#8a6a5e','#a88470'),('#7a7078','#9a8c90'),('#9a7460','#b8907a'))),1)); obj('fr',[(x,81,h),(x+w,81,h),(x+w,84,h+2.6),(x,84,h+2.6)],[(0,1,2,3)],plain('#5a3a36','#6e4640')); boxes('fw',[(x+w*q,80.95,zz,.8,.1,1.3) for q in (.25,.5,.75) for zz in (2,4.6,7.2) if zz<h-1 and random.random()<.75] or [(x+w/2,80.95,2,.8,.1,1.3)],lit); x+=w
tw=plain('#a88a72','#7f6a60',1.2,.9); boxes('tw',[(0,70,9,5.4,5.4,18),(0,70,18.3,6.2,6.2,.7),(0,70,20,4.4,4.4,3)],tw); obj('sp',[(-2.6,67.4,21.4),(2.6,67.4,21.4),(2.6,72.6,21.4),(-2.6,72.6,21.4),(0,70,28)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],plain('#3f5a58','#2c4442',3)); cyl(1.5,.1,(0,67.2,15.2),E_('#fff0cc',1.3),(math.pi/2,0,0)); [box((.10,.05,L),(math.sin(a)*L/2,67.1,15.2+math.cos(a)*L/2),dark_,(0,a,0),bev=0) for a,L in ((.9,.9),(-.5,1.25))]
view(.95,2.15,28); render(OUT)
