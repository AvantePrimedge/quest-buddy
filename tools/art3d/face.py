import sys; sys.path.insert(0,'/tmp/b3d'); from common import *; import numpy as np, mh
BS=1
def headmesh(mix):
    V,F,G=mh.build(mix); J=lambda k:V[G['joint-'+k]].mean(0); cut=J('neck')[1]-.25
    keep=[f for g,f in F if g=='body' and all(V[i][1]>cut and abs(V[i][0])<1.35 for i in f)]
    w=lambda names:(lambda a:a/a.max())(sum((lambda t:np.bincount(t[0],np.linalg.norm(t[1],axis=1),len(V)))(mh.target(x)) for x in names))
    lip=w(['mouth/mouth-lowerlip-volume-incr','mouth/mouth-upperlip-volume-incr']); return V,F,G,J,keep,lip
def eyeball(c,r,look,iris,parent=None):
    m,n,l,b=mat('eye'); tc=node(n,'ShaderNodeTexCoord'); sp=node(n,'ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'],sp.inputs[0])
    ln=node(n,'ShaderNodeVectorMath',operation='LENGTH'); cb=node(n,'ShaderNodeCombineXYZ'); l.new(sp.outputs[0],cb.inputs[0]); l.new(sp.outputs[2],cb.inputs[1]); l.new(cb.outputs[0],ln.inputs[0])
    nz=node(n,'ShaderNodeTexNoise',Scale=14/r*.1,Detail=3)
    r1=ramp(n,[(0,(.004,.003,.003)),(.165,(.004,.003,.003)),(.2,tuple(x*.6 for x in iris)),(.33,tuple(min(1,x*1.7) for x in iris)),(.40,tuple(x*.25 for x in iris)),(.445,(.72,.70,.68)),(1,(.68,.6,.58))]); dv=node(n,'ShaderNodeMath',operation='DIVIDE'); l.new(ln.outputs['Value'],dv.inputs[0]); dv.inputs[1].default_value=r; l.new(dv.outputs[0],r1.inputs[0]); l.new(r1.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.08; b.inputs['Coat Weight'].default_value=1; b.inputs['Coat Roughness'].default_value=.02
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=48,radius=r,location=c); o=bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(m); o.rotation_euler=(Vector(look)).to_track_quat('-Y','Z').to_euler(); return o
def skin(tone,name='skin'):
    m,n,l,b=mat(name); a=node(n,'ShaderNodeAttribute',attribute_name='tint'); sp=node(n,'ShaderNodeSeparateColor'); l.new(a.outputs['Color'],sp.inputs[0])
    tc=node(n,'ShaderNodeTexCoord'); nz=node(n,'ShaderNodeTexNoise',Scale=3.2,Detail=8,Roughness=.7); l.new(tc.outputs['Object'],nz.inputs['Vector']); c0=ramp(n,[(.3,tuple(x*.86 for x in tone)),(.7,tuple(min(1,x*1.08) for x in tone))]); l.new(nz.outputs['Fac'],c0.inputs[0])
    def mixin(prev,fac,col):
        mx=node(n,'ShaderNodeMix',data_type='RGBA'); l.new(fac,mx.inputs[0]); l.new(prev,mx.inputs[6]); mx.inputs[7].default_value=(*col,1); return mx.outputs[2]
    c=mixin(c0.outputs[0],sp.outputs[0],(tone[0]*.8,tone[1]*.42,tone[2]*.42)); c=mixin(c,sp.outputs[1],(tone[0]*1.0,tone[1]*.66,tone[2]*.6)); l.new(c,b.inputs['Base Color'])
    b.inputs['Subsurface Weight'].default_value=1; b.inputs['Subsurface Radius'].default_value=(.12,.045,.025); b.inputs['Subsurface Scale'].default_value=.55*BS; b.inputs['Roughness'].default_value=.48; b.inputs['Specular IOR Level'].default_value=.35
    fn=node(n,'ShaderNodeTexVoronoi',Scale=38); l.new(tc.outputs['Object'],fn.inputs['Vector']); bp=node(n,'ShaderNodeBump',Strength=.05,Distance=.01*BS); l.new(fn.outputs['Distance'],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal']); return m
def hairmat(col,name='hair'):
    m,n,l,b=mat(name); h=node(n,'ShaderNodeBsdfHairPrincipled',Roughness=.42); h.parametrization='COLOR'; h.inputs['Color'].default_value=(*col,1); h.inputs['Radial Roughness'].default_value=.35; h.inputs['Random Roughness'].default_value=.2; l.new(h.outputs[0],n['Material Output'].inputs['Surface']); return m
def strands(name,paths,m,rad,taper=.35):
    c=bpy.data.hair_curves.new(name); c.add_curves([len(p) for p in paths]); P=np.concatenate([np.asarray(p,float) for p in paths]); c.points.foreach_set('position',P.ravel()) if False else c.attributes['position'].data.foreach_set('vector',P.ravel())
    R=np.concatenate([rad*np.linspace(1,taper,len(p)) for p in paths]); a=c.attributes.get('radius') or c.attributes.new('radius','FLOAT','POINT'); a.data.foreach_set('value',R); c.materials.append(m); o=bpy.data.objects.new(name,c); bpy.context.collection.objects.link(o); return o
def toB(v): v=np.asarray(v); return np.stack([v[...,0],-v[...,2],v[...,1]],-1)  # MakeHuman is y-up facing +z
def face(mix,tone,iris,haircol,look=(0,-1,0)):
    V,F,G,J,keep,lip=headmesh(mix); B=toB(V); ids=sorted({i for f in keep for i in f}); ix={v:k for k,v in enumerate(ids)}; o=obj('head',[tuple(B[i]) for i in ids],[[ix[i] for i in f] for f in keep],skin(tone),True)
    el,er=V[G['helper-l-eye']],V[G['helper-r-eye']]; cl,cr=el.mean(0),er.mean(0); mouth=J('mouth'); at=o.data.color_attributes.new('tint','FLOAT_COLOR','POINT'); mid=(cl+cr)/2
    for k,i in enumerate(ids):
        p=V[i]; ch=max(math.exp(-((abs(p[0])-abs(cl[0])*1.25)**2+(p[1]-(mid[1]*.55+mouth[1]*.45))**2)/.10),.8*math.exp(-((p[0])**2+(p[1]-(mid[1]*.5+mouth[1]*.5))**2)/.018)) if p[2]>mid[2]-.6 else 0
        at.data[k].color=(min(1,max(0,(lip[i]-.32)*2.0)),ch*.38,0,1)
    s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=2
    r=(el[:,1].max()-el[:,1].min())/2; eyeball(toB(cl),r*1.0,look,iris); eyeball(toB(cr),r*1.0,look,iris)
    return dict(V=V,B=B,G=G,J=J,F=F,head=o,eyes=(toB(cl),toB(cr)),r=r,ids=ids)
MIX=lambda eth,smile=.5,extra={}:{**{f'macrodetails/{e}-female-child':k*.86 for e,k in eth.items()},**{f'macrodetails/{e}-female-young':k*.14 for e,k in eth.items()},'macrodetails/universal-female-child-averagemuscle-averageweight':1.0,
  **{'expression/units/caucasian/mouth-corner-puller':smile,'mouth/mouth-angles-up':smile*.3},**extra}
if __name__=='__main__':
    s=reset(700,700,40); w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.4,.5,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
    f=face(MIX({'caucasian':.6,'african':.2,'asian':.2}),rgb('#c98f68'),rgb('#5a3216'),None); c=(f['eyes'][0]+f['eyes'][1])/2; print('eyes',c,f['r'],'neck',f['J']('neck'),'head',f['J']('head'),f['J']('head-2'))
    area(c+np.array([-6,-7,5]),c,4,900,(1,.9,.78)); area(c+np.array([7,-3,3]),c,5,250,(.7,.82,1)); cam(tuple(c+np.array([2.2,-9,.5])),tuple(c+np.array([0,.6,.1])),85); render('/tmp/b3d/face0.png')
