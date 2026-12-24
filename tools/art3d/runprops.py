import sys; sys.path.insert(0,'/tmp/b3d'); import props; from props import *
try: import props2, props3, props4, props5
except ModuleNotFoundError: pass
a=sys.argv[1:]; out,size,sp=a[0],int(a[1]),int(a[2]); mask='+' in a; names=[x for x in a[3:] if x!='+']
for k in names:
    for ms in ([False,True] if mask else [False]):
        s=reset(size,size,16 if ms else sp); props.MASK=ms; random.seed(1); s.render.film_transparent=True; s.render.image_settings.color_mode='RGBA'; s.cycles.transparent_max_bounces=24
        if ms: s.view_settings.view_transform='Raw'; s.view_settings.look='None'; s.cycles.use_denoising=False; s.cycles.use_adaptive_sampling=False
        lights(); props.P[k](); 
        if ms:
            for o in bpy.data.objects:
                if o.type=='LIGHT': o.hide_render=True
        c=cam((0,-10,2.0),(0,0,0),50); c.data.type='ORTHO'; c.data.ortho_scale=2.42; render(f"{out}/{k}{'m' if ms else ''}.png")
