"""3. Exporte, pour chaque son, la demi-bouche 3D (moitié z >= 0), le trajet de l'air et le contact langue-palais."""
import json, sys
import numpy as np
from shapely.geometry import Polygon, Point, LineString
from langue import langue, POINTE
def load(f):
    V=[];G={};g=None
    for l in open(f):
        t=l.split()
        if not t: continue
        if t[0]=='v': V.append([float(x) for x in t[1:4]])
        elif t[0]=='g': g=' '.join(t[1:]); G[g]=[]
        elif t[0]=='f': G[g].append([int(x.split('/')[0])-1 for x in t[1:]])
    return np.array(V),G
J=json.load(open('poses.json')); names=J['names']; PR=J['P']
S=np.array([0,.17,.34,.52,.7,.86,1.])
def ribs(P,n,m):
    """Rééchantillonne chaque section sur z = s * demi-largeur, en moyennant les deux côtés."""
    P=P.reshape(n,m,3); out=[]
    for r in P:
        o=np.argsort(r[:,2],kind='stable'); z=r[o,2]; w=min(z.max(),-z.min())
        if w<=1e-3: w=1e-3
        f=lambda k:(np.interp(S*w,z,r[o,k])+np.interp(-S*w,z,r[o,k]))/2
        out.append(np.stack([f(0),f(1),S*w],1))
    return np.array(out)
def resample(p,n):
    p=np.asarray(p); d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; t=np.linspace(0,d[-1],n)
    return np.stack([np.interp(t,d,p[:,k]) for k in range(p.shape[1])],1)
def near(p,poly):
    a,b=poly[:-1],poly[1:]; d=b-a; t=np.clip(((p-a)*d).sum(1)/np.maximum((d**2).sum(1),1e-9),0,1); q=a+t[:,None]*d
    k=np.argmin(((q-p)**2).sum(1)); return q[k],np.hypot(*(q[k]-p))
ref,G=load(f"mesh/p-meshes/p{names.index('a')}.obj")
def part(V,g): 
    ix=np.unique(np.array(G[g])); return V[ix]
