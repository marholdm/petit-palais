"""c. Cale chaque palais sur celui du modèle, compare les langues, et écrit la langue médiane des quatre francophones (langues.json).
HORS : le modèle est plus loin d'eux qu'aucun d'eux ne l'est des trois autres."""
import json,sys,numpy as np
from scipy.optimize import least_squares
from scipy.ndimage import median_filter
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
SRC=sys.argv[1] if len(sys.argv)>1 and sys.argv[1].endswith('.json') else '../../src/data/bouche.json'
D=json.load(open(SRC)); g=lambda a,n,m:np.array(a,float).reshape(n,m,3)/100
CF={'P1':(189,89),'P5':(195,89),'P6':(172,95),'P10':(178,89)}; PX=.06875; ANG=np.radians(np.arange(-20,206,3)); DEG=np.degrees(ANG)
N={'i':'i','e_ferme':'e','e_ouvert':'ɛ','a':'a','o_ouvert':'ɔ','o_ferme':'o','u':'u','y':'y','2':'ø','9':'œ','en':'ɛ̃','an':'ɑ̃','on':'ɔ̃','ra':'ʁ','la':'l','ta':'t','ka':'k','na':'n','sa':'s','sha':'ʃ','fa':'f','ma':'m','pa':'p','ji':'j','wa':'w'}
pal=g(D['palais'],10,6)[:,0,:2]; mur=g(D['sons']['i']['W'],8,6)[:,0,:2]
def dens(p,n=300):
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; t=np.linspace(0,s[-1],n); return np.c_[np.interp(t,s,p[:,0]),np.interp(t,s,p[:,1])]
MP=dens(pal[pal[:,0]<4.6]); MW=dens(mur)
def net(L):
    """Suit la langue de proche en proche depuis le haut du dos ; un saut (muscle sombre, voile traversé) est rejeté."""
    r=np.array([np.nan if x is None else x for x in L],float); q=np.full(len(r),np.nan)
    c=np.where((DEG>=75)&(DEG<=110)&~np.isnan(r))[0]; i0=c[np.argmin(abs(r[c]-np.median(r[c])))]
    for pas,fin in ((1,170),(-1,30)):
        der,ou=r[i0],i0; i=i0
        while 0<=i<len(r) and (DEG[i]<=fin if pas>0 else DEG[i]>=fin):
            if not np.isnan(r[i]) and abs(r[i]-der)<=2.5+2.2*abs(i-ou): q[i]=r[i]; der,ou=r[i],i
            i+=pas
    return q
def xy(r): return np.c_[r*np.cos(ANG),r*np.sin(ANG)]*PX
dist=lambda p,q:np.sqrt(((p[:,None]-q[None])**2).sum(2)).min(1)
SU={}; TR={}
for p in CF:
    C=json.load(open(f'brut/{p}.json')); vs=['i','e_ferme','a','y','2','9','u','o_ferme']
    W=np.nanmedian(np.array([[np.nan if x is None else x for x in C[v]['paroi']] for v in vs],float),axis=0); P=xy(W)
    dur=P[(DEG>52)&(DEG<112)]; ph=P[(DEG>150)&(DEG<172)]
    def T(q,x): c,s=np.cos(q[1]),np.sin(q[1]); return q[0]*(x@np.array([[c,s],[-s,c]]))+q[2:4]
    f=lambda q:np.r_[dist(T(q,dur),MP),dist(T(q,ph),MW)*.7,(q[0]-1)*1.5,q[1]*1.]
    best=min((least_squares(f,[1,a,x,y]) for a in (-.2,0,.2) for x in (.5,1.5,2.5) for y in (-3,-2)),key=lambda r:r.cost); q=best.x
    print(p,'échelle %.2f angle %.0f° écart palais %.1f mm paroi %.1f mm'%(q[0],np.degrees(q[1]),10*dist(T(q,dur),MP).mean(),10*dist(T(q,ph),MW).mean()))
    TR[p]=lambda x,q=q:q[0]*(x@np.array([[np.cos(q[1]),np.sin(q[1])],[-np.sin(q[1]),np.cos(q[1])]]))+q[2:4]
    SU[p]={v:T(q,xy(net(C[v]['lang']))) for v in N if v in C and not(p=='P5' and v=='sa')};  SU[p]['_mur']=T(q,P)
O=np.array([1.4,-2.6]); A2=np.radians(np.arange(45,161,5))
def rayon(P):
    P=P[~np.isnan(P[:,0])]; Q=dens(P,600); d=Q-O; a=np.arctan2(d[:,1],d[:,0]); a=np.where(a<-1.5,a+2*np.pi,a); r=np.hypot(*d.T); out=[]
    for t in A2:
        m=np.abs(a-t)<np.radians(2); out.append(r[m].max() if m.any() else np.nan)
    return np.array(out)
RES={}; print('\nson   modèle-médiane  entre sujets (min-max)   écart par zone, mm (+ = modèle plus loin du centre : avant / haut / arrière)')
f,ax=plt.subplots(5,5,figsize=(20,20))
import warnings; warnings.simplefilter('ignore')
for a,v in zip(ax.flat,N):
    M=g(D['sons'][N[v]]['T'],37,7)[:,0,:2]; rm=rayon(M); S={p:rayon(SU[p][v]) for p in CF if v in SU[p]}; X=np.array(list(S.values())); X[:,(~np.isnan(X)).sum(0)<3]=np.nan
    moy=np.nanmedian(X,0); e=lambda u,w:10*np.sqrt(np.nanmean((u-w)**2)); em=e(rm,moy); ei=[e(X[i],np.nanmedian(np.delete(X,i,0),0)) for i in range(len(X))]
    d=10*(rm-moy); z=np.degrees(A2); zo=[np.nanmean(d[(z>=lo)&(z<hi)]) for lo,hi in((45,75),(75,120),(120,161))]
    RES[v]=dict(n=len(X),cible=[None if np.isnan(k) else round(float(k),3) for k in moy],bas=np.nanmin(X,0).tolist(),haut=np.nanmax(X,0).tolist(),modele=em,sujets=ei,zones=zo); print(f"{v:9s} {em:5.1f}   {np.mean(ei):5.1f} ({min(ei):.1f}-{max(ei):.1f}) {'HORS' if em>max(ei) else 'ok  '}  "+' / '.join(f'{k:+.1f}' for k in zo))
    for p,c in zip(CF,('tab:blue','tab:green','tab:orange','tab:purple')):
        if v in SU[p]: a.plot(*SU[p][v].T,c=c,lw=1); a.plot(*SU[p]['_mur'].T,c=c,lw=.4)
    a.plot(*M.T,'r',lw=2.5); a.plot(*MP.T,'k'); a.plot(*MW.T,'k'); a.set_title(f'{v} modèle {em:.1f} mm, entre eux {np.mean(ei):.1f}'); a.set_aspect('equal'); a.set_xlim(-4,6); a.set_ylim(-6,2)
plt.tight_layout(); plt.savefig('brut/comparaison.png',dpi=50)
try: FILMS=json.load(open('langues.json'))['films']
except (OSError,KeyError): FILMS={}
json.dump({'centre':O.tolist(),'angles':z.tolist(),'rayons':{N[v]:r['cible'] for v,r in RES.items()},'films':FILMS},open('langues.json','w'),ensure_ascii=False)
