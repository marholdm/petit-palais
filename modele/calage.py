"""Rapproche certaines positions de la langue médiane de francophones (irm/langues.json), sans perdre les formants ni les contacts."""
import json, os, sys, tempfile
os.environ['SANS_CALAGE']='1'   # on part des positions d'origine
from positions import *
# Sons réglés : ceux dont la langue sortait de ce qui varie d'une personne à l'autre, plus IN, AN, C et le O de « pomme ». Pour le R, export.py descend ensuite la luette vers la langue.
REGLES='ɛ œ ɔ ɛ̃ ɑ̃ ɔ̃ p f t s ʃ k ŋ ʁ'.split()
I=json.load(open('irm/langues.json')); O=np.array(I['centre']); ANG=np.radians(I['angles'])
SEUL=len(sys.argv)>1 and sys.argv[1] in TARGET   # une voyelle réglée sur ses formants
LIBRES=('JA HY LP LD ' if SEUL else 'JA ').split()+'TCX TCY TTX TTY TBX TBY'.split(); ix=[IX[k] for k in LIBRES]
s=[C.create_string_buffer(2000) for _ in range(3)]; a,b,c=(D*19)(),(D*19)(),(D*19)(); L.vtlGetTractParamInfo(*s,a,b,c); mn,mx=np.array(a[:]),np.array(b[:]); et=(mx-mn)[ix]
def dos(P):
    """Dos de la langue dans la coupe, pour plusieurs positions."""
    P=np.array([limited(p) for p in P]); r=[]; d=tempfile.TemporaryDirectory(); mesh(P,d.name,'c')   # un dossier neuf à chaque fois : le modèle n'écrase pas
    for i in range(len(P)):
        V=[];G={}
        for l in open(f'{d.name}/c-meshes/c{i}.obj'):
            t=l.split()
            if not t: continue
            if t[0]=='v': V.append([float(x) for x in t[1:4]])
            elif t[0]=='g': g=' '.join(t[1:]); G[g]=[]
            elif t[0]=='f' and g=='TONGUE': G[g]+=[int(x.split('/')[0])-1 for x in t[1:]]
        T=np.array(V)[np.unique(G['TONGUE'])].reshape(37,11,3); r.append(np.array([[np.interp(0,q[np.argsort(q[:,2]),2],q[np.argsort(q[:,2]),k]) for k in (0,1)] for q in T])[:34])
    return r
def fins(p):
    """Formants interpolés entre deux pas du spectre, pour que le réglage voie les petits changements."""
    f,m=spectrum(p); m=20*np.log10(m+1e-12); r=[]
    for i in range(2,len(f)//2):
        if m[i]>m[i-1] and m[i]>=m[i+1] and f[i]>150: r.append(f[i]+(f[1]-f[0])*.5*(m[i-1]-m[i+1])/(m[i-1]-2*m[i]+m[i+1]))
    return np.array(r[:3])
def rayons(m,ang=ANG):
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(m,axis=0).T))]; t=np.linspace(0,s[-1],600); q=np.c_[np.interp(t,s,m[:,0]),np.interp(t,s,m[:,1])]-O
    a=np.arctan2(q[:,1],q[:,0]); a=np.where(a<-1.5,a+2*np.pi,a); r=np.hypot(*q.T); o=np.argsort(a); return np.interp(ang,a[o],r[o])
# Zone à ne pas bouger : là où la consonne se fait (degrés autour du centre). Le reste suit l'IRM.
GARDE={'t':(30,42,.05),'s':(5,65,.15),'ʃ':(5,75,.4),'k':(108,122,.15),'ŋ':(108,122,.15)}
APPUI={'t':.03}   # cm : la pointe appuie un peu plus que dans le modèle, sinon l'air passe
# Mâchoire, larynx et lèvres ne bougent que pour les voyelles réglées sur leurs formants, et peu.
def cale(n,p0,poids=1.,depart=0.):
    PRIX=np.array([2,3,12,12]+[1.2]*6) if n in TARGET else np.full(7,1.2)
    cible=np.mean([np.array([np.nan if x is None else x for x in I['rayons'].get(s,I['films'].get(s))],float) for s in {'p':'pm','t':'tn'}.get(n,[n])],0);   # P et M, T et N ont la même langue
    k=~np.isnan(cible); deg=np.degrees(ANG)
    if n in GARDE: k&=~((deg>=GARDE[n][0])&(deg<=GARDE[n][1])); g=np.radians(np.arange(GARDE[n][0],GARDE[n][1]+1,5)); r0=rayons(dos([p0])[0],g)+APPUI.get(n,0)
    def res(P):
        out=[]
        for p,m in zip(P,dos(P)):
            r=[poids*10*(rayons(m)[k]-cible[k])/3*np.sqrt(3/k.sum()), PRIX*(p-p0)[ix]/et]
            if n in GARDE: r.append(10*(rayons(m,g)-r0)/GARDE[n][2]*np.sqrt(3/len(g)))
            if n in TARGET:
                f=fins(p); r.append(np.array([1,1,.4])*100*(np.log(f)-np.log(TARGET[n]))/1.5 if len(f)==3 else np.ones(3)*50)
            else: r.append([20*max(0,.25-tube(p)[1][6:30].min())] if n in ('ɛ̃','ɑ̃','ɔ̃') else [0])
            out.append(np.concatenate(r))
        return out
    p=np.array(p0,float); p[IX['TBY']]+=depart; mu=.05; r=res([p])[0]; co=r@r
    for it in range(30):
        h=.015*et; P=[]
        for j,i in enumerate(ix): q=p.copy(); q[i]+=h[j] if p[i]+h[j]<=mx[i] else -h[j]; P.append(q)
        J=np.stack([(x-r)/((P[j][ix[j]]-p[ix[j]])/et[j]) for j,x in enumerate(res(P))],1); essais=[]
        for f in (.1,1,10,100,1e3,1e4): q=p.copy(); q[ix]=np.clip(p[ix]-np.linalg.solve(J.T@J+mu*f*np.eye(len(ix)),J.T@r)*et,mn[ix],mx[ix]); essais.append(q)
        R=res(essais); c=[x@x for x in R]; j=int(np.argmin(c))
        if c[j]>=co*(1-1e-3):
            if c[j]<co: p=essais[j]
            break
        p,r,co=essais[j],R[j],c[j]; mu*=(.1,1,10,100,1e3,1e4)[j]
    e=lambda q:10*np.sqrt(np.mean((rayons(dos([q])[0])[~np.isnan(cible)]-cible[~np.isnan(cible)])**2))
    print(n,'écart à la médiane IRM %.1f -> %.1f mm'%(e(p0),e(p)),('formants %s -> %s cible %s'%(formants(p0),formants(p),TARGET[n]) if n in TARGET else ''),{NAMES[i]:(round(p0[i],2),round(p[i],2)) for i in ix if abs(p[i]-p0[i])>.05},flush=True)
    return co,p.tolist()
if __name__=='__main__':
    # python calage.py ɔ : règle un son (à lancer pour chacun, en parallèle si on veut). python calage.py : réunit les réglages dans irm/calages.json.
    if len(sys.argv)>1:
        n=sys.argv[1]; json.dump(min((cale(n,np.array(P[n]),depart=d) for d in (0.,1.2)),key=lambda r:r[0])[1],open(f'cal_{n}.json','w'))
    else: json.dump({n:json.load(open(f'cal_{n}.json')) for n in REGLES},open('irm/calages.json','w'),ensure_ascii=False)
