# Things: the sea floor, space, food and weather.
from props import *; import props
def globe_(name,build,ringed=False,tilt=(.2,.1,.4),glow=None):
    def f():
        m=build(); r=.74 if ringed else .94; o=sph(r,(0,0,0),m,rot=tilt)
        if glow and not props.MASK:
            m,n,l,b=mat('atm'); lw=node(n,'ShaderNodeLayerWeight',Blend=.5); rr=ramp(n,[(0,(0,0,0)),(.45,(.02,.02,.02)),(.85,(1,1,1)),(.99,(0,0,0))]); l.new(lw.outputs['Facing'],rr.inputs[0]); e=node(n,'ShaderNodeEmission',Strength=1.0); e.inputs[0].default_value=(*rgb(glow),1); t=node(n,'ShaderNodeBsdfTransparent'); ms=node(n,'ShaderNodeMixShader'); l.new(rr.outputs[0],ms.inputs[0]); l.new(t.outputs[0],ms.inputs[1]); l.new(e.outputs[0],ms.inputs[2]); l.new(ms.outputs[0],n['Material Output'].inputs['Surface']); sph(r*1.035,(0,0,0),m)
    P[name]=f
def noisemat(stops,scale=1.6,detail=12,rough=.62,dist=0,stretch=(1,1,1),bump=.4,bd=.05,rgh=.9,emit=0):
    if props.MASK: return flat((1,0,0))
    m,n,l,b=mat('pl'); tc=node(n,'ShaderNodeTexCoord'); mp=node(n,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch; l.new(tc.outputs['Object'],mp.inputs[0]); nz=node(n,'ShaderNodeTexNoise',Scale=scale,Detail=detail,Roughness=rough); nz.inputs['Distortion'].default_value=dist; l.new(mp.outputs[0],nz.inputs['Vector']); r=ramp(n,[(p,rgb(c)) for p,c in stops]); l.new(nz.outputs['Fac'],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rgh; b.inputs['Specular IOR Level'].default_value=.1
    if bump: bp=node(n,'ShaderNodeBump',Strength=bump,Distance=bd); l.new(nz.outputs['Fac'],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
    if emit: l.new(r.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=emit
    return m
def craters(k,rmax,r=.94,seed=1,lift=.05):
    random.seed(seed); L=[]
    o=bpy.context.object; C=[]
    for _ in range(k): v=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized(); C.append((v,rmax*random.random()**2.2+.03))
    bpy.ops.object.modifier_add(type='SUBSURF'); 
    return C
def cratered(name,stops,seed,tilt):
    def f():
        m=noisemat(stops,3,12,.66,bump=.7,bd=.03); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=7,radius=.94); o=bpy.context.object; random.seed(seed); C=[(Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized(),.26*random.random()**2+.03) for _ in range(170)]; co=np.array([v.co[:] for v in o.data.vertices]); d=co/.94; h=np.zeros(len(co))
        for c,r in C: x=np.linalg.norm(d-A(c),axis=1)/r; h+=np.where(x<1,r*.20*(x*x-1),0)+r*.10*np.exp(-((x-1)/.20)**2)
        co=d*(.94+h)[:,None]; o.data.vertices.foreach_set('co',co.ravel()); bpy.ops.object.shade_smooth(); o.data.materials.append(m); o.rotation_euler=tilt
    P[name]=f
cratered('luna',[(.3,'#6f6d6c'),(.5,'#a9a5a0'),(.7,'#dedad2')],4,(.3,.2,.5))
globe_('mars',lambda:noisemat([(.30,'#5a2413'),(.45,'#a8481f'),(.6,'#d87a3f'),(.75,'#f0b27a')],1.5,13,.66,.5,(1,1,1.5),.8,.04),glow='#ffb48a')
globe_('jupiter',lambda:noisemat([(.28,'#8a4f30'),(.40,'#d09a68'),(.48,'#f4e3c6'),(.56,'#c27b4a'),(.66,'#f7ecd8'),(.8,'#a8603a')],1.1,9,.55,.5,(.35,.35,5.5),.0),tilt=(.12,.08,2.2),glow='#ffe2b8')
globe_('planet',lambda:noisemat([(.30,'#a8794a'),(.45,'#e6c48e'),(.55,'#f7e6c0'),(.7,'#c99a62')],1.0,8,.5,.3,(.3,.3,5),.0),True,(.35,.32,0),glow='#ffe9c0')
_pl=P['planet']
def planet():
    _pl(); 
    if props.MASK: m=flat((1,0,0))
    else:
        m,n,l,b=mat('ring'); tc=node(n,'ShaderNodeTexCoord'); ln=node(n,'ShaderNodeVectorMath',operation='LENGTH'); l.new(tc.outputs['Object'],ln.inputs[0]); nz=node(n,'ShaderNodeTexNoise',noise_dimensions='1D',Scale=11,Detail=8,Roughness=.75); l.new(ln.outputs['Value'],nz.inputs['W']); al=ramp(n,[(.36,(.05,.05,.05)),(.48,(.7,.7,.7)),(.62,(1,1,1))]); l.new(nz.outputs['Fac'],al.inputs[0]); cr=ramp(n,[(.3,rgb('#a08360')),(.7,rgb('#fbeccb'))]); l.new(nz.outputs['Fac'],cr.inputs[0]); l.new(cr.outputs[0],b.inputs['Base Color']); l.new(al.outputs[0],b.inputs['Alpha']); b.inputs['Roughness'].default_value=1
    S=256; V=[];F=[(2*i,2*((i+1)%S),2*((i+1)%S)+1,2*i+1) for i in range(S)]
    for i in range(S):
        for r in (.90,1.32): V.append((math.cos(i/S*TAU)*r,math.sin(i/S*TAU)*r,0))
    o=obj('ring',V,F,m); o.rotation_euler=(.16,.32,0); grp([x for x in bpy.data.objects if x.parent is None and x.type=='MESH']).scale=(.86,)*3
P['planet']=planet
def earth():
    if props.MASK: sph(.94,(0,0,0),flat((0,0,0))); return
    m,n,l,b=mat('e'); tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=1.35,Detail=13,Roughness=.58); l.new(tc.outputs['Object'],nz.inputs['Vector']); r=ramp(n,[(.0,rgb('#06265c')),(.46,rgb('#0f4f96')),(.505,rgb('#3aa0c0')),(.515,rgb('#3f7a35')),(.60,rgb('#8f9a4e')),(.70,rgb('#c9b083'))]); l.new(nz.outputs['Fac'],r.inputs[0]); cn=node(n,'ShaderNodeTexNoise',Scale=2.0,Detail=13,Roughness=.66); cn.inputs['Distortion'].default_value=1.3; l.new(tc.outputs['Object'],cn.inputs['Vector']); ca=ramp(n,[(.52,(0,0,0)),(.66,(1,1,1))]); l.new(cn.outputs['Fac'],ca.inputs[0]); mx=node(n,'ShaderNodeMix',data_type='RGBA'); l.new(ca.outputs[0],mx.inputs[0]); l.new(r.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(.92,.95,1,1); l.new(mx.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.55; P['_e']=lambda:m
    globe_('_e',lambda:m,False,(.4,.2,1.1),'#7ec8ff'); P['_e'](); del P['_e']
P['earth']=earth
def sun():
    m=noisemat([(.32,'#d9560a'),(.45,'#ff9a1f'),(.6,'#ffd75e'),(.72,'#fff6c8')],4,12,.68,.8,bump=0,emit=1.5) if not props.MASK else flat((0,0,0)); sph(.66,(0,0,0),m)
    if props.MASK: return
    for r,a in ((.72,.30),(.82,.14),(.95,.07),(1.1,.035)): 
        m,n,l,b=mat('halo'); e=node(n,'ShaderNodeEmission',Strength=1.2); e.inputs[0].default_value=(*rgb('#ffb84a'),1); t=node(n,'ShaderNodeBsdfTransparent'); lw=node(n,'ShaderNodeLayerWeight',Blend=.5); iv=node(n,'ShaderNodeMath',operation='SUBTRACT'); iv.inputs[0].default_value=1; l.new(lw.outputs['Facing'],iv.inputs[1]); mu=node(n,'ShaderNodeMath',operation='MULTIPLY'); l.new(iv.outputs[0],mu.inputs[0]); mu.inputs[1].default_value=a*1.6; ms=node(n,'ShaderNodeMixShader'); l.new(mu.outputs[0],ms.inputs[0]); l.new(t.outputs[0],ms.inputs[1]); l.new(e.outputs[0],ms.inputs[2]); l.new(ms.outputs[0],n['Material Output'].inputs['Surface']); sph(r,(0,0,0),m)
P['sun']=sun
def rockball(r,loc,m,seed=1,am=.3,s=(1,1,1),sub=6):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1); o=bpy.context.object; k=seed*13.7
    for v in o.data.vertices: p=v.co.copy(); q=1+am*noise.noise(p*1.2+Vector((k,0,0)))+am*.6*noise.fractal(p*2.6+Vector((0,k,0)),1,2,6); v.co=Vector((p.x*s[0],p.y*s[1],p.z*s[2]))*q*r
    o.location=loc; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
def comet():
    rockball(.30,(.52,-.05,-.40),M('#7b8a99','#36414d',rough=.9,scale=3,bump=1,bd=.05) if not props.MASK else flat((0,0,0)),3,.35)
    for i,(w,a,k) in enumerate([(.34,.16,1.5),(.26,.22,1.6),(.17,.30,1.7),(.09,.5,1.55)]):
        m=T(2.4,emit=1.6,alpha=a,bump=0) if not props.MASK else flat((1,0,0)); sweep([(.62,0,-.50),(.42,0,-.30),(.05,0,.06),(-.5,0,.56),(.52-k,0,-.40+k*.90)],[w*.7,w*1.1,w*.9,w*.5,.004],m,n=60)
P['comet']=comet
def rocket():
    w=M('#eef0f2',rough=.3,coat=.6,bump=.05); t=T(rough=.3,coat=.6,bump=.05); k=M('#3a4048',rough=.35,metal=.8,bump=.1); L=[lathe([(0,1.0),(.05,.95),(.15,.76),(.225,.52)],t),lathe([(.225,.52),(.262,.25),(.27,-.05),(.245,-.35),(.20,-.52),(0,-.52)],w),lathe([(.271,.0),(.279,.0),(.275,-.10),(.262,-.12)],t),lathe([(.10,-.52),(.12,-.58),(.18,-.70),(.165,-.70),(.10,-.58)],k)]
    for i in range(3): a=i/3*TAU-1.57+.35; c,s_=math.cos(a),math.sin(a); L.append(obj('fin',[(c*r+ -s_*y,s_*r+c*y,z) for y in (-.022,.022) for r,z in [(.22,-.10),(.52,-.50),(.56,-.80),(.44,-.70),(.20,-.50)]],[(0,1,2,3,4),(9,8,7,6,5)]+[(j,5+j,5+(j+1)%5,(j+1)%5) for j in range(5)],t)); bv(L[-1],.015)
    for z,r in ((.36,.095),(.10,.075)): L.append(tor(r,.026,(0,-.245 if z>.2 else -.262,z),M('#c9ced4',metal=1,rough=.25,bump=0),(math.pi/2,0,0))); L.append(sph(r,(0,-.228 if z>.2 else -.245,z),M('#123a5c',rough=.05,coat=1,bump=0),(1,.35,1)))
    if not props.MASK:
        for r,h,c,e in ((.13,.55,'#ff8a1f',5),(.075,.34,'#fff0b0',12)): lathe([(r*.7,-.70),(r,-.78),(r*.7,-.70-h*.55),(0,-.70-h)],M(c,emit=e,alpha=.85,bump=0))
    for o in bpy.data.objects:
        if o.type=='MESH' and o.parent is None and o not in L: L.append(o)
    e=grp(L); e.rotation_euler=(0,math.radians(24),0); e.scale=(.88,)*3; e.location=(.02,0,.06)
P['rocket']=rocket
def station():
    w=M('#e6e8ea',rough=.35,metal=.2,bump=.12,fine=30); g=M('#d8b25a',rough=.3,metal=.9,bump=.3,fine=26); t=T(rough=.35,coat=.4); L=[]
    for x,r,h,m in ((-.0,.17,.50,w),(-.36,.13,.22,t),(.36,.13,.22,t)): L.append(cyl(r,h,(x,0,0),m,(0,math.pi/2,0),bev=.03))
    L.append(cyl(.13,.42,(0,0,.27),w,bev=.04)); L.append(sph(.13,(0,0,.48),t)); L.append(cyl(.11,.36,(0,0,-.26),g,bev=.03)); L.append(tor(.17,.02,(.12,0,0),t,(0,math.pi/2,0))); L.append(tor(.17,.02,(-.12,0,0),t,(0,math.pi/2,0)))
    pm=M('#16306e','#0d1f4c',rough=.15,coat=1,bump=0); fr=M('#cfd4da',metal=.8,rough=.3,bump=0); L.append(box((2.0,.03,.03),(0,0,0),fr))
    for s_ in (-1,1):
        for z in (-.27,.27):
            L.append(box((.44,.02,.42),(s_*.78,0,z),pm,bev=0))
            for k in range(5): L.append(box((.008,.026,.42),(s_*.78-.22+k*.11,0,z),fr,bev=0))
            for k in range(4): L.append(box((.44,.026,.008),(s_*.78,0,z-.21+k*.14),fr,bev=0))
    for i in range(3): L.append(sph(.035,(-.13+.13*i,-.155,.02),M('#bfe8ff',emit=1.5,bump=0)))
    e=grp(L); e.rotation_euler=(math.radians(-18),math.radians(-16),math.radians(24)); e.scale=(1.02,)*3
P['station']=station
def telescope():
    t=T(rough=.3,coat=.6,bump=.05); k=M('#2c323a',rough=.4,metal=.6,bump=.1); br=M('#e0b34c',metal=1,rough=.25,bump=.1); L=[]; e0=[cyl(.17,.72,(0,0,.25),t,bev=.01),cyl(.195,.12,(0,0,.62),br,bev=.015),cyl(.195,.08,(0,0,-.12),br,bev=.015),cyl(.10,.34,(0,0,-.30),k,bev=.015),cyl(.065,.12,(0,0,-.52),br,bev=.01),cyl(.035,.40,(-.24,0,.10),k,bev=.008),sph(.165,(0,0,.67),M('#8fd0ff',rough=.03,coat=1,bump=0),(1,1,.18))]; e=grp(e0); e.rotation_euler=(math.radians(-14),math.radians(52),0); e.location=(-.02,0,.32)
    cyl(.07,.30,(0,0,.12),k,bev=.01); 
    for a in (-.5,1.9,4.0): x,y=math.cos(a)*.52,math.sin(a)*.42; sweep([(0,0,.02),(x,y,-.98)],[.034,.026],M('#8a5a34',rough=.5,bump=.2),n=6)
P['telescope']=telescope
def flag():
    cyl(.026,1.86,(-.62,0,-.02),M('#d5dade',metal=.9,rough=.25,bump=0),bev=0); sph(.05,(-.62,0,.94),M('#e0b34c',metal=1,rough=.2,bump=0)); N,K=60,34; V=[(-.60+1.36*i/N,-.13*math.sin(i/N*7.2)*(i/N)**.6,.84-.86*k/K-.05*math.sin(i/N*5)*(i/N)) for i in range(N+1) for k in range(K+1)]; o=obj('flag',V,[(i*(K+1)+k,i*(K+1)+k+1,(i+1)*(K+1)+k+1,(i+1)*(K+1)+k) for i in range(N) for k in range(K)],T(rough=.7,fine=60,bump=.1,bd=.01),True); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.012; rockball(.30,(-.60,0,-.98),M('#9a94a0','#5a5562',rough=1,bump=1),2,.3,(1.4,1,.45))
P['flag']=flag
def tank():
    t=T(rough=.3,coat=.7,bump=.05); k=M('#30363e',rough=.4,metal=.7,bump=.1); s_=M('#dfe3e6',metal=.9,rough=.25,bump=0)
    for x in (-.27,.27): lathe([(0,.52),(.10,.51),(.20,.45),(.25,.34),(.25,-.66),(.22,-.74),(0,-.76)],t,(x,0,0)); cyl(.075,.16,(x,0,.58),s_,bev=.01)
    for z in (.22,-.42): box((1.06,.56,.09),(0,0,z),k,bev=.03)
    sweep([(-.27,0,.66),(-.20,-.05,.82),(.0,-.05,.86),(.20,-.05,.82),(.27,0,.66)],[.035]*5,k,n=40); cyl(.10,.06,(0,-.10,.86),s_,(math.pi/2,0,0),bev=.01); cyl(.08,.07,(0,-.11,.86),M('#ffffff',rough=.1,coat=1,bump=0),(math.pi/2,0,0),bev=.005); box((.012,.01,.06),(.012,-.15,.88),M('#d0342c',bump=0),(0,.6,0),bev=0)
P['tank']=tank
def rover():
    w=M('#e8e6e0',rough=.4,bump=.08); t=T(rough=.35,coat=.4,bump=.05); k=M('#24282e',rough=.7,bump=.6,fine=30); g=M('#c8cdd2',metal=.9,rough=.3,bump=0); L=[box((1.0,.60,.24),(0,0,-.12),w,bev=.05),box((.92,.64,.05),(0,0,.03),t,bev=.02),box((.80,.52,.02),(-.05,0,.07),M('#16306e',rough=.12,coat=1,bump=0),bev=0)]
    for y in (-.42,.42):
        for x in (-.56,0,.56): L.append(cyl(.21,.17,(x,y,-.56),k,(math.pi/2,0,0),bev=.03)); L.append(cyl(.11,.19,(x,y,-.56),g,(math.pi/2,0,0),bev=.02))
        L.append(sweep([(.56,y*.84,-.56),(.30,y*.84,-.24),(-.10,y*.84,-.28),(-.32,y*.84,-.44),(-.56,y*.84,-.56)],[.03]*5,g,n=30)); L.append(sweep([(-.32,y*.84,-.44),(0,y*.84,-.56)],[.028,.028],g,n=6))
    L.append(cyl(.035,.56,(.36,-.05,.32),g,bev=0)); L.append(box((.34,.18,.16),(.36,-.05,.64),w,bev=.04)); 
    for x in (.27,.45): L.append(cyl(.055,.05,(x,-.15,.64),M('#0a1a2a',rough=.05,coat=1,bump=0),(math.pi/2,0,0),bev=.008))
    L.append(cyl(.012,.6,(-.40,.1,.35),g,bev=0)); L.append(lathe([(0,0),(.10,.02),(.17,.07),(.20,.13)],w,(-.12,.12,.24),(.5,-.4,0))); L.append(cyl(.02,.2,(-.12,.12,.15),g,bev=0)); e=grp(L); e.rotation_euler=(math.radians(8),0,math.radians(26)); e.scale=(.98,)*3; e.location=(0,0,.06)
P['rover']=rover
def star():
    V=[];F=[]; n=10
    for y,s_ in ((-.17,0),(.17,0)): V.append((0,y,0))
    for i in range(n): a=i/n*TAU+math.pi/2; r=.94 if i%2==0 else .42; V.append((math.cos(a)*r,0,math.sin(a)*r))
    for i in range(n): F+=[(0,2+(i+1)%n,2+i),(1,2+i,2+(i+1)%n)]
    o=obj('star',V,F,T(1.5,rough=.2,coat=.8,bump=.03,emit=.15)); bv(o,.03,4); o.rotation_euler=(.12,0,.18)
P['star']=star
def ship():
    wd=M('#7a4a28','#4a2a14',rough=.6,scale=3,bump=.5,stripes=(46,2,'#3a2010',.86)); dk=M('#a87a48',rough=.7); s=T(1.9,rough=.8,bump=.15,fine=30); rp=M('#c9b48a',rough=.9); L=[]
    N,K=40,14; V=[]
    for i in range(N+1):
        x=-1+2*i/N; w=.30*(1-max(0,x)**2.6)*(1-.35*max(0,-x)**4); top=-.30+.24*abs(x)**2.4+(.16 if x<-.55 else 0); bot=-.74+.22*max(0,abs(x)-.3)**1.6
        for k in range(K+1): a=(k/K-.5)*math.pi; V.append((x*.78,math.sin(a)*w,(top+(bot-top)*math.cos(a)**.7)))
    o=obj('hull',V,[(i*(K+1)+k,(i+1)*(K+1)+k,(i+1)*(K+1)+k+1,i*(K+1)+k+1) for i in range(N) for k in range(K)],wd,True); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.03; L.append(o); L.append(box((1.3,.46,.02),(-.02,0,-.33),dk,bev=0)); L.append(box((.36,.44,.16),(-.58,0,-.12),wd,bev=.02)); L.append(box((.05,.36,.50),(-.765,0,-.36),wd,bev=.02))
    for x,h in ((-.40,.95),(.02,1.18),(.42,.92)):
        L.append(cyl(.022,h,(x,0,-.32+h/2),dk,bev=0))
        for z0,z1,w in ((.02,.42,.30),(.46,.74,.22)):
            b,t=-.30+h*z0+.06,-.30+h*z1+.10; n=16; V=[(x+.16*math.sin(j/8*math.pi)*1.0+.02,-w*(1.05 if False else 1)+2*w*i/n,b+(t-b)*j/8) for i in range(n+1) for j in range(9)]; o=obj('sail',V,[(i*9+j,(i+1)*9+j,(i+1)*9+j+1,i*9+j+1) for i in range(n) for j in range(8)],s,True); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.012; L.append(o)
            for z in (b,t): L.append(cyl(.012,2*w+.06,(x+.01,0,z),dk,(math.pi/2,0,0),bev=0))
    L.append(sweep([(.72,0,-.12),(1.04,0,.06)],[.02,.008],dk,n=6)); L.append(sheet([(.98,0,.02),(.46,0,.42),(.56,0,-.06)],s))
    for x in (-.36,-.16,.04,.24,.44): L.append(box((.07,.03,.06),(x,-.285*(1-max(0,x/.78)**2.6)-.005,-.46),M('#1a0e08'),bev=.01))
    e=grp(L); e.rotation_euler=(math.radians(6),0,math.radians(38)); e.location=(.0,0,-.08); e.scale=(1.05,)*3
P['ship']=ship; P['boat']=lambda:boat()
def boat():
    w=T(rough=.35,coat=.5,scale=3,bump=.2,stripes=(24,2,'#f4f0e4',.93)); i_=M('#b98550','#8a5a30',rough=.6,scale=3,bump=.3); s=M('#f6f3ea',rough=.8,fine=30,bump=.1); L=[]; N,K=40,14; V=[]
    for i in range(N+1):
        x=-1+2*i/N; wd=.33*(1-max(0,x)**2.3)*(1-.25*max(0,-x)**3); top=-.44+.16*abs(x)**2.2; bot=-.80+.20*abs(x)**3
        for k in range(K+1): a=(k/K-.5)*math.pi; V.append((x*.80,math.sin(a)*wd,top+(bot-top)*math.cos(a)**.8))
    o=obj('hull',V,[(i*(K+1)+k,(i+1)*(K+1)+k,(i+1)*(K+1)+k+1,i*(K+1)+k+1) for i in range(N) for k in range(K)],w,True); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.035; L.append(o)
    for x in (-.40,.02): L.append(box((.14,.56,.03),(x,0,-.46),i_,bev=.01))
    L.append(cyl(.022,1.44,(.14,0,.22),i_,bev=0)); 
    for pts in ([(.11,.02),(.11,.90),(-.70,.0)],[(.18,.05),(.18,.78),(.74,-.10)]):
        n=14; a,b,c=[A([p[0],0,p[1]]) for p in pts]; V=[];F=[];ix={}
        for i in range(n+1):
            for j in range(n+1-i): u,v=i/n,j/n; q=a*(1-u-v)+b*v+c*u; ix[i,j]=len(V); V.append((q[0],-.20*math.sin(u*math.pi*.9)*(1-v)+0,q[2]-.20 if False else q[2]-.22))
        for i in range(n):
            for j in range(n-i): F.append((ix[i,j],ix[i+1,j],ix[i,j+1])); 
            for j in range(n-i-1): F.append((ix[i+1,j],ix[i+1,j+1],ix[i,j+1]))
        o=obj('sail',V,F,s,True); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.014; L.append(o)
    L.append(sweep([(-.72,0,-.22),(.14,0,-.20)],[.014,.014],i_,n=4)); e=grp(L); e.rotation_euler=(math.radians(7),0,math.radians(20)); e.location=(.02,0,.06); e.scale=(1.05,)*3
def helmet():
    c=T(.9,rough=.25,metal=.85,bump=.25,bd=.02) if not props.MASK else flat((1,0,0)); br=M('#caa14a',metal=1,rough=.25,bump=.15); gl=M('#0c2a3a',rough=.04,coat=1,bump=0); L=[sph(.60,(0,0,.14),c,(1,1,1.04)),lathe([(.50,-.30),(.54,-.40),(.74,-.54),(.86,-.72),(.88,-.80),(.80,-.82)],c),tor(.56,.055,(0,0,-.36),br)]
    for a,z,r in ((0,.16,.27),(1.25,.16,.19),(-1.25,.16,.19)):
        d=A([math.sin(a),-math.cos(a),0]); p=d*.56; e=grp([tor(r,.045,(0,0,0),br),cyl(r,.10,(0,0,-.04),gl,bev=0)]+[cyl(.026,.03,(math.cos(k/8*TAU)*r,math.sin(k/8*TAU)*r,.05),br,bev=.006,v=6) for k in range(8)]+[cyl(.016,r*2,(0,k*.09*r/.27,.035),br,(0,math.pi/2,0),bev=0) for k in ((-1,0,1) if a==0 else ())]); e.location=tuple(p+A([0,0,z])); e.rotation_euler=Vector(d).to_track_quat('Z','Y').to_euler(); L.append(e)
    L.append(cyl(.075,.20,(.20,.0,.78),br,(0,.3,0),bev=.02)); L.append(sweep([(.24,0,.86),(.40,.05,1.0),(.66,.10,.98),(.86,.1,.80)],[.05]*4,M('#5a4030',rough=.7,stripes=(60,0,'#3a2818',.5)),n=40))
    for k in range(10): a=k/10*TAU; L.append(sph(.035,(math.cos(a)*.79,math.sin(a)*.79,-.68),br))
    e=grp(L); e.rotation_euler=(0,0,.34); e.scale=(.92,)*3; e.location=(0,0,.0)
P['helmet']=helmet
def bottle():
    g=M('#7fe6c8',rough=.05,coat=1,bump=0,alpha=.42) if not props.MASK else flat((1,0,0)); 
    if not props.MASK: g=T(1.4,rough=.05,coat=1,bump=0,alpha=.45)
    e=grp([lathe([(0,-.82),(.26,-.82),(.31,-.78),(.32,-.70),(.32,.10),(.30,.22),(.16,.42),(.105,.52),(.105,.76),(.13,.77),(.13,.83),(.09,.83)],g),cyl(.095,.22,(0,0,.86),M('#b98a58','#8a5f38',rough=.9,scale=14,bump=.7),r2=.108,bev=.015),cyl(.17,.80,(0,0,-.32),M('#f1dfb4','#d3b47c',rough=.9,scale=3,stripes=(34,2,'#a88450',.93)),bev=.01),tor(.172,.018,(0,0,-.28),M('#c0392f',rough=.5))]); e.rotation_euler=(math.radians(10),math.radians(34),0); e.location=(-.02,0,-.02)
P['bottle']=bottle
def coin():
    g=M('#f2c14a','#c98f22',metal=1,rough=.28,scale=2,bump=.12); L=[]
    def one(loc,rot,r=.44): 
        s=bpy.data.objects.new('t',None); return grp_([cyl(r,.10,(0,0,0),g,bev=.018),tor(r*.86,.014,(0,0,.052),g),starflat(r*.52,.062,g)]+[box((.012,.02,.09),(math.cos(k/40*TAU)*r,math.sin(k/40*TAU)*r,0),g,(0,0,k/40*TAU+1.57),bev=0) for k in range(40)],loc,rot)
    one((-.30,.12,-.62),(0,0,0),.42); one((-.26,.14,-.50),(0,0,.4),.42); one((-.33,.12,-.38),(0,0,.9),.42); one((.20,-.18,.10),(math.radians(76),math.radians(10),math.radians(8)),.70)
def starflat(r,z,m): V=[(0,0,z+.03)]+[(math.cos(i/10*TAU+1.57)*(r if i%2==0 else r*.45),math.sin(i/10*TAU+1.57)*(r if i%2==0 else r*.45),z-.02) for i in range(10)]; return obj('s',V,[(0,1+i,1+(i+1)%10) for i in range(10)],m)
def grp_(L,loc,rot): e=grp(L); e.location=loc; e.rotation_euler=rot; return e
P['coin']=coin
def treasure():
    wd=M('#8a5528','#5a3216',rough=.55,scale=3,bump=.5,stripes=(38,2,'#38200e',.88)); g=M('#e6b545','#b88422',metal=1,rough=.28,bump=.15); L=[box((1.24,.74,.56),(0,0,-.44),wd,bev=.03)]
    lid=[]; N=20; V=[]; 
    for x in (-.62,.62): V+=[(x,-.37*math.cos(i/N*math.pi),.34*math.sin(i/N*math.pi)) for i in range(N+1)]
    o=obj('lid',V,[(i,i+1,N+2+i,N+1+i) for i in range(N)]+[tuple(range(N+1)),tuple(range(2*N+1,N,-1))],wd); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.05; lid.append(o)
    for x in (-.46,.46): V=[(x+dx,-.40*math.cos(i/N*math.pi),.37*math.sin(i/N*math.pi)) for dx in (-.05,.05) for i in range(N+1)]; o=obj('b',V,[(i,i+1,N+2+i,N+1+i) for i in range(N)],g,True); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.03; lid.append(o)
    e=grp(lid); [setattr(q,'location',(0,-.37,0)) for q in lid]; e.location=(0,.36,-.14); e.rotation_euler=(math.radians(-68),0,0); L.append(e)
    for x in (-.46,.46): L.append(box((.11,.79,.60),(x,0,-.44),g,bev=.015))
    L.append(box((1.28,.78,.05),(0,0,-.18),g,bev=.01)); L.append(box((.22,.06,.24),(0,-.39,-.28),g,bev=.02)); L.append(cyl(.035,.04,(0,-.43,-.26),M('#1a0e06'),(math.pi/2,0,0),bev=0)); random.seed(4); jm=[M('#d2304a',rough=.05,coat=1,bump=0),M('#2f8fe0',rough=.05,coat=1,bump=0),M('#35c48a',rough=.05,coat=1,bump=0),M('#f4f1ea',rough=.15,coat=1,bump=0)]
    for i in range(120): x,y=random.uniform(-.55,.55),random.uniform(-.31,.31); h=.20*(1-(x/.62)**2)*(1-(y/.5)**2); L.append(cyl(.075,.018,(x,y,-.17+h*random.uniform(.6,1)),g,(random.uniform(-.7,.7),random.uniform(-.7,.7),0),bev=.004,v=28))
    for i in range(9): x,y=random.uniform(-.45,.45),random.uniform(-.30,.10); h=.20*(1-(x/.62)**2)*(1-(y/.5)**2); q=jm[i%4]; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1 if i%4<3 else 4,radius=.065,location=(x,y,-.13+h)); bpy.context.object.data.materials.append(q); L.append(bpy.context.object)
    e=grp(L); e.rotation_euler=(math.radians(8),0,math.radians(22)); e.location=(0,0,.06)
P['treasure']=P['chest']=treasure
def bell():
    g=M('#e8b84a','#b5852a',metal=1,rough=.24,scale=2,bump=.15); lathe([(0,.62),(.10,.62),(.24,.55),(.32,.38),(.36,.05),(.43,-.28),(.58,-.50),(.70,-.60),(.70,-.66),(.62,-.66),(.40,-.34),(.30,.05),(.0,.45)],g); tor(.375,.02,(0,0,.02),g); tor(.62,.022,(0,0,-.53),g); tor(.13,.045,(0,0,.74),g,(math.pi/2,0,0)); sph(.15,(0,0,-.72),M('#8a6a30',metal=1,rough=.35)); grp_([o for o in bpy.data.objects if o.type=='MESH' and o.parent is None],(0,0,.0),(0,math.radians(-12),0))
P['bell']=bell
def bubbles():
    for i,(x,z,r) in enumerate([(-.30,-.28,.52),(.42,.28,.38),(-.34,.58,.24),(.48,-.52,.22),(.08,.84,.12),(.80,-.10,.10)]):
        if props.MASK: sph(r,(x,0,z),flat((0,0,0))); continue
        m,n,l,b=mat('bub'); lw=node(n,'ShaderNodeLayerWeight',Blend=.35); r_=ramp(n,[(0,(.10,.10,.10)),(.6,(.25,.25,.25)),(1,(.95,.95,.95))]); l.new(lw.outputs['Facing'],r_.inputs[0]); t=node(n,'ShaderNodeBsdfTransparent'); g=node(n,'ShaderNodeBsdfPrincipled'); g.inputs['Base Color'].default_value=(*rgb('#8fe0ff'),1); g.inputs['Roughness'].default_value=.02; g.inputs['Coat Weight'].default_value=1; g.inputs['Emission Color'].default_value=(*rgb('#9fe8ff'),1); g.inputs['Emission Strength'].default_value=.35; ms=node(n,'ShaderNodeMixShader'); l.new(r_.outputs[0],ms.inputs[0]); l.new(t.outputs[0],ms.inputs[1]); l.new(g.outputs[0],ms.inputs[2]); l.new(ms.outputs[0],n['Material Output'].inputs['Surface']); sph(r,(x,0,z),m); sph(r*.13,(x-r*.38,-r*.80,z+r*.42),M('#ffffff',emit=2,bump=0),(1.5,.4,1))
P['bubbles']=bubbles
# ---------- food ----------
CR=lambda:M('#c98a45','#9a5f26',rough=.75,scale=4,bump=.6,fine=24); CM=lambda:M('#f6e4bd','#ead09a',rough=.95,scale=6,bump=.9,bd=.02,fine=34)
def loaf(z=0,y=0,t=.13,s=1.0,mc=None,mi=None):
    f=lambda Q,g:np.minimum(rbox(Q,(0,0,-.10),(.66-g,9,.60-g),.16),np.minimum(ell(Q*A([1,0,1]),(-.32,0,.42),(.40-g,1,.30-g)),ell(Q*A([1,0,1]),(.32,0,.42),(.40-g,1,.30-g)))); f2=lambda Q,g:smin(rbox(Q*A([1,0,1]),(0,0,-.10),(.66-g,1,.60-g),.16),smin(ell(Q*A([1,0,1]),(-.32,0,.42),(.40-g,1,.32-g)),ell(Q*A([1,0,1]),(.32,0,.42),(.40-g,1,.32-g)),.08),.08)
    a=march('crust',lambda Q:smax(np.maximum(f2(Q,0),-f2(Q,.055)),np.abs(Q[...,1])-t,.03),(-.85,-t-.1,-.85),(.85,t+.1,.9),.02,mc or CR()); b=march('crumb',lambda Q:smax(f2(Q,.05),np.abs(Q[...,1])-t*.94,.02),(-.85,-t-.1,-.85),(.85,t+.1,.9),.02,mi or CM()); return [a,b]
def bread(): e=grp(loaf()); e.rotation_euler=(math.radians(-6),0,math.radians(24)); f=grp(loaf()); f.rotation_euler=(math.radians(-14),0,math.radians(24)); f.location=(.16,.34,.06); e.location=(-.06,0,-.06)
P['bread']=bread
def cheesewedge(loc=(0,0,0),k=1):
    m=M('#ffc93c','#f2ae1e',rough=.4,sss=.4,scale=2,bump=.1,coat=.2); r=M('#e2861c',rough=.45)
    def f(Q): q=Q/k; d=np.maximum(np.abs(q[...,2])-.34,np.maximum(q@A([-.34,-.94,0])-.50,np.maximum(q@A([-.34,.94,0])-.30,q[...,0]-.74))); 
    f=lambda Q:cw(Q)
    H=[(-.05,-.42,.12,.13),(.38,-.56,-.12,.15),(.02,-.44,-.20,.08),(.50,-.60,.18,.08),(.10,-.1,.36,.12),(.50,.12,.36,.14),(.45,-.35,.36,.08),(-.32,-.3,-.05,.08)]
    def cw(Q):
        d=smax(np.abs(Q[...,2])-.34,smax(-Q[...,1]*.93-Q[...,0]*.37-.34,smax(Q[...,1]*.93-Q[...,0]*.37-.34,Q[...,0]-.72,.02),.02),.02)
        for x,y,z,rr in H: d=smax(d,-(np.linalg.norm(Q-A([x,y,z]),axis=-1)-rr),.02)
        return d
    return [march('cheese',cw,(-1.1,-.8,-.5),(.9,.8,.5),.018,m)]
def cheese(): e=grp(cheesewedge()); e.rotation_euler=(math.radians(10),0,math.radians(-62)); e.location=(.02,0,-.02); e.scale=(1.12,)*3
P['cheese']=cheese
def flatbread(z,t=.10,**k): e=grp(loaf(t=t,**k)); e.rotation_euler=(math.pi/2,0,0); e.location=(0,0,z); e.scale=(1,1,1); return e
def sandwich():
    a=flatbread(-.26); b=flatbread(.13); ch=box((1.30,1.30,.05),(0.02,-.05,-.11),M('#ffc22e','#f5b01e',rough=.35,sss=.3,coat=.3),(0,0,.10),bev=.02); L=[a,b,ch]; random.seed(3)
    L.append(box((1.36,1.36,.05),(-.02,.02,-.04),M('#ffd04a','#f7ba2a',rough=.35,sss=.3,coat=.3),(0,0,-.16),bev=.02)); e=grp(L); e.rotation_euler=(math.radians(20),0,math.radians(32)); e.location=(0,0,.04); e.scale=(.98,)*3
P['sandwich']=sandwich
def knife_():
    return [obj('blade',[(x,y,z) for y in (-.012,.012) for x,z in [(0,-.08),(.62,-.08),(.80,-.03),(.84,.05),(.76,.09),(0,.07)]],[(0,1,2,3,4,5),(11,10,9,8,7,6)]+[(j,6+j,6+(j+1)%6,(j+1)%6) for j in range(6)],M('#dfe5ea',metal=1,rough=.15,bump=0)),sweep([(.04,0,0),(-.10,0,0),(-.40,0,.01),(-.66,0,-.02)],[(.03,.07),(.045,.085),(.045,.08),(.03,.06)],T(rough=.3,coat=.6,bump=.05),n=30)]
def knife(): e=grp(knife_()); e.rotation_euler=(math.radians(20),math.radians(-38),0); e.location=(-.06,0,-.05); e.scale=(1.15,)*3
P['knife']=knife
def spread():
    a=flatbread(-.30); m=M('#ffe27a','#ffd34e',rough=.25,sss=.5,coat=.6,scale=3,bump=.5,bd=.08,fine=5); o=march('butter',lambda Q:ell(Q,(-.08,.02,-.19),(.50,.46,.07))-.03*np.sin(Q[...,0]*13+Q[...,1]*5)*(np.abs(Q[...,1])<.5),(-.8,-.7,-.4),(.7,.7,.1),.018,m); k=grp(knife_()); k.rotation_euler=(math.radians(64),math.radians(-28),math.radians(-24)); k.location=(.36,-.10,.16); k.scale=(.8,)*3; k.scale=(-.8,.8,.8); e=grp([a,o,k]); e.rotation_euler=(math.radians(28),0,math.radians(14)); e.scale=(1.0,)*3
P['spread']=spread
def crunch(): # an apple with a bite
    m=M('#d8262e','#f0a03a',rough=.25,coat=.7,scale=2.2,bump=.05,contrast=(.30,.48)); w=M('#fbf0cc',rough=.7,sss=.3,bump=.3); f=lambda Q:np.sqrt((np.sqrt(Q[...,0]**2+Q[...,1]**2)-.34)**2+(Q[...,2]*1.0)**2*.95)-(.48-.05*np.clip(-Q[...,2],0,1)); H=[(.74,-.28,.16,.30),(.76,-.24,-.16,.28),(.70,-.36,0,.26)]
    bite=lambda Q:np.minimum.reduce([np.linalg.norm(Q-A(h[:3]),axis=-1)-h[3] for h in H]); march('apple',lambda Q:smax(f(Q),-bite(Q),.015),(-.95,-.95,-.7),(.95,.95,.7),.02,m); march('flesh',lambda Q:smax(f(Q)+.02,-(bite(Q)-.012) if False else -bite(Q)-.012,.01),(-.95,-.95,-.7),(.95,.95,.7),.02,w); sweep([(0,0,.32),(.02,0,.55),(.10,0,.74)],[.028,.022,.034],M('#6a4322',rough=.8),n=16); fin([(.03,0,.52),(.16,-.02,.66),(.34,-.02,.72),(.52,0,.70)],[(.03,0,.52),(.20,-.04,.50),(.40,-.04,.56),(.52,0,.70)],M('#5fae3a',rough=.4,sss=.3),.014); grp_([o for o in bpy.data.objects if o.type=='MESH'],(0,0,-.10),(math.radians(10),0,0))
P['crunch']=crunch
def table():
    w=M('#b77a42','#86502a',rough=.45,scale=2.4,bump=.25,coat=.3); L=[box((1.70,1.0,.08),(0,0,.30),w,bev=.02),box((1.50,.80,.10),(0,0,.21),w,bev=.01)]
    for x in (-.74,.74):
        for y in (-.40,.40): L.append(box((.09,.09,.86),(x,y,-.17),w,bev=.015))
    L+= [cyl(.28,.02,(-.30,-.05,.355),M('#f4f4f0',rough=.2,coat=1,bump=0),bev=.008),tor(.26,.014,(-.30,-.05,.365),M('#f4f4f0',rough=.2,coat=1,bump=0)),lathe([(0,0),(.09,0),(.11,.10),(.12,.28),(.108,.28),(.10,.10),(0,.03)],T(1.2,rough=.1,coat=1,bump=0),(.34,.0,.345))]; e=grp(L); e.rotation_euler=(math.radians(12),0,math.radians(24)); e.location=(0,0,.02); e.scale=(.98,)*3
P['table']=table
def cloth_():
    N=70; random.seed(6); V=[]; h=lambda x,y:.16*math.exp(-((x-.1)**2+(y)**2)*3)+.13*noise.fractal(Vector((x*1.6+3,y*1.6,0)),1,2,4)+.07*math.sin(x*5+y*3); V=[((i/N-.5)*1.7+.08*math.sin(j*.13),(j/N-.5)*1.45+.06*math.sin(i*.11),h((i/N-.5)*1.7,(j/N-.5)*1.45)) for i in range(N+1) for j in range(N+1)]; o=obj('cloth',V,[(i*(N+1)+j,(i+1)*(N+1)+j,(i+1)*(N+1)+j+1,i*(N+1)+j+1) for i in range(N) for j in range(N)],T(1.2,rough=.9,fine=70,bump=.5,bd=.01,stripes=(9,0,'#f7f5ef',.72)),True); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.03; o.rotation_euler=(math.radians(38),0,math.radians(20)); o.location=(0,0,-.02)
P['cloth']=cloth_
# ---------- weather ----------
def puff(m,B,z=0): 
    f=lambda Q:None
    def f(Q):
        d=None
        for x,y,h,r in B: e=np.linalg.norm(Q-A([x,y,h+z]),axis=-1)-r; d=e if d is None else smin(d,e,.10)
        d=smax(d,(z-.30)-Q[...,2],.14); q=Q*5; return d-.022*np.sin(q[...,0]*1.7+np.sin(q[...,1]*1.3))*np.sin(q[...,2]*1.9+np.sin(q[...,0]*1.1))-.012*np.sin(q[...,0]*3.7)*np.sin(q[...,1]*3.1)*np.sin(q[...,2]*4.1)
    o=march('cloud',f,(-1.15,-.7,z-.55),(1.15,.7,z+.85),.024,m,smooth=2); return o
CL=[(-.52,0,-.04,.30),(-.18,-.05,.16,.42),(.30,0,.10,.40),(.66,0,-.08,.27),(.05,-.22,-.06,.34),(-.35,-.18,-.10,.26),(.42,-.2,-.10,.26)]
wc=lambda d=0:M('#ffffff' if not d else '#8d9aa8','#e6eef6' if not d else '#5d6a78',rough=1,sss=.6 if not d else .2,scale=2,bump=.25,fine=9,emit=.12 if not d else 0)
def cloud(): puff(wc(),CL); bpy.context.object
P['cloud']=cloud
def drop(x,y,z,s=1,m=None): lathe([(0,.17),(.02,.12),(.055,.03),(.07,-.05),(.05,-.105),(0,-.125)],m or M('#5cc0ff','#2f93e8',rough=.05,coat=1,bump=0,emit=.25),(x,y,z)).scale=(s*1.25,)*3
def rain():
    puff(wc(1),CL,.30)
    for i,(x,z) in enumerate([(-.56,-.34),(-.20,-.42),(.18,-.34),(.56,-.42),(-.38,-.72),(0,-.80),(.38,-.72)]): drop(x,-.1,z)
P['rain']=rain
def bolt(x,z,s): pts=[(-.02,.42),(.22,.42),(.08,.08),(.26,.08),(-.16,-.62),(-.02,-.10),(-.22,-.10)]; o=obj('bolt',[(x+a*s,y,z+b*s) for y in (-.32,-.18) for a,b in pts],[tuple(range(7)),tuple(range(13,6,-1))]+[(j,7+j,7+(j+1)%7,(j+1)%7) for j in range(7)],M('#ffd21f','#ffb800',rough=.25,coat=.6,bump=0,emit=1.2)); bv(o,.02)
def storm(): puff(wc(1),CL,.32); bolt(0,-.38,.92); drop(-.55,-.1,-.45); drop(.55,-.1,-.45)
P['storm']=storm
def flake(x,z,r):
    m=M('#f2fbff','#bfe6ff',rough=.2,coat=.6,bump=0,emit=.35)
    for i in range(6): 
        a=i/6*TAU+.5; c,s_=math.cos(a),math.sin(a); sweep([(x,-.1,z),(x+c*r,-.1,z+s_*r)],[r*.09,r*.06],m,n=4,seg=12)
        for t in (.45,.72):
            for d in (-.8,.8): sweep([(x+c*r*t,-.1,z+s_*r*t),(x+c*r*t+math.cos(a+d)*r*.28,-.1,z+s_*r*t+math.sin(a+d)*r*.28)],[r*.06,r*.045],m,n=4,seg=10)
def snow(): puff(wc(),CL,.36); [flake(x,z,r) for x,z,r in ((-.52,-.42,.20),(0,-.55,.26),(.54,-.40,.20),(-.30,-.88,.13),(.36,-.88,.13))]
P['snow']=snow
def hills(m,seed=2,z=-.62,amp=.10):
    N=60; V=[((i/N-.5)*2.1,(j/N-.5)*1.3,z+amp*noise.fractal(Vector((i/N*2.2+seed,j/N*2,0)),1,2,5)-.25*(((i/N-.5)*2)**2)**2) for i in range(N+1) for j in range(N+1)]; return obj('hill',V,[(i*(N+1)+j,(i+1)*(N+1)+j,(i+1)*(N+1)+j+1,i*(N+1)+j+1) for i in range(N) for j in range(N)],m,True)
def sunrise():
    sun(); 
    for o in list(bpy.data.objects):
        if o.type=='MESH' and o.parent is None: o.location=(0,.8,.10)
    m=M('#5f9a3f','#2f6a2a',rough=.9,scale=3,bump=.8,fine=12); march('h1',lambda Q:np.minimum(ell(Q,(-.50,-.2,-.95),(1.0,.7,.62)),ell(Q,(.62,-.4,-1.0),(.95,.7,.60))),(-1.2,-1.1,-1.0),(1.2,.5,-.2),.03,m)
P['sunrise']=sunrise
def mountain():
    m=M('#8a8378','#4f4a46',rough=.95,scale=3,bump=1,bd=.05,fine=9); sn=M('#ffffff','#e2eef8',rough=.6,sss=.3,bump=.3); N=150; Vv=[]; hh=lambda x,y:max(0,1.50*(1-math.hypot((x-.08)/1.08,y/.80)))+max(0,1.0*(1-math.hypot((x+.58)/.55,(y+.1)/.6)))*.75
    V=[]
    for i in range(N+1):
        for j in range(N+1): x,y=(i/N-.5)*2.1,(j/N-.5)*1.7; b=min(1.7,hh(x,y)); r=noise.ridged_multi_fractal(Vector((x*1.5+4,y*1.5,1)),1,2,6,1,2); V.append((x,y,-.82+b*(.78+.20*r)))
    F=[(i*(N+1)+j,(i+1)*(N+1)+j,(i+1)*(N+1)+j+1,i*(N+1)+j+1) for i in range(N) for j in range(N)]; F=[f for f in F if max(V[k][2] for k in f)>-.80]; o=obj('mt',V,F,m,True); o.data.materials.append(sn)
    for p in o.data.polygons: c=p.center; p.material_index=1 if c.z+.12*noise.noise(Vector((c.x*6,c.y*6,0)))>.22 and p.normal.z>.28 else 0
P['mountain']=mountain
def wave():
    w=M('#1f8fc4','#0f5f98',rough=.08,coat=1,sss=.3,scale=2,bump=.25,fine=8); fm=M('#ffffff','#dff4fb',rough=.7,sss=.4,bump=.8,bd=.05,fine=12); N=70; prof=spline([(-1.05,0,-.42),(-.70,0,-.36),(-.34,0,-.02),(-.02,0,.44),(.34,0,.62),(.66,0,.46),(.76,0,.16),(.64,0,.0)],N); K=16; V=[(p[0],(k/K-.5)*1.1,p[2]*(1-.12*abs(k/K-.4))) for p in prof for k in range(K+1)]; o=obj('w',V,[(i*(K+1)+k,(i+1)*(K+1)+k,(i+1)*(K+1)+k+1,i*(K+1)+k+1) for i in range(N-1) for k in range(K)],w,True); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.12; so.offset=1; random.seed(2)
    box((2.1,1.1,.42),(0,0,-.66),w,bev=.05)
    for i in range(90): t=random.uniform(.62,1); p=prof[int(t*(N-1))]; sph(random.uniform(.035,.10)*(t*1.1),(p[0]+random.gauss(.02,.05),random.uniform(-.56,.5),p[2]+random.gauss(.03,.05)),fm)
    for i in range(50): sph(random.uniform(.03,.08),(random.uniform(.35,1.0),random.uniform(-.56,.4),-.42+random.uniform(0,.06)),fm)
P['wave']=wave
def wind():
    m=M('#dff6ff','#a8dcf4',rough=.3,coat=.5,bump=0,emit=.3)
    for z,x0,x1,r,d in ((.38,-.92,.42,.24,1),(.02,-.70,.66,.26,-1) if False else (.05,-1.0,.62,.0,1),(-.30,-.80,.36,.22,-1)):
        P_=[(x0,0,z),(x0+.4,0,z+.05),(x1-.25,0,z-.02),(x1,0,z)]; 
        if r: P_+=[(x1+r*math.sin(a),0,z+d*r*(1-math.cos(a))) for a in (.7,1.5,2.3,3.1,3.9,4.6)]
        sweep(P_,[.012,.05]+[.06]*(len(P_)-4)+[.045,.014],m,n=90,seg=20,up=(0,1,0))
P['wind']=wind
P['astronaut']=None; del P['astronaut']

def slice_(): e=grp(loaf()); e.rotation_euler=(math.radians(-6),0,0); e.scale=(1.18,)*3; e.location=(0,0,-.03)
P['slice']=slice_
def cheeseslice(): box((1.25,.06,1.25),(0,0,0),M('#ffc22e','#f5b01e',rough=.35,sss=.3,coat=.3),(0,math.radians(5),0),bev=.02)
P['cheeseslice']=cheeseslice
