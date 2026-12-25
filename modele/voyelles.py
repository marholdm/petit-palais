"""1. Règle les dix voyelles orales sur les formants moyens du français, au plus près des positions IRM du locuteur JD3."""
import json, numpy as np
from vtl import *
IX={n:i for i,n in enumerate(NAMES)}
def tw(p,**k):
    p=np.array(p,float)
    for a,b in k.items(): p[IX[a]]=b
    return p
def mix(a,b,t): return (1-t)*shape(a)+t*shape(b)
# Formants moyens d'hommes francophones (Calliope 1989, repris par Meunier 2007, tableau 1)
TARGET={'i':(308,2064,2976),'y':(300,1750,2120),'u':(315,764,2027),'e':(365,1961,2644),'ø':(381,1417,2235),
 'o':(383,793,2283),'ɛ':(530,1718,2558),'œ':(517,1391,2379),'ɔ':(531,998,2399),'a':(684,1256,2503)}
BASE={'i':'i','y':'y','u':'u','e':'e','ø':'2','o':'o','ɛ':'E','œ':'9','ɔ':'O','a':'a'}
if __name__=='__main__':
    mn=(D*19)();mx=(D*19)();st=(D*19)(); s=[C.create_string_buffer(2000) for _ in range(3)]
    L.vtlGetTractParamInfo(*s,mn,mx,st); mn,mx=np.array(mn[:]),np.array(mx[:])
    free=[IX[k] for k in 'JA LD LP TCX TCY TTX TTY TBX TBY HY'.split()]
    W=np.array([1,1,.5])
    out={}
    for v,t in TARGET.items():
        p0=shape(BASE[v]); t=np.array(t); lt=np.log(t)
        amin0=tube(p0)[1][6:].min()
        def cost(p):
            f=np.array(formants(p)); 
            if len(f)<3: return 9
            d=(np.log(f)-lt); dev=((p-p0)[free]/(mx-mn)[free])
            a=tube(p)[1][6:].min()
            return (W*(100*d)**2).sum() + 1500*(dev**2).sum() + (2000*max(0,.12-a)**1 )
        p=p0.copy(); c=cost(p); c0=c; step=.04
        while step>.004:
            ok=False
            for i in free:
                for sg in (1,-1):
                    q=p.copy(); q[i]=np.clip(q[i]+sg*step*(mx-mn)[i],mn[i],mx[i]); cq=cost(q)
                    if cq<c-1e-6: p,c,ok=q,cq,True
            if not ok: step/=2
        dev=np.abs((p-p0)[free]/(mx-mn)[free]).max()
        print(v,'cible',t,'IRM',formants(p0),'ajusté',formants(p),'écart max %.0f%%'%(100*dev),'aire min %.2f'%tube(p)[1][6:].min(), {NAMES[i]:(round(p0[i],2),round(p[i],2)) for i in free if abs(p[i]-p0[i])>.05},flush=True)
        out[v]=p.tolist()
    json.dump(out,open('vowels.json','w'))
