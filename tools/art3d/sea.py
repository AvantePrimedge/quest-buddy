# The reef: rock terraces, corals, sea grass and a sandy floor under clear blue water. usage: sea.py W H samples out growth(0-2)
import sys; sys.path.insert(0,'/tmp/b3d'); from common import *; import numpy as np
W,H,SP=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]); OUT=sys.argv[4]; GROW=int(sys.argv[5]); s=reset(W,H,SP); random.seed(4); tall=H>W
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; n,l=w.node_tree.nodes,w.node_tree.links; tc=node(n,'ShaderNodeTexCoord'); sx=node(n,'ShaderNodeSeparateXYZ'); l.new(tc.outputs['Generated'],sx.inputs[0]); r=ramp(n,[(0,rgb('#04263c')),(.5,rgb('#0d5c78')),(.62,rgb('#2f9db4')),(1,rgb('#bdf3f2'))]); mr=node(n,'ShaderNodeMapRange'); mr.inputs[1].default_value=-1; l.new(sx.outputs['Z'],mr.inputs[0]); l.new(mr.outputs[0],r.inputs[0]); l.new(r.outputs[0],n['Background'].inputs[0]); n['Background'].inputs[1].default_value=.85
def caustic(n,l,col,amt=1.0): # dancing light from the surface, brightest on faces that look up
    g=node(n,'ShaderNodeNewGeometry'); mp=node(n,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,.35); l.new(g.outputs['Position'],mp.inputs[0]); nz=node(n,'ShaderNodeTexNoise',Scale=.9,Detail=2); l.new(mp.outputs[0],nz.inputs['Vector']); ad=node(n,'ShaderNodeVectorMath',operation='ADD'); sc=node(n,'ShaderNodeVectorMath',operation='SCALE'); l.new(nz.outputs['Color'],sc.inputs[0]); sc.inputs['Scale'].default_value=.9; l.new(mp.outputs[0],ad.inputs[0]); l.new(sc.outputs[0],ad.inputs[1])
    v=node(n,'ShaderNodeTexVoronoi',feature='DISTANCE_TO_EDGE',Scale=2.1); l.new(ad.outputs[0],v.inputs['Vector']); r=ramp(n,[(0,(1,1,1)),(.05,(.55,.55,.55)),(.16,(.0,.0,.0))]); l.new(v.outputs['Distance'],r.inputs[0]); z=node(n,'ShaderNodeSeparateXYZ'); l.new(g.outputs['Normal'],z.inputs[0]); m=node(n,'ShaderNodeMath',operation='MULTIPLY'); l.new(r.outputs[0],m.inputs[0]); l.new(z.outputs['Z'],m.inputs[1]); m2=node(n,'ShaderNodeMath',operation='MULTIPLY_ADD'); l.new(m.outputs[0],m2.inputs[0]); m2.inputs[1].default_value=1.05*amt; m2.inputs[2].default_value=.80; mx=node(n,'ShaderNodeVectorMath',operation='SCALE'); l.new(col,mx.inputs[0]); l.new(m2.outputs[0],mx.inputs['Scale']); return mx.outputs[0]
def surf(name,c1,c2,scale=2,bump=.6,bd=.08,rough=.8,sss=0,tip=None,fine=14):
    m,n,l,b=mat(name); tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=scale,Detail=9,Roughness=.65); l.new(tc.outputs['Object'],nz.inputs['Vector']); r=ramp(n,[(.32,rgb(c1)),(.68,rgb(c2))]); l.new(nz.outputs['Fac'],r.inputs[0]); col=r.outputs[0]
    if tip: a=node(n,'ShaderNodeAttribute',attribute_name='tip'); mx=node(n,'ShaderNodeMix',data_type='RGBA'); l.new(a.outputs['Fac'],mx.inputs[0]); l.new(col,mx.inputs[6]); mx.inputs[7].default_value=(*rgb(tip),1); col=mx.outputs[2]
    l.new(caustic(n,l,col),b.inputs['Base Color']); f=node(n,'ShaderNodeTexNoise',Scale=fine,Detail=6,Roughness=.7); l.new(tc.outputs['Object'],f.inputs['Vector']); bp=node(n,'ShaderNodeBump',Strength=bump,Distance=bd); l.new(f.outputs['Fac'],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal']); b.inputs['Roughness'].default_value=rough
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.2,.12,.1); b.inputs['Subsurface Scale'].default_value=.3
    return m
