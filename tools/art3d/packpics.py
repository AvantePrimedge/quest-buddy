# game pictures and world scenes to webp, and js/pictures.js
import glob,os,json,re; from PIL import Image; import numpy as np; R='/home/user/quest-buddy/'; D=R+'art/'; os.makedirs(D+'pics',exist_ok=True); os.makedirs(D+'worlds',exist_ok=True)
COL=dict(octopus='#e8784f',turtle='#4f9a6a',angler='#6f7fd6',jelly='#f08ac8',crab='#e2603f',whale='#5c8fc0',fish='#f2b632',seahorse='#eeb23c',star='#f59a3e',manta='#4aa8c8',squid='#e286b8',rocket='#e2694a',comet='#8fdcff',station='#e0b040',telescope='#6a63d6',flag='#c4487a',tank='#2fa88a',rover='#e08a3c',ship='#efe6d0',boat='#d8483c',helmet='#c98a3c',bottle='#5fc9a8',knife='#c4487a',cloth='#3f8fd0',table='#5fb8c8')
SKY=dict(underwater=['#58d8e8','#1684a8','#0a5470','#8aa79a'],space=['#0a0820','#120a38','#3a3546','#6f6872'],earth=['#f0c8a0','#a8705a','#4a3438'],animals=['#f6d49a','#d89a5a','#7a5a34'],nature=['#9fc8a0','#3f7a4f','#17341f'],history=['#f3d2a0','#d9a468','#8a6238'],money=['#243a5c','#7a5a4a','#3a2a28'])
CK=dict(tree='#4f8a35',leaf='#5a9a3a',sprout='#6aa83e',crystal='#a58ae8',magnet='#d8382e',elephant='#9a9088',giraffe='#dc9a48',lion='#d8a052',kangaroo='#b97a4e',snake='#5f9a4a',frog='#5fae3e',bee='#f2b632',butterfly='#f08a2a',flower='#e86a98',mushroom='#d8402e',pyramid='#e0b878',mask='#f0b838',scroll='#ead2a0',vase='#d8733e',wheel='#9a6a3e',temple='#ead9bc',drum='#c85a30',harp='#e8b444',horn='#d8a05a',jar='#3fa0a8',shop='#2fa890',wallet='#a8653a',tag='#f2b040',note='#6fa8d8',cart='#e2694a',safe='#6f8aa8')
P={}
for f in sorted(glob.glob('prf/*.png')+glob.glob('prl/*.png')):
    k=os.path.basename(f)[:-4]
    if k.endswith('m') and os.path.exists(f[:-5]+'.png'): continue
    im=Image.open(f).convert('RGBA'); m=f[:-4]+'m.png'; e={}
    if os.path.exists(m):
        mk=np.asarray(Image.open(m).convert('RGB'))[...,0]; a=np.asarray(im).astype(float)/255; sel=(mk>230)&(a[...,3]>.9); e['m']=1; e['k']=round(float(np.percentile((a[...,:3]@[.3,.59,.11])[sel],62)),2) if sel.any() else .6
        if k in COL: e['c']=COL[k]
        if k in CK: e['c']=CK[k]
    o=D+'pics/'+k+'.webp'
    if not os.path.exists(o) or os.path.getmtime(o)<os.path.getmtime(f):
        im.save(o,quality=84,method=4); 
        if 'm' in e: Image.open(m).convert('RGB').save(D+'pics/'+k+'m.webp',quality=60)
    P[k]=e
B={}
for f in glob.glob('bg/*.png'):
    k=os.path.basename(f)[:-4]
    if '.raw' in k: continue
    w,s=k.rsplit('-',1)
    if not all(os.path.exists(f'bg/{w}-{q}.png') for q in '012p'): continue
    B.setdefault(w,{'stages':0,'sky':SKY[w]})
    if s=='p': B[w]['tall']=1
    else: B[w]['stages']=max(B[w]['stages'],int(s)+1)
    o=D+'worlds/'+k+'.webp'
    if not os.path.exists(o) or os.path.getmtime(o)<os.path.getmtime(f): im=Image.open(f).convert('RGB'); im.save(o,quality=80,method=5); s=='1' and im.crop((200,0,1400,1200)).resize((420,420),Image.LANCZOS).save(D+f'worlds/{w}-s.webp',quality=82)
order=['underwater','space','earth','animals','nature','history','money']; B={k:B[k] for k in order if k in B}
open(R+'js/pictures.js','w').write('// Written by tools/art3d/packpics.py. Which rendered pictures and world scenes exist.\n// m: has a colour mask. c: its usual colour. k: how bright its plain grey is.\nexport const pictures = {\n'+''.join(f"  {k}: {json.dumps(v)},\n" for k,v in P.items())+'};\nexport const backgrounds = {\n'+''.join(f"  {k}: {json.dumps(v)},\n" for k,v in B.items())+'};\n')
G=sorted(os.path.basename(x)[:-5] for x in glob.glob(D+'girls/*.webp') if not x.endswith('m.webp')); open(R+'js/pictures.js','a').write('// who-hair-outfit-pose\nexport const sprites = `'+' '.join(G)+'`.split(\' \');\n')
print(len(P),B.keys(),sum(os.path.getsize(x) for x in glob.glob(D+'*/*'))//1024,'KB')
