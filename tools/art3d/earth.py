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
        d=min(1,(y-330)/260)*min(1,max(0,math.hypot(x+150,y-430)-70)/90); r=noise.ridged_multi_fractal(Vector((x*.0042,y*.0042,9)),.9,2.15,8,1.0,2.0); c=.45+.55*min(1,abs(x+40)/260); z+=d*max(0,r-.25)*150*c
    if y>250: q=min(1,max(0,math.hypot(x+150,y-430)-95)/60); z=z*q+4*(1-q)
    return z
gm=slopemat(('#4f6a2c','#8a9a44'),('#5a4a40','#8a7464'),'#fdf6f4',92,16,.05,1.6,.7,.35,cut=(.62,.84)); ground(f,gm,360,-6,1050,2.5,26,1.25)
# river
m,n,l,b=mat('water'); b.inputs['Base Color'].default_value=(*rgb('#1c5a74'),1); b.inputs['Roughness'].default_value=.05; b.inputs['Specular IOR Level'].default_value=.8; tc=node(n,'ShaderNodeTexCoord'); mp=node(n,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,.4,1); l.new(tc.outputs['Object'],mp.inputs[0]); nz=node(n,'ShaderNodeTexNoise',Scale=1.6,Detail=6); l.new(mp.outputs[0],nz.inputs['Vector']); bp=node(n,'ShaderNodeBump',Strength=.25,Distance=.12); l.new(nz.outputs['Fac'],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal']); haze(m); obj('w',[(-900,-8,-.62),(900,-8,-.62),(900,900,-.62),(-900,900,-.62)],[(0,1,2,3)],m)
g=plain('#3f5f22','#93a848',.8,.75,.1); keep=lambda x,y:abs(x-R(y))>2.7+y*.05
grass(f,g,150000,(-13,13),(-2.6,28),.19,keep,w=.0065)
rk=lambda *a:put('rock',*a)
for x,y,k,t in ((-4.6,5.0,1.1,20),(-6.6,8.5,1.7,140),(6.4,6.2,1.4,70),(8.6,10,2.2,200),(-9.6,15,2.5,40),(3.9,3.2,.42,10),(-3.2,2.6,.34,80)): rk(x,y,f(x,y)+k*.45,k,t)
VX,VY,VH=-150,430,118
def cone(x,y): # ridged flanks, a broken rim and a crater
    dx,dy=x-VX,y-VY; d=math.hypot(dx,dy); a=math.atan2(dy,dx); rim=15+3*noise.noise(Vector((math.cos(a)*1.5,math.sin(a)*1.5,3))); q=max(0,1-(d-rim)/125) if d>rim else 1; g=noise.noise(Vector((math.cos(a)*5.5,math.sin(a)*5.5,d*.012)))*.5+noise.noise(Vector((math.cos(a)*13,math.sin(a)*13,d*.02)))*.28
    return VH*q**1.75-(rim-d if d<rim else 0)*.8+g*13*min(1,max(0,(d-rim)/40))*q**.5+noise.fractal(Vector((x*.06,y*.06,1)),1,2,5)*2.2-2
def build_volcano():
    N=300; V=[];F=[]
    for i in range(N+1):
        for k in range(N+1): x=VX-140+280*k/N; y=VY-140+280*i/N; V.append((x,y,cone(x,y)))
    F=[(i*(N+1)+k,i*(N+1)+k+1,(i+1)*(N+1)+k+1,(i+1)*(N+1)+k) for i in range(N) for k in range(N)]; obj('cone',V,F,slopemat(('#4a3d38','#6e5a50'),('#2c2422','#4c3e3a'),None,0,20,.06,.8,1,1.2,cut=(.35,.7)),True)
    lm=bpy.data.materials.new('lava'); lm.use_nodes=True; n,l=lm.node_tree.nodes,lm.node_tree.links; tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=.35,Detail=6); l.new(tc.outputs['Object'],nz.inputs['Vector']); r=ramp(n,[(.36,rgb('#3a120a')),(.47,rgb('#d83a08')),(.60,rgb('#ff8a1c')),(.72,rgb('#ffd060'))]); l.new(nz.outputs['Fac'],r.inputs[0]); e=node(n,'ShaderNodeEmission',Strength=1.5); l.new(r.outputs[0],e.inputs[0]); l.new(e.outputs[0],n['Material Output'].inputs['Surface'])
    random.seed(11)
    for a0,L,w0 in ((-1.75,96,3.0),(-1.15,70,2.2),(-2.25,58,1.9),(-1.50,44,1.5),(-.72,40,1.6)):
        a=a0; V=[];F=[]; m_=150; d=13.
        for k in range(m_+1):
            u=k/m_; d=13+L*u; best=min((cone(VX+math.cos(a+t)*d,VY+math.sin(a+t)*d),t) for t in (-.012,-.006,0,.006,.012)); a+=best[1]*.55; w=w0*(1-.55*u)*(1+.35*noise.noise(Vector((k*.09,a0,0)))) if k<m_ else .1
            for sd in (-1,-.33,.33,1): da=sd*w/d; x=VX+math.cos(a+da)*d; y=VY+math.sin(a+da)*d; V.append((x,y,cone(x,y)+.55*(1-sd*sd*.8)+.25))
        F=[(k*4+q,k*4+q+1,k*4+q+5,k*4+q+4) for k in range(m_) for q in range(3)]; obj('lava',V,F,lm,True)
    pm=bpy.data.materials.new('ash'); pm.use_nodes=True; n,l=pm.node_tree.nodes,pm.node_tree.links; im=node(n,'ShaderNodeTexImage'); im.image=bpy.data.images.load('/tmp/b3d/plume.png'); e=node(n,'ShaderNodeEmission',Strength=.92); l.new(im.outputs[0],e.inputs[0]); t=node(n,'ShaderNodeBsdfTransparent'); ms=node(n,'ShaderNodeMixShader'); l.new(im.outputs[1],ms.inputs[0]); l.new(t.outputs[0],ms.inputs[1]); l.new(e.outputs[0],ms.inputs[2]); l.new(ms.outputs[0],n['Material Output'].inputs['Surface'])
    w,h=108,120; x0=VX-w*.36; o=obj('ash',[(x0,VY-2,VH-22),(x0+w,VY-2,VH-22),(x0+w,VY-2,VH-22+h),(x0,VY-2,VH-22+h)],[(0,1,2,3)],pm); u=o.data.uv_layers.new(); [setattr(u.data[q],'uv',c) for q,c in enumerate(((0,0),(1,0),(1,1),(0,1)))]