rockm=surf('rock','#2c3a3a','#8a7f6d',1.1,.9,.16,.9,fine=7); sandm=surf('sand','#a8946c','#e2d2a6',.5,.35,.03,.95,fine=30)
def fz(x,y):
    side=max(0,abs(x)-(3.2 if tall else 5.6)-.10*max(0,y)*.4); z=.05*math.sin(y*4.2+1.4*math.sin(x*.7)+noise.noise(Vector((x*.4,y*.4,0)))*4)+.5*noise.fractal(Vector((x*.12,y*.12,2)),1,2,4); return z+min(2.4,side*.42)+max(0,y-26)*.02
N=360; V=[];F=[]
for i in range(N+1):
    y=-5+(i/N)**2*75; sp=12+(y+5)*1.0
    for j in range(N+1): x=(j/N-.5)*2*sp; V.append((x,y,fz(x,y)))
for i in range(N):
    for j in range(N): a=i*(N+1)+j; F.append((a,a+1,a+N+2,a+N+1))
obj('sand',V,F,sandm,True)
def rock(x,y,r,h=1.0,z=None,m=rockm):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6,radius=1); o=bpy.context.object; k=random.random()*90; f=Vector((random.uniform(.9,1.3),random.uniform(.8,1.1),h))
    for v in o.data.vertices:
        p=v.co.copy(); q=1+.42*noise.noise(p*1.1+Vector((k,0,0)))+.22*noise.fractal(p*2.4+Vector((0,k,0)),1,2,6)-.10*abs(noise.noise(p*5+Vector((0,0,k)))); v.co=Vector((p.x*f.x,p.y*f.y,p.z*f.z))*q*r
    o.location=(x,y,(fz(x,y) if z is None else z)+r*.10); bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
def curves(name,paths,m,close=False): # tubes with a tapering radius: [(points, radii)]
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=1; c.bevel_resolution=3; c.use_fill_caps=True
    for P,R in paths:
        sp=c.splines.new('POLY'); sp.points.add(len(P)-1)
        for q,p,r in zip(sp.points,P,R): q.co=(*p,1); q.radius=r
    o=bpy.data.objects.new(name,c); bpy.context.collection.objects.link(o); c.materials.append(m); return o
def branch(x,y,z,size,m,depth=5,spread=.55,up=.35,r0=.10,split=2):
    P=[]
    def go(p,d,L,r,k):
        q=[p]; 
        for i in range(4): d=(d+Vector((random.gauss(0,.10),random.gauss(0,.10),up*.12))).normalized(); q.append(q[-1]+d*L/4)
        P.append((q,[r*(1-.22*i/4) for i in range(5)] if k else [r*(1-.45*i/4) for i in range(5)]))
        if k:
            for _ in range(split+(random.random()<.45)): e=(d+Vector((random.gauss(0,spread),random.gauss(0,spread),random.gauss(up*.5,.25)))).normalized(); go(q[-1],e,L*random.uniform(.68,.9),r*.76,k-1)
    for i in range(5): a=i*1.257+random.random(); go(Vector((x,y,z)),Vector((math.cos(a)*.7,math.sin(a)*.7,1)).normalized(),size*.3,r0*size,depth-1)
    return curves('branch',P,m)
