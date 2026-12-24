import sys; sys.path.insert(0,'/tmp/b3d'); from common import *
W,H,SP,OUT,GROW=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],int(sys.argv[5]); TALL=H>W; s=reset(W,H,SP); random.seed(3)
# sky: golden hour gradient plus sun glow
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; n,l=w.node_tree.nodes,w.node_tree.links; bg=n['Background']
tc=node(n,'ShaderNodeTexCoord'); sep=node(n,'ShaderNodeSeparateXYZ'); l.new(tc.outputs['Generated'],sep.inputs[0]); r=ramp(n,[(0,rgb('#e8a765')),(.06,rgb('#f6c78a')),(.2,rgb('#c9b6a4')),(.45,rgb('#5f8fb5')),(1,rgb('#2b5f95'))]); l.new(sep.outputs['Z'],r.inputs[0])
# thin high cloud
mp=node(n,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.2,1.2,9); l.new(tc.outputs['Generated'],mp.inputs[0]); nz=node(n,'ShaderNodeTexNoise',Scale=2.2,Detail=9,Roughness=.62); l.new(mp.outputs[0],nz.inputs['Vector']); cr=ramp(n,[(.5,(0,0,0)),(.75,(.55,.55,.55))]); l.new(nz.outputs['Fac'],cr.inputs[0])
mx=node(n,'ShaderNodeMix',data_type='RGBA'); l.new(cr.outputs[0],mx.inputs[0]); l.new(r.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(*rgb('#ffe3bd'),1); l.new(mx.outputs[2],bg.inputs[0]); bg.inputs[1].default_value=.75
sun((math.radians(66),0,math.radians(-62)),5.2,(1,.74,.46),.012)
# haze by distance, added to every material
def haze(m,shader,far=900,col='#eab27c',k=.8):
    n,l=m.node_tree.nodes,m.node_tree.links; cd=node(n,'ShaderNodeCameraData'); mr=node(n,'ShaderNodeMapRange'); l.new(cd.outputs['View Distance'],mr.inputs[0]); mr.inputs[1].default_value=30; mr.inputs[2].default_value=far; mr.inputs[4].default_value=k; e=node(n,'ShaderNodeEmission',Strength=.85); e.inputs[0].default_value=(*rgb(col),1); ms=node(n,'ShaderNodeMixShader'); l.new(mr.outputs[0],ms.inputs[0]); l.new(shader.outputs[0],ms.inputs[1]); l.new(e.outputs[0],ms.inputs[2]); l.new(ms.outputs[0],n['Material Output'].inputs['Surface'])
def bump(n,l,b,h,st,dist,prev=None):
    x=node(n,'ShaderNodeBump',Strength=st,Distance=dist); l.new(h,x.inputs['Height']); 
    if prev: l.new(prev.outputs[0],x.inputs['Normal'])
    l.new(x.outputs[0],b.inputs['Normal']); return x
# sand
sand,n,l,b=mat('sand'); tc=node(n,'ShaderNodeTexCoord'); big=node(n,'ShaderNodeTexNoise',Scale=.05,Detail=6); l.new(tc.outputs['Object'],big.inputs['Vector']); r=ramp(n,[(.3,rgb('#c68d52')),(.7,rgb('#e5b679'))]); l.new(big.outputs['Fac'],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.95
wv=node(n,'ShaderNodeTexWave',Scale=1.1,Distortion=7,Detail=3); wv.inputs['Detail Scale'].default_value=.6; l.new(tc.outputs['Object'],wv.inputs['Vector']); b1=bump(n,l,b,wv.outputs['Fac'],.35,.09); fn=node(n,'ShaderNodeTexNoise',Scale=60,Detail=4); l.new(tc.outputs['Object'],fn.inputs['Vector']); bump(n,l,b,fn.outputs['Fac'],.14,.015,b1); haze(sand,b)
def dune(x,y):
    d=max(0,(y-14)/60); z=noise.fractal(Vector((x*.018,y*.026,2)),1,2,4)*5*min(1,d)+abs(noise.noise(Vector((x*.012+y*.006,y*.02,7))))*9*min(1,d)
    return z+noise.noise(Vector((x*.12,y*.12,1)))*.22
xs=[]; N=300; V=[];F=[]
ys=[-6+ (i/N)**2.6*900 for i in range(N+1)]
for y in ys:
    span=30+ (y+6)*1.3
    for j in range(N+1): x=(j/N-.5)*2*span; V.append((x,y,dune(x,y)))
for i in range(N):
    for j in range(N): a=i*(N+1)+j; F.append((a,a+1,a+N+2,a+N+1))
obj('sand',V,F,sand,True)
# limestone
def stone(name,c1,c2,course=None,glyph=False):
    m,n,l,b=mat(name); tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=.6 if course else 2.2,Detail=10,Roughness=.65); l.new(tc.outputs['Object'],nz.inputs['Vector']); r=ramp(n,[(.3,rgb(c1)),(.68,rgb(c2))]); l.new(nz.outputs['Fac'],r.inputs[0]); col=r.outputs[0]; b.inputs['Roughness'].default_value=.92; prev=bump(n,l,b,nz.outputs['Fac'],.6,.25 if course else .06)
    if glyph:
        im=node(n,'ShaderNodeTexImage'); im.image=bpy.data.images.load('/tmp/b3d/glyphs.png'); im.image.colorspace_settings.name='Non-Color'; l.new(tc.outputs['UV'],im.inputs[0]); prev=bump(n,l,b,im.outputs[0],1,.07,prev); mx=node(n,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); mx.inputs[0].default_value=.55; l.new(col,mx.inputs[6]); l.new(im.outputs[0],mx.inputs[7]); col=mx.outputs[2]
    l.new(col,b.inputs['Base Color']); haze(m,b); return m
blk=stone('block','#a87c4d','#dcb27a',True); carved=stone('carved','#b98a58','#dfb884',glyph=True); plain=stone('plain','#a97d50','#d6ab76')
def pyramid(cx,cy,base,h,courses,smoothcap=False,rot=0):
    V=[];F=[]; z0=dune(cx,cy)-4
    def cube(x,y,z,sx,sy,sz):
        i=len(V); c,s_=math.cos(rot),math.sin(rot)
        for dx,dy,dz in ((-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)): X,Y=x+dx*sx/2,y+dy*sy/2; V.append((cx+X*c-Y*s_,cy+X*s_+Y*c,z0+z+dz*sz))
        F.extend([(i,i+1,i+5,i+4),(i+1,i+2,i+6,i+5),(i+2,i+3,i+7,i+6),(i+3,i,i+4,i+7),(i+4,i+5,i+6,i+7)])
    ch=h/courses
    for k in range(courses):
        w=base*(1-k/courses); cube(0,0,k*ch,w-ch*.9,w-ch*.9,ch)
        nb=max(1,int(w/(ch*1.7)))
        for side in range(4):
            for j in range(nb):
                if random.random()<.03: continue
                bw=w/nb; u=-w/2+bw*(j+.5); q=random.uniform(-.13,.1)*ch; dd=ch*1.2; e=-w/2+dd/2+q
                if side==0: cube(u,e,k*ch,bw*.985,dd,ch*random.uniform(.93,1.0))
                if side==1: cube(-e,u,k*ch,dd,bw*.985,ch*random.uniform(.93,1.0))
                if side==3: cube(e,u,k*ch,dd,bw*.985,ch*random.uniform(.93,1.0))
    obj('pyr',V,F,blk)
pyramid(-62,235,150,95,64,rot=.35); pyramid(74,330,150,92,56,rot=.35); pyramid(170,430,110,60,40,rot=.35); pyramid(4,470,60,34,24,rot=.35)
# columns with carving, framing the view
def column(x,y,h,r,m,cap=True,broken=False):
    V=[];F=[];S=64; prof=[(r*1.35,0),(r*1.35,.35),(r*1.05,.4),(r*1.06,1),(r,h*.5),(r*.93,h)]
    if cap and not broken: prof+=[(r*.98,h+.02),(r*1.1,h+.3),(r*1.42,h+.95),(r*1.62,h+1.15),(r*1.62,h+1.3)]
    P=[]
    for i in range(len(prof)-1):
        steps=14 if abs(prof[i+1][1]-prof[i][1])>1 else 3
        P+= [(prof[i][0]+(prof[i+1][0]-prof[i][0])*k/steps,prof[i][1]+(prof[i+1][1]-prof[i][1])*k/steps) for k in range(steps)]
    P.append(prof[-1])
    for (R,z) in P:
        for j in range(S): a=j/S*math.tau; zz=z+(noise.noise(Vector((math.cos(a)*1.3,math.sin(a)*1.3,x)))*.9 if broken and z>h*.96 else 0); rr=R*(1+.012*noise.noise(Vector((math.cos(a)*3,math.sin(a)*3,z*2+x)))); V.append((x+math.cos(a)*rr,y+math.sin(a)*rr,zz-.3))
    for i in range(len(P)-1):
        for j in range(S): F.append((i*S+j,i*S+(j+1)%S,(i+1)*S+(j+1)%S,(i+1)*S+j))
    F.append(tuple((len(P)-1)*S+j for j in range(S))); o=obj('col',V,F,m,True); uv=o.data.uv_layers.new()
    for p in o.data.polygons:
        for li in p.loop_indices:
            vi=o.data.loops[li].vertex_index; j=vi%S
            if len(p.vertices)==4 and j==0 and max(v%S for v in p.vertices)>1: j=S
            uv.data[li].uv=(j/S*2,(V[vi][2])/(r*6.3)*1.0)
    return o
def slab(x,y,z,sx,sy,sz,m,rot=0,uvs=4):
    V=[(dx*sx/2,dy*sy/2,dz*sz) for dx,dy,dz in ((-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1))]; o=obj('slab',V,[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7),(3,2,1,0)],m); o.location=(x,y,z); o.rotation_euler=(0,0,rot); uv=o.data.uv_layers.new()
    for p in o.data.polygons:
        for li in p.loop_indices: v=V[o.data.loops[li].vertex_index]; uv.data[li].uv=((v[0] if abs(p.normal.x)<.5 else v[1])/uvs,v[2]/uvs/2)
    bv=o.modifiers.new('b','BEVEL'); bv.width=.06; bv.segments=2; return o