LT0=None; out={}; rep={}
for i,n in enumerate(names):
    V,_=load(f'mesh/p-meshes/p{i}.obj'); vo=PR[i][7]; op=float(np.clip(vo/.5,0,1))
    T=ribs(part(V,'TONGUE'),37,11)
    ul=part(V,'UPPER LIP').reshape(17,10,3)[8:]; ll=part(V,'LOWER LIP').reshape(17,10,3)[8:]
    roof=part(V,'UPPER COVER').reshape(23,11,3)[:,5:]; low=part(V,'LOWER COVER').reshape(17,9,3)[:,4:]
    epi=part(V,'EPIGLOTTIS').reshape(4,9,3)[:,4:][:,::-1]; epi=part(V,'EPIGLOTTIS').reshape(4,9,3)
    uv=part(V,'UVULA').reshape(4,9,3)
    lt=part(V,'LOWER TEETH')
    if LT0 is None: LT0=lt
    A=LT0[:,:2]-LT0[:,:2].mean(0); B=lt[:,:2]-lt[:,:2].mean(0); H=A.T@B; ang=np.arctan2(H[0,1]-H[1,0],H[0,0]+H[1,1])
    R=np.array([[np.cos(ang),-np.sin(ang)],[np.sin(ang),np.cos(ang)]]); tr=lt[:,:2].mean(0)-R@LT0[:,:2].mean(0)
    err=np.abs((R@LT0[:,:2].T).T+tr-lt[:,:2]).max()
    # Voile : abaissé, son extrémité se décolle de la paroi (11 à 15 mm mesurés par Delvaux et al. pour les nasales)
    def drop(P):
        P=P.copy(); u=np.clip(-P[...,0]/2.5,0,1); P[...,0]+=op*.85*u**1.6; P[...,1]-=op*.22*u; return P
    vel=drop(roof[8:14]); uv=drop(uv)
    wall=roof[:8]
    # Le voile est souple : il s'écarte de la langue au lieu de la traverser. Les voyelles nasales gardent un passage par la bouche.
    if op>0:
        marge=.22 if n in ('ɛ̃','œ̃','ɑ̃','ɔ̃') else (.0 if n=='ŋ' else .12)
        ct=T[:,0,:2]; lang=Polygon(np.vstack([ct,[[ct[-1,0],-6],[ct[0,0],-6]]])).buffer(0); ring=lang.exterior
        def pousse(A2):
            q=Point(A2); d=ring.distance(q)*(-1 if lang.contains(q) else 1)
            if d>=marge: return np.zeros(2)
            c=ring.interpolate(ring.project(q)); c=np.array([c.x,c.y]); v=(A2-c); v=v/(np.hypot(*v)+1e-9)*(1 if d>0 else -1)
            return c+v*marge-A2
        for r in range(6): vel[r,:,:2]+=pousse(vel[r,0,:2])*np.linspace(1,0,6)[:,None]
        for _ in range(3):
            m=[pousse(uv[r,c,:2]) for r in range(4) for c in (0,4)]; m=m[int(np.argmax([np.hypot(*k) for k in m]))]
            uv[:,:,:2]+=m
    # R : le nez reste fermé et c'est la luette qui vient se poser presque sur la langue (IRM de quatre francophones).
    if n=='ʁ':
        ct=resample(T[:,0,:2],400); poids=np.array([0,.55,.85,1.])[:,None,None]
        for _ in range(60):
            q=uv[1:4,:,:2].reshape(-1,2); d=np.sqrt(((q[:,None]-ct[None])**2).sum(2)); a_,b_=np.unravel_index(d.argmin(),d.shape)
            if d[a_,b_]<=.09: break
            v=ct[b_]-q[a_]; uv[:,:,:2]+=poids*v/np.hypot(*v)*min(.05,d[a_,b_]-.08)
    # Coupe médiane
    tm=T[:,0,:2]; pal=roof[13:,0,:2]; ve=vel[:,0,:2]
    uf=np.array([uv[3,0,:2],uv[2,0,:2],uv[1,0,:2]])           # face avant de la luette
    lipU=ul[0,:,:2]; lipL=ll[0,:,:2]
    # pointe des incisives
    ut=part(V,'UPPER TEETH')[:,:]; uti=ut[(ut[:,2]**2<.02)&(ut[:,0]>4.6)]; utip=uti[np.argmin(uti[:,1])][:2]
    lti=lt[(lt[:,2]**2<.02)&(lt[:,0]>np.percentile(lt[:,0],80))]; ltip=lti[np.argmax(lti[:,1])][:2]
    UB=np.vstack([wall[:7,0,:2], uf if op<.5 else uf, ve[1:],pal[1:-1],[utip],lipU[1:]])
    # partie visible de la langue : au-dessus de l'épiglotte
    et=epi[3,0,:2]; k0=int(np.argmax(tm[:,1]>et[1]))
    kt=int(np.argmax(tm[:,0]+.25*tm[:,1])) ; kt=min(max(kt,k0+4),32)   # au-delà, le modèle replie la surface sous la pointe
    LB=np.vstack([low[0:3,0,:2],[epi[0,4,:2]],[epi[1,4,:2]],[epi[2,4,:2]],[et],tm[k0:kt+1],[ltip],lipL[1:]])
    lb=resample(LB,160); mid=[];gap=[]
    for p in lb:
        q,d=near(p,UB); mid.append((p+q)/2); gap.append(d)
    mid=np.array(mid); gap=np.array(gap)
    ker=np.ones(9)/9; pad=lambda a:np.pad(a,4,mode='edge')
    ms=np.stack([np.convolve(pad(mid[:,k]),ker,'valid') for k in (0,1)],1)
    path=resample(np.c_[ms,gap],48)
    # resserrement le plus étroit dans la bouche, langue contre voile/palais/dents
    haut=np.vstack([uf,ve[1:],pal[1:]]) if n=='ʁ' else np.vstack([ve[1:],pal[1:]])
    dT=[near(p,haut) for p in tm[k0:kt+1]]; j=int(np.argmin([d for _,d in dT])); poly=Polygon(np.vstack([ve[1:],pal[1:],[[4.7,4],[-1.7,4]]])).buffer(0)
    inside=min(-(LineString(np.vstack([ve[1:],pal[1:]])).distance(Point(p))) if poly.contains(Point(p)) else 9 for p in tm[k0:kt+1])
    gmin=min(dT[j][1],max(0,inside) if inside<0 else 9)
    lipgap=lipU[:,1].min()-lipL[:,1].max()
    # langue-palais : distance verticale sur la voûte
    X=np.linspace(-1.5,4.62,32); Z9=np.linspace(0,.97,9); C=np.zeros((32,9))
    G3=T[k0:kt+1]                                   # dos de la langue, affiné x5 pour des distances justes
    from scipy.ndimage import zoom
    Td=np.stack([zoom(G3[...,k],(5,5),order=1,mode='nearest',grid_mode=False) for k in range(3)],2).reshape(-1,3)
    # Le modèle dessine une langue un peu étroite ; on prolonge ses bords à plat jusqu'aux dents, comme il le fait lui-même pour calculer le passage de l'air.
    bord=zoom(G3[:,-1],(5,1),order=1); ext=np.concatenate([np.c_[bord[:,:2],np.maximum(bord[:,2],z)] for z in np.arange(1.0,2.45,.08)]); Td=np.vstack([Td,ext])
    rf=np.vstack([vel,roof[14:]])
    for a,x in enumerate(X):
        kk=np.clip(np.searchsorted(rf[:,0,0],x)-1,0,len(rf)-2); t=np.clip((x-rf[kk,0,0])/max(1e-6,rf[kk+1,0,0]-rf[kk,0,0]),0,1); sec=rf[kk]*(1-t)+rf[kk+1]*t
        zz=Z9*sec[-1,2]; yy=np.interp(zz,sec[:,2],sec[:,1])
        for b in range(9):
            d=np.sqrt(((Td-np.array([x,yy[b],zz[b]]))**2).sum(1)).min()
            hz=np.hypot(Td[:,0]-x,Td[:,2]-zz[b]); m=hz<.07
            C[a,b]=0 if (m.any() and Td[m,1].max()>=yy[b]-.02) else d
    def voute(x,z):
        kk=int(np.clip(np.searchsorted(rf[:,0,0],x)-1,0,len(rf)-2)); t=float(np.clip((x-rf[kk,0,0])/max(1e-6,rf[kk+1,0,0]-rf[kk,0,0]),0,1)); sec=rf[kk]*(1-t)+rf[kk+1]*t
        return 9. if x<-.3 or x>4.55 else float(np.interp(z,sec[:,2],sec[:,1]))
    dos,dessous=langue(T,low[:,0,:2],voute)
    tour=Polygon(np.vstack([dos[:,0,:2],dessous[POINTE:36,3,:2][::-1]])); assert tour.is_valid,f'{n} : le contour de la langue se croise'
    out[n]=dict(T=dos,D=dessous,U=ul,L=ll,V=vel,W=wall,F=low,E=epi[:,:5],Uv=uv[:,:5],J=[float(ang),*map(float,tr)],A=path,C=np.clip(C,0,1),op=op)
    rep[n]=dict(gap=gmin,at=tm[k0:kt+1][j].round(2).tolist(),lip=round(float(lipgap),2),dents=round(float(utip[1]-ltip[1]),2),tip=tm[kt].round(2).tolist(),top=[float(tm[k0:kt+1][np.argmax(tm[k0:kt+1,1])][0].round(2)),float(tm[k0:kt+1,1].max().round(2))],port=round(float(uv[1,4,0]-np.interp(uv[1,4,1],wall[:,0,1],wall[:,0,0])),2),labdent=round(float(near(utip,lipL)[1]),2),jerr=round(float(err),3),larg=round(float(2*ul[-1,1,2]),2),av=round(float(lipU[:,0].max()),2))
    print(n,'langue: long %.1f large %.1f epais a 1 cm %.2f'%(np.hypot(*(dos[-1,0,:2]-[dos[:,0,0].min(),dos[-1,0,1]])),2*dos[...,2].max(),LineString(dessous[POINTE:,3,:2]).distance(Point(dos[31,0,:2]))),{k:(round(v,2) if isinstance(v,float) else v) for k,v in rep[n].items()})
