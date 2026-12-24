# Awesome Earth: a river valley under snowy peaks and a volcano at first light.
from land import *
HAZE[:]=['#d9b9a8',25,1500,.78,.75]
sky([(0,'#ffd2a0'),(.05,'#ffc08c'),(.14,'#f0a890'),(.3,'#9a92b8'),(.6,'#4a6a9c'),(1,'#274a7c')],'#ffd9c0',.50,.75,.85,1.8,6)
sun((math.radians(68),0,math.radians(58)),4.6,(1,.76,.52),.012)
R=lambda y: 5.5*math.sin(y*.028+.6)+ (y*.02)
def f(x,y):
    rv=abs(x-R(y)); w=2.2+y*.045; bank=min(1,max(0,(rv-w)/(3+y*.08))); side=abs(x-R(y))
    z=-1.0+1.0*bank**.7+noise.fractal(Vector((x*.10,y*.10,2)),1,2,5)*.30*bank
    if y>40: d=min(1,(y-40)/260); z+=max(0,side-14-y*.05)*.12*d+noise.fractal(Vector((x*.012,y*.012,4)),1,2,6)*16*d*min(1,side/60)
    if y>330:
        d=min(1,(y-330)/260)*min(1,max(0,math.hypot(x+150,y-400)-70)/90); r=noise.ridged_multi_fractal(Vector((x*.0042,y*.0042,9)),.9,2.15,8,1.0,2.0); c=.45+.55*min(1,abs(x+40)/260); z+=d*max(0,r-.25)*150*c
    if y>250: q=min(1,max(0,math.hypot(x+150,y-400)-60)/60); z=z*q+4*(1-q)
    return z
gm=slopemat(('#4f6a2c','#8a9a44'),('#5a4a40','#8a7464'),'#fdf6f4',92,16,.05,1.6,.7,.35,cut=(.62,.84)); ground(f,gm,360,-6,1050,2.5,26,1.25)
# river
m,n,l,b=mat('water'); b.inputs['Base Color'].default_value=(*rgb('#1c5a74'),1); b.inputs['Roughness'].default_value=.05; b.inputs['Specular IOR Level'].default_value=.8; tc=node(n,'ShaderNodeTexCoord'); mp=node(n,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,.4,1); l.new(tc.outputs['Object'],mp.inputs[0]); nz=node(n,'ShaderNodeTexNoise',Scale=1.6,Detail=6); l.new(mp.outputs[0],nz.inputs['Vector']); bp=node(n,'ShaderNodeBump',Strength=.25,Distance=.12); l.new(nz.outputs['Fac'],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal']); haze(m); obj('w',[(-900,-8,-.62),(900,-8,-.62),(900,900,-.62),(-900,900,-.62)],[(0,1,2,3)],m)
g=plain('#3f5f22','#93a848',.8,.75,.1); keep=lambda x,y:abs(x-R(y))>2.7+y*.05
grass(f,g,150000,(-13,13),(-2.6,28),.19,keep,w=.0065)
rk=lambda *a:put('rock',*a)
for x,y,k,t in ((-4.6,5.0,1.1,20),(-6.6,8.5,1.7,140),(6.4,6.2,1.4,70),(8.6,10,2.2,200),(-9.6,15,2.5,40),(3.9,3.2,.42,10),(-3.2,2.6,.34,80)): rk(x,y,f(x,y)+k*.45,k,t)
put('volcano',-150,400,70,92,25)
def bow(x,y,z,R,w): # a real rainbow: thin light, brightest high up
    V=[];F=[];n=90;K=24
    for i in range(n+1):
        a=i/n*math.pi*1.0
        for k in range(K+1): r=R-w*k/K; V.append((x+math.cos(a)*r,y,z+math.sin(a)*r))
    F=[(i*(K+1)+k,i*(K+1)+k+1,(i+1)*(K+1)+k+1,(i+1)*(K+1)+k) for i in range(n) for k in range(K)]; m=bpy.data.materials.new('bow'); m.use_nodes=True; n_,l=m.node_tree.nodes,m.node_tree.links; o=obj('bow',V,F,m,True); u=o.data.uv_layers.new()
    for p in o.data.polygons:
        for li in p.loop_indices: v=o.data.loops[li].vertex_index; u.data[li].uv=(v%(K+1)/K,v//(K+1)/n)
    tc=node(n_,'ShaderNodeTexCoord'); sp=node(n_,'ShaderNodeSeparateXYZ'); l.new(tc.outputs['UV'],sp.inputs[0]); r=ramp(n_,[(p,rgb(c)) for p,c in ((0,'#ff3a30'),(.2,'#ff9a2a'),(.38,'#ffe84a'),(.55,'#3ad060'),(.74,'#3a90ff'),(1,'#9a50e8'))]); l.new(sp.outputs[0],r.inputs[0]); a1=ramp(n_,[(0,(0,0,0)),(.12,(.34,)*3),(.85,(.30,)*3),(1,(0,0,0))]); l.new(sp.outputs[0],a1.inputs[0]); e=node(n_,'ShaderNodeEmission',Strength=1.25); l.new(r.outputs[0],e.inputs[0]); t=node(n_,'ShaderNodeBsdfTransparent'); ms=node(n_,'ShaderNodeMixShader'); l.new(a1.outputs[0],ms.inputs[0]); l.new(t.outputs[0],ms.inputs[1]); l.new(e.outputs[0],ms.inputs[2]); l.new(ms.outputs[0],n_['Material Output'].inputs['Surface']); o.visible_shadow=False
random.seed(9)
if GROW>=1 or TALL:
    for x,y,k in ((-7.8,12,2.3),(-10.5,18,3.0),(9.6,15,2.8),(12.5,22,3.3),(-15,27,3.6)): put('tree',x,y,f(x,y)+k*.95,k,random.uniform(0,360),'#4f8a35')
    put('crystal',5.0,3.9,f(5.0,3.9)+.52,.62,20,'#9a7fe0'); put('crystal',-5.6,4.4,f(-5.6,4.4)+.42,.5,120,'#4fb8d8')
if GROW>=2:
    for q,c in enumerate(('#f4c430','#e2694a','#f2f0ea')):
        pt=[]; m_=plain(c,c,2,.7,.2)
        for _ in range(130):
            x=random.uniform(-10,10); y=random.uniform(.2,15)
            if keep(x,y): pt.append((x,y))
        V=[];F=[]
        for x,y in pt:
            z=f(x,y)+random.uniform(.16,.27); r=random.uniform(.028,.05)*(1+y*.05); i=len(V); V+=[(x,y-.008,z)]+[(x+math.cos(a/10*math.tau)*r*(1 if a%2 else .55),y+random.uniform(-.01,.01),z+math.sin(a/10*math.tau)*r*(1 if a%2 else .55)) for a in range(10)]; F+=[(i,i+1+a,i+1+(a+1)%10) for a in range(10)]
        obj('fl',V,F,m_)
    put('eagle',9.5,30,14.2,2.9,12); bow(60,300,20,120,24)
view(.95,2.6,30); render(OUT)