column(-6.6,11,7.2,.95,carved); column(-8.2,17,7.2,.95,carved); column(7.0,12,7.2,.95,carved); column(8.7,18,4.4,.95,carved,broken=True)
slab(-7.6,14,8.1,2.6,9.5,1.3,plain,rot=.26); slab(9.6,22.5,-.3,5,1.6,4.2,carved,rot=-.5)
for i in range(26):
    x=random.choice([-1,1])*random.uniform(3.6,9); y=random.uniform(7,19); k=random.uniform(.12,.5); o=slab(x,y,dune(x,y)-.12,k*1.6,k*1.2,k,plain,rot=random.uniform(0,3)); o.rotation_euler[0]=random.uniform(-.2,.2)
import props; from place import put
def pmat(c1,c2,sc=3,rg=.8): m,n,l,b=mat('p'); tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=sc,Detail=6); l.new(tc.outputs['Object'],nz.inputs['Vector']); r=ramp(n,[(.35,rgb(c1)),(.65,rgb(c2))]); l.new(nz.outputs['Fac'],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rg; haze(m,b); return m
def palm(x,y,h,seed,bark,leaf):
    random.seed(seed); z=dune(x,y)-.1; bx=random.uniform(-.14,.14)*h; P=[(x,y,z),(x+bx*.25,y,z+h*.35),(x+bx*.7,y,z+h*.72),(x+bx,y,z+h)]; S=props.spline(P,90); R=[[(.055-.025*i/89)*h*.55*(1+.14*((i%4)/3))]*2 for i in range(90)]; V=[];F=[]; g=18
    for i in range(90):
        for j in range(g): a=j/g*math.tau; V.append((S[i][0]+math.cos(a)*R[i][0],S[i][1]+math.sin(a)*R[i][0],S[i][2]))
    F=[(i*g+j,i*g+(j+1)%g,(i+1)*g+(j+1)%g,(i+1)*g+j) for i in range(89) for j in range(g)]; obj('trunk',V,F,bark,True); V=[];F=[]; top=S[-1]
    for k in range(22):
        a=k/22*math.tau*2.6+random.uniform(-.2,.2); up=random.uniform(.05,.95); L=h*random.uniform(.42,.52); c,q=math.cos(a),math.sin(a); n=40
        for i in range(2,n):
            u=i/n; r=L*u*(1-.18*u*u); zz=top[2]+L*(up*u-(.55+up*.75)*u*u); w=L*.20*math.sin(math.pi*min(1,u*.93+.07))**.6
            for sd in (-1,1): b0=len(V); d=L/n*.36; X,Y=top[0]+c*r,top[1]+q*r; V+=[(X-c*d,Y-q*d,zz),(X+c*d,Y+q*d,zz),(X+c*(d+w*.55)-q*sd*w*.8,Y+q*(d+w*.55)+c*sd*w*.8,zz-w*.35),(X+c*(w*.6)-q*sd*w,Y+q*(w*.6)+c*sd*w,zz-w*.55)]; F.append((b0,b0+1,b0+2,b0+3))
    obj('fronds',V,F,leaf)
D=dune
if GROW>=1 or TALL:
    bk=pmat('#6a4a30','#a07a4e',8,.95); lf=pmat('#3f6a2a','#7f9a3e',2,.6)
    for i,(x,y,h) in enumerate(((-7.2,33,7.6),(-4.9,38,6.8),(8.4,36,7.8),(11.2,42,8.8),(-10,46,8.6),(15,50,8.5))): palm(x,y,h,i,bk,lf)
    put('vase',-4.2,5.4,D(-4.2,5.4)+.42,.50,20,'#c8652e'); put('vase',-4.9,5.9,D(-4.9,5.9)+.34,.40,60,'#d8a05a'); put('vase',4.9,6.0,D(4.9,6)+.45,.54,10,'#c8652e')
if GROW>=2:
    def obelisk(x,y,h,r): V=[(x+a*r*k,y+b*r*k,D(x,y)-.3+z) for k,z in ((1,0),(.68,h)) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]+[(x,y,D(x,y)-.3+h+r*1.5)]; o=obj('ob',V,[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,8),(5,6,8),(6,7,8),(7,4,8)],carved); u=o.data.uv_layers.new(); [setattr(u.data[li],'uv',((V[o.data.loops[li].vertex_index][0]+V[o.data.loops[li].vertex_index][1])/3,V[o.data.loops[li].vertex_index][2]/6)) for p in o.data.polygons for li in p.loop_indices]
    obelisk(-15,46,13,1.0); obelisk(17,60,15,1.15)
    put('temple',27,92,D(27,92)+9.5,11.5,-22,'#dcb888'); put('wheel',3.9,4.9,D(3.9,4.9)+.50,.56,-10,'#8a5a34'); put('drum',-3.3,4.7,D(-3.3,4.7)+.26,.32,20,'#c85a30'); put('stack',3.0,4.3,D(3,4.3)+.17,.22,0,'#e0a832')
cam((0,-3.45,.95),(0,20,2.35 if not TALL else 3.9),30 if not TALL else 34); render(OUT)
