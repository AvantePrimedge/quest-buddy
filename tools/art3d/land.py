# Shared parts for the land worlds: sky, haze, ground, grass. usage of a scene: scene.py W H samples out growth
import sys; sys.path.insert(0,'/tmp/b3d'); from common import *; import numpy as np
W,H,SP,OUT,GROW=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],int(sys.argv[5]); TALL=H>W; s=reset(W,H,SP); random.seed(3)
def sky(stops,cloud='#fff0dc',cover=.52,amount=.6,strength=.8,scale=2.2,stretch=7):
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; n,l=w.node_tree.nodes,w.node_tree.links; bg=n['Background']; tc=node(n,'ShaderNodeTexCoord'); sep=node(n,'ShaderNodeSeparateXYZ'); l.new(tc.outputs['Generated'],sep.inputs[0]); r=ramp(n,[(p,rgb(c)) for p,c in stops]); l.new(sep.outputs['Z'],r.inputs[0])
    mp=node(n,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.2,1.2,stretch); l.new(tc.outputs['Generated'],mp.inputs[0]); nz=node(n,'ShaderNodeTexNoise',Scale=scale,Detail=10,Roughness=.6); l.new(mp.outputs[0],nz.inputs['Vector']); cr=ramp(n,[(cover,(0,0,0)),(cover+.22,(amount,)*3)]); l.new(nz.outputs['Fac'],cr.inputs[0]); mx=node(n,'ShaderNodeMix',data_type='RGBA'); l.new(cr.outputs[0],mx.inputs[0]); l.new(r.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(*rgb(cloud),1); l.new(mx.outputs[2],bg.inputs[0]); bg.inputs[1].default_value=strength
HAZE=['#cfc4c4',30,900,.8,.8]
def haze(m,sh=None):
    n,l=m.node_tree.nodes,m.node_tree.links; sh=sh or n['Principled BSDF']; col,near,far,k,e_=HAZE; cd=node(n,'ShaderNodeCameraData'); mr=node(n,'ShaderNodeMapRange'); l.new(cd.outputs['View Distance'],mr.inputs[0]); mr.inputs[1].default_value=near; mr.inputs[2].default_value=far; mr.inputs[4].default_value=k; e=node(n,'ShaderNodeEmission',Strength=e_); e.inputs[0].default_value=(*rgb(col),1); ms=node(n,'ShaderNodeMixShader'); l.new(mr.outputs[0],ms.inputs[0]); l.new(sh.outputs[0],ms.inputs[1]); l.new(e.outputs[0],ms.inputs[2]); l.new(ms.outputs[0],n['Material Output'].inputs['Surface']); return m
def slopemat(flatc,steepc,topc=None,topz=0,topw=20,scale=.05,fine=2.5,bump=.8,bd=.6,rgh=.95,cut=(.55,.8),flat2=None): # grass on the flat, rock on the steep, snow up high
    m,n,l,b=mat('slope'); g=node(n,'ShaderNodeNewGeometry'); tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=scale,Detail=13,Roughness=.68); l.new(tc.outputs['Object'],nz.inputs['Vector']); sp=node(n,'ShaderNodeSeparateXYZ'); l.new(g.outputs['Normal'],sp.inputs[0]); ad=node(n,'ShaderNodeMath',operation='MULTIPLY_ADD'); l.new(nz.outputs['Fac'],ad.inputs[0]); ad.inputs[1].default_value=.4; ad.inputs[2].default_value=-.2; a2=node(n,'ShaderNodeMath',operation='ADD'); l.new(ad.outputs[0],a2.inputs[0]); l.new(sp.outputs['Z'],a2.inputs[1]); st=ramp(n,[(cut[0],(0,0,0)),(cut[1],(1,1,1))]); l.new(a2.outputs[0],st.inputs[0])
    def two(a,b_): r=ramp(n,[(.32,rgb(a)),(.68,rgb(b_))]); l.new(nz.outputs['Fac'],r.inputs[0]); return r.outputs[0]
    mx=node(n,'ShaderNodeMix',data_type='RGBA'); l.new(st.outputs[0],mx.inputs[0]); l.new(two(*steepc),mx.inputs[6]); l.new(two(*flatc),mx.inputs[7]); col=mx.outputs[2]
    if topc:
        ps=node(n,'ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'],ps.inputs[0]); q=node(n,'ShaderNodeMath',operation='MULTIPLY_ADD'); l.new(nz.outputs['Fac'],q.inputs[0]); q.inputs[1].default_value=topw*3; l.new(ps.outputs['Z'],q.inputs[2]); mr=node(n,'ShaderNodeMapRange'); l.new(q.outputs[0],mr.inputs[0]); mr.inputs[1].default_value=topz+topw*1.5; mr.inputs[2].default_value=topz+topw*2.1; mu=node(n,'ShaderNodeMath',operation='MULTIPLY'); r2=ramp(n,[(cut[0]-.22,(0,0,0)),(cut[0]-.02,(1,1,1))]); l.new(a2.outputs[0],r2.inputs[0]); l.new(mr.outputs[0],mu.inputs[0]); l.new(r2.outputs[0],mu.inputs[1]); m2=node(n,'ShaderNodeMix',data_type='RGBA'); l.new(mu.outputs[0],m2.inputs[0]); l.new(col,m2.inputs[6]); m2.inputs[7].default_value=(*rgb(topc),1); col=m2.outputs[2]
    l.new(col,b.inputs['Base Color']); b.inputs['Roughness'].default_value=rgh; f=node(n,'ShaderNodeTexNoise',Scale=fine,Detail=9,Roughness=.7); l.new(tc.outputs['Object'],f.inputs['Vector']); bp=node(n,'ShaderNodeBump',Strength=bump,Distance=bd); l.new(f.outputs['Fac'],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal']); return haze(m)
def ground(f,m,N=320,y0=-6,far=900,pw=2.6,span0=30,k=1.3,name='ground'):
    ys=[y0+(i/N)**pw*far for i in range(N+1)]; V=[]; F=[]
    for y in ys:
        sp=span0+(y-y0)*k
        for j in range(N+1): x=(j/N-.5)*2*sp; V.append((x,y,f(x,y)))
    F=[(i*(N+1)+j,i*(N+1)+j+1,(i+1)*(N+1)+j+1,(i+1)*(N+1)+j) for i in range(N) for j in range(N)]; return obj(name,V,F,m,True)
def grass(f,m,n,xr,yr,h=.22,keep=lambda x,y:True,w=.012,seed=2,lean=.5): # many blades in one mesh
    random.seed(seed); V=[];F=[]
    for _ in range(n):
        x=random.uniform(*xr); y=yr[0]+(yr[1]-yr[0])*random.random()**1.7
        if not keep(x,y): continue
        z=f(x,y); L=h*random.uniform(.5,1.4)*(.7+.6*noise.noise(Vector((x*.4,y*.4,3)))); a=random.uniform(0,math.tau); c,q=math.cos(a),math.sin(a); d=random.uniform(.1,lean)*L; e=random.uniform(0,math.tau); dx,dy=math.cos(e)*d,math.sin(e)*d; W_=w*(1+max(0,y-4)*.10); i=len(V); V+=[(x-c*W_,y-q*W_,z-.02),(x+c*W_,y+q*W_,z-.02),(x+dx*.35+c*W_*.7,y+dy*.35+q*W_*.7,z+L*.6),(x+dx*.35-c*W_*.7,y+dy*.35-q*W_*.7,z+L*.6),(x+dx,y+dy,z+L)]; F+=[(i,i+1,i+2,i+3),(i+3,i+2,i+4)]
    return obj('grass',V,F,m,True)
def plain(c1,c2,scale=3,rgh=.8,sss=0,bump=0): m,n,l,b=mat('p'); tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=scale,Detail=6); l.new(tc.outputs['Object'],nz.inputs['Vector']); r=ramp(n,[(.35,rgb(c1)),(.65,rgb(c2))]); l.new(nz.outputs['Fac'],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rgh; b.inputs['Subsurface Weight'].default_value=sss; return haze(m)
import props, props2, props3; from place import put
def view(z=.72,look=1.75,lens=30): cam((0,-3.45,z),(0,20,look*(1.0 if not TALL else 1.55)),lens if not TALL else 34)