def fan(x,y,z,size,m,rot=0):
    P=[]; 
    def go(p,a,L,r,k):
        q=[p]
        for i in range(3): a+=random.gauss(0,.09); q.append((q[-1][0]+math.sin(a)*L/3,q[-1][1]+math.cos(a)*L/3))
        P.append(([Vector((x+u*math.cos(rot),y+u*math.sin(rot)+.10*math.sin(u*2/size+v),z+v)) for u,v in q],[r*(1-.2*i/3) for i in range(4)]))
        if k:
            for d in ((-.38,.34) if random.random()<.6 else (-.5,.02,.5)): go(q[-1],a+d+random.gauss(0,.08),L*random.uniform(.74,.92),max(r*.74,.006*size),k-1)
    go((0,0),0,size*.24,.035*size,8); return curves('fan',P,m)
def tubes(x,y,z,size,m,k=6):
    for i in range(k):
        a=random.uniform(0,6.28); rr=size*.22*math.sqrt(i); h=size*random.uniform(.5,1.1)*(1-.05*i); r=size*random.uniform(.10,.15); lx,ly=x+math.cos(a)*rr,y+math.sin(a)*rr; V=[];F=[]; S=28; prof=[(1.0,0),(.92,.2),(.98,.5),(1.12,.85),(1.2,1),(1.06,1.03),(.8,.97),(.7,.6),(.6,.3)]
        for j,(pr,ph) in enumerate(prof):
            for q in range(S): t=q/S*math.tau; rrr=r*pr*(1+.07*math.sin(t*5+j)); V.append((lx+math.cos(t)*rrr+math.cos(a)*ph*h*.18,ly+math.sin(t)*rrr+math.sin(a)*ph*h*.18,z+ph*h))
        for j in range(len(prof)-1):
            for q in range(S): F.append((j*S+q,j*S+(q+1)%S,(j+1)*S+(q+1)%S,(j+1)*S+q))
        o=obj('tube',V,F,m,True); sb=o.modifiers.new('s','SUBSURF'); sb.levels=sb.render_levels=2
