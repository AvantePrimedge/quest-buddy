# finished sprites to small webp files for the app
import sys,glob,os; from PIL import Image,ImageFilter; import numpy as np
def glass(im): # smooth the grain in the see-through helmet only
    a=np.asarray(im).astype(np.float32); al=a[...,3:]/255; h=int(len(a)*.34); p=Image.fromarray(np.dstack([a[...,:3]*al,a[...,3:]]).clip(0,255).astype(np.uint8)); b=np.asarray(p.filter(ImageFilter.GaussianBlur(2.2))).astype(np.float32); solid=np.asarray(Image.fromarray((a[...,3]>235).astype(np.uint8)*255).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(13)))>0; m=(~solid)&(a[...,3]>0); m[h:]=False; out=a.copy(); ba=np.maximum(b[...,3:],.5); un=np.dstack([b[...,:3]*255/ba,b[...,3:]]).clip(0,255); out[m]=un[m]; return Image.fromarray(out.astype(np.uint8))
D='/home/user/quest-buddy/art/'; os.makedirs(D+'girls',exist_ok=True); os.makedirs(D+'pics',exist_ok=True); n=0
for f in sorted(glob.glob('spr/*.png')):
    k=os.path.basename(f)[:-4]; o=D+'girls/'+k+'.webp'
    if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(f): continue
    if k.endswith('m') and not os.path.exists(f): continue
    im=Image.open(f); W,H=im.size
    if not k.endswith('m') and '-day-' not in k: im=glass(im)
    if 'blink' in k: im=im.crop((round(W*.30),round(H*.04),round(W*.70),round(H*.32)))
    if k.endswith('m'): im.convert('RGB').save(o,quality=60,method=4)
    else: im.save(o,quality=84,method=4,alpha_quality=90)
    n+=1
print(n, sum(os.path.getsize(x) for x in glob.glob(D+'girls/*'))//1024,'KB')
