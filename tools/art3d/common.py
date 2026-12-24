import bpy, math, random, mathutils
from mathutils import Vector, noise
def reset(w,h,samples=48,engine='CYCLES'):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=samples; c.use_denoising=True; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.max_bounces=6; c.volume_bounces=0; s.render.resolution_x=w; s.render.resolution_y=h; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.render.image_settings.file_format='PNG'; s.render.threads_mode='AUTO'; return s
def mat(name): m=bpy.data.materials.new(name); m.use_nodes=True; return m,m.node_tree.nodes,m.node_tree.links,m.node_tree.nodes['Principled BSDF']
def node(n,t,**k):
    x=n.new(t)
    for a,b in k.items():
        if a in x.inputs: x.inputs[a].default_value=b
        else: setattr(x,a,b)
    return x
def ramp(n,stops,interp='LINEAR'):
    r=n.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; r.color_ramp.interpolation=interp
    while len(e)<len(stops): e.new(.5)
    for x,(p,c) in zip(e,stops): x.position=p; x.color=(*c,1) if len(c)==3 else c
    return r
def rgb(h): h=h.lstrip('#'); return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in (0,2,4))
def obj(name,verts,faces,m=None,smooth=False):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if m: me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return o
def cam(loc,look,lens=35,shift_y=0,dof=None,f=4):
    c=bpy.data.cameras.new('c'); c.lens=lens; c.shift_y=shift_y; c.clip_end=5000; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.camera=o
    if dof: c.dof.use_dof=True; c.dof.focus_distance=dof; c.dof.aperture_fstop=f
    return o
def sun(rot,strength,col,angle=.01):
    l=bpy.data.lights.new('sun','SUN'); l.energy=strength; l.color=col; l.angle=angle; o=bpy.data.objects.new('sun',l); o.rotation_euler=rot; bpy.context.collection.objects.link(o); return o
def area(loc,look,size,power,col):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.color=col; l.size=size; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o); return o
def render(path): bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
