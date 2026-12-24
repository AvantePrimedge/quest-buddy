import sys; sys.path.insert(0,'/tmp/b3d'); from common import *
W,H,SP=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]); s=reset(W,H,SP); random.seed(8); GROW=int(sys.argv[6]) if len(sys.argv)>6 else 0; tall=H>W
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; n,l=w.node_tree.nodes,w.node_tree.links; bg=n['Background']; tc=node(n,'ShaderNodeTexCoord')
def star(scale,th,gain):
    v=node(n,'ShaderNodeTexVoronoi',Scale=scale); l.new(tc.outputs['Generated'],v.inputs['Vector']); r=ramp(n,[(0,(1,1,1)),(th,(0,0,0))]); l.new(v.outputs['Distance'],r.inputs[0])
    sp=node(n,'ShaderNodeSeparateColor'); l.new(v.outputs['Color'],sp.inputs[0]); pw=node(n,'ShaderNodeMath',operation='POWER'); l.new(sp.outputs[0],pw.inputs[0]); pw.inputs[1].default_value=5; m=node(n,'ShaderNodeMath',operation='MULTIPLY'); l.new(r.outputs[0],m.inputs[0]); l.new(pw.outputs[0],m.inputs[1]); g=node(n,'ShaderNodeMath',operation='MULTIPLY'); l.new(m.outputs[0],g.inputs[0]); g.inputs[1].default_value=gain; return g.outputs[0]
