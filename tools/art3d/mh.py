# Head and hands only from the CC0 MakeHuman base; everything else is clothing built in person.py.
import numpy as np, os
D='/tmp/mh/makehuman-master/makehuman/data/'
def load():
    V=[];G={};F=[];g=None
    for L in open(D+'3dobjs/base.obj'):
        p=L.split()
        if not p: continue
        if p[0]=='v': V.append([float(x) for x in p[1:4]])
        elif p[0]=='g': g=p[1]
        elif p[0]=='f': idx=[int(x.split('/')[0])-1 for x in p[1:]]; F.append((g,idx)); G.setdefault(g,set()).update(idx)
    return np.array(V),F,{k:np.array(sorted(v)) for k,v in G.items()}
def target(path):
    I=[];X=[]
    for L in open(D+'targets/'+path+'.target'):
        p=L.split()
        if len(p)==4 and p[0][0]!='#': I.append(int(p[0])); X.append([float(x) for x in p[1:]])
    return np.array(I),np.array(X)
def build(mix):
    V,F,G=load(); V=V.copy()
    for t,k in mix.items():
        i,x=target(t); print(t,len(i))
        if len(i): V[i]+=x*k
    return V,F,G