D3=lambda a:np.round(np.asarray(a,float).ravel()*100).astype(int).tolist()
data={'S':S.tolist(),'sons':{n:{**{k:D3(o[k]) for k in ('T','D','U','L','V','W','F','E','Uv','A','C')},'J':[round(v,4) for v in o['J']],'op':o['op'],'at':rep[n]['at'],'m':{k:float(rep[n][k]) for k in ('gap','lip','dents','port','labdent','av')},'top':rep[n]['top']} for n,o in out.items()}}
P0=out['a']; data['palais']=D3(load_pal:=part(ref,'UPPER COVER').reshape(23,11,3)[13:,5:])
data['formants']=json.load(open('formants.json')) if __import__('os').path.exists('formants.json') else {}
json.dump(data,open('../src/data/bouche.json','w'),ensure_ascii=False,separators=(',',':')); print(__import__('os').path.getsize('../src/data/bouche.json'))

def fuite(C,seuil):
    '''Vrai si l'air trouve un chemin de l'arrière vers l'avant du palais.'''
    vu={(0,j) for j in range(9) if C[0,j]>seuil}; pile=list(vu)
    while pile:
        i,j=pile.pop()
        if i==31: return True
        for q in ((i+1,j),(i-1,j),(i,j+1),(i,j-1)):
            if 0<=q[0]<32 and 0<=q[1]<9 and q not in vu and C[q]>seuil: vu.add(q); pile.append(q)
    return False
print('ferme (seuil 1,2 mm):',[n for n in out if not fuite(out[n]['C'],.12)]); print('ferme a 0,8 mm:',[n for n in out if not fuite(out[n]['C'],.08)])
