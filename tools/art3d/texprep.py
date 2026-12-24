# repaint the free clothes: plain fabric in neutral grey plus a mask of what takes her colour
from PIL import Image; import numpy as np
A='/tmp/mhp/deb/usr/share/makehuman/data/clothes/'
def lum(a): return a@np.array([.3,.59,.11])
a=np.asarray(Image.open(A+'male_casualsuit02/male_casualsuit02_diffuse.png').convert('RGB')).astype(np.float32); s=2048/900
cy,cx,r=int(152*s),int(503*s),int(60*s); src=(int(200*s),int(152*s)); yy,xx=np.mgrid[-r:r,-r:r]; m=np.clip((r-np.hypot(yy,xx))/12,0,1)[...,None]; a[cy-r:cy+r,cx-r:cx+r]=a[cy-r:cy+r,cx-r:cx+r]*(1-m)+a[src[0]-r:src[0]+r,src[1]-r:src[1]+r]*m
Y,X=np.mgrid[0:2048,0:2048]/s; top=(Y<368)|(X>705)|((X>661)&(Y>548))
L=lum(a); orange=(a[...,0]>a[...,2]*1.1)&top; band=(L<62)&top; out=a.copy(); g=np.clip(L/84,.6,1.25)*150; g[orange]=226; g[band]=118
out[top]=g[top][:,None]; Image.fromarray(out.clip(0,255).astype('uint8')).save('out/top_y.png'); Image.fromarray((top&~orange).astype('uint8')*255).save('out/mask_y.png')
a=np.asarray(Image.open(A+'male_casualsuit05/male_casualsuit05_diffuse.png').convert('RGB')).astype(np.float32); L=lum(a)
jeans=(Y>500)&(X<535); shirt=((X<150)&(Y<200))|((X<185)&(Y>152)&(Y<200))|((X>520)&(X<622)&(Y<275))|((X>752)&(Y>228)&(Y<500))|((X>548)&(X<720)&(Y>500)&(Y<566)); shirt&=~jeans
jk=~jeans&~shirt; out=a.copy(); g=np.where(L<20,140,np.clip(L/78,.5,1.3)*150); out[jk]=g[jk][:,None]; out[shirt]=np.array([222,218,208]); Image.fromarray(out.clip(0,255).astype('uint8')).save('out/top_o.png'); Image.fromarray(jk.astype('uint8')*255).save('out/mask_o.png')