a=node(n,'ShaderNodeMath',operation='ADD'); l.new(star(150,.075,16),a.inputs[0]); l.new(star(52,.035,50),a.inputs[1])
# a band of milky way with dust lanes
mp=node(n,'ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(.0,math.radians(-38),0); l.new(tc.outputs['Generated'],mp.inputs[0]); sx=node(n,'ShaderNodeSeparateXYZ'); l.new(mp.outputs[0],sx.inputs[0])
sub=node(n,'ShaderNodeMath',operation='SUBTRACT'); l.new(sx.outputs['Z'],sub.inputs[0]); sub.inputs[1].default_value=.33; ab=node(n,'ShaderNodeMath',operation='ABSOLUTE'); l.new(sub.outputs[0],ab.inputs[0]); band=ramp(n,[(0,(1,1,1)),(.34,(0,0,0))],'EASE'); l.new(ab.outputs[0],band.inputs[0])
nz=node(n,'ShaderNodeTexNoise',Scale=3.2,Detail=12,Roughness=.64); nz.inputs['Distortion'].default_value=.9; l.new(mp.outputs[0],nz.inputs['Vector']); nc=ramp(n,[(.38,(0,0,0)),(.55,rgb('#2c1f55')),(.66,rgb('#8a4a86')),(.8,rgb('#ffcfae'))]); l.new(nz.outputs['Fac'],nc.inputs[0])
mu=node(n,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); mu.inputs[0].default_value=1; l.new(band.outputs[0],mu.inputs[6]); l.new(nc.outputs[0],mu.inputs[7])
ad=node(n,'ShaderNodeMix',data_type='RGBA',blend_type='ADD'); ad.inputs[0].default_value=1; ad.clamp_result=False; l.new(mu.outputs[2],ad.inputs[6]); l.new(a.outputs[0],ad.inputs[7]); base=node(n,'ShaderNodeMix',data_type='RGBA',blend_type='ADD'); base.inputs[0].default_value=1; l.new(ad.outputs[2],base.inputs[6]); base.inputs[7].default_value=(.0012,.0018,.005,1); l.new(base.outputs[2],bg.inputs[0]); bg.inputs[1].default_value=.9
sun((math.radians(64),0,math.radians(-70)),5.5,(1,.95,.88),.004)
def sphere(loc,r,m,seg=128): bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,radius=r,location=loc); o=bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
# ringed giant: banded cloud tops
m,n,l,b=mat('giant'); tc=node(n,'ShaderNodeTexCoord'); mp=node(n,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.35,.35,5.2); l.new(tc.outputs['Object'],mp.inputs[0]); sc=node(n,'ShaderNodeVectorMath',operation='SCALE'); l.new(mp.outputs[0],sc.inputs[0]); sc.inputs['Scale'].default_value=1/100
sw=node(n,'ShaderNodeTexNoise',Scale=6,Detail=6); l.new(sc.outputs[0],sw.inputs['Vector']); nz=node(n,'ShaderNodeTexNoise',Scale=2.1,Detail=8,Roughness=.55); nz.inputs['Distortion'].default_value=.35; l.new(sc.outputs[0],nz.inputs['Vector']); r=ramp(n,[(.3,rgb('#8a5a3a')),(.42,rgb('#d9a56e')),(.5,rgb('#f3dfb8')),(.58,rgb('#c98650')),(.7,rgb('#f6e6c8'))]); l.new(nz.outputs['Fac'],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.9; b.inputs['Specular IOR Level'].default_value=.05
P=Vector((150,560,250) if not tall else (62,560,270)); g=sphere(P,105,m); g.rotation_euler=(math.radians(7),math.radians(24),0)
def atmo(loc,r,col,k):
    m,n,l,b=mat('atmo'); lw=node(n,'ShaderNodeLayerWeight',Blend=.5); rr=ramp(n,[(.0,(0,0,0)),(.35,(.0,.0,.0)),(.75,(1,1,1)),(.97,(0,0,0))]); l.new(lw.outputs['Facing'],rr.inputs[0]); 
    # only lit side glows
    ge=node(n,'ShaderNodeNewGeometry'); d=node(n,'ShaderNodeVectorMath',operation='DOT_PRODUCT'); l.new(ge.outputs['Normal'],d.inputs[0]); d.inputs[1].default_value=SUN; cl=node(n,'ShaderNodeMapRange'); l.new(d.outputs['Value'],cl.inputs[0]); cl.inputs[1].default_value=-.15; cl.inputs[2].default_value=.7
    mm=node(n,'ShaderNodeMath',operation='MULTIPLY'); l.new(rr.outputs[0],mm.inputs[0]); l.new(cl.outputs[0],mm.inputs[1]); e=node(n,'ShaderNodeEmission',Strength=k); e.inputs[0].default_value=(*rgb(col),1); t=node(n,'ShaderNodeBsdfTransparent'); ms=node(n,'ShaderNodeMixShader'); l.new(mm.outputs[0],ms.inputs[0]); l.new(t.outputs[0],ms.inputs[1]); l.new(e.outputs[0],ms.inputs[2]); l.new(ms.outputs[0],n['Material Output'].inputs['Surface']); sphere(loc,r,m)
SUN=tuple(mathutils.Euler((math.radians(64),0,math.radians(-70))).to_matrix()@Vector((0,0,1)))
atmo(P,107.5,'#ffd9a0',.9)
# rings
m,n,l,b=mat('ring'); tc=node(n,'ShaderNodeTexCoord'); ln=node(n,'ShaderNodeVectorMath',operation='LENGTH'); l.new(tc.outputs['Object'],ln.inputs[0]); nz=node(n,'ShaderNodeTexNoise',noise_dimensions='1D',Scale=.16,Detail=9,Roughness=.75); l.new(ln.outputs['Value'],nz.inputs['W']); al=ramp(n,[(.36,(.02,.02,.02)),(.5,(.55,.55,.55)),(.64,(.95,.95,.95))]); l.new(nz.outputs['Fac'],al.inputs[0]); cr=ramp(n,[(.3,rgb('#8d7257')),(.7,rgb('#f0dcb8'))]); l.new(nz.outputs['Fac'],cr.inputs[0]); l.new(cr.outputs[0],b.inputs['Base Color']); l.new(al.outputs[0],b.inputs['Alpha']); b.inputs['Roughness'].default_value=1
S=256; V=[];F=[]
for i in range(S):
    a=i/S*math.tau
    for r0 in (132,222): V.append((math.cos(a)*r0,math.sin(a)*r0,0))
F=[(2*i,2*((i+1)%S),2*((i+1)%S)+1,2*i+1) for i in range(S)]; ri=obj('ring',V,F,m); ri.location=P; ri.rotation_euler=(math.radians(7),math.radians(24),0)
# a blue world and a small moon
m,n,l,b=mat('blue'); tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=.055,Detail=12,Roughness=.6); l.new(tc.outputs['Object'],nz.inputs['Vector']); r=ramp(n,[(.47,rgb('#0d3f7a')),(.5,rgb('#2f86a8')),(.515,rgb('#7a8a4a')),(.6,rgb('#a58a5a'))]); l.new(nz.outputs['Fac'],r.inputs[0]); cn=node(n,'ShaderNodeTexNoise',Scale=.075,Detail=12,Roughness=.68); cn.inputs['Distortion'].default_value=1.4; l.new(tc.outputs['Object'],cn.inputs['Vector']); ca=ramp(n,[(.5,(0,0,0)),(.62,(1,1,1))]); l.new(cn.outputs['Fac'],ca.inputs[0]); mx=node(n,'ShaderNodeMix',data_type='RGBA'); l.new(ca.outputs[0],mx.inputs[0]); l.new(r.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(.9,.93,.97,1); l.new(mx.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.6
Q=Vector((-215,600,240) if not tall else (-95,600,190)); sphere(Q,36,m); atmo(Q,37.6,'#7ec8ff',1.6)
m,n,l,b=mat('moon'); tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=.25,Detail=12,Roughness=.7); l.new(tc.outputs['Object'],nz.inputs['Vector']); r=ramp(n,[(.35,rgb('#6b6660')),(.65,rgb('#cfc8bd'))]); l.new(nz.outputs['Fac'],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color']); bp=node(n,'ShaderNodeBump',Strength=1,Distance=2); l.new(nz.outputs['Fac'],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal']); b.inputs['Roughness'].default_value=1; sphere((-70,600,330),9,m,64)
# ground: a dusty moon with craters and boulders
m,n,l,b=mat('regolith'); tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=.35,Detail=12,Roughness=.62); l.new(tc.outputs['Object'],nz.inputs['Vector']); r=ramp(n,[(.3,rgb('#5d5563')),(.7,rgb('#a89aa0'))]); l.new(nz.outputs['Fac'],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color']); fn=node(n,'ShaderNodeTexNoise',Scale=14,Detail=9,Roughness=.7); l.new(tc.outputs['Object'],fn.inputs['Vector']); bp=node(n,'ShaderNodeBump',Strength=.75,Distance=.09); l.new(fn.outputs['Fac'],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal']); b.inputs['Roughness'].default_value=1
cr=[(random.uniform(-60,60),random.uniform(9,160),random.uniform(1.2,4)) for _ in range(38)]+[(random.uniform(-14,14),random.uniform(5,26),random.uniform(.3,.9)) for _ in range(40)]+[(-9,30,7),(20,62,14)]
def gz(x,y):
    z=noise.fractal(Vector((x*.06,y*.06,3)),1,2,6)*.7*min(1,y/12+.15)
    for cx,cy,rr in cr:
        d=math.hypot(x-cx,y-cy)/rr
        if d<1.6: z+= rr*(.16*(d*d-1) if d<1 else 0)+rr*.1*math.exp(-((d-1)/.22)**2)
    far=max(0,(y-150)/160); return z+ (noise.ridged_multi_fractal(Vector((x*.011,y*.008,5)),1,2,6,1,2)*26*min(1,far) if far else 0)
