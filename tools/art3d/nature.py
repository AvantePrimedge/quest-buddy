# Nature: a mossy forest with tall trunks, ferns, a small stream and morning light.
from land import *
HAZE[:]=['#c9e0b4',7,75,.97,1.0]
sky([(0,'#e4f2c4'),(.12,'#d4ecb8'),(.35,'#b4d8b0'),(1,'#8cc0b0')],'#f4fce0',.5,.5,1.05,2,3)
sun((math.radians(40),math.radians(8),math.radians(150)),5.6,(1,.93,.72),.02); sun((math.radians(50),0,math.radians(-25)),1.1,(1,.96,.86),.4); R=lambda y:.9+.9*math.sin(y*.32)+y*.10
def f(x,y):
    s_=abs(x-R(y)); z=noise.fractal(Vector((x*.16,y*.16,1)),1,2,6)*.42+min(1,max(0,abs(x)-4)/9)*1.1+max(0,y-20)*.02
    q=min(1,max(0,(s_-.45-.015*y)/1.0)); return z*q-.42*(1-q)
import time; T0=time.time()
for x,y,k,t in ((-.55,1.9,.20,10),(2.5,3.0,.30,80),(-.6,4.2,.32,200),(3.0,5.0,.34,30),(.5,6.4,.30,120),(-3.4,3.7,.42,60)): put('rock',x,y,f(x,y)+k*.25,k,t)
if GROW>=1 or TALL:
    for x,y,k,t in ((-2.9,3.5,.34,0),(-3.5,4.4,.44,30),(3.9,4.2,.40,-20)): put('mushroom',x,y,f(x,y)+k*.84,k,t,'#d8402e')
if GROW>=2:
    for i,(x,y,k,c) in enumerate(((-1.9,2.9,.30,'#e86a98'),(-2.2,3.6,.34,'#f2b632'),(3.9,3.2,.27,'#9a6ae0'),(4.4,3.6,.30,'#e86a98'),(-1.5,4.6,.34,'#9a6ae0'),(.1,5.4,.30,'#f2b632'))): put('flower',x,y,f(x,y)+k*.92,k,i*15-30,c)
    put('butterfly',-1.6,3.4,1.75,.20,20,'#4a9ae0'); put('butterfly',2.6,4.2,2.0,.22,-30,'#f08a2a')
print('placed',time.time()-T0,flush=True)
moss=slopemat(('#4a6a24','#86a03c'),('#4a3a26','#6a5236'),None,0,20,.5,7,.8,.06,cut=(.45,.72)); ground(f,moss,320,-6,90,1.9,16,1.0)
m,n,l,b=mat('water'); b.inputs['Base Color'].default_value=(*rgb('#2c5a50'),1); b.inputs['Roughness'].default_value=.04; tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=3,Detail=5); l.new(tc.outputs['Object'],nz.inputs['Vector']); bp=node(n,'ShaderNodeBump',Strength=.3,Distance=.05); l.new(nz.outputs['Fac'],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal']); haze(m); obj('w',[(-9,-6,-.20),(14,-6,-.20),(14,60,-.20),(-9,60,-.20)],[(0,1,2,3)],m)
bk=slopemat(('#6a8a34','#8aa04a'),('#4a3524','#7a5e42'),None,0,20,1.4,9,1.1,.07,cut=(.30,.62))
leafm=plain('#4a8a2e','#9cc04a',1.2,.6,.35); leafd=plain('#2f6a2a','#6a9a3a',1.2,.6,.3)
def trunk(x,y,r,h,seed):
    random.seed(seed); z=f(x,y); n=44; seg=56; lean=random.uniform(-.05,.05); V=[]; o_=random.uniform(0,50)
    for i in range(n+1):
        q=(i/n)**1.6; zz=q*h; rr=r*(1-.42*q)+r*1.5*math.exp(-zz/(r*1.3))
        for j in range(seg):
            a=j/seg*math.tau; fl=math.exp(-zz/(r*2.2)); k=rr*(1+.34*fl*math.sin(a*5+o_)+.10*noise.noise(Vector((math.cos(a)*2.2,math.sin(a)*2.2,zz*.5+o_)))+.045*noise.noise(Vector((math.cos(a)*9,math.sin(a)*9,zz*.7+o_)))); V.append((x+lean*zz+math.cos(a)*k,y+math.sin(a)*k,z-.25+zz))
    F=[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(n) for j in range(seg)]; obj('trunk',V,F,bk,True)
T_=[(-4.6,4.2,.50,1),(4.9,5.4,.56,2),(-3.4,11,.42,3),(6.9,12.5,.55,4),(-8.2,9,.6,5),(-1.6,20,.45,6),(3.6,24,.5,7),(-7,18,.5,8),(10.5,19,.6,9),(-12,24,.6,10),(8,31,.55,11),(-4.6,33,.5,12),(.8,42,.55,13),(14,33,.6,14),(-13,40,.6,15),(5.2,48,.5,16),(-8.5,50,.55,17),(-19,34,.6,18),(20,44,.6,19)]
for x,y,r,sd in T_: trunk(x,y,r,18,sd)
def leaves(pts,m,size,seed): # hanging leaf clusters
    random.seed(seed); V=[];F=[]
    for c,rad,nn in pts:
        for _ in range(nn):
            p=Vector(c)+Vector((random.gauss(0,.42)*rad[0],random.gauss(0,.42)*rad[1],random.gauss(0,.42)*rad[2])); d=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(-.4,.6))).normalized()*size*random.uniform(.7,1.3); u=d.cross(Vector((random.random()-.5,random.random()-.5,1))).normalized()*size*.42; i=len(V); V+=[tuple(p-d),tuple(p+u-d*.1),tuple(p+d),tuple(p-u-d*.1)]; F.append((i,i+1,i+2,i+3))
    obj('lv',V,F,m)
