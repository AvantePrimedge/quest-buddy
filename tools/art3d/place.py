# Put any modelled object into a world. put(name, x,y,z, size, turn, colour)
import props, props2, props3; from props import *; import props as _p
def put(name,x,y,z,size,turn=0,col='#1f8f8a',fn=None,upright=None):
    hold=bpy.data.objects.new('hold',None); free=[o for o in bpy.data.objects if o.parent is None and o is not hold]
    for o in free: o.parent=hold
    before=set(bpy.data.objects); T0=_p.T
    def T(k=1.0,**kw):
        kw.pop('contrast',None); return M(col,**kw)
    for m in (_p,props2,props3): m.T=T
    try: (fn or _p.P[name])()
    finally:
        for m in (_p,props2,props3): m.T=T0
    before.discard(None); new=[o for o in bpy.data.objects if o not in before]; root=bpy.data.objects.new('put',None); bpy.context.collection.objects.link(root)
    for o in free: o.parent=None
    bpy.data.objects.remove(hold)
    tops=[o for o in new if o.parent is None]
    if upright is not None:
        for o in tops: o.rotation_euler=upright
    for o in tops: o.parent=root
    root.location=(x,y,z); root.scale=(size,)*3; root.rotation_euler=(0,0,math.radians(turn)); bpy.context.view_layer.update(); return root