def brain(x,y,z,r,m): bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=64,radius=r,location=(x,y,z)); o=bpy.context.object; bpy.ops.object.shade_smooth(); o.scale=(1.1,1,.72); o.data.materials.append(m)
def brainm(name,c1,c2,sc=7):
    m,n,l,b=mat(name); tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=sc*.55,Detail=1); l.new(tc.outputs['Object'],nz.inputs['Vector']); wv=node(n,'ShaderNodeMath',operation='SINE'); mu=node(n,'ShaderNodeMath',operation='MULTIPLY'); l.new(nz.outputs['Fac'],mu.inputs[0]); mu.inputs[1].default_value=62; l.new(mu.outputs[0],wv.inputs[0]); r=ramp(n,[(0,rgb(c1)),(.9,rgb(c2))]); mr=node(n,'ShaderNodeMapRange'); mr.inputs[1].default_value=-1; l.new(wv.outputs[0],mr.inputs[0]); l.new(mr.outputs[0],r.inputs[0]); l.new(caustic(n,l,r.outputs[0]),b.inputs['Base Color']); bp=node(n,'ShaderNodeBump',Strength=.9,Distance=.05); l.new(mr.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal']); b.inputs['Roughness'].default_value=.7; return m
def table(x,y,z,size,m):
    P=[([Vector((x,y,z-.1)),Vector((x,y,z+size*.35)),Vector((x,y,z+size*.5))],[size*.10,size*.08,size*.16])]
    for i in range(150):
        a=random.uniform(0,6.28); r=size*math.sqrt(random.random()); c=Vector((x,y,z+size*.46)); e=Vector((x+math.cos(a)*r,y+math.sin(a)*r,z+size*(.52+.08*(r/size)**2+random.uniform(0,.03)))); P.append(([c,c.lerp(e,.55),e,e+Vector((0,0,size*.07))],[size*.035,size*.03,size*.03,size*.02]))
    curves('table',P,m)
def grass(x,y,k,hh,m,spread=.6):
    V=[];F=[]
    for i in range(k):
        bx,by=x+random.gauss(0,spread),y+random.gauss(0,spread); h=hh*random.uniform(.6,1.15); wd=random.uniform(.03,.055)*hh**.35; a=random.uniform(0,6.28); ph=random.uniform(0,6.28); lean=random.uniform(-.2,.35); z=fz(bx,by)-.05; b0=len(V); K=12
        for j in range(K+1): t=j/K; ox=lean*h*t*t+.10*h*math.sin(t*5+ph)*t; ww=wd*(1-t**3*.92); cx,cy=bx+ox,by+.06*h*math.cos(t*4+ph)*t; V+=[(cx-math.cos(a)*ww,cy-math.sin(a)*ww,z+h*t),(cx+math.cos(a)*ww,cy+math.sin(a)*ww,z+h*t)]
        for j in range(K): q=b0+2*j; F.append((q,q+1,q+3,q+2))
    obj('grass',V,F,m,True)
M=dict(red=surf('red','#a3243a','#ff6a5c',6,.4,.02,.6,.3,fine=40),pink=surf('pink','#c23c7c','#ff9ac0',6,.4,.02,.6,.3,fine=40),violet=surf('violet','#5a3a9c','#b79bff',6,.4,.02,.6,.3,fine=40),orange=surf('orange','#c85a14','#ffb05a',6,.4,.02,.6,.3,fine=40),cream=surf('cream','#a88a5a','#f6e6bc',6,.4,.02,.7,.2,fine=40),teal=surf('teal','#127a78','#6fe0c8',6,.4,.02,.6,.3,fine=40),purple=surf('tubep','#5a2a7a','#c67ae0',4,.7,.03,.7,.3,fine=22),yellow=surf('tubey','#b88414','#ffdc5e',4,.7,.03,.7,.3,fine=22),b1=brainm('b1','#3a6a3a','#b6d86a'),b2=brainm('b2','#7a4a2a','#eab87a'),kelp=surf('kelp','#1f5a2a','#8fb83a',1.2,.2,.02,.5,.4),eel=surf('eel','#2a7a4a','#8fe07a',1.2,.2,.02,.5,.4))
sx_=.55 if tall else 1
def X(x): return x*sx_+(0 if not tall else 0)
for x,y,r,h in [(-9.4,8,2.6,.75),(-6.6,5.0,1.2,.5),(9.8,9,3.0,.8),(6.9,5.4,1.3,.5),(-5.0,8.2,1.0,.5),(5.2,9.4,1.1,.5),(-12,13,4.2,1.2),(12.5,15,4.8,1.3),(-4.8,17,1.6,.7),(5.4,19,1.9,.8),(-19,25,8,1.5),(20,27,9,1.6),(2,34,3.2,.6),(-9,38,5,1.1),(10,42,6,1.0)]: rock(X(x),y,r*(.8 if tall else 1),h)
def top(x,y): # what is under this point
    dg=bpy.context.evaluated_depsgraph_get(); h=bpy.context.scene.ray_cast(dg,Vector((x,y,30)),Vector((0,0,-1))); return h[1].z if h[0] else fz(x,y)
bpy.context.view_layer.update()
L=[ # (kind, x, y, size, material, stage it appears in)
 ('br',-7.4,4.0,1.25,'red',0),('tu',-5.7,3.5,1.0,'purple',0),('bn',7.1,3.5,.62,'b2',0),('fa',8.0,6.0,2.5,'violet',0),('br',9.4,6.6,1.5,'cream',0),('ta',-9.2,7.2,1.6,'teal',0),('bn',-4.6,6.2,.5,'b1',0),
 ('fa',-8.7,5.6,2.3,'pink',1),('br',6.1,3.4,1.0,'orange',1),('tu',7.7,4.6,1.15,'yellow',1),('ta',10.2,9.2,2.0,'red',1),('br',-6.3,5.4,1.1,'teal',1),('bn',-10.8,9.5,1.1,'b2',1),('br',5.2,12,1.5,'pink',1),('br',-5.0,13.5,1.7,'violet',1),
 ('br',-5.0,4.4,.8,'orange',2),('fa',6.6,5.4,1.7,'red',2),('tu',-8.2,4.6,1.1,'yellow',2),('br',8.6,5.2,1.1,'teal',2),('ta',-6.0,7.6,1.3,'cream',2),('br',5.0,5.8,.75,'pink',2),('tu',5.6,7.6,1.1,'purple',2),('bn',4.6,4.4,.36,'b1',2),('fa',-4.6,10.5,2.0,'red',2),('br',4.4,15,1.8,'orange',2),('ta',-3.6,16,2.0,'teal',2),('br',-10.6,8.2,2.0,'pink',2)]
for k,x,y,z,m,st in L:
    st_=random.getstate()
    if st<=GROW:
        x=X(x*.66+math.copysign(.5,x)); y=y*.9+.6; z*=1.25; h=top(x,y)-.05
        if k=='br': branch(x,y,h,z,M[m])
        elif k=='fa': fan(x,y,h,z,M[m],random.uniform(-.3,.3))
        elif k=='tu': tubes(x,y,h,z,M[m])
        elif k=='bn': brain(x,y,h+z*.25,z,M[m])
        elif k=='ta': table(x,y,h,z,M[m])
        bpy.context.view_layer.update()
    random.setstate(st_); random.random()
for x,y,k,h in [(-10.5,6,40,3.4),(11,7,40,3.6),(-3.6,8.5,46,.8),(3.7,8,46,.8),(-13,16,50,6),(14,18,50,6.5),(-7,22,40,4),(8,24,40,4.5)]+([(-4.0,5.2,40,.55),(3.9,6.2,40,.6),(-2.6,13,60,.9),(2.8,14,60,.9)] if GROW else []): grass(X(x),y,k,h,M['kelp' if h>2 else 'eel'],.75)
for i in range(70): x=random.choice([-1,1])*random.uniform(1.8,9)*sx_; y=random.uniform(1.0,16); rock(x,y,random.uniform(.04,.22),.7,m=rockm if i%3 else sandm)
sun((math.radians(22),math.radians(14),0),5.2,(.88,1,.97),.05); area((-7,-4,9),(0,8,1),8,900,(.7,.95,1)); area((7,-3,5),(4,8,1),6,350,(1,.92,.8))
cam((0,-4.4,1.75),(0,20,3.4 if not tall else 5.2),26 if not tall else 24)
s.view_layers[0].use_pass_z=True; s.use_nodes=True; nt=s.node_tree; rl=nt.nodes['Render Layers']; fo=nt.nodes.new('CompositorNodeOutputFile'); fo.base_path='/tmp/b3d/out'; fo.format.file_format='OPEN_EXR'; fo.format.color_depth='32'; fo.file_slots[0].path=f'z_{W}_{GROW}_'; nt.links.new(rl.outputs['Depth'],fo.inputs[0])
s.view_settings.look='AgX - Punchy' ; render(OUT+'.raw.png')
def px(p): im=bpy.data.images.load(p); im.colorspace_settings.name='Non-Color'; a=np.empty(im.size[0]*im.size[1]*4,np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1],im.size[0],4)
C=px(OUT+'.raw.png')[...,:3]; Z=px(f'/tmp/b3d/out/z_{W}_{GROW}_0001.exr')[...,0]; Z=np.minimum(Z,400)
yy=np.linspace(0,1,H)[:,None,None]; hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in (1,3,5)]); wat=hx('#06405e')*(1-np.clip(yy/.45,0,1))+hx('#1682a0')*np.clip(yy/.45,0,1); up=np.clip((yy-.45)/.55,0,1); wat=wat*(1-up)+hx('#7fdce4')*up
xx=np.linspace(-1,1,W)[None,:,None]; wat=wat*(1-.32*np.abs(xx)**1.6)+.0
d=np.maximum(Z-3,0)[...,None]; ab=np.exp(-d*np.array([.062,.038,.034])); I=C*ab+wat*(1-ab); I=I*np.array([.90,1.0,1.02]); vg=1-.30*(np.abs(xx)**2.4)*(1-yy*.4); I=I*vg; g_=(I@np.array([.3,.59,.11]))[...,None]; I=np.clip(g_+(I-g_)*1.28,0,1)
from PIL import Image; Image.fromarray((I[::-1]*255).astype('uint8')).save(OUT)
