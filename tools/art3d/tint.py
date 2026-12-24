import sys, numpy as np; from PIL import Image
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])
def tint(b,m,top,sk,hair,base=dict(R=.60,G=(.86,.69,.58),B=.60)):
    B=np.asarray(Image.open(b).convert('RGBA')).astype(np.float32)/255; M=np.asarray(Image.open(m).convert('RGB')).astype(np.float32)/255; c=B[...,:3]; L=(c@np.array([.3,.59,.11]))[...,None]; o=c.copy()
    f=lambda t,k:np.where(L<k,t*(L/k)**.9,t+(1-t)*np.clip((L-k)/(1-k),0,1)*.6)
    w=M[...,0:1]; o=o*(1-w)+f(hx(top),base['R'])*w; w=M[...,2:3]; o=o*(1-w)+f(hx(hair),base['B'])*w; w=M[...,1:2]; o=o*(1-w)+np.clip(c*hx(sk)/np.array(base['G']),0,1)*w
    return Image.fromarray((np.dstack([o,B[...,3]]).clip(0,1)*255).astype('uint8'))
if __name__=='__main__': tint(*sys.argv[1:6]).save(sys.argv[6])