build_volcano()
nd=plain('#1f3d20','#3f6a34',2.5,.85,.1); bk_=plain('#4a3524','#6e5238',6,.95)
def pine(seed,full): # one conifer, one unit tall
    random.seed(seed); V=[];F=[]; rows=34 if full else 20
    for i in range(rows):
        q=i/(rows-1); z=.10+.88*q; R=.27*(1-q)**.85+.012; nb=int((15 if full else 9)*(1-.5*q))+3
        for k in range(nb):
            a=random.uniform(0,math.tau); L=R*random.uniform(.7,1.15); c,s_=math.cos(a),math.sin(a); n_=9 if full else 4
            for e in range(n_):
                u=(e+.6)/n_; zz=z-.30*L*u+.16*L*u*u; w=(.030 if full else .06)*(1.15-u)*(1-.5*q)+.004
                for sd in (-1,1): b0=len(V); tx,ty=c*L*u,s_*L*u; V+=[(tx-c*.010,ty-s_*.010,zz),(tx+c*.012,ty+s_*.012,zz+.003),(tx+c*w*.7-s_*sd*w,ty+s_*w*.7+c*sd*w,zz-w*random.uniform(.35,.7)),(tx+c*w*.35-s_*sd*w*.8,ty+s_*w*.35+c*sd*w*.8,zz-w*.75)]; F.append((b0,b0+1,b0+2,b0+3))
    a=obj('pine',V,F,nd); b=props.sweep([(0,0,-.02),(0,0,.5),(0,0,.99)],[.022,.013,.002],bk_,n=8,seg=8,up=(0,1,0)); return a,b
NEAR=[pine(k,True) for k in (1,2,3)]; FAR=[pine(k,False) for k in (4,5)]
def plant(src,x,y,h,first=[0]):
    zs,rz=random.uniform(.95,1.1),random.uniform(0,6)
    for o in src:
        c=o.copy(); bpy.context.collection.objects.link(c); c.location=(x,y,f(x,y)-.05*h*.3); c.scale=(h,h,h*zs); c.rotation_euler=(0,0,rz)
random.seed(21); k=0
while k<900:
    y=30+random.random()**1.3*300; x=random.uniform(-1,1)*(18+y*.85); cl=noise.noise(Vector((x*.022,y*.022,8)))
    if abs(x-R(y))<9+y*.06 or cl<.02 or f(x,y)>62: k+=.2; continue
    plant(random.choice(FAR),x,y,random.uniform(4.5,8.5)); k+=1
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
    for t_,(x,y,k) in enumerate(((-7.4,12,7.6),(-9.6,14.5,9.2),(-12.5,18,10),(10.6,14,8.4),(11.8,17,9.8),(14.5,23,10.5),(-16,26,11),(-6.3,17,5.2),(8.2,19,5.6))): plant(NEAR[t_%3],x,y,k)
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
for o in [q for t in NEAR+FAR for q in t]: o.location=(0,-60,-40)
view(.95,2.6,30); render(OUT)
