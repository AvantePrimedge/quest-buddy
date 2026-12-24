# paints an ash plume: soft puffs, lit from the left, glowing underneath
import numpy as np; from PIL import Image, ImageFilter
W,H=900,1000; rng=np.random.default_rng(4); c=np.zeros((H,W,3),np.float32); al=np.zeros((H,W),np.float32); yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def nz(s,seed): r=np.random.default_rng(seed); o=np.zeros((H,W),np.float32); a=1; t=0; 
def fb(seed,base=6,oc=6):
    r=np.random.default_rng(seed); o=np.zeros((H,W),np.float32); a=1.;t=0
    for k in range(oc): n=base*2**k; im=Image.fromarray(r.random((n+2,n+2)).astype(np.float32)); o+=a*np.asarray(im.resize((W,H),Image.BICUBIC)); t+=a; a*=.55
    return o/t
N1,N2=fb(1),fb(2); P=[]
for i in range(620): u=rng.random()**.75; y=H*.965-u*H*.80; sp=(.022+.21*u**1.25)*W; x=W*(.33+.30*u**1.7)+rng.normal()*sp*.55; r=(.016+.085*u**.9)*W*rng.uniform(.6,1.25); P.append((rng.random()+ (1-u)*.4,x,y,r,u))
for _,x,y,r,u in sorted(P):
    x0,x1,y0,y1=[int(v) for v in (max(0,x-r*1.5),min(W,x+r*1.5),max(0,y-r*1.5),min(H,y+r*1.5))]
    if x1<=x0 or y1<=y0: continue
    X=(xx[y0:y1,x0:x1]-x)/r; Y=(yy[y0:y1,x0:x1]-y)/r; n1=(N1[y0:y1,x0:x1]-.5)*2.4; n2=(N2[y0:y1,x0:x1]-.5)*2.4; X=X+n1*.75; Y=Y+n2*.75; d=X*X+Y*Y; a=np.clip((1-d)/.55,0,1); a=a*a*(3-2*a)*.93; z=np.sqrt(np.clip(1-d,0,1)); L=np.clip(-.62*X-.50*Y+.45*z,0,1); 
    base=np.array([.30,.26,.27])*(.8+.5*u); lit=np.array([1.0,.76,.60]); sh=np.array([.17,.155,.20]); col=sh+(base+lit*.55)*L[...,None]*1.05; g=np.clip(1-u*5.5,0,1); col=col+np.array([1.0,.30,.06])*g*np.clip(.5+.6*Y,0,1)[...,None]
    c[y0:y1,x0:x1]=c[y0:y1,x0:x1]*(1-a[...,None])+col*a[...,None]; al[y0:y1,x0:x1]=1-(1-al[y0:y1,x0:x1])*(1-a)
f=np.where(al[...,None]>1e-3,c/np.maximum(al[...,None],1e-3),0); Image.fromarray(np.dstack([(np.clip(f,0,1)*255),al*255]).astype(np.uint8)).save('plume.png')