top=3.9 if not TALL else 6.4
leaves([((-4.6,3.4,top),(2.6,1.2,.8),1500),((-1.8,5.2,top+.9),(2.4,1.5,.7),1200),((4.8,4.2,top+.1),(2.6,1.3,.8),1500),((1.8,6.5,top+1.5),(2.4,1.6,.7),1100)],leafd,.12,1)
leaves([((random.Random(i).uniform(-22,22),random.Random(i+99).uniform(14,52),random.Random(i+7).uniform(6.5,13)),(4.2,3.2,1.5),1300) for i in range(44)],leafm,.24,2)
def fern(x,y,s_,seed,V,F):
    random.seed(seed); z=f(x,y)
    for k in range(11):
        a=k/11*math.tau+random.uniform(-.2,.2); L=s_*random.uniform(.75,1.15); c,q=math.cos(a),math.sin(a); n=22
        for i in range(2,n):
            u=i/n; r=L*u*(1-.12*u); zz=z+L*(1.25*u-1.05*u*u)*.95; w=L*.30*math.sin(math.pi*min(1,u*1.05+.06))**.8*(1-.3*u)
            for sd in (-1,1): b0=len(V); d=L/n*.42; tip=(x+c*(r+w*.35)-q*sd*w,y+q*(r+w*.35)+c*sd*w,zz-w*.28); V+=[(x+c*(r-d),y+q*(r-d),zz),(x+c*(r+d),y+q*(r+d),zz),((x+c*(r+d*1.2+w*.2)-q*sd*w*.55),(y+q*(r+d*1.2+w*.2)+c*sd*w*.55),zz+.01),tip]; F.append((b0,b0+1,b0+2,b0+3))
V=[];F=[]
for i,(x,y,s_) in enumerate(((-2.6,2.3,.55),(3.4,2.7,.62),(-4.0,2.9,.7),(4.7,3.6,.75),(-2.4,5.4,.7),(3.4,6.0,.7),(-6.2,5.0,.9),(6.6,6.6,.95),(-5.2,8,.9),(-1.4,8.8,.7),(5.2,9.4,.8),(-3.4,14,.9),(4.4,15,.9),(8.4,10.2,1),(-8.2,12,1),(-1.0,14.5,.8))): fern(x,y,s_*(1 if GROW or i%2==0 or TALL else .7),i,V,F)
obj('ferns',V,F,plain('#3f8a2a','#8cc04a',1.5,.55,.3))
keep=lambda x,y:abs(x-R(y))>.8+.02*y
grass(f,plain('#4a7a24','#9ab84a',1,.7,.2),190000,(-9,9),(-2.6,17),.12,keep,w=.005)
# shafts of light
sh=bpy.data.materials.new('ray'); sh.use_nodes=True; n,l=sh.node_tree.nodes,sh.node_tree.links; e=node(n,'ShaderNodeEmission',Strength=1.0); e.inputs[0].default_value=(1,.96,.74,1); t=node(n,'ShaderNodeBsdfTransparent'); ms=node(n,'ShaderNodeMixShader'); uv=node(n,'ShaderNodeTexCoord'); sp=node(n,'ShaderNodeSeparateXYZ'); l.new(uv.outputs['UV'],sp.inputs[0]); r1=ramp(n,[(0,(0,0,0)),(.5,(1,1,1)),(1,(0,0,0))]); r1.color_ramp.interpolation='EASE'; l.new(sp.outputs[0],r1.inputs[0]); r2=ramp(n,[(0,(0,0,0)),(.6,(.17,)*3),(1,(.10,)*3)]); l.new(sp.outputs[1],r2.inputs[0]); mu=node(n,'ShaderNodeMath',operation='MULTIPLY'); l.new(r1.outputs[0],mu.inputs[0]); l.new(r2.outputs[0],mu.inputs[1]); l.new(mu.outputs[0],ms.inputs[0]); l.new(t.outputs[0],ms.inputs[1]); l.new(e.outputs[0],ms.inputs[2]); l.new(ms.outputs[0],n['Material Output'].inputs['Surface'])
for x,y,w,d in ((-3.6,16,1.5,3.4),(-1.0,17,1.0,3.2),(1.6,18,1.8,3.6),(4.6,19,1.2,3.6),(7.2,22,1.8,4)): o=obj('ray',[(x+d-w*.5+3,y,0),(x+d+w*.8+3,y,0),(x+w*.35+0,y,14),(x-w*.25+0,y,14)],[(0,1,2,3)],sh); u=o.data.uv_layers.new(); [setattr(u.data[i],'uv',c) for i,c in enumerate(((0,0),(1,0),(1,1),(0,1)))]; o.visible_shadow=False
print('built',time.time()-T0,flush=True); view(.95,1.75,28); render(OUT)