N=420;V=[];F=[]
for i in range(N+1):
    y=-6+(i/N)**2.3*400; span=22+(y+6)*1.2
    for j in range(N+1): x=(j/N-.5)*2*span; V.append((x,y,gz(x,y)))
for i in range(N):
    for j in range(N): a=i*(N+1)+j; F.append((a,a+1,a+N+2,a+N+1))
obj('g',V,F,m,True)
def rock(x,y,r):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5,radius=1); o=bpy.context.object; k=random.random()*50; f=Vector((random.uniform(.8,1.4),random.uniform(.8,1.2),random.uniform(.55,.9)))
    for v in o.data.vertices: p=v.co.copy(); q=1+.55*noise.noise(p*.9+Vector((k,0,0)))+.16*noise.fractal(p*2.6+Vector((0,k,0)),1,2,5); v.co=Vector((p.x*f.x,p.y*f.y,p.z*f.z))*q*r
    o.location=(x,y,gz(x,y)+r*.15); bpy.ops.object.shade_smooth(); o.data.materials.append(m)
for x,y,r in [(-7.2,10,1.7),(-9.5,13,2.6),(8.4,11,2.0),(6.2,8.5,.8),(11,17,3.1),(-4.6,8.2,.45)]: rock(x,y,r)
for i in range(60): rock(random.choice([-1,1])*random.uniform(2.6,16),random.uniform(4,32),random.uniform(.05,.3))
area((0,-8,9),(0,12,2),10,260,rgb('#8ea6ff'))

