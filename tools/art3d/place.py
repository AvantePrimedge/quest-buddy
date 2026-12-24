# Put any modelled object into a world. put(name, x,y,z, size, turn, colour). Each object is built once per colour,
# baked to one mesh and then copied, which keeps big scenes quick.
import props, props2, props3, props4, props5; from props import *; import props as _p
CACHE={}
def build(name,col,fn=None,upright=None):
    hold=bpy.data.objects.new('hold',None); free=[o for o in bpy.data.objects if o.parent is None and o is not hold]
    for o in free: o.parent=hold
    before=set(bpy.data.objects); T0=_p.T
    def T(k=1.0,**kw):
        kw.pop('contrast',None); return M(col,**kw)
    mods=(_p,props2,props3,props4,props5)
    for m in mods: m.T=T
    try: (fn or _p.P[name])()
    finally:
        for m in mods: m.T=T0
    new=[o for o in bpy.data.objects if o not in before and o is not hold]
    for o in free: o.parent=None
    bpy.data.objects.remove(hold)
    if upright is not None:
        for o in new:
            if o.parent is None: o.rotation_euler=upright
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); V=[];made=[]
    for o in new:
        if o.type in('MESH','FONT','CURVE'):
            me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); q=bpy.data.objects.new('b',me); bpy.context.collection.objects.link(q); made.append(q)
    for o in new: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for q in made: q.select_set(True)
    bpy.context.view_layer.objects.active=made[0]; bpy.ops.object.join(); return made[0]
def put(name,x,y,z,size,turn=0,col='#1f8f8a',fn=None,upright=None):
    k=(name,col,str(upright)); 
    if k in CACHE: root=CACHE[k].copy(); bpy.context.collection.objects.link(root)
    else: root=CACHE[k]=build(name,col,fn,upright)
    root.location=(x,y,z); root.scale=(size,)*3; root.rotation_euler=(0,0,math.radians(turn)); return root
