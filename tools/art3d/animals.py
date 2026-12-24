# Animal Kingdom: a wide savanna at golden hour, acacia trees, a waterhole, animals far off.
from land import *
HAZE[:]=['#f2c98c',22,520,.86,.95]
sky([(0,'#ffdf9e'),(.05,'#ffcf86'),(.16,'#f7b978'),(.36,'#e8a884'),(.65,'#a9a3b4'),(1,'#6f8fb4')],'#fff0d4',.55,.6,.95,1.6,8)
sun((math.radians(76),0,math.radians(-40)),4.8,(1,.72,.42),.012); E_=lambda x,y:((x-3.4)/3.2)**2+((y-8.5)/3.4)**2
def f(x,y):
    z=noise.fractal(Vector((x*.07,y*.07,5)),1,2,5)*.30; e=E_(x,y); z=-.55+(z+.55)*min(1,max(0,(e-.55)/.75)); 
    if y>30: z+=min(1,(y-30)/160)*max(0,noise.fractal(Vector((x*.011,y*.011,2)),1,2,5)+.25)*7
    if y>260: z+=min(1,(y-260)/120)*max(0,noise.fractal(Vector((x*.004,3,7)),1,2,4)+.42)*62
    return z
ground(f,slopemat(('#b98a42','#d9b062'),('#8a5a34','#a87446'),None,0,20,.10,2.2,.6,.12,cut=(.35,.6)),340,-6,640,2.6,24,1.2)
m,n,l,b=mat('water'); b.inputs['Base Color'].default_value=(*rgb('#3f6a70'),1); b.inputs['Roughness'].default_value=.04; tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=2.4,Detail=5); l.new(tc.outputs['Object'],nz.inputs['Vector']); bp=node(n,'ShaderNodeBump',Strength=.12,Distance=.05); l.new(nz.outputs['Fac'],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal']); haze(m); obj('w',[(-1.5,3,-.27),(8.5,3,-.27),(8.5,14,-.27),(-1.5,14,-.27)],[(0,1,2,3)],m)
keep=lambda x,y:E_(x,y)>1.25
grass(f,plain('#a8782e','#e6c266',.8,.8,.1),150000,(-14,14),(-2.6,34),.24,keep,w=.006,lean=.7); grass(f,plain('#8a8a3a','#c0a44a',.8,.8,.1),9000,(-3,9),(3,14),.42,lambda x,y:1.2<E_(x,y)<2.0,w=.009,seed=8)
bark_=plain('#5a4030','#8a684a',6,.95); lf=plain('#4f6a2a','#8a9a3e',1.2,.8,.2)
def acacia(x,y,h,seed):
    random.seed(seed); z=f(x,y)-.1; V=[];F=[]; k=h/5; tips=[]
    fork=Vector((x+random.uniform(-.2,.2)*k,y,z+h*.42)); props.sweep([(x,y,z),(x+.08*k,y,z+h*.2),tuple(fork)],[.20*k,.14*k,.12*k],bark_,n=16,seg=14,up=(0,1,0))
    for i in range(7):
        a=i/7*math.tau+random.uniform(-.3,.3); r=random.uniform(1.0,2.1)*k; t=Vector((fork.x+math.cos(a)*r,fork.y+math.sin(a)*r,z+h*random.uniform(.80,.92))); mid=fork.lerp(t,.5)+Vector((0,0,.18*k)); props.sweep([tuple(fork),tuple(mid),tuple(t)],[.085*k,.05*k,.022*k],bark_,n=16,seg=10,up=(0,1,.1)); tips.append(t)
    tips.append(Vector((fork.x,fork.y,z+h*.92)))
    for t in tips:
        for _ in range(1500):
            a=random.uniform(0,math.tau); r=math.sqrt(random.random())*1.15*k; p=t+Vector((math.cos(a)*r,math.sin(a)*r,random.gauss(.10,.10)*k+.16*k*(1-(r/(1.15*k))**2))); d=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,.6))).normalized()*.085*k; u=d.cross(Vector((random.random(),random.random(),1))).normalized()*.034*k; i=len(V); V+=[tuple(p-d),tuple(p+u),tuple(p+d),tuple(p-u)]; F.append((i,i+1,i+2,i+3))
    obj('leaves',V,F,lf)
for x,y,h,sd in ((-8.6,15,6.6,1),(-19,40,7,2),(24,52,7,3),(5,78,7,4),(-42,92,8,5),(46,105,8,6),(-8,130,8,7)): acacia(x,y,h,sd)
if GROW>=1 or TALL: acacia(12.2,20,7.4,9)
rk=lambda x,y,k,t:put('rock',x,y,f(x,y)+k*.42,k,t)
for x,y,k,t in ((-5.0,5.2,.8,30),(-6.4,6.4,1.2,160),(7.6,5.0,.9,70),(8.8,7,1.5,220),(.2,4.6,.3,40)): rk(x,y,k,t)
if GROW>=1 or TALL:
    for x,y,k,t in ((-15,44,2.4,20),(-9,48,2.7,-15),(-20,52,1.9,30)): put('elephant',x,y,f(x,y)+k*.86,k,t,'#8a8078')
    for x,y,k,t in ((22,46,3.0,170),(17,55,3.1,200)): put('giraffe',x,y,f(x,y)+k*.93,k,t,'#c4822e')
if GROW>=2:
    put('lion',-6.6,13.5,f(-6.6,13.5)+1.15*.84,1.15,-10,'#d8a052'); put('eagle',9,30,15,2.2,12)
    fm=plain('#e0452e','#f2a03a',2,.7,.2); random.seed(6); V=[];F=[]
    for _ in range(300):
        x=random.uniform(-10,10); y=random.uniform(.2,14)
        if not keep(x,y): continue
        z=f(x,y)+random.uniform(.18,.30); r=random.uniform(.022,.04)*(1+y*.05); i=len(V); V+=[(x,y-.008,z)]+[(x+math.cos(a/10*math.tau)*r*(1 if a%2 else .5),y+random.uniform(-.01,.01),z+math.sin(a/10*math.tau)*r*(1 if a%2 else .5)) for a in range(10)]; F+=[(i,i+1+a,i+1+(a+1)%10) for a in range(10)]
    obj('fl',V,F,fm)
view(.95,2.5,30); render(OUT)