import place; from place import put, M as PM, sph, cyl, tor, box
def ground_put(name,x,y,size,turn=0,col='#1f8f8a',up=1.0,**k): return put(name,x,y,gz(x,y)+up*size,size,turn,col,**k)
if GROW>=1:
    sphere((-95,610,150),20,place.props2.noisemat([(.30,'#5a2413'),(.45,'#a8481f'),(.6,'#d87a3f'),(.75,'#f0b27a')],.07,13,.66,.5,(1,1,1.5),.8,.8)); ground_put('rocket',-5.4,11.5,1.9,0,'#e2694a',.93,upright=(0,0,0)); ground_put('flag',4.0,7.4,.62,-10,'#1f8f8a',.95)
if GROW>=2:
    glow=PM('#ffd98a',emit=6,bump=0); w=PM('#e4e6ea','#b9bdc6',rough=.35,bump=.1); tr=PM('#1f8f8a',rough=.4,coat=.4)
    for x,y,r in ((8.6,17,2.3),(12.6,19,1.7),(5.6,20,1.4)):
        z=gz(x,y); sph(r,(x,y,z),w,(1,1,.86)); tor(r*.995,.09*r/2,(x,y,z+.10),tr); 
        for a in (-2.2,-1.75,-1.3): sph(r*.14,(x+math.cos(a)*r*.90,y+math.sin(a)*r*.90,z+r*.40),glow,(1,1,.9))
        cyl(.03,1.6,(x+.3*r,y,z+r*1.0),w,bev=0)
    ground_put('rover',-2.9,7.8,.62,20,'#e0a92e',.77); ground_put('telescope',-6.9,8.6,.75,30,'#6a63d6',.98); sphere((-20,640,290),13,place.props2.noisemat([(.3,'#2f6f9a'),(.5,'#7fc0d8'),(.7,'#d8f0f4')],.09,10,.6,.8,(1,1,2),.1))
MODE=sys.argv[5] if len(sys.argv)>5 else 'bg'; scene_objs=list(bpy.data.objects)
if MODE!='bg':
    import person as pp; gs=pp.girls('space',oarms=dict(l=((.5,-.3,-.75),(.75,-.35,.7),0),r=((.35,.05,-1),(.1,-.35,-1),0)),z=gz); area((-3,-4,3.5),(0,0,1),2.5,110,(.85,.9,1))
cam((0,-3.45,1.15),(0,20,2.7),28) if not tall else cam((0,-3.45,1.15),(0,20,5.2),25)
if MODE!='seq': render(sys.argv[4]); sys.exit()
s.render.film_transparent=True; s.render.use_persistent_data=True; s.render.image_settings.color_mode='RGBA'
for o in scene_objs:
    if o.type=='MESH':
        if o.name in('sand','g'): o.is_shadow_catcher=True
        else: o.visible_camera=False
s.render.use_border=True; s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y=.22,.92,.08,.72
s.render.resolution_percentage=75; s.cycles.samples=16; N=12; base=[(tuple(f['pivot'].rotation_euler),r.location.z) for r,f in gs]; hands=[o for o in bpy.data.objects if o.get('wave')=='l' and o.parent==gs[1][0]]
for k in range(N):
    a=k/N*math.tau
    for i,((r,f),(q,z)) in enumerate(zip(gs,base)): f['pivot'].rotation_euler=(q[0]+.03*math.sin(a+i),q[1]+.035*math.sin(a+i*2),q[2]+.14*math.sin(a+i*1.3)); r.rotation_euler[1]=.008*math.sin(a+i*2)
    for h in hands: h.rotation_euler=(0,.32*math.sin(2*a),0)
    render(sys.argv[4]+f'{k:02d}.png')
